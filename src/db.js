// Koneksi database. Di Railway pakai Postgres (DATABASE_URL).
// Kalau DATABASE_URL kosong (misalnya untuk coba-coba atau tes), pakai database
// sementara di memori: datanya hilang saat server dimatikan.

let pool;

function getPool() {
  if (pool) return pool;
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const ssl = /localhost|127\.0\.0\.1|\.railway\.internal/.test(process.env.DATABASE_URL)
      ? false
      : { rejectUnauthorized: false };
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl });
  } else {
    const { newDb } = require('pg-mem');
    const mem = newDb();
    const { Pool } = mem.adapters.createPg();
    pool = new Pool();
    pool.inMemory = true;
  }
  return pool;
}

async function query(text, params = []) {
  const res = await getPool().query(text, params);
  return res.rows;
}

async function one(text, params = []) {
  const rows = await query(text, params);
  return rows[0] || null;
}

module.exports = { query, one, getPool };
