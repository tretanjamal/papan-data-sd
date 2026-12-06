// Membuat berkas index.html tiap halaman dari satu daftar supaya kepala HTML
// (CSP, tema, gaya) selalu seragam. Jalankan ulang hanya bila daftar ini berubah.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITUS = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'situs');
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://script.google.com https://script.googleusercontent.com; object-src 'none'; base-uri 'none'; form-action 'self'";

// [folder, skrip, judul, gaya, boleh diindeks mesin pencari]
const HALAMAN = [
  ['', 'beranda', 'Papan Data Sekolah Dasar', 'portal', true],
  ['sekolah', 'sekolah', 'Data sekolah', 'portal', true],
  ['sekolah/profil', 'sekolah-profil', 'Profil sekolah', 'portal', true],
  ['statistik', 'statistik', 'Statistik', 'portal', true],
  ['peta', 'peta', 'Peta sekolah', 'portal', true],
  ['pengumuman', 'pengumuman', 'Pengumuman', 'portal', true],
  ['data-terbuka', 'data-terbuka', 'Data terbuka', 'portal', true],
  ['tentang', 'tentang', 'Tentang data', 'portal', true],
  ['masuk', 'masuk', 'Masuk', 'portal', false],
  ['akun', 'akun', 'Ganti sandi', 'portal', false],
  ['layar', 'layar', 'Layar TV', 'layar', false],
  ['dasbor', 'dasbor/ringkasan', 'Ringkasan', 'dasbor', false],
  ['dasbor/kelembagaan', 'dasbor/kelembagaan', 'Kelembagaan', 'dasbor', false],
  ['dasbor/murid', 'dasbor/murid', 'Murid', 'dasbor', false],
  ['dasbor/guru', 'dasbor/guru', 'Guru dan tendik', 'dasbor', false],
  ['dasbor/sarpras', 'dasbor/sarpras', 'Sarana prasarana', 'dasbor', false],
  ['dasbor/bos', 'dasbor/bos', 'Dana BOS', 'dasbor', false],
  ['dasbor/mutu', 'dasbor/mutu', 'Mutu hasil belajar', 'dasbor', false],
  ['dasbor/sekolah', 'dasbor/sekolah', 'Profil sekolah', 'dasbor', false],
  ['dasbor/peta', 'dasbor/peta', 'Peta', 'dasbor', false],
  ['dasbor/banding', 'dasbor/banding', 'Bandingkan', 'dasbor', false],
  ['dasbor/program', 'dasbor/program', 'Program fisik', 'dasbor', false],
  ['dasbor/prioritas', 'dasbor/prioritas', 'Prioritas intervensi', 'dasbor', false],
  ['dasbor/simulasi/rehabilitasi', 'dasbor/simulasi-rehabilitasi', 'Simulasi rehabilitasi', 'dasbor', false],
  ['dasbor/simulasi/guru', 'dasbor/simulasi-guru', 'Simulasi pemerataan guru', 'dasbor', false],
  ['dasbor/simulasi/penggabungan', 'dasbor/simulasi-penggabungan', 'Simulasi penggabungan', 'dasbor', false],
  ['dasbor/simulasi/proyeksi', 'dasbor/simulasi-proyeksi', 'Proyeksi murid', 'dasbor', false],
  ['dasbor/tindak-lanjut', 'dasbor/tindak-lanjut', 'Tindak lanjut', 'dasbor', false],
  ['dasbor/laporan', 'dasbor/laporan', 'Laporan', 'dasbor', false, ['cetak']],
  ['dasbor/pimpinan', 'dasbor/pimpinan', 'Sekilas untuk pimpinan', 'dasbor', false],
  ['dasbor/input', 'dasbor/input', 'Input data', 'dasbor', false],
  ['dasbor/kualitas', 'dasbor/kualitas', 'Kualitas data', 'dasbor', false],
  ['dasbor/pengaturan', 'dasbor/pengaturan', 'Pengaturan', 'dasbor', false],
];

const kepala = (akar, judul, gaya, indeks) => `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
${indeks ? '<meta name="description" content="Portal data sekolah dasar: sekolah, murid, guru, sarana prasarana, dan dana BOS.">' : '<meta name="robots" content="noindex, nofollow">'}
<meta name="theme-color" content="#17453b">
<title>${judul}</title>
<link rel="icon" href="${akar}assets/img/logo.svg" type="image/svg+xml">
${gaya.map((g) => `<link rel="stylesheet" href="${akar}assets/css/${g}.css">`).join('\n')}
<script src="${akar}assets/js/inti/tema.js"></script>`;

for (const [folder, skrip, judul, gaya, indeks, tambahan = []] of HALAMAN) {
  const akar = folder ? '../'.repeat(folder.split('/').length) : './';
  const dir = resolve(SITUS, folder);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'index.html'), `${kepala(akar, judul, ['dasar', 'grafik', gaya, ...tambahan], indeks)}
<script type="module" src="${akar}assets/js/halaman/${skrip}.js"></script>
</head>
<body>
<noscript>Situs ini memerlukan JavaScript untuk menampilkan data. Aktifkan JavaScript di peramban Anda lalu muat ulang halaman.</noscript>
<div id="kerangka"></div>
</body>
</html>
`);
}

// 404 disajikan GitHub Pages dari alamat mana pun, jadi gayanya disisipkan langsung.
writeFileSync(resolve(SITUS, '404.html'), `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Halaman tidak ditemukan</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#17453b;color:#f3f7f1;font:400 17px/1.5 'Segoe UI',system-ui,sans-serif;padding:24px}h1{font-size:34px;margin:0 0 8px}p{margin:0 0 18px;color:#b9cec4;max-width:46ch}button{font:inherit;font-weight:600;background:#f2b705;border:0;border-radius:6px;padding:11px 18px;cursor:pointer}</style></head>
<body><main><h1>Halaman tidak ditemukan</h1><p>Alamat ini tidak ada di situs. Mungkin tautannya sudah berubah atau salah ketik.</p><button type="button" onclick="history.length>1?history.back():location.assign('/')">Kembali</button></main></body></html>
`);
writeFileSync(resolve(SITUS, 'robots.txt'), 'User-agent: *\nDisallow: /dasbor/\nDisallow: /masuk/\nDisallow: /akun/\n');
writeFileSync(resolve(SITUS, '.nojekyll'), '');
console.log(`${HALAMAN.length} halaman dibuat`);
