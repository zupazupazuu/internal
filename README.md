# Zupa Ekosistem

Website ekosistem Zupazupazuu: satu website untuk publik dan karyawan.

- **Publik** (`/`): pengenalan 8 brand, tanpa login.
- **Login karyawan** (`/login`): setelah login, karyawan langsung masuk ke dashboard sesuai akunnya.
- **Dashboard departemen** (`/dept/...`): Finance & GA, HRD, Operasional, Sales, Marketing. Masing-masing punya tampilan:
  - **Staff**: absen masuk/pulang dan laporan harian (ceklis, jumlah, kendala). Hanya input.
  - **Manager**: laporan & absen staff timnya, ringkasan bulan ini, dan **laporan bulanan** ke direksi.
- **Dashboard direksi** (`/direksi`): semua departemen, laporan bulanan manager, status karyawan, sumber data bisnis. Direksi bisa membuka semua dashboard departemen.
- **Akun karyawan** (`/direksi/karyawan`): direksi membuat akun, reset password, ubah status (Full-time, Probation, Freelance, Magang), dan menonaktifkan karyawan yang resign.

Nilai perusahaan: **Trust · Time · Together**.

## Isi tiap dashboard departemen

**Finance & GA** (`/dept/finance_ga/kerja`, satu halaman)
- Staff: input pemasukan & pengeluaran harian dan ceklis payroll bulanan.
- Manager: semua di atas + ceklis pajak (PPh 21 karyawan + pajak bulanan perusahaan, batas tgl 15 / 20 / akhir bulan).

**HRD** (`/dept/hrd/kerja`, satu halaman)
- Staff: laporan harian (ceklis HRD), ringkasan karyawan, rekrutmen (lowongan & kandidat), probation, kontrak habis ≤ 30 hari, cuti habis, dan data karyawan (`/dept/hrd/karyawan`).
- Manager: semua di atas + tim & laporan bulanan.

**Operasional** (`/dept/operasional/kerja`) — sesuai file KPI_OPERASIONAL.xlsx
- Staff per tim: Packing (harian), Admin marketplace (harian), Admin stock (per PR / opname), Purchasing (per PO, bisa dilengkapi bertahap). Tim lain (Merchandiser, Event) memakai ceklis harian.
- KPI otomatis per staff + bonus bulanan (30–50 poin Rp 300.000, 51–75 Rp 400.000, 76–100 Rp 500.000, < 30 tidak ada bonus). KPI yang tidak ada datanya di form dinilai manager di `/dept/operasional/kpi`.
- Rating toko Shopee & TikTok Shop diisi manual harian oleh Admin marketplace (masuk ke KPI dan tampil di dasbor direksi).

**Sales** (`/dept/sales/kerja`) — sesuai live.zupazupazuu.id
- Staff: daily report (demand, highlight, bukti screenshot, durasi live, pendapatan live, diskon live, cek violation & display, saran display).
- Manager (`/dept/sales/rekap`): total omset & diskon live per bulan, per host, tren 6 bulan, isi laporan harian.

**Marketing** (`/dept/marketing/kerja`)
- Engagement mingguan Instagram & TikTok (views, likes, komentar, share, save, followers baru, konten). Engagement rate dihitung otomatis. Diisi manual oleh staf setiap minggu dari Insights/Analytics.

Semua dashboard punya absen masuk/pulang. Manager melihat input staff timnya langsung (real time); direksi melihat semua.

## Sumber data

Semua data **diisi manual** oleh staf. Tidak ada data yang ditarik otomatis dari TikTok, Shopee, Instagram, atau Accurate.

| Dasbor | Diisi manual oleh staf |
|---|---|
| Finance & GA | Pemasukan & pengeluaran harian, ceklis payroll, ceklis pajak |
| HRD | Laporan harian, rekrutmen, data karyawan |
| Operasional | Input per tim; Admin marketplace isi **rating Shopee & TikTok Shop setiap hari** |
| Sales | Laporan harian live (omset, diskon, durasi, permintaan, sorotan) |
| Marketing | Interaksi Instagram & TikTok **setiap minggu** |

**Rekap otomatis** (`/rekap`, menu "Rekap" untuk manajer & direksi): ringkasan per **minggu, bulan, dan kuartal** dihitung langsung dari input staf, lengkap dengan perbandingan periode sebelumnya. Manajer hanya melihat departemennya; direksi melihat semua. Isian dari Google Sheets situs lain (hiring, absensi, kebersihan, employee, live) dan data HRD (presensi host live, reimbursement, bonus, surat HR, inventaris, payroll host live, presensi, master data karyawan) ikut dihitung setelah `GOOGLE_SERVICE_ACCOUNT_JSON` diisi (lihat DEPLOY.md).

Alur laporan: staf input harian → langsung terlihat oleh manajer → manajer kirim laporan bulanan → direksi melihat semua (input staf + laporan manajer).

## Teknologi

Node.js 20+, Express, EJS, PostgreSQL. Tabel database dibuat otomatis saat server jalan.

## Tutorial & SOP

Menu **Tutorial & SOP** (pojok kanan atas) berisi SOP per departemen, lengkap dengan gambar dan kolom pencarian:

