// Menurunkan apps-script/Skema.gs dari skema situs agar keduanya tidak pernah berbeda,
// lalu menggabungkan semua .gs menjadi satu berkas siap tempel.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKEMA, PILIHAN_TL } from '../situs/assets/js/inti/skema.js';
import { ACUAN, PROFIL_BAWAAN } from '../situs/assets/js/inti/acuan.js';

const FOLDER = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'apps-script');
const BERKAS = ['Kode', 'Akun', 'Data', 'Salinan', 'Menu'];
const baca = (n) => readFileSync(resolve(FOLDER, n), 'utf8').replaceAll('\r\n', '\n');

// Sidik jari kode dan skema. Dipakai memastikan Apps Script yang terpasang bukan versi lama.
// Aturan validasi situs dipakai juga oleh Apps Script, disalin tanpa kata export.
// Begitu pula aturan lingkup tugas akun.
const salinSitus = (n) => readFileSync(resolve(FOLDER, '..', `situs/assets/js/inti/${n}.js`), 'utf8').replaceAll('\r\n', '\n').replace(/^export /gm, '');
const validasiGs = () => salinSitus('validasi');
const lingkupGs = () => salinSitus('lingkup');

export const sidikSkema = () =>
  createHash('sha256').update(JSON.stringify([SKEMA, PILIHAN_TL, validasiGs(), lingkupGs(), ...BERKAS.map((n) => baca(`${n}.gs`))])).digest('hex').slice(0, 12);

export function isiSkemaGs() {
  const bawaan = [
    ...Object.entries(PROFIL_BAWAAN).map(([k, v]) => [`profil.${k}`, v, '']),
    ...Object.entries(ACUAN).map(([k, v]) => [`acuan.${k}`, String(v.nilai), `${v.label} (${v.satuan}). ${v.sumber}`]),
  ];
  return `// BERKAS TURUNAN. Jangan diubah langsung.
// Sumber: situs/assets/js/inti/skema.js. Perbarui dengan: npm run skema-gs

const SIDIK_SKEMA = '${sidikSkema()}';

const SKEMA = ${JSON.stringify(SKEMA, null, 1)};

const PILIHAN_TL = ${JSON.stringify(PILIHAN_TL, null, 1)};

const PENGATURAN_BAWAAN = ${JSON.stringify(bawaan, null, 1)};

// ---- Aturan validasi, salinan dari situs/assets/js/inti/validasi.js ----
${validasiGs()}
// ---- Lingkup tugas akun, salinan dari situs/assets/js/inti/lingkup.js ----
${lingkupGs()}`;
}

// Satu berkas gabungan supaya pemasangan cukup sekali tempel.
export const isiGabungan = () => [
  '// Papan Data SD. Berkas gabungan siap tempel, dibuat oleh: npm run skema-gs',
  '// Jangan diubah di sini. Ubah berkas di apps-script/ lalu gabungkan ulang.',
  ...[...BERKAS, 'Skema'].flatMap((n) => ['', `// ==================== ${n}.gs ====================`, n === 'Skema' ? isiSkemaGs() : baca(`${n}.gs`)]),
].join('\n');

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(resolve(FOLDER, 'Skema.gs'), isiSkemaGs());
  mkdirSync(resolve(FOLDER, 'siap-tempel'), { recursive: true });
  writeFileSync(resolve(FOLDER, 'siap-tempel', 'Kode.gs'), isiGabungan());
  writeFileSync(resolve(FOLDER, 'siap-tempel', 'appsscript.json'), baca('appsscript.json'));
  console.log('apps-script/Skema.gs dan apps-script/siap-tempel/ diperbarui');
}
