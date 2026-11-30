import { hariIni } from '../inti/format.js';

const hari = (t) => Date.UTC(...String(t).slice(0, 10).split('-').map((v, i) => Number(v) - (i === 1 ? 1 : 0))) / 86400000;

// Membandingkan progres fisik dengan porsi waktu yang sudah berjalan.
export function statusProgram(p, kini = hariIni()) {
  const fisik = Number(p.fisik) || 0;
  const a = hari(p.mulai), z = hari(p.selesai), n = hari(kini);
  const harap = n <= a ? 0 : n >= z ? 100 : Math.round(((n - a) / Math.max(1, z - a)) * 100);
  let label;
  if (fisik >= 100) label = 'Selesai';
  else if (n < a) label = 'Belum mulai';
  else if (n > z) label = 'Lewat tenggat';
  else label = harap - fisik >= 15 ? 'Tertinggal' : 'Sesuai jadwal';
  return { label, harap };
}