- **Operasional**: 18 bab (folder `content/sop/operasional/`), hanya untuk tim Operasional dan direksi.
- **Finance & Accounting**: 13 bab dari SOP Finance ISO 9001:2015 (folder `content/sop/finance_ga/`), hanya untuk tim Finance & GA dan direksi.

Setiap karyawan hanya melihat SOP departemennya sendiri; menu tidak muncul untuk departemen yang belum punya SOP.

- Hanya bisa dibuka **karyawan departemen Operasional** (staff & manager) dan **direksi**. Departemen lain tidak melihat menunya dan akan ditolak (403).
- Isi ada di `content/sop/operasional/` sebagai file Markdown (`NN-judul.md`, baris `title:` di atas). Ubah teks, commit, push → Railway otomatis memperbarui website.
- Gambar di `content/sop/operasional/img/` dan hanya bisa dibuka setelah login.
- Bab **Akses sistem** berisi **Email & password** semua sistem kerja (admin website, Google, Accurate, support CPSSoft, ChatGPT, 1688, Moka). Password tersembunyi sampai diklik "Lihat password".
- Password disimpan **terenkripsi** (AES-256-GCM) di database, bukan di GitHub. Isi awal dari dokumen SOP ada di `content/akses-awal.enc` dalam bentuk terenkripsi dan otomatis dimasukkan saat pertama jalan.
- Wajib isi variabel **`VAULT_KEY`** di Railway (dikirim terpisah). Tanpa kunci itu brankas tidak aktif. Jangan ganti kuncinya setelah dipakai.
- Yang bisa menambah, mengubah, dan menghapus akun: **Manager Operasional dan direksi**. Staff hanya bisa melihat.
- Untuk SOP departemen lain nanti: buat folder `content/sop/<departemen>/` dan tambahkan di `src/lib/sop.js` (`sections`).

## Deploy ke Railway (langkah demi langkah)

1. **Buat repo GitHub** (pilih **Private**), lalu upload isi folder ini:
   ```bash
   git init
   git add .
   git commit -m "Zupa ekosistem v0.1"
   git branch -M main
   git remote add origin https://github.com/<akun-kamu>/zupa-ekosistem.git
   git push -u origin main
   ```
2. Di [railway.app](https://railway.app): **New Project → Deploy from GitHub repo** → pilih `zupa-ekosistem`.
3. Di project yang sama: **+ New → Database → PostgreSQL**. Railway otomatis mengisi `DATABASE_URL` untuk service web.
   Kalau tidak otomatis: buka service web → **Variables** → tambahkan `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`.
4. Service web → **Variables**, tambahkan:
   - `NODE_ENV` = `production`
   - `SESSION_SECRET` = teks acak minimal 32 karakter
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` = akun direksi pertama
   - `JAM_MASUK` = batas terlambat, `09:10` (jam masuk 09:00 + toleransi 10 menit sesuai SOP HRD); absen jam 09:11 ke atas dihitung terlambat
5. Service web → **Settings → Networking → Generate Domain** (atau sambungkan domain sendiri, misalnya `portal.zupazupazuu.id`).
6. Buka website, **Masuk Karyawan** dengan akun direksi, buka **Akun karyawan → Buat akun awal**.
   19 akun dibuat (Finance & GA 1+1, HRD 1+1, Operasional 6+1, Sales 4+1, Marketing 2+1) dan password masing-masing **ditampilkan sekali**, jadi catat atau screenshot.
7. Ganti nama di akun awal dengan nama karyawan asli lewat **Ubah nama / email / tim**, lalu bagikan email + password ke masing-masing. Karyawan bisa mengganti password sendiri lewat menu **Ganti password**.

Health check: `GET /health`.

## Jalankan di komputer sendiri

```bash
npm install
cp .env.example .env   # isi ADMIN_EMAIL & ADMIN_PASSWORD
npm start              # http://localhost:3000
```
Tanpa `DATABASE_URL`, server memakai database sementara di memori (data hilang saat dimatikan).

Tes otomatis seluruh alur: `npm test`.

## Mengubah isi ceklis & hitungan

Semua ada di `src/config/departments.js`:
- `tasks`: ceklis tugas harian staff
- `counters`: angka yang diisi staff (tombol jumlah)
- `issues`: pilihan kendala
- `kpis`: KPI departemen

Isi saat ini masih **contoh**. Jangan mengubah `key` counter yang sudah dipakai (label boleh diubah).

## Keamanan

- Password disimpan dalam bentuk hash (bcrypt), tidak pernah dalam teks biasa.
- Semua form memakai token CSRF; login dikunci 15 menit setelah 10 kali salah password untuk email yang sama (login yang berhasil tidak dihitung, jadi satu WiFi kantor aman).
- Staff & manager hanya bisa membuka dashboard departemennya sendiri; halaman direksi hanya untuk akun direksi.
- Akun yang dinonaktifkan langsung tidak bisa login.

## Tahap berikutnya

- Dashboard direksi penuh: penjualan, keuangan (cash, hutang, inventory), stok per gudang (Bekasi, Tangerang, China, dalam perjalanan), pembelian supplier, offline & konsinyasi, waste & cuci gudang.
- Opsional: absen dengan lokasi GPS atau foto.
