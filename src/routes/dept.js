const express = require('express');
const { query, one } = require('../db');
const { departments, empStatuses } = require('../config/departments');
const { requireLogin, canOpenDept } = require('../lib/auth');
const { today, hhmm, longDate, isLate, thisMonth, monthLabel } = require('../lib/time');
const opsCfg = require('../config/ops');

const router = express.Router();

function deptGuard(req, res, next) {
  const key = req.params.dept;
  if (!departments[key]) return res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Departemen tidak dikenal.' });
  if (!canOpenDept(req.user, key)) return res.status(403).render('error', { title: 'Akses ditolak', message: 'Kamu hanya bisa membuka dasbor departemenmu sendiri.' });
  req.dept = { key, ...departments[key] };
  next();
}

async function attendanceToday(userId) {
  return one(`SELECT * FROM attendance WHERE user_id = $1 AND work_date = $2`, [userId, today()]);
}

function parseJson(v, fallback) {
  if (v == null) return fallback;
  if (typeof v === 'string') {
    try { return JSON.parse(v); } catch { return fallback; }
  }
  return v;
}

// Data tim untuk tampilan manager (juga dipakai direksi).
async function teamOverview(deptKey) {
  const date = today();
  const staff = await query(
    `SELECT id, name, team, emp_status FROM users WHERE department = $1 AND role = 'staff' AND active = TRUE ORDER BY name`,
    [deptKey]
  );
  const att = await query(
    `SELECT a.* FROM attendance a JOIN users u ON u.id = a.user_id WHERE u.department = $1 AND a.work_date = $2`,
    [deptKey, date]
  );
  const reps = await query(
    `SELECT r.* FROM daily_reports r WHERE r.department = $1 AND r.work_date = $2`,
    [deptKey, date]
  );
  const taskCount = departments[deptKey].tasks.length;
  // Operasional (tim ber-KPI): "lapor" = ada input / pembaruan data hari ini.
  const opsToday = deptKey === 'operasional'
    ? (await query(`SELECT user_id, entry_date, updated_at FROM ops_entries WHERE updated_at > NOW() - INTERVAL '2 days'`))
        .filter((x) => x.entry_date === date || today(new Date(x.updated_at)) === date)
    : [];
  const salesToday = deptKey === 'sales' ? await query(`SELECT user_id FROM sales_reports WHERE report_date = $1`, [date]) : [];
  // Finance & GA: "lapor" = sudah input transaksi hari ini.
  const txCount = deptKey === 'finance_ga'
    ? await query(`SELECT user_id, COUNT(*)::int AS n FROM transactions WHERE tx_date = $1 GROUP BY user_id`, [date])
    : [];
  const rows = staff.map((s) => {
    const a = att.find((x) => x.user_id === s.id);
    let r = reps.find((x) => x.user_id === s.id);
    let done = r ? parseJson(r.tasks_done, []).length : 0;
    if (deptKey === 'finance_ga') {
      const t = txCount.find((x) => x.user_id === s.id);
      r = t ? { id: null, issue: null } : null;
      done = t ? Number(t.n) : 0;
    }
    if (deptKey === 'sales') {
      const sr = salesToday.find((x) => x.user_id === s.id);
      r = sr ? { id: null, issue: null } : null;
      done = sr ? 1 : 0;
    }
    if (deptKey === 'operasional' && opsCfg.teamOf(s.team)) {
      const n = opsToday.filter((x) => x.user_id === s.id).length;
      r = n ? { id: null, issue: null } : null;
      done = n;
    }
    return {
      ...s,
      statusLabel: empStatuses[s.emp_status] || s.emp_status,
      clockIn: a ? hhmm(a.clock_in) : null,
      clockOut: a && a.clock_out ? hhmm(a.clock_out) : null,
      late: a ? isLate(a.clock_in) : false,
      report: r ? { id: r.id, done, total: deptKey === 'finance_ga' || deptKey === 'sales' || (deptKey === 'operasional' && opsCfg.teamOf(s.team)) ? null : taskCount, issue: r.issue } : null,
    };
  });
  const summary = {
    staff: rows.length,
    present: rows.filter((r) => r.clockIn).length,
    late: rows.filter((r) => r.late).length,
    reported: rows.filter((r) => r.report).length,
    issues: rows.filter((r) => r.report && r.report.issue && r.report.issue !== 'Tidak ada').length,
    checklistPct: (() => {
      const withRep = rows.filter((r) => r.report);
      if (!withRep.length) return null;
      const sum = withRep.reduce((acc, r) => acc + r.report.done / (r.report.total || 1), 0);
      return Math.round((sum / withRep.length) * 100);
    })(),
  };
  // Total hitungan semua staff hari ini.
  const totals = {};
  for (const c of departments[deptKey].counters) totals[c.key] = 0;
  for (const r of reps) {
    const c = parseJson(r.counters, {});
    for (const k of Object.keys(totals)) totals[k] += Number(c[k] || 0);
  }
  return { rows, summary, totals };
}

