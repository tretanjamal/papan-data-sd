import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatGas } from './tiruan-gas.mjs';
import { SKEMA, keObjek } from '../situs/assets/js/inti/skema.js';
import { aturanLingkup, saringLingkup, bolehHalaman, halamanAwal, LINGKUP, TABEL_DASAR } from '../situs/assets/js/inti/lingkup.js';

const { tabel } = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
const SANDI = 'SandiBaru2026x';
const sekolahDi = (kec) => new Set(keObjek(tabel.sekolah).filter((s) => kec.includes(s.kecamatan)).map((s) => s.npsn));

// Satu spreadsheet uji dengan admin dan akun-akun PJ.
function siap(akun) {
  const g = buatGas(); g.isi(tabel);
  const token = {};
  for (const [u, peran, lingkup = '', wilayah = ''] of [['admin', 'admin'], ...akun]) {
    const s = g.tambahPengguna(u, `Akun ${u}`, peran, lingkup, wilayah);
    const m = g.post({ aksi: 'masuk', username: u, sandi: s });
    token[u] = g.post({ aksi: 'gantiSandi', token: m.isi.token, lama: s, baru: SANDI }).isi.token;
  }
  const data = (u) => g.post({ aksi: 'data', token: token[u], segar: true }).isi;
  return { g, token, data };
}
const TL = [
  { judul: 'Rehab Robatal', bidang: 'Sarpras', prioritas: 'Tinggi', status: 'Baru', penanggung: 'Seksi Sarpras SD', kecamatan: 'Robatal' },
  { judul: 'Redistribusi guru', bidang: 'Guru', prioritas: 'Sedang', status: 'Baru', penanggung: 'Seksi GTK' },
  { judul: 'Pemanggilan BOS', bidang: 'BOS', prioritas: 'Tinggi', status: 'Baru', penanggung: 'Tim Manajemen BOSP' },
  { judul: 'Data guru ganda', bidang: 'Data', prioritas: 'Rendah', status: 'Baru', penanggung: 'Seksi GTK' },
  { judul: 'Literasi Omben', bidang: 'Mutu', prioritas: 'Sedang', status: 'Baru', penanggung: 'Pengawas SD', kecamatan: 'Omben' },
];

