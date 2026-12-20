// Dua departemen: Finance & GA (keuangan harian, payroll, pajak, laporan keuangan) dan HRD (rekrutmen & data karyawan).
const express = require('express');
const { query, one } = require('../db');
const { departments, empStatuses } = require('../config/departments');
const cfg = require('../config/financehr');
const { requireLogin } = require('../lib/auth');
const { today, hhmm, longDate, thisMonth, monthLabel } = require('../lib/time');

const router = express.Router();
const FIN = '/dept/finance_ga';
const HR = '/dept/hrd';

// Finance & GA hanya untuk akun Finance & GA + direksi; HRD hanya untuk akun HRD + direksi.
const guardFor = (deptKey, name) => (req, res, next) => {
  const u = req.user;
  if (u.role === 'direksi' || u.department === deptKey) return next();
  return res.status(403).render('error', { title: 'Akses ditolak', message: `Halaman ini khusus ${name} dan direksi.` });
};
const guardFin = guardFor('finance_ga', 'Finance & GA');
const guardHr = guardFor('hrd', 'HRD');

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const toAmount = (v) => {
  const n = parseInt(String(v || '').replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
};
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function attendanceToday(userId) {
  const a = await one(`SELECT * FROM attendance WHERE user_id = $1 AND work_date = $2`, [userId, today()]);
  return { clockIn: a ? hhmm(a.clock_in) : null, clockOut: a && a.clock_out ? hhmm(a.clock_out) : null };
}

async function financeData(date) {
  const month = date.slice(0, 7);
  const sums = async (where, params) => {
    const rows = await query(`SELECT type, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n FROM transactions WHERE ${where} GROUP BY type`, params);
    const get = (t) => rows.find((r) => r.type === t) || { total: 0, n: 0 };
    const inc = Number(get('pemasukan').total);
    const exp = Number(get('pengeluaran').total);
    return { inc, exp, net: inc - exp, count: Number(get('pemasukan').n) + Number(get('pengeluaran').n) };
  };
  const day = await sums(`tx_date = $1`, [date]);
  const mon = await sums(`tx_date LIKE $1`, [month + '-%']);
  const list = await query(
    `SELECT t.*, u.name AS by_name FROM transactions t JOIN users u ON u.id = t.user_id WHERE t.tx_date = $1 ORDER BY t.created_at DESC, t.id DESC`,
    [date]
  );
  const byCat = await query(
    `SELECT type, category, COALESCE(SUM(amount), 0) AS total FROM transactions WHERE tx_date LIKE $1 GROUP BY type, category ORDER BY type, total DESC`,
    [month + '-%']
  );
  return { date, day, mon, monthName: monthLabel(month), list: list.map((t) => ({ ...t, amount: Number(t.amount), time: hhmm(t.created_at) })), byCat: byCat.map((c) => ({ ...c, total: Number(c.total) })) };
}

async function payrollData(period) {
  const checks = await query(
    `SELECT p.*, u.name AS by_name FROM payroll_checks p LEFT JOIN users u ON u.id = p.done_by WHERE p.period = $1`,
    [period]
  );
  const steps = cfg.payrollSteps.map((s) => {
    const c = checks.find((x) => x.step_key === s.key);
    return { ...s, done: Boolean(c), by: c ? c.by_name : null, at: c ? hhmm(c.done_at) + ', ' + new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' }).format(new Date(c.done_at)) : null };
  });
  return { period, label: monthLabel(period), steps, done: steps.filter((s) => s.done).length };
}

function prevMonth(period) {
  const [y, m] = period.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 2, 15));
  return d.toISOString().slice(0, 7);
}

