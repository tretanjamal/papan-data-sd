// Papan Data SD. Berkas gabungan siap tempel, dibuat oleh: npm run skema-gs
// Jangan diubah di sini. Ubah berkas di apps-script/ lalu gabungkan ulang.

// ==================== Kode.gs ====================
// Pintu masuk API Papan Data SD.
// GET  ?aksi=publik  cuplikan publik, dipakai GitHub Actions dan cadangan portal
// GET  ?aksi=cek     memastikan Apps Script terpasang dengan benar
// POST               semua hal yang memerlukan akun
//
// Apps Script selalu menjawab HTTP 200, jadi keberhasilan dibaca dari kolom `ok`.

function doGet(e) {
  const aksi = (e && e.parameter && e.parameter.aksi) || 'cek';
  return jawab_(function () {
    if (aksi === 'publik') return dataPublik_();
    // Benar-benar membuka spreadsheet, supaya pemasangan yang salah langsung ketahuan.
    if (aksi === 'cek') return { nama: 'Papan Data SD', sidik: SIDIK_SKEMA, siap: Object.keys(SKEMA).every(function (n) { return Boolean(tab_(n)); }) };
    throw galat_('AKSI', 'Aksi tidak dikenal.');
  });
}

function doPost(e) {
  return jawab_(function () {
    let p;
    try { p = JSON.parse(e.postData.contents); } catch (x) { throw galat_('FORMAT', 'Permintaan tidak dapat dibaca.'); }
    if (!p || typeof p !== 'object') throw galat_('FORMAT', 'Permintaan tidak dapat dibaca.');
    if (p.aksi === 'masuk') return masuk_(p.username, p.sandi);

    const sesi = wajibMasuk_(p.token);
    if (p.aksi === 'keluar') return keluar_(p.token);
    if (p.aksi === 'gantiSandi') return gantiSandi_(sesi, p.lama, p.baru);
    if (sesi.wajibGanti) throw galat_('GANTI_SANDI', 'Ganti sandi awal Anda sebelum melanjutkan.');

    switch (p.aksi) {
      case 'data': return dataLengkap_(sesi, p.segar === true);
      case 'tlSimpan': return tlSimpan_(sesi, p.isi);
      case 'tlCatatan': return tlCatatan_(sesi, p.id, p.teks);
      case 'tlHapus': return tlHapus_(sesi, p.id);
      case 'pengaturan': return simpanPengaturan_(sesi, p.isi);
      case 'simpan': return simpanData_(sesi, p.modul, p.baris);
      default: throw galat_('AKSI', 'Aksi tidak dikenal.');
    }
  });
}

function jawab_(fn) {
  let hasil;
  try {
    hasil = { ok: true, isi: fn() };
  } catch (x) {
    // Galat yang kita buat sendiri boleh dibaca pengguna. Galat lain hanya masuk log.
    if (!x || !x.kode) console.error(x && x.stack ? x.stack : x);
    hasil = { ok: false, kode: (x && x.kode) || 'SERVER', pesan: (x && x.kode && x.message) || 'Terjadi kesalahan di server. Coba lagi beberapa saat.' };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

function galat_(kode, pesan) {
  const x = new Error(pesan);
  x.kode = kode;
  return x;
}


// ==================== Akun.gs ====================
// Akun, sandi, dan sesi. Sandi disimpan teracak (PBKDF2-HMAC-SHA256) dengan garam
// per akun dan kunci rahasia di Script Properties, sehingga isi tab Pengguna saja
// tidak cukup untuk menebak sandi.

const PUTARAN_SANDI = 1000;
const UMUR_SESI = 21600; // 6 jam, batas maksimum CacheService
const BATAS_GAGAL = 5;
const KUNCI_GAGAL = 900; // 15 menit

function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function cerna_(teks) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, teks, Utilities.Charset.UTF_8)); }
function acak_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }

function kunciRahasia_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('KUNCI_RAHASIA');
  if (!k) { k = acak_() + acak_(); p.setProperty('KUNCI_RAHASIA', k); }
  return k;
}

function pbkdf2_(sandi, garam, putaran) {
  const kunci = Utilities.newBlob(sandi + kunciRahasia_()).getBytes();
  let u = Utilities.computeHmacSha256Signature(Utilities.newBlob(garam).getBytes().concat([0, 0, 0, 1]), kunci);
  const hasil = u.slice();
  for (let i = 1; i < putaran; i += 1) {
    u = Utilities.computeHmacSha256Signature(u, kunci);
    for (let j = 0; j < hasil.length; j += 1) hasil[j] ^= u[j];
  }
  return hex_(hasil);
}
function acakSandi_(sandi) {
  const garam = acak_();
  return [PUTARAN_SANDI, garam, pbkdf2_(sandi, garam, PUTARAN_SANDI)].join('$');
}
function cocokSandi_(sandi, simpanan) {
  const b = String(simpanan).split('$');
  return b.length === 3 && samaTetap_(pbkdf2_(sandi, b[1], Number(b[0])), b[2]);
}
// Pembandingan waktu tetap.
function samaTetap_(a, b) {
  if (a.length !== b.length) return false;
  let beda = 0;
  for (let i = 0; i < a.length; i += 1) beda |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return beda === 0;
}

function cariPengguna_(username) {
  const u = String(username || '').trim().toLowerCase();
  return bacaObjek_('pengguna').filter(function (p) { return String(p.username).trim().toLowerCase() === u; })[0] || null;
}

function masuk_(username, sandi) {
  const u = String(username || '').trim().toLowerCase().slice(0, 60);
  const s = String(sandi || '').slice(0, 200);
  const cache = CacheService.getScriptCache();
  const kunciGagal = 'gagal_' + cerna_(u);
  const gagal = Number(cache.get(kunciGagal) || 0);
  if (gagal >= BATAS_GAGAL) throw galat_('TERKUNCI', 'Terlalu banyak percobaan masuk. Coba lagi 15 menit lagi.');

  const p = cariPengguna_(u);
  // Akun yang tidak ada tetap menghitung acak supaya waktu jawab tidak membocorkan daftar akun.
  const cocok = cocokSandi_(s, p && p.sandi ? p.sandi : [PUTARAN_SANDI, 'garam-hantu', new Array(65).join('0')].join('$'));
  if (!p || !cocok || p.aktif !== 'Ya') {
    cache.put(kunciGagal, String(gagal + 1), KUNCI_GAGAL);
    throw galat_('MASUK', 'Username atau sandi tidak cocok.');
  }
  cache.remove(kunciGagal);
  const token = acak_();
  cache.put('sesi_' + cerna_(token), JSON.stringify({ username: p.username, jejak: cerna_(p.sandi).slice(0, 16) }), UMUR_SESI);
  ubahBaris_('pengguna', 'username', p.username, { masuk_akhir: waktu_() });
  catat_(p.username, 'Masuk', '');
  return { token: token, pengguna: ringkasPengguna_(p) };
}

function ringkasPengguna_(p) {
  return { username: p.username, nama: p.nama, peran: p.peran, lingkup: String(p.lingkup || '').trim(), wilayah: daftarWilayah(p.wilayah), wajibGanti: p.wajib_ganti === 'Ya' };
}

