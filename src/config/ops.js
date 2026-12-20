// Dashboard Operasional: form input per tim + KPI, sesuai file KPI_OPERASIONAL.xlsx.
//
// mode 'daily'  = satu input per hari per staff (bisa diubah di hari yang sama atau tanggal lain).
// mode 'record' = banyak baris (per PR / PO), tiap baris bisa diperbarui saat ada tanggal baru.
//
// KPI: 'compute' menghitung otomatis dari input. KPI dengan manual: true dinilai manager
// (centang tercapai / tidak) karena datanya tidak ada di form.
// Penilaian: target tercapai = poin penuh, tidak tercapai = 0.

const num = (v) => Number(v || 0);
const sum = (rows, k) => rows.reduce((a, r) => a + num(r.data[k]), 0);
const pct = (a, b) => (b > 0 ? (a / b) * 100 : null);
const fmtPct = (v, d = 1) => (v == null ? '—' : v.toFixed(d).replace('.', ',') + ' %');

// Hari kerja (Senin–Jumat) dari tanggal a ke b, tidak termasuk a.
function workdays(a, b) {
  if (!a || !b) return null;
  const s = new Date(a + 'T00:00:00Z');
  const e = new Date(b + 'T00:00:00Z');
  if (e < s) return 0;
  let n = 0;
  for (const d = new Date(s); d < e; d.setUTCDate(d.getUTCDate() + 1)) {
    const next = new Date(d);
    next.setUTCDate(next.getUTCDate() + 1);
    const wd = next.getUTCDay();
    if (wd !== 0 && wd !== 6) n++;
  }
  return n;
}
const days = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 864e5) : null);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