async function checklistState(period, steps, prefix) {
  const checks = await query(
    `SELECT p.*, u.name AS by_name FROM payroll_checks p LEFT JOIN users u ON u.id = p.done_by WHERE p.period = $1`,
    [period]
  );
  return steps.map((s) => {
    const c = checks.find((x) => x.step_key === prefix + s.key);
    return { ...s, done: Boolean(c), by: c ? c.by_name : null, at: c ? hhmm(c.done_at) + ', ' + new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' }).format(new Date(c.done_at)) : null };
  });
}

// Pajak: masa pajak = bulan lalu, dikerjakan bulan ini.
async function taxData() {
  const masa = prevMonth(thisMonth());
  const steps = await checklistState(masa, cfg.taxSteps, 'tax_');
  const [y, m] = thisMonth().split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const monthShort = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 15)));
  const day = Number(today().slice(8, 10));
  const withDue = steps.map((s) => {
    const dueDay = s.due === 'akhir' ? lastDay : s.due;
    return { ...s, dueLabel: dueDay ? `Batas ${dueDay} ${monthShort}` : null, overdue: Boolean(dueDay && !s.done && day > dueDay) };
  });
  const groups = [...new Set(cfg.taxSteps.map((s) => s.group))].map((g) => ({ name: g, steps: withDue.filter((s) => s.group === g) }));
  return { masa, label: monthLabel(masa), groups, done: steps.filter((s) => s.done).length, total: steps.length };
}


async function hrdData() {
  const now = today();
  const soon = addDays(now, 30);
  const emps = await query(
    `SELECT id, name, department, team, role, emp_status, join_date, probation_end, contract_end, leave_quota, leave_used
     FROM users WHERE active = TRUE AND role <> 'direksi' ORDER BY name`
  );
  const deptName = (k) => (departments[k] ? departments[k].name : '—');
  const probation = emps.filter((e) => e.emp_status === 'probation')
    .map((e) => ({ ...e, deptName: deptName(e.department) }))
    .sort((a, b) => String(a.probation_end || '9999').localeCompare(String(b.probation_end || '9999')));
  const contractSoon = emps.filter((e) => e.contract_end && e.contract_end >= now && e.contract_end <= soon)
    .map((e) => ({ ...e, deptName: deptName(e.department) }))
    .sort((a, b) => a.contract_end.localeCompare(b.contract_end));
  const contractPast = emps.filter((e) => e.contract_end && e.contract_end < now).length;
  const leaveOut = emps.filter((e) => Number(e.leave_used) >= Number(e.leave_quota))
    .map((e) => ({ ...e, deptName: deptName(e.department) }));
  const vacancies = await query(`SELECT * FROM vacancies ORDER BY CASE WHEN status IN ('Terisi', 'Ditutup') THEN 1 ELSE 0 END, updated_at DESC`);
  const open = vacancies.filter((v) => !['Terisi', 'Ditutup'].includes(v.status));
  const byStatus = Object.fromEntries(Object.keys(empStatuses).map((k) => [k, emps.filter((e) => e.emp_status === k).length]));
  return {
    total: emps.length,
    byStatus,
    probation,
    contractSoon,
    contractPast,
    leaveOut,
    vacancies: vacancies.map((v) => ({ ...v, deptName: deptName(v.department) })),
    openPositions: open.length,
    openNeeded: open.reduce((a, v) => a + Number(v.needed), 0),
    missingData: emps.filter((e) => !e.join_date).length,
  };
}

