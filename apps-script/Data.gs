// Baca dan tulis spreadsheet.

// Saat berjalan sebagai aplikasi web, Google tidak menyediakan getActiveSpreadsheet().
// Karena itu menu "Siapkan semua tab" mencatat ID spreadsheet, dan API membukanya lewat ID.
var bukuSimpan_ = null;
function buku_() {
  if (bukuSimpan_) return bukuSimpan_;
  const id = PropertiesService.getScriptProperties().getProperty('ID_SPREADSHEET');
  if (!id) throw galat_('BELUM_SIAP', 'Spreadsheet belum disiapkan. Jalankan menu Papan Data SD > 1. Siapkan semua tab.');
  // Utamakan spreadsheet tempat skrip ini menempel, supaya izin sempit (currentonly) cukup.
  const aktif = SpreadsheetApp.getActiveSpreadsheet();
  bukuSimpan_ = aktif && aktif.getId() === id ? aktif : SpreadsheetApp.openById(id);
  return bukuSimpan_;
}
// Dipanggil setiap menu, supaya menu pada salinan spreadsheet tidak pernah menulis ke aslinya.
function pakaiAktif_() {
  bukuSimpan_ = SpreadsheetApp.getActiveSpreadsheet();
  return bukuSimpan_;
}
function tab_(nama) { return buku_().getSheetByName(SKEMA[nama].tab); }
function waktu_() { return Utilities.formatDate(new Date(), zona_(), "yyyy-MM-dd'T'HH:mm:ssXXX"); }
function zona_() { return buku_().getSpreadsheetTimeZone() || 'Asia/Jakarta'; }
function rapi_(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }

// Teks yang diawali = + - @ dapat dijalankan sebagai rumus. Tanda petik membuatnya tetap teks.
function aman_(v) {
  const s = String(v === null || v === undefined ? '' : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

// Angka boleh berupa angka atau teks gaya Indonesia (1.234.567 atau 12,5).
function angka_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).trim().replace(/^Rp\s*/i, '').replace(/\s/g, '');
  if (s === '') return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

function nilai_(v, kolom) {
  if (kolom.t === 'bulat' || kolom.t === 'desimal') return v === '' || v === null ? null : angka_(v);
  if (v instanceof Date) return Utilities.formatDate(v, zona_(), 'yyyy-MM-dd');
  let s = String(v === null || v === undefined ? '' : v).trim();
  if (kolom.k === 'npsn' && /^\d{1,8}$/.test(s)) s = ('00000000' + s).slice(-8);
  if (kolom.t === 'tanggal') {
    const m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (m) s = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  }
  if (kolom.t === 'pilihan') {
    if (s === '') return kolom.bawaan || '';
    if (kolom.pilihan.indexOf(s) >= 0) return s;
    const cocok = kolom.pilihan.filter(function (p) { return rapi_(p) === rapi_(s); })[0];
    return cocok || s;
  }
  return s;
}

// Kolom dicari menurut judul, bukan urutan, supaya kolom boleh digeser atau
// ditambah kolom bantu tanpa merusak dashboard.
function bacaTabel_(nama) {
  const s = SKEMA[nama], lembar = tab_(nama);
  const kolom = s.kolom.map(function (k) { return k.k; });
  if (!lembar || lembar.getLastRow() < 2) return { kolom: kolom, baris: [] };
  const isi = lembar.getDataRange().getValues();
  const judul = isi[0].map(rapi_);
  const posisi = s.kolom.map(function (k) { return judul.indexOf(rapi_(k.judul)); });
  const iKunci = s.kunci.map(function (k) { return kolom.indexOf(k); });
  const baris = [];
  for (let i = 1; i < isi.length; i += 1) {
    const b = s.kolom.map(function (k, j) { return posisi[j] < 0 ? nilai_('', k) : nilai_(isi[i][posisi[j]], k); });
    if (iKunci.every(function (j) { return b[j] !== '' && b[j] !== null; })) baris.push(b);
  }
  return { kolom: kolom, baris: baris };
}

function bacaObjek_(nama) {
  const t = bacaTabel_(nama);
  return t.baris.map(function (b) {
    const o = {};
    t.kolom.forEach(function (k, i) { o[k] = b[i]; });
    return o;
  });
}

function dataLengkap_(segar) {
  const d = tabelData_(segar), tabel = d.tabel;
  ['pengaturan', 'tindak_lanjut'].forEach(function (n) { tabel[n] = bacaTabel_(n); });
  return { dibuat: d.waktu, sumber: 'spreadsheet', tautan: buku_().getUrl(), tabel: tabel };
}

// Daftar putih kolom publik ada di skema. Yang tidak disebut di sana tidak pernah keluar.
function dataPublik_() {
  const d = tabelData_(false), tabel = d.tabel;
  tabel.pengaturan = bacaTabel_('pengaturan');
  const atur = {};
  tabel.pengaturan.baris.forEach(function (b) { atur[b[0]] = b[1]; });
  const hasil = saringPublik_(tabel, atur);
  return { dibuat: d.waktu, sumber: 'spreadsheet', tabel: hasil };
}

function saringPublik_(tabel, atur) {
  const hasil = {};
  Object.keys(SKEMA).forEach(function (n) {
    const aturan = SKEMA[n].publik;
    if (!aturan || !tabel[n]) return;
    if (n === 'bos' && atur['profil.bos_publik'] !== 'Ya') return;
    if (aturan === 'mutu' && atur['profil.mutu_publik'] !== 'Ya') return;
    const kolom = tabel[n].kolom, baris = tabel[n].baris;
    if (aturan === 'pengumuman') {
      const i = kolom.indexOf('terbit');
      hasil[n] = { kolom: kolom, baris: baris.filter(function (b) { return b[i] === 'Ya'; }) };
    } else if (Array.isArray(aturan)) {
      const idx = aturan.map(function (k) { return kolom.indexOf(k); });
      hasil[n] = { kolom: aturan, baris: baris.map(function (b) { return idx.map(function (i) { return b[i]; }); }) };
    } else {
      hasil[n] = { kolom: kolom, baris: baris };
    }
  });
  // Pengaturan publik hanya identitas dan ambang, tanpa NIP pejabat dan tautan spreadsheet.
  hasil.pengaturan = { kolom: hasil.pengaturan.kolom, baris: hasil.pengaturan.baris.filter(function (b) { return !/^profil[.](nip_|tautan_)/.test(b[0]); }) };
  hasil.mutu_kecamatan = rataMutu_(tabel);
  return hasil;
}

// Kecamatan dengan kurang dari 3 sekolah berskor tidak diterbitkan.
function rataMutu_(tabel) {
  const s = tabel.sekolah, iN = s.kolom.indexOf('npsn'), iK = s.kolom.indexOf('kecamatan');
  const kec = {};
  s.baris.forEach(function (b) { kec[b[iN]] = b[iK]; });
  const m = tabel.mutu, k = {};
  ['npsn', 'tahun', 'literasi', 'numerasi'].forEach(function (x) { k[x] = m.kolom.indexOf(x); });
  const g = {};
  m.baris.forEach(function (b) {
    const nama = kec[b[k.npsn]];
    if (!nama) return;
    const kunci = JSON.stringify([nama, b[k.tahun]]);
    g[kunci] = g[kunci] || { lit: [], num: [] };
    if (typeof b[k.literasi] === 'number') g[kunci].lit.push(b[k.literasi]);
    if (typeof b[k.numerasi] === 'number') g[kunci].num.push(b[k.numerasi]);
  });
  const rata = function (x) { return x.length >= 3 ? Math.round((x.reduce(function (t, v) { return t + v; }, 0) / x.length) * 10) / 10 : null; };
  return {
    kolom: ['kecamatan', 'tahun', 'literasi', 'numerasi', 'sekolah'],
    baris: Object.keys(g).map(function (x) { const p = JSON.parse(x); return [p[0], p[1], rata(g[x].lit), rata(g[x].num), g[x].lit.length]; }),
  };
}

// ------------------------------------------------------------------ penulisan

function dikunci_(fn) {
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(15000)) throw galat_('SIBUK', 'Data sedang ditulis pengguna lain. Coba lagi sebentar.');
  try { return fn(); } finally { SpreadsheetApp.flush(); kunci.releaseLock(); }
}

