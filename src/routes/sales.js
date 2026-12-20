// Dashboard Sales: laporan harian host live / admin (sesuai live.zupazupazuu.id)
// dan rekap bulanan untuk manager (omset & diskon live).
const express = require('express');
const multer = require('multer');
const { query, one } = require('../db');
const { departments } = require('../config/departments');
const { requireLogin } = require('../lib/auth');
const { today, hhmm, longDate, thisMonth, monthLabel } = require('../lib/time');

const router = express.Router();
const BASE = '/dept/sales';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

function guard(req, res, next) {
  const u = req.user;
  if (u.role === 'direksi' || u.department === 'sales') return next();
  return res.status(403).render('error', { title: 'Akses ditolak', message: 'Halaman ini khusus Sales dan direksi.' });
}

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const durasi = (m) => `${Math.floor(Number(m || 0) / 60)} jam ${Number(m || 0) % 60} menit`;
const toInt = (v, max = 1e12) => {
  const n = parseInt(String(v || '').replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? Math.min(n, max) : 0;
};
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));

// Form multipart: token CSRF dicek di sini setelah body terbaca.
function csrfAfterUpload(req, res, next) {
  const crypto = require('crypto');
  const sent = String((req.body && req.body._csrf) || '');
  const expected = req.session.csrf || '';
  const ok = sent.length === expected.length && sent.length > 0 && crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
  if (!ok) return res.status(403).render('error', { title: 'Sesi kedaluwarsa', message: 'Muat ulang halaman lalu coba lagi.' });
  next();
}

