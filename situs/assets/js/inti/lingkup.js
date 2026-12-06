// Lingkup tugas akun penanggung jawab (PJ): data apa yang boleh dilihat dan diisi.
// Satu sumber untuk situs dan Apps Script: `npm run skema-gs` menyalin berkas ini apa adanya
// (tanpa kata export) ke Skema.gs. Karena itu ditulis tanpa import, seperti validasi.js.
//
// Server menyaring data sebelum dikirim, jadi pembatasan ini tidak bergantung pada situs.
// Situs memakai aturan yang sama untuk menyusun menu dan halaman.

// tabel    tab data yang terlihat selain TABEL_DASAR ('*' = semua tab)
// tulis    tab yang boleh diisi lewat Input data
// bidang   bidang tindak lanjut yang terlihat (selain yang penanggung jawabnya lingkup ini)
// halaman  kunci menu dashboard yang terbuka; simulasi dan laporan: subhalaman yang terbuka
// awal     halaman pertama setelah masuk
export var LINGKUP = {
  'Seksi GTK': {
    tabel: ['guru'], tulis: ['guru'], bidang: ['Guru'],
    halaman: ['guru', 'sekolah', 'simulasi', 'tindak', 'laporan', 'input', 'kualitas'], simulasi: ['guru'], laporan: ['guru'], awal: 'dasbor/guru/',
  },
  'Seksi Sarpras SD': {
    tabel: ['ruang', 'fasilitas', 'program'], tulis: ['ruang', 'fasilitas', 'program'], bidang: ['Sarpras'],
    halaman: ['sarpras', 'program', 'sekolah', 'simulasi', 'tindak', 'laporan', 'input', 'kualitas'], simulasi: ['rehabilitasi'], laporan: ['sarpras'], awal: 'dasbor/sarpras/',
  },
  'Tim Manajemen BOSP': {
    tabel: ['bos'], tulis: ['bos'], bidang: ['BOS'],
    halaman: ['bos', 'sekolah', 'tindak', 'laporan', 'input', 'kualitas'], simulasi: [], laporan: ['bos'], awal: 'dasbor/bos/',
  },
  // Pengawas melihat semua bidang, tetapi hanya sekolah di wilayah binaannya (kolom Wilayah Binaan).
  'Pengawas SD': {
    tabel: '*', tulis: ['mutu'], bidang: '*',
    halaman: '*', simulasi: '*', laporan: '*', awal: 'dasbor/',
  },
};

// Selalu terkirim kepada akun berlingkup: identitas sekolah dan dasar perhitungan rasio.
export var TABEL_DASAR = ['kecamatan', 'sekolah', 'murid', 'pengaturan', 'tindak_lanjut'];

function rapiLingkup(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }
function adaDi(daftar, x) { return daftar === '*' || daftar.indexOf(x) >= 0; }

// "Robatal, Omben" menjadi ['Robatal', 'Omben'].
export function daftarWilayah(teks) {
  var w = Array.isArray(teks) ? teks : String(teks === null || teks === undefined ? '' : teks).split(/[,;\n]/);
  return w.map(function (x) { return String(x).trim(); }).filter(Boolean);
}

// Aturan yang berlaku untuk satu akun { peran, lingkup, wilayah }.
// null berarti tanpa batas: admin, atau akun tanpa lingkup dan tanpa wilayah.
export function aturanLingkup(p) {
  if (!p || p.peran === 'admin') return null;
  var nama = String(p.lingkup || '').trim(), w = daftarWilayah(p.wilayah);
  if (!nama && !w.length) return null;
  var l = nama ? LINGKUP[nama] : null;
  // Lingkup yang tidak dikenal menutup semua tab data, bukan membukanya.
  if (nama && !l) l = { tabel: [], tulis: [], bidang: [], halaman: [], simulasi: [], laporan: [], awal: null };
  if (!l) l = { tabel: '*', tulis: '*', bidang: '*', halaman: '*', simulasi: '*', laporan: '*', awal: 'dasbor/' };
  return {
    nama: nama, dikenal: !nama || Boolean(LINGKUP[nama]),
    tabel: l.tabel, tulis: l.tulis, bidang: l.bidang, halaman: l.halaman, simulasi: l.simulasi, laporan: l.laporan, awal: l.awal,
    wilayah: w.map(rapiLingkup), wilayahTampil: w,
  };
}

export function bolehTabel(a, nama) { return !a || TABEL_DASAR.indexOf(nama) >= 0 || adaDi(a.tabel, nama); }
export function bolehTulis(a, nama) { return !a || adaDi(a.tulis, nama); }
// sub: nama subhalaman simulasi atau jenis laporan, bila ada.
export function bolehHalaman(a, kunci, sub) {
  if (!a) return true;
  if (!adaDi(a.halaman, kunci)) return false;
  if (sub && kunci === 'simulasi') return adaDi(a.simulasi, sub);
  if (sub && kunci === 'laporan') return adaDi(a.laporan, sub);
  return true;
}

