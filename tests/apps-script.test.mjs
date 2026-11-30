import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatGas } from './tiruan-gas.mjs';
import { isiSkemaGs, isiGabungan, sidikSkema } from '../alat/buat-skema-gs.mjs';
import vm from 'node:vm';
import { saringPublik } from '../situs/assets/js/inti/skema.js';
import { buatBasis } from '../situs/assets/js/layanan/rekap.js';

const { tabel } = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
const SANDI = 'SandiBaru2026x';
function siap(peran = 'pimpinan') {
  const g = buatGas();
  g.isi(tabel);
  const sementara = g.tambahPengguna('kabid', 'Kepala Bidang', peran);
  const m = g.post({ aksi: 'masuk', username: 'kabid', sandi: sementara });
  const t = g.post({ aksi: 'gantiSandi', token: m.isi.token, lama: sementara, baru: SANDI });
  return { g, sementara, lama: m.isi.token, token: t.isi.token };
}

test('Skema.gs sama dengan skema situs', () => {
  assert.equal(readFileSync(new URL('../apps-script/Skema.gs', import.meta.url), 'utf8'), isiSkemaGs());
});

test('berkas gabungan siap tempel mutakhir dan sah', () => {
  const f = readFileSync(new URL('../apps-script/siap-tempel/Kode.gs', import.meta.url), 'utf8');
  assert.equal(f, isiGabungan());
  new vm.Script(f);
});

test('API melapor jelas bila spreadsheet belum disiapkan', () => {
  const g = buatGas();
  for (const r of [g.get({ aksi: 'cek' }), g.get({ aksi: 'publik' }), g.post({ aksi: 'masuk', username: 'a', sandi: 'b' })]) assert.equal(r.kode, 'BELUM_SIAP');
  g.ctx.siapkanTab();
  const r = g.get({ aksi: 'cek' });
  assert.equal(r.ok, true); assert.equal(r.isi.siap, true); assert.equal(r.isi.sidik, sidikSkema());
});

test('API tidak memakai getActiveSpreadsheet atau getUi', () => {
  for (const n of ['Kode', 'Akun']) assert.doesNotMatch(readFileSync(new URL(`../apps-script/${n}.gs`, import.meta.url), 'utf8'), /getActive|getUi/);
});

test('tanpa token semua aksi ditolak', () => {
  const { g } = siap();
  for (const aksi of ['data', 'tlSimpan', 'tlCatatan', 'tlHapus', 'pengaturan', 'gantiSandi', 'keluar', 'apaSaja']) {
    for (const token of [undefined, '', 'x', '0'.repeat(64), null, { a: 1 }]) {
      const r = g.post({ aksi, token, isi: {} });
      assert.equal(r.ok, false);
      assert.equal(r.kode, 'SESI', aksi);
    }
  }
});

test('sandi sementara wajib diganti sebelum data dapat dibaca', () => {
  const g = buatGas();
  g.isi(tabel);
  const s = g.tambahPengguna('opr', 'Operator', 'operator');
  const m = g.post({ aksi: 'masuk', username: 'OPR ', sandi: s });
  assert.equal(m.isi.pengguna.wajibGanti, true);
  assert.equal(g.post({ aksi: 'data', token: m.isi.token }).kode, 'GANTI_SANDI');
  assert.equal(g.post({ aksi: 'gantiSandi', token: m.isi.token, lama: s, baru: 'pendek1' }).kode, 'SANDI');
  assert.equal(g.post({ aksi: 'gantiSandi', token: m.isi.token, lama: 'salah', baru: SANDI }).kode, 'SANDI');
});

test('mengganti sandi memutus sesi lama dan sandi lama tidak berlaku', () => {
  const { g, sementara, lama, token } = siap();
  assert.equal(g.post({ aksi: 'data', token: lama }).kode, 'SESI');
  assert.equal(g.post({ aksi: 'data', token }).ok, true);
  assert.equal(g.post({ aksi: 'masuk', username: 'kabid', sandi: sementara }).kode, 'MASUK');
  assert.equal(g.post({ aksi: 'masuk', username: 'kabid', sandi: SANDI }).ok, true);
});

