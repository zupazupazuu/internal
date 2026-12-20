// Tutorial & SOP untuk semua karyawan yang login.
const express = require('express');
const path = require('path');
const fs = require('fs');
const { requireLogin, canOpenDept } = require('../lib/auth');
const sop = require('../lib/sop');
const vault = require('../lib/vault');
const { query, one } = require('../db');
const dbAll = query;

const router = express.Router();

// SOP hanya untuk departemennya sendiri; direksi bisa buka semua.
const can = (user, key) => sop.canOpen(user, key, canOpenDept);
const allowedKeys = (user) => Object.keys(sop.sections).filter((k) => can(user, k));
const noAccess = (res) => res.status(403).render('error', { title: 'Tidak ada akses', message: 'Tutorial & SOP ini khusus untuk departemen terkait.' });

router.get('/sop', requireLogin, (req, res) => {
  const keys = allowedKeys(req.user);
  if (!keys.length) return noAccess(res);
  const all = sop.all();
  const sections = Object.fromEntries(keys.map((k) => [k, sop.sections[k]]));
  const data = Object.fromEntries(keys.map((k) => [k, all[k]]));
  const q = String(req.query.q || '').slice(0, 80);
  res.render('sop-index', {
    sections,
    data,
    q,
    results: q ? sop.search(q).filter((r) => keys.includes(r.key)) : null,
  });
});

router.get('/sop/:key/img/:file', requireLogin, (req, res) => {
  const { key, file } = req.params;
  if (sop.sections[key] && !can(req.user, key)) return res.status(403).end();
  if (!sop.sections[key] || !/^[A-Za-z0-9._-]+\.(webp|png|jpe?g|gif)$/.test(file)) return res.status(404).end();
  const p = path.join(sop.ROOT, key, 'img', file);
  if (!fs.existsSync(p)) return res.status(404).end();
  res.set('Cache-Control', 'private, max-age=604800');
  res.sendFile(p);
});

// Yang boleh mengubah brankas akses: direksi dan manager departemen terkait.
const canEditVault = (user, key) => user.role === 'direksi' || (user.role === 'manager' && user.department === key);

async function vaultFor(key) {
  const rows = await dbAll(`SELECT * FROM access_accounts WHERE dept = $1 ORDER BY sort, id`, [key]);
  return rows.map((r) => ({ ...r, secret: r.secret_enc ? vault.decrypt(r.secret_enc) : '' }));
}

const cleanUrl = (u) => { const t = String(u || '').trim(); return /^https?:\/\/[^\s"<>]+$/.test(t) ? t : null; };
const clip = (t, n) => String(t || '').trim().slice(0, n) || null;

router.post('/sop/:key/akses', requireLogin, async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!sop.sections[key] || !canEditVault(req.user, key)) return noAccess(res);
    if (!vault.ready()) return res.redirect(`/sop/${key}/akses-sistem#brankas`);
    const b = req.body;
    const system = clip(b.system, 120);
    if (!system) return res.redirect(`/sop/${key}/akses-sistem#brankas`);
    const secret = String(b.secret || '');
    const vals = [system, cleanUrl(b.url), clip(b.login, 200), clip(b.note, 500), req.user.id];
    if (b.id) {
      const row = await one(`SELECT id FROM access_accounts WHERE id = $1 AND dept = $2`, [Number(b.id) || 0, key]);
      if (!row) return res.redirect(`/sop/${key}/akses-sistem#brankas`);
      await query(`UPDATE access_accounts SET system = $1, url = $2, login = $3, note = $4, updated_by = $5, updated_at = NOW() WHERE id = $6`, [...vals, row.id]);
      // Password hanya diganti kalau diisi; centang "kosongkan" untuk menghapusnya.
      if (secret) await query(`UPDATE access_accounts SET secret_enc = $1 WHERE id = $2`, [vault.encrypt(secret.slice(0, 300)), row.id]);
      else if (b.clear_secret) await query(`UPDATE access_accounts SET secret_enc = NULL WHERE id = $1`, [row.id]);
    } else {
      const max = await one(`SELECT COALESCE(MAX(sort), 0) AS m FROM access_accounts WHERE dept = $1`, [key]);
      await query(
        `INSERT INTO access_accounts (system, url, login, note, updated_by, dept, sort, secret_enc) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [...vals, key, Number(max.m) + 10, secret ? vault.encrypt(secret.slice(0, 300)) : null]
      );
    }
    res.redirect(`/sop/${key}/akses-sistem#brankas`);
  } catch (e) { next(e); }
});

router.post('/sop/:key/akses/:id/hapus', requireLogin, async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!sop.sections[key] || !canEditVault(req.user, key)) return noAccess(res);
    await query(`DELETE FROM access_accounts WHERE id = $1 AND dept = $2`, [Number(req.params.id) || 0, key]);
    res.redirect(`/sop/${key}/akses-sistem#brankas`);
  } catch (e) { next(e); }
});

router.get('/sop/:key/:slug', requireLogin, async (req, res, next) => {
 try {
  const { key, slug } = req.params;
  if (sop.sections[key] && !can(req.user, key)) return noAccess(res);
  const chapters = sop.all()[key];
  if (!chapters) return res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Bagian SOP tidak ditemukan.' });
  const i = chapters.findIndex((c) => c.slug === slug);
  if (i === -1) return res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Bab SOP tidak ditemukan.' });
  const isAccess = chapters[i].slug === 'akses-sistem';
  res.set('Cache-Control', 'no-store');
  res.render('sop-chapter', {
    vault: isAccess ? { ready: vault.ready(), rows: await vaultFor(key), canEdit: canEditVault(req.user, key) } : null,
    key,
    section: sop.sections[key],
    chapters,
    chapter: chapters[i],
    index: i,
    prev: chapters[i - 1] || null,
    next: chapters[i + 1] || null,
  });
 } catch (e) { next(e); }
});

module.exports = router;
