// Rekap: satu objek per sekolah per tahun yang menggabungkan semua tabel dan
// menghitung seluruh indikator turunan. Semua halaman membaca dari sini supaya
// angka yang sama tidak pernah dihitung dengan dua cara berbeda.
//
// Aturan data kosong: modul yang belum diisi bernilai null, bukan 0. Agregat
// melewati null sehingga sekolah yang belum melapor tidak menurunkan rata-rata.

import { hariIni, persenDari } from '../inti/format.js';
import { TENGGAT_BOS, KOMPONEN_BOS, JENIS_RUANG, ACUAN, PROFIL_BAWAAN } from '../inti/acuan.js';
import { keObjek } from '../inti/skema.js';

const KONDISI = ['baik', 'rusak_ringan', 'rusak_sedang', 'rusak_berat'];
const MUTU = ['literasi', 'numerasi', 'karakter', 'iklim_aman', 'kebinekaan', 'kualitas_ajar'];
const KHUSUS = ['pip', 'abk', 'mengulang', 'putus', 'pindah_masuk', 'pindah_keluar', 'lulus', 'lanjut_smp'];
const jumlahkan = (arr, fn) => arr.reduce((t, x) => t + (fn(x) || 0), 0);
const rata = (arr) => (arr.length ? arr.reduce((t, x) => t + x, 0) / arr.length : null);
const skor = (n) => (n === null || n === '' || n === undefined || !Number.isFinite(Number(n)) ? null : Number(n));
const bulat = (n) => skor(n) ?? 0;

// Basis: kumpulan tabel dari spreadsheet (atau cuplikan publik) yang siap dihitung.
export function buatBasis(tabel) {
  const T = Object.fromEntries(Object.entries(tabel).map(([k, v]) => [k, keObjek(v)]));
  const atur = Object.fromEntries((T.pengaturan ?? []).map((r) => [r.kunci, r.nilai]));
  const profil = Object.fromEntries(Object.entries(PROFIL_BAWAAN).map(([k, v]) => [k, atur[`profil.${k}`] || v]));
  const acuan = Object.fromEntries(Object.entries(ACUAN).map(([k, v]) => [k, skor(atur[`acuan.${k}`]) ?? v.nilai]));
  const kecamatan = [...(T.kecamatan ?? [])].sort((x, y) => String(x.nama).localeCompare(String(y.nama), 'id'));
  const idKec = new Map(kecamatan.map((k) => [k.nama, String(k.kode)]));
  const tahun = [...new Set((T.murid ?? []).map((r) => Number(r.tahun)))].filter(Boolean).sort((x, y) => y - x);
  const simpan = new Map();
  return {
    T, profil, acuan, kecamatan, tahun,
    rekap(th) {
      if (!simpan.has(th)) simpan.set(th, susun(T, th, acuan, idKec));
      return simpan.get(th);
    },
    penduduk: (th, namaKec = null) => hitungPenduduk((T.penduduk ?? []).filter((r) => Number(r.tahun) === th && (!namaKec || r.kecamatan === namaKec))),
    mutuKecamatan: (th) => (T.mutu_kecamatan ?? []).filter((r) => Number(r.tahun) === th),
    target: (th) => Object.fromEntries((T.target ?? []).filter((r) => Number(r.tahun) === th).map((r) => [r.kode, Number(r.nilai)])),
    agregat: (rows) => agregat(rows, acuan),
    perKecamatan: (rows) => perKecamatan(rows, acuan),
  };
}

const perSekolah = (baris, tahun) =>
  new Map((baris ?? []).filter((r) => Number(r.tahun) === tahun).map((r) => [String(r.npsn), r]));
const angkakan = (o, kunci) => Object.fromEntries(kunci.map((k) => [k, bulat(o[k])]));

