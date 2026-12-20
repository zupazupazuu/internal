// Dashboard Operasional: input staff per tim (Packing, Admin marketplace, Admin stock,
// Purchasing) dan skor KPI bulanan + bonus.
const express = require('express');
const { query, one } = require('../db');
const { departments, empStatuses } = require('../config/departments');
const ops = require('../config/ops');
const { requireLogin } = require('../lib/auth');
const { today, hhmm, longDate, isLate, thisMonth, monthLabel } = require('../lib/time');

const router = express.Router();
const BASE = '/dept/operasional';
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));

function guard(req, res, next) {
  const u = req.user;
  if (u.role === 'direksi' || u.department === 'operasional') return next();
  return res.status(403).render('error', { title: 'Akses ditolak', message: 'Halaman ini khusus Operasional dan direksi.' });
}

function parseJson(v) {
  if (typeof v === 'string') {
    try { return JSON.parse(v); } catch { return {}; }
  }
  return v || {};
}

// Ambil nilai form sesuai definisi field tim.
function readFields(team, body) {
  const data = {};
  for (const f of team.fields) {
    const raw = body[f.key];
    if (f.type === 'number') {
      const n = parseInt(String(raw || '').replace(/[^0-9]/g, ''), 10);
      data[f.key] = Number.isFinite(n) ? Math.min(n, 10000000) : 0;
    } else if (f.type === 'decimal') {
      const n = parseFloat(String(raw || '').replace(',', '.'));
      data[f.key] = Number.isFinite(n) ? Math.max(0, Math.min(f.max || 1e9, n)) : '';
    } else if (f.type === 'date') {
      data[f.key] = validDate(raw) ? raw : '';
    } else if (f.type === 'select') {
      data[f.key] = f.options.includes(raw) ? raw : f.options[0];
    } else {
      data[f.key] = String(raw || '').trim().slice(0, 200);
    }
  }
  return data;
}

async function entriesFor(userId, teamKey, period) {
  const rows = await query(
    `SELECT * FROM ops_entries WHERE user_id = $1 AND team = $2 AND entry_date LIKE $3 ORDER BY entry_date DESC, id DESC`,
    [userId, teamKey, period + '-%']
  );
  return rows.map((r) => ({ ...r, data: parseJson(r.data) }));
}

// Skor KPI satu staff untuk satu bulan.
async function scoreFor(user, period = thisMonth()) {
  const teamKey = ops.teamOf(user.team);
  if (!teamKey) return null;
  const team = ops.teams[teamKey];
  const rows = await entriesFor(user.id, teamKey, period);
  const att = await query(`SELECT clock_in FROM attendance WHERE user_id = $1 AND work_date LIKE $2`, [user.id, period + '-%']);
  const manual = await query(`SELECT kpi_key, met FROM kpi_manual WHERE user_id = $1 AND period = $2`, [user.id, period]);
  const isCurrent = period === thisMonth();
  const ctx = {
    present: att.length,
    late: att.filter((a) => isLate(a.clock_in)).length,
    daysElapsed: isCurrent ? Number(today().slice(8, 10)) : 30,
  };
  const items = team.kpis.map((k) => {
    if (k.manual) {
      const m = manual.find((x) => x.kpi_key === k.key);
      return { ...k, actual: 'Dinilai manajer', met: m ? Boolean(m.met) : null };
    }
    const r = k.compute(rows, ctx);
    return { ...k, actual: r.actual, met: r.met };
  });
  const score = items.reduce((a, k) => a + (k.met ? k.points : 0), 0);
  const pending = items.filter((k) => k.met == null).length;
  return { teamKey, teamName: team.name, items, score, pending, bonus: ops.bonusFor(score), entries: rows.length, label: monthLabel(period) };
}