router.get(BASE + '/kerja', requireLogin, guard, async (req, res, next) => {
  try {
    if (req.user.role !== 'staff') return res.redirect(BASE);
    const date = validDate(req.query.tanggal) && req.query.tanggal <= today() ? req.query.tanggal : today();
    const current = await one(`SELECT * FROM sales_reports WHERE user_id = $1 AND report_date = $2`, [req.user.id, date]);
    const history = await query(
      `SELECT id, report_date, live_minutes, revenue, discount, screenshot_id FROM sales_reports WHERE user_id = $1 ORDER BY report_date DESC LIMIT 31`,
      [req.user.id]
    );
    const a = await one(`SELECT * FROM attendance WHERE user_id = $1 AND work_date = $2`, [req.user.id, today()]);
    const isAdmin = !/host/i.test(req.user.team || '') && !/spg/i.test(req.user.team || '') ? true : false;
    res.render('sales-staff', {
      dept: { key: 'sales', ...departments.sales },
      date, today: today(), current, history, rupiah, durasi,
      isHost: /host/i.test(req.user.team || ''),
      isAdmin,
      editing: req.query.ubah === '1' || !current,
      attendance: { clockIn: a ? hhmm(a.clock_in) : null, clockOut: a && a.clock_out ? hhmm(a.clock_out) : null },
      dateLabel: longDate(),
      flash: req.query.ok || null,
      error: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post(BASE + '/laporan-live', requireLogin, guard, upload.single('screenshot'), csrfAfterUpload, async (req, res, next) => {
  try {
    if (req.user.role !== 'staff') return res.redirect(BASE);
    const date = validDate(req.body.report_date) && req.body.report_date <= today() ? req.body.report_date : today();
    const demand = String(req.body.demand || '').trim().slice(0, 2000);
    const highlight = String(req.body.highlight || '').trim().slice(0, 2000);
    if (!demand || !highlight) return res.redirect(`${BASE}/kerja?tanggal=${date}&ubah=1&err=wajib`);
    const minutes = Math.min(toInt(req.body.jam, 24) * 60 + toInt(req.body.menit, 59), 24 * 60);
    const revenue = toInt(req.body.revenue);
    const discount = toInt(req.body.discount);
    const violation = req.body.violation !== 'tidak';
    const display = req.body.display !== 'tidak';
    const suggestion = String(req.body.suggestion || '').trim().slice(0, 2000) || null;
    let screenshotId = null;
    if (req.file) {
      const up = await query(`INSERT INTO uploads (user_id, mime, data) VALUES ($1, $2, $3) RETURNING id`, [req.user.id, req.file.mimetype, req.file.buffer]);
      screenshotId = up[0].id;
    }
    const ex = await one(`SELECT id, screenshot_id FROM sales_reports WHERE user_id = $1 AND report_date = $2`, [req.user.id, date]);
    if (ex) {
      await query(
        `UPDATE sales_reports SET demand = $1, highlight = $2, screenshot_id = $3, live_minutes = $4, revenue = $5, discount = $6,
         violation_check = $7, display_check = $8, suggestion = $9, updated_at = NOW() WHERE id = $10`,
        [demand, highlight, screenshotId || ex.screenshot_id, minutes, revenue, discount, violation, display, suggestion, ex.id]
      );
    } else {
      await query(
        `INSERT INTO sales_reports (user_id, report_date, demand, highlight, screenshot_id, live_minutes, revenue, discount, violation_check, display_check, suggestion)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [req.user.id, date, demand, highlight, screenshotId, minutes, revenue, discount, violation, display, suggestion]
      );
    }
    res.redirect(`${BASE}/kerja?tanggal=${date}&ok=laporan`);
  } catch (err) {
    next(err);
  }
});

// Gambar bukti screenshot: hanya pemilik, akun Sales (manager), dan direksi.
router.get(BASE + '/bukti/:id', requireLogin, guard, async (req, res, next) => {
  try {
    const up = await one(`SELECT * FROM uploads WHERE id = $1`, [Number(req.params.id) || 0]);
    if (!up) return res.status(404).end();
    if (req.user.role === 'staff' && up.user_id !== req.user.id) return res.status(403).end();
    res.set('Content-Type', up.mime);
    res.set('Cache-Control', 'private, max-age=86400');
    res.send(up.data);
  } catch (err) {
    next(err);
  }
});

// Rekap bulanan untuk manager & direksi.
router.get(BASE + '/rekap', requireLogin, guard, async (req, res, next) => {
  try {
    if (req.user.role === 'staff') return res.redirect(`${BASE}/kerja`);
    const period = /^\d{4}-\d{2}$/.test(String(req.query.bulan || '')) ? req.query.bulan : thisMonth();
    const rows = await query(
      `SELECT r.*, u.name, u.team FROM sales_reports r JOIN users u ON u.id = r.user_id WHERE r.report_date LIKE $1 ORDER BY r.report_date DESC, u.name`,
      [period + '-%']
    );
    const list = rows.map((r) => ({ ...r, revenue: Number(r.revenue), discount: Number(r.discount), live_minutes: Number(r.live_minutes) }));
    const total = {
      revenue: list.reduce((a, r) => a + r.revenue, 0),
      discount: list.reduce((a, r) => a + r.discount, 0),
      minutes: list.reduce((a, r) => a + r.live_minutes, 0),
      reports: list.length,
      violationNo: list.filter((r) => !r.violation_check).length,
      displayNo: list.filter((r) => !r.display_check).length,
    };
    const byHost = {};
    for (const r of list) {
      const k = r.user_id;
      byHost[k] = byHost[k] || { name: r.name, team: r.team, revenue: 0, discount: 0, minutes: 0, days: 0 };
      byHost[k].revenue += r.revenue;
      byHost[k].discount += r.discount;
      byHost[k].minutes += r.live_minutes;
      byHost[k].days += 1;
    }
    // 6 bulan terakhir untuk tren.
    const months = [];
    const [y, m] = period.split('-').map(Number);
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1 - i, 15));
      months.push(d.toISOString().slice(0, 7));
    }
    const trend = [];
    for (const p of months) {
      const t = await one(`SELECT COALESCE(SUM(revenue), 0) AS rev, COALESCE(SUM(discount), 0) AS disc FROM sales_reports WHERE report_date LIKE $1`, [p + '-%']);
      trend.push({ period: p, label: monthLabel(p), revenue: Number(t.rev), discount: Number(t.disc) });
    }
    res.render('sales-rekap', {
      dept: { key: 'sales', ...departments.sales },
      period, periodLabel: monthLabel(period), list, total, hosts: Object.values(byHost).sort((a, b) => b.revenue - a.revenue),
      trend, rupiah, durasi,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
