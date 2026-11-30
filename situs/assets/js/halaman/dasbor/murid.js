import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, lencana, metode } from '../../komponen/umum.js';
import { temuanMurid } from '../../layanan/temuan.js';
import { angka, persen } from '../../inti/format.js';

mulaiDasbor({
  kunci: 'murid', judul: 'Murid', tanya: 'Jumlah, kepadatan kelas, partisipasi, dan arus murid.',
  render(c) {
    const { ag, a } = c, m = ag.murid, k = ag.khusus, n = c.kec.map((x) => x.nama);
    const apsKec = c.f.st ? [] : c.kec.map((x) => ({ nama: x.nama, p: c.b.penduduk(c.tahun, x.nama) })).filter((x) => x.p);
    return html`${papanAngka([
      { label: 'Murid', nilai: angka(m.total), ket: `${angka(m.l)} laki-laki, ${angka(m.p)} perempuan` },
      { label: 'Rombel', nilai: angka(m.rombel), ket: `${angka(m.rasio, 1)} murid per rombel` },
      { label: 'Sekolah padat', nilai: angka(m.padat), ket: `ada kelas di atas ${a.murid_per_rombel} murid` },
      { label: 'Penerima PIP', nilai: persen(k.pipPersen), ket: `${angka(k.pip)} murid` },
      { label: 'Putus sekolah', nilai: angka(k.putus), ket: `${angka(k.putusPerSeribu, 1)} per seribu murid` },
      { label: 'Lanjut ke SMP/MTs', nilai: persen(k.lanjutPersen), ket: `${angka(k.lulus - k.lanjut_smp)} lulusan tidak lanjut` },
      { label: 'Berkebutuhan khusus', nilai: angka(k.abk), satuan: 'murid' },
      c.pdd && { label: 'Partisipasi 7–12', nilai: persen(c.pdd.aps, 2), ket: `${angka(c.pdd.ats)} anak tidak sekolah` },
    ])}
    ${lembar('Temuan', '', daftarTemuan(c, temuanMurid(ag, c.kec, c.pdd, a, c.lalu)))}
    <div class="kisi">
      <div class="lembar k6" id="tren">${grafik({ jenis: 'garis', judul: 'Perkembangan jumlah murid', kategori: c.riwayat.map(String), labelKategori: 'Tahun', area: true, seri: [{ nama: 'Murid', warna: 1, nilai: c.tren((x) => x.murid.total) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Murid kelas 1 dan kelas 6', sub: 'Bila murid baru lebih sedikit dari lulusan, jumlah murid akan turun', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Kelas 1', warna: 1, nilai: c.tren((x) => x.murid.kelas[0].total) }, { nama: 'Kelas 6', warna: 2, nilai: c.tren((x) => x.murid.kelas[5].total) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', mode: 'grup', judul: 'Murid per kelas', kategori: m.kelas.map((x) => `Kelas ${x.kelas}`), seri: [{ nama: 'Laki-laki', warna: 1, nilai: m.kelas.map((x) => x.l) }, { nama: 'Perempuan', warna: 2, nilai: m.kelas.map((x) => x.p) }] })}</div>
      <div class="lembar k6" id="kepadatan">${grafik({ jenis: 'batang', judul: 'Rata-rata murid per rombel', format: 'desimal', kategori: n, seri: [{ nama: 'Murid per rombel', warna: 1, nilai: c.kec.map((x) => x.ag.murid.rasio) }], acuan: { nilai: a.murid_per_rombel, label: `Batas ${a.murid_per_rombel}` }, tip: (i) => [{ nilai: angka(c.kec[i].ag.murid.padat), nama: 'sekolah punya kelas di atas batas' }] })}</div>
      ${apsKec.length ? html`<div class="lembar k6" id="partisipasi">${grafik({ jenis: 'batang', judul: 'Anak usia 7–12 tahun tidak sekolah', sub: 'Jumlah anak menurut data penduduk', kategori: apsKec.map((x) => x.nama), seri: [{ nama: 'Anak tidak sekolah', warna: 2, nilai: apsKec.map((x) => x.p.ats) }], tip: (i) => [{ nilai: persen(apsKec[i].p.aps, 2), nama: 'angka partisipasi sekolah' }] })}</div>` : ''}
      <div class="lembar k6" id="arus">${grafik({ jenis: 'batang', mode: 'grup', judul: 'Putus sekolah dan mengulang', sub: 'Jumlah murid tahun berjalan', kategori: n, seri: [{ nama: 'Putus sekolah', warna: 2, nilai: c.kec.map((x) => x.ag.khusus.putus) }, { nama: 'Mengulang', warna: 3, nilai: c.kec.map((x) => x.ag.khusus.mengulang) }] })}</div>
      ${lembar('Sekolah menurut kepadatan', 'Kelas terpadat adalah rata-rata murid per rombel pada tingkat kelas yang paling padat.', tabel({ judul: 'Kepadatan sekolah', baris: c.rows.filter((r) => r.murid), unduh: `murid-${c.tahun}`, kolom: [
        { judul: 'Sekolah', nilai: (r) => r.nama, tampil: (r) => c.sekolah(r) }, { judul: 'Kecamatan', nilai: (r) => r.kecamatan },
        ...[['Murid', (r) => r.murid.total, 0], ['Rombel', (r) => r.murid.rombel, 0], ['Murid/rombel', (r) => r.murid.rasio, 1], ['Kelas terpadat', (r) => r.murid.rasioMaks, 1], ['PIP', (r) => r.khusus?.pip ?? null, 0], ['Putus', (r) => r.khusus?.putus ?? null, 0]].map(([judul, nilai, d]) => ({ judul, nilai, angka: true, tampil: (r) => angka(nilai(r), d) })),
        { judul: 'Keadaan', nilai: (r) => (r.murid.rasioMaks > a.murid_per_rombel ? 'Padat' : r.murid.total < a.sekolah_kecil ? 'Kecil' : 'Normal'), tampil: (r) => (r.murid.rasioMaks > a.murid_per_rombel ? lencana('serius', 'Padat') : r.murid.total < a.sekolah_kecil ? lencana('waspada', 'Kecil') : lencana('baik', 'Normal')) }] }))}
    </div>
    ${metode(['Murid per rombel = jumlah murid dibagi jumlah rombel.', `Sekolah padat = ada tingkat kelas dengan rata-rata di atas ${a.murid_per_rombel} murid per rombel (Kepmendikdasmen 14/2026, kondisi normal).`, 'Angka partisipasi sekolah memakai data penduduk kecamatan, sehingga tidak ditampilkan saat disaring menurut status sekolah.', 'Putus sekolah dihitung dari murid yang keluar tanpa melanjutkan pada tahun berjalan.'])}`;
  },
});
