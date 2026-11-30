import { html, unduh, keCsv } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { SKEMA } from '../inti/skema.js';
import { angka, tanggal } from '../inti/format.js';

const KET = { sekolah: 'Identitas, lokasi, status, dan akreditasi', murid: 'Murid per kelas dan jenis kelamin, beserta rombel', guru: 'Jumlah guru menurut status, tugas, dan kualifikasi', ruang: 'Jumlah ruang menurut jenis dan kondisi', fasilitas: 'Listrik, internet, air, dan perangkat', bos: 'Alokasi, penyaluran, dan realisasi BOS Reguler', penduduk: 'Penduduk usia sekolah per kecamatan', mutu: 'Skor Rapor Pendidikan per sekolah', mutu_kecamatan: 'Rata-rata literasi dan numerasi per kecamatan' };
const NAMA = { mutu_kecamatan: 'Mutu per kecamatan' };

mulaiPortal({
  kunci: 'data', judul: 'Data terbuka', tanya: 'Unduh data yang sama dengan yang ditampilkan di portal ini.',
  isi(b) {
    const ada = Object.keys(KET).filter((k) => b.T[k]?.length);
    return html`<div class="lebar isi-portal"><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Kumpulan data</th><th>Isi</th><th class="angka">Baris</th><th>Unduh</th></tr></thead><tbody>
      ${ada.map((k) => html`<tr><td><b>${NAMA[k] ?? SKEMA[k].tab}</b></td><td>${KET[k]}</td><td class="angka">${angka(b.T[k].length)}</td><td><span class="baris-tombol"><button class="tombol mini" type="button" data-csv="${k}">CSV</button><button class="tombol mini" type="button" data-json="${k}">JSON</button></span></td></tr>`)}</tbody></table></div>
      <div class="prosa"><h2>Ketentuan pemakaian</h2><p>Data boleh dipakai, diolah, dan disebarkan dengan mencantumkan sumber: ${b.profil.nama_dinas}, data per ${tanggal(b.dibuat)}.</p><p>Data pribadi guru dan murid tidak dikumpulkan dalam sistem ini. Semua angka berupa jumlah per sekolah atau per kecamatan.</p></div></div>`;
  },
  setelah(el, b) {
    el.addEventListener('click', (e) => {
      const c = e.target.dataset.csv, j = e.target.dataset.json, k = c ?? j;
      if (!k) return;
      const baris = b.T[k], kolom = Object.keys(baris[0]), nama = `${k}-${b.dibuat.slice(0, 10)}`;
      if (c) unduh(`${nama}.csv`, keCsv(kolom, baris.map((r) => kolom.map((x) => r[x]))));
      else unduh(`${nama}.json`, JSON.stringify(baris, null, 1), 'application/json');
    });
  },
});
