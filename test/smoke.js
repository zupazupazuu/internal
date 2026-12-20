// Tes cepat seluruh alur dengan database sementara di memori.
// Jalankan: npm test
delete process.env.DATABASE_URL;
process.env.ADMIN_EMAIL = 'direksi@test.local';
process.env.ADMIN_PASSWORD = 'rahasia-direksi-123';
process.env.PORT = '3999';
const cfgFin = require('../src/config/financehr');
process.env.VAULT_KEY = 'kunci-tes-brankas-akses-0123456789abcdef';
process.env.JAM_MASUK = '23:59';

const assert = require('assert');
const { start } = require('../src/server');

const BASE = 'http://localhost:3999';

function client() {
  const jar = {};
  async function req(method, path, form) {
    const headers = { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') };
    let body;
    if (form) {
      headers['content-type'] = 'application/x-www-form-urlencoded';
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(form)) [].concat(v).forEach((x) => p.append(k, x));
      body = p.toString();
    }
    const res = await fetch(BASE + path, { method, headers, body, redirect: 'manual' });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      jar[pair.slice(0, i)] = pair.slice(i + 1);
    }
    const text = await res.text();
    return { status: res.status, location: res.headers.get('location'), text };
  }
  const csrfOf = (html) => (html.match(/name="_csrf" value="([^"]+)"/) || [])[1];
  return {
    get: (p) => req('GET', p),
    async post(p, form, fromPage = p) {
      const page = await req('GET', fromPage);
      return req('POST', p, { _csrf: csrfOf(page.text), ...form });
    },
    async postMultipart(path, fields, fromPage, file) {
      const page = await req('GET', fromPage);
      const fd = new FormData();
      fd.append('_csrf', csrfOf(page.text));
      for (const [k, v] of Object.entries(fields)) fd.append(k, v);
      if (file) fd.append('screenshot', new Blob([file.data], { type: file.type }), file.name);
      const headers = { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') };
      const res = await fetch(BASE + path, { method: 'POST', headers, body: fd, redirect: 'manual' });
      return { status: res.status, location: res.headers.get('location'), text: await res.text() };
    },
    raw: (p) => fetch(BASE + p, { headers: { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') }, redirect: 'manual' }),
    async login(email, password) {
      return this.post('/login', { email, password }, '/login');
    },
  };
}

(async () => {
  const server = await start();
  try {
    // Publik
    const anon = client();
    let r = await anon.get('/');
    assert.strictEqual(r.status, 200);
    assert(r.text.includes('Zupazupazuu Global'));
    r = await anon.get('/direksi');
    assert.strictEqual(r.location, '/login');

    // Login salah
    r = await anon.login('direksi@test.local', 'salah');
    assert.strictEqual(r.status, 401);

    // CSRF wajib
    r = await (async () => {
      const res = await fetch(BASE + '/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'email=a&password=b', redirect: 'manual' });
      return { status: res.status };
    })();
    assert.strictEqual(r.status, 403);

    // Direksi login & buat akun awal
    const dir = client();
    r = await dir.login('direksi@test.local', 'rahasia-direksi-123');
    assert.strictEqual(r.location, '/direksi');
    r = await dir.post('/direksi/karyawan/awal', {}, '/direksi/karyawan');
    assert.strictEqual(r.status, 200);
    const creds = [...r.text.matchAll(/<td>([^<]+@zupazupazuu\.net)<\/td><td style="font-family: monospace; font-size: 15px">([^<]+)<\/td>/g)].map((m) => ({ email: m[1], password: m[2] }));
    assert.strictEqual(creds.length, 19, 'harus 19 akun awal, dapat ' + creds.length);
    const pw = (email) => creds.find((c) => c.email === email).password;

    // Staff operasional: absen, lapor
    const st = client();
    r = await st.login('staff2.operasional@zupazupazuu.net', pw('staff2.operasional@zupazupazuu.net'));
    assert.strictEqual(r.location, '/dept/operasional');
    r = await st.get('/dept/operasional');
    assert(r.text.includes('Absen masuk') && r.text.includes('Kirim laporan'));
    r = await st.post('/dept/operasional/absen', {}, '/dept/operasional');
    assert(r.location.includes('ok=masuk'));
    r = await st.post('/dept/operasional/laporan', { tasks: ['0', '2'], c_dipacking: '120', c_dikirim: '118', c_retur: '2', issue: 'Kurir telat' }, '/dept/operasional');
    assert(r.location.includes('ok=laporan'));
    r = await st.get('/dept/operasional');
    assert(r.text.includes('Laporan hari ini terkirim'));
    // Staff tidak boleh buka departemen lain / direksi
    r = await st.get('/dept/sales');
    assert.strictEqual(r.status, 403);
    r = await st.get('/direksi');
    assert.strictEqual(r.status, 403);

    // Manager operasional melihat laporan staff & kirim laporan bulanan
    const mg = client();
    r = await mg.login('manager.operasional@zupazupazuu.net', pw('manager.operasional@zupazupazuu.net'));
    assert.strictEqual(r.location, '/dept/operasional');
    r = await mg.get('/dept/operasional');
    assert(r.text.includes('Staf Operasional 2') && r.text.includes('Sudah lapor'));
    assert(r.text.includes('>120<'), 'total dipacking 120 tampil');
    assert(!r.text.includes('Data otomatis'), 'tidak ada data otomatis');
    const repId = (r.text.match(/\/dept\/operasional\/laporan\/(\d+)/) || [])[1];
    r = await mg.get('/dept/operasional/laporan/' + repId);
    assert(r.text.includes('Kurir telat'));
    r = await mg.post('/dept/operasional/laporan-bulanan', { target: 'Hampir', main_issue: 'Kurir telat', putusan: 'Ya', note: 'Perlu kurir cadangan' }, '/dept/operasional');
    assert(r.location.includes('ok=bulanan'));
    r = await mg.get('/dept/marketing');
    assert.strictEqual(r.status, 403);


    // Operasional: Packing (harian) + KPI
    const pk = client();
    await pk.login('staff1.operasional@zupazupazuu.net', pw('staff1.operasional@zupazupazuu.net'));
    r = await pk.get('/dept/operasional');
    assert.strictEqual(r.location, '/dept/operasional/kerja');
    r = await pk.get('/dept/operasional/kerja');
    assert(r.text.includes('Jumlah paket') && r.text.includes('KPI Packing'));
    r = await pk.post('/dept/operasional/input', { entry_date: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), paket: '100', freelance: '0', salah: '0', retur: '0', alasan: '' }, '/dept/operasional/kerja');
    assert(r.location.includes('ok=simpan'), r.location);
    r = await pk.get('/dept/operasional/kerja');
    assert(r.text.includes('100 paket / orang / hari'), 'produktivitas');
    assert(/>(90|100) <span class="muted" style="font-size: 13px; font-weight: 400">\/ 100 poin/.test(r.text), 'skor packing 90/100');

    // Purchasing (record): tambah lalu lengkapi
    const pu = client();
    await pu.login('staff3.operasional@zupazupazuu.net', pw('staff3.operasional@zupazupazuu.net'));
    r = await pu.post('/dept/operasional/input', { entry_date: '2026-12-01', tgl_po: '2026-12-02', est_datang: '2026-12-20', supplier: 'Yiwu A', total_produk: '500', ng: '2' }, '/dept/operasional/kerja');
    assert(r.location.includes('ok=simpan'));
    r = await pu.get('/dept/operasional/kerja');
    const eid = (r.text.match(/ubah=(\d+)/) || [])[1];
    assert(eid, 'ada baris PO');
    r = await pu.post('/dept/operasional/input', { id: eid, entry_date: '2026-12-01', tgl_po: '2026-12-02', est_datang: '2026-12-20', supplier: 'Yiwu A', total_produk: '500', ng: '2', arr_zupa: '2026-12-10', in_wh: '2026-12-11' }, '/dept/operasional/kerja?ubah=' + eid);
    r = await pu.get('/dept/operasional/kerja');
    assert(r.text.includes('100 % dari 1 PO'), 'tepat waktu');

    // Manager: KPI semua staff + nilai manual
    r = await mg.get('/dept/operasional/kpi');
    assert(r.text.includes('KPI &amp; bonus Operasional') && r.text.includes('Staf Operasional 1'));
    const sid3 = (r.text.match(/staff=(\d+)#s\d+" style="text-decoration: none">Staf Operasional 3/) || [])[1];
    r = await mg.post('/dept/operasional/kpi/' + sid3, { period: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7), kpi: 'akurasi_po', met: '1' }, '/dept/operasional/kpi?staff=' + sid3);
    r = await mg.get('/dept/operasional/kpi?staff=' + sid3);
    assert(r.text.includes('Nilai dari manajer') && r.text.includes('aria-pressed="true"'));
    r = await pk.get('/dept/operasional/kpi');
    assert.strictEqual(r.location, '/dept/operasional/kerja');

    // Sales: daily report host live (form live.zupazupazuu.id) + rekap manager
    const sl = client();
    await sl.login('staff1.sales@zupazupazuu.net', pw('staff1.sales@zupazupazuu.net'));
    r = await sl.get('/dept/sales');
    assert.strictEqual(r.location, '/dept/sales/kerja');
    r = await sl.get('/dept/sales/kerja');
    assert(r.text.includes('Permintaan pembeli') && r.text.includes('Poin sorotan') && r.text.includes('Total diskon live'));
    const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
    r = await sl.postMultipart('/dept/sales/laporan-live', { report_date: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), demand: 'banyak minta anting', highlight: 'gelang putus', jam: '2', menit: '30', revenue: '1750000', discount: '125000', violation: 'ya', display: 'tidak', suggestion: 'lampu kurang terang' }, '/dept/sales/kerja', { data: png, type: 'image/png', name: 'bukti.png' });
    assert(r.location && r.location.includes('ok=laporan'), 'sales kirim ' + r.status + ' ' + r.location);
    r = await sl.get('/dept/sales/kerja');
    assert(r.text.includes('Rp 1.750.000') && r.text.includes('2 jam 30 menit'));
    const bid = (r.text.match(/\/dept\/sales\/bukti\/(\d+)/) || [])[1];
    const img = await sl.raw('/dept/sales/bukti/' + bid);
    assert.strictEqual(img.headers.get('content-type'), 'image/png');
    // tanpa token CSRF ditolak
    r = await (async () => { const fd = new FormData(); fd.append('demand', 'x'); const res = await fetch(BASE + '/dept/sales/laporan-live', { method: 'POST', body: fd, redirect: 'manual' }); return { status: res.status, location: res.headers.get('location') }; })();
    assert(r.status === 403 || r.location === '/login');
    const sm = client();
    await sm.login('manager.sales@zupazupazuu.net', pw('manager.sales@zupazupazuu.net'));
    r = await sm.get('/dept/sales/rekap');
    assert(r.text.includes('Total omset live') && r.text.includes('Rp 1.750.000') && r.text.includes('Rp 125.000') && r.text.includes('banyak minta anting'));
    r = await sm.get('/dept/sales');
    assert(r.text.includes('Rekap live bulanan') && r.text.includes('Sudah lapor'));
    const img2 = await sm.raw('/dept/sales/bukti/' + bid);
    assert.strictEqual(img2.status, 200);

    // Marketing: input engagement mingguan
    const mk = client();
    await mk.login('staff1.marketing@zupazupazuu.net', pw('staff1.marketing@zupazupazuu.net'));
    r = await mk.get('/dept/marketing');
    assert.strictEqual(r.location, '/dept/marketing/kerja');
    r = await mk.get('/dept/marketing/kerja');
    const wk = (r.text.match(/name="week" value="([^"]+)"/) || [])[1];
    r = await mk.post('/dept/marketing/mingguan', { platform: 'instagram', week: wk, reach: '10000', views: '25000', likes: '800', comments: '120', shares: '50', saves: '30', followers_new: '210', posts: '6' }, '/dept/marketing/kerja');
    assert(r.location.includes('ok=instagram'));
    r = await mk.get('/dept/marketing/kerja');
    assert(r.text.includes('10,00 %'), 'engagement rate 10%');
    const mm = client();
    await mm.login('manager.marketing@zupazupazuu.net', pw('manager.marketing@zupazupazuu.net'));
    r = await mm.get('/dept/marketing');
    assert(r.text.includes('Interaksi mingguan'));
    r = await mm.get('/dept/marketing/kerja');
    assert(r.text.includes('10,00 %'));
    r = await sl.get('/dept/marketing/kerja');
    assert.strictEqual(r.status, 403);

    // Direksi melihat semuanya
    r = await dir.get('/direksi');
    assert(r.text.includes('Laporan bulanan manajer'));
    assert(r.text.includes('Perlu kurir cadangan') === false); // catatan hanya di detail departemen
    assert(r.text.includes('>Hampir<'));
    r = await dir.get('/dept/finance_ga');
    assert.strictEqual(r.status, 200);
    r = await dir.get('/dept/hrd');
    assert.strictEqual(r.status, 200);
    r = await dir.get('/dept/sales/rekap');
    assert(r.text.includes('Rp 1.750.000'));
    r = await dir.get('/dept/marketing/kerja');
    assert(r.text.includes('10,00 %'));
    r = await dir.get('/dept/operasional/kpi');
    assert(r.text.includes('Staf Operasional 1'));
    r = await dir.get('/dept/finance_ga/kerja');
    assert(!r.text.includes('Dari Accurate') && !r.text.includes('Laporan keuangan'), 'tidak ada data dari Accurate');

    // Rating Shopee & TikTok Shop diisi manual harian oleh Admin marketplace → tampil di direksi
    const amp = client();
    await amp.login('staff5.operasional@zupazupazuu.net', pw('staff5.operasional@zupazupazuu.net'));
    r = await amp.get('/dept/operasional/kerja');
    assert(r.text.includes('Rating toko Shopee') && r.text.includes('Rating toko TikTok Shop'));
    r = await amp.post('/dept/operasional/input', { entry_date: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), chat_masuk: '50', chat_balas: '50', order_total: '20', resi: '20', rating_shopee: '4.9', rating_tiktok: '4.7', komplain: '0' }, '/dept/operasional/kerja');
    r = await dir.get('/direksi');
    assert(r.text.includes('Rating Shopee') && r.text.includes('4,9') && r.text.includes('4,7') && !r.text.includes('belum terhubung'));
    r = await amp.get('/dept/operasional/kerja');
    assert(r.text.includes('Shopee 4,9 · TikTok Shop 4,7'));

    // Finance & GA dan HRD: dua departemen terpisah, masing-masing satu halaman
    const fg = client();
    await fg.login('staff.finance@zupazupazuu.net', pw('staff.finance@zupazupazuu.net'));
    r = await fg.get('/dept/finance_ga/kerja');
    assert(r.text.includes('Dasbor Finance &amp; GA') && r.text.includes('Pemasukan &amp; pengeluaran') && r.text.includes('Ceklis payroll'));
    assert(!r.text.includes('Finance &amp; HR'), 'tidak ada lagi Finance & HR');
    r = await fg.post('/dept/finance_ga/transaksi', { type: 'pemasukan', category: cfgFin.income[0], amount: '1.250.000', method: cfgFin.methods[0], note: 'tes' }, '/dept/finance_ga/kerja');
    r = await fg.get('/dept/finance_ga/kerja');
    assert(r.text.includes('Rp 1.250.000'));
    r = await fg.raw('/dept/hrd/kerja');
    assert.strictEqual(r.status, 403, 'finance tidak bisa buka HRD');
    const hr = client();
    await hr.login('staff.hrd@zupazupazuu.net', pw('staff.hrd@zupazupazuu.net'));
    r = await hr.raw('/dept/hrd');
    assert.strictEqual(r.status, 302);
    r = await hr.get('/dept/hrd/kerja');
    assert(r.text.includes('Dasbor HRD') && r.text.includes('Rekrutmen berjalan') && r.text.includes('Laporan harian') && !r.text.includes('Pemasukan'));
    r = await hr.post('/dept/hrd/laporan', { tasks: ['0', '1'], c_izin: '2', c_kandidat: '5', issue: 'Tidak ada' }, '/dept/hrd/kerja');
    r = await hr.get('/dept/hrd/kerja?ok=laporan');
    assert(r.text.includes('Laporan hari ini terkirim'));
    r = await hr.post('/dept/hrd/lowongan', { position: 'Host live', department: 'sales', needed: '2' }, '/dept/hrd/kerja');
    r = await hr.get('/dept/hrd/kerja');
    assert(r.text.includes('Host live'));
    r = await hr.raw('/dept/finance_ga/kerja');
    assert.strictEqual(r.status, 403, 'HRD tidak bisa buka Finance & GA');
    r = await hr.get('/dept/hrd/karyawan');
    assert.strictEqual(r.status, 200);
    const mh = client();
    await mh.login('manager.hrd@zupazupazuu.net', pw('manager.hrd@zupazupazuu.net'));
    r = await mh.get('/dept/hrd');
    assert(r.text.includes('Staf HRD') && r.text.includes('Tim &amp; laporan bulanan'));


    // Rekap otomatis per minggu / bulan / kuartal
    for (const pr of ['minggu', 'bulan', 'kuartal']) {
      r = await dir.get('/rekap?periode=' + pr);
      assert.strictEqual(r.status, 200, 'rekap ' + pr);
      assert(r.text.includes('Finance &amp; GA') && r.text.includes('Operasional') && r.text.includes('Sales') && r.text.includes('Marketing') && r.text.includes('HRD'));
    }
    r = await dir.get('/rekap?periode=bulan');
    assert(r.text.includes('Paket dipacking') && r.text.includes('Omset live') && r.text.includes('Rp 1.750.000') && r.text.includes('Belum tersambung'));
    r = await dir.get('/rekap?periode=kuartal&geser=-1');
    assert(r.text.includes('Kuartal'));
    r = await mg.get('/rekap?periode=minggu');
    assert(r.text.includes('Paket dipacking') && !r.text.includes('Omset live'), 'manajer hanya melihat departemennya');
    r = await st.raw('/rekap');
    assert.strictEqual(r.status, 403, 'staf tidak bisa membuka rekap');

    // HRD membuat akun karyawan baru → wajib onboarding dulu
    r = await hr.get('/dept/hrd/akun');
    assert(r.text.includes('Tambah akun') && !r.text.includes('Akun awal departemen'), 'HRD tidak membuat akun awal');
    r = await hr.post('/dept/hrd/akun', { name: 'Karyawan Baru', email: 'baru@zupazupazuu.net', role: 'staff', department: 'sales', team: 'Host live', emp_status: 'probation', join_date: '2026-12-21', password: 'sandiBaru123' }, '/dept/hrd/akun');
    assert(r.text.includes('baru@zupazupazuu.net') && r.text.includes('wajib onboarding'));
    r = await hr.post('/dept/hrd/akun', { name: 'Coba Direksi', email: 'coba.direksi@zupazupazuu.net', role: 'direksi', department: 'sales', password: 'sandiBaru123' }, '/dept/hrd/akun');
    const cd = (await require('../src/db').query(`SELECT role FROM users WHERE email = 'coba.direksi@zupazupazuu.net'`))[0];
    assert.strictEqual(cd.role, 'staff', 'HRD tidak bisa membuat akun direksi');
    const nb = client();
    r = await nb.login('baru@zupazupazuu.net', 'sandiBaru123');
    r = await nb.get('/dept/sales/kerja');
    assert.strictEqual(r.status, 302);
    assert.strictEqual(r.location, '/onboarding', 'akun baru diarahkan ke onboarding');
    r = await nb.get('/sop');
    assert.strictEqual(r.location, '/onboarding');
    r = await nb.get('/onboarding');
    assert(r.text.includes('slide 1 dari 37') && r.text.includes('/onboarding/img/slide01.webp'));
    r = await nb.get('/onboarding?slide=20');
    assert(r.text.includes('slide 1 dari 37'), 'tidak bisa melompat ke depan');
    r = await nb.raw('/onboarding/img/slide01.webp');
    assert.strictEqual(r.status, 200);
    r = await nb.post('/onboarding/selesai', { setuju: '1' }, '/onboarding');
    r = await nb.get('/dept/sales/kerja');
    assert.strictEqual(r.location, '/onboarding', 'belum boleh selesai sebelum semua slide dibaca');
    for (let i = 1; i < 37; i++) await nb.post('/onboarding/lanjut', { slide: String(i) }, '/onboarding?slide=' + i);
    r = await nb.get('/onboarding?slide=37');
    assert(r.text.includes('Selesai onboarding'));
    r = await nb.post('/onboarding/selesai', { setuju: '1' }, '/onboarding?slide=37');
    r = await nb.get('/dept/sales/kerja');
    assert.strictEqual(r.status, 200, 'setelah onboarding, dasbor terbuka');
    r = await hr.get('/dept/hrd/akun');
    assert(r.text.includes('Selesai') && r.text.includes('Wajibkan ulang'));
    r = await sl.raw('/dept/hrd/akun');
    assert.strictEqual(r.status, 403, 'sales tidak bisa kelola akun');
    r = await dir.get('/direksi/karyawan');
    assert(r.text.includes('Akun awal departemen') && r.text.includes('Karyawan Baru'));

    // Tutorial & SOP
    r = await st.get('/sop');
    assert(r.text.includes('Tutorial &amp; SOP') && r.text.includes('Stock opname') && r.text.includes('Akses sistem'));
    r = await st.get('/sop/operasional/stock-opname');
    assert(r.text.includes('/sop/operasional/img/') && r.text.includes('Berikutnya'));
    const imgPath = (r.text.match(/src="(\/sop\/operasional\/img\/[^"]+)"/) || [])[1];
    const im = await st.raw(imgPath);
    assert.strictEqual(im.status, 200);
    const anonImg = await fetch(BASE + imgPath, { redirect: 'manual' });
    assert.strictEqual(anonImg.status, 302, 'gambar SOP butuh login');
    r = await st.get('/sop?q=desty');
    assert(r.text.includes('Desty Omni'));
    r = await st.get('/sop/operasional/akses-sistem');
    assert(!/Password\s*:/i.test(r.text), 'tidak ada password di SOP');
    r = await sl.get('/sop');
    assert(r.text.includes('Software yang digunakan') && !r.text.includes('Stock opname'), 'sales hanya melihat bagian Umum');
    r = await sl.get('/sop/umum/software');
    assert(r.text.includes('Accurate') && r.text.includes('Desty') && r.text.includes('Google Meet'));
    r = await sl.raw('/sop/operasional/stock-opname');
    assert.strictEqual(r.status, 403);
    r = await sl.get('/dept/sales/kerja');
    assert(r.text.includes('href="/sop"'), 'menu Tutorial & SOP muncul untuk semua karyawan (bagian Umum)');
    r = await dir.get('/sop/operasional/stock-opname');
    assert.strictEqual(r.status, 200);

    // Brankas email & password (terenkripsi di database)
    const fs = require('fs');
    const seedTxt = fs.readFileSync(__dirname + '/../content/akses-awal.enc', 'utf8');
    assert(seedTxt.startsWith('v1:') && !/secret|@|gmail/i.test(seedTxt), 'isi awal brankas terenkripsi');
    assert(!/password\s*:/i.test(fs.readFileSync(__dirname + '/../content/sop/operasional/00-akses-sistem.md', 'utf8')));
    r = await dir.get('/sop/operasional/akses-sistem');
    assert(r.text.includes('Email &amp; kata sandi') && r.text.includes('+ Tambah akun'));
    r = await dir.post('/sop/operasional/akses', { system: 'Shopee Seller Center', url: 'https://seller.shopee.co.id/', login: 'toko@contoh.id', secret: 'Rahasia#Tes1', note: 'Akun toko' }, '/sop/operasional/akses-sistem');
    r = await st.get('/sop/operasional/akses-sistem');
    assert(r.text.includes('Shopee Seller Center') && r.text.includes('Rahasia#Tes1') && r.text.includes('Lihat kata sandi'));
    assert(!r.text.includes('+ Tambah akun'), 'staff tidak bisa mengubah brankas');
    const rowDb = (await require('../src/db').query(`SELECT secret_enc FROM access_accounts WHERE system = 'Shopee Seller Center'`))[0];
    assert(rowDb.secret_enc.startsWith('v1:') && !rowDb.secret_enc.includes('Rahasia'), 'password disimpan terenkripsi');
    r = await st.post('/sop/operasional/akses', { system: 'Coba', secret: 'x' }, '/sop/operasional/akses-sistem');
    assert.strictEqual(r.status, 403);
    r = await sl.raw('/sop/operasional/akses-sistem');
    assert.strictEqual(r.status, 403, 'sales tidak bisa lihat password operasional');

    // SOP Finance & Accounting: khusus Finance & HR (dan direksi)
    const fz = client();
    await fz.login('staff.finance@zupazupazuu.net', pw('staff.finance@zupazupazuu.net'));
    r = await fz.get('/sop');
    assert(r.text.includes('Finance &amp; Accounting') && r.text.includes('Kas, bank &amp; Alipay') && !r.text.includes('Stock opname'));
    r = await fz.get('/sop/finance_ga/kas-bank-alipay');
    assert(r.text.includes('Top up KlikBCA Bisnis') && r.text.includes('/sop/finance_ga/img/'));
    r = await fz.raw('/sop/operasional/stock-opname');
    assert.strictEqual(r.status, 403);
    r = await st.raw('/sop/finance_ga/kas-bank-alipay');
    assert.strictEqual(r.status, 403, 'operasional tidak bisa buka SOP finance');
    r = await st.get('/sop?q=klikbca');
    assert(!r.text.includes('Kas, bank'), 'pencarian tidak menampilkan SOP departemen lain');
    r = await dir.get('/sop');
    assert(r.text.includes('Finance &amp; Accounting') && r.text.includes('Stock opname'));

    // SOP HRD: khusus HRD dan direksi; PIN fingerprint tidak ada di teks, hanya di brankas
    const fs2 = require('fs');
    for (const f of fs2.readdirSync(__dirname + '/../content/sop/hrd')) assert(!fs2.readFileSync(__dirname + '/../content/sop/hrd/' + f, 'utf8').includes('8181'), 'PIN tidak di teks SOP');
    r = await hr.get('/sop');
    assert(r.text.includes('SOP HRD') && r.text.includes('Absensi &amp; payroll') && !r.text.includes('Stock opname') && !r.text.includes('Kas, bank'));
    r = await hr.get('/sop/hrd/akses-sistem');
    assert(r.text.includes('Email &amp; kata sandi') && r.text.includes('Pusat dokumen'));
    r = await hr.get('/sop/hrd/absensi-payroll');
    assert(r.text.includes('Periode cutoff') && r.text.includes('Buka tautan'));
    r = await st.raw('/sop/hrd/absensi-payroll');
    assert.strictEqual(r.status, 403, 'operasional tidak bisa buka SOP HRD');
    r = await dir.get('/sop');
    assert(r.text.includes('SOP HRD'));

    // Ganti password
    r = await st.post('/akun/password', { current: pw('staff2.operasional@zupazupazuu.net'), next: 'passwordbaru1', confirm: 'passwordbaru1' }, '/akun/password');
    assert(r.text.includes('berhasil'));

    // Nonaktifkan akun → tidak bisa login
    r = await dir.get('/direksi/karyawan');
    const sid = (r.text.match(/action="\/direksi\/karyawan\/(\d+)\/ubah"[\s\S]*?value="Staf Sales 4"/) || [])[1];
    const id = (r.text.match(/Staf Sales 4[\s\S]*?\/direksi\/karyawan\/(\d+)\/reset/) || [])[1];
    assert(id, 'id Staf Sales 4 ditemukan');
    r = await dir.post(`/direksi/karyawan/${id}/status`, { active: '0' }, '/direksi/karyawan');
    const gone = client();
    r = await gone.login('staff4.sales@zupazupazuu.net', pw('staff4.sales@zupazupazuu.net'));
    assert.strictEqual(r.status, 401);

    console.log('SEMUA TES LULUS');
  } finally {
    server.close();
  }
})().catch((err) => {
  console.error('TES GAGAL:', err);
  process.exit(1);
});