// Setiap permintaan memeriksa ulang akun, sehingga penonaktifan dan penggantian
// sandi langsung memutus sesi lama.
function wajibMasuk_(token) {
  const t = String(token || '');
  const isi = /^[0-9a-f]{64}$/.test(t) ? CacheService.getScriptCache().get('sesi_' + cerna_(t)) : null;
  if (!isi) throw galat_('SESI', 'Sesi berakhir. Masuk kembali untuk melanjutkan.');
  const s = JSON.parse(isi);
  const p = cariPengguna_(s.username);
  if (!p || p.aktif !== 'Ya' || cerna_(p.sandi).slice(0, 16) !== s.jejak) throw galat_('SESI', 'Sesi berakhir. Masuk kembali untuk melanjutkan.');
  return ringkasPengguna_(p);
}

function wajibPeran_(sesi, daftar) {
  if (daftar.indexOf(sesi.peran) < 0) throw galat_('IZIN', 'Akun Anda tidak memiliki izin untuk tindakan ini.');
}

function keluar_(token) {
  CacheService.getScriptCache().remove('sesi_' + cerna_(String(token)));
  return { keluar: true };
}

function periksaKekuatan_(sandi) {
  const s = String(sandi || '');
  if (s.length < 10) return 'Sandi minimal 10 karakter.';
  if (s.length > 200) return 'Sandi maksimal 200 karakter.';
  if (!/[A-Za-z]/.test(s) || !/[0-9]/.test(s)) return 'Sandi harus memuat huruf dan angka.';
  return null;
}

function gantiSandi_(sesi, lama, baru) {
  const p = cariPengguna_(sesi.username);
  const cache = CacheService.getScriptCache();
  const kunciGagal = 'ganti_' + cerna_(p.username);
  const gagal = Number(cache.get(kunciGagal) || 0);
  if (gagal >= BATAS_GAGAL) throw galat_('TERKUNCI', 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  if (!cocokSandi_(String(lama || '').slice(0, 200), p.sandi)) {
    cache.put(kunciGagal, String(gagal + 1), KUNCI_GAGAL);
    throw galat_('SANDI', 'Sandi lama tidak cocok.');
  }
  const salah = periksaKekuatan_(baru);
  if (salah) throw galat_('SANDI', salah);
  if (lama === baru) throw galat_('SANDI', 'Sandi baru harus berbeda dari sandi lama.');
  const acakBaru = acakSandi_(String(baru));
  ubahBaris_('pengguna', 'username', p.username, { sandi: acakBaru, wajib_ganti: 'Tidak' });
  catat_(p.username, 'Ganti sandi', '');
  const token = acak_();
  cache.put('sesi_' + cerna_(token), JSON.stringify({ username: p.username, jejak: cerna_(acakBaru).slice(0, 16) }), UMUR_SESI);
  const r = ringkasPengguna_(p);
  r.wajibGanti = false;
  return { token: token, pengguna: r };
}


// ==================== Data.gs ====================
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


// ==================== Salinan.gs ====================
// Salinan siap kirim: seluruh tab data disimpan sebagai JSON di tab tersembunyi, supaya
// API membaca satu tab, bukan belasan. Pengaturan dan Tindak Lanjut selalu dibaca langsung.
// Salinan dianggap basi bila ada edit sesudahnya, atau umurnya melewati batas (untuk
// perubahan yang tidak memicu onEdit, misalnya impor berkas).

const TAB_SALINAN = 'Salinan';
const UMUR_SALINAN = 3600000; // 1 jam
const PANJANG_SEL = 45000; // batas Google 50.000 karakter per sel

function tandaiBasi_() {
  PropertiesService.getScriptProperties().setProperty('BASI', String(Date.now()));
}

// Pemicu sederhana: berjalan otomatis pada setiap edit manual, tanpa izin tambahan.
function onEdit() { tandaiBasi_(); }

function namaData_() {
  return Object.keys(SKEMA).filter(function (n) { return SKEMA[n].jenis === 'data'; });
}

function bacaSalinan_() {
  const t = buku_().getSheetByName(TAB_SALINAN);
  const n = t ? t.getLastRow() : 0;
  if (n < 2) return null;
  try {
    const sel = t.getRange(1, 1, n, 1).getValues().map(function (r) { return String(r[0]).slice(1); });
    const kepala = JSON.parse(sel[0]);
    const basi = Number(PropertiesService.getScriptProperties().getProperty('BASI') || 0);
    if (kepala.sidik !== SIDIK_SKEMA || kepala.pada <= basi || Date.now() - kepala.pada > UMUR_SALINAN) return null;
    const isi = sel.slice(1).join('');
    // Panjang berbeda berarti sedang ditulis proses lain.
    if (isi.length !== kepala.panjang) return null;
    return { waktu: kepala.waktu, tabel: JSON.parse(isi) };
  } catch (x) { return null; }
}

function susunSalinan_() {
  const pada = Date.now(), waktu = waktu_(), tabel = {};
  namaData_().forEach(function (n) { tabel[n] = bacaTabel_(n); });
  const t = buku_().getSheetByName(TAB_SALINAN);
  const kunci = LockService.getScriptLock();
  // Gagal menyimpan salinan tidak boleh menggagalkan permintaan.
  if (t && kunci.tryLock(3000)) {
    try {
      const isi = JSON.stringify(tabel), sel = [];
      for (let i = 0; i < isi.length; i += PANJANG_SEL) sel.push(['~' + isi.slice(i, i + PANJANG_SEL)]);
      sel.unshift(['~' + JSON.stringify({ pada: pada, waktu: waktu, sidik: SIDIK_SKEMA, panjang: isi.length })]);
      t.clear();
      if (t.getMaxRows() < sel.length) t.insertRowsAfter(t.getMaxRows(), sel.length - t.getMaxRows());
      t.getRange(1, 1, sel.length, 1).setNumberFormat('@').setValues(sel);
      SpreadsheetApp.flush();
    } catch (x) { console.error(x && x.stack ? x.stack : x); } finally { kunci.releaseLock(); }
  }
  return { waktu: waktu, tabel: tabel };
}

function tabelData_(segar) {
  return (segar ? null : bacaSalinan_()) || susunSalinan_();
}


// ==================== Menu.gs ====================
// Menu "Papan Data SD" di dalam spreadsheet.

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Papan Data SD')
    .addItem('1. Siapkan semua tab', 'siapkanTab')
    .addItem('2. Periksa data', 'periksaData')
    .addSeparator()
    .addSubMenu(ui.createMenu('Pengguna')
      .addItem('Tambah pengguna', 'tambahPengguna')
      .addItem('Atur ulang sandi', 'aturUlangSandi')
      .addItem('Ubah lingkup tugas', 'ubahLingkup')
      .addItem('Aktifkan atau nonaktifkan', 'ubahAktif'))
    .addToUi();
}

