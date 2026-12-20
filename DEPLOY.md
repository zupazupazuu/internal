# Panduan deploy: GitHub + Railway

Isi folder ini ada 523 file. Upload lewat browser di github.com dibatasi 100 file sekali upload,
jadi pakai salah satu cara di bawah.

## 1. Masukkan kode ke GitHub

**Cara A: GitHub Desktop (paling mudah, tanpa perintah)**

1. Unduh GitHub Desktop dari desktop.github.com, login dengan akun GitHub.
2. Ekstrak zip ini. Folder hasilnya: `zupa-ekosistem`.
3. File → Add local repository → pilih folder `zupa-ekosistem` → klik "create a repository" kalau diminta.
4. Klik **Publish repository**, centang **Keep this code private**, lalu Publish.

**Cara B: Terminal (kalau sudah terpasang Git)**

```
cd zupa-ekosistem
git init
git add .
git commit -m "Website ekosistem Zupa"
git branch -M main
git remote add origin https://github.com/NAMA-AKUN/NAMA-REPO.git
git push -u origin main
```

Repo-nya dibuat dulu di github.com (New repository, Private, tanpa README).

## 2. Deploy di Railway

1. Login di railway.com dengan akun GitHub.
2. **New Project → Deploy from GitHub repo** → pilih repo tadi.
3. Di project yang sama: **New → Database → Add PostgreSQL**.
4. Buka service website → **Variables**, isi:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | Pilih "Add reference" → `Postgres.DATABASE_URL` |
| `SESSION_SECRET` | Teks acak minimal 32 karakter |
| `ADMIN_NAME` | Nama direksi, contoh: Annisa Tri Lestari |
| `ADMIN_EMAIL` | Email login direksi pertama |
| `ADMIN_PASSWORD` | Password direksi (pakai yang kuat, minimal 12 karakter) |
| `VAULT_KEY` | Salin dari file VAULT_KEY.txt (jangan diubah setelah dipakai) |
| `JAM_MASUK` | Batas terlambat: 09:10 (jam masuk 09:00 + toleransi 10 menit sesuai SOP HRD) |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | (opsional) isi file JSON service account, lihat langkah 3 |

5. **Settings → Networking → Generate Domain** (atau Custom Domain, misalnya `tim.zupazupazuu.id`).
6. Tunggu status **Active**, buka alamatnya, login dengan `ADMIN_EMAIL` dan `ADMIN_PASSWORD`.
7. Menu **Akun karyawan → Buat akun awal**: 19 akun dibuat, password tiap akun tampil sekali. Catat dan bagikan ke karyawan masing-masing.

## 3. Sambungkan Google Sheets situs lain (untuk menu Rekap)

Menu **Rekap** (manajer & direksi) menghitung otomatis per minggu, bulan, dan kuartal dari input staf.
Supaya isian dari situs hiring, absensi, kebersihan, employee, dan live ikut terhitung:

1. Buka console.cloud.google.com → buat project baru (misalnya "Zupa Ekosistem").
2. **APIs & Services → Library** → cari **Google Sheets API** → **Enable**.
3. **APIs & Services → Credentials → Create credentials → Service account** → beri nama (misalnya `rekap-zupa`) → Done.
4. Klik service account tadi → tab **Keys → Add key → Create new key → JSON**. File JSON terunduh.
5. Di Railway → Variables → tambah `GOOGLE_SERVICE_ACCOUNT_JSON`, isi dengan **seluruh isi** file JSON tadi.
6. Buka tiap spreadsheet → **Bagikan / Share** → masukkan email service account (berakhiran `iam.gserviceaccount.com`) → **Viewer**.

Website hanya **membaca** spreadsheet dan hanya menampilkan **jumlah isian** per periode (dipecah per posisi, jenis surat, divisi, atau nama host). Gaji, rekening, NIK, alamat, email, dan nomor HP tidak pernah ditampilkan.

Spreadsheet yang perlu dibagikan ke service account (daftar lengkap ada di `src/sheets/sources.js`):

- Situs karyawan: hiring, absensi (Google Form), kebersihan, live, employee
- Data HRD: Presensi host live, Reimbursement, BONUS, HR – Numbering Letter, Daftar Inventaris Elektronik Kantor, Payroll host live, Rekap presensi, Master data karyawan, dan 4 spreadsheet HRD lainnya

## 4. Setelah jalan

- Setiap perubahan yang di-push ke GitHub otomatis di-deploy ulang oleh Railway.
- Ganti isi SOP: ubah file di `content/sop/...`, lalu push.
- Semua data diisi manual oleh staf; tidak perlu API key apa pun.
