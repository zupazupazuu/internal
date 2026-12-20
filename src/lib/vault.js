// Brankas akses: email & password sistem kerja, disimpan terenkripsi (AES-256-GCM) di database.
// Kunci dari variabel VAULT_KEY di Railway. Tanpa VAULT_KEY, isi brankas tidak bisa dibuka.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CONTENT = path.join(__dirname, '..', '..', 'content');
const SEED = path.join(CONTENT, 'akses-awal.enc');
// Semua file isi awal: content/akses-*.enc
const seedFiles = () => fs.readdirSync(CONTENT).filter((f) => /^akses-.+\.enc$/.test(f)).map((f) => path.join(CONTENT, f));

function key() {
  const k = process.env.VAULT_KEY || '';
  if (k.length < 32) return null;
  return crypto.createHash('sha256').update(k).digest();
}
const ready = () => !!key();

function encrypt(plain) {
  const k = key();
  if (!k) throw new Error('VAULT_KEY belum diisi.');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const ct = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join(':');
}

function decrypt(box) {
  if (!box) return '';
  const k = key();
  if (!k) return null;
  try {
    const [, iv, tag, ct] = box.split(':');
    const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
  } catch {
    return null; // kunci salah
  }
}

// Isi awal (dari dokumen SOP) disimpan terenkripsi di repo; dibuka sekali saat tabel masih kosong.
function readSeed(file = SEED) {
  if (!fs.existsSync(file) || !ready()) return null;
  const txt = decrypt(fs.readFileSync(file, 'utf8').trim());
  return txt ? JSON.parse(txt) : null;
}

module.exports = { ready, encrypt, decrypt, readSeed, seedFiles, SEED };
