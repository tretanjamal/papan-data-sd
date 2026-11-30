// Menyiapkan folder _terbit untuk GitHub Pages. Dijalankan oleh GitHub Actions.
// Mode sungguhan: mengambil cuplikan publik dari Apps Script, memeriksanya, lalu
// membuang berkas simulasi. Bila pengambilan gagal, proses berhenti sehingga situs
// yang sudah terbit tidak tergantikan oleh situs kosong.
import { cpSync, rmSync, writeFileSync, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KELUAR = resolve(AKAR, '_terbit');
const { default: konfigurasi } = await import('../situs/konfigurasi.js');

const TERLARANG = ['khusus', 'program', 'target', 'tindak_lanjut', 'pengguna', 'catatan'];

export function periksaPublik(j) {
  if (!j?.ok) throw new Error(`Apps Script menjawab galat: ${j?.pesan ?? 'format tidak dikenal'}`);
  const t = j.isi?.tabel;
  if (!t?.sekolah?.baris?.length) throw new Error('Tab Sekolah kosong. Situs lama dipertahankan.');
  if (!t.murid?.baris?.length) throw new Error('Tab Murid kosong. Situs lama dipertahankan.');
  const bocor = TERLARANG.filter((n) => t[n]);
  if (bocor.length) throw new Error(`Cuplikan memuat tabel tertutup: ${bocor.join(', ')}. Periksa apakah Apps Script sudah versi terbaru.`);
  if (t.pengaturan?.baris?.some((b) => /^profil[.](nip_|tautan_)/.test(b[0]))) throw new Error('Cuplikan memuat pengaturan tertutup.');
  return j.isi;
}

async function ambil(url) {
  let akhir;
  for (let i = 1; i <= 3; i += 1) {
    try {
      const r = await fetch(`${url}?aksi=publik`, { redirect: 'follow', signal: AbortSignal.timeout(90000) });
      return await r.json();
    } catch (g) {
      akhir = g;
      console.log(`Percobaan ${i} gagal: ${g.message}`);
      await new Promise((ya) => setTimeout(ya, 5000 * i));
    }
  }
  throw akhir;
}

const semuaHtml = (d) => readdirSync(d).flatMap((n) => { const p = resolve(d, n); return statSync(p).isDirectory() ? semuaHtml(p) : n === 'index.html' ? [p] : []; });

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  rmSync(KELUAR, { recursive: true, force: true });
  cpSync(resolve(AKAR, 'situs'), KELUAR, { recursive: true });
  if (konfigurasi.apiUrl) {
    const isi = periksaPublik(await ambil(konfigurasi.apiUrl));
    writeFileSync(resolve(KELUAR, 'data/publik.json'), JSON.stringify(isi));
    for (const n of ['simulasi.json', 'publik-simulasi.json']) rmSync(resolve(KELUAR, 'data', n), { force: true });
    console.log(`Cuplikan publik: ${isi.tabel.sekolah.baris.length} sekolah, data per ${isi.dibuat}`);
  } else console.log('apiUrl kosong: situs terbit dalam mode simulasi.');

  // Gambar pratinjau tautan (WhatsApp, Facebook) memerlukan alamat lengkap.
  const alamat = process.env.ALAMAT_SITUS?.replace(/\/?$/, '/');
  if (alamat && existsSync(resolve(KELUAR, 'assets/img/bagikan.png'))) {
    for (const f of semuaHtml(KELUAR)) {
      const s = readFileSync(f, 'utf8');
      if (s.includes('noindex')) continue;
      const judul = s.match(/<title>(.*?)<\/title>/)?.[1] ?? '';
      const letak = relative(KELUAR, dirname(f)).replaceAll('\\', '/');
      writeFileSync(f, s.replace('</title>', `</title>\n<meta property="og:type" content="website">\n<meta property="og:title" content="${judul}">\n<meta property="og:url" content="${alamat}${letak ? `${letak}/` : ''}">\n<meta property="og:image" content="${alamat}assets/img/bagikan.png">\n<meta name="twitter:card" content="summary_large_image">`));
    }
  }
}
