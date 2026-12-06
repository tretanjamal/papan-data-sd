import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, metode, AKR } from '../../komponen/umum.js';
import { temuanMutu } from '../../layanan/temuan.js';
import { angka, persen } from '../../inti/format.js';

const KATEGORI = ['Baik', 'Sedang', 'Kurang', 'Belum ada skor'];
const kategori = (v, a) => (v === null || v === undefined ? 'Belum ada skor' : v >= a.mutu_baik ? 'Baik' : v >= a.mutu_kurang ? 'Sedang' : 'Kurang');
const DIM = [['Literasi', 'literasi'], ['Numerasi', 'numerasi'], ['Karakter', 'karakter'], ['Iklim keamanan', 'iklim_aman'], ['Iklim kebinekaan', 'kebinekaan'], ['Kualitas pembelajaran', 'kualitas_ajar']];
// Korelasi Pearson, hanya untuk menunjukkan kekuatan hubungan, bukan sebab-akibat.
function korelasi(p) {
  const n = p.length;
  if (n < 10) return null;
  const mx = p.reduce((t, q) => t + q[0], 0) / n, my = p.reduce((t, q) => t + q[1], 0) / n;
  let a = 0, b = 0, c = 0;
  for (const [x, y] of p) { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; }
  return b && c ? a / Math.sqrt(b * c) : null;
}
const kuat = (r) => (Math.abs(r) >= 0.6 ? 'kuat' : Math.abs(r) >= 0.3 ? 'sedang' : 'lemah');