test('percobaan masuk dikunci setelah lima kali gagal, termasuk dengan sandi benar', () => {
  const { g } = siap();
  for (let i = 0; i < 5; i += 1) assert.equal(g.post({ aksi: 'masuk', username: 'kabid', sandi: 'salah' }).kode, 'MASUK');
  assert.equal(g.post({ aksi: 'masuk', username: 'kabid', sandi: SANDI }).kode, 'TERKUNCI');
});

test('username tidak dikenal dan sandi salah memberi jawaban yang sama', () => {
  const { g } = siap();
  const a = g.post({ aksi: 'masuk', username: 'tidakada', sandi: 'x' }), b = g.post({ aksi: 'masuk', username: 'kabid', sandi: 'x' });
  assert.deepEqual(a, b);
});

test('akun nonaktif langsung kehilangan akses', () => {
  const { g, token } = siap();
  g.jawabUi.push('kabid');
  g.ctx.ubahAktif();
  assert.equal(g.post({ aksi: 'data', token }).kode, 'SESI');
  assert.equal(g.post({ aksi: 'masuk', username: 'kabid', sandi: SANDI }).kode, 'MASUK');
});

test('keluar menghapus sesi', () => {
  const { g, token } = siap();
  assert.equal(g.post({ aksi: 'keluar', token }).ok, true);
  assert.equal(g.post({ aksi: 'data', token }).kode, 'SESI');
});

test('sandi tidak tersimpan polos dan tab rahasia tidak pernah terkirim', () => {
  const { g, token } = siap();
  assert.ok(!JSON.stringify(g.lembar.get('Pengguna').d).includes(SANDI));
  const d = g.post({ aksi: 'data', token });
  assert.equal(d.isi.tabel.pengguna, undefined);
  assert.equal(d.isi.tabel.catatan, undefined);
  assert.ok(!JSON.stringify(d).includes(g.prop.get('KUNCI_RAHASIA')));
  assert.equal(g.lembar.get('Pengguna').tersembunyi, true);
});

test('data dari spreadsheet menghasilkan rekap yang sama dengan sumbernya', () => {
  const { g, token } = siap();
  const A = buatBasis(tabel), B = buatBasis(g.post({ aksi: 'data', token }).isi.tabel);
  assert.deepEqual(B.tahun, A.tahun);
  assert.deepEqual(B.agregat(B.rekap(2026)), A.agregat(A.rekap(2026)));
  assert.deepEqual(B.penduduk(2026), A.penduduk(2026));
});

test('cuplikan publik memakai daftar putih', () => {
  const { g } = siap();
  const p = g.get({ aksi: 'publik' });
  assert.equal(p.ok, true);
  const t = p.isi.tabel;
  for (const n of ['khusus', 'program', 'target', 'tindak_lanjut', 'pengguna', 'catatan', 'mutu']) assert.equal(t[n], undefined, n);
  assert.ok(!t.sekolah.kolom.includes('kepsek'));
  assert.ok(!t.guru.kolom.some((k) => k.startsWith('pensiun')));
  assert.ok(!t.bos.kolom.some((k) => k.includes('__') || k.startsWith('lapor')));
  assert.ok(!t.pengaturan.baris.some((b) => /nip_|tautan_/.test(b[0])));
  const atur = Object.fromEntries(tabel.pengaturan.baris.map((b) => [b[0], b[1]]));
  assert.deepEqual(JSON.parse(JSON.stringify(t)), JSON.parse(JSON.stringify(saringPublik(tabel, atur))));
});

test('saklar publik BOS dan mutu dipatuhi', () => {
  const { g } = siap();
  const l = g.lembar.get('Pengaturan');
  const atur = (k, v) => { l.d.find((b) => b[0] === k)[1] = v; };
  atur('profil.bos_publik', 'Tidak'); atur('profil.mutu_publik', 'Ya');
  const t = g.get({ aksi: 'publik' }).isi.tabel;
  assert.equal(t.bos, undefined);
  assert.ok(t.mutu.baris.length > 0);
});

