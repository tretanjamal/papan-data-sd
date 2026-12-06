import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatGas } from './tiruan-gas.mjs';

const { tabel } = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
const siap = () => { const g = buatGas(); g.isi(tabel); return g; };
const publik = (g) => g.get({ aksi: 'publik' }).isi.tabel;
const tunggu = () => { const t = Date.now(); while (Date.now() <= t + 1); };
const polos = (x) => JSON.parse(JSON.stringify(x));

function hitungBaca(g, fn) {
  const asli = g.ctx.bacaTabel_; const n = [];
  g.ctx.bacaTabel_ = (x) => { n.push(x); return asli(x); };
  fn();
  g.ctx.bacaTabel_ = asli;
  return n;
}

test('permintaan kedua hanya membaca Pengaturan, hasilnya identik', () => {
  const g = siap(), a = publik(g);
  let b;
  assert.deepEqual(hitungBaca(g, () => { b = publik(g); }), ['pengaturan']);
  assert.deepEqual(b, a);
});

test('data lengkap dari salinan sama dengan pembacaan langsung', () => {
  const g = siap(), a = polos(g.ctx.dataLengkap_(null, true).tabel), b = polos(g.ctx.dataLengkap_(null, false).tabel);
  assert.deepEqual(b, a);
  assert.deepEqual(hitungBaca(g, () => g.ctx.dataLengkap_(null, false)).sort(), ['pengaturan', 'tindak_lanjut']);
});

test('edit manual langsung membuat salinan basi', () => {
  const g = siap(); publik(g); tunggu();
  g.lembar.get('Sekolah').d[1][1] = 'SD Nama Baru'; g.ctx.onEdit(); tunggu();
  assert.equal(publik(g).sekolah.baris[0][1], 'SD Nama Baru');
  assert.deepEqual(hitungBaca(g, () => publik(g)), ['pengaturan']);
});

test('tombol segarkan membaca ulang walau tidak ada onEdit (impor)', () => {
  const g = siap(); g.ctx.dataLengkap_(null, false);
  g.lembar.get('Sekolah').d[1][1] = 'SD Impor';
  assert.equal(g.ctx.dataLengkap_(null, true).tabel.sekolah.baris[0][1], 'SD Impor');
});

test('salinan kedaluwarsa setelah satu jam', () => {
  const g = siap(); publik(g);
  const l = g.lembar.get('Salinan'), k = JSON.parse(l.d[0][0].slice(1));
  l.d[0][0] = `~${JSON.stringify({ ...k, pada: k.pada - 3600001 })}`;
  assert.ok(hitungBaca(g, () => publik(g)).includes('murid'));
});

test('saklar publik berlaku seketika walau salinan masih segar', () => {
  const g = siap(); assert.ok(publik(g).bos);
  g.lembar.get('Pengaturan').d.find((r) => r[0] === 'profil.bos_publik')[1] = 'Tidak';
  let t; assert.deepEqual(hitungBaca(g, () => { t = publik(g); }), ['pengaturan']);
  assert.equal(t.bos, undefined);
});

test('salinan rusak, terpotong, hilang, atau versi lama tidak pernah dipakai', () => {
  for (const rusak of [(l) => { l.d[1][0] = '~{rusak'; }, (l) => l.d.pop(), (l) => { l.d[0][0] = 'x'; }, (l) => { l.d[0][0] = l.d[0][0].replace(/"sidik":"\w+"/, '"sidik":"lama"'); }, (_l, g) => g.lembar.delete('Salinan')]) {
    const g = siap(), a = publik(g); rusak(g.lembar.get('Salinan'), g);
    assert.deepEqual(publik(g), a);
  }
});

test('salinan tidak memuat akun dan log, tersembunyi, dan sel di bawah batas Google', () => {
  const g = siap(); g.tambahPengguna('kabid', 'Nama Rahasia', 'pimpinan'); publik(g);
  const l = g.lembar.get('Salinan'), isi = l.d.map((r) => r[0].slice(1)).slice(1).join('');
  assert.deepEqual(Object.keys(JSON.parse(isi)).filter((n) => g.skema()[n].jenis !== 'data'), []);
  assert.ok(!isi.includes('Nama Rahasia')); assert.equal(l.tersembunyi, true);
  assert.ok(l.d.length > 5 && l.d.every((r) => r[0].length < 50000));
});

test('tindak lanjut selalu langsung, tidak lewat salinan', () => {
  const g = siap(); g.ctx.dataLengkap_(null, false);
  g.ctx.tlSimpan_({ username: 'a', nama: 'A' }, { judul: 'Baru', bidang: 'Guru', prioritas: 'Tinggi', status: 'Baru' });
  assert.equal(g.ctx.dataLengkap_(null, false).tabel.tindak_lanjut.baris.length, 1);
});
