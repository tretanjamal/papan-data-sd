import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, metode } from '../../komponen/umum.js';
import { temuanSarpras } from '../../layanan/temuan.js';
import { JENIS_RUANG } from '../../inti/acuan.js';
import { angka, persen, rupiahRingkas } from '../../inti/format.js';

export const SERI_KONDISI = [['Baik', 'o4', 'baik'], ['Rusak ringan', 'o2', 'rusak_ringan'], ['Rusak sedang', 'serius', 'rusak_sedang'], ['Rusak berat', 'kritis', 'rusak_berat']];
mulaiDasbor({
  kunci: 'sarpras', judul: 'Sarana prasarana', tanya: 'Kondisi ruang, kecukupan, sanitasi, utilitas, dan lahan.',
  tombol: (c) => html`<a class="tombol" href="${c.ke('dasbor/simulasi/rehabilitasi/')}">Simulasikan anggaran rehabilitasi</a>`,
  render(c) {
    const r = c.ag.ruang, f = c.ag.fasilitas, n = c.kec.map((x) => x.nama);
    const jenis = Object.entries(JENIS_RUANG).filter(([k]) => r.jenis[k].total > 0);
    const bagian = (o, urut) => urut.map(([nama, warna, gelap]) => ({ nama, warna, gelap, nilai: o[nama] || 0 }));
    return html`${papanAngka([
      { label: 'Ruang kelas', nilai: angka(r.kelas.total), ket: `untuk ${angka(c.ag.murid.rombel)} rombel` },
      { label: 'Layak pakai', nilai: persen(r.layakPersen), ket: `${angka(r.kelas.layak)} ruang baik dan rusak ringan` },
      { label: 'Rusak berat', nilai: angka(r.kelas.rusak_berat), ket: `di ${angka(r.sekolahRB)} sekolah` },
      { label: 'Rusak sedang', nilai: angka(r.kelas.rusak_sedang) },
      { label: 'Kekurangan ruang kelas', nilai: angka(r.kurang), ket: `di ${angka(r.sekolahKurang)} sekolah` },
      { label: 'Estimasi rehabilitasi', nilai: rupiahRingkas(r.biayaRehab), ket: 'rusak sedang dan berat' },
      { label: 'Tanpa perpustakaan layak', nilai: angka(r.tanpaPerpus), satuan: 'sekolah' },
      { label: 'Toilet belum cukup', nilai: angka(r.toiletKurang), satuan: 'sekolah' },
    ])}
    ${lembar('Temuan', '', daftarTemuan(c, temuanSarpras(c.ag, c.kec, c.a)))}
    <div class="kisi">
      <div class="lembar k6" id="ruang">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Kondisi ruang kelas per kecamatan', kategori: n, seri: SERI_KONDISI.map(([nama, warna, k]) => ({ nama, warna, nilai: c.kec.map((x) => x.ag.ruang.kelas[k]) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Kondisi menurut jenis ruang', kategori: jenis.map(([, l]) => l), seri: SERI_KONDISI.map(([nama, warna, k]) => ({ nama, warna, nilai: jenis.map(([j]) => r.jenis[j][k]) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Ruang kelas layak dari tahun ke tahun', format: 'persen', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Layak', warna: 1, nilai: c.tren((x) => x.ruang.layakPersen) }], acuan: c.b.target(c.tahun).kelas_layak ? { nilai: c.b.target(c.tahun).kelas_layak, label: `Target ${c.tahun}` } : null })}</div>
      <div class="lembar k6" id="sanitasi">${grafik({ jenis: 'batang', judul: 'Sekolah dengan toilet belum cukup', sub: `Acuan 1 toilet layak per ${c.a.toilet_l} murid laki-laki dan ${c.a.toilet_p} murid perempuan`, kategori: n, seri: [{ nama: 'Sekolah', warna: 1, nilai: c.kec.map((x) => x.ag.ruang.toiletKurang) }], tip: (i) => [{ nilai: angka(c.kec[i].ag.ruang.sekolah), nama: 'sekolah melapor' }] })}</div>
      <section id="utilitas" style="grid-column:1/-1"><h2>Utilitas, perangkat, dan lahan</h2><div class="kisi">
        <div class="lembar k6">${grafik({ jenis: 'pita', judul: 'Internet', bagian: bagian(f.internet, [['Baik', 'o4'], ['Lemah', 'o1', true], ['Tidak ada', 'kritis']]) })}</div>
        <div class="lembar k6">${grafik({ jenis: 'pita', judul: 'Air bersih', bagian: bagian(f.air, [['Layak', 'o4'], ['Tidak layak', 'serius', true], ['Tidak ada', 'kritis']]) })}</div>
        <div class="lembar k6">${grafik({ jenis: 'pita', judul: 'Listrik', bagian: bagian(f.listrik, [['PLN', 'o4'], ['Non-PLN', 'o1', true], ['Tidak ada', 'kritis']]) })}</div>
        <div class="lembar k6" id="lahan">${grafik({ jenis: 'pita', judul: 'Status lahan', bagian: bagian(f.lahan, [['Bersertifikat', 'o4'], ['Belum bersertifikat', 'o1', true], ['Pinjam/sengketa', 'kritis']]) })}</div></div>
        ${papanAngka([{ label: 'Laptop/Chromebook', nilai: angka(f.laptop), ket: f.laptop ? `${angka(c.ag.murid.total / f.laptop, 1)} murid per perangkat` : '' }, { label: 'Papan interaktif digital', nilai: angka(f.papanDigital), ket: `di ${angka(f.denganPapan)} sekolah` }, { label: 'Meja kursi murid kurang', nilai: angka(f.kurangMeja), satuan: 'sekolah' }, { label: 'Akses difabel', nilai: angka(f.difabel), satuan: 'sekolah' }, { label: 'Sarana cuci tangan', nilai: angka(f.cuciTangan), satuan: 'sekolah' }])}</section>
      ${lembar('Kondisi per sekolah', '', tabel({ judul: 'Sarpras per sekolah', baris: c.rows.filter((x) => x.ruang), unduh: `sarpras-${c.tahun}`, kolom: [
        { judul: 'Sekolah', nilai: (x) => x.nama, tampil: (x) => c.sekolah(x) }, { judul: 'Kecamatan', nilai: (x) => x.kecamatan },
        ...[['Ruang', (x) => x.ruang.kelas.total], ['Rusak berat', (x) => x.ruang.kelas.rusak_berat], ['Rusak sedang', (x) => x.ruang.kelas.rusak_sedang], ['Kurang ruang', (x) => x.ruang.kurang]].map(([judul, nilai]) => ({ judul, nilai, angka: true, tampil: (x) => angka(nilai(x)) })),
        { judul: 'Toilet', nilai: (x) => (x.ruang.toilet.cukup === null ? '–' : x.ruang.toilet.cukup ? 'Cukup' : 'Kurang') }, { judul: 'Internet', nilai: (x) => x.fasilitas?.internet ?? '–' }, { judul: 'Lahan', nilai: (x) => x.fasilitas?.lahan ?? '–' },
        { judul: 'Estimasi', angka: true, nilai: (x) => x.ruang.biayaRehab, tampil: (x) => (x.ruang.biayaRehab ? rupiahRingkas(x.ruang.biayaRehab) : '–') }] }))}
    </div>
    ${metode(['Layak = baik dan rusak ringan. Rusak sedang dan rusak berat dihitung tidak layak.', 'Kekurangan ruang kelas = rombel dikurangi seluruh ruang kelas, termasuk yang rusak.', `Estimasi biaya memakai ${rupiahRingkas(c.a.biaya_rb)} per ruang rusak berat dan ${rupiahRingkas(c.a.biaya_rs)} per ruang rusak sedang. Angka ini asumsi dan dapat diubah di Pengaturan.`])}`;
  },
});
