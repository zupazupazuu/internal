// Baca Google Sheets (hanya baca) memakai service account Google.
// Isi variabel GOOGLE_SERVICE_ACCOUNT_JSON di Railway dengan isi file JSON kunci service account,
// lalu bagikan (share, Viewer) setiap spreadsheet ke email service account tersebut.
const crypto = require('crypto');

let token = null;
let tokenExp = 0;
const cache = new Map(); // key -> { at, rows }
const TTL = 10 * 60 * 1000;

function account() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    return j.client_email && j.private_key ? j : null;
  } catch {
    return null;
  }
}
const ready = () => !!account();
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function accessToken() {
  if (token && Date.now() < tokenExp - 60000) return token;
  const sa = account();
  if (!sa) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON belum diisi');
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = b64url(crypto.createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }),
  });
  if (!res.ok) throw new Error('Login Google gagal (' + res.status + ')');
  const j = await res.json();
  token = j.access_token;
  tokenExp = Date.now() + j.expires_in * 1000;
  return token;
}

// Ambil satu tab: { title, headers, rows: [{ judulKolom: nilai }] }. Tab dipilih lewat nama atau gid (angka di URL); tanpa keduanya = tab pertama.
async function readRows(spreadsheetId, tab, gid) {
  const key = spreadsheetId + '|' + (tab || '') + '|' + (gid || '');
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.rows;
  const t = await accessToken();
  const meta = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties.title,sheets.properties(sheetId,title)`, { headers: { Authorization: 'Bearer ' + t } });
  if (!meta.ok) throw new Error(meta.status === 403 || meta.status === 404 ? 'Spreadsheet belum dibagikan ke service account' : 'Gagal membaca spreadsheet (' + meta.status + ')');
  const mj = await meta.json();
  const byGid = gid != null ? mj.sheets.find((x) => String(x.properties.sheetId) === String(gid)) : null;
  const range = tab || (byGid || mj.sheets[0]).properties.title;
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE`, { headers: { Authorization: 'Bearer ' + t } });
  if (!res.ok) throw new Error(res.status === 403 || res.status === 404 ? 'Spreadsheet belum dibagikan ke service account' : 'Gagal membaca spreadsheet (' + res.status + ')');
  const values = (await res.json()).values || [];
  const out = toTable(values, mj.properties.title);
  cache.set(key, { at: Date.now(), rows: out });
  return out;
}

// Ubah nilai mentah spreadsheet jadi { title, headers, rows }.
function toTable(values, title) {
  // Baris judul = baris pertama (dari 6 teratas) yang punya minimal 3 kolom terisi; baris di atasnya (judul/tanggal) dilewati.
  let hi = values.slice(0, 6).findIndex((r) => (r || []).filter((c) => String(c || '').trim()).length >= 3);
  if (hi < 0) hi = 0;
  const head = values[hi] || [];
  const body = values.slice(hi + 1);
  const rows = body.map((r) => Object.fromEntries(head.map((h, i) => [String(h).trim() || `Kolom ${i + 1}`, r[i] == null ? '' : String(r[i])])));
  return { title, headers: head.map((h, i) => String(h).trim() || `Kolom ${i + 1}`), rows };
}

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, agu: 8, agt: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, des: 12 };
const pad2 = (n) => String(n).padStart(2, '0');

// Tebak urutan tanggal angka dalam satu kolom: 'dmy' (24/08/2026) atau 'mdy' (1/30/2025, gaya Google Form).
function guessOrder(values) {
  let dmy = 0, mdy = 0;
  for (const v of values) {
    const m = String(v || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/\d{4}/);
    if (!m) continue;
    if (Number(m[1]) > 12) dmy += 1;
    if (Number(m[2]) > 12) mdy += 1;
  }
  return mdy > dmy ? 'mdy' : 'dmy';
}

// Jadikan YYYY-MM-DD. Bisa: 24/08/2026, 1/30/2025 (order 'mdy'), 2026-08-24, 15 Dec 2021, 27-Nov-2023, 14 Agu 2024.
function toDate(v, order = 'dmy') {
  const s = String(v || '').trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) {
    const [d, mo] = order === 'mdy' ? [m[2], m[1]] : [m[1], m[2]];
    if (Number(mo) < 1 || Number(mo) > 12 || Number(d) < 1 || Number(d) > 31) return null;
    return `${m[3]}-${pad2(mo)}-${pad2(d)}`;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3})[A-Za-z]*[\s-]+(\d{4})/);
  if (m && MON[m[2].toLowerCase()]) return `${m[3]}-${pad2(MON[m[2].toLowerCase()])}-${pad2(m[1])}`;
  return null;
}

module.exports = { ready, readRows, toDate, guessOrder, toTable };
