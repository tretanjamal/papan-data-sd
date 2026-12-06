// Membuat data simulasi: situs/data/simulasi.json (lengkap, untuk dashboard) dan
// situs/data/publik-simulasi.json (hasil saringan publik, untuk portal dan TV),
// serta situs/data/kecamatan.geojson (batas rekaan).
//
// Nama kecamatan memakai nama kecamatan Kabupaten Sampang, tetapi nama sekolah, NPSN (diawali 99),
// angka, dan batas wilayahnya rekaan. Koordinat sengaja berada di laut supaya tidak tertukar dengan sekolah sungguhan.

import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKEMA, saringPublik } from '../situs/assets/js/inti/skema.js';
import { JENIS_RUANG, KOMPONEN_BOS, ACUAN, PROFIL_BAWAAN } from '../situs/assets/js/inti/acuan.js';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let benih = 20261130;
const acak = () => { benih |= 0; benih = (benih + 0x6d2b79f5) | 0; let t = Math.imul(benih ^ (benih >>> 15), 1 | benih); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const antara = (a, b) => a + acak() * (b - a);
const bulat = (a, b) => Math.floor(antara(a, b + 1));
const gauss = () => (acak() + acak() + acak() + acak() - 2) * 1.2;
const jepit = (n, a, b) => Math.max(a, Math.min(b, n));
const pilih = (o) => { let r = acak() * Object.values(o).reduce((t, v) => t + v, 0); for (const [k, v] of Object.entries(o)) { r -= v; if (r <= 0) return k; } return Object.keys(o)[0]; };

const TAHUN = [2022, 2023, 2024, 2025, 2026];
const KEC = [
  // Nama 14 kecamatan Kabupaten Sampang. Jumlah sekolah, angka, dan letak di peta tetap rekaan.
  ['Banyuates', 14, 0.38], ['Camplong', 15, 0.72], ['Jrengik', 11, 0.5], ['Karang Penang', 11, 0.22], ['Kedungdung', 15, 0.42], ['Ketapang', 15, 0.4], ['Omben', 14, 0.55],
  ['Pangarengan', 8, 0.45], ['Robatal', 11, 0.25], ['Sampang', 20, 0.9], ['Sokobanah', 11, 0.28], ['Sreseh', 12, 0.4], ['Tambelangan', 12, 0.3], ['Torjun', 11, 0.6],
];
const IBUKOTA = KEC.findIndex((k) => k[0] === 'Sampang');

// ---------------------------------------------------------------- batas wilayah
const PUSAT = { lat: -5.02, lng: 110.5 }, R = 0.2;
const garisLuar = [...Array(90)].map((_, i) => {
  const t = (i / 90) * Math.PI * 2;
  const r = R * (1 + 0.16 * Math.sin(2 * t + 0.7) + 0.1 * Math.sin(3 * t + 2.1) + 0.06 * Math.sin(5 * t + 0.4) + 0.025 * Math.sin(11 * t));
  return [PUSAT.lng + Math.cos(t) * r * 1.25, PUSAT.lat + Math.sin(t) * r];
});
const dalam = (p, poli) => {
  let hasil = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i, i += 1) {
    const [xi, yi] = poli[i], [xj, yj] = poli[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) hasil = !hasil;
  }
  return hasil;
};
const titikAcak = (poli) => {
  const xs = poli.map((p) => p[0]), ys = poli.map((p) => p[1]);
  for (;;) { const p = [antara(Math.min(...xs), Math.max(...xs)), antara(Math.min(...ys), Math.max(...ys))]; if (dalam(p, poli)) return p; }
};
let inti = KEC.map(() => titikAcak(garisLuar));
for (let k = 0; k < 14; k += 1) {
  const jml = inti.map(() => [0, 0, 0]);
  for (let i = 0; i < 2400; i += 1) {
    const p = titikAcak(garisLuar);
    let m = 0, d = Infinity;
    inti.forEach((s, j) => { const x = (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2; if (x < d) { d = x; m = j; } });
    jml[m][0] += p[0]; jml[m][1] += p[1]; jml[m][2] += 1;
  }
  inti = inti.map((s, i) => (jml[i][2] ? [jml[i][0] / jml[i][2], jml[i][1] / jml[i][2]] : s));
}
const potong = (poli, a, b) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1];
  const f = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
  const hasil = [];
  poli.forEach((p, i) => {
    const q = poli[(i + 1) % poli.length], fp = f(p), fq = f(q);
    if (fp <= 0) hasil.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); hasil.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  });
  return hasil;
};
// Tepi panjang dibuat berkelok. Simpangan dihitung dari koordinat tepi sehingga
// dua kecamatan yang berbatasan mendapat kelokan yang persis sama.
const kelok = (poli) => poli.flatMap((p, i) => {
  const q = poli[(i + 1) % poli.length];
  const pj = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (pj < 0.03) return [p];
  const balik = p[0] > q[0] || (p[0] === q[0] && p[1] > q[1]);
  const [u, v] = balik ? [q, p] : [p, q];
  const n = Math.max(4, Math.round(pj / 0.008));
  const h = Math.abs(Math.sin(Math.round((u[0] + v[0]) * 1e5) * 12.9898 + Math.round((u[1] + v[1]) * 1e5) * 78.233)) * 6;
  const tengah = [...Array(n - 1)].map((_, j) => {
    const t = (j + 1) / n, a = Math.sin(t * Math.PI) * 0.0055 * (Math.sin(t * 9 + h) + 0.6 * Math.sin(t * 21 + h * 2));
    return [u[0] + t * (v[0] - u[0]) - ((v[1] - u[1]) / pj) * a, u[1] + t * (v[1] - u[1]) + ((v[0] - u[0]) / pj) * a];
  });
  return [p, ...(balik ? tengah.reverse() : tengah)];
});
const poligon = inti.map((a, i) => kelok(inti.reduce((poli, b, j) => (i === j ? poli : potong(poli, a, b)), garisLuar)));