// Ringkasan bulan berjalan untuk laporan bulanan manager.
async function monthOverview(deptKey, period = thisMonth()) {
  const like = period + '-%';
  const staffCount = (await one(`SELECT COUNT(*)::int AS n FROM users WHERE department = $1 AND role = 'staff' AND active = TRUE`, [deptKey])).n;
  const reps = await query(`SELECT counters, issue FROM daily_reports WHERE department = $1 AND work_date LIKE $2`, [deptKey, like]);
  const attRows = await query(
    `SELECT a.clock_in FROM attendance a JOIN users u ON u.id = a.user_id WHERE u.department = $1 AND u.role = 'staff' AND a.work_date LIKE $2`,
    [deptKey, like]
  );
  const totals = {};
  for (const c of departments[deptKey].counters) totals[c.key] = 0;
  const issueCount = {};
  for (const r of reps) {
    const c = parseJson(r.counters, {});
    for (const k of Object.keys(totals)) totals[k] += Number(c[k] || 0);
    if (r.issue && r.issue !== 'Tidak ada') issueCount[r.issue] = (issueCount[r.issue] || 0) + 1;
  }
  const topIssue = Object.entries(issueCount).sort((a, b) => b[1] - a[1])[0];
  return {
    period,
    label: monthLabel(period),
    staffCount: Number(staffCount),
    reports: reps.length,
    attendanceDays: attRows.length,
    lateDays: attRows.filter((a) => isLate(a.clock_in)).length,
    totals,
    topIssue: topIssue ? `${topIssue[0]} (${topIssue[1]}×)` : 'Tidak ada',
  };
}

router.get('/dept/:dept', requireLogin, deptGuard, async (req, res, next) => {
  try {
    const user = req.user;
    const dept = req.dept;
    const att = user.role === 'direksi' ? null : await attendanceToday(user.id);
    const attendance = {
      clockIn: att ? hhmm(att.clock_in) : null,
      clockOut: att && att.clock_out ? hhmm(att.clock_out) : null,
    };
    const base = { dept, attendance, dateLabel: longDate(), flash: req.query.ok || null };

    if (user.role === 'staff' && dept.key === 'finance_ga') return res.redirect('/dept/finance_ga/kerja');
    if (user.role === 'staff' && dept.key === 'hrd') return res.redirect('/dept/hrd/kerja');
    if (user.role === 'staff' && dept.key === 'operasional' && opsCfg.teamOf(user.team)) return res.redirect('/dept/operasional/kerja');
    if (user.role === 'staff' && dept.key === 'sales') return res.redirect('/dept/sales/kerja');
    if (user.role === 'staff' && dept.key === 'marketing') return res.redirect('/dept/marketing/kerja');
    if (user.role === 'staff') {
      const rep = await one(`SELECT * FROM daily_reports WHERE user_id = $1 AND work_date = $2`, [user.id, today()]);
      const report = rep
        ? { tasks: parseJson(rep.tasks_done, []), counters: parseJson(rep.counters, {}), issue: rep.issue, updated: hhmm(rep.updated_at) }
        : null;
      return res.render('dept-staff', { ...base, report, editing: req.query.ubah === '1' || !report });
    }

    const team = await teamOverview(dept.key);
    const month = await monthOverview(dept.key);
    const mgrReport = await one(
      `SELECT m.*, u.name FROM manager_reports m JOIN users u ON u.id = m.user_id WHERE m.department = $1 AND m.period = $2 ORDER BY m.updated_at DESC LIMIT 1`,
      [dept.key, month.period]
    );
    res.render('dept-manager', { ...base, team, month, mgrReport, empStatuses, editing: req.query.ubah === '1' || !mgrReport });
  } catch (err) {
    next(err);
  }
});

