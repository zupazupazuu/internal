// Rekap otomatis per minggu, per bulan, per kuartal.
// Manajer melihat rekap departemennya sendiri; direksi melihat semua departemen.
// Semua angka dihitung langsung dari input staf (tidak perlu rekap manual).
const express = require('express');
const { query } = require('../db');
const { departments } = require('../config/departments');
const opsCfg = require('../config/ops');
const { requireLogin } = require('../lib/auth');
const { isLate } = require('../lib/time');
const period = require('../lib/period');
const sheets = require('../sheets/client');
const sources = require('../sheets/sources');

const router = express.Router();
const KINDS = { minggu: 'Mingguan', bulan: 'Bulanan', kuartal: 'Kuartalan' };
const n = (v) => Number(v || 0);
const pj = (v, d) => { if (v == null) return d; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return d; } };

// Ringkasan satu departemen dalam satu rentang tanggal.
async function deptSummary(key, r) {
  const users = await query(`SELECT id, name, team FROM users WHERE department = $1 AND active = TRUE AND role = 'staff'`, [key]);
  const ids = users.map((u) => u.id);
  const nameOf = (id) => (users.find((u) => u.id === id) || {}).name || '—';
  const att = ids.length
    ? await query(`SELECT user_id, work_date, clock_in FROM attendance WHERE work_date >= $1 AND work_date <= $2`, [r.from, r.to])
    : [];
  const mine = att.filter((a) => ids.includes(a.user_id));
  const reps = await query(`SELECT user_id, counters FROM daily_reports WHERE department = $1 AND work_date >= $2 AND work_date <= $3`, [key, r.from, r.to]);
  const days = period.workdays(r.from, r.to);
  const out = {
    key,
    name: departments[key].name,
    staff: users.length,
    hadir: mine.length,
    hadirPct: users.length && days ? Math.round((mine.length / (users.length * days)) * 100) : null,
    telat: mine.filter((a) => isLate(a.clock_in)).length,
    laporan: reps.length,
    tiles: [],
    tables: [],
  };
  // Hitungan dari ceklis harian (mis. HRD: izin, kandidat).
  for (const c of departments[key].counters || []) {
    const total = reps.reduce((s, x) => s + n(pj(x.counters, {})[c.key]), 0);
    if (total) out.tiles.push({ label: c.label, value: total });
  }

  if (key === 'finance_ga') {
    const tx = await query(`SELECT type, category, amount FROM transactions WHERE tx_date >= $1 AND tx_date <= $2`, [r.from, r.to]);
    const inc = tx.filter((t) => t.type === 'pemasukan').reduce((s, t) => s + n(t.amount), 0);
    const exp = tx.filter((t) => t.type === 'pengeluaran').reduce((s, t) => s + n(t.amount), 0);
    out.tiles.push({ label: 'Pemasukan', value: inc, money: true }, { label: 'Pengeluaran', value: exp, money: true }, { label: 'Selisih', value: inc - exp, money: true }, { label: 'Transaksi dicatat', value: tx.length });
    const byCat = {};
    for (const t of tx) { const k = `${t.type === 'pemasukan' ? 'Masuk' : 'Keluar'} · ${t.category}`; byCat[k] = (byCat[k] || 0) + n(t.amount); }
    const rows = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v]);
    if (rows.length) out.tables.push({ title: 'Per kategori', cols: ['Kategori', 'Jumlah'], money: [1], rows });
  }

  if (key === 'hrd') {
    const vac = await query(`SELECT status, needed, candidates, created_at, updated_at FROM vacancies`);
    const inRange = (ts) => { const d = new Date(ts).toISOString().slice(0, 10); return d >= r.from && d <= r.to; };
    out.tiles.push(
      { label: 'Lowongan dibuka', value: vac.filter((v) => inRange(v.created_at)).length },
      { label: 'Lowongan terisi', value: vac.filter((v) => /terisi|selesai/i.test(v.status) && inRange(v.updated_at)).length },
    );
    const joined = await query(`SELECT COUNT(*)::int AS c FROM users WHERE join_date >= $1 AND join_date <= $2`, [r.from, r.to]);
    const ended = await query(`SELECT COUNT(*)::int AS c FROM users WHERE contract_end >= $1 AND contract_end <= $2`, [r.from, r.to]);
    out.tiles.push({ label: 'Karyawan masuk', value: n(joined[0] && joined[0].c) }, { label: 'Kontrak berakhir', value: n(ended[0] && ended[0].c) });
  }

  if (key === 'operasional') {
    const ent = await query(`SELECT user_id, team, data FROM ops_entries WHERE entry_date >= $1 AND entry_date <= $2`, [r.from, r.to]);
    const sumOf = (team, f) => ent.filter((e) => e.team === team).reduce((s, e) => s + n(pj(e.data, {})[f]), 0);
    const avgOf = (team, f) => { const v = ent.filter((e) => e.team === team).map((e) => pj(e.data, {})[f]).filter((x) => x !== '' && x != null).map(Number); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    out.tiles.push(
      { label: 'Paket dipacking', value: sumOf('packing', 'paket') },
      { label: 'Salah packing / resi', value: sumOf('packing', 'salah') },
      { label: 'Paket return', value: sumOf('packing', 'retur') },
      { label: 'Total order (marketplace)', value: sumOf('mp', 'order_total') },
      { label: 'Komplain', value: sumOf('mp', 'komplain') },
      { label: 'Rata-rata rating Shopee', value: avgOf('mp', 'rating_shopee'), rating: true },
      { label: 'Rata-rata rating TikTok Shop', value: avgOf('mp', 'rating_tiktok'), rating: true },
      { label: 'PO / PR tercatat', value: ent.filter((e) => e.team === 'purchasing' || e.team === 'stock').length },
    );
    const perStaff = users.map((u) => [u.name, u.team || '—', ent.filter((e) => e.user_id === u.id).length]).filter((x) => x[2]);
    if (perStaff.length) out.tables.push({ title: 'Input per staf', cols: ['Nama', 'Tim', 'Jumlah input'], rows: perStaff });
  }

  if (key === 'sales') {
    const s = await query(`SELECT user_id, live_minutes, revenue, discount FROM sales_reports WHERE report_date >= $1 AND report_date <= $2`, [r.from, r.to]);
    const omset = s.reduce((a, x) => a + n(x.revenue), 0);
    const disk = s.reduce((a, x) => a + n(x.discount), 0);
    const mins = s.reduce((a, x) => a + n(x.live_minutes), 0);
    out.tiles.push({ label: 'Omset live', value: omset, money: true }, { label: 'Diskon live', value: disk, money: true }, { label: 'Durasi live', value: `${Math.floor(mins / 60)} jam ${mins % 60} menit` }, { label: 'Laporan live', value: s.length });
    const per = {};
    for (const x of s) { const p = (per[x.user_id] = per[x.user_id] || [0, 0, 0]); p[0] += n(x.revenue); p[1] += n(x.discount); p[2] += 1; }
    const rows = Object.entries(per).map(([id, v]) => [nameOf(Number(id)), v[0], v[1], v[2]]).sort((a, b) => b[1] - a[1]);
    if (rows.length) out.tables.push({ title: 'Per host', cols: ['Host', 'Omset', 'Diskon', 'Laporan'], money: [1, 2], rows });
  }

  if (key === 'marketing') {
    // Data mingguan: minggu yang dimulai di dalam rentang.
    const w = await query(`SELECT * FROM marketing_weekly WHERE week_start >= $1 AND week_start <= $2`, [period.weekStart(r.from), r.to]);
    const rows = ['instagram', 'tiktok'].map((p) => {
      const x = w.filter((y) => y.platform === p);
      const t = (f) => x.reduce((a, y) => a + n(y[f]), 0);
      const inter = t('likes') + t('comments') + t('shares') + t('saves');
      const base = t('reach') || t('views');
      return [p === 'instagram' ? 'Instagram' : 'TikTok', t('views'), t('reach'), inter, base ? (inter / base * 100).toFixed(2).replace('.', ',') + ' %' : '—', t('followers_new'), t('posts')];
    });
    out.tables.push({ title: 'Media sosial', cols: ['Platform', 'Tayangan', 'Jangkauan', 'Interaksi', 'Tingkat interaksi', 'Pengikut baru', 'Konten'], rows });
  }
  return out;
}