// ---------------------------------------------------------------- sekolah
const nilai = Object.fromEntries(Object.keys(SKEMA).map((k) => [k, []]));
const isi = (tabel, o) => nilai[tabel].push(SKEMA[tabel].kolom.map((k) => o[k.k] ?? (k.t === 'teks' || k.t === 'tanggal' ? '' : null)));
KEC.forEach(([nama], i) => isi('kecamatan', { kode: String(i + 1).padStart(2, '0'), nama }));

let urut = 0;
KEC.forEach(([kec, n, maju], iKec) => {
  const swasta = maju > 0.7 ? 4 : maju > 0.5 ? 2 : 1;
  let noNegeri = 0;
  for (let i = 0; i < n; i += 1) {
    urut += 1;
    const negeri = i < n - swasta;
    if (negeri) noNegeri += 1;
    const npsn = `99${String(urut * 37 + 100000).padStart(6, '0')}`;
    const p = titikAcak(poligon[iKec]);
    const jauh = Math.hypot((p[0] - inti[IBUKOTA][0]) / 1.25, p[1] - inti[IBUKOTA][1]) / R;
    const akses = !negeri ? 'Biasa' : jauh + gauss() * 0.15 > 1.5 ? 'Sangat sulit' : jauh + gauss() * 0.2 > 1.12 ? 'Sulit' : 'Biasa';
    const mutuDasar = jepit(maju + gauss() * 0.16 - (akses === 'Biasa' ? 0 : 0.12) + (negeri ? 0 : 0.08), 0.02, 1);
    const desa = `${kec} ${['Timur', 'Barat', 'Utara', 'Selatan', 'Tengah', 'Hulu', 'Hilir'][i % 7]}`;
    const nama = negeri ? `SD Negeri ${noNegeri} ${kec}` : `SD Swasta ${['Tunas Harapan', 'Cahaya Ilmu', 'Bina Insani', 'Mutiara'][(i - (n - swasta)) % 4]} ${kec}`;
    isi('sekolah', {
      npsn, nama, kecamatan: kec, desa, alamat: `Jalan Pendidikan No. ${bulat(1, 120)}, ${desa}`, status: negeri ? 'Negeri' : 'Swasta',
      akreditasi: mutuDasar > 0.7 ? pilih({ A: 78, B: 22 }) : mutuDasar > 0.42 ? pilih({ A: 18, B: 72, C: 10 }) : pilih({ B: 52, C: 34, TT: 14 }),
      kepsek: pilih({ Definitif: 82 + mutuDasar * 10, Plt: 10, Kosong: 5 - mutuDasar * 3 }), akses,
      lat: Number(p[1].toFixed(6)), lng: Number(p[0].toFixed(6)), tahun_berdiri: bulat(1955, 2008), aktif: 'Ya',
    });

    // Murid: ukuran awal per angkatan lalu menua dari tahun ke tahun.
    const dasar = akses === 'Sangat sulit' ? antara(5, 12) : akses === 'Sulit' ? antara(8, 20) : antara(14, 30) * (0.7 + maju * 0.9);
    let kelas = [...Array(6)].map(() => Math.max(2, Math.round(dasar * antara(0.88, 1.16))));
    const ruangAwal = Math.max(6, Math.ceil((dasar * 6) / 28) + bulat(-1, 1));
    const rusakAwal = jepit(0.52 - mutuDasar * 0.5 + gauss() * 0.1, 0.02, 0.7);
    const literasi0 = 38 + mutuDasar * 36 + gauss() * 5;
    const numerasi0 = literasi0 - antara(1, 9);

    TAHUN.forEach((tahun, iT) => {
      if (iT > 0) {
        kelas = kelas.map((v, k) => (k === 0 ? Math.max(2, Math.round(dasar * (1 - 0.032 * iT + (maju > 0.75 ? 0.035 * iT : 0)) * antara(0.9, 1.12))) : Math.max(1, Math.round(kelas[k - 1] * antara(0.97, 1.01)))));
      }
      const rombel = kelas.map((v) => Math.max(1, Math.ceil(v / (maju > 0.75 ? 33 : 29))));
      const jRombel = rombel.reduce((t, v) => t + v, 0), jMurid = kelas.reduce((t, v) => t + v, 0);
      const m = { npsn, tahun };
      kelas.forEach((v, k) => { const l = Math.round(v * antara(0.46, 0.56)); m[`k${k + 1}_l`] = l; m[`k${k + 1}_p`] = v - l; m[`k${k + 1}_rombel`] = rombel[k]; });
      isi('murid', m);

      const lulus = Math.round(kelas[5] * antara(0.98, 1));
      isi('khusus', { npsn, tahun, pip: Math.round(jMurid * jepit(0.42 - mutuDasar * 0.28 + gauss() * 0.05, 0.03, 0.6)), abk: acak() < 0.45 ? bulat(1, 4) : 0, mengulang: Math.round(jMurid * jepit(0.016 - mutuDasar * 0.012, 0, 0.03)), putus: acak() < 0.42 - mutuDasar * 0.4 ? bulat(1, 3) : 0, pindah_masuk: bulat(0, 4), pindah_keluar: bulat(0, 4), lulus, lanjut_smp: Math.round(lulus * jepit(0.93 + mutuDasar * 0.07 + gauss() * 0.015, 0.8, 1)) });

      // Guru: pola nyata yang umum adalah menumpuk di kota dan kurang di pinggiran.
      const gKelas = Math.max(2, jRombel + (akses === 'Sangat sulit' ? -bulat(1, 3) : akses === 'Sulit' ? -bulat(0, 2) : negeri && maju > 0.6 ? bulat(-1, 2) : bulat(-1, 1)));
      const gPai = Math.max(akses === 'Sangat sulit' ? bulat(0, 1) : 1, Math.ceil(jRombel / 6) + pilih({ '-1': 18, 0: 70, 1: 12 }) * 1);
      const gPjok = Math.max(0, Math.ceil(jRombel / 6) + pilih({ '-1': 34, 0: 58, 1: 8 }) * 1);
      const gLain = maju > 0.6 ? bulat(0, 2) : bulat(0, 1);
      const total = gKelas + gPai + gPjok + gLain;
      const porsiPns = negeri ? jepit(0.36 + mutuDasar * 0.22 - iT * 0.03 + gauss() * 0.06, 0.08, 0.8) : 0.05;
      const porsiPppk = negeri ? jepit(0.1 + iT * 0.085 + gauss() * 0.05, 0.02, 0.6) : 0.04;
      const porsiParuh = negeri && tahun >= 2025 ? jepit(0.06 * (tahun - 2024) + gauss() * 0.03, 0, 0.2) : 0;
      let pns = Math.round(total * porsiPns), pppk = Math.min(total - pns, Math.round(total * porsiPppk));
      const paruh = Math.min(total - pns - pppk, Math.round(total * porsiParuh));
      const asn = pns + pppk;
      const pens = [1, 2, 3, 4, 5].map(() => 0);
      for (let x = 0; x < pns; x += 1) if (acak() < 0.36) pens[bulat(0, 4)] += 1;
      let sisaAsn = asn;
      const pensiun = pens.map((v) => { const n2 = Math.min(v, sisaAsn); sisaAsn -= n2; return n2; });
      const s1 = Math.min(total, Math.round(total * jepit(0.88 + mutuDasar * 0.12 + gauss() * 0.03, 0.6, 1)));
      isi('guru', { npsn, tahun, pns, pppk, pppk_paruh: paruh, honorer: total - pns - pppk - paruh, guru_kelas: gKelas, guru_pai: gPai, guru_pjok: gPjok, guru_lain: gLain, sertifikat: Math.min(s1, Math.round(total * jepit(0.28 + mutuDasar * 0.3 + iT * 0.06 + gauss() * 0.08, 0.05, 0.98))), s1, tendik: bulat(1, 3), ...Object.fromEntries(pensiun.map((v, x) => [`pensiun_${x + 1}`, v])) });

      const r = { npsn, tahun };
      const susun = (jenis, jml, rusak) => {
        const c = { baik: 0, rusak_ringan: 0, rusak_sedang: 0, rusak_berat: 0 };
        for (let x = 0; x < jml; x += 1) { const z = ((x + 1) * 0.618034 + urut * 0.317) % 1; const g = rusak; c[z < g * 0.34 ? 'rusak_berat' : z < g * 0.7 ? 'rusak_sedang' : z < g * 1.35 ? 'rusak_ringan' : 'baik'] += 1; }
        for (const [k, v] of Object.entries(c)) r[`${jenis}__${k}`] = v;
      };
      const rusak = jepit(rusakAwal - iT * 0.025 + (acak() < 0.1 ? 0.06 : 0), 0.01, 0.75);
      susun('kelas', ruangAwal + (iT >= 3 && jRombel > ruangAwal && acak() < 0.4 ? 1 : 0), rusak);
      susun('perpustakaan', mutuDasar > 0.3 ? 1 : 0, rusak * 0.9); susun('guru', mutuDasar > 0.2 ? 1 : 0, rusak); susun('kepsek', mutuDasar > 0.25 ? 1 : 0, rusak); susun('uks', mutuDasar > 0.4 ? 1 : 0, rusak);
      susun('toilet_l', Math.max(1, Math.round((jMurid / 2 / 62) * (0.6 + mutuDasar * 0.75))), rusak * 0.9); susun('toilet_p', Math.max(1, Math.round((jMurid / 2 / 54) * (0.6 + mutuDasar * 0.75))), rusak * 0.9);
      susun('toilet_guru', 1, rusak); susun('ibadah', mutuDasar > 0.45 ? 1 : 0, rusak); susun('lab_komputer', mutuDasar > 0.68 ? 1 : 0, rusak * 0.6); susun('rumah_dinas', akses !== 'Biasa' ? 1 : 0, rusak * 1.2);
      isi('ruang', r);

      const net = mutuDasar + iT * 0.05;
      isi('fasilitas', { npsn, tahun, lahan: nilai.sekolah.length % 9 === 0 && mutuDasar < 0.6 ? 'Pinjam/sengketa' : mutuDasar + (urut % 5) * 0.07 > 0.56 ? 'Bersertifikat' : 'Belum bersertifikat', luas_lahan: 1200 + (urut * 137) % 3800, listrik: akses === 'Sangat sulit' && mutuDasar < 0.12 ? 'Tidak ada' : akses === 'Sangat sulit' && urut % 3 === 0 ? 'Non-PLN' : 'PLN', internet: net > 0.6 ? 'Baik' : net > 0.34 ? 'Lemah' : 'Tidak ada', air: mutuDasar > 0.32 ? 'Layak' : mutuDasar > 0.12 ? 'Tidak layak' : 'Tidak ada', meja_kursi: Math.round(jMurid * jepit(0.82 + mutuDasar * 0.32 + gauss() * 0.05, 0.5, 1.25)), laptop: mutuDasar > 0.5 ? bulat(8, 22) : bulat(0, 8), papan_digital: tahun >= 2025 ? (tahun === 2026 || mutuDasar > 0.6 ? 1 : 0) * (akses === 'Sangat sulit' ? 0 : 1) : 0, akses_difabel: mutuDasar > 0.66 ? 'Ya' : 'Tidak', cuci_tangan: mutuDasar > 0.15 ? 'Ya' : 'Tidak' });

      if (!(mutuDasar < 0.05 && tahun === 2026)) {
        const geser = [0, 2.4, 3.6, 5.4, 6.6][iT];
        const s = (v) => Number(jepit(v, 8, 98).toFixed(1));
        isi('mutu', { npsn, tahun, literasi: s(literasi0 + geser + gauss() * 2.6), numerasi: s(numerasi0 + geser * 0.8 + (tahun === 2026 ? -1.6 : 0) + gauss() * 2.6), karakter: s(50 + mutuDasar * 14 + gauss() * 3), iklim_aman: s(58 + mutuDasar * 18 + gauss() * 4), kebinekaan: s(60 + mutuDasar * 14 + gauss() * 4), kualitas_ajar: s(52 + mutuDasar * 16 + iT * 0.8 + gauss() * 3) });
      }

      // BOS: alokasi mengikuti jumlah murid. Sebagian sekolah sengaja dibuat tidak patuh.
      const satuan = 940000, alokasi = Math.max(60, jMurid) * satuan;
      const lalai = acak(), berjalan = tahun === 2026;
      const lapor = lalai < 0.025 ? '' : `${tahun}-${lalai < 0.06 ? `09-${String(bulat(2, 28)).padStart(2, '0')}` : lalai < 0.13 ? `08-${String(bulat(2, 29)).padStart(2, '0')}` : `07-${String(bulat(3, 30)).padStart(2, '0')}`}`;
      const t1 = Math.round(alokasi / 2), pot = !lapor ? 1 : lalai < 0.06 ? 0.03 : lalai < 0.13 ? 0.02 : 0;
      const t2 = Math.round((alokasi - t1) * (1 - pot));
      const r1 = Math.round(t1 * jepit(0.9 + mutuDasar * 0.08 + gauss() * 0.06, 0.38, 1));
      const r2 = Math.round(t2 * (berjalan ? jepit(0.46 + mutuDasar * 0.28 + gauss() * 0.14, 0.05, 1) : jepit(0.95 + gauss() * 0.04, 0.7, 1)));
      const bobot = { murid_baru: 1.5, perpustakaan: 18.5 + gauss() * 3, pembelajaran: 22, asesmen: 9, administrasi: 13, profesi: 5, daya_jasa: 8, sarpras: 29 + gauss() * 7, multimedia: 6, honor: negeri ? jepit(38 - mutuDasar * 18 + gauss() * 8, 0, 55) : 60 + gauss() * 14 };
      for (const k of Object.keys(bobot)) bobot[k] = Math.max(0.4, bobot[k]);
      const tb = Object.values(bobot).reduce((t, v) => t + v, 0), real = r1 + r2;
      const b = { npsn, tahun, alokasi, terima_t1: t1, terima_t2: t2, realisasi_t1: r1, realisasi_t2: r2, lapor_t1: lapor, lapor_akhir: berjalan ? '' : `${tahun + 1}-01-${String(bulat(5, 30)).padStart(2, '0')}` };
      let terpakai = 0;
      Object.keys(KOMPONEN_BOS).forEach((k, x, arr) => {
        const nk = x === arr.length - 1 ? real - terpakai : Math.round((real * bobot[k]) / tb);
        terpakai += nk;
        b[`${k}__realisasi`] = nk; b[`${k}__rencana`] = Math.round((alokasi * bobot[k]) / tb);
      });
      isi('bos', b);
    });

    // Paket fisik tahun berjalan dan tahun lalu.
    if (negeri && rusakAwal > 0.28 && acak() < 0.34) {
      const jenis = pilih({ 'Rehabilitasi ruang kelas': 52, 'Ruang kelas baru': 12, 'Toilet dan sanitasi': 22, Perpustakaan: 8, 'Peralatan TIK': 6 });
      const tahun = acak() < 0.7 ? 2026 : 2025, selesai = tahun === 2025 ? 100 : bulat(35, 100);
      isi('program', { npsn, tahun, nama: `${jenis} ${nama}`, jenis, sumber: pilih({ APBD: 45, 'DAK Fisik': 35, APBN: 14, 'CSR/Lainnya': 6 }), pagu: bulat(8, 62) * 10000000, fisik: selesai, keuangan: jepit(selesai - bulat(0, 25), 0, 100), mulai: `${tahun}-0${bulat(5, 8)}-10`, selesai: `${tahun}-${bulat(11, 12)}-20`, keterangan: '' });
    }
  }
});

