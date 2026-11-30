// Indeks prioritas intervensi 0–100 per sekolah. Semakin tinggi, semakin mendesak.
// Skor tiap dimensi bersifat absolut (terhadap standar), bukan peringkat relatif,
// sehingga perbaikan di satu sekolah tidak mengubah skor sekolah lain.

export const DIMENSI = {
  sarpras: { label: 'Sarana prasarana', bobot: 30, penjelasan: 'Porsi ruang kelas rusak, kekurangan ruang, toilet, air, dan listrik.' },
  guru:    { label: 'Guru', bobot: 25, penjelasan: 'Kekurangan guru terhadap kebutuhan dan porsi guru belum bersertifikat.' },
  mutu:    { label: 'Mutu hasil belajar', bobot: 25, penjelasan: 'Jarak skor literasi dan numerasi ke kategori baik.' },
  bos:     { label: 'Tata kelola BOS', bobot: 10, penjelasan: 'Kepatuhan komponen, ketepatan laporan, dan serapan.' },
  akses:   { label: 'Akses dan kelembagaan', bobot: 10, penjelasan: 'Keterjangkauan, akreditasi, dan kekosongan kepala sekolah.' },
};

const jepit = (n) => Math.max(0, Math.min(100, n));
const bagi = (x, y) => (y > 0 ? x / y : 0);

export function skorSekolah(r, a) {
  const s = {};
  if (r.ruang) {
    const k = r.ruang.kelas;
    const rusak = bagi(k.rusak_berat * 1 + k.rusak_sedang * 0.6 + k.rusak_ringan * 0.15, k.total);
    const kurang = r.murid ? bagi(r.ruang.kurang, r.murid.rombel) : 0;
    let x = rusak * 75 + kurang * 60;
    if (r.ruang.toilet.cukup === false) x += 12;
    if (r.fasilitas?.air && r.fasilitas.air !== 'Layak') x += 8;
    if (r.fasilitas?.listrik === 'Tidak ada') x += 10;
    s.sarpras = jepit(x);
  } else s.sarpras = null;

  s.guru = r.guru?.butuh
    ? jepit(bagi(r.guru.kurang, r.guru.butuh.total) * 170 + (1 - bagi(r.guru.sertifikat, r.guru.total)) * 30)
    : null;

  if (r.mutu && r.mutu.literasi !== null && r.mutu.numerasi !== null) {
    const jarak = (v) => Math.max(0, a.mutu_baik - v) / a.mutu_baik;
    s.mutu = jepit(((jarak(r.mutu.literasi) + jarak(r.mutu.numerasi)) / 2) * 190);
  } else s.mutu = null;

  if (r.bos) {
    let x = 0;
    if (r.bos.patuh) x += (r.bos.patuh.honor ? 0 : 25) + (r.bos.patuh.sarpras ? 0 : 15) + (r.bos.patuh.buku ? 0 : 15);
    if (r.bos.laporan.kode === 'terlambat') x += 25;
    if (r.bos.laporan.kode === 'gugur') x += 50;
    if (r.bos.serapan !== null && r.bos.serapan < 60) x += 20;
    s.bos = jepit(x);
  } else s.bos = null;

  let x = { Biasa: 0, Sulit: 40, 'Sangat sulit': 75 }[r.akses] ?? 0;
  x += { A: 0, B: 5, C: 25, TT: 35 }[r.akreditasi] ?? 0;
  x += { Definitif: 0, Plt: 8, Kosong: 20 }[r.kepsek] ?? 0;
  s.akses = jepit(x);
  return s;
}

export const bobotBawaan = () => Object.fromEntries(Object.entries(DIMENSI).map(([k, v]) => [k, v.bobot]));

// Dimensi tanpa data dikeluarkan dari penyebut, bukan dianggap nol.
export function indeks(skor, bobot) {
  let pembilang = 0, penyebut = 0;
  for (const [k, b] of Object.entries(bobot)) {
    if (skor[k] === null || skor[k] === undefined) continue;
    pembilang += skor[k] * b;
    penyebut += b;
  }
  return penyebut ? pembilang / penyebut : null;
}

export function bacaBobot(query) {
  const b = bobotBawaan();
  for (const k of Object.keys(b)) {
    const n = Number(query[`b_${k}`]);
    if (query[`b_${k}`] !== undefined && Number.isFinite(n)) b[k] = Math.max(0, Math.min(100, Math.round(n)));
  }
  if (Object.values(b).every((v) => v === 0)) return bobotBawaan();
  return b;
}

export function urutPrioritas(rows, a, bobot = bobotBawaan()) {
  return rows
    .map((r) => { const skor = skorSekolah(r, a); return { r, skor, indeks: indeks(skor, bobot) }; })
    .filter((x) => x.indeks !== null)
    .sort((x, y) => y.indeks - x.indeks);
}