// Rekap dari spreadsheet situs lama: jumlah isian per periode (tanpa data pribadi).
async function sheetSummaries(user, r) {
  if (!sheets.ready()) return { ready: false, items: [] };
  const list = sources.filter((s) => user.role === 'direksi' || (s.depts || []).includes(user.department));
  const items = [];
  for (let s of list) {
    try {
      const data = await sheets.readRows(s.spreadsheetId, s.tab, s.gid);
      const o = (sources.byTitle || []).find((t) => t.match.test(data.title));
      if (o && !s.name) s = { ...s, ...o };
      const groupCol = (s.groupBy || []).find((g) => data.headers.includes(g));
      const group = (rows) => {
        const out = {};
        if (groupCol) for (const x of rows) { const g = String(x[groupCol] || '').trim() || '—'; out[g] = (out[g] || 0) + 1; }
        return Object.entries(out).sort((a, b) => b[1] - a[1]);
      };
      const filled = data.rows.filter((x) => Object.values(x).some((v) => String(v).trim()));
      const dateCol = s.tsColumn && data.headers.includes(s.tsColumn) ? s.tsColumn
        : data.headers.find((h) => /timestamp|cap waktu/i.test(h)) || data.headers.find((h) => /tanggal|date|waktu|time/i.test(h));
      // Tanpa kolom tanggal (mis. checklist, daftar inventaris): tampilkan jumlah data saat ini.
      if (s.mode === 'total' || !dateCol) {
        items.push({ name: s.name || data.title, label: s.countLabel || 'Data tercatat', count: filled.length, total: null, groups: group(filled), mode: 'total' });
        continue;
      }
      const col = dateCol;
      const order = sheets.guessOrder(filled.map((x) => x[col]));
      const rows = filled.filter((x) => { const d = sheets.toDate(x[col], order); return d && d >= r.from && d <= r.to; });
      items.push({ name: s.name || data.title, label: s.countLabel || 'Isian masuk', count: rows.length, total: filled.length, groups: group(rows) });
    } catch (e) {
      items.push({ name: s.name || 'Spreadsheet ' + s.spreadsheetId.slice(0, 6) + '…', error: e.message });
    }
  }
  return { ready: true, items };
}

