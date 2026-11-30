import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatGas } from './tiruan-gas.mjs';
import { periksaSambungan, alamatSah } from '../alat/sambung.mjs';

const { tabel } = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
const URL_UJI = 'https://script.google.com/macros/s/AKfycbUji_1-2/exec';
function jalankan(g, ubah = (j) => j) {
  const catat = [], badan = [];
  const ambil = async (u, o) => {
    const a = new URL(u).searchParams.get('aksi');
    if (o.body) badan.push(JSON.parse(o.body));
    const j = ubah(o.method === 'POST' ? g.post(o.body) : g.get({ aksi: a }), a, o.body && JSON.parse(o.body));
    return { text: async () => (typeof j === 'string' ? j : JSON.stringify(j)) };
  };
  return { hasil: periksaSambungan(URL_UJI, { ambil, lapor: (t) => catat.push(t) }), catat, badan };
}

test('alamat: hanya /exec dari script.google.com', () => {
  assert.ok(alamatSah(URL_UJI));
  assert.ok(alamatSah('https://script.google.com/a/macros/dinas.go.id/s/AKf/exec'));
  for (const u of ['', 'https://script.google.com/macros/s/AKf/dev', 'http://script.google.com/macros/s/AKf/exec', 'https://contoh.test/macros/s/AKf/exec', "https://script.google.com/macros/s/AKf/exec'", 'https://docs.google.com/spreadsheets/d/x']) assert.ok(!alamatSah(u), u);
});

test('pemasangan benar lolos dan tidak pernah mengirim token atau sandi nyata', async () => {
  const g = buatGas(); g.isi(tabel); g.tambahPengguna('kabid', 'Kabid', 'pimpinan');
  const j = jalankan(g);
  await j.hasil;
  assert.equal(j.catat.filter((t) => t.startsWith('✔')).length, 4);
  assert.ok(j.badan.every((b) => !b.token && (b.aksi !== 'masuk' || b.username.startsWith('uji-'))));
});

test('spreadsheet kosong diberi tahu tetapi sambungan dianggap benar', async () => {
  const g = buatGas(); g.ctx.siapkanTab();
  const j = jalankan(g);
  await j.hasil;
  assert.match(j.catat.at(-1), /masih kosong/);
});

test('setiap kesalahan pemasangan memberi petunjuk yang tepat', async () => {
  await assert.rejects(jalankan(buatGas()).hasil, /Siapkan semua tab belum dijalankan/);
  const g = buatGas(); g.isi(tabel);
  await assert.rejects(jalankan(g, () => '<!doctype html><title>Sign in</title>').hasil, /Siapa saja/);
  await assert.rejects(jalankan(g, (j, a) => (a === 'cek' ? { ok: true, isi: { ...j.isi, sidik: 'lama' } } : j)).hasil, /bukan versi terbaru/);
  await assert.rejects(jalankan(g, (j, a, b) => (b?.aksi === 'data' ? { ok: true, isi: {} } : j)).hasil, /BAHAYA/);
  await assert.rejects(jalankan(g, (j, a) => (a === 'publik' ? { ok: true, isi: { tabel: { ...j.isi.tabel, pengguna: { kolom: [], baris: [] } } } } : j)).hasil, /tertutup/);
});

test('salinan spreadsheet tidak menulis ke spreadsheet asli', () => {
  const g = buatGas(); g.isi(tabel);
  g.prop.set('ID_SPREADSHEET', 'id-lain');
  assert.ok(g.tambahPengguna('baru', 'Baru', 'operator'));
  assert.ok(g.lembar.get('Pengguna').d.some((b) => b[0] === 'baru'));
});
