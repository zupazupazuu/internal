const TZ = 'Asia/Jakarta';

// Tanggal hari ini di Jakarta, format YYYY-MM-DD.
function today(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// Jam:menit di Jakarta.
function hhmm(value) {
  if (!value) return '--:--';
  return new Intl.DateTimeFormat('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })
    .format(new Date(value))
    .replace('.', ':');
}

// Tanggal panjang dalam bahasa Indonesia, misalnya "Minggu, 13 Desember 2026".
function longDate(d = new Date()) {
  return new Intl.DateTimeFormat('id-ID', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

// Apakah jam masuk melewati JAM_MASUK (default 09:10: jam 09:00 + toleransi 10 menit sesuai SOP HRD).
function isLate(clockIn) {
  if (!clockIn) return false;
  const limit = (process.env.JAM_MASUK || '09:10').trim();
  return hhmm(clockIn) > limit;
}

// Bulan ini, format YYYY-MM.
function thisMonth(d = new Date()) {
  return today(d).slice(0, 7);
}

// Nama bulan, misalnya "Desember 2026".
function monthLabel(period) {
  const [y, m] = period.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 15)));
}

module.exports = { today, hhmm, longDate, isLate, thisMonth, monthLabel };
