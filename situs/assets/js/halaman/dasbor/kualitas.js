import { html, tautanAman } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { meter } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar } from '../../komponen/umum.js';
import { kelengkapan, kejanggalan, MODUL_DATA } from '../../layanan/kualitas.js';
import { angka, persen } from '../../inti/format.js';

mulaiDasbor({
  kunci: 'kualitas', judul: 'Kualitas data', tanya: 'Kelengkapan isian dan kejanggalan yang perlu diperbaiki di spreadsheet sebelum data dipakai mengambil keputusan.',
  tombol: (c) => { const t = tautanAman(c.b.tautan); return t && c.pengguna.peran !== 'pimpinan' ? html`<a class="tombol utama" href="${t}" target="_blank" rel="noopener noreferrer">Buka spreadsheet</a>` : ''; },
  render(c) {
    const modul = Object.fromEntries(Object.entries(MODUL_DATA).filter(([m]) => c.boleh(m)));
    const k = Object.fromEntries(Object.entries(kelengkapan(c.rows)).filter(([m]) => modul[m])), j = kejanggalan(c.rows), n = c.rows.length || 1;
    const tot = Object.values(k).reduce((a, b) => a + b, 0) / (Object.keys(k).length * n);
    const kosong = c.rows.map((r) => ({ r, m: Object.keys(modul).filter((x) => !r[x]) })).filter((x) => x.m.length);
    return html`${papanAngka([{ label: 'Kelengkapan', nilai: persen(tot * 100) }, { label: 'Sekolah lengkap', nilai: angka(c.rows.length - kosong.length), ket: `dari ${angka(c.rows.length)}` }, { label: 'Kejanggalan', nilai: angka(j.length), ket: `di ${angka(new Set(j.map((x) => x.npsn)).size)} sekolah` }])}
    <div class="kisi">${lembar('Kelengkapan per tab', `Sekolah yang sudah terisi untuk tahun ${c.tahun}`, meter(Object.entries(modul).map(([m, l]) => ({ nama: l, persen: (k[m] / n) * 100, teks: `${angka(k[m])} / ${angka(c.rows.length)}`, warna: k[m] === c.rows.length ? 's1' : 'waspada' }))), { kelas: 'k5' })}
      ${lembar('Sekolah yang belum lengkap', '', tabel({ judul: 'Belum lengkap', baris: kosong, per: 10, unduh: `belum-lengkap-${c.tahun}`, kosong: 'Semua sekolah sudah lengkap.', kolom: [{ judul: 'Sekolah', nilai: (x) => x.r.nama, tampil: (x) => c.sekolah(x.r) }, { judul: 'Kecamatan', nilai: (x) => x.r.kecamatan }, { judul: 'Tab kosong', nilai: (x) => x.m.map((m) => MODUL_DATA[m]).join(', ') }] }), { kelas: 'k7' })}
      ${lembar('Kejanggalan', 'Isian yang saling bertentangan atau di luar kewajaran.', tabel({ judul: 'Kejanggalan', baris: j, unduh: `kejanggalan-${c.tahun}`, kosong: 'Tidak ada kejanggalan.', kolom: [{ judul: 'Sekolah', nilai: (x) => x.nama, tampil: (x) => c.sekolah(x) }, { judul: 'NPSN', nilai: (x) => x.npsn }, { judul: 'Kecamatan', nilai: (x) => x.kecamatan }, { judul: 'Bidang', nilai: (x) => x.bidang }, { judul: 'Masalah', nilai: (x) => x.pesan }] }))}
      ${lembar('Cara memperbaiki', '', html`<ol style="margin:0;padding-left:20px"><li>Unduh daftar di atas dan bagikan ke operator sekolah.</li><li>Perbaiki isian di tab spreadsheet yang sesuai.</li><li>Jalankan menu Papan Data SD, lalu Periksa data, untuk memeriksa format setiap baris.</li><li>Tekan tombol ambil data terbaru di kanan atas halaman ini.</li></ol>`)}</div>`;
  },
});
