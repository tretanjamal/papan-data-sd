import { html, $ } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { menuSimulasi } from '../../komponen/menu-simulasi.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, opsi, metode } from '../../komponen/umum.js';
import { simulasiGuru, proyeksiPensiun } from '../../layanan/simulasi.js';
import { angka } from '../../inti/format.js';

const JENIS = [['kelas', 'Guru kelas'], ['pai', 'Guru PAI'], ['pjok', 'Guru PJOK']];
let jenis = 'kelas', km = 10, formasi = 0;
mulaiDasbor({
  kunci: 'simulasi', sub: 'guru', judul: 'Simulasi kebijakan', tanya: 'Berapa kekurangan guru yang bisa ditutup dengan pemindahan, dan berapa yang harus diusulkan sebagai formasi baru?',
  render(c) {
    const semua = JENIS.map(([k, l]) => ({ k, l, h: simulasiGuru(c.rows, k, km) })), h = semua.find((x) => x.k === jenis).h;
    const pro = proyeksiPensiun(c.ag, formasi);
    return html`${menuSimulasi(c, 'guru')}
    <div class="lembar"><form class="pemilih" id="sim"><div class="isian"><label for="j">Jenis guru</label><select id="j">${opsi(JENIS, jenis)}</select></div><div class="isian"><label for="km">Jarak pindah maksimal (km)</label><input id="km" type="number" min="1" max="100" value="${km}"></div><div class="isian"><label for="fo">Formasi baru per tahun</label><input id="fo" type="number" min="0" max="2000" value="${formasi}"></div><button class="tombol utama">Hitung</button></form></div>
    ${papanAngka([{ label: 'Kekurangan awal', nilai: angka(h.awalKurang), satuan: 'guru' }, { label: 'Kelebihan di sekolah lain', nilai: angka(h.awalLebih), satuan: 'guru' }, { label: 'Tertutup dengan pemindahan', nilai: angka(h.terpenuhi), ket: `${angka(h.pindah.filter((x) => x.sama).reduce((t, x) => t + x.jumlah, 0))} dalam kecamatan yang sama` }, { label: 'Tetap perlu formasi', nilai: angka(h.sisaKurang), satuan: 'guru' }, { label: 'Kelebihan tersisa', nilai: angka(h.sisaLebih), satuan: 'guru' }])}
    <div class="kisi"><div class="lembar k6">${grafik({ jenis: 'batang', judul: 'Cara menutup kekurangan', sub: 'Sekolah negeri, per jenis guru', kategori: semua.map((x) => x.l), seri: [{ nama: 'Dengan pemindahan', warna: 1, nilai: semua.map((x) => x.h.terpenuhi) }, { nama: 'Perlu formasi baru', warna: 2, nilai: semua.map((x) => x.h.sisaKurang) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Guru ASN lima tahun ke depan', sub: `Setelah pensiun, dengan ${angka(formasi)} formasi baru per tahun`, kategori: [String(c.tahun), ...pro.map((p) => String(c.tahun + p.ke))], labelKategori: 'Tahun', seri: [{ nama: 'Guru ASN', warna: 1, nilai: [c.ag.guru.asn, ...pro.map((p) => p.asn)] }], acuan: { nilai: c.ag.guru.butuh, label: `Kebutuhan ${angka(c.ag.guru.butuh)}` }, proyeksiDari: 1 })}</div>
      ${lembar('Usulan pemindahan', 'Pasangan sekolah terdekat, kecamatan yang sama didahulukan.', tabel({ judul: 'Usulan pemindahan guru', baris: h.pindah, unduh: `pemindahan-guru-${jenis}-${c.tahun}`, kosong: 'Tidak ada pasangan sekolah yang memenuhi batas jarak.', kolom: [{ judul: 'Dari sekolah', nilai: (x) => x.dari.nama, tampil: (x) => c.sekolah(x.dari) }, { judul: 'Kecamatan asal', nilai: (x) => x.dari.kecamatan }, { judul: 'Ke sekolah', nilai: (x) => x.ke.nama, tampil: (x) => c.sekolah(x.ke) }, { judul: 'Kecamatan tujuan', nilai: (x) => x.ke.kecamatan }, { judul: 'Guru', angka: true, nilai: (x) => x.jumlah }, { judul: 'Jarak (km)', angka: true, nilai: (x) => x.km, tampil: (x) => angka(x.km, 1) }, { judul: 'Akses tujuan', nilai: (x) => x.ke.akses }] }))}</div>
    ${metode(['Hanya sekolah negeri. Guru di sekolah swasta tidak dipindahkan.', 'Jarak dihitung garis lurus antarkoordinat. Jarak tempuh sebenarnya bisa lebih jauh.', 'Status kepegawaian dan domisili guru tidak diperhitungkan. Daftar ini bahan awal, bukan keputusan mutasi.', 'Proyeksi ASN mencakup PNS, PPPK, dan PPPK paruh waktu. Kebutuhan dianggap tetap.'])}`;
  },
  setelah(el, c, ulang) {
    $('#sim', el).addEventListener('submit', (e) => { e.preventDefault(); jenis = $('#j', el).value; km = Math.max(1, Number($('#km', el).value) || 10); formasi = Math.max(0, Math.round(Number($('#fo', el).value) || 0)); ulang(); });
  },
});