// Aman dijalankan berulang. Hanya menambah tab dan kolom yang belum ada.
function siapkanTab() {
  const b = pakaiAktif_();
  PropertiesService.getScriptProperties().setProperty('ID_SPREADSHEET', b.getId());
  Object.keys(SKEMA).forEach(function (nama) {
    const s = SKEMA[nama];
    let t = b.getSheetByName(s.tab);
    if (!t) t = b.insertSheet(s.tab);
    const ada = t.getLastColumn() ? t.getRange(1, 1, 1, t.getLastColumn()).getValues()[0].map(rapi_) : [];
    s.kolom.forEach(function (k) {
      let n = ada.indexOf(rapi_(k.judul)) + 1;
      if (!n) {
        n = ada.length + 1;
        if (n > t.getMaxColumns()) t.insertColumnAfter(t.getMaxColumns());
        t.getRange(1, n).setValue(k.judul);
        ada.push(rapi_(k.judul));
      }
      if (t.getMaxRows() < 2) t.insertRowsAfter(1, 200);
      const r = t.getRange(2, n, t.getMaxRows() - 1, 1);
      if (k.t === 'teks' || k.t === 'tanggal') r.setNumberFormat('@');
      if (k.pilihan && s.jenis === 'data') r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(k.pilihan, true).setAllowInvalid(false).build());
    });
    t.getRange(1, 1, 1, t.getLastColumn()).setFontWeight('bold').setFontColor('#ffffff').setBackground('#17453b').setWrap(true);
    t.setFrozenRows(1);
    t.getRange(1, 1).setNote(s.ket);
  });
  const kunci = bacaObjek_('pengaturan').map(function (p) { return p.kunci; });
  PENGATURAN_BAWAAN.forEach(function (p) {
    if (kunci.indexOf(p[0]) < 0) tambahBaris_('pengaturan', { kunci: p[0], nilai: p[1], keterangan: p[2] });
  });
  ['pengguna', 'catatan'].forEach(function (n) { tab_(n).hideSheet(); });
  (b.getSheetByName(TAB_SALINAN) || b.insertSheet(TAB_SALINAN)).hideSheet();
  tandaiBasi_();
  kunciRahasia_();
  b.toast('Semua tab siap dipakai.', 'Papan Data SD');
}

// Memeriksa isi seluruh tab data dan menuliskan hasilnya ke tab "Hasil Periksa".
function periksaData() {
  pakaiAktif_();
  tandaiBasi_();
  const hasil = [], T = {};
  Object.keys(SKEMA).forEach(function (n) { if (SKEMA[n].jenis === 'data') T[n] = bacaObjek_(n); });
  const ruj = rujukan_();
  Object.keys(T).forEach(function (n) {
    const s = SKEMA[n], lihat = {};
    T[n].forEach(function (o) {
      const id = s.kunci.map(function (k) { return o[k]; }).join(' / ');
      const lapor = function (p) { hasil.push([s.tab, id, p]); };
      if (lihat[id]) lapor('Baris ganda');
      lihat[id] = true;
      periksaBaris(n, s, o, ruj).forEach(lapor);
    });
  });
  const b = buku_();
  const t = b.getSheetByName('Hasil Periksa') || b.insertSheet('Hasil Periksa');
  t.clear();
  t.getRange(1, 1, 1, 3).setValues([['Tab', 'Baris', 'Masalah']]).setFontWeight('bold');
  if (hasil.length) t.getRange(2, 1, hasil.length, 3).setNumberFormat('@').setValues(hasil.map(function (r) { return r.map(aman_); }));
  b.setActiveSheet(t);
  b.toast(hasil.length ? hasil.length + ' masalah ditemukan.' : 'Tidak ada masalah.', 'Periksa data');
}

// ------------------------------------------------------------------- pengguna

function tanya_(judul, teks) {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt(judul, teks, ui.ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui.Button.OK ? r.getResponseText().trim() : null;
}
function sandiSementara_() {
  return 'Sd' + Utilities.getUuid().replace(/-/g, '').slice(0, 10) + '7';
}

function tambahPengguna() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Tambah pengguna', 'Username (huruf kecil, angka, titik):');
  if (username === null) return;
  if (!/^[a-z0-9.]{3,30}$/.test(username)) return ui.alert('Username harus 3 sampai 30 karakter: huruf kecil, angka, atau titik.');
  if (cariPengguna_(username)) return ui.alert('Username sudah dipakai.');
  const nama = tanya_('Tambah pengguna', 'Nama lengkap atau jabatan:');
  if (!nama) return;
  const peran = tanya_('Tambah pengguna', 'Peran: admin, pimpinan, atau operator');
  if (peran === null) return;
  if (['admin', 'pimpinan', 'operator'].indexOf(peran) < 0) return ui.alert('Peran harus admin, pimpinan, atau operator.');
  const l = peran === 'admin' ? { lingkup: '', wilayah: '' } : tanyaLingkup_('Tambah pengguna');
  if (!l) return;
  const sandi = sandiSementara_();
  tambahBaris_('pengguna', { username: username, nama: nama, peran: peran, lingkup: l.lingkup, wilayah: l.wilayah, sandi: acakSandi_(sandi), wajib_ganti: 'Ya', aktif: 'Ya', masuk_akhir: '' });
  catat_('spreadsheet', 'Tambah pengguna', username + ' (' + peran + (l.lingkup ? ', ' + l.lingkup : '') + (l.wilayah ? ', ' + l.wilayah : '') + ')');
  ui.alert('Pengguna dibuat', 'Sandi sementara untuk ' + username + ':\n\n' + sandi + '\n\nSampaikan langsung kepada yang bersangkutan. Sandi ini hanya tampil sekali dan wajib diganti saat masuk pertama.', ui.ButtonSet.OK);
}

// Menanyakan lingkup tugas dan wilayah binaan. Hasil null bila dibatalkan atau isian salah.
function tanyaLingkup_(judul) {
  const ui = SpreadsheetApp.getUi(), nama = Object.keys(LINGKUP);
  const j = tanya_(judul, 'Lingkup tugas. Ketik nomornya, atau kosongkan untuk semua data:\n' + nama.map(function (n, i) { return (i + 1) + '. ' + n; }).join('\n'));
  if (j === null) return null;
  const lingkup = j === '' ? '' : nama[Number(j) - 1] || nama.filter(function (n) { return rapi_(n) === rapi_(j); })[0];
  if (lingkup === undefined) { ui.alert('Lingkup tugas tidak dikenal. Ketik nomor 1 sampai ' + nama.length + ', atau kosongkan.'); return null; }
  const w = tanya_(judul, 'Wilayah binaan: nama kecamatan, pisahkan dengan koma.' + (lingkup === 'Pengawas SD' ? ' Isi dengan kecamatan binaan pengawas ini.' : '') + '\nKosongkan untuk seluruh kabupaten.');
  if (w === null) return null;
  const kec = bacaObjek_('kecamatan').map(function (k) { return k.nama; });
  const wilayah = [], salah = [];
  daftarWilayah(w).forEach(function (x) {
    const cocok = kec.filter(function (k) { return rapi_(k) === rapi_(x); })[0];
    if (cocok) { if (wilayah.indexOf(cocok) < 0) wilayah.push(cocok); } else salah.push(x);
  });
  if (salah.length) { ui.alert('Kecamatan tidak ada di tab Kecamatan: ' + salah.join(', ')); return null; }
  return { lingkup: lingkup, wilayah: wilayah.join(', ') };
}

function ubahLingkup() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Ubah lingkup tugas', 'Username:');
  if (username === null) return;
  const p = cariPengguna_(username);
  if (!p) return ui.alert('Username tidak ditemukan.');
  if (p.peran === 'admin') return ui.alert('Admin selalu dapat melihat semua data. Lingkup tugas hanya berlaku untuk pimpinan dan operator.');
  const l = tanyaLingkup_('Ubah lingkup tugas ' + p.username);
  if (!l) return;
  ubahBaris_('pengguna', 'username', p.username, { lingkup: l.lingkup, wilayah: l.wilayah });
  catat_('spreadsheet', 'Ubah lingkup tugas', p.username + ': ' + (l.lingkup || 'semua data') + (l.wilayah ? ', ' + l.wilayah : ''));
  ui.alert(p.username + ' sekarang: ' + (l.lingkup || 'semua data') + (l.wilayah ? ', wilayah ' + l.wilayah : ', seluruh kabupaten') + '.\nBerlaku pada permintaan data berikutnya.');
}

