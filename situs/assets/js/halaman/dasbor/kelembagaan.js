import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, lencana, AKR } from '../../komponen/umum.js';
import { temuanKelembagaan } from '../../layanan/temuan.js';
import { angka, persen } from '../../inti/format.js';

mulaiDasbor({
  kunci: 'kelembagaan', judul: 'Kelembagaan', tanya: 'Jumlah, status, akreditasi, kepemimpinan, dan keterjangkauan sekolah.',
  render(c) {
    const s = c.ag.sekolah, n = c.kec.map((k) => k.nama);
    const ukuran = [['< 60', 0, 60], ['60–119', 60, 120], ['120–167', 120, 168], ['168–335', 168, 336], ['336 ke atas', 336, 1e9]];
    return html`${papanAngka([
      { label: 'Sekolah', nilai: angka(s.total), ket: `${angka(s.negeri)} negeri, ${angka(s.swasta)} swasta` },
      { label: 'Terakreditasi A atau B', nilai: persen(s.akreditasiAB), ket: `${angka(s.akreditasi.A)} A, ${angka(s.akreditasi.B)} B` },
      { label: 'Akreditasi C atau belum', nilai: angka(s.akreditasi.C + s.akreditasi.TT), satuan: 'sekolah' },
      { label: 'Kepala sekolah definitif', nilai: persen((s.kepsek.Definitif / (s.total || 1)) * 100, 0), ket: `${angka(s.kepsek.Plt)} Plt, ${angka(s.kepsek.Kosong)} kosong` },
      { label: 'Akses sulit', nilai: angka(s.akses.Sulit + s.akses['Sangat sulit']), satuan: 'sekolah', ket: `${angka(s.akses['Sangat sulit'])} sangat sulit` },
      { label: 'Sekolah kecil', nilai: angka(c.ag.murid.kecil), satuan: 'sekolah', ket: `kurang dari ${c.a.sekolah_kecil} murid` },
    ])}
    ${lembar('Temuan', '', daftarTemuan(c, temuanKelembagaan(c.ag, c.kec)))}
    <div class="kisi">
      <div class="lembar k6" id="akreditasi">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Akreditasi per kecamatan', sub: 'Porsi sekolah', kategori: n, seri: [['A', 'o4', 'A'], ['B', 'o3', 'B'], ['C', 'o1', 'C'], ['Belum', 'abu', 'TT']].map(([nama, warna, k]) => ({ nama, warna, nilai: c.kec.map((x) => x.ag.sekolah.akreditasi[k]) })) })}</div>
      <div class="lembar k6" id="kepsek">${grafik({ jenis: 'batang', judul: 'Sekolah tanpa kepala sekolah definitif', sub: 'Dijabat Plt atau kosong', kategori: n, seri: [{ nama: 'Plt', warna: 4, nilai: c.kec.map((x) => x.ag.sekolah.kepsek.Plt) }, { nama: 'Kosong', warna: 2, nilai: c.kec.map((x) => x.ag.sekolah.kepsek.Kosong) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', judul: 'Sebaran ukuran sekolah', sub: 'Jumlah sekolah menurut jumlah murid', kategori: ukuran.map((u) => u[0]), seri: [{ nama: 'Sekolah', warna: 1, nilai: ukuran.map(([, a, z]) => c.rows.filter((r) => r.murid && r.murid.total >= a && r.murid.total < z).length) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'tumpuk', judul: 'Keterjangkauan sekolah', sub: 'Jumlah sekolah dengan akses sulit', kategori: n, seri: [{ nama: 'Sulit', warna: 'o1', nilai: c.kec.map((x) => x.ag.sekolah.akses.Sulit) }, { nama: 'Sangat sulit', warna: 'o4', nilai: c.kec.map((x) => x.ag.sekolah.akses['Sangat sulit']) }] })}</div>
      ${lembar('Daftar sekolah', '', tabel({ judul: 'Daftar sekolah', baris: c.rows, unduh: `kelembagaan-${c.tahun}`, kolom: [
        { judul: 'Sekolah', nilai: (r) => r.nama, tampil: (r) => c.sekolah(r) }, { judul: 'NPSN', nilai: (r) => r.npsn }, { judul: 'Kecamatan', nilai: (r) => r.kecamatan }, { judul: 'Status', nilai: (r) => r.status },
        { judul: 'Akreditasi', nilai: (r) => r.akreditasi, tampil: (r) => AKR[r.akreditasi] }, { judul: 'Kepala sekolah', nilai: (r) => r.kepsek, tampil: (r) => (r.kepsek === 'Definitif' ? r.kepsek : lencana(r.kepsek === 'Kosong' ? 'serius' : 'waspada', r.kepsek)) },
        { judul: 'Akses', nilai: (r) => r.akses }, { judul: 'Murid', angka: true, nilai: (r) => r.murid?.total ?? null, tampil: (r) => angka(r.murid?.total) }, { judul: 'Guru', angka: true, nilai: (r) => r.guru?.total ?? null, tampil: (r) => angka(r.guru?.total) }] }))}
    </div>`;
  },
});