router.get(BASE + '/kerja', requireLogin, guard, async (req, res, next) => {
  try {
    const user = req.user;
    const teamKey = ops.teamOf(user.team);
    if (!teamKey) return res.redirect(BASE);
    const team = ops.teams[teamKey];
    const date = validDate(req.query.tanggal) && req.query.tanggal <= today() ? req.query.tanggal : today();
    const a = await one(`SELECT * FROM attendance WHERE user_id = $1 AND work_date = $2`, [user.id, today()]);
    const recent = await query(
      `SELECT * FROM ops_entries WHERE user_id = $1 AND team = $2 ORDER BY entry_date DESC, id DESC LIMIT 40`,
      [user.id, teamKey]
    );
    const entries = recent.map((r) => ({ ...r, data: parseJson(r.data) }));
    const editId = Number(req.query.ubah) || 0;
    let current = null;
    if (team.mode === 'daily') current = entries.find((e) => e.entry_date === date) || null;
    else if (editId) current = entries.find((e) => e.id === editId) || null;
    res.render('ops-staff', {
      dept: { key: 'operasional', ...departments.operasional },
      team, teamKey, date, current, entries,
      isToday: date === today(),
      today: today(),
      attendance: { clockIn: a ? hhmm(a.clock_in) : null, clockOut: a && a.clock_out ? hhmm(a.clock_out) : null },
      kpi: await scoreFor(user),
      dateLabel: longDate(),
      flash: req.query.ok || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post(BASE + '/input', requireLogin, guard, async (req, res, next) => {
  try {
    const teamKey = ops.teamOf(req.user.team);
    if (!teamKey || req.user.role === 'direksi') return res.redirect(BASE);
    const team = ops.teams[teamKey];
    const date = validDate(req.body.entry_date) && req.body.entry_date <= today() ? req.body.entry_date : today();
    const data = readFields(team, req.body);
    const id = Number(req.body.id) || 0;
    if (team.mode === 'daily') {
      const ex = await one(`SELECT id FROM ops_entries WHERE user_id = $1 AND team = $2 AND entry_date = $3`, [req.user.id, teamKey, date]);
      if (ex) await query(`UPDATE ops_entries SET data = $1, updated_at = NOW() WHERE id = $2`, [JSON.stringify(data), ex.id]);
      else await query(`INSERT INTO ops_entries (user_id, team, entry_date, data) VALUES ($1, $2, $3, $4)`, [req.user.id, teamKey, date, JSON.stringify(data)]);
      return res.redirect(`${BASE}/kerja?tanggal=${date}&ok=simpan`);
    }
    if (id) {
      await query(`UPDATE ops_entries SET entry_date = $1, data = $2, updated_at = NOW() WHERE id = $3 AND user_id = $4`, [date, JSON.stringify(data), id, req.user.id]);
    } else {
      await query(`INSERT INTO ops_entries (user_id, team, entry_date, data) VALUES ($1, $2, $3, $4)`, [req.user.id, teamKey, date, JSON.stringify(data)]);
    }
    res.redirect(`${BASE}/kerja?ok=simpan`);
  } catch (err) {
    next(err);
  }
});

// KPI semua staff Operasional (manager & direksi).
router.get(BASE + '/kpi', requireLogin, guard, async (req, res, next) => {
  try {
    if (req.user.role === 'staff') return res.redirect(`${BASE}/kerja`);
    const period = /^\d{4}-\d{2}$/.test(String(req.query.bulan || '')) ? req.query.bulan : thisMonth();
    const staff = await query(`SELECT id, name, team, emp_status FROM users WHERE department = 'operasional' AND role = 'staff' AND active = TRUE ORDER BY team, name`);
    const rows = [];
    for (const s of staff) rows.push({ ...s, statusLabel: empStatuses[s.emp_status], score: await scoreFor(s, period) });
    const openId = Number(req.query.staff) || (rows.find((r) => r.score) || {}).id || 0;
    res.render('ops-kpi', {
      dept: { key: 'operasional', ...departments.operasional },
      rows, period, periodLabel: monthLabel(period), isCurrent: period === thisMonth(), openId,
      bonusTiers: ops.bonusTiers, flash: req.query.ok || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post(BASE + '/kpi/:userId', requireLogin, guard, async (req, res, next) => {
  try {
    if (req.user.role === 'staff') return res.redirect(`${BASE}/kerja`);
    const target = await one(`SELECT id, team FROM users WHERE id = $1 AND department = 'operasional'`, [Number(req.params.userId) || 0]);
    const period = /^\d{4}-\d{2}$/.test(String(req.body.period || '')) ? req.body.period : thisMonth();
    const teamKey = target && ops.teamOf(target.team);
    const kpi = teamKey && ops.teams[teamKey].kpis.find((k) => k.manual && k.key === req.body.kpi);
    if (kpi) {
      const ex = await one(`SELECT id FROM kpi_manual WHERE user_id = $1 AND period = $2 AND kpi_key = $3`, [target.id, period, kpi.key]);
      if (req.body.met === 'clear') {
        if (ex) await query(`DELETE FROM kpi_manual WHERE id = $1`, [ex.id]);
      } else {
        const met = req.body.met === '1';
        if (ex) await query(`UPDATE kpi_manual SET met = $1, set_by = $2, updated_at = NOW() WHERE id = $3`, [met, req.user.id, ex.id]);
        else await query(`INSERT INTO kpi_manual (user_id, period, kpi_key, met, set_by) VALUES ($1, $2, $3, $4, $5)`, [target.id, period, kpi.key, met, req.user.id]);
      }
    }
    res.redirect(`${BASE}/kpi?bulan=${period}&staff=${target ? target.id : ''}#s${target ? target.id : ''}`);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, scoreFor };