test('aturan lingkup Apps Script adalah salinan persis aturan situs', () => {
  const gs = readFileSync(new URL('../apps-script/Skema.gs', import.meta.url), 'utf8');
  const situs = readFileSync(new URL('../situs/assets/js/inti/lingkup.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n').replace(/^export /gm, '');
  assert.ok(gs.includes(situs));
});

test('setiap lingkup menyebut tab, menu, dan halaman awal yang sah', () => {
  for (const [n, l] of Object.entries(LINGKUP)) {
    for (const t of [l.tabel, l.tulis].filter(Array.isArray).flat()) assert.equal(SKEMA[t]?.jenis, 'data', `${n}: ${t}`);
    for (const t of l.tulis === '*' ? [] : l.tulis) assert.ok(l.tabel === '*' || l.tabel.includes(t) || TABEL_DASAR.includes(t), `${n} menulis ${t} tanpa melihatnya`);
    const a = aturanLingkup({ peran: 'operator', lingkup: n });
    const kunci = { 'dasbor/': 'ringkasan', 'dasbor/guru/': 'guru', 'dasbor/sarpras/': 'sarpras', 'dasbor/bos/': 'bos' }[l.awal];
    assert.ok(bolehHalaman(a, kunci), `${n}: halaman awal tertutup`);
    assert.equal(halamanAwal({ peran: 'operator', lingkup: n }), l.awal);
  }
  assert.equal(aturanLingkup({ peran: 'admin', lingkup: 'Seksi GTK', wilayah: 'Robatal' }), null, 'admin selalu tanpa batas');
  assert.equal(aturanLingkup({ peran: 'operator', lingkup: '', wilayah: '' }), null);
  assert.equal(halamanAwal({ peran: 'pimpinan' }), 'dasbor/pimpinan/');
});

test('Seksi GTK hanya menerima tab dasar, guru, dan tindak lanjut bidangnya', () => {
  const { g, token, data } = siap([['gtk', 'operator', '1']]);
  for (const t of TL) g.post({ aksi: 'tlSimpan', token: token.admin, isi: t });
  const d = data('gtk');
  assert.deepEqual(Object.keys(d.tabel).sort(), ['guru', 'kecamatan', 'murid', 'pengaturan', 'sekolah', 'tindak_lanjut']);
  assert.equal(d.tabel.sekolah.baris.length, tabel.sekolah.baris.length, 'tanpa wilayah: semua sekolah');
  assert.deepEqual(keObjek(d.tabel.tindak_lanjut).map((t) => t.judul).sort(), ['Data guru ganda', 'Redistribusi guru']);
  assert.equal(d.tautan, null, 'tautan spreadsheet tidak dikirim ke akun berlingkup');
  assert.equal(d.pengguna.lingkup, 'Seksi GTK');
  const adm = data('admin');
  assert.ok(adm.tautan && adm.tabel.bos && adm.tabel.tindak_lanjut.baris.length === TL.length);
});

test('Pengawas SD hanya melihat sekolah di wilayah binaannya, semua bidang', () => {
  const { g, token, data } = siap([['pws', 'operator', '4', 'robatal, Omben']]);
  for (const t of TL) g.post({ aksi: 'tlSimpan', token: token.admin, isi: t });
  const w = g.lembar.get('Pengguna').d.find((r) => r[0] === 'pws');
  assert.ok(w.includes('Pengawas SD') && w.includes('Robatal, Omben'), 'nama kecamatan dibakukan sesuai tab Kecamatan');
  const d = data('pws'), boleh = sekolahDi(['Robatal', 'Omben']);
  assert.deepEqual(keObjek(d.tabel.kecamatan).map((k) => k.nama).sort(), ['Omben', 'Robatal']);
  assert.equal(d.tabel.sekolah.baris.length, boleh.size);
  for (const n of ['murid', 'guru', 'ruang', 'bos', 'mutu', 'program', 'khusus', 'fasilitas']) {
    assert.ok(keObjek(d.tabel[n]).every((r) => boleh.has(r.npsn)), n);
    assert.ok(d.tabel[n].baris.length > 0, `${n} tetap terisi`);
  }
  assert.ok(keObjek(d.tabel.penduduk).every((r) => ['Robatal', 'Omben'].includes(r.kecamatan)));
  assert.equal(d.tabel.target.baris.length, 0);
  assert.deepEqual(keObjek(d.tabel.tindak_lanjut).map((t) => t.judul).sort(), ['Data guru ganda', 'Literasi Omben', 'Pemanggilan BOS', 'Redistribusi guru', 'Rehab Robatal']);
  assert.ok(!keObjek(d.tabel.tindak_lanjut).some((t) => t.kecamatan && !['Robatal', 'Omben'].includes(t.kecamatan)));
});

test('menu menolak lingkup dan kecamatan yang tidak dikenal', () => {
  const g = buatGas(); g.isi(tabel);
  g.jawabUi.push('xsatu', 'X', 'operator', '9'); g.ctx.tambahPengguna();
  g.tambahPengguna('xdua', 'X', 'operator', '1', 'Robatal, Kota Lama');
  assert.equal(g.jawabUi.length, 0);
  assert.ok(!g.lembar.get('Pengguna').d.some((r) => r[0] === 'xsatu' || r[0] === 'xdua'));
  assert.match(g.pesanUi.join(' '), /tidak dikenal[\s\S]*Kota Lama/);
});

test('lingkup yang diketik salah di spreadsheet menutup data, bukan membukanya', () => {
  const { g, data } = siap([['ngawur', 'operator']]);
  const l = g.lembar.get('Pengguna'), i = l.d[0].indexOf('Lingkup Tugas');
  l.d.find((r) => r[0] === 'ngawur')[i] = 'Seksi Keuangan';
  assert.deepEqual(Object.keys(data('ngawur').tabel).sort(), TABEL_DASAR.slice().sort());
});

test('simpan: hanya tab lingkupnya dan sekolah di wilayahnya', () => {
  const { g, token } = siap([['gtk', 'operator', 'Seksi GTK'], ['pws', 'operator', 'Pengawas SD', 'Robatal']]);
  const T = Object.fromEntries(['guru', 'ruang', 'mutu'].map((n) => [n, keObjek(tabel[n])]));
  const simpan = (u, modul, baris) => g.post({ aksi: 'simpan', token: token[u], modul, baris });
  assert.deepEqual(simpan('gtk', 'guru', [{ ...T.guru[0], tendik: 9 }]).isi, { baru: 0, ubah: 1, sama: 0 });
  assert.equal(simpan('gtk', 'ruang', [T.ruang[0]]).kode, 'IZIN');
  const robatal = sekolahDi(['Robatal']);
  const dalam = T.mutu.find((r) => robatal.has(r.npsn)), luar = T.mutu.find((r) => !robatal.has(r.npsn));
  const sebelum = JSON.stringify(g.lembar.get('Mutu').d);
  const r = simpan('pws', 'mutu', [{ ...dalam, literasi: 99 }, { ...luar, literasi: 99 }]);
  assert.equal(r.kode, 'ISI'); assert.match(r.pesan, /Baris 2: .*di luar wilayah binaan/);
  assert.equal(JSON.stringify(g.lembar.get('Mutu').d), sebelum, 'satu baris di luar wilayah: tidak ada yang tersimpan');
  assert.deepEqual(simpan('pws', 'mutu', [{ ...dalam, literasi: 99 }]).isi, { baru: 0, ubah: 1, sama: 0 });
  assert.equal(simpan('pws', 'guru', [T.guru[0]]).kode, 'IZIN');
});

test('tindak lanjut: PJ hanya membuat, mengubah, dan mencatat dalam lingkupnya', () => {
  const { g, token, data } = siap([['gtk', 'operator', 'Seksi GTK'], ['pim', 'pimpinan', 'Tim Manajemen BOSP']]);
  const tl = TL.map((t) => g.post({ aksi: 'tlSimpan', token: token.admin, isi: t }).isi);
  const kirim = (u, aksi, isi) => g.post({ aksi, token: token[u], ...isi });
  assert.ok(kirim('gtk', 'tlSimpan', { isi: { judul: 'Baru', bidang: 'Guru', prioritas: 'Sedang', status: 'Baru' } }).ok);
  assert.equal(kirim('gtk', 'tlSimpan', { isi: { judul: 'Baru', bidang: 'BOS', prioritas: 'Sedang', status: 'Baru' } }).kode, 'IZIN');
  assert.equal(kirim('gtk', 'tlSimpan', { isi: { ...tl[0], bidang: 'Guru' } }).kode, 'IZIN', 'tidak boleh mengambil alih tindak lanjut bidang lain');
  assert.equal(kirim('gtk', 'tlCatatan', { id: tl[2].id, teks: 'x' }).kode, 'IZIN');
  assert.ok(kirim('gtk', 'tlCatatan', { id: tl[1].id, teks: 'Sudah dikoordinasikan' }).ok);
  assert.equal(kirim('pim', 'tlHapus', { id: tl[1].id }).kode, 'IZIN');
  assert.ok(kirim('pim', 'tlHapus', { id: tl[2].id }).ok);
  assert.equal(data('admin').tabel.tindak_lanjut.baris.length, TL.length);
});

test('saringan situs sama dengan saringan server', () => {
  const { data } = siap([['pws', 'operator', 'Pengawas SD', 'Sampang']]);
  const a = aturanLingkup({ peran: 'operator', lingkup: 'Pengawas SD', wilayah: 'Sampang' });
  const server = data('pws').tabel, admin = data('admin').tabel;
  assert.deepEqual(JSON.parse(JSON.stringify(saringLingkup(admin, a))), JSON.parse(JSON.stringify(server)));
});

test('baris baru ditulis menurut judul kolom, bukan urutan kolom', () => {
  const { g, token } = siap([]);
  const log = g.lembar.get('Log');
  log.d[0].reverse();
  g.post({ aksi: 'tlSimpan', token: token.admin, isi: TL[1] });
  const akhir = log.d.at(-1);
  assert.equal(akhir[log.d[0].indexOf('Pengguna')], 'admin');
  assert.equal(akhir[log.d[0].indexOf('Aksi')], 'Tambah tindak lanjut');
});