async function renderPage(req, res, next, tab) {
  try {
    const isLead = req.user.role !== 'staff';
    const deptKey = tab === 'hrd' ? 'hrd' : 'finance_ga';
    const date = validDate(req.query.tanggal) ? req.query.tanggal : today();
    const attendance = req.user.role === 'direksi' ? null : await attendanceToday(req.user.id);
    // HRD staff: laporan harian (ceklis) ada di halaman yang sama.
    let report = null;
    if (tab === 'hrd' && req.user.role === 'staff') {
      const rep = await one(`SELECT * FROM daily_reports WHERE user_id = $1 AND work_date = $2`, [req.user.id, today()]);
      const pj = (v, d) => { try { return typeof v === 'string' ? JSON.parse(v) : (v || d); } catch { return d; } };
      if (rep) report = { tasks: pj(rep.tasks_done, []), counters: pj(rep.counters, {}), issue: rep.issue, updated: hhmm(rep.updated_at) };
    }
    res.render('financehr', {
      report,
      editing: req.query.ubah === '1' || !report,
      dept: { key: deptKey, ...departments[deptKey] },
      tab,
      base: tab === 'hrd' ? HR : FIN,
      cfg,
      empStatuses,
      departments,
      attendance,
      dateLabel: longDate(),
      flash: req.query.ok || null,
      error: req.query.err || null,
      fin: tab === 'finance' ? await financeData(date) : null,
      pay: tab === 'finance' ? await payrollData(thisMonth()) : null,
      tax: tab === 'finance' && isLead ? await taxData() : null,
      isLead,
      hrd: tab === 'hrd' ? await hrdData() : null,
      isToday: date === today(),
      rupiah,
    });
  } catch (err) {
    next(err);
  }
}

router.get(FIN + '/kerja', requireLogin, guardFin, (req, res, next) => renderPage(req, res, next, 'finance'));
router.get(HR + '/kerja', requireLogin, guardHr, (req, res, next) => renderPage(req, res, next, 'hrd'));

