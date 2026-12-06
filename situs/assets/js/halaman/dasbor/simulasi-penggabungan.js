import { html, $ } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { menuSimulasi } from '../../komponen/menu-simulasi.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, lencana, metode } from '../../komponen/umum.js';
import { kajianPenggabungan } from '../../layanan/simulasi.js';
import { angka } from '../../inti/format.js';

let maksMurid = null, maksKm = null;
mulaiDasbor({
  kunci: 'simulasi', sub: 'penggabungan', judul: 'Simulasi kebijakan', tanya: 'Sekolah kecil mana yang layak dikaji untuk digabung, dan sekolah mana yang mampu menampungnya?',
  render(c) {
    maksMurid ??= c.a.sekolah_kecil; maksKm ??= c.a.jarak_gabung;
    const h = kajianPenggabungan(c.rows, c.a, { maksMurid, maksKm }), ya = h.filter((x) => x.layak);
    return html`${menuSimulasi(c, 'penggabungan')}
    <div class="lembar"><form class="pemilih" id="sim"><div class="isian"><label for="m">Batas sekolah kecil (murid)</label><input id="m" type="number" min="1" max="500" value="${maksMurid}"></div><div class="isian"><label for="km">Jarak maksimal (km)</label><input id="km" type="number" min="0.5" max="30" step="0.5" value="${maksKm}"></div><button class="tombol utama">Hitung</button></form></div>
    ${papanAngka([{ label: 'Sekolah negeri kecil', nilai: angka(h.length) }, { label: 'Layak dikaji', nilai: angka(ya.length), ket: 'ada penerima dan akses biasa' }, { label: 'Murid terdampak', nilai: angka(ya.reduce((t, x) => t + x.sekolah.murid.total, 0)) }, { label: 'Guru dapat didistribusikan', nilai: angka(ya.reduce((t, x) => t + x.guru, 0)) }, { label: 'Tidak layak digabung', nilai: angka(h.length - ya.length), ket: 'perlu pengajaran rangkap kelas' }])}
    ${lembar('Hasil kajian', 'Sekolah yang tidak layak digabung tetap ditampilkan beserta hambatannya.', tabel({ judul: 'Kajian penggabungan', baris: h, unduh: `kajian-penggabungan-${c.tahun}`, kosong: 'Tidak ada sekolah negeri di bawah batas murid.', kolom: [{ judul: 'Sekolah kecil', nilai: (x) => x.sekolah.nama, tampil: (x) => c.sekolah(x.sekolah) }, { judul: 'Kecamatan', nilai: (x) => x.sekolah.kecamatan }, { judul: 'Murid', angka: true, nilai: (x) => x.sekolah.murid.total }, { judul: 'Guru', angka: true, nilai: (x) => x.guru }, { judul: 'Sekolah penerima terdekat', nilai: (x) => x.penerima?.sekolah.nama ?? '–', tampil: (x) => (x.penerima ? c.sekolah(x.penerima.sekolah) : '–') }, { judul: 'Jarak (km)', angka: true, nilai: (x) => x.penerima?.km ?? null, tampil: (x) => angka(x.penerima?.km, 1) }, { judul: 'Kursi tersisa', angka: true, nilai: (x) => x.penerima?.kursi ?? null, tampil: (x) => angka(x.penerima?.kursi) }, { judul: 'Penilaian', nilai: (x) => (x.layak ? 'Layak dikaji' : x.hambatan.join('; ')), tampil: (x) => (x.layak ? lencana('baik', 'Layak dikaji') : html`${x.hambatan.map((t) => html`<div>${t}</div>`)}`) }] }))}
    ${metode(['Kursi tersisa = rombel yang memiliki ruang × batas murid per rombel, dikurangi murid saat ini.', 'Jarak garis lurus. Kondisi jalan, sungai, dan keselamatan murid wajib diperiksa di lapangan.', 'Penggabungan memerlukan musyawarah dengan masyarakat dan mengikuti ketentuan yang berlaku.'])}`;
  },
  setelah(el, c, ulang) {
    $('#sim', el).addEventListener('submit', (e) => { e.preventDefault(); maksMurid = Math.max(1, Number($('#m', el).value) || c.a.sekolah_kecil); maksKm = Math.max(0.5, Number($('#km', el).value) || c.a.jarak_gabung); ulang(); });
  },
});
