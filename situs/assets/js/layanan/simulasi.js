// Simulasi kebijakan. Semua fungsi murni agar hasilnya bisa diuji dan diaudit.

import { kebutuhanGuru } from './rekap.js';
import { urutPrioritas } from './prioritas.js';

export function jarakKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// --- 1. Rehabilitasi: anggaran terbatas, sekolah mana yang dikerjakan lebih dulu.
// `cara`: prioritas (indeks), rusak (jumlah ruang rusak berat), manfaat (murid terdampak per rupiah).
// Ruang rusak berat didahulukan; ruang rusak sedang dikerjakan bila dana tersisa.
export function simulasiRehab(rows, a, anggaran, cara = 'prioritas') {
  const peringkat = new Map(urutPrioritas(rows, a).map((x, i) => [x.r.id, { urut: i, indeks: x.indeks }]));
  const calon = rows
    .filter((r) => r.ruang && r.status === 'Negeri' && r.ruang.kelas.rusak_berat + r.ruang.kelas.rusak_sedang > 0)
    .map((r) => {
      const k = r.ruang.kelas;
      return {
        r, rb: k.rusak_berat, rs: k.rusak_sedang, indeks: peringkat.get(r.id)?.indeks ?? 0,
        muridPerRuang: r.murid && k.total ? r.murid.total / k.total : 0,
      };
    });
  const urut = {
    prioritas: (x, y) => y.indeks - x.indeks,
    rusak: (x, y) => y.rb - x.rb || y.rs - x.rs,
    manfaat: (x, y) => y.muridPerRuang - x.muridPerRuang,
  }[cara] ?? ((x, y) => y.indeks - x.indeks);
  calon.sort(urut);

  let sisa = anggaran;
  const hasil = new Map();
  const ambil = (jenis, biaya) => {
    for (const c of calon) {
      const n = Math.min(c[jenis], Math.floor(sisa / biaya));
      if (n <= 0) continue;
      sisa -= n * biaya;
      const h = hasil.get(c.r.id) ?? { sekolah: c.r, indeks: c.indeks, rb: 0, rs: 0, biaya: 0, murid: 0 };
      h[jenis] += n; h.biaya += n * biaya; h.murid += n * c.muridPerRuang;
      hasil.set(c.r.id, h);
    }
  };
  ambil('rb', a.biaya_rb);
  ambil('rs', a.biaya_rs);

  const daftar = [...hasil.values()].map((h) => ({ ...h, murid: Math.round(h.murid) }));
  const totalKelas = rows.reduce((t, r) => t + (r.ruang?.kelas.total ?? 0), 0);
  const layak = rows.reduce((t, r) => t + (r.ruang?.kelas.layak ?? 0), 0);
  const ruang = daftar.reduce((t, h) => t + h.rb + h.rs, 0);
  return {
    daftar, sisa, terpakai: anggaran - sisa, ruang,
    rb: daftar.reduce((t, h) => t + h.rb, 0), rs: daftar.reduce((t, h) => t + h.rs, 0),
    murid: daftar.reduce((t, h) => t + h.murid, 0),
    layakAwal: totalKelas ? (layak / totalKelas) * 100 : null,
    layakAkhir: totalKelas ? ((layak + ruang) / totalKelas) * 100 : null,
    kebutuhanTotal: calon.reduce((t, c) => t + c.rb * a.biaya_rb + c.rs * a.biaya_rs, 0),
    rbTotal: calon.reduce((t, c) => t + c.rb, 0), rsTotal: calon.reduce((t, c) => t + c.rs, 0),
  };
}

