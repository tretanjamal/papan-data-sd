import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buatGas } from './tiruan-gas.mjs';
import { bacaXlsx, bacaCsv } from '../situs/assets/js/layanan/xlsx.js';
import { kenaliLembar, siapkanImpor, rujukanDari, URUTAN } from '../situs/assets/js/layanan/impor.js';
import { SKEMA, keObjek } from '../situs/assets/js/inti/skema.js';
import * as V from '../situs/assets/js/inti/validasi.js';

const { tabel } = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
const T = Object.fromEntries(Object.entries(tabel).map(([k, v]) => [k, keObjek(v)]));
const buku = (n) => readFileSync(new URL(`../spreadsheet/Papan-Data-SD-${n}.xlsx`, import.meta.url)).buffer;
const siap = (peran = 'operator') => {
  const g = buatGas(); g.isi(tabel);
  const s = g.tambahPengguna('opr', 'Operator Uji', peran);
  const m = g.post({ aksi: 'masuk', username: 'opr', sandi: s });
  return { g, token: g.post({ aksi: 'gantiSandi', token: m.isi.token, lama: s, baru: 'SandiBaru2026x' }).isi.token };
};

test('aturan validasi Apps Script adalah salinan persis aturan situs', () => {
  const gs = readFileSync(new URL('../apps-script/Skema.gs', import.meta.url), 'utf8');
  const situs = readFileSync(new URL('../situs/assets/js/inti/validasi.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n').replace(/^export /gm, '');
  assert.ok(gs.includes(situs));
});

test('templat dan contoh Excel terbaca utuh, setiap tab dikenali', async () => {
  const k = await bacaXlsx(buku('kosong'));
  for (const m of URUTAN) assert.equal(kenaliLembar(SKEMA[m].tab, k[SKEMA[m].tab]), m, m);
  assert.equal(kenaliLembar('Petunjuk', k.Petunjuk), null);
  for (const t of ['Tindak Lanjut', 'Pengaturan']) assert.equal(kenaliLembar(t, k[t]), null, t);
  assert.equal(kenaliLembar('lain', [['NPSN', 'Kecamatan']]), null, 'satu kolom khas tidak cukup');
  const c = await bacaXlsx(buku('contoh'));
  for (const m of ['kecamatan', 'sekolah', 'murid', 'ruang', 'bos']) {
    const isi = c[SKEMA[m].tab];
    assert.deepEqual(isi[0], SKEMA[m].kolom.map((x) => x.judul), m);
    assert.equal(isi.filter((r, i) => i && r.some((v) => v !== '')).length, tabel[m].baris.length, m);
  }
});

test('mengimpor ulang contoh Excel ke data yang sama: semua sama, tanpa salah', async () => {
  const c = await bacaXlsx(buku('contoh')), ruj = rujukanDari(T);
  for (const m of URUTAN) {
    const h = siapkanImpor(m, c[SKEMA[m].tab], { rujukan: ruj, lama: T[m] });
    assert.deepEqual([h.galat.length, h.baru, h.ubah], [0, 0, 0], `${m}: ${JSON.stringify(h.galat[0] ?? h.contohUbah[0])}`);
  }
});

test('impor ke spreadsheet kosong: sekolah baru di berkas yang sama ikut dikenali', async () => {
  const c = await bacaXlsx(buku('contoh')), ruj = rujukanDari({});
  for (const m of URUTAN) {
    const h = siapkanImpor(m, c[SKEMA[m].tab], { rujukan: ruj, lama: [] });
    assert.equal(h.galat.length, 0, m); assert.equal(h.baru, tabel[m].baris.length, m);
  }
});

test('CSV titik koma, angka gaya Indonesia, tanggal Indonesia, kolom diacak', () => {
  const csv = 'Tahun;NPSN;Alokasi;Tanggal Lapor Tahap 1\r\n2026;"99100037";"Rp 112.800.000";31/07/2026\r\n2026;99100037x;abc;32/13/2026\r\n';
  const isi = bacaCsv(csv);
  assert.equal(kenaliLembar('bos-2026', isi), 'bos');
  const lama = T.bos.filter((o) => o.npsn === '99100037' && o.tahun === 2026);
  const h = siapkanImpor('bos', isi, { rujukan: rujukanDari(T), lama: T.bos });
  assert.equal(h.galat.length, 1);
  assert.match(h.galat[0].pesan.join(), /NPSN harus 8 angka|bukan angka|tanggal/);
  assert.equal(h.ubah, 1);
  const o = h.baris[0];
  assert.equal(o.alokasi, 112800000); assert.equal(o.lapor_t1, '2026-07-31');
  assert.equal(o.terima_t1, lama[0].terima_t1, 'kolom yang tidak ada di berkas mempertahankan nilai lama');
});

test('tanggal Excel berupa nomor seri terbaca', () => {
  const k = SKEMA.bos.kolom.find((x) => x.k === 'lapor_t1');
  assert.equal(V.nilaiSel(46234, k), '2026-07-31');
  assert.equal(V.nilaiSel(5, k), 'tidak sah');
  assert.equal(V.nilaiSel('30/02/2026', k), 'tidak sah');
});

test('server menyimpan: baru, ubah, sama; kolom bantu tidak disentuh', () => {
  const { g, token } = siap();
  const l = g.lembar.get('Sekolah');
  l.d[0].push('Catatan Bantu'); l.d[1].push('jangan diubah');
  const ada = { ...T.sekolah[0], nama: 'SD Nama Baru' }, baru = { ...T.sekolah[1], npsn: '99999999', nama: 'SD Baru Sekali' };
  const r = g.post({ aksi: 'simpan', token, modul: 'sekolah', baris: [ada, baru, T.sekolah[2]] });
  assert.deepEqual(r.isi, { baru: 1, ubah: 1, sama: 1 });
  assert.equal(l.d[1][1], 'SD Nama Baru'); assert.equal(l.d[1].at(-1), 'jangan diubah');
  assert.equal(l.d.at(-1)[0], '99999999');
  const d = g.post({ aksi: 'data', token, segar: true }).isi.tabel.sekolah;
  assert.ok(d.baris.some((b) => b[0] === '99999999'));
});

test('server menolak seluruh kiriman bila satu baris salah', () => {
  const { g, token } = siap();
  const sebelum = JSON.stringify(g.lembar.get('Murid').d);
  for (const baris of [[{ ...T.murid[0], k1_l: 5 }, { ...T.murid[1], npsn: '11112222' }], [T.murid[0], T.murid[0]], [{ ...T.murid[0], tahun: 'abc' }]]) {
    const r = g.post({ aksi: 'simpan', token, modul: 'murid', baris });
    assert.equal(r.kode, 'ISI');
  }
  assert.equal(JSON.stringify(g.lembar.get('Murid').d), sebelum);
});

test('server: peran, modul tidak dikenal, dan rumus disimpan sebagai teks', () => {
  const p = siap('pimpinan');
  assert.equal(p.g.post({ aksi: 'simpan', token: p.token, modul: 'sekolah', baris: [T.sekolah[0]] }).kode, 'IZIN');
  const { g, token } = siap();
  for (const modul of ['pengguna', 'tindak_lanjut', 'pengaturan', 'xyz']) assert.equal(g.post({ aksi: 'simpan', token, modul, baris: [{}] }).kode, 'ISI', modul);
  assert.equal(g.post({ aksi: 'simpan', token, modul: 'sekolah', baris: [] }).kode, 'ISI');
  g.post({ aksi: 'simpan', token, modul: 'sekolah', baris: [{ ...T.sekolah[0], nama: '=IMPORTXML("http://x")', alamat: '+62 jalan' }] });
  assert.ok(!JSON.stringify(g.lembar.get('Sekolah').d).includes('#RUMUS!'));
  assert.equal(g.lembar.get('Sekolah').d[1][1], '=IMPORTXML("http://x")');
});

test('setelah disimpan, salinan diperbarui dan Periksa data tetap bersih', () => {
  const { g, token } = siap();
  g.get({ aksi: 'publik' });
  g.post({ aksi: 'simpan', token, modul: 'sekolah', baris: [{ ...T.sekolah[0], nama: 'SD Terbaru' }] });
  assert.equal(g.get({ aksi: 'publik' }).isi.tabel.sekolah.baris[0][1], 'SD Terbaru');
  g.ctx.periksaData();
  assert.equal(g.lembar.get('Hasil Periksa').d.length, 1);
});

test('berkas Excel rusak ditolak dengan pesan jelas', async () => {
  await assert.rejects(bacaXlsx(new TextEncoder().encode('bukan zip').buffer), /bukan Excel/);
});

test('validasi di situs dan server sama untuk isian acak', () => {
  const ctx = vm.createContext({});
  vm.runInContext(readFileSync(new URL('../apps-script/Skema.gs', import.meta.url), 'utf8') + '\nthis.periksa = periksaBaris; this.bakukan = bakukanBaris;', ctx);
  const ruj = rujukanDari(T), acak = ['', '12', '-3', '1.234', '2,5', 'abc', 'Negeri', 'negeri', '31/07/2026', '99100037', null, 7, 2026];
  let n = 0;
  for (const m of URUTAN) for (let i = 0; i < 40; i += 1) {
    const mentah = Object.fromEntries(SKEMA[m].kolom.map((k, j) => [k.k, acak[(i * 7 + j * 3) % acak.length]]));
    const a = V.periksaBaris(m, SKEMA[m], V.bakukanBaris(SKEMA[m], mentah), ruj);
    const b = ctx.periksa(m, SKEMA[m], ctx.bakukan(SKEMA[m], mentah), ruj);
    assert.deepEqual(JSON.parse(JSON.stringify(b)), a); n += 1;
  }
  assert.ok(n > 400);
});