function susun(T, tahun, a, idKec) {
  const murid = perSekolah(T.murid, tahun), khusus = perSekolah(T.khusus, tahun), guru = perSekolah(T.guru, tahun);
  const ruang = perSekolah(T.ruang, tahun), fasilitas = perSekolah(T.fasilitas, tahun), mutu = perSekolah(T.mutu, tahun), bos = perSekolah(T.bos, tahun);
  return (T.sekolah ?? []).filter((s) => s.aktif !== 'Tidak').map((s) => {
    const npsn = String(s.npsn);
    const m = hitungMurid(murid.get(npsn));
    const h = khusus.get(npsn), f = fasilitas.get(npsn), q = mutu.get(npsn);
    return {
      id: npsn, npsn, nama: s.nama, kecamatan_id: idKec.get(s.kecamatan) ?? s.kecamatan, kecamatan: s.kecamatan,
      desa: s.desa ?? '', alamat: s.alamat ?? '', status: s.status, akreditasi: s.akreditasi || 'TT', kepsek: s.kepsek || 'Definitif',
      akses: s.akses || 'Biasa', lat: skor(s.lat), lng: skor(s.lng), tahun_berdiri: skor(s.tahun_berdiri),
      murid: m,
      khusus: h ? angkakan(h, KHUSUS) : null,
      guru: hitungGuru(guru.get(npsn), m, a),
      ruang: hitungRuang(ruang.get(npsn), m, a),
      fasilitas: f ? { ...f, ...angkakan(f, ['luas_lahan', 'meja_kursi', 'laptop', 'papan_digital']) } : null,
      mutu: q ? Object.fromEntries(MUTU.map((k) => [k, skor(q[k])])) : null,
      bos: hitungBos(bos.get(npsn), s.status, tahun, a),
    };
  }).sort((x, y) => x.kecamatan.localeCompare(y.kecamatan, 'id') || x.nama.localeCompare(y.nama, 'id', { numeric: true }));
}

export function hitungMurid(b) {
  if (!b) return null;
  const kelas = [1, 2, 3, 4, 5, 6].map((k) => {
    const l = bulat(b[`k${k}_l`]), p = bulat(b[`k${k}_p`]);
    return { kelas: k, l, p, rombel: bulat(b[`k${k}_rombel`]), total: l + p };
  });
  const l = jumlahkan(kelas, (k) => k.l), p = jumlahkan(kelas, (k) => k.p), rombel = jumlahkan(kelas, (k) => k.rombel);
  const rasioKelas = kelas.filter((k) => k.rombel > 0).map((k) => k.total / k.rombel);
  return { kelas, l, p, total: l + p, rombel, rasio: rombel ? (l + p) / rombel : null, rasioMaks: rasioKelas.length ? Math.max(...rasioKelas) : null };
}

// Kebutuhan guru: satu guru kelas per rombel, guru mapel menurut beban jam.
export function kebutuhanGuru(rombel, a) {
  const pai = Math.ceil((rombel * a.jp_pai) / a.jp_wajib);
  const pjok = Math.ceil((rombel * a.jp_pjok) / a.jp_wajib);
  return { kelas: rombel, pai, pjok, total: rombel + pai + pjok };
}

export function hitungGuru(mentah, m, a) {
  if (!mentah) return null;
  const g = angkakan(mentah, ['pns', 'pppk', 'pppk_paruh', 'honorer', 'guru_kelas', 'guru_pai', 'guru_pjok', 'guru_lain', 'sertifikat', 's1', 'tendik']);
  const total = g.pns + g.pppk + g.pppk_paruh + g.honorer;
  const butuh = m ? kebutuhanGuru(m.rombel, a) : null;
  const selisih = butuh && { kelas: g.guru_kelas - butuh.kelas, pai: g.guru_pai - butuh.pai, pjok: g.guru_pjok - butuh.pjok };
  return {
    ...g, total, asn: g.pns + g.pppk + g.pppk_paruh,
    pensiun: [1, 2, 3, 4, 5].map((n) => bulat(mentah[`pensiun_${n}`])),
    butuh, selisih,
    kurang: selisih ? Math.max(0, -selisih.kelas) + Math.max(0, -selisih.pai) + Math.max(0, -selisih.pjok) : null,
    rasioMurid: m && total ? m.total / total : null,
  };
}

export function hitungRuang(r, m, a) {
  if (!r) return null;
  const jenis = {};
  for (const j of Object.keys(JENIS_RUANG)) {
    const v = Object.fromEntries(KONDISI.map((c) => [c, bulat(r[`${j}__${c}`])]));
    jenis[j] = { ...v, total: KONDISI.reduce((t, c) => t + v[c], 0), layak: v.baik + v.rusak_ringan };
  }
  const kelas = jenis.kelas;
  const tl = jenis.toilet_l.layak, tp = jenis.toilet_p.layak;
  return {
    jenis, kelas,
    kurang: m ? Math.max(0, m.rombel - kelas.total) : null,
    toilet: {
      l: tl, p: tp,
      rasioL: m && tl ? m.l / tl : null, rasioP: m && tp ? m.p / tp : null,
      cukup: m ? (m.l === 0 || (tl > 0 && m.l / tl <= a.toilet_l)) && (m.p === 0 || (tp > 0 && m.p / tp <= a.toilet_p)) : null,
    },
    perpus: jenis.perpustakaan.layak > 0,
    biayaRehab: kelas.rusak_berat * a.biaya_rb + kelas.rusak_sedang * a.biaya_rs,
  };
}

