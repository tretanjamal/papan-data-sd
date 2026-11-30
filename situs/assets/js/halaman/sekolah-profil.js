import { html, jalur, param } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { grafik } from '../komponen/grafik.js';
import { papanAngka, lembar, AKR } from '../komponen/umum.js';
import { angka, persen, rupiahRingkas, tahunAjaran } from '../inti/format.js';
import { JENIS_RUANG } from '../inti/acuan.js';

mulaiPortal({
  kunci: 'sekolah', judul: 'Profil sekolah', kepala: false,
  isi(b) {
    const th = b.tahun[0], s = b.rekap(th).find((x) => x.npsn === param('npsn'));
    if (!s) return html`<div class="kepala-portal"><div class="lebar"><h1>Sekolah tidak ditemukan</h1><p>NPSN pada alamat halaman ini tidak terdaftar. <a href="${jalur('sekolah/')}">Cari sekolah lain</a></p></div></div>`;
    document.title = `${s.nama} | ${b.profil.nama_portal}`;
    const tahun = [...b.tahun].reverse();
    const riwayat = tahun.map((t) => b.rekap(t).find((x) => x.npsn === s.npsn));
    const ruang = s.ruang ? Object.entries(JENIS_RUANG).filter(([k]) => s.ruang.jenis[k].total > 0) : [];
    const ya = (v) => v ?? '–';
    return html`<div class="kepala-portal"><div class="lebar"><h1>${s.nama}</h1><p>NPSN ${s.npsn}. ${[s.alamat, `Kecamatan ${s.kecamatan}`].filter(Boolean).join(', ')}. <a href="${jalur('sekolah/', { kec: s.kecamatan })}">Sekolah lain di ${s.kecamatan}</a></p></div></div>
    <div class="lebar isi-portal">
      ${papanAngka([{ label: 'Akreditasi', nilai: AKR[s.akreditasi] }, { label: 'Status', nilai: s.status }, { label: 'Murid', nilai: angka(s.murid?.total), ket: s.murid && `${angka(s.murid.l)} laki-laki, ${angka(s.murid.p)} perempuan` }, { label: 'Rombel', nilai: angka(s.murid?.rombel), ket: s.murid && `${angka(s.murid.rasio, 1)} murid per rombel` }, { label: 'Guru', nilai: angka(s.guru?.total), ket: s.guru && `${angka(s.guru.asn)} ASN, ${angka(s.guru.sertifikat)} bersertifikat` }, { label: 'Ruang kelas', nilai: angka(s.ruang?.kelas.total), ket: s.ruang && `${angka(s.ruang.kelas.layak)} layak pakai` }])}
      <p class="redup">Data tahun ajaran ${tahunAjaran(th)}.</p>
      <div class="kisi"><div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', mode: 'grup', judul: 'Murid per kelas', kategori: [1, 2, 3, 4, 5, 6].map((k) => `Kelas ${k}`), seri: [{ nama: 'Laki-laki', warna: 1, nilai: s.murid?.kelas.map((k) => k.l) ?? [] }, { nama: 'Perempuan', warna: 2, nilai: s.murid?.kelas.map((k) => k.p) ?? [] }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Perkembangan jumlah murid', kategori: tahun.map(String), area: true, min: 0, seri: [{ nama: 'Murid', warna: 1, nilai: riwayat.map((r) => r?.murid?.total ?? null) }], labelKategori: 'Tahun' })}</div>
      <div class="lembar k7">${grafik({ jenis: 'batang', mode: 'tumpuk', judul: 'Kondisi ruang', sub: 'Jumlah ruang menurut tingkat kerusakan', kategori: ruang.map(([, l]) => l), seri: [['Baik', 'o4', 'baik'], ['Rusak ringan', 'o2', 'rusak_ringan'], ['Rusak sedang', 'serius', 'rusak_sedang'], ['Rusak berat', 'kritis', 'rusak_berat']].map(([nama, warna, k]) => ({ nama, warna, nilai: ruang.map(([j]) => s.ruang.jenis[j][k]) })) })}</div>
      ${lembar('Fasilitas', '', html`<dl class="identitas"><div><dt>Listrik</dt><dd>${ya(s.fasilitas?.listrik)}</dd></div><div><dt>Internet</dt><dd>${ya(s.fasilitas?.internet)}</dd></div><div><dt>Air bersih</dt><dd>${ya(s.fasilitas?.air)}</dd></div><div><dt>Sarana cuci tangan</dt><dd>${ya(s.fasilitas?.cuci_tangan)}</dd></div><div><dt>Akses difabel</dt><dd>${ya(s.fasilitas?.akses_difabel)}</dd></div><div><dt>Laptop/Chromebook</dt><dd>${angka(s.fasilitas?.laptop)}</dd></div><div><dt>Tahun berdiri</dt><dd>${s.tahun_berdiri ?? '–'}</dd></div><div><dt>Desa/kelurahan</dt><dd>${s.desa || '–'}</dd></div>${s.bos ? html`<div><dt>Alokasi BOS ${th}</dt><dd>${rupiahRingkas(s.bos.alokasi)}</dd></div><div><dt>Serapan BOS ${th}</dt><dd>${persen(s.bos.serapan)}</dd></div>` : ''}${s.mutu ? html`<div><dt>Literasi</dt><dd>${angka(s.mutu.literasi, 1)}</dd></div><div><dt>Numerasi</dt><dd>${angka(s.mutu.numerasi, 1)}</dd></div>` : ''}</dl>`, { kelas: 'k5' })}</div></div>`;
  },
});
