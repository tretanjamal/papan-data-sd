import { html, jalur } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { grafik } from '../komponen/grafik.js';
import { tabel } from '../komponen/tabel.js';
import { papanAngka, lembar } from '../komponen/umum.js';
import { angka, persen, rupiahRingkas, tahunAjaran } from '../inti/format.js';

mulaiPortal({
  kunci: 'statistik', judul: 'Statistik', tanya: 'Ringkasan angka sekolah, murid, guru, ruang kelas, dan hasil belajar.',
  isi(b) {
    const th = b.tahun[0], rows = b.rekap(th), ag = b.agregat(rows), kec = b.perKecamatan(rows), pdd = b.penduduk(th);
    const tahun = [...b.tahun].reverse(), tren = tahun.map((t) => b.agregat(b.rekap(t)));
    const mk = b.mutuKecamatan(th);
    const n = kec.map((k) => k.nama);
    return html`<div class="lebar isi-portal">
    ${papanAngka([{ label: 'Sekolah', nilai: angka(ag.sekolah.total), ket: `${angka(ag.sekolah.negeri)} negeri, ${angka(ag.sekolah.swasta)} swasta` }, { label: 'Murid', nilai: angka(ag.murid.total), ket: `${angka(ag.murid.rasio, 1)} murid per rombel` }, { label: 'Guru', nilai: angka(ag.guru.total), ket: `${persen(ag.guru.sertifikatPersen, 0)} bersertifikat` }, { label: 'Ruang kelas layak', nilai: persen(ag.ruang.layakPersen), ket: `dari ${angka(ag.ruang.kelas.total)} ruang` }, pdd && { label: 'Partisipasi sekolah 7–12', nilai: persen(pdd.aps) }, ag.bos.sekolah > 0 && { label: `Dana BOS ${th}`, nilai: rupiahRingkas(ag.bos.alokasi), ket: `terserap ${persen(ag.bos.serapan, 0)}` }])}
    <p class="redup">Tahun ajaran ${tahunAjaran(th)}.</p>
    <div class="kisi">
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', mode: 'grup', judul: 'Murid per kelas', kategori: [1, 2, 3, 4, 5, 6].map((k) => `Kelas ${k}`), seri: [{ nama: 'Laki-laki', warna: 1, nilai: ag.murid.kelas.map((k) => k.l) }, { nama: 'Perempuan', warna: 2, nilai: ag.murid.kelas.map((k) => k.p) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', judul: 'Guru menurut status', sub: 'Lima tahun terakhir', kategori: tahun.map(String), labelKategori: 'Tahun', seri: [['PNS', 1, 'pns'], ['PPPK', 2, 'pppk'], ['PPPK paruh waktu', 3, 'pppk_paruh'], ['Honorer/GTY', 4, 'honorer']].map(([nama, warna, k]) => ({ nama, warna, nilai: tren.map((t) => t.guru[k]) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Kondisi ruang kelas per kecamatan', kategori: n, seri: [['Baik', 'o4', 'baik'], ['Rusak ringan', 'o2', 'rusak_ringan'], ['Rusak sedang', 'serius', 'rusak_sedang'], ['Rusak berat', 'kritis', 'rusak_berat']].map(([nama, warna, k]) => ({ nama, warna, nilai: kec.map((x) => x.ag.ruang.kelas[k]) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Akreditasi sekolah per kecamatan', kategori: n, seri: [['A', 'o4', 'A'], ['B', 'o3', 'B'], ['C', 'o1', 'C'], ['Belum', 'abu', 'TT']].map(([nama, warna, k]) => ({ nama, warna, nilai: kec.map((x) => x.ag.sekolah.akreditasi[k]) })) })}</div>
      ${mk.length ? html`<div class="lembar">${grafik({ jenis: 'batang', mode: 'grup', judul: 'Rata-rata literasi dan numerasi per kecamatan', sub: 'Skor Rapor Pendidikan 0–100. Skor per sekolah tidak diterbitkan.', format: 'desimal', kategori: mk.map((m) => m.kecamatan), seri: [{ nama: 'Literasi', warna: 1, nilai: mk.map((m) => m.literasi) }, { nama: 'Numerasi', warna: 2, nilai: mk.map((m) => m.numerasi) }] })}</div>` : ''}
      ${lembar('Tabel per kecamatan', 'Klik judul kolom untuk mengurutkan.', tabel({ judul: 'Statistik per kecamatan', baris: kec, cari: false, unduh: `statistik-kecamatan-${th}`, per: 50, kolom: [{ judul: 'Kecamatan', nilai: (k) => k.nama, tampil: (k) => html`<a href="${jalur('sekolah/', { kec: k.nama })}">${k.nama}</a>` }, ...[['Sekolah', (k) => k.ag.sekolah.total], ['Murid', (k) => k.ag.murid.total], ['Rombel', (k) => k.ag.murid.rombel], ['Guru', (k) => k.ag.guru.total], ['Ruang kelas', (k) => k.ag.ruang.kelas.total]].map(([judul, nilai]) => ({ judul, nilai, tampil: (k) => angka(nilai(k)), angka: true })), { judul: 'Ruang layak', nilai: (k) => k.ag.ruang.layakPersen, tampil: (k) => persen(k.ag.ruang.layakPersen), angka: true }, { judul: 'Guru bersertifikat', nilai: (k) => k.ag.guru.sertifikatPersen, tampil: (k) => persen(k.ag.guru.sertifikatPersen), angka: true }] }))}
    </div></div>`;
  },
});