export function statusLaporan(lapor, tahun, sekarang = hariIni()) {
  const tgl = (bd) => `${tahun}-${bd}`;
  if (!lapor) {
    if (sekarang <= tgl(TENGGAT_BOS.batas)) return { kode: 'menunggu', label: 'Belum jatuh tempo', potongan: 0 };
    if (sekarang > tgl(TENGGAT_BOS.gugur)) return { kode: 'gugur', label: 'Tidak lapor, tahap II gugur', potongan: 100 };
    const p = TENGGAT_BOS.potongan.find(([bd]) => sekarang <= tgl(bd));
    return { kode: 'terlambat', label: 'Belum lapor, lewat tenggat', potongan: p[1] };
  }
  if (lapor <= tgl(TENGGAT_BOS.batas)) return { kode: 'tepat', label: 'Tepat waktu', potongan: 0 };
  const p = TENGGAT_BOS.potongan.find(([bd]) => lapor <= tgl(bd));
  return p
    ? { kode: 'terlambat', label: `Terlambat, potongan ${p[1]}%`, potongan: p[1] }
    : { kode: 'gugur', label: 'Lewat 25 Oktober, tahap II gugur', potongan: 100 };
}

export function hitungBos(mentah, status, tahun, a) {
  if (!mentah) return null;
  const b = angkakan(mentah, ['alokasi', 'terima_t1', 'terima_t2', 'realisasi_t1', 'realisasi_t2']);
  // Cuplikan publik tidak memuat rincian komponen dan tanggal lapor, jadi kepatuhan tidak dinilai di sana.
  const adaRincian = 'honor__realisasi' in mentah;
  const terima = b.terima_t1 + b.terima_t2, realisasi = b.realisasi_t1 + b.realisasi_t2;
  const komponen = Object.fromEntries(Object.keys(KOMPONEN_BOS).map((x) => [x, { rencana: bulat(mentah[`${x}__rencana`]), realisasi: bulat(mentah[`${x}__realisasi`]) }]));
  // Penyebut mengikuti Pasal 42: "keseluruhan jumlah alokasi yang diterima".
  const porsi = adaRincian && b.alokasi > 0 ? {
    buku: persenDari(komponen.perpustakaan.realisasi, b.alokasi),
    sarpras: persenDari(komponen.sarpras.realisasi, b.alokasi),
    honor: persenDari(komponen.honor.realisasi, b.alokasi),
  } : null;
  const batasHonor = status === 'Negeri' ? a.bos_honor_negeri : a.bos_honor_swasta;
  const patuh = porsi ? {
    buku: porsi.buku >= a.bos_buku_min,
    sarpras: porsi.sarpras <= a.bos_sarpras_maks,
    honor: porsi.honor <= batasHonor,
  } : null;
  return {
    ...b, terima, realisasi, sisa: terima - realisasi,
    lapor_t1: mentah.lapor_t1 || null, lapor_akhir: mentah.lapor_akhir || null,
    serapan: persenDari(realisasi, terima), serapanT1: persenDari(b.realisasi_t1, b.terima_t1),
    komponen, totalKomponen: jumlahkan(Object.values(komponen), (x) => x.realisasi), porsi, batasHonor, patuh,
    patuhSemua: patuh ? patuh.buku && patuh.sarpras && patuh.honor : null,
    laporan: 'lapor_t1' in mentah ? statusLaporan(mentah.lapor_t1 || null, tahun) : { kode: 'menunggu', label: '–', potongan: 0 },
  };
}

function hitungPenduduk(r) {
  if (!r.length) return null;
  const t = Object.fromEntries([['usia_5', 'usia_5'], ['usia_6', 'usia_6'], ['usia_7_12', 'usia_7_12'], ['ats', 'ats_7_12']].map(([k, s]) => [k, jumlahkan(r, (x) => bulat(x[s]))]));
  t.aps = persenDari(t.usia_7_12 - t.ats, t.usia_7_12);
  return t;
}

// ---------------------------------------------------------------- agregat

