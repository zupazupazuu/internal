const crypto = require('crypto');
const { one } = require('../db');
const { departments } = require('../config/departments');

// Muat user yang login (kalau ada) dan buat token CSRF untuk setiap sesi.
async function loadUser(req, res, next) {
  try {
    if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
    res.locals.csrf = req.session.csrf;
    res.locals.user = null;
    if (req.session.userId) {
      const user = await one(`SELECT id, name, email, role, department, team, emp_status, active, onboarding_required, onboarding_step, onboarding_done_at FROM users WHERE id = $1`, [req.session.userId]);
      if (user && user.active) {
        req.user = user;
        res.locals.user = user;
      } else {
        req.session.userId = null;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

// Semua form POST wajib membawa token CSRF yang sama dengan sesi.
// Form upload (multipart) dicek di route-nya sendiri setelah file dibaca.
const MULTIPART_ROUTES = ['/dept/sales/laporan-live'];

function checkCsrf(req, res, next) {
  if (req.method !== 'POST') return next();
  if (MULTIPART_ROUTES.includes(req.path) && /^multipart\/form-data/i.test(req.headers['content-type'] || '')) return next();
  const sent = (req.body && req.body._csrf) || '';
  const expected = req.session.csrf || '';
  const ok = sent.length === expected.length && sent.length > 0 &&
    crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
  if (!ok) return res.status(403).render('error', { title: 'Sesi kedaluwarsa', message: 'Muat ulang halaman lalu coba lagi.' });
  next();
}

function requireLogin(req, res, next) {
  if (!req.user) return res.redirect('/login');
  next();
}

function requireDireksi(req, res, next) {
  if (!req.user) return res.redirect('/login');
  if (req.user.role !== 'direksi') return res.status(403).render('error', { title: 'Akses ditolak', message: 'Halaman ini khusus direksi.' });
  next();
}

// Staff & manager hanya boleh membuka dashboard departemennya sendiri. Direksi boleh semua.
function canOpenDept(user, deptKey) {
  if (!departments[deptKey]) return false;
  if (user.role === 'direksi') return true;
  return user.department === deptKey;
}

// Ke mana user diarahkan setelah login.
function homeFor(user) {
  if (user.role === 'direksi') return '/direksi';
  if (user.department && departments[user.department]) return `/dept/${user.department}`;
  return '/';
}

module.exports = { loadUser, checkCsrf, requireLogin, requireDireksi, canOpenDept, homeFor };