function tambahBaris_(nama, o) {
  tab_(nama).appendRow(SKEMA[nama].kolom.map(function (k) { return aman_(o[k.k]); }));
}

function cariBaris_(nama, kunci, nilai) {
  const lembar = tab_(nama);
  const judul = lembar.getRange(1, 1, 1, lembar.getLastColumn()).getValues()[0].map(rapi_);
  const kolom = {};
  SKEMA[nama].kolom.forEach(function (k) { kolom[k.k] = judul.indexOf(rapi_(k.judul)) + 1; });
  const n = lembar.getLastRow() - 1;
  if (n < 1 || !kolom[kunci]) return { lembar: lembar, kolom: kolom, baris: 0 };
  const isi = lembar.getRange(2, kolom[kunci], n, 1).getValues();
  for (let i = 0; i < isi.length; i += 1) if (rapi_(isi[i][0]) === rapi_(nilai)) return { lembar: lembar, kolom: kolom, baris: i + 2 };
  return { lembar: lembar, kolom: kolom, baris: 0 };
}

function ubahBaris_(nama, kunci, nilai, ubah) {
  const c = cariBaris_(nama, kunci, nilai);
  if (!c.baris) return false;
  Object.keys(ubah).forEach(function (k) { if (c.kolom[k]) c.lembar.getRange(c.baris, c.kolom[k]).setValue(aman_(ubah[k])); });
  return true;
}

function catat_(oleh, aksi, rincian) {
  tambahBaris_('catatan', { pada: waktu_(), oleh: oleh, aksi: aksi, rincian: String(rincian).slice(0, 500) });
}

// --------------------------------------------------------------- tindak lanjut