test('pengumuman yang tidak terbit tidak keluar', () => {
  const { g } = siap();
  const l = g.lembar.get('Pengumuman');
  l.d[1][7] = 'Tidak';
  const t = g.get({ aksi: 'publik' }).isi.tabel.pengumuman;
  assert.equal(t.baris.length, tabel.pengumuman.baris.length - 1);
});

test('rata-rata mutu kecamatan ditahan bila kurang dari tiga sekolah', () => {
  const { g } = siap();
  const l = g.lembar.get('Mutu'), sek = g.lembar.get('Sekolah').d.filter((b) => b[2] === 'Seroja').map((b) => b[0]);
  l.d = l.d.filter((b) => !sek.slice(2).includes(b[0]));
  const r = g.get({ aksi: 'publik' }).isi.tabel.mutu_kecamatan.baris.find((b) => b[0] === 'Seroja' && b[1] === 2025);
  assert.equal(r[4], 2); assert.equal(r[2], null); assert.equal(r[3], null);
});

const TL = { judul: 'Uji', bidang: 'Guru', prioritas: 'Tinggi', status: 'Baru', penanggung: 'Seksi', tenggat: '2026-12-01', uraian: '', npsn: '', kecamatan: '' };
test('tindak lanjut: tambah, ubah, catatan, hapus', () => {
  const { g, token } = siap();
  const a = g.post({ aksi: 'tlSimpan', token, isi: TL });
  assert.equal(a.ok, true);
  const b = g.post({ aksi: 'tlSimpan', token, isi: { ...TL, id: a.isi.id, status: 'Selesai' } });
  assert.equal(b.isi.dibuat_oleh, 'Kepala Bidang');
  assert.ok(b.isi.selesai_pada);
  g.post({ aksi: 'tlCatatan', token, id: a.isi.id, teks: 'Sudah ditinjau' });
  const t = g.post({ aksi: 'data', token }).isi.tabel.tindak_lanjut;
  assert.equal(t.baris.length, 1);
  assert.equal(JSON.parse(t.baris[0][t.kolom.indexOf('catatan')])[0].isi, 'Sudah ditinjau');
  assert.equal(g.post({ aksi: 'tlHapus', token, id: a.isi.id }).ok, true);
  assert.equal(g.post({ aksi: 'data', token }).isi.tabel.tindak_lanjut.baris.length, 0);
});

test('tindak lanjut menolak isian tidak sah', () => {
  const { g, token } = siap();
  for (const x of [{ judul: '' }, { judul: 'x'.repeat(201) }, { bidang: 'Lain' }, { status: 'X' }, { tenggat: '1/2/2026' }, { npsn: '12' }]) assert.equal(g.post({ aksi: 'tlSimpan', token, isi: { ...TL, ...x } }).kode, 'ISI');
  assert.equal(g.post({ aksi: 'tlSimpan', token, isi: { ...TL, id: 'TL-tidak-ada' } }).kode, 'TIDAK_ADA');
  assert.equal(g.post({ aksi: 'tlCatatan', token, id: 'x', teks: ' ' }).kode, 'ISI');
});

test('pembuat dan waktu tidak dapat dipalsukan dari klien', () => {
  const { g, token } = siap();
  const a = g.post({ aksi: 'tlSimpan', token, isi: { ...TL, dibuat_oleh: 'Orang lain', dibuat_pada: '2000-01-01' } });
  assert.equal(a.isi.dibuat_oleh, 'Kepala Bidang');
  assert.notEqual(a.isi.dibuat_pada, '2000-01-01');
});

test('teks berawalan rumus tidak dijalankan sebagai rumus', () => {
  const { g, token } = siap();
  g.post({ aksi: 'tlSimpan', token, isi: { ...TL, judul: '=IMPORTXML("http://contoh.test","//a")', penanggung: '+62812', uraian: '@SUM(1)' } });
  const isi = JSON.stringify(g.lembar.get('Tindak Lanjut').d);
  assert.ok(!isi.includes('#RUMUS!'));
  assert.ok(!JSON.stringify(g.lembar.get('Log').d).includes('#RUMUS!'));
  const t = g.post({ aksi: 'data', token }).isi.tabel.tindak_lanjut;
  assert.equal(t.baris[0][t.kolom.indexOf('penanggung')], '+62812');
});

