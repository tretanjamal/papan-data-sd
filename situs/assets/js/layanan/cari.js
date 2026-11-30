// Nama sekolah tidak unik (terutama swasta), jadi pilihan selalu membawa NPSN.
export const labelSekolah = (r) => `${r.nama} (${r.npsn})`;

// Menerima label, NPSN, atau nama. Nama yang dimiliki beberapa sekolah tidak ditebak.
export function cariSekolah(rows, teks) {
  const v = String(teks ?? '').trim();
  const npsn = v.match(/(?:^|\()(\d{8})\)?$/)?.[1];
  if (npsn) return rows.find((r) => r.npsn === npsn) ?? null;
  const cocok = rows.filter((r) => r.nama.toLowerCase() === v.toLowerCase());
  return cocok.length === 1 ? cocok[0] : null;
}