function aturUlangSandi() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Atur ulang sandi', 'Username:');
  if (username === null) return;
  const p = cariPengguna_(username);
  if (!p) return ui.alert('Username tidak ditemukan.');
  const sandi = sandiSementara_();
  ubahBaris_('pengguna', 'username', p.username, { sandi: acakSandi_(sandi), wajib_ganti: 'Ya' });
  catat_('spreadsheet', 'Atur ulang sandi', p.username);
  ui.alert('Sandi diatur ulang', 'Sandi sementara untuk ' + p.username + ':\n\n' + sandi, ui.ButtonSet.OK);
}

function ubahAktif() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Aktifkan atau nonaktifkan', 'Username:');
  if (username === null) return;
  const p = cariPengguna_(username);
  if (!p) return ui.alert('Username tidak ditemukan.');
  const baru = p.aktif === 'Ya' ? 'Tidak' : 'Ya';
  ubahBaris_('pengguna', 'username', p.username, { aktif: baru });
  catat_('spreadsheet', baru === 'Ya' ? 'Aktifkan pengguna' : 'Nonaktifkan pengguna', p.username);
  ui.alert(p.username + (baru === 'Ya' ? ' diaktifkan.' : ' dinonaktifkan.'));
}


// ==================== Skema.gs ====================
// BERKAS TURUNAN. Jangan diubah langsung.
// Sumber: situs/assets/js/inti/skema.js. Perbarui dengan: npm run skema-gs

const SIDIK_SKEMA = '7a7c1bce9ee5';

