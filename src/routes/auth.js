const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { one, query } = require('../db');
const { homeFor, requireLogin } = require('../lib/auth');

const router = express.Router();

// Hanya percobaan GAGAL yang dihitung, per alamat IP + email. Jadi banyak karyawan
// yang login dari WiFi kantor yang sama tidak saling mengunci.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${rateLimit.ipKeyGenerator ? rateLimit.ipKeyGenerator(req.ip) : req.ip}|${String((req.body && req.body.email) || '').trim().toLowerCase()}`,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => res.status(429).render('login', { error: 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.', email: '' }),
});

router.get('/login', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));
  res.render('login', { error: null, email: '' });
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await one(`SELECT * FROM users WHERE email = $1`, [email]);
    const ok = user && user.active && (await bcrypt.compare(password, user.password_hash));
    if (!ok) return res.status(401).render('login', { error: 'Email atau kata sandi salah.', email });
    req.session.userId = user.id;
    res.redirect(homeFor(user));
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  req.session = null;
  res.redirect('/');
});

router.get('/akun/password', requireLogin, (req, res) => {
  res.render('password', { error: null, done: false });
});

router.post('/akun/password', requireLogin, async (req, res, next) => {
  try {
    const { current, next: newPass, confirm } = req.body;
    const user = await one(`SELECT password_hash FROM users WHERE id = $1`, [req.user.id]);
    if (!(await bcrypt.compare(String(current || ''), user.password_hash))) {
      return res.status(400).render('password', { error: 'Kata sandi lama salah.', done: false });
    }
    if (String(newPass || '').length < 8) {
      return res.status(400).render('password', { error: 'Kata sandi baru minimal 8 karakter.', done: false });
    }
    if (newPass !== confirm) {
      return res.status(400).render('password', { error: 'Ulangi kata sandi baru dengan sama persis.', done: false });
    }
    await query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [await bcrypt.hash(newPass, 10), req.user.id]);
    res.render('password', { error: null, done: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