const PANJANG_TL = { judul: 200, penanggung: 120, uraian: 4000, kecamatan: 100 };

function tlSimpan_(sesi, isi) {
  const p = isi || {}, o = {};
  o.judul = String(p.judul || '').trim();
  if (!o.judul) throw galat_('ISI', 'Judul wajib diisi.');
  ['bidang', 'prioritas', 'status'].forEach(function (k) {
    o[k] = String(p[k] || '');
    if (PILIHAN_TL[k].indexOf(o[k]) < 0) throw galat_('ISI', 'Pilihan ' + k + ' tidak sah.');
  });
  o.penanggung = String(p.penanggung || '').trim();
  o.uraian = String(p.uraian || '').trim();
  o.tenggat = String(p.tenggat || '');
  if (o.tenggat && !/^\d{4}-\d{2}-\d{2}$/.test(o.tenggat)) throw galat_('ISI', 'Tenggat bukan tanggal yang sah.');
  o.npsn = String(p.npsn || '');
  if (o.npsn && !/^\d{8}$/.test(o.npsn)) throw galat_('ISI', 'NPSN harus 8 angka.');
  o.kecamatan = String(p.kecamatan || '').trim();
  Object.keys(PANJANG_TL).forEach(function (k) { if (o[k].length > PANJANG_TL[k]) throw galat_('ISI', 'Isian ' + k + ' terlalu panjang.'); });

  return dikunci_(function () {
    if (p.id) {
      const lama = bacaObjek_('tindak_lanjut').filter(function (x) { return x.id === String(p.id); })[0];
      if (!lama) throw galat_('TIDAK_ADA', 'Tindak lanjut tidak ditemukan. Mungkin sudah dihapus.');
      o.selesai_pada = o.status === 'Selesai' ? lama.selesai_pada || waktu_() : '';
      ubahBaris_('tindak_lanjut', 'id', lama.id, o);
      catat_(sesi.username, 'Ubah tindak lanjut', lama.id + ': ' + o.judul);
      return Object.assign({}, lama, o);
    }
    o.id = 'TL-' + Utilities.formatDate(new Date(), zona_(), 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
    o.dibuat_oleh = sesi.nama;
    o.dibuat_pada = waktu_();
    o.selesai_pada = o.status === 'Selesai' ? o.dibuat_pada : '';
    o.catatan = '[]';
    tambahBaris_('tindak_lanjut', o);
    catat_(sesi.username, 'Tambah tindak lanjut', o.id + ': ' + o.judul);
    return o;
  });
}

function tlCatatan_(sesi, id, teks) {
  const t = String(teks || '').trim();
  if (!t) throw galat_('ISI', 'Catatan masih kosong.');
  if (t.length > 2000) throw galat_('ISI', 'Catatan terlalu panjang.');
  return dikunci_(function () {
    const lama = bacaObjek_('tindak_lanjut').filter(function (x) { return x.id === String(id); })[0];
    if (!lama) throw galat_('TIDAK_ADA', 'Tindak lanjut tidak ditemukan.');
    let daftar = [];
    try { daftar = JSON.parse(lama.catatan || '[]'); } catch (x) { daftar = []; }
    daftar.push({ isi: t, oleh: sesi.nama, pada: waktu_() });
    const simpan = JSON.stringify(daftar);
    if (simpan.length > 45000) throw galat_('ISI', 'Catatan sudah penuh. Buat tindak lanjut baru.');
    ubahBaris_('tindak_lanjut', 'id', lama.id, { catatan: simpan });
    catat_(sesi.username, 'Catatan tindak lanjut', lama.id);
    return Object.assign({}, lama, { catatan: simpan });
  });
}

function tlHapus_(sesi, id) {
  wajibPeran_(sesi, ['admin', 'pimpinan']);
  return dikunci_(function () {
    const c = cariBaris_('tindak_lanjut', 'id', String(id));
    if (!c.baris) throw galat_('TIDAK_ADA', 'Tindak lanjut tidak ditemukan.');
    c.lembar.deleteRow(c.baris);
    catat_(sesi.username, 'Hapus tindak lanjut', id);
    return { id: id };
  });
}

function simpanPengaturan_(sesi, isi) {
  wajibPeran_(sesi, ['admin']);
  const sah = PENGATURAN_BAWAAN.map(function (b) { return b[0]; });
  return dikunci_(function () {
    Object.keys(isi || {}).forEach(function (k) {
      if (sah.indexOf(k) < 0) throw galat_('ISI', 'Pengaturan tidak dikenal.');
      const v = String(isi[k]).slice(0, 300);
      if (k.indexOf('acuan.') === 0 && angka_(v) === null) throw galat_('ISI', 'Nilai ambang harus berupa angka.');
      if (!ubahBaris_('pengaturan', 'kunci', k, { nilai: v })) tambahBaris_('pengaturan', { kunci: k, nilai: v, keterangan: '' });
    });
    catat_(sesi.username, 'Ubah pengaturan', Object.keys(isi || {}).join(', '));
    return { tersimpan: true };
  });
}