mulaiDasbor({
  kunci: 'mutu', judul: 'Mutu hasil belajar', tanya: 'Capaian Rapor Pendidikan dan faktor yang berkaitan dengannya.',
  render(c) {
    const m = c.ag.mutu, n = c.kec.map((x) => x.nama), a = c.a, q = c.rows.filter((r) => r.mutu && r.mutu.literasi !== null && r.mutu.numerasi !== null);
    const rata = (r) => (r.mutu.literasi + r.mutu.numerasi) / 2;
    const faktor = [
      ['Kualitas pembelajaran', (r) => r.mutu.kualitas_ajar], ['Porsi guru bersertifikat', (r) => (r.guru?.total ? (r.guru.sertifikat / r.guru.total) * 100 : null)],
      ['Porsi ruang kelas layak', (r) => (r.ruang?.kelas.total ? (r.ruang.kelas.layak / r.ruang.kelas.total) * 100 : null)], ['Murid per guru', (r) => r.guru?.rasioMurid ?? null],
      ['Porsi penerima PIP', (r) => (r.khusus && r.murid?.total ? (r.khusus.pip / r.murid.total) * 100 : null)],
    ].map(([nama, f]) => { const p = q.map((r) => [f(r), rata(r)]).filter(([x]) => x !== null && x !== undefined); return { nama, r: korelasi(p) }; }).filter((x) => x.r !== null).sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
    const kat = (k) => m.kategori[k];
    return html`${papanAngka([
      { label: 'Literasi', nilai: angka(m.literasi, 1), ket: c.lalu?.mutu.literasi ? `tahun lalu ${angka(c.lalu.mutu.literasi, 1)}` : '' },
      { label: 'Numerasi', nilai: angka(m.numerasi, 1), ket: c.lalu?.mutu.numerasi ? `tahun lalu ${angka(c.lalu.mutu.numerasi, 1)}` : '' },
      { label: 'Literasi kategori baik', nilai: persen(kat('literasi').total ? (kat('literasi').baik / kat('literasi').total) * 100 : null, 0), ket: `${angka(kat('literasi').baik)} sekolah` },
      { label: 'Numerasi kategori baik', nilai: persen(kat('numerasi').total ? (kat('numerasi').baik / kat('numerasi').total) * 100 : null, 0), ket: `${angka(kat('numerasi').baik)} sekolah` },
      { label: 'Literasi kurang', nilai: angka(kat('literasi').kurang), satuan: 'sekolah' }, { label: 'Numerasi kurang', nilai: angka(kat('numerasi').kurang), satuan: 'sekolah' },
      { label: 'Kualitas pembelajaran', nilai: angka(m.kualitas_ajar, 1) }, { label: 'Sekolah berskor', nilai: angka(m.sekolah), ket: `dari ${angka(c.rows.length)}` },
    ])}
    ${lembar('Temuan', '', daftarTemuan(c, temuanMutu(c.ag, c.kec, a, c.lalu)))}
    <div class="kisi">
      <div class="lembar k6" id="tren">${grafik({ jenis: 'garis', judul: 'Perkembangan literasi dan numerasi', format: 'desimal', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Literasi', warna: 1, nilai: c.tren((x) => x.mutu.literasi) }, { nama: 'Numerasi', warna: 2, nilai: c.tren((x) => x.mutu.numerasi) }] })}</div>
      <div class="lembar k6" id="dimensi">${grafik({ jenis: 'batang', judul: 'Dimensi Rapor Pendidikan', sub: 'Rata-rata skor 0–100', format: 'desimal', maks: 100, kategori: DIM.map((d) => d[0]), seri: [{ nama: 'Skor', warna: 1, nilai: DIM.map(([, k]) => m[k]) }], tip: (i) => (c.lalu?.mutu[DIM[i][1]] ? [{ nilai: angka(c.lalu.mutu[DIM[i][1]], 1), nama: 'tahun lalu' }] : []) })}</div>
      <div class="lembar" id="sebaran">${grafik({ jenis: 'sebar', judul: 'Sebaran literasi dan numerasi sekolah', sub: `Kiri bawah garis ${a.mutu_kurang} paling perlu pendampingan`, tinggi: 420, sumbuX: { nama: 'Literasi', format: 'angka' }, sumbuY: { nama: 'Numerasi', format: 'angka' }, acuanX: { nilai: a.mutu_kurang, label: `Batas kurang ${a.mutu_kurang}` }, acuanY: { nilai: a.mutu_kurang, label: `Batas kurang ${a.mutu_kurang}` }, grup: [{ nama: 'Akses biasa', warna: 1 }, { nama: 'Akses sulit', warna: 2 }, { nama: 'Akses sangat sulit', warna: 3 }], titik: q.map((r) => ({ x: r.mutu.literasi, y: r.mutu.numerasi, g: { Biasa: 0, Sulit: 1, 'Sangat sulit': 2 }[r.akses] ?? 0, nama: r.nama, tautan: c.ke('dasbor/sekolah/', { npsn: r.npsn }) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Kategori numerasi per kecamatan', kategori: n, seri: [['Baik', 'o4', 'baik'], ['Sedang', 'o1', 'sedang'], ['Kurang', 'kritis', 'kurang']].map(([nama, warna, k]) => ({ nama, warna, nilai: c.kec.map((x) => x.ag.mutu.kategori.numerasi[k]) })) })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Kategori literasi per kecamatan', kategori: n, seri: [['Baik', 'o4', 'baik'], ['Sedang', 'o1', 'sedang'], ['Kurang', 'kritis', 'kurang']].map(([nama, warna, k]) => ({ nama, warna, nilai: c.kec.map((x) => x.ag.mutu.kategori.literasi[k]) })) })}</div>
      ${lembar('Faktor yang berkaitan dengan capaian', 'Kekuatan hubungan (korelasi −1 sampai 1) dengan rata-rata literasi dan numerasi. Hubungan tidak selalu berarti sebab.', faktor.length ? html`<table class="tabel"><thead><tr><th>Faktor</th><th class="angka">Korelasi</th><th>Arti</th></tr></thead><tbody>${faktor.map((x) => html`<tr><td>${x.nama}</td><td class="angka">${x.r > 0 ? '+' : ''}${angka(x.r, 2)}</td><td>Hubungan ${kuat(x.r)}${Math.abs(x.r) >= 0.3 ? `, sekolah dengan nilai lebih tinggi cenderung ${x.r > 0 ? 'lebih baik' : 'lebih rendah'} capaiannya` : ''}</td></tr>`)}</tbody></table>` : html`<p class="kosong">Butuh paling sedikit 10 sekolah berskor.</p>`)}
      ${lembar('Capaian per sekolah', 'Saring menurut kecamatan, status, akses, akreditasi, atau kategori skor. Unduhan CSV mengikuti saringan.', tabel({ judul: 'Mutu per sekolah', baris: c.rows.filter((r) => r.mutu), unduh: `mutu-${c.tahun}`, saring: [
        { judul: 'Kecamatan', nilai: (r) => r.kecamatan }, { judul: 'Status', nilai: (r) => r.status }, { judul: 'Akses', nilai: (r) => r.akses, urutan: ['Biasa', 'Sulit', 'Sangat sulit'] },
        { judul: 'Akreditasi', nilai: (r) => AKR[r.akreditasi], urutan: ['A', 'B', 'C', 'Belum'] },
        { judul: 'Kategori literasi', nilai: (r) => kategori(r.mutu.literasi, a), urutan: KATEGORI }, { judul: 'Kategori numerasi', nilai: (r) => kategori(r.mutu.numerasi, a), urutan: KATEGORI }],
      kolom: [{ judul: 'Sekolah', nilai: (r) => r.nama, tampil: (r) => c.sekolah(r) }, { judul: 'Kecamatan', nilai: (r) => r.kecamatan }, { judul: 'Status', nilai: (r) => r.status }, { judul: 'Akses', nilai: (r) => r.akses }, ...DIM.map(([judul, k]) => ({ judul, angka: true, nilai: (r) => r.mutu[k], tampil: (r) => angka(r.mutu[k], 1) }))] }))}
    </div>
    ${metode(['Rata-rata kecamatan dan kabupaten adalah rata-rata sederhana skor sekolah, tidak ditimbang jumlah murid. Angkanya dapat berbeda dari Rapor Pendidikan daerah.', `Kategori baik mulai ${a.mutu_baik}, kurang di bawah ${a.mutu_kurang}. Ambang ini ambang kerja dan perlu dicocokkan dengan rentang resmi Rapor Pendidikan.`])}`;
  },
});
