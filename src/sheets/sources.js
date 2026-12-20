// Spreadsheet situs lain & data HRD yang ikut direkap. Di rekap hanya tampil JUMLAH (dan pengelompokan
// seperti posisi, jenis surat, divisi, nama host). Gaji, rekening, NIK, alamat, email, nomor HP TIDAK ditampilkan.
//   gid        nomor tab dari URL (…#gid=123); kosong = tab pertama
//   tsColumn   kolom tanggal; kosong = dicari otomatis (Timestamp, lalu Tanggal / Date / Waktu)
//   groupBy    daftar kolom untuk dipecah; dipakai kolom pertama yang ada
//   mode       'periode' (default, dihitung per minggu/bulan/kuartal) atau 'total' (jumlah data saat ini, mis. inventaris)
//   depts      departemen yang manajernya ikut melihat (direksi selalu melihat semua)
// Nama yang kosong diambil dari judul spreadsheet (mis. Checklist GA, RUMAH TANGGA HR, Kebersihan, SATURDAY FUNDAY).
// Pengaturan menurut judul spreadsheet (dipakai kalau judulnya cocok), untuk spreadsheet yang tautannya
// belum dipetakan satu per satu.
const byTitle = [
  { match: /checklist\s*ga/i, name: 'Checklist GA (rumah tangga kantor)', mode: 'total', groupBy: ['Kondisi'], countLabel: 'Item dicek' },
  { match: /rumah\s*tangga/i, name: 'Rumah tangga HR (pengeluaran tetap)', mode: 'total', groupBy: ['Kategori'], countLabel: 'Pos pengeluaran' },
  { match: /kebersihan/i, name: 'Kebersihan (piket harian)', groupBy: ['Ruangan Bekerja'], countLabel: 'Laporan piket' },
  { match: /saturday\s*funday/i, name: 'Saturday Funday', mode: 'total', countLabel: 'Opsi kegiatan' },
];

const list = [
  // Situs karyawan
  { key: 'hiring', name: 'Pelamar · hiring.zupazupazuu.id', spreadsheetId: '1mKK8FyjKfMYS6_8ybfIMKtwZoCwKkhlVGjrHc1cgMfE', tab: 'Sheet1', tsColumn: 'Timestamp', groupBy: ['Posisi'], countLabel: 'Pelamar masuk', depts: ['hrd'] },
  { key: 'absensi-form', name: 'Absensi Google Form (WFH / tanpa fingerprint)', spreadsheetId: '10gTxRoiRV0JPdTW0FZPuHMeU0EDPzTmgzW2eSKtKwH0', gid: 0, countLabel: 'Absen tercatat', depts: ['hrd'] },
  { key: 'sheet2', spreadsheetId: '1fb4FHZhXMPRKrgv5sWiLqMEF1eQdBzuCpLaN0gbyv6A', gid: 0, countLabel: 'Isian masuk', depts: [] },
  { key: 'sheet3', spreadsheetId: '1_NBW1GWBQxMZxNwwxryQOeQXEGKTTrHFiFAXx_4vEkc', gid: 1767390584, countLabel: 'Isian masuk', depts: [] },
  { key: 'sheet5', spreadsheetId: '1RcXw3Jl-t_fjf_JwemTzJTZ2XE3xR8CENRBrh3KUsLU', gid: 2142190974, countLabel: 'Isian masuk', depts: [] },

  // Data HRD
  { key: 'presensi-host', name: 'Presensi host live', spreadsheetId: '1F9QJlqvi0MABEv32b88IevPOb6Zo0pe7ivVgPxm2-mM', gid: 1905745625, groupBy: ['Role / Name', 'Nama'], countLabel: 'Check-in live', depts: ['hrd', 'sales'] },
  { key: 'reimbursement', name: 'Reimbursement', spreadsheetId: '1wVFxLshsUJpg1CscYNbaOlo_3u-X_qLyteTtiEzNh78', gid: 2118522769, groupBy: ['Divisi', 'Detail Kebutuhan', 'Keperluan'], countLabel: 'Pengajuan', depts: ['hrd', 'finance_ga'] },
  { key: 'bonus', name: 'Bonus content creator & host live', spreadsheetId: '1d69K-NWvbrpFfrfHTKamz4mW7asISR82N7MbQGJzLNU', gid: 494938228, groupBy: ['Nama', 'Nama Host', 'Role / Name'], countLabel: 'Klaim bonus', depts: ['hrd'] },
  { key: 'surat', name: 'Surat HR (offer letter, kontrak, NDA, SP)', spreadsheetId: '1XPrCRaGqiUAYmm3-i6itRM_nE5gzAT5eQoYsA-SoTFQ', gid: 0, tsColumn: 'Tanggal Terbit', groupBy: ['Jenis Surat'], countLabel: 'Surat terbit', depts: ['hrd'] },
  { key: 'inventaris', name: 'Inventaris elektronik kantor', spreadsheetId: '1Qu6ZmG-slt38MJRFR04qOD8kOSlp3lE3a-yjI6-i0pU', gid: 63448524, mode: 'total', groupBy: ['Barang Elektronik', 'Barang'], countLabel: 'Barang tercatat', depts: ['hrd', 'finance_ga'] },
  { key: 'payroll-host', name: 'Payroll host live', spreadsheetId: '1on7sYnEh_meigVIvFVdQu17sw_Dr73z9nmsMOhU0ROc', gid: 1233695335, countLabel: 'Baris tercatat', depts: ['hrd'] },
  { key: 'presensi', name: 'Rekap presensi', spreadsheetId: '1qqRrnEI4F__e45__aqiR4JXApo31cI_N2yvXRDv18ro', gid: 1183628841, countLabel: 'Baris presensi', depts: ['hrd'] },
  { key: 'master-karyawan', name: 'Master data karyawan', spreadsheetId: '1Gxsm4-ptMcESRKPrGZALLDHwGvtpunaxeq-_rp5yB0I', gid: 1833708429, mode: 'total', groupBy: ['Divisi', 'Departemen', 'Status', 'Status Karyawan'], countLabel: 'Karyawan tercatat', depts: ['hrd'] },
  { key: 'hrd-1', groupBy: ['Ruangan Bekerja', 'Kategori', 'Jenis', 'Item'], spreadsheetId: '1GlyijBjQdflKx-YqqdXMNQc_YkU8SncFKjt_OGBZDUQ', gid: 0, countLabel: 'Data', depts: ['hrd', 'finance_ga'] },
  { key: 'hrd-2', groupBy: ['Ruangan Bekerja', 'Kategori', 'Jenis', 'Item'], spreadsheetId: '1BdUE3LqnMdUvF780KNG3KnNT5BWLqGlHZtRsq5zIz7k', gid: 0, countLabel: 'Data', depts: ['hrd', 'finance_ga'] },
  { key: 'hrd-3', groupBy: ['Ruangan Bekerja', 'Kategori', 'Jenis', 'Item'], spreadsheetId: '1zWEdV2TOTWJ3FmJ2FH1vPnkFb_LEgxh_7XcbNQDR7vw', gid: 514002758, countLabel: 'Data', depts: ['hrd', 'finance_ga'] },
  { key: 'hrd-4', groupBy: ['Ruangan Bekerja', 'Kategori', 'Jenis', 'Item'], spreadsheetId: '1MTe9Wb4QsdxNvkpZZOdCqRbEWodBSDdfgL8gpUkLqAU', gid: 0, countLabel: 'Data', depts: ['hrd', 'finance_ga'] },
];

module.exports = list;
module.exports.byTitle = byTitle;
