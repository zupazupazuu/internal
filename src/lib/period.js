// Rentang waktu rekap: minggu (Senin–Minggu), bulan, kuartal. Semua tanggal format YYYY-MM-DD.
const { today } = require('./time');

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const parse = (s) => new Date(s + 'T00:00:00Z');
const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const short = (s) => { const d = parse(s); return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()].slice(0, 3)}`; };

function weekStart(s) {
  const d = parse(s);
  const dow = (d.getUTCDay() + 6) % 7; // Senin = 0
  return addDays(s, -dow);
}

// kind: minggu | bulan | kuartal; offset: 0 = sekarang, -1 = sebelumnya, dst.
function range(kind, offset = 0, ref = today()) {
  if (kind === 'minggu') {
    const from = addDays(weekStart(ref), 7 * offset);
    const to = addDays(from, 6);
    return { kind, offset, from, to, label: `Minggu ${short(from)} – ${short(to)} ${to.slice(0, 4)}` };
  }
  const d = parse(ref);
  if (kind === 'kuartal') {
    let q = Math.floor(d.getUTCMonth() / 3) + offset;
    let y = d.getUTCFullYear() + Math.floor(q / 4);
    q = ((q % 4) + 4) % 4;
    const from = `${y}-${pad(q * 3 + 1)}-01`;
    const to = ymd(new Date(Date.UTC(y, q * 3 + 3, 0)));
    return { kind, offset, from, to, label: `Kuartal ${q + 1} ${y} (${BULAN[q * 3].slice(0, 3)}–${BULAN[q * 3 + 2].slice(0, 3)})` };
  }
  let m = d.getUTCMonth() + offset;
  const y = d.getUTCFullYear() + Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  const from = `${y}-${pad(m + 1)}-01`;
  const to = ymd(new Date(Date.UTC(y, m + 1, 0)));
  return { kind: 'bulan', offset, from, to, label: `${BULAN[m]} ${y}` };
}

// Hari kerja (Senin–Sabtu) dalam rentang, dipotong sampai hari ini.
function workdays(from, to) {
  const end = to < today() ? to : today();
  let n = 0;
  for (let s = from; s <= end; s = addDays(s, 1)) if (parse(s).getUTCDay() !== 0) n += 1;
  return n;
}

module.exports = { range, weekStart, addDays, workdays };