const SKEMA = {
 "kecamatan": {
  "tab": "Kecamatan",
  "jenis": "data",
  "kunci": [
   "kode"
  ],
  "ket": "Daftar kecamatan. Isi paling awal.",
  "kolom": [
   {
    "k": "kode",
    "judul": "Kode",
    "t": "teks",
    "wajib": true,
    "ket": "Kode wilayah, misalnya 01"
   },
   {
    "k": "nama",
    "judul": "Nama Kecamatan",
    "t": "teks",
    "wajib": true
   }
  ],
  "publik": [
   "kode",
   "nama"
  ]
 },
 "sekolah": {
  "tab": "Sekolah",
  "jenis": "data",
  "kunci": [
   "npsn"
  ],
  "ket": "Satu baris per sekolah. Sumber: Dapodik dan Referensi Data Kemendikdasmen.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "nama",
    "judul": "Nama Sekolah",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "kecamatan",
    "judul": "Kecamatan",
    "t": "teks",
    "wajib": true,
    "ket": "Harus sama dengan tab Kecamatan"
   },
   {
    "k": "desa",
    "judul": "Desa/Kelurahan",
    "t": "teks"
   },
   {
    "k": "alamat",
    "judul": "Alamat",
    "t": "teks"
   },
   {
    "k": "status",
    "judul": "Status",
    "t": "pilihan",
    "pilihan": [
     "Negeri",
     "Swasta"
    ],
    "wajib": true
   },
   {
    "k": "akreditasi",
    "judul": "Akreditasi",
    "t": "pilihan",
    "pilihan": [
     "A",
     "B",
     "C",
     "TT"
    ],
    "bawaan": "TT",
    "ket": "TT = belum terakreditasi"
   },
   {
    "k": "kepsek",
    "judul": "Kepala Sekolah",
    "t": "pilihan",
    "pilihan": [
     "Definitif",
     "Plt",
     "Kosong"
    ],
    "bawaan": "Definitif"
   },
   {
    "k": "akses",
    "judul": "Akses Jalan",
    "t": "pilihan",
    "pilihan": [
     "Biasa",
     "Sulit",
     "Sangat sulit"
    ],
    "bawaan": "Biasa"
   },
   {
    "k": "lat",
    "judul": "Lintang",
    "t": "desimal",
    "min": -11.5,
    "maks": 6.5,
    "ket": "Contoh -7.123456"
   },
   {
    "k": "lng",
    "judul": "Bujur",
    "t": "desimal",
    "min": 94,
    "maks": 142,
    "ket": "Contoh 108.123456"
   },
   {
    "k": "tahun_berdiri",
    "judul": "Tahun Berdiri",
    "t": "bulat",
    "min": 1850,
    "maks": 2100
   },
   {
    "k": "aktif",
    "judul": "Aktif",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Ya"
   }
  ],
  "publik": [
   "npsn",
   "nama",
   "kecamatan",
   "desa",
   "alamat",
   "status",
   "akreditasi",
   "akses",
   "lat",
   "lng",
   "tahun_berdiri",
   "aktif"
  ]
 },
 "murid": {
  "tab": "Murid",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Murid per kelas menurut jenis kelamin dan jumlah rombel.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "k1_l",
    "judul": "Kelas 1 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k1_p",
    "judul": "Kelas 1 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k1_rombel",
    "judul": "Kelas 1 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k2_l",
    "judul": "Kelas 2 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k2_p",
    "judul": "Kelas 2 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k2_rombel",
    "judul": "Kelas 2 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k3_l",
    "judul": "Kelas 3 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k3_p",
    "judul": "Kelas 3 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k3_rombel",
    "judul": "Kelas 3 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k4_l",
    "judul": "Kelas 4 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k4_p",
    "judul": "Kelas 4 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k4_rombel",
    "judul": "Kelas 4 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k5_l",
    "judul": "Kelas 5 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k5_p",
    "judul": "Kelas 5 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k5_rombel",
    "judul": "Kelas 5 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k6_l",
    "judul": "Kelas 6 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k6_p",
    "judul": "Kelas 6 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k6_rombel",
    "judul": "Kelas 6 Rombel",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": "*"
 },
 "khusus": {
  "tab": "Arus Murid",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "PIP, murid berkebutuhan khusus, mengulang, putus sekolah, mutasi, dan kelulusan.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "pip",
    "judul": "Penerima PIP",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "abk",
    "judul": "Murid Berkebutuhan Khusus",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "mengulang",
    "judul": "Mengulang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "putus",
    "judul": "Putus Sekolah",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pindah_masuk",
    "judul": "Pindah Masuk",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pindah_keluar",
    "judul": "Pindah Keluar",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lulus",
    "judul": "Lulus",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lanjut_smp",
    "judul": "Lanjut SMP/MTs",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": null
 },
 "guru": {
  "tab": "Guru",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Agregat per sekolah. Jangan menulis nama, NIP, atau NUPTK di tab ini.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "pns",
    "judul": "PNS",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pppk",
    "judul": "PPPK",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pppk_paruh",
    "judul": "PPPK Paruh Waktu",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "honorer",
    "judul": "Honorer/GTY",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_kelas",
    "judul": "Guru Kelas",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_pai",
    "judul": "Guru PAI",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_pjok",
    "judul": "Guru PJOK",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_lain",
    "judul": "Guru Lainnya",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "sertifikat",
    "judul": "Bersertifikat Pendidik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "s1",
    "judul": "Minimal S1/D4",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "tendik",
    "judul": "Tenaga Kependidikan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_1",
    "judul": "ASN Pensiun Tahun ke-1",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_2",
    "judul": "ASN Pensiun Tahun ke-2",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_3",
    "judul": "ASN Pensiun Tahun ke-3",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_4",
    "judul": "ASN Pensiun Tahun ke-4",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_5",
    "judul": "ASN Pensiun Tahun ke-5",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": [
   "npsn",
   "tahun",
   "pns",
   "pppk",
   "pppk_paruh",
   "honorer",
   "guru_kelas",
   "guru_pai",
   "guru_pjok",
   "guru_lain",
   "sertifikat",
   "s1",
   "tendik"
  ]
 },
 "ruang": {
  "tab": "Ruang",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Jumlah ruang menurut tingkat kerusakan.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "kelas__baik",
    "judul": "Ruang kelas Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kelas__rusak_ringan",
    "judul": "Ruang kelas Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kelas__rusak_sedang",
    "judul": "Ruang kelas Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kelas__rusak_berat",
    "judul": "Ruang kelas Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__baik",
    "judul": "Perpustakaan Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rusak_ringan",
    "judul": "Perpustakaan Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rusak_sedang",
    "judul": "Perpustakaan Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rusak_berat",
    "judul": "Perpustakaan Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__baik",
    "judul": "Ruang guru Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__rusak_ringan",
    "judul": "Ruang guru Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__rusak_sedang",
    "judul": "Ruang guru Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__rusak_berat",
    "judul": "Ruang guru Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__baik",
    "judul": "Ruang kepala sekolah Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__rusak_ringan",
    "judul": "Ruang kepala sekolah Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__rusak_sedang",
    "judul": "Ruang kepala sekolah Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__rusak_berat",
    "judul": "Ruang kepala sekolah Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__baik",
    "judul": "UKS Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__rusak_ringan",
    "judul": "UKS Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__rusak_sedang",
    "judul": "UKS Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__rusak_berat",
    "judul": "UKS Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__baik",
    "judul": "Toilet murid laki-laki Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__rusak_ringan",
    "judul": "Toilet murid laki-laki Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__rusak_sedang",
    "judul": "Toilet murid laki-laki Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__rusak_berat",
    "judul": "Toilet murid laki-laki Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__baik",
    "judul": "Toilet murid perempuan Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__rusak_ringan",
    "judul": "Toilet murid perempuan Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__rusak_sedang",
    "judul": "Toilet murid perempuan Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__rusak_berat",
    "judul": "Toilet murid perempuan Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__baik",
    "judul": "Toilet guru Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__rusak_ringan",
    "judul": "Toilet guru Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__rusak_sedang",
    "judul": "Toilet guru Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__rusak_berat",
    "judul": "Toilet guru Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__baik",
    "judul": "Tempat ibadah Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__rusak_ringan",
    "judul": "Tempat ibadah Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__rusak_sedang",
    "judul": "Tempat ibadah Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__rusak_berat",
    "judul": "Tempat ibadah Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__baik",
    "judul": "Lab komputer Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__rusak_ringan",
    "judul": "Lab komputer Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__rusak_sedang",
    "judul": "Lab komputer Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__rusak_berat",
    "judul": "Lab komputer Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__baik",
    "judul": "Rumah dinas Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__rusak_ringan",
    "judul": "Rumah dinas Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__rusak_sedang",
    "judul": "Rumah dinas Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__rusak_berat",
    "judul": "Rumah dinas Rusak berat",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": "*"
 },
 "fasilitas": {
  "tab": "Fasilitas",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Lahan, listrik, internet, air, dan perangkat.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "lahan",
    "judul": "Status Lahan",
    "t": "pilihan",
    "pilihan": [
     "Bersertifikat",
     "Belum bersertifikat",
     "Pinjam/sengketa"
    ],
    "bawaan": "Belum bersertifikat"
   },
   {
    "k": "luas_lahan",
    "judul": "Luas Lahan (m2)",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "listrik",
    "judul": "Listrik",
    "t": "pilihan",
    "pilihan": [
     "PLN",
     "Non-PLN",
     "Tidak ada"
    ],
    "bawaan": "PLN"
   },
   {
    "k": "internet",
    "judul": "Internet",
    "t": "pilihan",
    "pilihan": [
     "Baik",
     "Lemah",
     "Tidak ada"
    ],
    "bawaan": "Tidak ada"
   },
   {
    "k": "air",
    "judul": "Air Bersih",
    "t": "pilihan",
    "pilihan": [
     "Layak",
     "Tidak layak",
     "Tidak ada"
    ],
    "bawaan": "Layak"
   },
   {
    "k": "meja_kursi",
    "judul": "Meja Kursi Murid Layak (set)",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "laptop",
    "judul": "Laptop/Chromebook",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "papan_digital",
    "judul": "Papan Interaktif Digital",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "akses_difabel",
    "judul": "Akses Difabel",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Tidak"
   },
   {
    "k": "cuci_tangan",
    "judul": "Sarana Cuci Tangan",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Ya"
   }
  ],
  "publik": [
   "npsn",
   "tahun",
   "listrik",
   "internet",
   "air",
   "laptop",
   "papan_digital",
   "akses_difabel",
   "cuci_tangan"
  ]
 },
 "mutu": {
  "tab": "Mutu",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Skor Rapor Pendidikan 0 sampai 100. Kosongkan bila sekolah tidak memiliki skor.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "literasi",
    "judul": "Literasi",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "numerasi",
    "judul": "Numerasi",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "karakter",
    "judul": "Karakter",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "iklim_aman",
    "judul": "Iklim Keamanan",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "kebinekaan",
    "judul": "Iklim Kebinekaan",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "kualitas_ajar",
    "judul": "Kualitas Pembelajaran",
    "t": "desimal",
    "min": 0,
    "maks": 100
   }
  ],
  "publik": "mutu"
 },
 "bos": {
  "tab": "BOS",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Penyaluran, realisasi, tanggal laporan, dan rincian komponen dalam rupiah penuh.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun anggaran"
   },
   {
    "k": "alokasi",
    "judul": "Alokasi",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "terima_t1",
    "judul": "Terima Tahap 1",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "terima_t2",
    "judul": "Terima Tahap 2",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "realisasi_t1",
    "judul": "Realisasi Tahap 1",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "realisasi_t2",
    "judul": "Realisasi Tahap 2",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lapor_t1",
    "judul": "Tanggal Lapor Tahap 1",
    "t": "tanggal"
   },
   {
    "k": "lapor_akhir",
    "judul": "Tanggal Lapor Akhir",
    "t": "tanggal"
   },
   {
    "k": "murid_baru__rencana",
    "judul": "Rencana Penerimaan murid baru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "murid_baru__realisasi",
    "judul": "Realisasi Penerimaan murid baru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rencana",
    "judul": "Rencana Perpustakaan dan buku",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__realisasi",
    "judul": "Realisasi Perpustakaan dan buku",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pembelajaran__rencana",
    "judul": "Rencana Pembelajaran dan ekstrakurikuler",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pembelajaran__realisasi",
    "judul": "Realisasi Pembelajaran dan ekstrakurikuler",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "asesmen__rencana",
    "judul": "Rencana Asesmen dan evaluasi",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "asesmen__realisasi",
    "judul": "Realisasi Asesmen dan evaluasi",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "administrasi__rencana",
    "judul": "Rencana Administrasi kegiatan sekolah",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "administrasi__realisasi",
    "judul": "Realisasi Administrasi kegiatan sekolah",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "profesi__rencana",
    "judul": "Rencana Pengembangan profesi guru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "profesi__realisasi",
    "judul": "Realisasi Pengembangan profesi guru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "daya_jasa__rencana",
    "judul": "Rencana Langganan daya dan jasa",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "daya_jasa__realisasi",
    "judul": "Realisasi Langganan daya dan jasa",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "sarpras__rencana",
    "judul": "Rencana Pemeliharaan sarpras",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "sarpras__realisasi",
    "judul": "Realisasi Pemeliharaan sarpras",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "multimedia__rencana",
    "judul": "Rencana Alat multimedia pembelajaran",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "multimedia__realisasi",
    "judul": "Realisasi Alat multimedia pembelajaran",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "honor__rencana",
    "judul": "Rencana Pembayaran honor",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "honor__realisasi",
    "judul": "Realisasi Pembayaran honor",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": [
   "npsn",
   "tahun",
   "alokasi",
   "terima_t1",
   "terima_t2",
   "realisasi_t1",
   "realisasi_t2"
  ]
 },
 "penduduk": {
  "tab": "Penduduk",
  "jenis": "data",
  "kunci": [
   "kecamatan",
   "tahun"
  ],
  "ket": "Per kecamatan. Sumber: Disdukcapil atau BPS.",
  "kolom": [
   {
    "k": "kecamatan",
    "judul": "Kecamatan",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "usia_5",
    "judul": "Usia 5",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "usia_6",
    "judul": "Usia 6",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "usia_7_12",
    "judul": "Usia 7-12",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ats_7_12",
    "judul": "Anak Tidak Sekolah 7-12",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": "*"
 },
 "program": {
  "tab": "Program",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun",
   "nama"
  ],
  "ket": "Paket rehabilitasi, ruang kelas baru, sanitasi, dan bantuan lain.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun anggaran"
   },
   {
    "k": "nama",
    "judul": "Nama Paket",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "jenis",
    "judul": "Jenis",
    "t": "pilihan",
    "pilihan": [
     "Rehabilitasi ruang kelas",
     "Ruang kelas baru",
     "Toilet dan sanitasi",
     "Perpustakaan",
     "Peralatan TIK",
     "Lainnya"
    ],
    "bawaan": "Lainnya"
   },
   {
    "k": "sumber",
    "judul": "Sumber Dana",
    "t": "pilihan",
    "pilihan": [
     "APBD",
     "DAK Fisik",
     "APBN",
     "CSR/Lainnya"
    ],
    "bawaan": "APBD"
   },
   {
    "k": "pagu",
    "judul": "Pagu",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "fisik",
    "judul": "Progres Fisik (%)",
    "t": "bulat",
    "min": 0,
    "maks": 100
   },
   {
    "k": "keuangan",
    "judul": "Progres Keuangan (%)",
    "t": "bulat",
    "min": 0,
    "maks": 100
   },
   {
    "k": "mulai",
    "judul": "Mulai",
    "t": "tanggal",
    "wajib": true
   },
   {
    "k": "selesai",
    "judul": "Selesai",
    "t": "tanggal",
    "wajib": true
   },
   {
    "k": "keterangan",
    "judul": "Keterangan",
    "t": "teks"
   }
  ],
  "publik": null
 },
 "target": {
  "tab": "Target",
  "jenis": "data",
  "kunci": [
   "kode",
   "tahun"
  ],
  "ket": "Target Renstra/RPJMD per indikator per tahun.",
  "kolom": [
   {
    "k": "kode",
    "judul": "Kode Indikator",
    "t": "pilihan",
    "pilihan": [
     "aps",
     "kelas_layak",
     "sertifikat",
     "literasi",
     "numerasi",
     "serapan",
     "patuh_bos",
     "akreditasi"
    ],
    "wajib": true
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "nilai",
    "judul": "Target",
    "t": "desimal",
    "wajib": true,
    "min": 0,
    "maks": 100
   }
  ],
  "publik": null
 },
 "pengumuman": {
  "tab": "Pengumuman",
  "jenis": "data",
  "kunci": [
   "kode"
  ],
  "ket": "Tampil di portal publik bila Terbit = Ya.",
  "kolom": [
   {
    "k": "kode",
    "judul": "Kode",
    "t": "teks",
    "wajib": true,
    "ket": "Huruf kecil dan tanda hubung, misalnya jadwal-spmb-2027"
   },
   {
    "k": "tanggal",
    "judul": "Tanggal",
    "t": "tanggal",
    "wajib": true
   },
   {
    "k": "kategori",
    "judul": "Kategori",
    "t": "pilihan",
    "pilihan": [
     "Informasi",
     "Edaran",
     "Jadwal",
     "Data"
    ],
    "bawaan": "Informasi"
   },
   {
    "k": "judul",
    "judul": "Judul",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "ringkasan",
    "judul": "Ringkasan",
    "t": "teks"
   },
   {
    "k": "isi",
    "judul": "Isi",
    "t": "teks",
    "wajib": true,
    "ket": "Pisahkan paragraf dengan baris kosong (Alt+Enter dua kali)"
   },
   {
    "k": "tautan",
    "judul": "Tautan Lampiran",
    "t": "teks",
    "ket": "https://..."
   },
   {
    "k": "terbit",
    "judul": "Terbit",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Ya"
   }
  ],
  "publik": "pengumuman"
 },
 "pengaturan": {
  "tab": "Pengaturan",
  "jenis": "sistem",
  "kunci": [
   "kunci"
  ],
  "ket": "Identitas dinas dan ambang penilaian.",
  "kolom": [
   {
    "k": "kunci",
    "judul": "Kunci",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "nilai",
    "judul": "Nilai",
    "t": "teks"
   },
   {
    "k": "keterangan",
    "judul": "Keterangan",
    "t": "teks"
   }
  ],
  "publik": [
   "kunci",
   "nilai"
  ]
 },
 "tindak_lanjut": {
  "tab": "Tindak Lanjut",
  "jenis": "sistem",
  "kunci": [
   "id"
  ],
  "ket": "Diisi dari dashboard. Boleh dibaca di sini, sebaiknya tidak diubah manual.",
  "kolom": [
   {
    "k": "id",
    "judul": "ID",
    "t": "teks"
   },
   {
    "k": "judul",
    "judul": "Judul",
    "t": "teks"
   },
   {
    "k": "bidang",
    "judul": "Bidang",
    "t": "teks"
   },
   {
    "k": "prioritas",
    "judul": "Prioritas",
    "t": "teks"
   },
   {
    "k": "status",
    "judul": "Status",
    "t": "teks"
   },
   {
    "k": "penanggung",
    "judul": "Penanggung Jawab",
    "t": "teks"
   },
   {
    "k": "tenggat",
    "judul": "Tenggat",
    "t": "teks"
   },
   {
    "k": "uraian",
    "judul": "Uraian",
    "t": "teks"
   },
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks"
   },
   {
    "k": "kecamatan",
    "judul": "Kecamatan",
    "t": "teks"
   },
   {
    "k": "dibuat_oleh",
    "judul": "Dibuat Oleh",
    "t": "teks"
   },
   {
    "k": "dibuat_pada",
    "judul": "Dibuat Pada",
    "t": "teks"
   },
   {
    "k": "selesai_pada",
    "judul": "Selesai Pada",
    "t": "teks"
   },
   {
    "k": "catatan",
    "judul": "Catatan (JSON)",
    "t": "teks"
   }
  ],
  "publik": null
 },
 "pengguna": {
  "tab": "Pengguna",
  "jenis": "rahasia",
  "kunci": [
   "username"
  ],
  "ket": "Kelola lewat menu Papan Data SD > Pengguna. Jangan mengetik sandi di sini.",
  "kolom": [
   {
    "k": "username",
    "judul": "Username",
    "t": "teks"
   },
   {
    "k": "nama",
    "judul": "Nama",
    "t": "teks"
   },
   {
    "k": "peran",
    "judul": "Peran",
    "t": "teks"
   },
   {
    "k": "sandi",
    "judul": "Sandi (teracak)",
    "t": "teks"
   },
   {
    "k": "wajib_ganti",
    "judul": "Wajib Ganti",
    "t": "teks"
   },
   {
    "k": "aktif",
    "judul": "Aktif",
    "t": "teks"
   },
   {
    "k": "masuk_akhir",
    "judul": "Masuk Terakhir",
    "t": "teks"
   },
   {
    "k": "lingkup",
    "judul": "Lingkup Tugas",
    "t": "teks"
   },
   {
    "k": "wilayah",
    "judul": "Wilayah Binaan",
    "t": "teks"
   }
  ],
  "publik": null
 },
 "catatan": {
  "tab": "Log",
  "jenis": "rahasia",
  "kunci": [
   "pada"
  ],
  "ket": "Jejak aktivitas. Terisi otomatis.",
  "kolom": [
   {
    "k": "pada",
    "judul": "Waktu",
    "t": "teks"
   },
   {
    "k": "oleh",
    "judul": "Pengguna",
    "t": "teks"
   },
   {
    "k": "aksi",
    "judul": "Aksi",
    "t": "teks"
   },
   {
    "k": "rincian",
    "judul": "Rincian",
    "t": "teks"
   }
  ],
  "publik": null
 }
};