router.get('/rekap', requireLogin, async (req, res, next) => {
  try {
    const u = req.user;
    if (u.role === 'staff') return res.status(403).render('error', { title: 'Akses ditolak', message: 'Rekap hanya untuk manajer dan direksi.' });
    const kind = KINDS[req.query.periode] ? req.query.periode : 'bulan';
    const offset = Math.max(-40, Math.min(0, parseInt(req.query.geser, 10) || 0));
    const cur = period.range(kind, offset);
    const prev = period.range(kind, offset - 1);
    const keys = u.role === 'direksi' ? Object.keys(departments) : [u.department];
    const depts = [];
    for (const k of keys) {
      const a = await deptSummary(k, cur);
      const b = await deptSummary(k, prev);
      // Perbandingan dengan periode sebelumnya untuk angka utama.
      a.tiles = a.tiles.map((t) => {
        const p = b.tiles.find((x) => x.label === t.label);
        const change = p && typeof t.value === 'number' && typeof p.value === 'number' && p.value ? Math.round(((t.value - p.value) / Math.abs(p.value)) * 100) : null;
        return { ...t, change };
      });
      depts.push(a);
    }
    res.render('rekap', { kinds: KINDS, kind, offset, cur, prev, depts, sheetData: await sheetSummaries(u, cur) });
  } catch (err) {
    next(err);
  }
});

module.exports = { router, deptSummary, sheetSummaries };
