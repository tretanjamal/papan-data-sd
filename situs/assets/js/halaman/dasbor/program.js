import { html } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, lencana, metode } from '../../komponen/umum.js';
import { statusProgram } from '../../layanan/program.js';
import { angka, rupiahRingkas, tanggal } from '../../inti/format.js';

const TINGKAT = { Selesai: 'baik', 'Sesuai jadwal': 'baik', 'Tertinggal': 'waspada', 'Lewat tenggat': 'kritis', 'Belum mulai': null };
mulaiDasbor({
  kunci: 'program', judul: 'Program fisik', tanya: (c) => `Pelaksanaan rehabilitasi, pembangunan, dan bantuan sarana tahun anggaran ${c.tahun}.`,
  render(c) {
    const sek = new Map(c.rows.map((r) => [r.npsn, r]));
    const p = (c.b.T.program ?? []).filter((x) => Number(x.tahun) === c.tahun && sek.has(String(x.npsn))).map((x) => ({ ...x, pagu: Number(x.pagu) || 0, fisik: Number(x.fisik) || 0, keuangan: Number(x.keuangan) || 0, r: sek.get(String(x.npsn)), s: statusProgram(x) }));
    const pagu = p.reduce((t, x) => t + x.pagu, 0), serap = p.reduce((t, x) => t + (x.pagu * x.keuangan) / 100, 0);
    const kel = (k) => [...new Set(p.map((x) => x[k]))].map((n) => ({ n, v: p.filter((x) => x[k] === n).reduce((t, x) => t + x.pagu, 0), j: p.filter((x) => x[k] === n).length })).sort((x, y) => y.v - x.v);
    const jenis = kel('jenis'), sumber = kel('sumber'), hit = (s) => p.filter((x) => x.s.label === s).length;
    return html`${papanAngka([{ label: 'Paket', nilai: angka(p.length) }, { label: 'Pagu', nilai: rupiahRingkas(pagu) }, { label: 'Realisasi keuangan', nilai: pagu ? `${angka((serap / pagu) * 100)}%` : '–', ket: rupiahRingkas(serap) }, { label: 'Rata-rata fisik', nilai: p.length ? `${angka(p.reduce((t, x) => t + x.fisik, 0) / p.length)}%` : '–' }, { label: 'Selesai', nilai: angka(hit('Selesai')), satuan: 'paket' }, { label: 'Tertinggal', nilai: angka(hit('Tertinggal')), satuan: 'paket' }, { label: 'Lewat tenggat', nilai: angka(hit('Lewat tenggat')), satuan: 'paket' }])}
    ${p.length ? html`<div class="kisi"><div class="lembar k6">${grafik({ jenis: 'batang', judul: 'Pagu menurut jenis', format: 'rupiah', kategori: jenis.map((x) => x.n), seri: [{ nama: 'Pagu', warna: 1, nilai: jenis.map((x) => x.v) }], tip: (i) => [{ nilai: angka(jenis[i].j), nama: 'paket' }] })}</div><div class="lembar k6">${grafik({ jenis: 'batang', judul: 'Pagu menurut sumber dana', format: 'rupiah', kategori: sumber.map((x) => x.n), seri: [{ nama: 'Pagu', warna: 1, nilai: sumber.map((x) => x.v) }], tip: (i) => [{ nilai: angka(sumber[i].j), nama: 'paket' }] })}</div>
    ${lembar('Daftar paket', '', tabel({ judul: 'Program fisik', baris: p, unduh: `program-${c.tahun}`, petunjuk: 'Cari sekolah, jenis, atau sumber dana', kolom: [{ judul: 'Sekolah', nilai: (x) => x.r.nama, tampil: (x) => c.sekolah(x.r) }, { judul: 'Kecamatan', nilai: (x) => x.r.kecamatan }, { judul: 'Jenis', nilai: (x) => x.jenis }, { judul: 'Sumber', nilai: (x) => x.sumber }, { judul: 'Pagu', angka: true, nilai: (x) => x.pagu, tampil: (x) => rupiahRingkas(x.pagu) }, { judul: 'Fisik', angka: true, nilai: (x) => x.fisik, tampil: (x) => `${x.fisik}%` }, { judul: 'Seharusnya', angka: true, nilai: (x) => x.s.harap, tampil: (x) => `${angka(x.s.harap)}%` }, { judul: 'Keuangan', angka: true, nilai: (x) => x.keuangan, tampil: (x) => `${x.keuangan}%` }, { judul: 'Selesai', nilai: (x) => x.selesai, tampil: (x) => tanggal(x.selesai) }, { judul: 'Status', nilai: (x) => x.s.label, tampil: (x) => (TINGKAT[x.s.label] ? lencana(TINGKAT[x.s.label], x.s.label) : x.s.label) }] }))}</div>` : html`<div class="lembar"><p class="kosong">Belum ada paket pada tahun ini. Tambahkan di tab Program pada spreadsheet.</p></div>`}
    ${metode(['Seharusnya = porsi waktu yang sudah berjalan antara tanggal mulai dan selesai, dihitung hari ini.', 'Tertinggal = progres fisik lebih rendah 15 poin atau lebih dari yang seharusnya.'])}`;
  },
});
