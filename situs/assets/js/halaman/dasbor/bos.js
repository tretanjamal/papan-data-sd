import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, lencana, metode } from '../../komponen/umum.js';
import { temuanBos } from '../../layanan/temuan.js';
import { KOMPONEN_BOS } from '../../inti/acuan.js';
import { angka, persen, rupiahRingkas, rupiah, tanggal } from '../../inti/format.js';

const catatan = (r, a) => {
  const b = r.bos, t = [];
  if (b.patuh && !b.patuh.honor) t.push(`Honor ${persen(b.porsi.honor)}, batas ${b.batasHonor}%`);
  if (b.patuh && !b.patuh.sarpras) t.push(`Pemeliharaan ${persen(b.porsi.sarpras)}, batas ${a.bos_sarpras_maks}%`);
  if (b.patuh && !b.patuh.buku) t.push(`Buku ${persen(b.porsi.buku)}, minimal ${a.bos_buku_min}%`);
  if (b.laporan.kode === 'gugur' || b.laporan.kode === 'terlambat') t.push(b.laporan.label);
  return t;
};
mulaiDasbor({
  kunci: 'bos', judul: 'Dana BOS', tanya: (c) => `Penyaluran, serapan, kepatuhan komponen, dan pelaporan BOS Reguler tahun anggaran ${c.tahun}.`,
  render(c) {
    const b = c.ag.bos, n = c.kec.map((x) => x.nama), a = c.a;
    const komp = Object.entries(KOMPONEN_BOS).sort((x, y) => b.komponen[y[0]].rencana - b.komponen[x[0]].rencana);
    const bina = c.rows.filter((r) => r.bos && catatan(r, a).length);
    return html`${papanAngka([
      { label: 'Alokasi', nilai: rupiahRingkas(b.alokasi), ket: `${angka(b.sekolah)} sekolah` },
      { label: 'Diterima', nilai: rupiahRingkas(b.terima), ket: `tahap I ${rupiahRingkas(b.terima_t1)}, II ${rupiahRingkas(b.terima_t2)}` },
      { label: 'Realisasi', nilai: rupiahRingkas(b.realisasi) },
      { label: 'Serapan', nilai: persen(b.serapan), ket: `sisa ${rupiahRingkas(b.sisa)}` },
      { label: 'Patuh tiga komponen', nilai: persen(b.patuhPersen, 0), ket: `${angka(b.patuhSemua)} dari ${angka(b.dinilai)} sekolah` },
      { label: 'Lapor tahap I tepat waktu', nilai: angka(b.laporan.tepat), satuan: 'sekolah', ket: `${angka(b.laporan.terlambat)} terlambat, ${angka(b.laporan.gugur)} gugur` },
      { label: 'Serapan tahap I rendah', nilai: angka(b.serapRendah), satuan: 'sekolah', ket: `di bawah ${a.bos_serap_t1}%` },
      { label: 'Biaya per murid', nilai: c.ag.murid.total ? rupiahRingkas(b.realisasi / c.ag.murid.total) : '–', ket: 'realisasi dibagi murid' },
    ])}
    ${lembar('Temuan', '', daftarTemuan(c, temuanBos(c.ag, c.kec, a, c.tahun)))}
    <div class="kisi">
      <div class="lembar k6" id="serapan">${grafik({ jenis: 'batang', judul: 'Serapan per kecamatan', sub: 'Realisasi dibagi dana diterima', format: 'persen', maks: 100, kategori: n, seri: [{ nama: 'Serapan', warna: 1, nilai: c.kec.map((x) => x.ag.bos.serapan) }], tip: (i) => [{ nilai: rupiahRingkas(c.kec[i].ag.bos.sisa), nama: 'sisa dana' }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'grup', judul: 'Rencana dan realisasi per komponen', format: 'rupiah', kategori: komp.map(([, l]) => l), seri: [{ nama: 'Realisasi', warna: 1, nilai: komp.map(([k]) => b.komponen[k].realisasi) }, { nama: 'Rencana', warna: 'abu', nilai: komp.map(([k]) => b.komponen[k].rencana) }] })}</div>
      <div class="lembar k6" id="kepatuhan">${grafik({ jenis: 'batang', mode: 'grup', judul: 'Sekolah tidak memenuhi batas komponen', sub: 'Jumlah sekolah per jenis ketidakpatuhan', kategori: n, seri: [{ nama: `Buku di bawah ${a.bos_buku_min}%`, warna: 1, nilai: c.kec.map((x) => x.ag.bos.langgar.buku) }, { nama: `Pemeliharaan di atas ${a.bos_sarpras_maks}%`, warna: 2, nilai: c.kec.map((x) => x.ag.bos.langgar.sarpras) }, { nama: 'Honor di atas batas', warna: 3, nilai: c.kec.map((x) => x.ag.bos.langgar.honor) }] })}</div>
      <div class="lembar k6" id="laporan">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Ketepatan laporan tahap I', sub: 'Tenggat 31 Juli. Lewat 25 Oktober, tahap II gugur', kategori: n, seri: [['Tepat waktu', 'o4', 'tepat'], ['Terlambat', 'waspada', 'terlambat'], ['Gugur', 'kritis', 'gugur'], ['Belum jatuh tempo', 'abu', 'menunggu']].map(([nama, warna, k]) => ({ nama, warna, nilai: c.kec.map((x) => x.ag.bos.laporan[k]) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'sebar', judul: 'Porsi honor dan buku per sekolah', sub: 'Setiap titik satu sekolah. Sasaran: kanan garis buku, bawah garis honor', sumbuX: { nama: 'Porsi buku (%)', format: 'angka', min: 0 }, sumbuY: { nama: 'Porsi honor (%)', format: 'angka', min: 0 }, grup: [{ nama: 'Negeri', warna: 1 }, { nama: 'Swasta', warna: 2 }], acuanX: { nilai: a.bos_buku_min, label: `Buku ${a.bos_buku_min}%` }, acuanY: { nilai: a.bos_honor_negeri, label: `Honor negeri ${a.bos_honor_negeri}%` }, titik: c.rows.filter((r) => r.bos?.porsi).map((r) => ({ x: r.bos.porsi.buku, y: r.bos.porsi.honor, g: r.status === 'Negeri' ? 0 : 1, nama: r.nama, tautan: c.ke('dasbor/sekolah/', { npsn: r.npsn }) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Serapan dari tahun ke tahun', sub: `Tahun ${c.b.tahun[0]} masih berjalan`, format: 'persen', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Serapan', warna: 1, nilai: c.tren((x) => x.bos.serapan) }] })}</div>
      ${lembar('Sekolah yang perlu pembinaan', `${angka(bina.length)} sekolah memiliki catatan kepatuhan atau pelaporan.`, tabel({ judul: 'Pembinaan BOS', baris: bina, unduh: `pembinaan-bos-${c.tahun}`, kosong: 'Semua sekolah memenuhi ketentuan.', kolom: [
        { judul: 'Sekolah', nilai: (r) => r.nama, tampil: (r) => c.sekolah(r) }, { judul: 'Kecamatan', nilai: (r) => r.kecamatan },
        { judul: 'Alokasi', angka: true, nilai: (r) => r.bos.alokasi, tampil: (r) => rupiah(r.bos.alokasi) }, { judul: 'Serapan', angka: true, nilai: (r) => r.bos.serapan, tampil: (r) => persen(r.bos.serapan) },
        { judul: 'Lapor tahap I', nilai: (r) => r.bos.lapor_t1 ?? '', tampil: (r) => (r.bos.laporan.kode === 'gugur' ? lencana('kritis', 'Gugur') : r.bos.laporan.kode === 'terlambat' ? lencana('waspada', tanggal(r.bos.lapor_t1)) : tanggal(r.bos.lapor_t1)) },
        { judul: 'Catatan', nilai: (r) => catatan(r, a).join('; '), tampil: (r) => html`${catatan(r, a).map((t) => html`<div>${t}</div>`)}` }] }))}
    </div>
    ${metode(['Batas komponen mengikuti Permendikdasmen 8/2026 Pasal 42. Penyebutnya seluruh alokasi BOS Reguler yang diterima sekolah dalam setahun.', 'Porsi buku dibaca dari komponen pengembangan perpustakaan. Aturan mensyaratkan 10% untuk penyediaan buku, jadi periksa rinciannya di ARKAS.', 'Selama tahun berjalan, porsi buku wajar masih di bawah batas. Penilaian akhir dilakukan setelah tutup tahun.', 'Tenggat dan pemotongan laporan tahap I mengikuti Pasal 56, 59, dan 60. Pemotongan diterapkan pada penyaluran tahap II.'])}`;
  },
});