const PILIHAN_TL = {
 "bidang": [
  "Kelembagaan",
  "Murid",
  "Guru",
  "Sarpras",
  "BOS",
  "Mutu",
  "Data"
 ],
 "prioritas": [
  "Tinggi",
  "Sedang",
  "Rendah"
 ],
 "status": [
  "Baru",
  "Dikerjakan",
  "Tertunda",
  "Selesai"
 ]
};

const PENGATURAN_BAWAAN = [
 [
  "profil.nama_daerah",
  "Kabupaten Contoh",
  ""
 ],
 [
  "profil.nama_dinas",
  "Dinas Pendidikan Kabupaten Contoh",
  ""
 ],
 [
  "profil.nama_bidang",
  "Bidang Pembinaan Sekolah Dasar",
  ""
 ],
 [
  "profil.nama_portal",
  "Papan Data SD",
  ""
 ],
 [
  "profil.alamat",
  "Alamat kantor dinas belum diisi",
  ""
 ],
 [
  "profil.kontak",
  "Kontak belum diisi",
  ""
 ],
 [
  "profil.ibu_kota",
  "Contoh",
  ""
 ],
 [
  "profil.nama_kadis",
  "Nama Kepala Dinas",
  ""
 ],
 [
  "profil.nip_kadis",
  "",
  ""
 ],
 [
  "profil.nama_kabid",
  "Nama Kepala Bidang",
  ""
 ],
 [
  "profil.nip_kabid",
  "",
  ""
 ],
 [
  "profil.mutu_publik",
  "Tidak",
  ""
 ],
 [
  "profil.bos_publik",
  "Ya",
  ""
 ],
 [
  "profil.tautan_spreadsheet",
  "",
  ""
 ],
 [
  "profil.simulasi",
  "Tidak",
  ""
 ],
 [
  "acuan.murid_per_rombel",
  "28",
  "Murid maksimal per rombel (murid). Kepmendikdasmen 14/2026, Tabel 1 (kondisi normal)"
 ],
 [
  "acuan.rombel_maks",
  "24",
  "Rombel maksimal per SD (rombel). Kepmendikdasmen 14/2026, Tabel 2 (kondisi normal)"
 ],
 [
  "acuan.sekolah_kecil",
  "60",
  "Batas sekolah kecil (murid). Asumsi dinas, sesuaikan dengan kebijakan daerah"
 ],
 [
  "acuan.jp_pai",
  "4",
  "Beban PAI per rombel (JP/minggu). Asumsi dinas, sesuaikan dengan struktur kurikulum"
 ],
 [
  "acuan.jp_pjok",
  "4",
  "Beban PJOK per rombel (JP/minggu). Asumsi dinas, sesuaikan dengan struktur kurikulum"
 ],
 [
  "acuan.jp_wajib",
  "24",
  "Beban mengajar minimal guru (JP/minggu). PP 74/2008 jo. PP 19/2017 (24 jam tatap muka), cocokkan dengan aturan terbaru"
 ],
 [
  "acuan.toilet_l",
  "60",
  "Murid laki-laki per toilet layak (murid). Permendiknas 24/2007, dipakai sebagai acuan praktis"
 ],
 [
  "acuan.toilet_p",
  "50",
  "Murid perempuan per toilet layak (murid). Permendiknas 24/2007, dipakai sebagai acuan praktis"
 ],
 [
  "acuan.biaya_rb",
  "185000000",
  "Biaya rehabilitasi per ruang rusak berat (Rp). Asumsi dinas, ganti dengan standar harga daerah"
 ],
 [
  "acuan.biaya_rs",
  "105000000",
  "Biaya rehabilitasi per ruang rusak sedang (Rp). Asumsi dinas, ganti dengan standar harga daerah"
 ],
 [
  "acuan.biaya_rkb",
  "265000000",
  "Biaya per ruang kelas baru (Rp). Asumsi dinas, ganti dengan standar harga daerah"
 ],
 [
  "acuan.bos_buku_min",
  "10",
  "Porsi minimal penyediaan buku (%). Permendikdasmen 8/2026 Pasal 42 ayat (2)"
 ],
 [
  "acuan.bos_sarpras_maks",
  "20",
  "Porsi maksimal pemeliharaan sarpras (%). Permendikdasmen 8/2026 Pasal 42 ayat (3)"
 ],
 [
  "acuan.bos_honor_negeri",
  "20",
  "Porsi maksimal honor, sekolah negeri (%). Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf a"
 ],
 [
  "acuan.bos_honor_swasta",
  "40",
  "Porsi maksimal honor, sekolah masyarakat (%). Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf b"
 ],
 [
  "acuan.bos_serap_t1",
  "50",
  "Realisasi tahap I minimal untuk syarat tahap II (%). Permendikdasmen 8/2026 Pasal 58 ayat (2)"
 ],
 [
  "acuan.mutu_baik",
  "70",
  "Skor literasi/numerasi kategori baik (skor). Ambang kerja dinas, cocokkan dengan Rapor Pendidikan"
 ],
 [
  "acuan.mutu_kurang",
  "40",
  "Skor literasi/numerasi kategori kurang (di bawah) (skor). Ambang kerja dinas, cocokkan dengan Rapor Pendidikan"
 ],
 [
  "acuan.jarak_gabung",
  "3",
  "Jarak maksimal antarsekolah untuk kajian penggabungan (km). Asumsi dinas, jarak garis lurus"
 ]
];

