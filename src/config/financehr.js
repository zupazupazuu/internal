// Pengaturan Dashboard Finance & GA dan HRD. Ubah daftar di sini kapan saja.

const income = ['Pencairan Shopee', 'Pencairan TikTok Shop', 'Penjualan website', 'Penjualan bazaar / event', 'Konsinyasi', 'Lainnya'];
const expense = ['Pembelian supplier', 'Gaji & tunjangan', 'Ongkir & packing', 'Iklan & marketing', 'Operasional kantor', 'Lainnya'];
const methods = ['Transfer bank', 'Cash', 'QRIS'];

// Ceklis payroll bulanan (urut). Kunci jangan diubah setelah dipakai.
const payrollSteps = [
  { key: 'absensi', label: 'Rekap absensi, lembur & cuti' },
  { key: 'hitung', label: 'Hitung gaji, tunjangan & potongan' },
  { key: 'bpjs', label: 'Hitung BPJS Kesehatan & Ketenagakerjaan' },
  { key: 'pph21', label: 'Hitung PPh 21' },
  { key: 'approval', label: 'Approval direksi' },
  { key: 'transfer', label: 'Transfer gaji ke rekening karyawan' },
  { key: 'slip', label: 'Kirim slip gaji' },
  { key: 'accurate', label: 'Catat payroll di Accurate' },
];

// Ceklis pajak bulanan (untuk masa pajak bulan lalu). Batas waktu mengikuti PMK 81/2024:
// PPh disetor paling lambat tgl 15 dan SPT Masa dilapor paling lambat tgl 20 bulan berikutnya;
// PPN disetor & dilapor paling lambat akhir bulan berikutnya. Kalau jatuh di hari libur, mundur ke hari kerja berikutnya.
const taxSteps = [
  { group: 'Pajak karyawan', key: 'pph21_hitung', label: 'Hitung PPh 21 semua karyawan' },
  { group: 'Pajak karyawan', key: 'pph21_bupot', label: 'Buat bukti potong PPh 21 di Coretax' },
  { group: 'Pajak karyawan', key: 'pph21_setor', label: 'Setor PPh 21', due: 15 },
  { group: 'Pajak karyawan', key: 'pph21_lapor', label: 'Lapor SPT Masa PPh 21', due: 20 },
  { group: 'Pajak bulanan perusahaan', key: 'pph_final', label: 'Setor PPh final / PPh 25', due: 15 },
  { group: 'Pajak bulanan perusahaan', key: 'pph23', label: 'Potong, setor & lapor PPh 23 (jasa / vendor)', due: 15 },
  { group: 'Pajak bulanan perusahaan', key: 'ppn', label: 'PPN: faktur, setor & lapor SPT Masa (jika PKP)', due: 'akhir' },
  { group: 'Pajak bulanan perusahaan', key: 'rekon', label: 'Rekonsiliasi pajak di Accurate' },
];

const vacancyStatuses = ['Dibuka', 'Seleksi CV', 'Interview', 'Offering', 'Terisi', 'Ditutup'];

module.exports = { income, expense, methods, payrollSteps, taxSteps, vacancyStatuses };
