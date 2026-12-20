// Dashboard Marketing: engagement mingguan Instagram & TikTok.
// Sampai API Instagram / TikTok tersambung, angka mingguan diisi staff dari Insights / Analytics.
const express = require('express');
const { query, one } = require('../db');
const { departments } = require('../config/departments');
const { requireLogin } = require('../lib/auth');
const { today, hhmm, longDate } = require('../lib/time');

const router = express.Router();
const BASE = '/dept/marketing';

const platforms = {
  instagram: { name: 'Instagram', reachLabel: 'Jangkauan (akun terjangkau)' },
  tiktok: { name: 'TikTok', reachLabel: 'Penonton unik / jangkauan' },
};
const fields = [
  { key: 'views', label: 'Tayangan' },
  { key: 'likes', label: 'Suka' },
  { key: 'comments', label: 'Komentar' },
  { key: 'shares', label: 'Dibagikan' },
  { key: 'saves', label: 'Disimpan / favorit' },
  { key: 'followers_new', label: 'Pengikut baru' },
  { key: 'posts', label: 'Konten diposting' },
];

function guard(req, res, next) {
  const u = req.user;
  if (u.role === 'direksi' || u.department === 'marketing') return next();
  return res.status(403).render('error', { title: 'Akses ditolak', message: 'Halaman ini khusus Marketing dan direksi.' });
}

// Senin minggu ini (YYYY-MM-DD), waktu Jakarta.
function mondayOf(dateStr) {
  const d = new Date(dateStr + 'T00:00:00Z');
  const wd = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - (wd - 1));
  return d.toISOString().slice(0, 10);
}
function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const weekLabel = (start) => {
  const f = (s) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z'));
  return `${f(start)} – ${f(addDays(start, 6))}`;
};
const toInt = (v) => {
  const n = parseInt(String(v || '').replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? Math.min(n, 1e12) : 0;
};

function withEngagement(r) {
  const x = {};
  for (const k of ['reach', 'views', 'likes', 'comments', 'shares', 'saves', 'followers_new', 'posts']) x[k] = Number(r[k] || 0);
  const interactions = x.likes + x.comments + x.shares + x.saves;
  const base = x.reach || x.views;
  return { ...r, ...x, interactions, er: base ? (interactions / base) * 100 : null };
}

async function weeks(n) {
  const thisWeek = mondayOf(today());
  const list = [];
  for (let i = 0; i < n; i++) list.push(addDays(thisWeek, -7 * i));
  const rows = await query(`SELECT * FROM marketing_weekly WHERE week_start >= $1`, [list[list.length - 1]]);
  return list.map((w) => ({
    week: w,
    label: weekLabel(w),
    data: Object.fromEntries(Object.keys(platforms).map((p) => {
      const r = rows.find((x) => x.week_start === w && x.platform === p);
      return [p, r ? withEngagement(r) : null];
    })),
  }));
}

router.get(BASE + '/kerja', requireLogin, guard, async (req, res, next) => {
  try {
    const thisWeek = mondayOf(today());
    const lastWeek = addDays(thisWeek, -7);
    const week = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.minggu || '')) ? mondayOf(req.query.minggu) : lastWeek;
    const existing = await query(`SELECT * FROM marketing_weekly WHERE week_start = $1`, [week]);
    const a = req.user.role === 'direksi' ? null : await one(`SELECT * FROM attendance WHERE user_id = $1 AND work_date = $2`, [req.user.id, today()]);
    res.render('marketing', {
      dept: { key: 'marketing', ...departments.marketing },
      platforms, fields, week, weekLabel: weekLabel(week), thisWeek,
      weekOptions: Array.from({ length: 8 }, (_, i) => { const w = addDays(thisWeek, -7 * i); return { w, label: weekLabel(w) + (i === 0 ? ' (minggu ini)' : i === 1 ? ' (minggu lalu)' : '') }; }),
      current: Object.fromEntries(Object.keys(platforms).map((p) => [p, existing.find((x) => x.platform === p) || null])),
      history: await weeks(8),
      attendance: req.user.role === 'direksi' ? null : { clockIn: a ? hhmm(a.clock_in) : null, clockOut: a && a.clock_out ? hhmm(a.clock_out) : null },
      dateLabel: longDate(),
      flash: req.query.ok || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post(BASE + '/mingguan', requireLogin, guard, async (req, res, next) => {
  try {
    if (req.user.role === 'direksi') return res.redirect(`${BASE}/kerja`);
    const platform = platforms[req.body.platform] ? req.body.platform : null;
    const week = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.week || '')) ? mondayOf(req.body.week) : null;
    if (!platform || !week || week > mondayOf(today())) return res.redirect(`${BASE}/kerja`);
    const vals = { reach: toInt(req.body.reach) };
    for (const f of fields) vals[f.key] = toInt(req.body[f.key]);
    const ex = await one(`SELECT id FROM marketing_weekly WHERE platform = $1 AND week_start = $2`, [platform, week]);
    const cols = ['reach', ...fields.map((f) => f.key)];
    if (ex) {
      await query(
        `UPDATE marketing_weekly SET ${cols.map((c, i) => `${c} = $${i + 1}`).join(', ')}, entered_by = $${cols.length + 1}, source = 'manual', updated_at = NOW() WHERE id = $${cols.length + 2}`,
        [...cols.map((c) => vals[c]), req.user.id, ex.id]
      );
    } else {
      await query(
        `INSERT INTO marketing_weekly (platform, week_start, ${cols.join(', ')}, entered_by) VALUES ($1, $2, ${cols.map((_, i) => `$${i + 3}`).join(', ')}, $${cols.length + 3})`,
        [platform, week, ...cols.map((c) => vals[c]), req.user.id]
      );
    }
    res.redirect(`${BASE}/kerja?minggu=${week}&ok=${platform}`);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, weeks, platforms };