router.post('/dept/:dept/absen', requireLogin, deptGuard, async (req, res, next) => {
  try {
    if (req.user.role === 'direksi') return res.redirect(`/dept/${req.dept.key}`);
    const date = today();
    const att = await attendanceToday(req.user.id);
    if (!att) {
      await query(`INSERT INTO attendance (user_id, work_date, clock_in) VALUES ($1, $2, NOW())`, [req.user.id, date]);
      return res.redirect(`/dept/${req.dept.key}?ok=masuk`);
    }
    if (!att.clock_out) {
      await query(`UPDATE attendance SET clock_out = NOW() WHERE id = $1`, [att.id]);
      return res.redirect(`/dept/${req.dept.key}?ok=pulang`);
    }
    res.redirect(`/dept/${req.dept.key}`);
  } catch (err) {
    next(err);
  }
});

router.post('/dept/:dept/laporan', requireLogin, deptGuard, async (req, res, next) => {
  try {
    if (req.user.role !== 'staff') return res.redirect(`/dept/${req.dept.key}`);
    const dept = req.dept;
    const picked = [].concat(req.body.tasks || []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < dept.tasks.length);
    const tasksDone = [...new Set(picked)].map((i) => dept.tasks[i]);
    const counters = {};
    for (const c of dept.counters) {
      const n = parseInt(req.body[`c_${c.key}`], 10);
      counters[c.key] = Number.isFinite(n) && n >= 0 ? Math.min(n, 100000) : 0;
    }
    const issue = dept.issues.includes(req.body.issue) ? req.body.issue : 'Tidak ada';
    const date = today();
    const existing = await one(`SELECT id FROM daily_reports WHERE user_id = $1 AND work_date = $2`, [req.user.id, date]);
    if (existing) {
      await query(
        `UPDATE daily_reports SET tasks_done = $1, counters = $2, issue = $3, updated_at = NOW() WHERE id = $4`,
        [JSON.stringify(tasksDone), JSON.stringify(counters), issue, existing.id]
      );
    } else {
      await query(
        `INSERT INTO daily_reports (user_id, department, work_date, tasks_done, counters, issue) VALUES ($1, $2, $3, $4, $5, $6)`,
        [req.user.id, dept.key, date, JSON.stringify(tasksDone), JSON.stringify(counters), issue]
      );
    }
    res.redirect(dept.key === 'hrd' ? '/dept/hrd/kerja?ok=laporan#laporan-harian' : `/dept/${dept.key}?ok=laporan`);
  } catch (err) {
    next(err);
  }
});

router.get('/dept/:dept/laporan/:id', requireLogin, deptGuard, async (req, res, next) => {
  try {
    if (req.user.role === 'staff') return res.redirect(`/dept/${req.dept.key}`);
    const rep = await one(
      `SELECT r.*, u.name, u.team FROM daily_reports r JOIN users u ON u.id = r.user_id WHERE r.id = $1 AND r.department = $2`,
      [Number(req.params.id) || 0, req.dept.key]
    );
    if (!rep) return res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Laporan tidak ditemukan.' });
    res.render('report-detail', {
      dept: req.dept,
      rep: { ...rep, tasks: parseJson(rep.tasks_done, []), counters: parseJson(rep.counters, {}), updated: hhmm(rep.updated_at) },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/dept/:dept/laporan-bulanan', requireLogin, deptGuard, async (req, res, next) => {
  try {
    if (req.user.role !== 'manager') return res.redirect(`/dept/${req.dept.key}`);
    const targets = ['Tercapai', 'Hampir', 'Tidak tercapai'];
    const target = targets.includes(req.body.target) ? req.body.target : 'Hampir';
    const mainIssue = [...req.dept.issues, 'Kurang orang'].includes(req.body.main_issue) ? req.body.main_issue : 'Tidak ada';
    const needs = req.body.putusan === 'Ya';
    const note = String(req.body.note || '').slice(0, 1000);
    const period = thisMonth();
    const existing = await one(`SELECT id FROM manager_reports WHERE user_id = $1 AND period = $2`, [req.user.id, period]);
    if (existing) {
      await query(
        `UPDATE manager_reports SET target = $1, main_issue = $2, needs_decision = $3, note = $4, updated_at = NOW() WHERE id = $5`,
        [target, mainIssue, needs, note, existing.id]
      );
    } else {
      await query(
        `INSERT INTO manager_reports (user_id, department, period, target, main_issue, needs_decision, note) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [req.user.id, req.dept.key, period, target, mainIssue, needs, note]
      );
    }
    res.redirect(`/dept/${req.dept.key}?ok=bulanan`);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, teamOverview, monthOverview };
