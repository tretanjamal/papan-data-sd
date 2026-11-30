// Server pratinjau lokal. Hanya untuk pengembangan; situs sebenarnya disajikan GitHub Pages.
// Menyajikan situs di bawah awalan /papan-data-sd/ bila dijalankan dengan --awalan,
// meniru alamat proyek GitHub Pages.
// Dengan --tiruan, situs berjalan dalam mode sungguhan melawan Apps Script tiruan
// berisi data simulasi. Sandi sementara akun uji ditulis ke terminal.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITUS = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'situs');
const PORT = Number(process.env.PORT || 4173);
const AWALAN = process.argv.includes('--awalan') ? '/papan-data-sd' : '';
const TIPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.geojson': 'application/geo+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };

let gas = null;
if (process.argv.includes('--tiruan')) {
  const { buatGas } = await import('../tests/tiruan-gas.mjs');
  gas = buatGas();
  gas.isi(JSON.parse(await readFile(resolve(SITUS, 'data/simulasi.json'), 'utf8')).tabel);
  for (const p of ['admin', 'pimpinan', 'operator']) console.log(`Akun uji ${p}: sandi sementara ${gas.tambahPengguna(p, `Uji ${p}`, p)}`);
}
const badan = (req) => new Promise((ya) => { let t = ''; req.on('data', (c) => { t += c; }); req.on('end', () => ya(t)); });

createServer(async (req, res) => {
  try {
    if (gas) {
      const u = new URL(req.url, 'http://x');
      if (u.pathname === '/exec') {
        const j = req.method === 'POST' ? gas.post(await badan(req)) : gas.get(Object.fromEntries(u.searchParams));
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(j));
        return;
      }
      if (u.pathname.endsWith('/konfigurasi.js')) { res.writeHead(200, { 'content-type': TIPE['.js'], 'cache-control': 'no-store' }).end("export default { apiUrl: '/exec' };"); return; }
    }
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (AWALAN) {
      if (!p.startsWith(`${AWALAN}/`)) { res.writeHead(302, { location: `${AWALAN}/` }).end(); return; }
      p = p.slice(AWALAN.length);
    }
    let f = resolve(SITUS, `.${p}`);
    if (f !== SITUS && !f.startsWith(SITUS + sep)) { res.writeHead(403).end(); return; }
    const s = await stat(f).catch(() => null);
    if (s?.isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(301, { location: `${AWALAN}${p}/` }).end(); return; }
      f = resolve(f, 'index.html');
    }
    const isi = await readFile(f).catch(() => null);
    if (!isi) { res.writeHead(404, { 'content-type': TIPE['.html'] }).end(await readFile(resolve(SITUS, '404.html'))); return; }
    res.writeHead(200, { 'content-type': TIPE[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(isi);
  } catch { res.writeHead(500).end(); }
}).listen(PORT, '127.0.0.1', () => console.log(`Papan Data SD: http://localhost:${PORT}${AWALAN}/`));
