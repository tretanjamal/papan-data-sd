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

// Akun berlingkup (PJ) hanya menerima tab dan sekolah dalam lingkup tugasnya.
function dataLengkap_(sesi, segar) {
  const d = tabelData_(segar), tabel = d.tabel;
  ['pengaturan', 'tindak_lanjut'].forEach(function (n) { tabel[n] = bacaTabel_(n); });
  const a = aturanLingkup(sesi);
  return { dibuat: d.waktu, sumber: 'spreadsheet', tautan: a ? null : buku_().getUrl(), pengguna: sesi, tabel: saringLingkup(tabel, a) };
}

// NPSN di wilayah binaan akun, atau null bila akun tanpa batas wilayah.
function npsnBolehSesi_(a) {
  return a && a.wilayah.length ? npsnWilayah(a, bacaObjek_('sekolah')) : null;
}
function wajibTl_(sesi, t) {
  const a = aturanLingkup(sesi);
  if (a && !bolehTl(a, t, npsnBolehSesi_(a))) throw galat_('IZIN', 'Tindak lanjut ini di luar lingkup tugas akun Anda.');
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

// Nilai ditempatkan menurut judul kolom, supaya tab yang kolomnya digeser atau
// ditambah belakangan oleh "Siapkan semua tab" tetap terisi di kolom yang benar.
function tambahBaris_(nama, o) {
  const lembar = tab_(nama), lebar = lembar.getLastColumn();
  const judul = lebar ? lembar.getRange(1, 1, 1, lebar).getValues()[0].map(rapi_) : [];
  const baris = judul.map(function () { return ''; });
  SKEMA[nama].kolom.forEach(function (k, j) {
    const i = judul.length ? judul.indexOf(rapi_(k.judul)) : j;
    if (i < 0) return;
    while (baris.length <= i) baris.push('');
    baris[i] = aman_(o[k.k]);
  });
  lembar.appendRow(baris);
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

  wajibTl_(sesi, o);
  return dikunci_(function () {
    if (p.id) {
      const lama = bacaObjek_('tindak_lanjut').filter(function (x) { return x.id === String(p.id); })[0];
      if (!lama) throw galat_('TIDAK_ADA', 'Tindak lanjut tidak ditemukan. Mungkin sudah dihapus.');
      wajibTl_(sesi, lama);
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
    wajibTl_(sesi, lama);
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
    const lama = bacaObjek_('tindak_lanjut').filter(function (x) { return x.id === String(id); })[0];
    if (lama) wajibTl_(sesi, lama);
    const c = cariBaris_('tindak_lanjut', 'id', String(id));
    if (!c.baris) throw galat_('TIDAK_ADA', 'Tindak lanjut tidak ditemukan.');
    c.lembar.deleteRow(c.baris);
    catat_(sesi.username, 'Hapus tindak lanjut', id);
    return { id: id };
  });
}

// ------------------------------------------------------------ input data

const BATAS_BARIS_SIMPAN = 2000;

function rujukan_() {
  const r = { npsn: {}, kecamatan: {} };
  bacaObjek_('sekolah').forEach(function (s) { r.npsn[s.npsn] = true; });
  bacaObjek_('kecamatan').forEach(function (k) { r.kecamatan[k.nama] = true; });
  return r;
}

// Menyimpan baris ke satu tab data: baris dengan kunci yang sudah ada diperbarui,
// sisanya ditambahkan. Semua baris diperiksa dulu; satu saja salah, tidak ada yang disimpan.
// Kolom di luar skema (kolom bantu pengguna) tidak disentuh.
function simpanData_(sesi, modul, baris) {
  wajibPeran_(sesi, ['admin', 'operator']);
  const s = SKEMA[modul];
  if (!s || s.jenis !== 'data') throw galat_('ISI', 'Jenis data tidak dikenal.');
  if (!Array.isArray(baris) || !baris.length) throw galat_('ISI', 'Tidak ada baris untuk disimpan.');
  if (baris.length > BATAS_BARIS_SIMPAN) throw galat_('ISI', 'Paling banyak ' + BATAS_BARIS_SIMPAN + ' baris sekali simpan.');
  const a = aturanLingkup(sesi);
  if (!bolehTulis(a, modul)) throw galat_('IZIN', 'Tab ' + s.tab + ' di luar lingkup tugas akun Anda.');

  return dikunci_(function () {
    const ruj = rujukan_(), data = [], lihat = {}, salah = [];
    const npsnBoleh = npsnBolehSesi_(a), npsnSemua = Object.assign({}, ruj.npsn);
    baris.forEach(function (mentah, i) {
      const o = bakukanBaris(s, mentah || {});
      // Sekolah dan kecamatan baru dalam kiriman yang sama ikut dihitung sebagai rujukan.
      if (modul === 'sekolah' && /^\d{8}$/.test(o.npsn)) ruj.npsn[o.npsn] = true;
      if (modul === 'kecamatan' && o.nama) ruj.kecamatan[o.nama] = true;
      data.push(o);
    });
    data.forEach(function (o, i) {
      const g = periksaBaris(modul, s, o, ruj), k = kunciBaris(s, o), l = periksaLingkup(a, modul, o, npsnBoleh, npsnSemua);
      if (l) g.push(l);
      if (lihat[k]) g.push('Baris ganda dalam kiriman yang sama');
      lihat[k] = true;
      if (g.length && salah.length < 30) salah.push('Baris ' + (i + 1) + ': ' + g.join('; '));
    });
    if (salah.length) throw galat_('ISI', 'Tidak ada yang disimpan. ' + salah.join(' | '));

    const lembar = tab_(modul);
    const isi = lembar.getDataRange().getValues();
    const judul = isi[0].map(rapi_);
    const posisi = s.kolom.map(function (k) { return judul.indexOf(rapi_(k.judul)); });
    if (posisi.indexOf(-1) >= 0) throw galat_('BELUM_SIAP', 'Ada kolom yang belum dibuat di tab ' + s.tab + '. Jalankan menu Papan Data SD > 1. Siapkan semua tab.');

    // Indeks baris lama menurut kunci.
    const indeks = {};
    for (let r = 1; r < isi.length; r += 1) {
      const lama = {};
      s.kolom.forEach(function (k, j) { lama[k.k] = nilai_(isi[r][posisi[j]], k); });
      if (s.kunci.every(function (k) { return lama[k] !== '' && lama[k] !== null; })) indeks[kunciBaris(s, lama)] = { r: r, lama: lama };
    }
    const lebar = Math.max(isi[0].length, Math.max.apply(null, posisi) + 1);
    let baru = 0, ubah = 0, sama = 0;
    const kolomBerubah = {};
    data.forEach(function (o) {
      const ada = indeks[kunciBaris(s, o)];
      let r;
      if (ada) {
        const beda = s.kolom.some(function (k) { return String(ada.lama[k.k] === null ? '' : ada.lama[k.k]) !== String(o[k.k] === null ? '' : o[k.k]); });
        if (!beda) { sama += 1; return; }
        ubah += 1; r = ada.r;
      } else {
        baru += 1; r = isi.length;
        const kosong = []; for (let j = 0; j < lebar; j += 1) kosong.push('');
        isi.push(kosong);
        indeks[kunciBaris(s, o)] = { r: r, lama: o };
      }
      s.kolom.forEach(function (k, j) {
        const v = o[k.k] === null ? '' : o[k.k];
        if (String(isi[r][posisi[j]]) !== String(v)) { isi[r][posisi[j]] = v; kolomBerubah[j] = true; }
      });
    });
    const n = isi.length - 1;
    if (n > 0) {
      if (lembar.getMaxRows() < n + 1) lembar.insertRowsAfter(lembar.getMaxRows(), n + 1 - lembar.getMaxRows());
      Object.keys(kolomBerubah).forEach(function (j) {
        const kolom = [];
        for (let r = 1; r <= n; r += 1) {
          const v = isi[r][posisi[j]];
          kolom.push([typeof v === 'string' ? aman_(v) : v]);
        }
        lembar.getRange(2, posisi[j] + 1, n, 1).setValues(kolom);
      });
    }
    // Penulisan oleh skrip tidak memicu onEdit, jadi salinan ditandai basi di sini.
    tandaiBasi_();
    catat_(sesi.username, 'Simpan ' + s.tab, baru + ' baru, ' + ubah + ' diubah, ' + sama + ' sama');
    return { baru: baru, ubah: ubah, sama: sama };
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