// ---------------------------------------------------------------- penduduk, target, pengaturan
KEC.forEach(([kec, , maju]) => TAHUN.forEach((tahun, iT) => {
  const idx = (k) => SKEMA.murid.kolom.findIndex((x) => x.k === k);
  const npsnKec = new Set(nilai.sekolah.filter((s) => s[2] === kec).map((s) => s[0]));
  const baris = nilai.murid.filter((r) => npsnKec.has(r[0]) && r[1] === tahun);
  const murid = baris.reduce((t, r) => t + [1, 2, 3, 4, 5, 6].reduce((x, k) => x + r[idx(`k${k}_l`)] + r[idx(`k${k}_p`)], 0), 0);
  const pdd = Math.round(murid * (1.07 + (1 - maju) * 0.02));
  isi('penduduk', { kecamatan: kec, tahun, usia_5: Math.round((pdd / 6) * (0.97 - iT * 0.01)), usia_6: Math.round((pdd / 6) * 0.98), usia_7_12: pdd, ats_7_12: Math.round(pdd * jepit(0.021 - maju * 0.017 - iT * 0.0012, 0.001, 0.05)) });
}));
for (const [kode, awal, naik] of [['aps', 98.6, 0.25], ['kelas_layak', 76, 2], ['sertifikat', 52, 6], ['literasi', 58, 2.5], ['numerasi', 54, 2.5], ['serapan', 92, 1], ['patuh_bos', 70, 5], ['akreditasi', 78, 2.5]]) {
  TAHUN.forEach((tahun, i) => isi('target', { kode, tahun, nilai: Number(Math.min(100, awal + naik * i).toFixed(2)) }));
}
const profil = { ...PROFIL_BAWAAN, simulasi: 'Ya', alamat: 'Jalan Pendidikan No. 1, Kabupaten Contoh', kontak: 'Isi nomor telepon dan surel dinas' };
for (const [k, v] of Object.entries(profil)) isi('pengaturan', { kunci: `profil.${k}`, nilai: v, keterangan: '' });
for (const [k, v] of Object.entries(ACUAN)) isi('pengaturan', { kunci: `acuan.${k}`, nilai: String(v.nilai), keterangan: `${v.label} (${v.satuan}). ${v.sumber}` });
for (const p of [
  ['pemutakhiran-dapodik', '2026-11-18', 'Data', 'Pemutakhiran data sekolah semester ganjil', 'Operator sekolah diminta memeriksa kembali isian rombel dan ruang kelas.', 'Seluruh SD diminta memeriksa kembali isian jumlah murid per rombel, kondisi ruang kelas, dan status guru sebelum data dikunci.\n\nSekolah yang menemukan selisih dapat menghubungi Bidang Pembinaan SD pada jam kerja.'],
  ['laporan-bos-akhir', '2026-11-10', 'Edaran', 'Pelaporan akhir BOS Reguler 2026', 'Laporan realisasi satu tahun anggaran paling lambat 31 Januari 2027.', 'Sesuai Permendikdasmen Nomor 8 Tahun 2026 Pasal 56, laporan realisasi keseluruhan disampaikan paling lambat 31 Januari tahun anggaran berikutnya.\n\nSekolah diminta memastikan belanja buku telah mencapai paling sedikit 10% dari alokasi.'],
  ['jadwal-supervisi', '2026-10-28', 'Jadwal', 'Jadwal supervisi pembelajaran semester ganjil', 'Pengawas mendampingi sekolah prioritas literasi dan numerasi.', 'Supervisi difokuskan pada sekolah dengan capaian literasi atau numerasi kategori kurang.\n\nJadwal per kecamatan disampaikan melalui pengawas masing-masing.'],
]) isi('pengumuman', { kode: p[0], tanggal: p[1], kategori: p[2], judul: p[3], ringkasan: p[4], isi: p[5], tautan: '', terbit: 'Ya' });

