// Statistik untuk masyarakat: setiap topik dibuka dengan satu kalimat kesimpulan,
// gambar "sekian dari 10", lalu satu grafik sederhana. Hanya memakai data yang memang terbit.
import { html, $, pasang, param, jalur } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { grafik, hidupkan, kosongkanGrafik } from '../komponen/grafik.js';
import { opsi } from '../komponen/umum.js';
import { angka, persen, rupiahRingkas, tahunAjaran } from '../inti/format.js';

let pilihKec = param('kec') ?? '';
const dariSepuluh = (p) => Math.max(0, Math.min(10, Math.round((p ?? 0) / 10)));
// Sepuluh ikon, sebagian berwarna: cara paling cepat membaca persentase.
const piktogram = (p, label) => html`<div class="piktogram" role="img" aria-label="${dariSepuluh(p)} dari 10 ${label}">${Array.from({ length: 10 }, (_, i) => html`<i class="${i < dariSepuluh(p) ? 'isi' : ''}"></i>`)}</div>`;
const topik = (id, judul, kalimat, isi, artinya) => html`<section class="topik" id="${id}"><div class="topik-kepala"><h2>${judul}</h2><p class="kesimpulan">${kalimat}</p></div>${isi}${artinya ? html`<p class="artinya"><b>Apa artinya?</b> ${artinya}</p>` : ''}</section>`;
const naikTurun = (kini, dulu, satuan) => {
  if (!dulu) return '';
  const d = ((kini - dulu) / dulu) * 100;
  return Math.abs(d) < 0.5 ? `, hampir sama dengan tahun lalu` : `, ${d > 0 ? 'naik' : 'turun'} ${persen(Math.abs(d), 1)} dari tahun lalu`;
};

