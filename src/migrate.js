const bcrypt = require('bcryptjs');
const { query, one } = require('./db');

// Tabel dibuat otomatis saat server jalan (aman dijalankan berulang kali).
const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT,
    team TEXT,
    emp_status TEXT NOT NULL DEFAULT 'fulltime',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS attendance (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    work_date TEXT NOT NULL,
    clock_in TIMESTAMPTZ,
    clock_out TIMESTAMPTZ,
    UNIQUE (user_id, work_date)
  )`,
  `CREATE TABLE IF NOT EXISTS daily_reports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    department TEXT NOT NULL,
    work_date TEXT NOT NULL,
    tasks_done JSONB NOT NULL DEFAULT '[]',
    counters JSONB NOT NULL DEFAULT '{}',
    issue TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, work_date)
  )`,
  `CREATE TABLE IF NOT EXISTS manager_reports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    department TEXT NOT NULL,
    period TEXT NOT NULL,
    target TEXT NOT NULL,
    main_issue TEXT,
    needs_decision BOOLEAN NOT NULL DEFAULT FALSE,
    note TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, period)
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    tx_date TEXT NOT NULL,
    type TEXT NOT NULL,
    category TEXT NOT NULL,
    amount BIGINT NOT NULL,
    method TEXT NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS payroll_checks (
    id SERIAL PRIMARY KEY,
    period TEXT NOT NULL,
    step_key TEXT NOT NULL,
    done_by INTEGER REFERENCES users(id),
    done_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (period, step_key)
  )`,
  `CREATE TABLE IF NOT EXISTS vacancies (
    id SERIAL PRIMARY KEY,
    position TEXT NOT NULL,
    department TEXT NOT NULL,
    needed INTEGER NOT NULL DEFAULT 1,
    candidates INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Dibuka',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS ops_entries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    team TEXT NOT NULL,
    entry_date TEXT NOT NULL,
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS kpi_manual (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    period TEXT NOT NULL,
    kpi_key TEXT NOT NULL,
    met BOOLEAN NOT NULL,
    set_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, period, kpi_key)
  )`,
  `CREATE TABLE IF NOT EXISTS uploads (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    mime TEXT NOT NULL,
    data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS access_accounts (
    id SERIAL PRIMARY KEY,
    dept TEXT NOT NULL DEFAULT 'operasional',
    sort INTEGER NOT NULL DEFAULT 0,
    system TEXT NOT NULL,
    url TEXT,
    login TEXT,
    secret_enc TEXT,
    note TEXT,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS sales_reports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    report_date TEXT NOT NULL,
    demand TEXT NOT NULL,
    highlight TEXT NOT NULL,
    screenshot_id INTEGER REFERENCES uploads(id),
    live_minutes INTEGER NOT NULL DEFAULT 0,
    revenue BIGINT NOT NULL DEFAULT 0,
    discount BIGINT NOT NULL DEFAULT 0,
    violation_check BOOLEAN NOT NULL DEFAULT TRUE,
    display_check BOOLEAN NOT NULL DEFAULT TRUE,
    suggestion TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, report_date)
  )`,
  `CREATE TABLE IF NOT EXISTS marketing_weekly (
    id SERIAL PRIMARY KEY,
    platform TEXT NOT NULL,
    week_start TEXT NOT NULL,
    reach BIGINT NOT NULL DEFAULT 0,
    views BIGINT NOT NULL DEFAULT 0,
    likes BIGINT NOT NULL DEFAULT 0,
    comments BIGINT NOT NULL DEFAULT 0,
    shares BIGINT NOT NULL DEFAULT 0,
    saves BIGINT NOT NULL DEFAULT 0,
    followers_new INTEGER NOT NULL DEFAULT 0,
    posts INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'manual',
    entered_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (platform, week_start)
  )`,
  // Data HR karyawan (diisi tim HRD).
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_required BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_step INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_done_at TIMESTAMPTZ`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS join_date TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS probation_end TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_end TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS leave_quota INTEGER NOT NULL DEFAULT 12`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS leave_used INTEGER NOT NULL DEFAULT 0`,
];

async function migrate() {
  for (const sql of schema) await query(sql);

  // Finance & HR dipecah jadi Finance & GA dan HRD: data lama pindah ke Finance & GA.
  for (const t of ['users', 'daily_reports', 'manager_reports']) {
    await query(`UPDATE ${t} SET department = 'finance_ga' WHERE department = 'finance_hr'`);
  }
  await query(`UPDATE vacancies SET department = 'finance_ga' WHERE department = 'finance_hr'`);

  // Brankas akses: isi awal dari dokumen SOP (terenkripsi). Per departemen, hanya kalau departemen itu belum punya isi.
  const vault = require('./lib/vault');
  if (!vault.ready()) {
    console.warn('VAULT_KEY belum diisi: brankas akses (email & kata sandi sistem) belum aktif.');
  } else {
    for (const file of vault.seedFiles()) {
      const seed = vault.readSeed(file);
      if (!seed) continue;
      const byDept = {};
      for (const a of seed) (byDept[a.dept || 'operasional'] = byDept[a.dept || 'operasional'] || []).push(a);
      for (const [dept, list] of Object.entries(byDept)) {
        if (await one(`SELECT id FROM access_accounts WHERE dept = $1 LIMIT 1`, [dept])) continue;
        for (const [i, a] of list.entries()) {
          await query(
            `INSERT INTO access_accounts (dept, sort, system, url, login, secret_enc, note) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [dept, (i + 1) * 10, a.system, a.url || null, a.login || null, a.secret ? vault.encrypt(a.secret) : null, a.note || null]
          );
        }
        console.log(`Brankas akses ${dept} diisi: ${list.length} akun.`);
      }
    }
  }

  // Akun direksi pertama dari variabel ADMIN_*.
  const anyDireksi = await one(`SELECT id FROM users WHERE role = 'direksi' LIMIT 1`);
  if (!anyDireksi) {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';
    if (email && password) {
      const hash = await bcrypt.hash(password, 10);
      await query(
        `INSERT INTO users (name, email, password_hash, role, emp_status) VALUES ($1, $2, $3, 'direksi', 'fulltime')`,
        [process.env.ADMIN_NAME || 'Direksi', email, hash]
      );
      console.log(`Akun direksi pertama dibuat: ${email}`);
    } else {
      console.warn('Belum ada akun direksi. Isi ADMIN_EMAIL dan ADMIN_PASSWORD lalu jalankan ulang.');
    }
  }
}

module.exports = { migrate };
