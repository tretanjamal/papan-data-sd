// Menulis docs/03-kamus-data.md dari skema, supaya dokumentasi tidak tertinggal.
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKEMA } from '../situs/assets/js/inti/skema.js';
import { ACUAN, INDIKATOR } from '../situs/assets/js/inti/acuan.js';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isi = (k) => [k.pilihan?.join(', '), k.min !== undefined && k.t !== 'teks' && `min ${k.min}`, k.maks !== undefined && `maks ${k.maks}`, k.ket].filter(Boolean).join('. ');
let o = '# Kamus data\n\nBerkas ini dibuat otomatis oleh `npm run kamus`. Jangan diubah langsung.\n\n## Tab spreadsheet\n';
for (const s of Object.values(SKEMA)) {
  const terbit = s.publik === null ? 'tidak terbit ke publik' : Array.isArray(s.publik) ? 'sebagian kolom terbit (ditandai ●)' : s.publik === 'mutu' ? 'terbit hanya bila `mutu_publik` = Ya' : s.publik === 'pengumuman' ? 'terbit bila Terbit = Ya' : 'terbit seluruhnya';
  o += `\n### ${s.tab}\n\n${s.ket} Status: ${s.jenis === 'rahasia' ? 'rahasia, tidak pernah dikirim ke situs' : terbit}.\n\n| Kolom | Wajib | Jenis | Isi | Publik |\n|---|---|---|---|---|\n`;
  for (const k of s.kolom) o += `| ${k.judul} | ${k.wajib ? 'ya' : ''} | ${k.t} | ${isi(k)} | ${s.publik === '*' || (Array.isArray(s.publik) && s.publik.includes(k.k)) ? '●' : ''} |\n`;
}
o += '\n## Indikator bertarget\n\n| Kode | Indikator | Definisi |\n|---|---|---|\n';
for (const [k, i] of Object.entries(INDIKATOR)) o += `| \`${k}\` | ${i.label} | ${i.definisi} |\n`;
o += '\n## Ambang\n\n| Kunci | Ambang | Bawaan | Dasar |\n|---|---|---|---|\n';
for (const [k, a] of Object.entries(ACUAN)) o += `| \`acuan.${k}\` | ${a.label} | ${a.nilai} ${a.satuan} | ${a.sumber} |\n`;
writeFileSync(resolve(AKAR, 'docs/03-kamus-data.md'), o);
console.log('docs/03-kamus-data.md diperbarui');