router.post(FIN + '/transaksi', requireLogin, guardFin, async (req, res, next) => {
  try {
    const type = req.body.type === 'pengeluaran' ? 'pengeluaran' : 'pemasukan';
    const cats = type === 'pemasukan' ? cfg.income : cfg.expense;
    const category = cats.includes(req.body.category) ? req.body.category : null;
    const amount = toAmount(req.body.amount);
    const method = cfg.methods.includes(req.body.method) ? req.body.method : cfg.methods[0];
    const date = validDate(req.body.tx_date) && req.body.tx_date <= today() ? req.body.tx_date : today();
    const note = String(req.body.note || '').trim().slice(0, 300) || null;
    if (!category) return res.redirect(`${FIN}/kerja?tanggal=${date}&err=kategori#transaksi`);
    if (amount <= 0) return res.redirect(`${FIN}/kerja?tanggal=${date}&err=nominal#transaksi`);
    await query(
      `INSERT INTO transactions (user_id, tx_date, type, category, amount, method, note) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [req.user.id, date, type, category, amount, method, note]
    );
    res.redirect(`${FIN}/kerja?tanggal=${date}&ok=transaksi#transaksi`);
  } catch (err) {
    next(err);
  }
});

router.post(FIN + '/transaksi/:id/hapus', requireLogin, guardFin, async (req, res, next) => {
  try {
    const t = await one(`SELECT * FROM transactions WHERE id = $1`, [Number(req.params.id) || 0]);
    if (!t) return res.redirect(`${FIN}/kerja#transaksi`);
    // Staff hanya bisa menghapus input sendiri di hari yang sama; manager & direksi bisa semua.
    const allowed = req.user.role !== 'staff' || (t.user_id === req.user.id && String(t.created_at && today(new Date(t.created_at))) === today());
    if (allowed) await query(`DELETE FROM transactions WHERE id = $1`, [t.id]);
    res.redirect(`${FIN}/kerja?tanggal=${t.tx_date}&ok=${allowed ? 'hapus' : ''}#transaksi`);
  } catch (err) {
    next(err);
  }
});

router.post(FIN + '/payroll', requireLogin, guardFin, async (req, res, next) => {
  try {
    const step = cfg.payrollSteps.find((s) => s.key === req.body.step);
    if (step) {
      const period = thisMonth();
      const existing = await one(`SELECT id FROM payroll_checks WHERE period = $1 AND step_key = $2`, [period, step.key]);
      if (existing) await query(`DELETE FROM payroll_checks WHERE id = $1`, [existing.id]);
      else await query(`INSERT INTO payroll_checks (period, step_key, done_by) VALUES ($1, $2, $3)`, [period, step.key, req.user.id]);
    }
    res.redirect(`${FIN}/kerja#payroll`);
  } catch (err) {
    next(err);
  }
});

router.post(FIN + '/pajak', requireLogin, guardFin, async (req, res, next) => {
  try {
    if (req.user.role === 'staff') return res.redirect(`${FIN}/kerja#pajak`);
    const step = cfg.taxSteps.find((s) => s.key === req.body.step);
    if (step) {
      const masa = prevMonth(thisMonth());
      const key = 'tax_' + step.key;
      const existing = await one(`SELECT id FROM payroll_checks WHERE period = $1 AND step_key = $2`, [masa, key]);
      if (existing) await query(`DELETE FROM payroll_checks WHERE id = $1`, [existing.id]);
      else await query(`INSERT INTO payroll_checks (period, step_key, done_by) VALUES ($1, $2, $3)`, [masa, key, req.user.id]);
    }
    res.redirect(`${FIN}/kerja#pajak`);
  } catch (err) {
    next(err);
  }
});

router.post(HR + '/lowongan', requireLogin, guardHr, async (req, res, next) => {
  try {
    const position = String(req.body.position || '').trim().slice(0, 120);
    const department = departments[req.body.department] ? req.body.department : null;
    const needed = Math.max(1, Math.min(99, parseInt(req.body.needed, 10) || 1));
    if (!position || !department) return res.redirect(`${HR}/kerja?err=lowongan`);
    await query(`INSERT INTO vacancies (position, department, needed) VALUES ($1, $2, $3)`, [position, department, needed]);
    res.redirect(`${HR}/kerja?ok=lowongan`);
  } catch (err) {
    next(err);
  }
});

router.post(HR + '/lowongan/:id', requireLogin, guardHr, async (req, res, next) => {
  try {
    const status = cfg.vacancyStatuses.includes(req.body.status) ? req.body.status : null;
    const candidates = Math.max(0, Math.min(9999, parseInt(req.body.candidates, 10) || 0));
    if (status) {
      await query(`UPDATE vacancies SET status = $1, candidates = $2, updated_at = NOW() WHERE id = $3`, [status, candidates, Number(req.params.id) || 0]);
    }
    res.redirect(`${HR}/kerja?ok=update`);
  } catch (err) {
    next(err);
  }
});

// Data HR karyawan: tanggal masuk, akhir probation, akhir kontrak, cuti.
router.get(HR + '/karyawan', requireLogin, guardHr, async (req, res, next) => {
  try {
    const emps = await query(
      `SELECT id, name, department, team, role, emp_status, join_date, probation_end, contract_end, leave_quota, leave_used
       FROM users WHERE active = TRUE AND role <> 'direksi' ORDER BY department, name`
    );
    res.render('hr-employees', { emps, departments, empStatuses, flash: req.query.ok || null });
  } catch (err) {
    next(err);
  }
});

router.post(HR + '/karyawan/:id', requireLogin, guardHr, async (req, res, next) => {
  try {
    const d = (v) => (validDate(v) ? v : null);
    const quota = Math.max(0, Math.min(60, parseInt(req.body.leave_quota, 10) || 0));
    const used = Math.max(0, Math.min(60, parseInt(req.body.leave_used, 10) || 0));
    const emp = empStatuses[req.body.emp_status] ? req.body.emp_status : null;
    const target = await one(`SELECT id, role FROM users WHERE id = $1`, [Number(req.params.id) || 0]);
    if (target && target.role !== 'direksi') {
      await query(
        `UPDATE users SET join_date = $1, probation_end = $2, contract_end = $3, leave_quota = $4, leave_used = $5, emp_status = COALESCE($6, emp_status) WHERE id = $7`,
        [d(req.body.join_date), d(req.body.probation_end), d(req.body.contract_end), quota, used, emp, target.id]
      );
    }
    res.redirect(`${HR}/karyawan?ok=1#k${req.params.id}`);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
