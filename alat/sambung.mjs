// Memeriksa Apps Script yang sudah dipasang, lalu menyimpan alamatnya ke konfigurasi situs.
//   node alat/sambung.mjs https://script.google.com/macros/s/..../exec
// Pemeriksa tidak pernah mengirim sandi. Satu percobaan masuk memakai username acak
// yang tidak ada, hanya untuk memastikan server menolaknya dan mengukur lamanya.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { sidikSkema } from './buat-skema-gs.mjs';
import { periksaPublik } from './siapkan-terbit.mjs';

export const alamatSah = (u) => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u);

export async function periksaSambungan(url, { ambil = fetch, lapor = console.log } = {}) {
  const baca = async (o, q = '') => {
    const r = await ambil(url + q, { ...o, redirect: 'follow', signal: AbortSignal.timeout(90000) });
    const t = await r.text();
    try { return JSON.parse(t); } catch { throw new Error('Jawaban bukan data. Biasanya karena akses deployment bukan "Siapa saja", atau alamatnya bukan yang berakhiran /exec.'); }
  };
  const kirim = (o) => baca({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) });

  const c = await baca({}, '?aksi=cek');
  if (c.kode === 'BELUM_SIAP') throw new Error('Menu Papan Data SD > 1. Siapkan semua tab belum dijalankan di spreadsheet.');
  if (!c.ok) throw new Error(`Apps Script menjawab galat: ${c.pesan}`);
  if (!c.isi.siap) throw new Error('Ada tab yang belum dibuat. Jalankan menu Papan Data SD > 1. Siapkan semua tab.');
  if (c.isi.sidik !== sidikSkema()) throw new Error('Kode di Apps Script bukan versi terbaru. Tempel ulang apps-script/siap-tempel/Kode.gs, lalu Kelola deployment > pensil > Versi baru.');
  lapor('✔ Apps Script terpasang dan spreadsheet terbaca');

  for (const aksi of ['data', 'tlSimpan', 'tlHapus', 'pengaturan', 'gantiSandi']) {
    const r = await kirim({ aksi });
    if (r.ok || r.kode !== 'SESI') throw new Error(`BAHAYA: aksi "${aksi}" tidak meminta login. Jangan isi data asli sebelum diperbaiki.`);
  }
  lapor('✔ Semua data tertutup tanpa login');

  const mulai = Date.now();
  const m = await kirim({ aksi: 'masuk', username: `uji-${randomUUID().slice(0, 8)}`, sandi: randomUUID() });
  if (m.kode !== 'MASUK') throw new Error(`Pemeriksaan login menjawab tidak semestinya: ${m.pesan ?? 'diterima'}`);
  const detik = (Date.now() - mulai) / 1000;
  lapor(`✔ Login menolak akun yang tidak dikenal (${detik.toFixed(1)} detik)`);
  if (detik > 8) lapor('! Login tergolong lambat. Kecilkan PUTARAN_SANDI di Akun.gs sebelum membuat pengguna.');

  const p = await baca({}, '?aksi=publik');
  try {
    periksaPublik(p);
    lapor(`✔ Cuplikan publik aman, ${p.isi.tabel.sekolah.baris.length} sekolah`);
  } catch (g) {
    if (!/kosong/.test(g.message)) throw g;
    lapor('! Tab Sekolah atau Murid masih kosong. Sambungan sudah benar, portal terbit setelah datanya diisi.');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const url = (process.argv[2] ?? '').trim();
  if (!alamatSah(url)) {
    console.log('Tulis alamat aplikasi web Apps Script, contoh:\n  node alat/sambung.mjs https://script.google.com/macros/s/XXXXXXXX/exec');
    process.exit(1);
  }
  try {
    await periksaSambungan(url);
    const f = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'situs/konfigurasi.js');
    writeFileSync(f, readFileSync(f, 'utf8').replace(/apiUrl: '[^']*'/, `apiUrl: '${url}'`));
    console.log('✔ Alamat disimpan di situs/konfigurasi.js');
  } catch (g) {
    console.log(`✖ ${g.message}\nAlamat belum disimpan.`);
    process.exit(1);
  }
}