const tabel = Object.fromEntries(Object.entries(nilai).filter(([k]) => SKEMA[k].jenis === 'data' || k === 'pengaturan').map(([k, baris]) => [k, { kolom: SKEMA[k].kolom.map((c) => c.k), baris }]));
const atur = Object.fromEntries(nilai.pengaturan.map((r) => [r[0], r[1]]));
const dibuat = '2026-11-30T08:00:00+07:00';

mkdirSync(resolve(AKAR, 'situs/data'), { recursive: true });
const tulis = (n, o) => { const s = JSON.stringify(o); writeFileSync(resolve(AKAR, 'situs/data', n), s); console.log(n, `${Math.round(s.length / 1024)} KB`); };
tulis('simulasi.json', { dibuat, sumber: 'simulasi', tabel });
tulis('publik-simulasi.json', { dibuat, sumber: 'simulasi', tabel: saringPublik(tabel, atur) });
tulis('kecamatan.geojson', { type: 'FeatureCollection', name: 'Batas kecamatan rekaan', features: KEC.map(([nama], i) => ({ type: 'Feature', properties: { nama }, geometry: { type: 'Polygon', coordinates: [[...poligon[i], poligon[i][0]].map(([x, y]) => [Number(x.toFixed(5)), Number(y.toFixed(5))])] } })) });
console.log(`${nilai.sekolah.length} sekolah, ${Object.keys(JENIS_RUANG).length} jenis ruang, ${TAHUN.length} tahun`);