function isi(b) {
  const th = b.tahun[0], semua = b.rekap(th), rows = pilihKec ? semua.filter((r) => r.kecamatan === pilihKec) : semua;
  const ag = b.agregat(rows), wil = pilihKec ? `Kecamatan ${pilihKec}` : b.profil.nama_daerah;
  const tahun = [...b.tahun].reverse(), tren = tahun.map((t) => b.agregat(b.rekap(t).filter((r) => !pilihKec || r.kecamatan === pilihKec)));
  const lalu = tren.at(-2);
  const kec = b.perKecamatan(semua), pdd = b.penduduk(th, pilihKec || null), mk = b.mutuKecamatan(th);
  const g = ag.guru, r = ag.ruang, s = ag.sekolah;
  const rasio = g.total ? Math.round(ag.murid.total / g.total) : null;
  const urutKec = (fn) => [...kec].filter((k) => fn(k) !== null).sort((x, y) => fn(y) - fn(x));
  const sorot = (k) => (pilihKec && k.nama === pilihKec ? 2 : 1);
  return html`
  <nav class="daftar-topik" aria-label="Topik"><a href="#sekolah">Sekolah</a><a href="#murid">Murid</a><a href="#guru">Guru</a><a href="#ruang">Ruang kelas</a>${ag.bos.sekolah ? html`<a href="#bos">Dana BOS</a>` : ''}${mk.length ? html`<a href="#mutu">Hasil belajar</a>` : ''}</nav>
  ${topik('sekolah', 'Sekolah', html`${wil} memiliki <b>${angka(s.total)} sekolah dasar</b>: ${angka(s.negeri)} negeri dan ${angka(s.swasta)} swasta.`, html`<div class="dua-isi">
    <div><p class="angka-besar">${dariSepuluh(s.akreditasiAB)} dari 10</p><p>sekolah berakreditasi A atau B</p>${piktogram(s.akreditasiAB, 'sekolah berakreditasi A atau B')}</div>
    <div>${grafik({ jenis: 'pita', judul: 'Akreditasi sekolah', bagian: [['A', 'o4'], ['B', 'o3'], ['C', 'o1', true], ['Belum terakreditasi', 'abu', true]].map(([nama, warna, gelap]) => ({ nama, warna, gelap, nilai: s.akreditasi[nama === 'Belum terakreditasi' ? 'TT' : nama] })) })}</div></div>`,
  'Akreditasi adalah penilaian mutu sekolah oleh badan akreditasi. A paling baik.')}

  ${topik('murid', 'Murid', html`Ada <b>${angka(ag.murid.total)} murid SD</b>${naikTurun(ag.murid.total, lalu?.murid.total)}. Satu kelas rata-rata berisi <b>${angka(ag.murid.rasio)} murid</b>.`, html`<div class="dua-isi">
    <div>${grafik({ jenis: 'garis', judul: 'Jumlah murid dari tahun ke tahun', kategori: tahun.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Murid', warna: 1, nilai: tren.map((t) => t.murid.total) }] })}</div>
    <div>${grafik({ jenis: 'batang', arah: 'v', mode: 'grup', judul: 'Murid laki-laki dan perempuan per kelas', kategori: ag.murid.kelas.map((k) => `Kelas ${k.kelas}`), seri: [{ nama: 'Laki-laki', warna: 1, nilai: ag.murid.kelas.map((k) => k.l) }, { nama: 'Perempuan', warna: 2, nilai: ag.murid.kelas.map((k) => k.p) }] })}</div></div>
    ${pdd ? html`<div class="sorotan"><p class="angka-besar">${persen(pdd.aps, 1)}</p><p>anak usia 7 sampai 12 tahun sudah bersekolah. Masih ada <b>${angka(pdd.ats)} anak</b> yang belum atau tidak lagi bersekolah.</p></div>` : ''}`,
  'Batas wajar satu kelas SD adalah 28 murid. Anak yang tidak bersekolah bisa dilaporkan ke desa atau sekolah terdekat.')}

  ${topik('guru', 'Guru', html`Ada <b>${angka(g.total)} guru</b>. Rata-rata <b>1 guru mengajar ${angka(rasio)} murid</b>.`, html`<div class="dua-isi">
    <div><p class="angka-besar">${dariSepuluh(g.sertifikatPersen)} dari 10</p><p>guru sudah bersertifikat pendidik</p>${piktogram(g.sertifikatPersen, 'guru bersertifikat pendidik')}</div>
    <div>${grafik({ jenis: 'pita', judul: 'Status guru', bagian: [['PNS', 1, 'pns'], ['PPPK', 2, 'pppk'], ['PPPK paruh waktu', 3, 'pppk_paruh'], ['Honorer', 4, 'honorer', true]].map(([nama, warna, k, gelap]) => ({ nama, warna, gelap, nilai: g[k] })) })}</div></div>`,
  'Sertifikat pendidik menandakan guru telah lulus pendidikan profesi guru.')}

  ${topik('ruang', 'Ruang kelas', html`Dari ${angka(r.kelas.total)} ruang kelas, <b>${angka(r.kelas.layak)} layak dipakai</b>. <b>${angka(r.kelas.rusak_berat)} ruang rusak berat</b> dan ${angka(r.kelas.rusak_sedang)} rusak sedang.`, html`<div class="dua-isi">
    <div><p class="angka-besar">${dariSepuluh(r.layakPersen)} dari 10</p><p>ruang kelas layak dipakai belajar</p>${piktogram(r.layakPersen, 'ruang kelas layak')}</div>
    <div>${grafik({ jenis: 'batang', judul: 'Ruang kelas layak per kecamatan', sub: 'Persen dari seluruh ruang kelas di kecamatan', format: 'persen', maks: 100, padat: true, kategori: urutKec((k) => k.ag.ruang.layakPersen).map((k) => k.nama), seri: [{ nama: 'Layak', warna: 1, nilai: urutKec((k) => k.ag.ruang.layakPersen).map((k) => k.ag.ruang.layakPersen) }], warnai: (i) => sorot(urutKec((k) => k.ag.ruang.layakPersen)[i]) })}</div></div>`,
  'Layak berarti kondisinya baik atau hanya rusak ringan. Ruang rusak berat tidak aman dipakai.')}

  ${ag.bos.sekolah ? topik('bos', 'Dana BOS', html`Tahun ${th}, sekolah menerima <b>${rupiahRingkas(ag.bos.alokasi)}</b> dana BOS, rata-rata <b>${rupiahRingkas(ag.murid.total ? ag.bos.alokasi / ag.murid.total : null)} untuk setiap murid</b>. Sudah dipakai ${persen(ag.bos.serapan, 0)}.`, html`<div class="dua-isi">
    <div><p class="angka-besar">${persen(ag.bos.serapan, 0)}</p><p>dana yang diterima sudah dibelanjakan sekolah</p><div class="meter-polos"><i style="width:${Math.min(100, ag.bos.serapan ?? 0)}%"></i></div></div>
    <div>${grafik({ jenis: 'batang', judul: 'Dana BOS per kecamatan', format: 'rupiah', padat: true, kategori: urutKec((k) => k.ag.bos.alokasi).map((k) => k.nama), seri: [{ nama: 'Alokasi', warna: 1, nilai: urutKec((k) => k.ag.bos.alokasi).map((k) => k.ag.bos.alokasi) }], warnai: (i) => sorot(urutKec((k) => k.ag.bos.alokasi)[i]) })}</div></div>`,
  'BOS adalah dana dari pemerintah pusat untuk biaya operasional sekolah, seperti buku, kegiatan belajar, dan perawatan ringan.') : ''}

  ${mk.length ? topik('mutu', 'Hasil belajar', html`Nilai rata-rata membaca (literasi) <b>${angka(mk.filter((m) => !pilihKec || m.kecamatan === pilihKec).reduce((t, m, _, a) => t + m.literasi / a.length, 0), 1)}</b> dan berhitung (numerasi) <b>${angka(mk.filter((m) => !pilihKec || m.kecamatan === pilihKec).reduce((t, m, _, a) => t + m.numerasi / a.length, 0), 1)}</b>, dari nilai tertinggi 100.`,
    grafik({ jenis: 'batang', mode: 'grup', judul: 'Nilai membaca dan berhitung per kecamatan', sub: 'Rata-rata Rapor Pendidikan, 0 sampai 100', format: 'desimal', maks: 100, kategori: mk.map((m) => m.kecamatan), seri: [{ nama: 'Membaca (literasi)', warna: 1, nilai: mk.map((m) => m.literasi) }, { nama: 'Berhitung (numerasi)', warna: 2, nilai: mk.map((m) => m.numerasi) }] }),
    'Nilai berasal dari Asesmen Nasional. Nilai per sekolah tidak ditampilkan.') : ''}
  <p class="redup" style="margin-top:8px">Tahun ajaran ${tahunAjaran(th)}. Butuh angka lengkap? <a href="${jalur('data-terbuka/')}">Unduh data terbuka</a>.</p>`;
}

mulaiPortal({
  kunci: 'statistik', judul: 'Statistik', tanya: 'Angka-angka utama sekolah dasar dalam bahasa sehari-hari.',
  isi: (b) => html`<div class="lebar isi-portal"><div class="pemilih"><div class="isian"><label for="pk">Tampilkan untuk</label><select id="pk">${opsi([['', `Seluruh ${b.profil.nama_daerah}`], ...b.kecamatan.map((k) => [k.nama, `Kecamatan ${k.nama}`])], pilihKec)}</select></div></div><div id="isi-statistik">${isi(b)}</div></div>`,
  setelah(el, b) {
    $('#pk', el).addEventListener('change', (e) => {
      pilihKec = e.target.value;
      const u = new URL(location.href);
      if (pilihKec) u.searchParams.set('kec', pilihKec); else u.searchParams.delete('kec');
      history.replaceState(null, '', u);
      const wadah = $('#isi-statistik', el);
      kosongkanGrafik(wadah); pasang(wadah, isi(b)); hidupkan(wadah);
    });
  },
});