// ---- Aturan validasi, salinan dari situs/assets/js/inti/validasi.js ----
// Aturan isian data. Satu sumber untuk layar input, unggah Excel, dan Apps Script:
// `npm run skema-gs` menyalin berkas ini apa adanya (tanpa kata export) ke Skema.gs.
// Karena itu ditulis tanpa import dan tanpa fitur yang tidak ada di Apps Script.

function rapiTeks(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }

// Angka boleh angka atau teks gaya Indonesia: 1.234.567 atau 12,5 atau Rp 1.000.
function bacaAngka(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).trim().replace(/^Rp\s*/i, '').replace(/\s/g, '');
  if (s === '') return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

function duaDigit(n) { return (n < 10 ? '0' : '') + n; }
function isoTanggal(d) { return d.getFullYear() + '-' + duaDigit(d.getMonth() + 1) + '-' + duaDigit(d.getDate()); }

// Mengubah isi sel mentah menjadi nilai baku menurut jenis kolom.
// Hasil null berarti kosong. Hasil NaN berarti tidak terbaca (dilaporkan oleh periksaBaris).
function nilaiSel(v, k) {
  if (v === null || v === undefined) v = '';
  if (k.t === 'bulat' || k.t === 'desimal') return v === '' ? null : bacaAngka(v);
  if (k.t === 'tanggal') {
    if (v === '') return '';
    if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? 'tidak sah' : isoTanggal(v);
    // Excel menyimpan tanggal sebagai nomor hari sejak 30 Desember 1899.
    if (typeof v === 'number') return v > 20000 && v < 80000 ? isoTanggal(new Date(Math.round((v - 25569) * 86400000) + new Date().getTimezoneOffset() * 60000)) : 'tidak sah';
    let s = String(v).trim();
    const m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (m) s = m[3] + '-' + duaDigit(Number(m[2])) + '-' + duaDigit(Number(m[1]));
    const t = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!t) return s;
    const d = new Date(Number(t[1]), Number(t[2]) - 1, Number(t[3]));
    return d.getMonth() === Number(t[2]) - 1 && d.getDate() === Number(t[3]) ? s : 'tidak sah';
  }
  let s = String(v).trim();
  if (k.k === 'npsn' && /^\d{1,8}$/.test(s)) s = ('00000000' + s).slice(-8);
  if (k.t === 'pilihan') {
    if (s === '') return k.bawaan || '';
    for (let i = 0; i < k.pilihan.length; i += 1) if (rapiTeks(k.pilihan[i]) === rapiTeks(s)) return k.pilihan[i];
  }
  return s;
}

