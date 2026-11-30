import { html, $, $$, jalur, aset, pasang } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { grafik } from '../komponen/grafik.js';
import { angka, persen, tanggal, tahunAjaran } from '../inti/format.js';

// Papan pembuka memakai angka hidup. Judul kolom dapat diklik untuk mengurutkan.
const KOLOM = [
  ['Kecamatan', (k) => k.nama, (v) => v], ['Sekolah', (k) => k.ag.sekolah.total, (v) => angka(v)], ['Murid', (k) => k.ag.murid.total, (v) => angka(v)],
  ['Rombel', (k) => k.ag.murid.rombel, (v) => angka(v)], ['Guru', (k) => k.ag.guru.total, (v) => angka(v)], ['Ruang kelas layak', (k) => k.ag.ruang.layakPersen, (v) => persen(v, 0)], ['Akreditasi A–B', (k) => k.ag.sekolah.akreditasiAB, (v) => persen(v, 0)],
];
let urut = 0, arah = 1;

const badanPapan = (kec, ag) => html`<thead><tr>${KOLOM.map(([l], i) => html`<th scope="col" aria-sort="${urut === i ? (arah > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-k="${i}">${l}</button></th>`)}</tr></thead>
  <tbody>${[...kec].sort((x, y) => { const a = KOLOM[urut][1](x), b = KOLOM[urut][1](y); return (typeof a === 'string' ? a.localeCompare(b, 'id') : (a ?? -1) - (b ?? -1)) * arah; }).map((k) => html`<tr><th scope="row"><a href="${jalur('sekolah/', { kec: k.nama })}">${k.nama}</a></th>${KOLOM.slice(1).map(([, n, f]) => html`<td>${f(n(k))}</td>`)}</tr>`)}</tbody>
  <tfoot><tr><th scope="row">Jumlah</th>${KOLOM.slice(1).map(([, n, f]) => html`<td>${f(n({ ag }))}</td>`)}</tr></tfoot>`;

mulaiPortal({
  kunci: 'beranda', judul: 'Beranda', kepala: false,
  isi(b) {
    const th = b.tahun[0], rows = b.rekap(th), ag = b.agregat(rows), kec = b.perKecamatan(rows), p = b.profil;
    const tahun = [...b.tahun].reverse();
    const tren = tahun.map((t) => b.agregat(b.rekap(t)));
    const umum = [...(b.T.pengumuman ?? [])].sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal))).slice(0, 3);
    return html`
    <div class="pembuka"><div class="lebar">
      <div><h1>Keadaan sekolah dasar di ${p.nama_daerah}</h1><p class="lead">${angka(ag.sekolah.total)} sekolah, ${angka(ag.murid.total)} murid, dan ${angka(ag.guru.total)} guru dalam satu papan yang diperbarui ${p.nama_dinas}.</p>
        <form class="cari-besar" action="${jalur('sekolah/')}" role="search"><label class="sr" for="q">Cari sekolah</label><input id="q" name="q" type="search" placeholder="Nama sekolah atau NPSN" autocomplete="off"><button class="tombol kuning">Cari sekolah</button></form></div>
      <div class="papan-tulis"><h2>Papan Data Sekolah Dasar</h2><div class="sub">Tahun ajaran ${tahunAjaran(th)}</div><div class="gulir"><table id="papan">${badanPapan(kec, ag)}</table></div></div>
    </div></div>
    <section class="bagian"><div class="lebar"><div class="judul-bagian"><div><h2>Perubahan lima tahun terakhir</h2><p>Jumlah murid menentukan kebutuhan guru dan ruang kelas. Kondisi ruang menunjukkan hasil rehabilitasi dari tahun ke tahun.</p></div><a href="${jalur('statistik/')}">Buka statistik lengkap</a></div>
      <div class="kisi"><div class="k6">${grafik({ jenis: 'garis', judul: 'Jumlah murid SD', kategori: tahun.map(String), seri: [{ nama: 'Murid', warna: 1, nilai: tren.map((t) => t.murid.total) }], area: true, labelKategori: 'Tahun' })}</div>
      <div class="k6">${grafik({ jenis: 'garis', judul: 'Ruang kelas layak', sub: 'Kondisi baik dan rusak ringan, persen dari seluruh ruang kelas', kategori: tahun.map(String), format: 'persen', seri: [{ nama: 'Ruang layak', warna: 1, nilai: tren.map((t) => t.ruang.layakPersen) }], labelKategori: 'Tahun' })}</div></div></div></section>
    <section class="bagian rona"><div class="lebar"><div class="judul-bagian"><h2>Pengumuman</h2><a href="${jalur('pengumuman/')}">Semua pengumuman</a></div>
      ${umum.length ? html`<ul class="daftar-pengumuman">${umum.map((u) => html`<li><span class="tgl">${tanggal(u.tanggal)}<br>${u.kategori}</span><div><h3><a href="${jalur('pengumuman/', { kode: u.kode })}">${u.judul}</a></h3><p>${u.ringkasan}</p></div></li>`)}</ul>` : html`<p>Belum ada pengumuman.</p>`}</div></section>
    <section class="bagian"><div class="lebar"><h2 style="margin-bottom:22px">Gunakan data ini</h2><ul class="layanan">
      <li><h3>Cari profil sekolah</h3><p>Alamat, akreditasi, murid per kelas, guru, dan kondisi ruang setiap SD.</p><a href="${jalur('sekolah/')}">Buka data sekolah</a></li>
      <li><h3>Lihat sebaran di peta</h3><p>Lokasi sekolah dan perbandingan antarkecamatan.</p><a href="${jalur('peta/')}">Buka peta</a></li>
      <li><h3>Unduh data mentah</h3><p>Berkas CSV dan JSON untuk penelitian, media, dan perencanaan desa.</p><a href="${jalur('data-terbuka/')}">Buka data terbuka</a></li></ul>${aset('ilustrasiBeranda') ? html`<img class="ilustrasi-beranda" src="${aset('ilustrasiBeranda')}" alt="" loading="lazy">` : ''}</div></section>`;
  },
  setelah(el, b) {
    const rows = b.rekap(b.tahun[0]), ag = b.agregat(rows), kec = b.perKecamatan(rows);
    $('#papan', el).addEventListener('click', (e) => {
      const t = e.target.closest('[data-k]');
      if (!t) return;
      const k = Number(t.dataset.k);
      arah = urut === k ? -arah : k === 0 ? 1 : -1;
      urut = k;
      pasang($('#papan', el), badanPapan(kec, ag));
      $$('#papan [data-k]', el)[k].focus();
    });
  },
});