export function agregat(rows, a) {
  const ada = (k) => rows.filter((r) => r[k]);
  const M = ada('murid'), K = ada('khusus'), G = ada('guru'), R = ada('ruang'), F = ada('fasilitas'), Q = ada('mutu'), B = ada('bos');
  const cacah = (arr, fn) => arr.reduce((o, x) => { const k = fn(x); o[k] = (o[k] || 0) + 1; return o; }, {});

  const murid = {
    sekolah: M.length, total: jumlahkan(M, (r) => r.murid.total), l: jumlahkan(M, (r) => r.murid.l), p: jumlahkan(M, (r) => r.murid.p),
    rombel: jumlahkan(M, (r) => r.murid.rombel),
    kelas: [0, 1, 2, 3, 4, 5].map((i) => ({ kelas: i + 1, ...Object.fromEntries(['l', 'p', 'total', 'rombel'].map((k) => [k, jumlahkan(M, (r) => r.murid.kelas[i][k])])) })),
    padat: M.filter((r) => r.murid.rasioMaks > a.murid_per_rombel).length,
    kecil: M.filter((r) => r.murid.total < a.sekolah_kecil).length,
    rombelLebih: M.filter((r) => r.murid.rombel > a.rombel_maks).length,
  };
  murid.rasio = murid.rombel ? murid.total / murid.rombel : null;

  const khusus = Object.fromEntries(KHUSUS.map((k) => [k, jumlahkan(K, (r) => r.khusus[k])]));
  khusus.sekolah = K.length;
  khusus.lanjutPersen = persenDari(khusus.lanjut_smp, khusus.lulus);
  khusus.pipPersen = K.length ? persenDari(khusus.pip, murid.total) : null;
  khusus.putusPerSeribu = K.length && murid.total ? (khusus.putus / murid.total) * 1000 : null;

  const g = (k) => jumlahkan(G, (r) => r.guru[k]);
  const guru = {
    sekolah: G.length, total: g('total'), pns: g('pns'), pppk: g('pppk'), pppk_paruh: g('pppk_paruh'), honorer: g('honorer'), asn: g('asn'),
    sertifikat: g('sertifikat'), s1: g('s1'), tendik: g('tendik'), kurang: g('kurang'), lain: g('guru_lain'),
    pensiun: [0, 1, 2, 3, 4].map((i) => jumlahkan(G, (r) => r.guru.pensiun[i])),
    sekolahKurang: G.filter((r) => r.guru.kurang > 0).length,
  };
  for (const t of ['kelas', 'pai', 'pjok']) {
    guru[t] = {
      ada: g(`guru_${t}`), butuh: jumlahkan(G, (r) => r.guru.butuh?.[t]),
      kurang: jumlahkan(G, (r) => Math.max(0, -(r.guru.selisih?.[t] ?? 0))),
      lebih: jumlahkan(G, (r) => Math.max(0, r.guru.selisih?.[t] ?? 0)),
    };
  }
  guru.butuh = guru.kelas.butuh + guru.pai.butuh + guru.pjok.butuh;
  guru.sertifikatPersen = persenDari(guru.sertifikat, guru.total);
  guru.s1Persen = persenDari(guru.s1, guru.total);
  guru.honorerPersen = persenDari(guru.honorer, guru.total);
  guru.rasioMurid = guru.total ? jumlahkan(G, (r) => r.murid?.total) / guru.total : null;

  const ruang = { sekolah: R.length, jenis: {}, kurang: jumlahkan(R, (r) => r.ruang.kurang), biayaRehab: jumlahkan(R, (r) => r.ruang.biayaRehab) };
  for (const j of Object.keys(JENIS_RUANG)) {
    ruang.jenis[j] = Object.fromEntries([...KONDISI, 'total', 'layak'].map((k) => [k, jumlahkan(R, (r) => r.ruang.jenis[j][k])]));
  }
  ruang.kelas = ruang.jenis.kelas;
  ruang.layakPersen = persenDari(ruang.kelas.layak, ruang.kelas.total);
  ruang.sekolahKurang = R.filter((r) => r.ruang.kurang > 0).length;
  ruang.sekolahRB = R.filter((r) => r.ruang.kelas.rusak_berat > 0).length;
  ruang.tanpaPerpus = R.filter((r) => !r.ruang.perpus).length;
  ruang.toiletKurang = R.filter((r) => r.ruang.toilet.cukup === false).length;

  const fasilitas = {
    sekolah: F.length,
    listrik: cacah(F, (r) => r.fasilitas.listrik), internet: cacah(F, (r) => r.fasilitas.internet),
    air: cacah(F, (r) => r.fasilitas.air), lahan: cacah(F, (r) => r.fasilitas.lahan),
    difabel: F.filter((r) => r.fasilitas.akses_difabel === 'Ya').length, cuciTangan: F.filter((r) => r.fasilitas.cuci_tangan === 'Ya').length,
    laptop: jumlahkan(F, (r) => r.fasilitas.laptop), papanDigital: jumlahkan(F, (r) => r.fasilitas.papan_digital),
    denganPapan: F.filter((r) => r.fasilitas.papan_digital > 0).length,
    mejaKursi: jumlahkan(F, (r) => r.fasilitas.meja_kursi),
    kurangMeja: F.filter((r) => r.murid && r.fasilitas.meja_kursi < r.murid.total).length,
  };

  const mutu = { sekolah: Q.length };
  for (const k of MUTU) mutu[k] = rata(Q.map((r) => r.mutu[k]).filter((v) => v !== null));
  const kategori = (k) => {
    const v = Q.map((r) => r.mutu[k]).filter((x) => x !== null);
    return { baik: v.filter((x) => x >= a.mutu_baik).length, sedang: v.filter((x) => x >= a.mutu_kurang && x < a.mutu_baik).length, kurang: v.filter((x) => x < a.mutu_kurang).length, total: v.length };
  };
  mutu.kategori = { literasi: kategori('literasi'), numerasi: kategori('numerasi') };

  const b = (k) => jumlahkan(B, (r) => r.bos[k]);
  const bos = { sekolah: B.length, ...Object.fromEntries(['alokasi', 'terima', 'realisasi', 'sisa', 'terima_t1', 'terima_t2', 'realisasi_t1', 'realisasi_t2'].map((k) => [k, b(k)])) };
  bos.serapan = persenDari(bos.realisasi, bos.terima);
  bos.komponen = Object.fromEntries(Object.keys(KOMPONEN_BOS).map((k) => [k, { rencana: jumlahkan(B, (r) => r.bos.komponen[k].rencana), realisasi: jumlahkan(B, (r) => r.bos.komponen[k].realisasi) }]));
  const P = B.filter((r) => r.bos.patuh);
  bos.dinilai = P.length;
  bos.patuhSemua = P.filter((r) => r.bos.patuhSemua).length;
  bos.patuhPersen = persenDari(bos.patuhSemua, P.length);
  bos.langgar = Object.fromEntries(['buku', 'sarpras', 'honor'].map((k) => [k, P.filter((r) => !r.bos.patuh[k]).length]));
  bos.laporan = { tepat: 0, terlambat: 0, gugur: 0, menunggu: 0, ...cacah(B, (r) => r.bos.laporan.kode) };
  bos.serapRendah = B.filter((r) => r.bos.serapanT1 !== null && r.bos.serapanT1 < a.bos_serap_t1).length;

  const akreditasi = { A: 0, B: 0, C: 0, TT: 0, ...cacah(rows, (r) => r.akreditasi) };
  return {
    sekolah: {
      total: rows.length, negeri: rows.filter((r) => r.status === 'Negeri').length, swasta: rows.filter((r) => r.status === 'Swasta').length,
      akreditasi, akreditasiAB: persenDari(akreditasi.A + akreditasi.B, rows.length),
      kepsek: { Definitif: 0, Plt: 0, Kosong: 0, ...cacah(rows, (r) => r.kepsek) },
      akses: { Biasa: 0, Sulit: 0, 'Sangat sulit': 0, ...cacah(rows, (r) => r.akses) },
    },
    murid, khusus, guru, ruang, fasilitas, mutu, bos,
  };
}

export function perKecamatan(rows, a) {
  const peta = new Map();
  for (const r of rows) {
    if (!peta.has(r.kecamatan)) peta.set(r.kecamatan, { id: r.kecamatan_id, nama: r.kecamatan, rows: [] });
    peta.get(r.kecamatan).rows.push(r);
  }
  return [...peta.values()].map((k) => ({ ...k, ag: agregat(k.rows, a) })).sort((x, y) => x.nama.localeCompare(y.nama, 'id'));
}

// Nilai indikator bertarget untuk satu irisan data.
export function nilaiIndikatorSemua(ag, pdd) {
  return {
    aps: pdd?.aps ?? null, kelas_layak: ag.ruang.layakPersen, sertifikat: ag.guru.sertifikatPersen,
    literasi: ag.mutu.literasi, numerasi: ag.mutu.numerasi, serapan: ag.bos.serapan,
    patuh_bos: ag.bos.patuhPersen, akreditasi: ag.sekolah.akreditasiAB,
  };
}
