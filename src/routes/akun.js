// Kelola akun karyawan.
//   /direksi/karyawan  → direksi: semua akun, termasuk membuat akun direksi dan akun awal.
//   /dept/hrd/akun     → tim HRD (staf & manajer): akun staf & manajer semua departemen.
// Akun baru yang dibuat di sini WAJIB menyelesaikan onboarding sebelum bisa membuka halaman lain.
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { query, one } = require('../db');
const { departments, roles, empStatuses } = require('../config/departments');
const { requireLogin } = require('../lib/auth');
const akunAwal = require('../config/akun-awal');

const router = express.Router();

function randomPassword() {
  // 12 karakter tanpa huruf yang mirip (0/O, 1/l).
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.randomBytes(12), (b) => chars[b % chars.length]).join('');
}

const AREAS = {
  direksi: { base: '/direksi/karyawan', badge: 'Dasbor · direksi', allow: (u) => u.role === 'direksi', direksi: true },
  hrd: { base: '/dept/hrd/akun', badge: 'HRD · Akun karyawan', allow: (u) => u.role === 'direksi' || u.department === 'hrd', direksi: false },
};

const listUsers = (area) =>
  query(
    `SELECT id, name, email, role, department, team, emp_status, active, onboarding_required, onboarding_step, onboarding_done_at
     FROM users ${area.direksi ? '' : "WHERE role <> 'direksi'"} ORDER BY active DESC, department NULLS FIRST, role DESC, name`
  );