test('peran dibatasi: operator tidak menghapus, hanya admin mengubah pengaturan', () => {
  const o = siap('operator'), p = siap('pimpinan'), a = siap('admin');
  const id = o.g.post({ aksi: 'tlSimpan', token: o.token, isi: TL }).isi.id;
  assert.equal(o.g.post({ aksi: 'tlHapus', token: o.token, id }).kode, 'IZIN');
  assert.equal(p.g.post({ aksi: 'pengaturan', token: p.token, isi: { 'profil.nama_daerah': 'X' } }).kode, 'IZIN');
  assert.equal(a.g.post({ aksi: 'pengaturan', token: a.token, isi: { 'profil.nama_daerah': 'Kabupaten Baru', 'acuan.murid_per_rombel': '30' } }).ok, true);
  const b = buatBasis(a.g.post({ aksi: 'data', token: a.token }).isi.tabel);
  assert.equal(b.profil.nama_daerah, 'Kabupaten Baru');
  assert.equal(b.acuan.murid_per_rombel, 30);
  assert.equal(a.g.post({ aksi: 'pengaturan', token: a.token, isi: { 'lain.x': '1' } }).kode, 'ISI');
  assert.equal(a.g.post({ aksi: 'pengaturan', token: a.token, isi: { 'acuan.toilet_l': 'banyak' } }).kode, 'ISI');
});

test('galat tak terduga tidak membocorkan rincian', () => {
  const { g } = siap();
  assert.equal(g.post('{bukan json').kode, 'FORMAT');
  assert.equal(g.post('null').kode, 'FORMAT');
  g.lembar.delete('Pengaturan');
  g.ctx.bacaTabel_ = () => { throw new Error('rahasia internal'); };
  const r = g.get({ aksi: 'publik' });
  assert.equal(r.kode, 'SERVER');
  assert.ok(!r.pesan.includes('rahasia'));
});

test('kolom boleh digeser dan angka gaya Indonesia terbaca', () => {
  const { g } = siap();
  const l = g.lembar.get('BOS');
  l.d = l.d.slice(0, 2).map((b) => ['catatan bebas', ...b]);
  l.d[0][0] = 'Kolom Bantu';
  const i = l.d[0].indexOf('Alokasi'), n = l.d[0].indexOf('NPSN'), t = l.d[0].indexOf('Tanggal Lapor Tahap 1');
  l.d[1][i] = 'Rp 112.800.000'; l.d[1][n] = 123; l.d[1][t] = '31/07/2022';
  const r = g.ctx.bacaObjek_('bos')[0];
  assert.equal(r.alokasi, 112800000);
  assert.equal(r.npsn, '00000123');
  assert.equal(r.lapor_t1, '2022-07-31');
});

test('Periksa data menemukan kesalahan isian', () => {
  const { g } = siap();
  g.ctx.periksaData();
  assert.equal(g.lembar.get('Hasil Periksa').d.length, 1, 'data simulasi harus bersih');
  g.lembar.get('Guru').d[1][2] = 99;
  g.lembar.get('Murid').d[1][0] = '12345678';
  g.lembar.get('Sekolah').d[1][5] = 'Negri';
  g.ctx.periksaData();
  const m = g.lembar.get('Hasil Periksa').d.slice(1).map((b) => b[2]).join('\n');
  assert.match(m, /berbeda dengan jumlah menurut tugas/);
  assert.match(m, /belum terdaftar di tab Sekolah/);
  assert.match(m, /Status harus salah satu dari/);
});

test('Siapkan semua tab aman dijalankan berulang', () => {
  const { g } = siap();
  const sebelum = JSON.stringify([...g.lembar].map(([n, l]) => [n, l.d.length, l.d[0]?.length]));
  g.ctx.siapkanTab();
  assert.equal(JSON.stringify([...g.lembar].map(([n, l]) => [n, l.d.length, l.d[0]?.length])), sebelum);
});
