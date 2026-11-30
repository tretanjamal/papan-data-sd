import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buatBasis, hitungMurid, hitungGuru, hitungRuang, hitungBos, kebutuhanGuru, statusLaporan } from '../situs/assets/js/layanan/rekap.js';
import { indeks, skorSekolah, bobotBawaan, bacaBobot, urutPrioritas } from '../situs/assets/js/layanan/prioritas.js';
import { simulasiRehab, simulasiGuru, kajianPenggabungan, proyeksiMurid, jarakKm } from '../situs/assets/js/layanan/simulasi.js';
import { temuanSemua } from '../situs/assets/js/layanan/temuan.js';
import { kejanggalan } from '../situs/assets/js/layanan/kualitas.js';
import { statusProgram } from '../situs/assets/js/layanan/program.js';
import { ACUAN } from '../situs/assets/js/inti/acuan.js';

const a = Object.fromEntries(Object.entries(ACUAN).map(([k, v]) => [k, v.nilai]));
const { tabel } = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
const b = buatBasis(tabel), rows = b.rekap(2026), ag = b.agregat(rows);

test('murid: rasio dan kelas terpadat', () => {
  const m = hitungMurid({ k1_l: 20, k1_p: 12, k1_rombel: 1, k2_l: 10, k2_p: 10, k2_rombel: 1 });
  assert.equal(m.total, 52); assert.equal(m.rasio, 26); assert.equal(m.rasioMaks, 32);
  assert.equal(hitungMurid(undefined), null);
});

test('guru: kebutuhan dan kekurangan tidak saling menutup antarjenis', () => {
  assert.deepEqual(kebutuhanGuru(6, a), { kelas: 6, pai: 1, pjok: 1, total: 8 });
  assert.deepEqual(kebutuhanGuru(7, a), { kelas: 7, pai: 2, pjok: 2, total: 11 });
  const g = hitungGuru({ pns: 8, guru_kelas: 8, guru_pai: 0, guru_pjok: 0 }, { total: 100, rombel: 6 }, a);
  assert.equal(g.selisih.kelas, 2); assert.equal(g.kurang, 2);
});

test('ruang: layak hanya baik dan rusak ringan', () => {
  const r = hitungRuang({ kelas__baik: 3, kelas__rusak_ringan: 1, kelas__rusak_sedang: 1, kelas__rusak_berat: 1, toilet_l__baik: 1, toilet_p__baik: 1 }, { l: 60, p: 51, total: 111, rombel: 8 }, a);
  assert.equal(r.kelas.layak, 4); assert.equal(r.kurang, 2);
  assert.equal(r.toilet.cukup, false, '51 murid perempuan per 1 toilet melebihi 50');
  assert.equal(r.biayaRehab, a.biaya_rb + a.biaya_rs);
});

test('BOS: batas tepat di ambang dianggap patuh', () => {
  const bos = (x) => hitungBos({ alokasi: 1000, perpustakaan__realisasi: 100, sarpras__realisasi: 200, honor__realisasi: 200, lapor_t1: '2026-07-31', ...x }, 'Negeri', 2026, a);
  assert.equal(bos({}).patuhSemua, true);
  assert.equal(bos({ honor__realisasi: 201 }).patuh.honor, false);
  assert.equal(bos({ perpustakaan__realisasi: 99 }).patuh.buku, false);
  assert.equal(bos({ sarpras__realisasi: 201 }).patuh.sarpras, false);
  assert.equal(hitungBos({ alokasi: 1000, perpustakaan__realisasi: 100, honor__realisasi: 400 }, 'Swasta', 2026, a).patuh.honor, true);
  assert.equal(hitungBos({ alokasi: 0, honor__realisasi: 0 }, 'Negeri', 2026, a).patuh, null);
});

test('tenggat laporan BOS mengikuti Permendikdasmen 8/2026', () => {
  const s = (t, kini = '2026-12-01') => { const r = statusLaporan(t, 2026, kini); return [r.kode, r.potongan]; };
  assert.deepEqual(s('2026-07-31'), ['tepat', 0]);
  assert.deepEqual(s('2026-08-01'), ['terlambat', 2]);
  assert.deepEqual(s('2026-08-31'), ['terlambat', 2]);
  assert.deepEqual(s('2026-09-01'), ['terlambat', 3]);
  assert.deepEqual(s('2026-10-01'), ['terlambat', 4]);
  assert.deepEqual(s('2026-10-25'), ['terlambat', 4]);
  assert.deepEqual(s('2026-10-26'), ['gugur', 100]);
  assert.deepEqual(s(null, '2026-07-31'), ['menunggu', 0]);
  assert.deepEqual(s(null, '2026-08-01'), ['terlambat', 2]);
  assert.deepEqual(s(null, '2026-10-26'), ['gugur', 100]);
});

