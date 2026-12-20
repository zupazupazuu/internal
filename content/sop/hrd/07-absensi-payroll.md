---
title: Absensi & payroll
---

### Periode cutoff
Periode rekap absensi dan payroll adalah tanggal 26 bulan sebelumnya
sampai dengan tanggal 25 bulan berjalan.

### A. Mengambil data fingerprint
- Ambil flash drive yang digunakan untuk mengunduh data fingerprint.
  Lokasi yang disampaikan: di meja mantan staf Finance.

- Buka sistem/perangkat fingerprint dan masuk menggunakan akses yang
  diberikan secara aman oleh Owner.

- Unduh data dalam dua rentang tanggal: tanggal 26–akhir bulan
  sebelumnya, lalu tanggal 1–25 bulan berjalan.

- Pilih menu 'All Reports' dan unduh ketiga file laporan agar data tidak
  tertukar.

- Gunakan file bernama 'Employee Attendance Records' sebagai sumber data
  kehadiran.

Catatan: PIN fingerprint ada di bagian **Email & kata sandi** pada bab "Pusat dokumen & akses".

### B. Memeriksa Google Form
- Buka spreadsheet respons Google Form absensi.
  [Buka tautan ↗](https://docs.google.com/spreadsheets/d/10gTxRoiRV0JPdTW0FZPuHMeU0EDPzTmgzW2eSKtKwH0/edit?gid=0#gid=0)

- Urutkan data berdasarkan tanggal agar mudah dicocokkan dengan periode
  cutoff.

- Periksa kehadiran karyawan yang menggunakan Google Form, termasuk
  karyawan WFH.

- Jika karyawan WFH lupa mengisi absensi, hubungi karyawan dan minta
  bukti pekerjaan untuk tanggal yang kosong.

### C. Rekap dan validasi absensi
- Gabungkan dan cocokkan data fingerprint dengan data Google Form sesuai
  sumber absensi masing-masing karyawan.

- Periksa tanggal kosong, duplikasi, keterlambatan, dan ketidaksesuaian.

- Jika ada data yang tidak jelas, konfirmasi kepada karyawan atau atasan
  terkait sebelum menetapkan rekap.

- Masukkan hasil akhir ke Google Sheets presensi. Sheet telah
  menggunakan rumus otomatis; periksa kembali input dan hasil rumus
  sebelum dipakai.

**Google Sheets rekap presensi:**
[Buka tautan ↗](https://docs.google.com/spreadsheets/d/1qqRrnEI4F__e45__aqiR4JXApo31cI_N2yvXRDv18ro/edit?gid=271868664#gid=271868664)

### D. Ketentuan absensi dan potongan
| **Kondisi**      | **Ketentuan yang berlaku**                                                                                                  |
|------------------|-----------------------------------------------------------------------------------------------------------------------------|
| Keterlambatan    | Toleransi 10 menit. Terlambat lebih dari 10 menit dikenakan potongan Rp10.000 per kejadian. Berlaku untuk seluruh karyawan. |
| Alpha            | Gaji dipotong secara prorata berdasarkan hari kerja.                                                                        |
| Sakit dengan SKD | Tidak mengurangi gaji, tetapi tetap dihitung sebagai ketidakhadiran untuk ketentuan uang makan.                             |
| Izin / cuti      | Ketidakhadiran dapat memengaruhi uang makan sesuai jumlah ketidakhadiran dalam periode.                                     |

### E. Proses payroll
- Setelah rekap absensi selesai dan tervalidasi, pindahkan jumlah hari
  hadir serta data absensi lain ke Google Sheets payroll.

- Periksa hasil perhitungan dan komponen gaji. Rumus telah tersedia di
  sheet; jangan mengubah rumus tanpa memahami dampaknya.

- Jika seluruh data sudah benar, input data payroll ke Accurate.

- Sampaikan total payroll final kepada Owner atau minta Verenita
  melakukan pengecekan ulang.

- Pastikan Owner memberikan persetujuan final sebelum pembayaran
  dilakukan.

- Koordinasikan proses pembayaran dengan pihak yang menjalankan
  transfer. Detail PIC transfer perlu dikonfirmasi karena tutorial
  mencakup Accurate dan KlikBCA.

**Google Sheets payroll:**
[Buka tautan ↗](https://docs.google.com/spreadsheets/d/15sw0VMAdLYMh9nnHDSrBWe8gVCdNz2SwvPCeVdbD5II/edit?gid=84037056#gid=84037056)

**Tutorial payroll Accurate dan KlikBCA (telah diberikan kepada
Verenita):**
[Buka tautan ↗](https://docs.google.com/document/d/1E_jCSq_P3fERMHIlFUC0TpU_KEu9MRi50Ec92y7iSVg/edit?tab=t.iszvpcdw0zci)

### F. Payroll host live
- Rekap payroll host live secara terpisah terlebih dahulu.

- Setelah rekap selesai, pindahkan data ke sheet payroll dan Accurate
  sesuai proses payroll.

**Sheet rekap payroll host live:**
[Buka tautan ↗](https://docs.google.com/spreadsheets/d/1on7sYnEh_meigVIvFVdQu17sw_Dr73z9nmsMOhU0ROc/edit?gid=0#gid=0)

### G. Perhitungan prorata
Gaji prorata untuk karyawan yang bekerja tidak satu bulan penuh dihitung
berdasarkan jumlah hari kerja, bukan jumlah hari kalender.

Catatan: Rincian formula prorata dan penanganan kasus khusus belum
dijelaskan secara terpisah. Gunakan formula yang sudah ada pada sheet
payroll dan konfirmasikan kasus di luar pola normal kepada
Owner/Accounting.
