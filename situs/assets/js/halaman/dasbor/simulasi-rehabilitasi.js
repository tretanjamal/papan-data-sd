import { html, $ } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { menuSimulasi } from '../../komponen/menu-simulasi.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, opsi, metode } from '../../komponen/umum.js';
import { simulasiRehab } from '../../layanan/simulasi.js';
import { angka, persen, rupiah, rupiahRingkas } from '../../inti/format.js';

const CARA = [['prioritas', 'Indeks prioritas tertinggi'], ['rusak', 'Ruang rusak berat terbanyak'], ['manfaat', 'Murid terdampak terbanyak per ruang']];
let anggaran = 5e9, cara = 'prioritas';
mulaiDasbor({
  kunci: 'simulasi', sub: 'rehabilitasi', judul: 'Simulasi kebijakan', tanya: 'Dengan anggaran tertentu, sekolah mana yang direhabilitasi lebih dulu dan seberapa jauh kondisi membaik?',
  render(c) {
    const h = simulasiRehab(c.rows, c.a, anggaran, cara);
    const banding = CARA.map(([k, l]) => ({ l, h: simulasiRehab(c.rows, c.a, anggaran, k) }));
    const tangga = [0, 0.25, 0.5, 0.75, 1].map((p) => { const b = Math.round(h.kebutuhanTotal * p); return { b, h: simulasiRehab(c.rows, c.a, b, cara) }; });
    const kec = [...new Set(h.daftar.map((x) => x.sekolah.kecamatan))].map((n) => ({ n, v: h.daftar.filter((x) => x.sekolah.kecamatan === n).reduce((t, x) => t + x.rb + x.rs, 0) })).sort((x, y) => y.v - x.v);
    return html`${menuSimulasi(c, 'rehabilitasi')}
    <div class="lembar"><form class="pemilih" id="sim"><div class="isian"><label for="ang">Anggaran (juta rupiah)</label><input id="ang" type="number" min="0" max="1000000" step="50" value="${anggaran / 1e6}"></div><div class="isian"><label for="cara">Dahulukan</label><select id="cara">${opsi(CARA, cara)}</select></div><button class="tombol utama">Hitung</button></form></div>
    ${papanAngka([{ label: 'Anggaran terpakai', nilai: rupiahRingkas(h.terpakai), ket: `sisa ${rupiahRingkas(h.sisa)}` }, { label: 'Ruang diperbaiki', nilai: angka(h.ruang), ket: `${angka(h.rb)} rusak berat, ${angka(h.rs)} rusak sedang` }, { label: 'Sekolah', nilai: angka(h.daftar.length) }, { label: 'Murid terdampak', nilai: angka(h.murid) }, { label: 'Ruang kelas layak', nilai: persen(h.layakAkhir), ket: `dari ${persen(h.layakAwal)}` }, { label: 'Rusak berat tersisa', nilai: angka(h.rbTotal - h.rb), ket: `dari ${angka(h.rbTotal)}` }, { label: 'Kebutuhan penuh', nilai: rupiahRingkas(h.kebutuhanTotal), ket: 'semua rusak berat dan sedang' }])}
    <div class="kisi"><div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Hasil menurut besar anggaran', sub: 'Ruang kelas layak bila kebutuhan dipenuhi bertahap', format: 'persen', kategori: tangga.map((t) => rupiahRingkas(t.b)), labelKategori: 'Anggaran', seri: [{ nama: 'Ruang kelas layak', warna: 1, nilai: tangga.map((t) => t.h.layakAkhir) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', judul: 'Ruang diperbaiki per kecamatan', kategori: kec.map((x) => x.n), seri: [{ nama: 'Ruang', warna: 1, nilai: kec.map((x) => x.v) }] })}</div>
      ${lembar('Beda cara memilih, beda hasil', `Anggaran sama, ${rupiah(anggaran)}.`, html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Dahulukan</th><th class="angka">Sekolah</th><th class="angka">Rusak berat</th><th class="angka">Rusak sedang</th><th class="angka">Murid terdampak</th><th class="angka">Ruang layak</th></tr></thead><tbody>${banding.map((x) => html`<tr><td>${x.l}</td><td class="angka">${angka(x.h.daftar.length)}</td><td class="angka">${angka(x.h.rb)}</td><td class="angka">${angka(x.h.rs)}</td><td class="angka">${angka(x.h.murid)}</td><td class="angka">${persen(x.h.layakAkhir)}</td></tr>`)}</tbody></table></div>`)}
      ${lembar('Daftar usulan', 'Bisa diunduh sebagai bahan Renja atau usulan DAK.', tabel({ judul: 'Usulan rehabilitasi', baris: h.daftar, unduh: `usulan-rehabilitasi-${c.tahun}`, kolom: [{ judul: 'Sekolah', nilai: (x) => x.sekolah.nama, tampil: (x) => c.sekolah(x.sekolah) }, { judul: 'NPSN', nilai: (x) => x.sekolah.npsn }, { judul: 'Kecamatan', nilai: (x) => x.sekolah.kecamatan }, ...[['Indeks', (x) => x.indeks, angka], ['Rusak berat', (x) => x.rb, angka], ['Rusak sedang', (x) => x.rs, angka], ['Murid', (x) => x.murid, angka], ['Biaya', (x) => x.biaya, rupiah]].map(([judul, nilai, f]) => ({ judul, angka: true, nilai, tampil: (x) => f(nilai(x)) })), { judul: 'Lahan', nilai: (x) => x.sekolah.fasilitas?.lahan ?? '–' }] }))}</div>
    ${metode([`Biaya per ruang: rusak berat ${rupiah(c.a.biaya_rb)}, rusak sedang ${rupiah(c.a.biaya_rs)}. Ganti dengan standar harga daerah di Pengaturan.`, 'Hanya sekolah negeri. Semua ruang rusak berat dikerjakan lebih dulu, lalu rusak sedang bila dana tersisa.', 'Periksa kolom lahan. Sekolah dengan lahan belum bersertifikat dapat terkendala syarat DAK.'])}`;
  },
  setelah(el, c, ulang) {
    $('#sim', el).addEventListener('submit', (e) => { e.preventDefault(); anggaran = Math.max(0, Math.round(Number($('#ang', el).value) || 0)) * 1e6; cara = $('#cara', el).value; ulang(); });
  },
});