function bakukanBaris(s, mentah) {
  const o = {};
  s.kolom.forEach(function (k) { o[k.k] = nilaiSel(mentah[k.k], k); });
  return o;
}

function kunciBaris(s, o) {
  return s.kunci.map(function (k) { return rapiTeks(o[k]); }).join('|');
}

// rujukan: { npsn: {npsn: true}, kecamatan: {nama: true} } atau null untuk melewati cek rujukan.
function periksaBaris(nama, s, o, rujukan) {
  const g = [];
  s.kolom.forEach(function (k) {
    const v = o[k.k];
    const kosong = v === '' || v === null || v === undefined;
    if (k.wajib && kosong) g.push(k.judul + ' wajib diisi');
    if (kosong) return;
    if (typeof v === 'number' && isNaN(v)) { g.push(k.judul + ' bukan angka'); return; }
    if (k.t === 'bulat' && Math.floor(v) !== v) g.push(k.judul + ' harus bilangan bulat');
    if (k.min !== undefined && typeof v === 'number' && v < k.min) g.push(k.judul + ' minimal ' + k.min);
    if (k.maks !== undefined && typeof v === 'number' && v > k.maks) g.push(k.judul + ' maksimal ' + k.maks);
    if (k.t === 'pilihan' && k.pilihan.indexOf(v) < 0) g.push(k.judul + ' harus salah satu dari: ' + k.pilihan.join(', '));
    if (k.t === 'tanggal' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) g.push(k.judul + ' bukan tanggal yang sah (contoh 31/07/2026)');
    if (k.t === 'teks' && String(v).length > 5000) g.push(k.judul + ' terlalu panjang');
  });
  if (o.npsn !== undefined && o.npsn !== '' && !/^\d{8}$/.test(o.npsn)) g.push('NPSN harus 8 angka');
  else if (rujukan && o.npsn !== undefined && nama !== 'sekolah' && !rujukan.npsn[o.npsn]) g.push('NPSN ' + o.npsn + ' belum terdaftar di tab Sekolah');
  if (rujukan && o.kecamatan !== undefined && o.kecamatan !== '' && !rujukan.kecamatan[o.kecamatan]) g.push('Kecamatan "' + o.kecamatan + '" belum terdaftar');
  if (g.length) return g;
  if (nama === 'guru') {
    const a = o.pns + o.pppk + o.pppk_paruh + o.honorer, c = o.guru_kelas + o.guru_pai + o.guru_pjok + o.guru_lain;
    if (a !== c) g.push('Jumlah guru menurut status (' + a + ') berbeda dengan menurut tugas (' + c + ')');
    if (o.sertifikat > a) g.push('Guru bersertifikat melebihi jumlah guru');
    if (o.s1 > a) g.push('Guru S1/D4 melebihi jumlah guru');
  }
  if (nama === 'khusus' && o.lanjut_smp > o.lulus) g.push('Lanjut SMP/MTs melebihi jumlah lulus');
  if (nama === 'bos' && o.realisasi_t1 + o.realisasi_t2 > o.terima_t1 + o.terima_t2) g.push('Realisasi melebihi dana yang diterima');
  if (nama === 'penduduk' && o.ats_7_12 > o.usia_7_12) g.push('Anak tidak sekolah melebihi penduduk usia 7-12');
  if (nama === 'program' && o.mulai && o.selesai && o.mulai > o.selesai) g.push('Tanggal selesai mendahului tanggal mulai');
  return g;
}

// ---- Lingkup tugas akun, salinan dari situs/assets/js/inti/lingkup.js ----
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
var LINGKUP = {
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
var TABEL_DASAR = ['kecamatan', 'sekolah', 'murid', 'pengaturan', 'tindak_lanjut'];

function rapiLingkup(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }
function adaDi(daftar, x) { return daftar === '*' || daftar.indexOf(x) >= 0; }

// "Robatal, Omben" menjadi ['Robatal', 'Omben'].
function daftarWilayah(teks) {
  var w = Array.isArray(teks) ? teks : String(teks === null || teks === undefined ? '' : teks).split(/[,;\n]/);
  return w.map(function (x) { return String(x).trim(); }).filter(Boolean);
}

// Aturan yang berlaku untuk satu akun { peran, lingkup, wilayah }.
// null berarti tanpa batas: admin, atau akun tanpa lingkup dan tanpa wilayah.
function aturanLingkup(p) {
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

function bolehTabel(a, nama) { return !a || TABEL_DASAR.indexOf(nama) >= 0 || adaDi(a.tabel, nama); }
function bolehTulis(a, nama) { return !a || adaDi(a.tulis, nama); }
// sub: nama subhalaman simulasi atau jenis laporan, bila ada.
function bolehHalaman(a, kunci, sub) {
  if (!a) return true;
  if (!adaDi(a.halaman, kunci)) return false;
  if (sub && kunci === 'simulasi') return adaDi(a.simulasi, sub);
  if (sub && kunci === 'laporan') return adaDi(a.laporan, sub);
  return true;
}

// NPSN sekolah di wilayah binaan, dari daftar objek sekolah. null bila tanpa batas wilayah.
function npsnWilayah(a, sekolah) {
  if (!a || !a.wilayah.length) return null;
  var hasil = {};
  sekolah.forEach(function (s) { if (a.wilayah.indexOf(rapiLingkup(s.kecamatan)) >= 0) hasil[String(s.npsn)] = true; });
  return hasil;
}

// Tindak lanjut terlihat bila bidangnya termasuk lingkup (atau ditugaskan ke lingkup ini)
// dan, untuk akun berwilayah, sekolah atau kecamatannya ada di wilayah binaan.
// Tindak lanjut tingkat kabupaten (tanpa sekolah dan kecamatan) terlihat oleh semua yang sebidang.
function bolehTl(a, t, npsnBoleh) {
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
function saringLingkup(tabel, a) {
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
function periksaLingkup(a, modul, o, npsnBoleh, npsnSemua) {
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
function halamanAwal(p) {
  var a = aturanLingkup(p);
  if (a && a.nama) return a.awal || 'akun/';
  return p && p.peran === 'pimpinan' ? 'dasbor/pimpinan/' : 'dasbor/';
}
