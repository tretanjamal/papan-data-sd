import { html, $, param } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { lembar } from '../../komponen/umum.js';
import { labelSekolah, cariSekolah } from '../../layanan/cari.js';
import { angka, persen, rupiahRingkas } from '../../inti/format.js';

const BARIS = [
  ['Sekolah', (x) => x.sekolah.total, angka], ['Murid', (x) => x.murid.total, angka], ['Murid per rombel', (x) => x.murid.rasio, (v) => angka(v, 1)], ['Sekolah padat', (x) => x.murid.padat, angka], ['Putus sekolah per seribu', (x) => x.khusus.putusPerSeribu, (v) => angka(v, 1)],
  ['Guru', (x) => x.guru.total, angka], ['Murid per guru', (x) => x.guru.rasioMurid, (v) => angka(v, 1)], ['Kekurangan guru', (x) => x.guru.kurang, angka], ['Guru bersertifikat', (x) => x.guru.sertifikatPersen, persen], ['Guru honorer', (x) => x.guru.honorerPersen, persen],
  ['Ruang kelas layak', (x) => x.ruang.layakPersen, persen], ['Ruang rusak berat', (x) => x.ruang.kelas.rusak_berat, angka], ['Kekurangan ruang kelas', (x) => x.ruang.kurang, angka], ['Sekolah toilet belum cukup', (x) => x.ruang.toiletKurang, angka],
  ['Literasi', (x) => x.mutu.literasi, (v) => angka(v, 1)], ['Numerasi', (x) => x.mutu.numerasi, (v) => angka(v, 1)], ['Kualitas pembelajaran', (x) => x.mutu.kualitas_ajar, (v) => angka(v, 1)],
  ['Alokasi BOS', (x) => x.bos.alokasi, rupiahRingkas], ['Serapan BOS', (x) => x.bos.serapan, persen], ['Patuh komponen BOS', (x) => x.bos.patuhPersen, persen], ['Akreditasi A atau B', (x) => x.sekolah.akreditasiAB, persen],
];
// Pilihan disimpan di alamat agar hasil perbandingan bisa dibagikan.
let pilih = (param('vs') ?? '').split('|').filter(Boolean).slice(0, 3);

mulaiDasbor({
  kunci: 'banding', judul: 'Bandingkan', tanya: 'Sandingkan sampai tiga kecamatan atau sekolah pada indikator yang sama.',
  render(c) {
    const kec = c.b.kecamatan.map((k) => k.nama), semua = c.b.rekap(c.tahun);
    if (!pilih.length) pilih = kec.slice(0, 2).map((k) => `k:${k}`);
    const ada = pilih.map((p) => (p.startsWith('k:') ? { kode: p, nama: p.slice(2), rows: semua.filter((r) => r.kecamatan === p.slice(2)) } : { kode: p, nama: semua.filter((r) => r.npsn === p.slice(2)).map(labelSekolah)[0], rows: semua.filter((r) => r.npsn === p.slice(2)) })).filter((x) => x.rows.length);
    const ag = ada.map((x) => c.b.agregat(x.rows)), kab = c.b.agregat(semua);
    const riw = (x) => c.riwayat.map((t) => { const s = new Set(x.rows.map((r) => r.npsn)); return c.b.agregat(c.b.rekap(t).filter((r) => s.has(r.npsn))); });
    const riwayat = ada.map(riw);
    return html`<div class="lembar"><form class="pemilih" id="pb">${[0, 1, 2].map((i) => html`<div class="isian"><label for="p${i}">Pilihan ${i + 1}</label><input id="p${i}" list="daftar-banding" type="text" value="${ada[i] ? ada[i].nama : ''}" placeholder="Ketik nama kecamatan atau sekolah" autocomplete="off"></div>`)}<button class="tombol utama">Bandingkan</button></form>
      <datalist id="daftar-banding">${kec.map((k) => html`<option value="${k}">Kecamatan</option>`)}${semua.map((r) => html`<option value="${labelSekolah(r)}">Kecamatan ${r.kecamatan}</option>`)}</datalist><p id="pb-pesan" class="kecil" role="alert" style="margin-top:8px;color:var(--kritis-teks)"></p></div>
    <div class="kisi">${lembar('Perbandingan indikator', `Kolom terakhir adalah rata-rata atau jumlah ${c.p.nama_daerah}.`, html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Indikator</th>${ada.map((x) => html`<th class="angka">${x.nama}</th>`)}<th class="angka">${c.p.nama_daerah}</th></tr></thead><tbody>${BARIS.map(([l, n, f]) => html`<tr><td>${l}</td>${ag.map((x) => html`<td class="angka"><b>${f(n(x))}</b></td>`)}<td class="angka redup">${f(n(kab))}</td></tr>`)}</tbody></table></div>`)}
      ${[['Literasi', (x) => x.mutu.literasi, 'desimal'], ['Numerasi', (x) => x.mutu.numerasi, 'desimal'], ['Ruang kelas layak', (x) => x.ruang.layakPersen, 'persen'], ['Murid', (x) => x.murid.total, 'angka']].map(([judul, n, format]) => html`<div class="lembar k6">${grafik({ jenis: 'garis', judul, format, kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: ada.map((x, i) => ({ nama: x.nama, warna: i + 1, nilai: riwayat[i].map(n) })) })}</div>`)}</div>`;
  },
  setelah(el, c, ulang) {
    $('#pb', el).addEventListener('submit', (e) => {
      e.preventDefault();
      const semua = c.b.rekap(c.tahun), baru = [], salah = [];
      for (const i of [0, 1, 2]) {
        const v = $(`#p${i}`, el).value.trim();
        if (!v) continue;
        const k = c.b.kecamatan.find((x) => x.nama.toLowerCase() === v.toLowerCase()), s = cariSekolah(semua, v);
        if (k) baru.push(`k:${k.nama}`); else if (s) baru.push(`s:${s.npsn}`); else salah.push(v);
      }
      if (salah.length || !baru.length) { $('#pb-pesan', el).textContent = salah.length ? `Tidak ditemukan atau namanya dipakai beberapa sekolah: ${salah.join(', ')}. Pilih dari daftar yang muncul saat mengetik.` : 'Isi paling sedikit satu pilihan.'; return; }
      pilih = [...new Set(baru)];
      const u = new URL(location.href);
      u.searchParams.set('vs', pilih.join('|'));
      history.replaceState(null, '', u);
      ulang();
    });
  },
});