function mount(key) {
  const area = AREAS[key];
  const guard = (req, res, next) => (area.allow(req.user) ? next() : res.status(403).render('error', { title: 'Akses ditolak', message: 'Halaman ini khusus HRD dan direksi.' }));
  // Akun target yang boleh diubah dari area ini (HRD tidak boleh mengubah akun direksi).
  const target = async (id) => {
    const u = await one(`SELECT id, email, role FROM users WHERE id = $1`, [Number(id) || 0]);
    if (!u || (!area.direksi && u.role === 'direksi')) return null;
    return u;
  };
  const page = async (res, extra = {}, status = 200) =>
    res.status(status).render('users', {
      users: await listUsers(area), departments, roles: area.direksi ? roles : Object.fromEntries(Object.entries(roles).filter(([k]) => k !== 'direksi')),
      empStatuses, base: area.base, badge: area.badge, canDireksi: area.direksi, created: null, createdList: null, error: null, ...extra,
    });

  router.get(area.base, requireLogin, guard, async (req, res, next) => {
    try { await page(res); } catch (err) { next(err); }
  });

  router.post(area.base, requireLogin, guard, async (req, res, next) => {
    try {
      const name = String(req.body.name || '').trim();
      const email = String(req.body.email || '').trim().toLowerCase();
      let role = roles[req.body.role] ? req.body.role : 'staff';
      if (!area.direksi && role === 'direksi') role = 'staff';
      const department = role === 'direksi' ? null : (departments[req.body.department] ? req.body.department : null);
      const team = String(req.body.team || '').trim() || null;
      const emp = empStatuses[req.body.emp_status] ? req.body.emp_status : 'probation';
      const joinDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body.join_date || '') ? req.body.join_date : null;
      const typed = String(req.body.password || '');
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return page(res, { error: 'Isi nama dan email yang benar.' }, 400);
      if (role !== 'direksi' && !department) return page(res, { error: 'Pilih departemen.' }, 400);
      if (typed && typed.length < 8) return page(res, { error: 'Kata sandi minimal 8 karakter, atau kosongkan supaya dibuatkan otomatis.' }, 400);
      if (await one(`SELECT id FROM users WHERE email = $1`, [email])) return page(res, { error: 'Email ini sudah dipakai akun lain.' }, 400);
      const password = typed || randomPassword();
      await query(
        `INSERT INTO users (name, email, password_hash, role, department, team, emp_status, join_date, onboarding_required) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [name, email, await bcrypt.hash(password, 10), role, department, team, emp, joinDate, role !== 'direksi']
      );
      await page(res, { created: { email, password, onboarding: role !== 'direksi' } });
    } catch (err) {
      next(err);
    }
  });

  router.post(area.base + '/:id/ubah', requireLogin, guard, async (req, res, next) => {
    try {
      const u = await target(req.params.id);
      if (!u) return res.redirect(area.base);
      const name = String(req.body.name || '').trim();
      const email = String(req.body.email || '').trim().toLowerCase();
      const team = String(req.body.team || '').trim() || null;
      const department = u.role === 'direksi' ? null : (departments[req.body.department] ? req.body.department : undefined);
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return page(res, { error: 'Isi nama dan email yang benar.' }, 400);
      if (await one(`SELECT id FROM users WHERE email = $1 AND id <> $2`, [email, u.id])) return page(res, { error: 'Email ini sudah dipakai akun lain.' }, 400);
      await query(`UPDATE users SET name = $1, email = $2, team = $3 WHERE id = $4`, [name, email, team, u.id]);
      if (department) await query(`UPDATE users SET department = $1 WHERE id = $2`, [department, u.id]);
      res.redirect(area.base);
    } catch (err) {
      next(err);
    }
  });

  router.post(area.base + '/:id/reset', requireLogin, guard, async (req, res, next) => {
    try {
      const u = await target(req.params.id);
      if (!u || u.id === req.user.id) return res.redirect(area.base);
      const typed = String(req.body.password || '');
      if (typed && typed.length < 8) return page(res, { error: 'Kata sandi minimal 8 karakter.' }, 400);
      const password = typed || randomPassword();
      await query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [await bcrypt.hash(password, 10), u.id]);
      await page(res, { created: { email: u.email, password, reset: true } });
    } catch (err) {
      next(err);
    }
  });

  router.post(area.base + '/:id/status', requireLogin, guard, async (req, res, next) => {
    try {
      const u = await target(req.params.id);
      if (!u || u.id === req.user.id) return res.redirect(area.base);
      const emp = empStatuses[req.body.emp_status] ? req.body.emp_status : null;
      if (emp) await query(`UPDATE users SET emp_status = $1 WHERE id = $2`, [emp, u.id]);
      if (req.body.active === '0' || req.body.active === '1') await query(`UPDATE users SET active = $1 WHERE id = $2`, [req.body.active === '1', u.id]);
      res.redirect(area.base);
    } catch (err) {
      next(err);
    }
  });

  // Wajibkan (ulang) atau bebaskan onboarding.
  router.post(area.base + '/:id/onboarding', requireLogin, guard, async (req, res, next) => {
    try {
      const u = await target(req.params.id);
      if (!u || u.role === 'direksi') return res.redirect(area.base);
      if (req.body.wajib === '1') await query(`UPDATE users SET onboarding_required = TRUE, onboarding_step = 0, onboarding_done_at = NULL WHERE id = $1`, [u.id]);
      else await query(`UPDATE users SET onboarding_required = FALSE WHERE id = $1`, [u.id]);
      res.redirect(area.base);
    } catch (err) {
      next(err);
    }
  });

  if (area.direksi) {
    // Akun awal 19 karyawan yang sudah bekerja: tidak diwajibkan onboarding.
    router.post(area.base + '/awal', requireLogin, guard, async (req, res, next) => {
      try {
        const createdList = [];
        for (const a of akunAwal) {
          if (await one(`SELECT id FROM users WHERE email = $1`, [a.email])) continue;
          const password = randomPassword();
          await query(
            `INSERT INTO users (name, email, password_hash, role, department, team, emp_status) VALUES ($1, $2, $3, $4, $5, $6, 'fulltime')`,
            [a.name, a.email, await bcrypt.hash(password, 10), a.role, a.department, a.team]
          );
          createdList.push({ ...a, password });
        }
        await page(res, { createdList, error: createdList.length ? null : 'Semua akun awal sudah pernah dibuat.' });
      } catch (err) {
        next(err);
      }
    });
  }
}

mount('direksi');
mount('hrd');

module.exports = router;
