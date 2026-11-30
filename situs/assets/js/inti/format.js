const tembolok = new Map();
const pakai = (d) => {
  if (!tembolok.has(d)) tembolok.set(d, new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }));
  return tembolok.get(d);
};
const kosong = (n) => n === null || n === undefined || Number.isNaN(n);

export const angka = (n, d = 0) => (kosong(n) ? '–' : pakai(d).format(n));
export const persen = (n, d = 1) => (kosong(n) ? '–' : `${pakai(d).format(n)}%`);
export const rupiah = (n) => (kosong(n) ? '–' : `Rp${pakai(0).format(n)}`);
export const rupiahRingkas = (n) => {
  if (kosong(n)) return '–';
  const a = Math.abs(n);
  if (a >= 1e12) return `Rp${pakai(2).format(n / 1e12)} T`;
  if (a >= 1e9) return `Rp${pakai(1).format(n / 1e9)} M`;
  if (a >= 1e6) return `Rp${pakai(0).format(n / 1e6)} jt`;
  return rupiah(n);
};

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggal = (t) => {
  if (!t) return '–';
  const [y, m, d] = String(t).slice(0, 10).split('-').map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
};
export const waktu = (t) => {
  if (!t) return '–';
  const d = new Date(t);
  return `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};
export const tahunAjaran = (t) => `${t}/${Number(t) + 1}`;
export const nilaiIndikator = (n, satuan) => (satuan === '%' ? persen(n, 1) : angka(n, 1));

// Tanggal lokal kantor, bukan UTC, supaya tenggat tidak bergeser sehari.
export const hariIni = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const persenDari = (a, b) => (b > 0 ? (a / b) * 100 : null);
