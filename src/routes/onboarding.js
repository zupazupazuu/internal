// Onboarding karyawan baru: Employee Handbook (37 slide) yang wajib dibaca sampai habis
// dan dikonfirmasi sebelum karyawan bisa membuka dasbor dan menu lain.
const express = require('express');
const fs = require('fs');
const path = require('path');
const { query } = require('../db');
const { requireLogin, homeFor } = require('../lib/auth');

const router = express.Router();
const DIR = path.join(__dirname, '..', '..', 'content', 'onboarding');
const slides = JSON.parse(fs.readFileSync(path.join(DIR, 'slides.json'), 'utf8'));
const TOTAL = slides.length;

const pending = (u) => !!u && u.onboarding_required && !u.onboarding_done_at;

// Selama onboarding belum selesai, semua halaman lain diarahkan ke /onboarding.
const ALLOWED = [/^\/onboarding(\/|$)/, /^\/logout$/, /^\/akun\/password$/, /^\/style\.css$/, /^\/health$/, /^\/favicon/];
function gate(req, res, next) {
  if (pending(req.user) && !ALLOWED.some((r) => r.test(req.path))) {
    if (req.method === 'GET') return res.redirect('/onboarding');
    return res.status(403).render('error', { title: 'Selesaikan onboarding dulu', message: 'Baca Employee Handbook sampai selesai untuk membuka menu lain.' });
  }
  res.locals.onboardingPending = pending(req.user);
  next();
}

router.get('/onboarding', requireLogin, (req, res) => {
  const u = req.user;
  const seen = Math.min(TOTAL, Number(u.onboarding_step) || 0);
  let n = parseInt(req.query.slide, 10);
  if (!Number.isFinite(n)) n = pending(u) ? Math.min(TOTAL, seen + 1) : 1;
  n = Math.max(1, Math.min(TOTAL, n));
  // Karyawan yang wajib onboarding tidak bisa melompat jauh ke depan.
  if (pending(u) && n > seen + 1) n = seen + 1;
  res.render('onboarding', { slide: slides[n - 1], n, total: TOTAL, seen, pendingOb: pending(u), done: !!u.onboarding_done_at, slides, err: !!req.query.err });
});

router.post('/onboarding/lanjut', requireLogin, async (req, res, next) => {
  try {
    const n = Math.max(1, Math.min(TOTAL, parseInt(req.body.slide, 10) || 1));
    if (n > (Number(req.user.onboarding_step) || 0)) await query(`UPDATE users SET onboarding_step = $1 WHERE id = $2`, [n, req.user.id]);
    res.redirect(`/onboarding?slide=${Math.min(TOTAL, n + 1)}`);
  } catch (err) {
    next(err);
  }
});

router.post('/onboarding/selesai', requireLogin, async (req, res, next) => {
  try {
    const u = req.user;
    if ((Number(u.onboarding_step) || 0) < TOTAL - 1 || req.body.setuju !== '1') return res.redirect(`/onboarding?slide=${TOTAL}&err=1`);
    await query(`UPDATE users SET onboarding_step = $1, onboarding_done_at = NOW() WHERE id = $2`, [TOTAL, u.id]);
    res.redirect(homeFor(u) + (homeFor(u).includes('?') ? '&' : '?') + 'ok=onboarding');
  } catch (err) {
    next(err);
  }
});

router.get('/onboarding/img/:file', requireLogin, (req, res) => {
  const f = req.params.file;
  if (!/^slide\d{2}\.webp$/.test(f)) return res.status(404).end();
  res.set('Cache-Control', 'private, max-age=604800');
  res.sendFile(path.join(DIR, 'img', f));
});

module.exports = { router, gate, TOTAL };
