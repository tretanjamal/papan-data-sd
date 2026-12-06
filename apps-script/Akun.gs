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
