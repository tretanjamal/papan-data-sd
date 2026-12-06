// Beranda publik. Ditulis untuk warga biasa: angka besar dengan kalimat sehari-hari,
// keadaan sekilas yang langsung bisa dibaca, lalu jalan pintas ke kecamatan masing-masing.
import { html, $, $$, jalur, aset, pasang } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { grafik } from '../komponen/grafik.js';
import { ikon } from '../komponen/ikon.js';
import { lencana, opsi } from '../komponen/umum.js';
import { angka, persen, tanggal, tahunAjaran } from '../inti/format.js';

const dariSepuluh = (p) => Math.max(0, Math.min(10, Math.round((p ?? 0) / 10)));
const piktogram = (p, label) => html`<div class="piktogram" role="img" aria-label="${dariSepuluh(p)} dari 10 ${label}">${Array.from({ length: 10 }, (_, i) => html`<i class="${i < dariSepuluh(p) ? 'isi' : ''}"></i>`)}</div>`;
const ubahPersen = (kini, dulu) => (dulu ? ((kini - dulu) / dulu) * 100 : null);

// Tabel lengkap per kecamatan, disembunyikan di balik "Tampilkan tabel". Judul kolom dapat diklik.
const KOLOM = [
  ['Kecamatan', (k) => k.nama, (v) => v], ['Sekolah', (k) => k.ag.sekolah.total, (v) => angka(v)], ['Murid', (k) => k.ag.murid.total, (v) => angka(v)],
  ['Guru', (k) => k.ag.guru.total, (v) => angka(v)], ['Murid per kelas', (k) => k.ag.murid.rasio, (v) => angka(v)], ['Ruang kelas layak', (k) => k.ag.ruang.layakPersen, (v) => persen(v, 0)], ['Akreditasi A atau B', (k) => k.ag.sekolah.akreditasiAB, (v) => persen(v, 0)],
];
let urut = 0, arah = 1;
const badanTabel = (kec, ag) => html`<thead><tr>${KOLOM.map(([l], i) => html`<th scope="col" class="${i ? 'angka' : ''}" aria-sort="${urut === i ? (arah > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-k="${i}">${l}</button></th>`)}</tr></thead>
  <tbody>${[...kec].sort((x, y) => { const a = KOLOM[urut][1](x), b = KOLOM[urut][1](y); return (typeof a === 'string' ? a.localeCompare(b, 'id') : (a ?? -1) - (b ?? -1)) * arah; }).map((k) => html`<tr><th scope="row"><a href="${jalur('sekolah/', { kec: k.nama })}">${k.nama}</a></th>${KOLOM.slice(1).map(([, n, f]) => html`<td class="angka">${f(n(k))}</td>`)}</tr>`)}</tbody>
  <tfoot><tr><th scope="row">Seluruh kabupaten</th>${KOLOM.slice(1).map(([, n, f]) => html`<td class="angka">${f(n({ ag }))}</td>`)}</tr></tfoot>`;

// Satu kartu "keadaan": status selalu berupa ikon dan kata, bukan warna saja.
const kabar = (tingkat, label, judul, isi, tautan) => html`<li class="kabar"><div class="kabar-atas">${lencana(tingkat, label)}</div><h3>${judul}</h3>${isi}<a href="${tautan}">Selengkapnya</a></li>`;

mulaiPortal({
  kunci: 'beranda', judul: 'Beranda', kepala: false,
  isi(b) {
    const th = b.tahun[0], rows = b.rekap(th), ag = b.agregat(rows), kec = b.perKecamatan(rows), p = b.profil, a = b.acuan;
    const tahun = [...b.tahun].reverse(), tren = tahun.map((t) => b.agregat(b.rekap(t)));
    const awal = tren[0], pdd = b.penduduk(th);
    const s = ag.sekolah, m = ag.murid, g = ag.guru, r = ag.ruang;
    const rasioGuru = g.total ? Math.round(m.total / g.total) : null;
    const umum = [...(b.T.pengumuman ?? [])].sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal))).slice(0, 3);
    const dMurid = tren.length > 1 ? ubahPersen(m.total, awal.murid.total) : null;
    const maksMurid = Math.max(...kec.map((k) => k.ag.murid.total), 1);

    const angkaUtama = [
      ['sekolah', angka(s.total), 'sekolah dasar', `${angka(s.negeri)} negeri dan ${angka(s.swasta)} swasta`],
      ['murid', angka(m.total), 'murid', `${angka(m.l)} laki-laki, ${angka(m.p)} perempuan`],
      ['guru', angka(g.total), 'guru', rasioGuru ? `1 guru untuk sekitar ${angka(rasioGuru)} murid` : ''],
      ['sarpras', `${dariSepuluh(r.layakPersen)} dari 10`, 'ruang kelas layak dipakai', `${angka(r.kelas.layak)} dari ${angka(r.kelas.total)} ruang kelas`],
    ];

    return html`
    <div class="pembuka"><div class="lebar">
      <div class="pembuka-teks">
        <p class="label-atas">Data resmi · Tahun ajaran ${tahunAjaran(th)}</p>
        <h1>Sekolah dasar di ${p.nama_daerah}</h1>
        <p class="lead">Berapa sekolah, murid, guru, dan ruang kelas di sekitar Anda? Semua angka di sini dikumpulkan ${p.nama_dinas} dan bisa dilihat siapa saja.</p>
        <form class="cari-besar" action="${jalur('sekolah/')}" role="search"><label class="sr" for="q">Cari sekolah</label><input id="q" name="q" type="search" placeholder="Ketik nama sekolah atau NPSN" autocomplete="off"><button class="tombol kuning">${ikon('cari')}Cari</button></form>
        <form class="pilih-kec" action="${jalur('statistik/')}"><label for="kec">Atau lihat kecamatan Anda</label><div><select id="kec" name="kec">${opsi([['', 'Pilih kecamatan'], ...kec.map((k) => [k.nama, k.nama])], '')}</select><button class="tombol hantu-terang">Lihat</button></div></form>
      </div>
      <ul class="angka-utama" aria-label="Angka utama">${angkaUtama.map(([i, n, l, ket]) => html`<li><span class="ikon-bulat">${ikon(i)}</span><b>${n}</b><span class="label">${l}</span>${ket ? html`<span class="ket">${ket}</span>` : ''}</li>`)}</ul>
    </div></div>

    <section class="bagian"><div class="lebar">
      <div class="judul-bagian"><div><h2>Keadaan sekilas</h2><p>Empat hal yang paling sering ditanyakan orang tua dan warga, dijelaskan dengan bahasa sehari-hari.</p></div><a href="${jalur('statistik/')}">Lihat semua statistik</a></div>
      <ul class="daftar-kabar">
        ${kabar(m.rasio <= a.murid_per_rombel ? 'baik' : 'waspada', m.rasio <= a.murid_per_rombel ? 'Wajar' : 'Padat', html`Rata-rata <span class="angka-sedang">${angka(m.rasio)}</span> murid dalam satu kelas`, html`<p>Batas wajar satu kelas SD adalah ${angka(a.murid_per_rombel)} murid. ${m.padat ? `${angka(m.padat)} sekolah masih punya kelas yang lebih padat dari itu.` : 'Belum ada sekolah yang kelasnya terlalu padat.'}</p>`, jalur('statistik/') + '#murid')}
        ${kabar(s.akreditasiAB >= 80 ? 'baik' : 'waspada', s.akreditasiAB >= 80 ? 'Baik' : 'Terus ditingkatkan', html`<span class="angka-sedang">${dariSepuluh(s.akreditasiAB)} dari 10</span> sekolah berakreditasi A atau B`, html`${piktogram(s.akreditasiAB, 'sekolah berakreditasi A atau B')}<p>Akreditasi adalah penilaian mutu sekolah. A adalah nilai terbaik.</p>`, jalur('statistik/') + '#sekolah')}
        ${kabar(r.kelas.rusak_berat ? 'serius' : 'baik', r.kelas.rusak_berat ? 'Perlu perbaikan' : 'Baik', html`<span class="angka-sedang">${angka(r.kelas.rusak_berat)}</span> ruang kelas rusak berat`, html`<p>Ruang rusak berat tidak aman dipakai belajar dan menjadi prioritas perbaikan. ${angka(r.kelas.rusak_sedang)} ruang lain rusak sedang.</p>`, jalur('statistik/') + '#ruang')}
        ${pdd ? kabar(pdd.ats > 0 ? 'waspada' : 'baik', pdd.ats > 0 ? 'Perlu perhatian' : 'Baik', html`<span class="angka-sedang">${persen(pdd.aps, 1)}</span> anak usia 7–12 tahun bersekolah`, html`<p>${pdd.ats > 0 ? `Masih ada sekitar ${angka(pdd.ats)} anak usia SD yang belum atau tidak lagi bersekolah. Bila Anda mengenal salah satunya, sampaikan ke sekolah atau kantor desa terdekat.` : 'Semua anak usia SD yang tercatat sudah bersekolah.'}</p>`, jalur('statistik/') + '#murid')
          : kabar('baik', 'Info', html`<span class="angka-sedang">${persen(g.sertifikatPersen, 0)}</span> guru bersertifikat pendidik`, html`<p>Sertifikat pendidik menandakan guru telah lulus pendidikan profesi guru.</p>`, jalur('statistik/') + '#guru')}
      </ul>
    </div></section>

    <section class="bagian rona"><div class="lebar">
      <div class="judul-bagian"><div><h2>Sekolah di setiap kecamatan</h2><p>Pilih kecamatan untuk melihat daftar sekolahnya. Garis hijau menunjukkan banyaknya murid.</p></div></div>
      <ul class="kartu-kec">${kec.map((k) => html`<li><a href="${jalur('sekolah/', { kec: k.nama })}"><b>${k.nama}</b><span class="isi-kec"><span><strong>${angka(k.ag.sekolah.total)}</strong> sekolah</span><span><strong>${angka(k.ag.murid.total)}</strong> murid</span></span><span class="batang-kec" aria-hidden="true"><i style="width:${(k.ag.murid.total / maksMurid) * 100}%"></i></span><span class="ket">Ruang kelas layak ${persen(k.ag.ruang.layakPersen, 0)}</span></a></li>`)}</ul>
      <details class="tabel-lengkap"><summary>Tampilkan sebagai tabel</summary><div class="tabel-wadah"><table class="tabel" id="papan">${badanTabel(kec, ag)}</table></div></details>
    </div></section>

    ${tren.length > 1 ? html`<section class="bagian"><div class="lebar">
      <div class="judul-bagian"><div><h2>Dari tahun ke tahun</h2><p>Perubahan sejak tahun ajaran ${tahunAjaran(tahun[0])}.</p></div></div>
      <div class="kisi">
        <div class="k6"><p class="kesimpulan-kecil">Jumlah murid ${Math.abs(dMurid) < 0.5 ? 'hampir tidak berubah' : html`<b>${dMurid > 0 ? 'naik' : 'turun'} ${persen(Math.abs(dMurid), 0)}</b>`} dalam ${tren.length - 1} tahun.</p>${grafik({ jenis: 'batang', arah: 'v', judul: 'Jumlah murid SD', kategori: tahun.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Murid', warna: 1, nilai: tren.map((t) => t.murid.total) }] })}</div>
        <div class="k6"><p class="kesimpulan-kecil">Ruang kelas layak ${Math.round(r.layakPersen) === Math.round(awal.ruang.layakPersen) ? html`tetap sekitar <b>${persen(r.layakPersen, 0)}</b>` : html`<b>${r.layakPersen > awal.ruang.layakPersen ? 'naik' : 'turun'} dari ${persen(awal.ruang.layakPersen, 0)} menjadi ${persen(r.layakPersen, 0)}</b>`} dalam ${tren.length - 1} tahun.</p>${grafik({ jenis: 'garis', judul: 'Ruang kelas layak dipakai', sub: 'Persen dari seluruh ruang kelas', kategori: tahun.map(String), format: 'persen', min: 0, maks: 100, area: true, seri: [{ nama: 'Ruang layak', warna: 1, nilai: tren.map((t) => t.ruang.layakPersen) }], labelKategori: 'Tahun' })}</div>
      </div></div></section>` : ''}

    <section class="bagian rona"><div class="lebar"><div class="judul-bagian"><h2>Pengumuman</h2><a href="${jalur('pengumuman/')}">Semua pengumuman</a></div>
      ${umum.length ? html`<ul class="daftar-pengumuman">${umum.map((u) => html`<li><span class="tgl">${tanggal(u.tanggal)}<br>${u.kategori}</span><div><h3><a href="${jalur('pengumuman/', { kode: u.kode })}">${u.judul}</a></h3><p>${u.ringkasan}</p></div></li>`)}</ul>` : html`<p>Belum ada pengumuman.</p>`}</div></section>

    <section class="bagian"><div class="lebar"><h2 style="margin-bottom:22px">Gunakan data ini</h2><ul class="layanan">
      <li>${ikon('cari')}<h3>Cari profil sekolah</h3><p>Alamat, akreditasi, jumlah murid per kelas, guru, dan kondisi ruang setiap SD.</p><a href="${jalur('sekolah/')}">Buka data sekolah</a></li>
      <li>${ikon('peta')}<h3>Lihat sebaran di peta</h3><p>Lokasi sekolah dan perbandingan antarkecamatan.</p><a href="${jalur('peta/')}">Buka peta</a></li>
      <li>${ikon('unduh')}<h3>Unduh data mentah</h3><p>Berkas CSV dan JSON untuk penelitian, media, dan perencanaan desa.</p><a href="${jalur('data-terbuka/')}">Buka data terbuka</a></li></ul>
      <p class="catatan-sumber">Angka berasal dari laporan sekolah yang dihimpun ${p.nama_dinas}, data per ${tanggal(b.dibuat)}. <a href="${jalur('tentang/')}">Bagaimana data ini dikumpulkan?</a></p>
      ${aset('ilustrasiBeranda') ? html`<img class="ilustrasi-beranda" src="${aset('ilustrasiBeranda')}" alt="" loading="lazy">` : ''}</div></section>`;
  },
  setelah(el, b) {
    const rows = b.rekap(b.tahun[0]), ag = b.agregat(rows), kec = b.perKecamatan(rows);
    $('#papan', el).addEventListener('click', (e) => {
      const t = e.target.closest('[data-k]');
      if (!t) return;
      const k = Number(t.dataset.k);
      arah = urut === k ? -arah : k === 0 ? 1 : -1;
      urut = k;
      pasang($('#papan', el), badanTabel(kec, ag));
      $$('#papan [data-k]', el)[k].focus();
    });
    // Memilih kecamatan langsung membuka halamannya, tanpa harus menekan tombol.
    $('#kec', el).addEventListener('change', (e) => { if (e.target.value) e.target.form.requestSubmit(); });
  },
});