test('agregat sama dengan penjumlahan langsung dari tabel', () => {
  const i = (k) => tabel.murid.kolom.indexOf(k), t = tabel.murid.baris.filter((r) => r[i('tahun')] === 2026);
  const murid = t.reduce((s, r) => s + [1, 2, 3, 4, 5, 6].reduce((x, k) => x + r[i(`k${k}_l`)] + r[i(`k${k}_p`)], 0), 0);
  assert.equal(ag.murid.total, murid);
  const kec = b.perKecamatan(rows);
  assert.equal(kec.reduce((s, k) => s + k.ag.murid.total, 0), murid);
  assert.equal(kec.reduce((s, k) => s + k.ag.bos.realisasi, 0), ag.bos.realisasi);
  assert.equal(kec.reduce((s, k) => s + k.ag.guru.kurang, 0), ag.guru.kurang);
});

test('sekolah tanpa data tidak menurunkan rata-rata', () => {
  const r = { ...rows[0], mutu: { ...rows[0].mutu, literasi: 60 } }, kosong = { ...rows[1], mutu: null };
  assert.equal(b.agregat([r, kosong]).mutu.literasi, 60);
  const ks = b.agregat([]);
  assert.equal(ks.murid.rasio, null); assert.equal(ks.ruang.layakPersen, null); assert.equal(ks.bos.serapan, null);
});

test('sekolah nonaktif tidak dihitung', () => {
  const t = structuredClone(tabel), i = t.sekolah.kolom.indexOf('aktif');
  t.sekolah.baris[0][i] = 'Tidak';
  assert.equal(buatBasis(t).rekap(2026).length, rows.length - 1);
});

test('indeks prioritas 0–100 dan dimensi kosong dikeluarkan', () => {
  for (const x of urutPrioritas(rows, a)) { assert.ok(x.indeks >= 0 && x.indeks <= 100); for (const v of Object.values(x.skor)) assert.ok(v === null || (v >= 0 && v <= 100)); }
  assert.equal(indeks({ sarpras: 80, guru: null }, { sarpras: 50, guru: 50 }), 80);
  assert.equal(indeks({ sarpras: null }, { sarpras: 50 }), null);
  assert.deepEqual(bacaBobot({ b_sarpras: '0', b_guru: '0', b_mutu: '0', b_bos: '0', b_akses: '0' }), bobotBawaan());
  assert.equal(bacaBobot({ b_guru: '999' }).guru, 100);
  assert.equal(skorSekolah({ ...rows[0], guru: null }, a).guru, null);
});

test('rehabilitasi tidak melampaui anggaran dan mendahulukan rusak berat', () => {
  for (const x of [0, 1e8, 1e9, 5e9, 5e10]) for (const c of ['prioritas', 'rusak', 'manfaat']) {
    const h = simulasiRehab(rows, a, x, c);
    assert.ok(h.terpakai <= x);
    assert.equal(h.terpakai, h.rb * a.biaya_rb + h.rs * a.biaya_rs);
    assert.ok(h.layakAkhir >= h.layakAwal);
    for (const d of h.daftar) { assert.ok(d.rb <= d.sekolah.ruang.kelas.rusak_berat); assert.ok(d.rs <= d.sekolah.ruang.kelas.rusak_sedang); assert.equal(d.sekolah.status, 'Negeri'); }
  }
  const penuh = simulasiRehab(rows, a, 1e12);
  assert.equal(penuh.rb, penuh.rbTotal); assert.equal(penuh.rs, penuh.rsTotal); assert.equal(penuh.terpakai, penuh.kebutuhanTotal);
});

test('pemerataan guru tidak memindahkan lebih dari kelebihan atau kekurangan', () => {
  for (const j of ['kelas', 'pai', 'pjok']) {
    const h = simulasiGuru(rows, j, 15), keluar = new Map(), masuk = new Map();
    for (const p of h.pindah) { keluar.set(p.dari, (keluar.get(p.dari) ?? 0) + p.jumlah); masuk.set(p.ke, (masuk.get(p.ke) ?? 0) + p.jumlah); assert.ok(p.km <= 15); }
    for (const [r, n] of keluar) assert.ok(n <= r.guru.selisih[j]);
    for (const [r, n] of masuk) assert.ok(n <= -r.guru.selisih[j]);
    assert.equal(h.terpenuhi + h.sisaKurang, h.awalKurang);
  }
});

