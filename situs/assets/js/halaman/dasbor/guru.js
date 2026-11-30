import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, metode } from '../../komponen/umum.js';
import { temuanGuru } from '../../layanan/temuan.js';
import { angka, persen } from '../../inti/format.js';

const tanda = (n) => (n > 0 ? `+${angka(n)}` : angka(n));
mulaiDasbor({
  kunci: 'guru', judul: 'Guru dan tendik', tanya: 'Ketersediaan, pemerataan, status, kualifikasi, dan proyeksi pensiun.',
  tombol: (c) => html`<a class="tombol" href="${c.ke('dasbor/simulasi/guru/')}">Simulasikan pemerataan</a>`,
  render(c) {
    const g = c.ag.guru, n = c.kec.map((x) => x.nama);
    const JENIS = [['Guru kelas', 'kelas'], ['Guru PAI', 'pai'], ['Guru PJOK', 'pjok']];
    return html`${papanAngka([
      { label: 'Guru', nilai: angka(g.total), ket: `${angka(g.tendik)} tenaga kependidikan` },
      { label: 'Murid per guru', nilai: angka(g.rasioMurid, 1) },
      { label: 'Kekurangan guru', nilai: angka(g.kurang), ket: `di ${angka(g.sekolahKurang)} sekolah` },
      { label: 'ASN', nilai: persen((g.asn / (g.total || 1)) * 100, 0), ket: `${angka(g.pns)} PNS, ${angka(g.pppk)} PPPK, ${angka(g.pppk_paruh)} paruh waktu` },
      { label: 'Honorer/GTY', nilai: persen(g.honorerPersen, 0), ket: `${angka(g.honorer)} orang` },
      { label: 'Bersertifikat', nilai: persen(g.sertifikatPersen), ket: `${angka(g.total - g.sertifikat)} belum` },
      { label: 'Minimal S1/D4', nilai: persen(g.s1Persen) },
      { label: 'Pensiun 5 tahun', nilai: angka(g.pensiun.reduce((x, y) => x + y, 0)), ket: `${angka(g.pensiun[0])} tahun ini` },
    ])}
    ${lembar('Temuan', '', daftarTemuan(c, temuanGuru(c.ag, c.kec, c.a)))}
    <div class="kisi">
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'grup', judul: 'Kebutuhan dan ketersediaan', sub: 'Jumlah guru menurut tugas', kategori: JENIS.map((j) => j[0]), seri: [{ nama: 'Tersedia', warna: 1, nilai: JENIS.map(([, k]) => g[k].ada) }, { nama: 'Dibutuhkan', warna: 'abu', nilai: JENIS.map(([, k]) => g[k].butuh) }], tip: (i) => [{ nilai: angka(g[JENIS[i][1]].kurang), nama: 'kurang' }, { nilai: angka(g[JENIS[i][1]].lebih), nama: 'lebih di sekolah lain' }] })}</div>
      <div class="lembar k6" id="pensiun">${grafik({ jenis: 'batang', arah: 'v', judul: 'Guru ASN memasuki usia pensiun', sub: 'Lima tahun ke depan', kategori: [1, 2, 3, 4, 5].map((i) => String(c.tahun + i - 1)), labelKategori: 'Tahun', seri: [{ nama: 'Pensiun', warna: 1, nilai: g.pensiun }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', judul: 'Selisih guru kelas', sub: 'Tersedia dikurangi kebutuhan per kecamatan', format: 'selisih', kategori: n, warnaNegatif: 2, seri: [{ nama: 'Selisih guru kelas', warna: 1, nilai: c.kec.map((x) => x.ag.guru.kelas.ada - x.ag.guru.kelas.butuh) }], tip: (i) => [{ nilai: angka(c.kec[i].ag.guru.kelas.kurang), nama: 'kurang' }, { nilai: angka(c.kec[i].ag.guru.kelas.lebih), nama: 'lebih' }] })}</div>
      <div class="lembar k6" id="status">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Status guru per kecamatan', kategori: n, seri: [['PNS', 1, 'pns'], ['PPPK', 2, 'pppk'], ['PPPK paruh waktu', 3, 'pppk_paruh'], ['Honorer/GTY', 4, 'honorer']].map(([nama, warna, k]) => ({ nama, warna, nilai: c.kec.map((x) => x.ag.guru[k]) })) })}</div>
      <div class="lembar k6" id="kualifikasi">${grafik({ jenis: 'garis', judul: 'Kualifikasi guru', sub: 'Persen dari seluruh guru', format: 'persen', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Minimal S1/D4', warna: 1, nilai: c.tren((x) => x.guru.s1Persen) }, { nama: 'Bersertifikat pendidik', warna: 2, nilai: c.tren((x) => x.guru.sertifikatPersen) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', judul: 'Komposisi status guru', sub: 'Perubahan dari tahun ke tahun', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [['PNS', 1, 'pns'], ['PPPK', 2, 'pppk'], ['PPPK paruh waktu', 3, 'pppk_paruh'], ['Honorer/GTY', 4, 'honorer']].map(([nama, warna, k]) => ({ nama, warna, nilai: c.tren((x) => x.guru[k]) })) })}</div>
      ${lembar('Keadaan guru per sekolah', 'Selisih negatif berarti kurang.', tabel({ judul: 'Guru per sekolah', baris: c.rows.filter((r) => r.guru), unduh: `guru-${c.tahun}`, kolom: [
        { judul: 'Sekolah', nilai: (r) => r.nama, tampil: (r) => c.sekolah(r) }, { judul: 'Kecamatan', nilai: (r) => r.kecamatan },
        ...[['Guru', (r) => r.guru.total, angka], ['Kurang', (r) => r.guru.kurang, angka], ['Selisih kelas', (r) => r.guru.selisih?.kelas ?? null, tanda], ['Selisih PAI', (r) => r.guru.selisih?.pai ?? null, tanda], ['Selisih PJOK', (r) => r.guru.selisih?.pjok ?? null, tanda], ['Honorer', (r) => r.guru.honorer, angka], ['Bersertifikat', (r) => r.guru.sertifikat, angka], ['Pensiun 5 th', (r) => r.guru.pensiun.reduce((x, y) => x + y, 0), angka]].map(([judul, nilai, f]) => ({ judul, nilai, angka: true, tampil: (r) => f(nilai(r)) }))] }))}
    </div>
    ${metode([`Kebutuhan guru kelas = satu per rombel. Kebutuhan PAI dan PJOK = rombel × ${c.a.jp_pai} JP (PAI) atau ${c.a.jp_pjok} JP (PJOK) dibagi ${c.a.jp_wajib} JP, dibulatkan ke atas per sekolah.`, 'Kekurangan dihitung per sekolah. Kelebihan di satu sekolah tidak menutup kekurangan di sekolah lain.', 'Sekolah kecil yang mengajar rangkap kelas tetap tampil kurang. Periksa sebelum mengusulkan formasi.'])}`;
  },
});