const teams = {
  packing: {
    match: ['Packing & shipping', 'Packing'],
    name: 'Packing',
    mode: 'daily',
    fields: [
      { key: 'paket', label: 'Jumlah paket', type: 'number', required: true },
      { key: 'freelance', label: 'Pekerja lepas yang bantu', type: 'number' },
      { key: 'salah', label: 'Kesalahan packing / salah resi', type: 'number' },
      { key: 'retur', label: 'Paket return', type: 'number' },
      { key: 'alasan', label: 'Alasan return', type: 'text' },
    ],
    kpis: [
      {
        key: 'produktivitas', label: 'Produktivitas', target: '80 – 120 paket / orang / shift', points: 40,
        compute: (rows) => {
          const v = avg(rows.map((r) => num(r.data.paket) / (1 + num(r.data.freelance))));
          return { actual: v == null ? '—' : Math.round(v) + ' paket / orang / hari', met: v == null ? null : v >= 80 };
        },
      },
      {
        key: 'akurasi', label: 'Akurasi order', target: 'Minimal 99,5 % benar', points: 30,
        compute: (rows) => {
          const t = sum(rows, 'paket');
          const v = pct(t - sum(rows, 'salah'), t);
          return { actual: fmtPct(v, 2), met: v == null ? null : v >= 99.5 };
        },
      },
      {
        key: 'retur', label: 'Kerusakan / retur', target: 'Maksimal 0,5 % dari total paket', points: 20,
        compute: (rows) => {
          const v = pct(sum(rows, 'retur'), sum(rows, 'paket'));
          return { actual: fmtPct(v, 2), met: v == null ? null : v <= 0.5 };
        },
      },
      {
        key: 'disiplin', label: 'Kehadiran & disiplin', target: '100 % hadir, maksimal telat 2× / bulan', points: 10,
        compute: (rows, ctx) => ({ actual: `${ctx.present} hari hadir · telat ${ctx.late}×`, met: ctx.present === 0 ? null : ctx.late <= 2 && ctx.present >= rows.length }),
      },
    ],
  },

  mp: {
    match: ['Admin marketplace', 'Admin MP'],
    name: 'Admin marketplace',
    mode: 'daily',
    fields: [
      { key: 'chat_masuk', label: 'Chat masuk', type: 'number', required: true },
      { key: 'chat_balas', label: 'Chat dibalas', type: 'number' },
      { key: 'order_total', label: 'Total order', type: 'number' },
      { key: 'resi', label: 'Total cetak resi', type: 'number' },
      { key: 'rating_shopee', label: 'Rating toko Shopee', type: 'decimal', step: '0.1', max: 5 },
      { key: 'rating_tiktok', label: 'Rating toko TikTok Shop', type: 'decimal', step: '0.1', max: 5 },
      { key: 'komplain', label: 'Total komplain', type: 'number' },
      { key: 'produk_update', label: 'Produk baru diperbarui', type: 'number' },
      { key: 'refund', label: 'Refund / return produk', type: 'number' },
      { key: 'bongkar_refund', label: 'Total bongkar refund produk', type: 'number' },
    ],
    kpis: [
      { key: 'balas_cepat', label: 'Kecepatan balas chat', target: 'Maksimal 5 menit di jam kerja', points: 20, manual: true },
      {
        key: 'chat_terbalas', label: 'Persentase chat terbalas', target: 'Minimal 98 %', points: 15,
        compute: (rows) => {
          const v = pct(sum(rows, 'chat_balas'), sum(rows, 'chat_masuk'));
          return { actual: fmtPct(v), met: v == null ? null : v >= 98 };
        },
      },
      {
        key: 'proses_order', label: 'Kecepatan proses order', target: 'Resi keluar ≤ 1×24 jam (ideal 4 jam)', points: 20,
        compute: (rows) => {
          const v = pct(sum(rows, 'resi'), sum(rows, 'order_total'));
          return { actual: v == null ? '—' : `${fmtPct(Math.min(v, 999))} order sudah resi`, met: v == null ? null : v >= 98 };
        },
      },
      {
        key: 'rating', label: 'Rating toko Shopee & TikTok Shop', target: 'Minimal 4,8 dari 5,0 di kedua toko', points: 20,
        compute: (rows) => {
          // Rating terakhir yang diisi untuk tiap toko (data lama "rating" dihitung sebagai Shopee).
          const latest = (key, alt) => {
            const r = rows
              .filter((x) => [key, alt].some((k) => k && x.data[k] !== '' && x.data[k] != null))
              .sort((a, b) => b.entry_date.localeCompare(a.entry_date))[0];
            if (!r) return null;
            const v = r.data[key] !== '' && r.data[key] != null ? r.data[key] : r.data[alt];
            return Number(v);
          };
          const sh = latest('rating_shopee', 'rating');
          const tt = latest('rating_tiktok');
          const f = (v) => (v == null ? '—' : v.toFixed(1).replace('.', ','));
          const vals = [sh, tt].filter((v) => v != null);
          return { actual: `Shopee ${f(sh)} · TikTok Shop ${f(tt)} (terakhir)`, met: vals.length ? vals.every((v) => v >= 4.8) : null };
        },
      },
      {
        key: 'komplain', label: 'Persentase komplain', target: 'Maksimal 1 % dari total order', points: 10,
        compute: (rows) => {
          const v = pct(sum(rows, 'komplain'), sum(rows, 'order_total'));
          return { actual: fmtPct(v, 2), met: v == null ? null : v <= 1 };
        },
      },
      {
        key: 'listing', label: 'Listing produk', target: 'Minimal 10 produk diperbarui / minggu', points: 10,
        compute: (rows, ctx) => {
          const total = sum(rows, 'produk_update');
          const need = Math.max(1, Math.ceil(ctx.daysElapsed / 7)) * 10;
          return { actual: `${total} produk (target ${need} s/d hari ini)`, met: rows.length ? total >= need : null };
        },
      },
      { key: 'order_bermasalah', label: 'Follow up order bermasalah', target: 'Selesai maksimal 2×24 jam', points: 5, manual: true },
    ],
  },

  stock: {
    match: ['Stock', 'Admin stock'],
    name: 'Admin stock',
    mode: 'record',
    dateLabel: 'Tanggal',
    fields: [
      { key: 'habis', label: 'Jumlah stok habis', type: 'number' },
      { key: 'habis_pr', label: 'Stok habis yang dibuatkan PR', type: 'number' },
      { key: 'no_pr', label: 'No. PR', type: 'text' },
      { key: 'tgl_pr', label: 'Tgl created PR', type: 'date' },
      { key: 'tgl_po', label: 'Tgl created PO', type: 'date' },
      { key: 'tgl_datang', label: 'Tgl kedatangan barang', type: 'date' },
      { key: 'tgl_gudang', label: 'Tgl masuk gudang', type: 'date' },
      { key: 'tgl_accurate', label: 'Tgl input Accurate', type: 'date' },
      { key: 'tgl_opname', label: 'Tgl stock opname', type: 'date' },
      { key: 'total_dicek', label: 'Total stok dicek saat opname', type: 'number' },
      { key: 'selisih', label: 'Selisih stock opname', type: 'number' },
      { key: 'opname_accurate', label: 'Stock opname sudah diinput ke Accurate', type: 'select', options: ['Belum', 'Sudah'] },
    ],
    kpis: [
      {
        key: 'akurasi', label: 'Akurasi stok', target: 'Minimal 99 % akurat', points: 20,
        compute: (rows) => {
          const op = rows.filter((r) => num(r.data.total_dicek) > 0);
          const v = pct(sum(op, 'total_dicek') - sum(op, 'selisih'), sum(op, 'total_dicek'));
          return { actual: fmtPct(v, 2), met: v == null ? null : v >= 99 };
        },
      },
      {
        key: 'selisih', label: 'Selisih stok', target: 'Maksimal 0,5 % selisih', points: 20,
        compute: (rows) => {
          const op = rows.filter((r) => num(r.data.total_dicek) > 0);
          const v = pct(sum(op, 'selisih'), sum(op, 'total_dicek'));
          return { actual: fmtPct(v, 2), met: v == null ? null : v <= 0.5 };
        },
      },
      {
        key: 'input_barang', label: 'Kecepatan input barang', target: 'Maksimal 1 hari setelah barang datang', points: 20,
        compute: (rows) => {
          const xs = rows.map((r) => days(r.data.tgl_gudang, r.data.tgl_accurate)).filter((x) => x != null);
          return { actual: xs.length ? `rata-rata ${avg(xs).toFixed(1).replace('.', ',')} hari` : '—', met: xs.length ? xs.every((x) => x <= 1) : null };
        },
      },
      {
        key: 'update_stok', label: 'Kecepatan pembaruan stok', target: 'Stok habis dibuatkan PR ≤ 1 hari', points: 20,
        compute: (rows) => {
          const habis = sum(rows, 'habis');
          const covered = pct(sum(rows, 'habis_pr'), habis);
          const lag = rows.map((r) => days(r.entry_date, r.data.tgl_pr)).filter((x) => x != null);
          const fast = lag.every((x) => x <= 1);
          return { actual: habis ? `${fmtPct(covered, 0)} dibuatkan PR` : '—', met: habis ? covered >= 100 && fast : null };
        },
      },
      { key: 'opname_jadwal', label: 'Ketepatan opname', target: '100 % opname sesuai jadwal', points: 10, manual: true },
      { key: 'kerapian', label: 'Kerapian gudang', target: 'Nilai cek gudang minimal 90', points: 10, manual: true },
    ],
  },

  purchasing: {
    match: ['Purchasing'],
    name: 'Purchasing',
    mode: 'record',
    dateLabel: 'Tgl PR',
    fields: [
      { key: 'tgl_po', label: 'Tgl PO', type: 'date' },
      { key: 'est_datang', label: 'Estimasi barang datang', type: 'date' },
      { key: 'supplier', label: 'Supplier', type: 'text' },
      { key: 'shipment', label: 'Shipment', type: 'text' },
      { key: 'ship_cn', label: 'Tgl kirim dari China', type: 'date' },
      { key: 'arr_jkt', label: 'Tgl sampai Jakarta', type: 'date' },
      { key: 'arr_zupa', label: 'Tgl sampai Zupa', type: 'date' },
      { key: 'total_produk', label: 'Total produk', type: 'number' },
      { key: 'total_refund', label: 'Total refund', type: 'number' },
      { key: 'good', label: 'Good', type: 'number' },
      { key: 'ng', label: 'NG', type: 'number' },
      { key: 'in_wh', label: 'Tgl masuk gudang', type: 'date' },
    ],
    kpis: [
      {
        key: 'tepat_waktu', label: 'Ketepatan pengiriman supplier', target: 'Minimal 95 % PO datang tepat waktu', points: 25,
        compute: (rows) => {
          const done = rows.filter((r) => r.data.arr_zupa && r.data.est_datang);
          const v = pct(done.filter((r) => r.data.arr_zupa <= r.data.est_datang).length, done.length);
          return { actual: done.length ? `${fmtPct(v, 0)} dari ${done.length} PO` : '—', met: v == null ? null : v >= 95 };
        },
      },
      { key: 'stok_kosong', label: 'Stok kosong', target: '0 kali barang best seller kosong karena telat beli', points: 10, manual: true },
      {
        key: 'kualitas', label: 'Kualitas barang datang', target: 'Maksimal 1 % reject', points: 20,
        compute: (rows) => {
          const v = pct(sum(rows, 'ng'), sum(rows, 'total_produk'));
          return { actual: fmtPct(v, 2), met: v == null ? null : v <= 1 };
        },
      },
      {
        key: 'lead_time', label: 'Waktu tunggu pembelian', target: 'Maksimal 14 – 20 hari kerja (PR → gudang)', points: 10,
        compute: (rows) => {
          const xs = rows.map((r) => workdays(r.entry_date, r.data.in_wh)).filter((x) => x != null);
          const v = avg(xs);
          return { actual: v == null ? '—' : `rata-rata ${Math.round(v)} hari kerja`, met: v == null ? null : v <= 20 };
        },
      },
      { key: 'akurasi_po', label: 'Akurasi PO', target: 'Minimal 98 % PO benar (spec, jumlah, harga)', points: 5, manual: true },
      { key: 'hemat', label: 'Penghematan biaya', target: 'Hemat minimal 5 – 10 % / bulan', points: 10, manual: true },
      {
        key: 'unboxing', label: 'Kecepatan unboxing barang', target: 'Barang datang → QC → masuk MP: 2 hari kerja', points: 20,
        compute: (rows) => {
          const xs = rows.map((r) => workdays(r.data.arr_zupa, r.data.in_wh)).filter((x) => x != null);
          return { actual: xs.length ? `rata-rata ${avg(xs).toFixed(1).replace('.', ',')} hari kerja` : '—', met: xs.length ? xs.every((x) => x <= 2) : null };
        },
      },
    ],
  },
};

// Bonus KPI per bulan (sheet NOMINAL).
const bonusTiers = [
  { min: 76, max: 100, amount: 500000, label: 'Rp 500.000' },
  { min: 51, max: 75, amount: 400000, label: 'Rp 400.000' },
  { min: 30, max: 50, amount: 300000, label: 'Rp 300.000' },
  { min: 0, max: 29, amount: 0, label: 'Tidak ada bonus · dievaluasi, karyawan menyelesaikan kontrak' },
];

function teamOf(teamName) {
  const t = String(teamName || '').trim().toLowerCase();
  return Object.keys(teams).find((k) => teams[k].match.some((m) => m.toLowerCase() === t)) || null;
}

function bonusFor(score) {
  return bonusTiers.find((b) => score >= b.min && score <= b.max) || bonusTiers[bonusTiers.length - 1];
}

module.exports = { teams, bonusTiers, teamOf, bonusFor, workdays };