test('penggabungan hanya mengusulkan penerima yang cukup kursi dan dalam radius', () => {
  for (const x of kajianPenggabungan(rows, a)) {
    assert.ok(x.sekolah.murid.total < a.sekolah_kecil);
    if (x.penerima) { assert.ok(x.penerima.km <= a.jarak_gabung); assert.ok(x.penerima.kursi >= x.sekolah.murid.total); assert.notEqual(x.penerima.sekolah.id, x.sekolah.id); }
    if (x.layak) assert.equal(x.sekolah.akses, 'Biasa');
  }
  assert.ok(Math.abs(jarakKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 }) - 111.19) < 0.1);
});

test('proyeksi murid: kohor konstan tetap konstan', () => {
  const p = proyeksiMurid([2024, 2025, 2026].map((tahun) => ({ tahun, kelas: [10, 10, 10, 10, 10, 10] })), 3);
  assert.deepEqual(p.hasil.map((h) => h.total), [60, 60, 60]);
  assert.equal(proyeksiMurid([{ tahun: 2026, kelas: [1, 1, 1, 1, 1, 1] }]), null);
});

test('status program fisik', () => {
  const s = (fisik, kini) => statusProgram({ fisik, mulai: '2026-06-01', selesai: '2026-12-01' }, kini).label;
  assert.equal(s(0, '2026-05-01'), 'Belum mulai'); assert.equal(s(50, '2026-09-01'), 'Sesuai jadwal'); assert.equal(s(10, '2026-09-01'), 'Tertinggal');
  assert.equal(s(90, '2026-12-02'), 'Lewat tenggat'); assert.equal(s(100, '2027-01-01'), 'Selesai');
});

test('temuan menunjuk halaman yang benar-benar ada', () => {
  const t = temuanSemua({ ag, kec: b.perKecamatan(rows), pdd: b.penduduk(2026), a, lalu: b.agregat(b.rekap(2025)), tahun: 2026 });
  assert.ok(t.length > 10);
  for (const x of t) {
    assert.ok(['kritis', 'serius', 'waspada', 'baik'].includes(x.tingkat));
    assert.ok(!/NaN|undefined|null/.test(x.judul + x.uraian), x.judul);
    const [p, hash] = x.tautan.split('#');
    const url = new URL(`../situs/${p}index.html`, import.meta.url);
    assert.ok(existsSync(url), p);
    if (hash) { const skrip = readFileSync(new URL(`../situs/assets/js/halaman/${p.replace(/\/$/, '')}.js`, import.meta.url), 'utf8'); assert.match(skrip, new RegExp(`id[=:]\\s*["']${hash}["']`), x.tautan); }
  }
});

test('temuan aman untuk data kosong', () => {
  const ks = b.agregat([]);
  assert.deepEqual(temuanSemua({ ag: ks, kec: [], pdd: null, a, lalu: null, tahun: 2026 }), []);
});

test('data simulasi lolos pemeriksaan kejanggalan', () => {
  for (const th of b.tahun) assert.deepEqual(kejanggalan(b.rekap(th)), [], String(th));
});

test('penerbitan menolak cuplikan kosong atau bocor', async () => {
  const { periksaPublik } = await import('../alat/siapkan-terbit.mjs');
  const p = JSON.parse(readFileSync(new URL('../situs/data/publik-simulasi.json', import.meta.url)));
  assert.equal(periksaPublik({ ok: true, isi: p }), p);
  assert.throws(() => periksaPublik({ ok: false, pesan: 'x' }));
  assert.throws(() => periksaPublik({ ok: true, isi: { tabel: { ...p.tabel, sekolah: { kolom: [], baris: [] } } } }), /kosong/);
  assert.throws(() => periksaPublik({ ok: true, isi: { tabel: { ...p.tabel, pengguna: { kolom: [], baris: [] } } } }), /tertutup/);
});

test('repositori hanya memuat data simulasi', async () => {
  const s = JSON.parse(readFileSync(new URL('../situs/data/simulasi.json', import.meta.url)));
  assert.ok(s.tabel.sekolah.baris.every((r) => r[0].startsWith('99')));
  assert.equal(existsSync(new URL('../situs/data/publik.json', import.meta.url)), false);
});

test('nama sekolah kembar tidak pernah ditebak', async () => {
  const { cariSekolah, labelSekolah } = await import('../situs/assets/js/layanan/cari.js');
  const r = [{ npsn: '99000001', nama: 'MI Contoh' }, { npsn: '99000002', nama: 'MI Contoh' }, { npsn: '99000003', nama: 'SD Lain' }];
  assert.equal(cariSekolah(r, 'mi contoh'), null);
  for (const x of r) { assert.equal(cariSekolah(r, labelSekolah(x)), x); assert.equal(cariSekolah(r, x.npsn), x); }
  assert.equal(cariSekolah(r, 'sd lain'), r[2]);
  assert.equal(cariSekolah(r, '(99000009)'), null);
});
