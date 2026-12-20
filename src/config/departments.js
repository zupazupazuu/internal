// Daftar departemen, tim, ceklis tugas, hitungan, dan pilihan kendala.
// source 'mixed' = staff input + data otomatis; 'auto' = angka diambil otomatis (staff tetap isi ceklis).
// Semua data diisi manual oleh staf (tidak ada data otomatis dari marketplace, media sosial, atau Accurate).
// Isi ceklis & hitungan masih CONTOH. Ganti sesuai job scope tiap tim.
// Kunci (key) counter dipakai di database, jadi jangan diubah setelah dipakai;
// label boleh diubah kapan saja.

const departments = {
  finance_ga: {
    name: 'Finance & GA',
    source: 'manual',
    teams: ['Finance', 'General Affairs'],
    autoSources: [],
    autoMetrics: [],
    tasks: ['Input transaksi ke Accurate', 'Cek mutasi bank', 'Cek pencairan marketplace', 'Cek kebutuhan GA kantor'],
    counters: [
      { key: 'transaksi', label: 'Transaksi diinput' },
      { key: 'invoice', label: 'Invoice diproses' },
    ],
    issues: ['Tidak ada', 'Data belum lengkap', 'Sistem error', 'Lainnya'],
    kpis: ['Laporan keuangan tepat waktu', 'Pembayaran sesuai jadwal', 'Pajak dilaporkan tepat waktu'],
  },
  hrd: {
    name: 'HRD',
    source: 'manual',
    teams: ['HRD'],
    autoSources: [],
    autoMetrics: [],
    tasks: ['Rekap absensi karyawan', 'Perbarui rekrutmen', 'Cek masa percobaan & kontrak', 'Perbarui data karyawan'],
    counters: [
      { key: 'izin', label: 'Karyawan izin / sakit' },
      { key: 'kandidat', label: 'Kandidat diproses' },
    ],
    issues: ['Tidak ada', 'Data belum lengkap', 'Posisi sulit diisi', 'Lainnya'],
    kpis: ['Posisi kosong terisi', 'Absensi tercatat lengkap', 'Kontrak & masa percobaan diproses tepat waktu'],
  },
  operasional: {
    name: 'Operasional',
    source: 'manual',
    autoSources: [],
    autoMetrics: [],
    teams: ['Packing & shipping', 'Merchandiser', 'Purchasing', 'Stock', 'Admin marketplace', 'Event'],
    tasks: ['Cek pesanan masuk', 'Packing semua pesanan', 'Serah ke kurir', 'Rapikan area packing'],
    counters: [
      { key: 'dipacking', label: 'Pesanan dipacking' },
      { key: 'dikirim', label: 'Pesanan dikirim' },
      { key: 'retur', label: 'Retur diterima' },
    ],
    issues: ['Tidak ada', 'Stok kosong', 'Sistem error', 'Kurir telat', 'Lainnya'],
    kpis: ['Pesanan dikirim ≤ 24 jam', 'Akurasi stok', 'Komplain packing / salah kirim'],
  },
  sales: {
    name: 'Sales',
    teams: ['Host live', 'SPG'],
    source: 'manual',
    tasks: ['Persiapan live', 'Live sesuai jadwal', 'Pin produk & promo', 'Balas komentar penonton', 'Rekap hasil live'],
    counters: [],
    autoSources: [],
    autoMetrics: [],
    issues: ['Tidak ada', 'Koneksi / alat', 'Stok kosong', 'Sepi penonton', 'Lainnya'],
    kpis: ['Omset live', 'Jam live per bulan', 'Omset Shopee & TikTok Shop'],
  },
  marketing: {
    name: 'Marketing',
    teams: ['Content creator', 'Muse', 'Visual'],
    source: 'manual',
    tasks: ['Upload konten feed', 'Upload video TikTok', 'Balas komentar & DM', 'Siapkan konten besok'],
    counters: [],
    autoSources: [],
    autoMetrics: [],
    issues: ['Tidak ada', 'Produk belum siap', 'Talent / muse', 'Alat shooting', 'Lainnya'],
    kpis: ['Konten terposting vs target', 'Pertumbuhan pengikut', 'Tingkat interaksi'],
  },
};

const roles = {
  staff: 'Staf',
  manager: 'Manajer',
  direksi: 'Direksi',
};

const empStatuses = {
  fulltime: 'Karyawan tetap',
  probation: 'Masa percobaan',
  freelance: 'Pekerja lepas',
  magang: 'Magang',
};

module.exports = { departments, roles, empStatuses };
