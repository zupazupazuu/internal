const express = require('express');
const { query, one } = require('../db');
const { departments, roles, empStatuses } = require('../config/departments');
const { requireDireksi } = require('../lib/auth');
const { longDate, thisMonth, monthLabel } = require('../lib/time');
const { teamOverview, monthOverview } = require('./dept');

const router = express.Router();


router.get('/direksi', requireDireksi, async (req, res, next) => {
  try {
    const period = thisMonth();
    const deptCards = [];
    for (const [key, d] of Object.entries(departments)) {
      const team = await teamOverview(key);
      const month = await monthOverview(key, period);
      const mgr = await one(
        `SELECT m.*, u.name FROM manager_reports m JOIN users u ON u.id = m.user_id WHERE m.department = $1 AND m.period = $2 ORDER BY m.updated_at DESC LIMIT 1`,
        [key, period]
      );
      const managers = await query(`SELECT name FROM users WHERE department = $1 AND role = 'manager' AND active = TRUE`, [key]);
      deptCards.push({ key, name: d.name, summary: team.summary, month, mgr, managers: managers.map((m) => m.name) });
    }
    const counts = await query(`SELECT emp_status, COUNT(*)::int AS n FROM users WHERE active = TRUE AND role <> 'direksi' GROUP BY emp_status`);
    const byStatus = Object.fromEntries(Object.keys(empStatuses).map((k) => [k, 0]));
    for (const c of counts) byStatus[c.emp_status] = Number(c.n);
    const totalActive = Object.values(byStatus).reduce((a, b) => a + b, 0);
    // Rating toko terbaru (diisi manual harian oleh Admin marketplace).
    const mpRows = await query(`SELECT entry_date, data FROM ops_entries WHERE team = 'mp' ORDER BY entry_date DESC LIMIT 60`);
    const lastOf = (k, alt) => {
      for (const r of mpRows) {
        const d = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
        const v = d[k] !== '' && d[k] != null ? d[k] : alt ? d[alt] : null;
        if (v !== '' && v != null) return { value: Number(v), date: r.entry_date };
      }
      return null;
    };
    const ratings = { shopee: lastOf('rating_shopee', 'rating'), tiktok: lastOf('rating_tiktok') };
    res.render('direksi', { deptCards, byStatus, totalActive, empStatuses, dateLabel: longDate(), monthName: monthLabel(period), ratings });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