// --- 2. Pemerataan guru: memasangkan sekolah kelebihan dengan sekolah kekurangan.
// Dalam kecamatan lebih dulu, lalu antarkecamatan, dengan batas jarak.
export function simulasiGuru(rows, jenis, maksKm = 10) {
  const sumber = [], tujuan = [];
  for (const r of rows) {
    if (r.status !== 'Negeri' || !r.guru?.selisih) continue;
    const s = r.guru.selisih[jenis];
    if (s > 0) sumber.push({ r, n: s });
    if (s < 0) tujuan.push({ r, n: -s });
  }
  const awalLebih = sumber.reduce((t, x) => t + x.n, 0), awalKurang = tujuan.reduce((t, x) => t + x.n, 0);
  const pasangan = [];
  for (const s of sumber) {
    for (const t of tujuan) {
      const km = s.r.lat !== null && t.r.lat !== null ? jarakKm(s.r, t.r) : null;
      const sama = s.r.kecamatan_id === t.r.kecamatan_id;
      if (km === null ? !sama : km > maksKm) continue;
      pasangan.push({ s, t, km, sama });
    }
  }
  pasangan.sort((x, y) => Number(y.sama) - Number(x.sama) || (x.km ?? 99) - (y.km ?? 99));
  const pindah = [];
  for (const p of pasangan) {
    const n = Math.min(p.s.n, p.t.n);
    if (n <= 0) continue;
    p.s.n -= n; p.t.n -= n;
    pindah.push({ dari: p.s.r, ke: p.t.r, jumlah: n, km: p.km, sama: p.sama });
  }
  const terpenuhi = pindah.reduce((t, x) => t + x.jumlah, 0);
  return { pindah, awalLebih, awalKurang, terpenuhi, sisaKurang: awalKurang - terpenuhi, sisaLebih: awalLebih - terpenuhi };
}

// Proyeksi ketersediaan guru ASN lima tahun bila tidak ada pengangkatan baru.
export function proyeksiPensiun(ag, formasiPerTahun = 0) {
  let asn = ag.guru.asn;
  return ag.guru.pensiun.map((p, i) => {
    asn = asn - p + formasiPerTahun;
    return { ke: i + 1, pensiun: p, asn, butuh: ag.guru.butuh };
  });
}

// --- 3. Kajian penggabungan: sekolah negeri kecil dan sekolah penerima terdekat.
export function kajianPenggabungan(rows, a, { maksMurid = a.sekolah_kecil, maksKm = a.jarak_gabung } = {}) {
  const negeri = rows.filter((r) => r.status === 'Negeri' && r.murid && r.lat !== null && r.lng !== null);
  return negeri.filter((r) => r.murid.total < maksMurid).map((r) => {
    const calon = negeri
      .filter((x) => x.id !== r.id && x.ruang)
      .map((x) => ({
        sekolah: x, km: jarakKm(r, x),
        // Kursi tersisa dihitung per rombel yang punya ruang, pada batas normal.
        kursi: Math.max(0, Math.min(x.murid.rombel, x.ruang.kelas.total) * a.murid_per_rombel - x.murid.total),
      }))
      .filter((x) => x.km <= maksKm && x.kursi >= r.murid.total)
      .sort((x, y) => x.km - y.km);
    const hambatan = [];
    if (r.akses !== 'Biasa') hambatan.push('Akses sulit, perlu kajian keselamatan murid');
    if (!calon.length) hambatan.push('Tidak ada sekolah penerima dalam radius');
    return { sekolah: r, penerima: calon[0] ?? null, alternatif: calon.length, guru: r.guru?.total ?? 0, hambatan, layak: calon.length > 0 && r.akses === 'Biasa' };
  }).sort((x, y) => Number(y.layak) - Number(x.layak) || x.sekolah.murid.total - y.sekolah.murid.total);
}

// --- 4. Proyeksi murid dengan metode kohor bertahan.
// riwayat: [{ tahun, kelas: [n1..n6] }] terurut naik, minimal dua tahun.
// Murid kelas 1 mengikuti rata-rata rasio pertumbuhan tahunan yang diamati.
export function proyeksiMurid(riwayat, langkah = 3) {
  if (riwayat.length < 2) return null;
  const rataRata = (x) => x.reduce((t, v) => t + v, 0) / x.length;
  const bertahan = [0, 1, 2, 3, 4].map((i) => rataRata(
    riwayat.slice(1).map((r, j) => (riwayat[j].kelas[i] ? r.kelas[i + 1] / riwayat[j].kelas[i] : 1))));
  const tumbuh = rataRata(riwayat.slice(1).map((r, j) => (riwayat[j].kelas[0] ? r.kelas[0] / riwayat[j].kelas[0] : 1)));
  const hasil = [];
  let kini = riwayat.at(-1);
  for (let i = 0; i < langkah; i += 1) {
    const kelas = [kini.kelas[0] * tumbuh, ...bertahan.map((b, k) => kini.kelas[k] * b)].map(Math.round);
    kini = { tahun: kini.tahun + 1, kelas, total: kelas.reduce((t, v) => t + v, 0) };
    hasil.push(kini);
  }
  return { bertahan, tumbuh, hasil };
}

export const rombelMinimal = (murid, a) => Math.ceil(murid / a.murid_per_rombel);
export { kebutuhanGuru };