// NPSN sekolah di wilayah binaan, dari daftar objek sekolah. null bila tanpa batas wilayah.
export function npsnWilayah(a, sekolah) {
  if (!a || !a.wilayah.length) return null;
  var hasil = {};
  sekolah.forEach(function (s) { if (a.wilayah.indexOf(rapiLingkup(s.kecamatan)) >= 0) hasil[String(s.npsn)] = true; });
  return hasil;
}

// Tindak lanjut terlihat bila bidangnya termasuk lingkup (atau ditugaskan ke lingkup ini)
// dan, untuk akun berwilayah, sekolah atau kecamatannya ada di wilayah binaan.
// Tindak lanjut tingkat kabupaten (tanpa sekolah dan kecamatan) terlihat oleh semua yang sebidang.
export function bolehTl(a, t, npsnBoleh) {
  if (!a) return true;
  var sebidang = adaDi(a.bidang, t.bidang) || (a.nama !== '' && rapiLingkup(t.penanggung) === rapiLingkup(a.nama));
  if (!sebidang) return false;
  if (!a.wilayah.length) return true;
  if (t.npsn) return Boolean(npsnBoleh && npsnBoleh[String(t.npsn)]);
  if (t.kecamatan) return a.wilayah.indexOf(rapiLingkup(t.kecamatan)) >= 0;
  return true;
}

function keObjekLingkup(t) {
  return t.baris.map(function (b) { var o = {}; t.kolom.forEach(function (k, i) { o[k] = b[i]; }); return o; });
}

// Menyaring tabel { nama: { kolom, baris } } menurut aturan. Tab di luar lingkup tidak ikut sama sekali.
export function saringLingkup(tabel, a) {
  if (!a) return tabel;
  var hasil = {}, npsnBoleh = tabel.sekolah ? npsnWilayah(a, keObjekLingkup(tabel.sekolah)) : null;
  var kecBoleh = function (k) { return !a.wilayah.length || a.wilayah.indexOf(rapiLingkup(k)) >= 0; };
  Object.keys(tabel).forEach(function (n) {
    if (!bolehTabel(a, n) || n === 'pengguna' || n === 'catatan') return;
    var t = tabel[n], baris = t.baris;
    var iN = t.kolom.indexOf('npsn'), iK = t.kolom.indexOf(n === 'kecamatan' ? 'nama' : 'kecamatan');
    if (n === 'tindak_lanjut') {
      baris = baris.filter(function (b, i) { return bolehTl(a, keObjekLingkup({ kolom: t.kolom, baris: [b] })[0], npsnBoleh); });
    } else if (a.wilayah.length) {
      if (iN >= 0) baris = baris.filter(function (b) { return Boolean(npsnBoleh && npsnBoleh[String(b[iN])]); });
      else if (iK >= 0) baris = baris.filter(function (b) { return kecBoleh(b[iK]); });
      else if (n !== 'pengaturan') baris = [];
    }
    hasil[n] = { kolom: t.kolom, baris: baris };
  });
  return hasil;
}

// Pemeriksaan satu baris kiriman Input data terhadap lingkup. Hasil '' berarti boleh.
// npsnBoleh: NPSN di wilayah binaan; npsnSemua: semua NPSN yang sudah terdaftar (null bila tidak diketahui).
export function periksaLingkup(a, modul, o, npsnBoleh, npsnSemua) {
  if (!a) return '';
  if (!bolehTulis(a, modul)) return 'Akun ini tidak boleh mengisi tab tersebut';
  if (!a.wilayah.length) return '';
  var dalam = function (k) { return a.wilayah.indexOf(rapiLingkup(k)) >= 0; };
  if (modul === 'sekolah') {
    if (!dalam(o.kecamatan)) return 'Kecamatan ' + o.kecamatan + ' di luar wilayah binaan';
    if (npsnBoleh && npsnBoleh[String(o.npsn)]) return '';
    return npsnSemua && npsnSemua[String(o.npsn)] ? 'NPSN ' + o.npsn + ' terdaftar di luar wilayah binaan' : '';
  }
  if ('npsn' in o) return npsnBoleh && npsnBoleh[String(o.npsn)] ? '' : 'NPSN ' + o.npsn + ' di luar wilayah binaan';
  if (modul === 'penduduk') return dalam(o.kecamatan) ? '' : 'Kecamatan ' + o.kecamatan + ' di luar wilayah binaan';
  return 'Tab ini hanya dapat diisi akun tanpa batas wilayah';
}

// Halaman pertama setelah masuk.
export function halamanAwal(p) {
  var a = aturanLingkup(p);
  if (a && a.nama) return a.awal || 'akun/';
  return p && p.peran === 'pimpinan' ? 'dasbor/pimpinan/' : 'dasbor/';
}
