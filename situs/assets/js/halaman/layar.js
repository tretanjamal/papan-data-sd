// Layar TV: papan 1280×720 yang diskalakan memenuhi layar apa pun.
// Hanya memakai data publik, jadi tidak perlu masuk. Panah kiri/kanan berpindah,
// spasi menjeda, F layar penuh. Durasi bisa diatur lewat alamat: layar/?detik=20
import { html, $, $$, pasang, param } from '../inti/dom.js';
import { muatPublik, ambilGeo, simulasi } from '../inti/data.js';
import { grafik, hidupkan, kosongkanGrafik } from '../komponen/grafik.js';
import { peta, kelasWarna, skala } from '../komponen/peta.js';
import { galatHalaman } from '../komponen/kerangka-portal.js';
import { angka, persen, rupiahRingkas, tanggal, tahunAjaran } from '../inti/format.js';

const DETIK = Math.min(120, Math.max(6, Number(param('detik')) || 15));
document.documentElement.dataset.tema = 'gelap';
const butir = (l, n, k) => html`<div class="butir"><span>${l}</span><b>${n}</b>${k ? html`<small>${k}</small>` : ''}</div>`;

function susun(b) {
  const th = b.tahun[0], rows = b.rekap(th), ag = b.agregat(rows), kec = b.perKecamatan(rows), pdd = b.penduduk(th), mk = b.mutuKecamatan(th);
  const tahun = [...b.tahun].reverse(), tren = tahun.map((t) => b.agregat(b.rekap(t)));
  const n = kec.map((k) => k.nama), kt = tahun.map(String);
  const kondisi = [['Baik', 'o3', 'baik'], ['Rusak ringan', 'o2', 'rusak_ringan'], ['Rusak sedang', 'serius', 'rusak_sedang'], ['Rusak berat', 'kritis', 'rusak_berat']];
  const umum = [...(b.T.pengumuman ?? [])].sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal))).slice(0, 3);
  return [
    { judul: 'Keadaan sekolah dasar', isi: html`<div class="butir-kisi">${butir('Sekolah', angka(ag.sekolah.total), `${angka(ag.sekolah.negeri)} negeri, ${angka(ag.sekolah.swasta)} swasta`)}${butir('Murid', angka(ag.murid.total), `${angka(ag.murid.l)} laki-laki, ${angka(ag.murid.p)} perempuan`)}${butir('Guru', angka(ag.guru.total), `${persen(ag.guru.sertifikatPersen, 0)} bersertifikat`)}${butir('Rombel', angka(ag.murid.rombel), `${angka(ag.murid.rasio, 1)} murid per rombel`)}${butir('Ruang kelas layak', persen(ag.ruang.layakPersen, 0), `${angka(ag.ruang.kelas.layak)} dari ${angka(ag.ruang.kelas.total)} ruang`)}${pdd ? butir('Partisipasi 7–12 tahun', persen(pdd.aps), 'anak usia sekolah yang bersekolah') : butir('Akreditasi A atau B', persen(ag.sekolah.akreditasiAB, 0), 'dari seluruh sekolah')}</div>` },
    { judul: 'Murid', isi: html`<div class="dua">${grafik({ jenis: 'garis', judul: 'Jumlah murid lima tahun', area: true, tinggi: 420, kategori: kt, seri: [{ nama: 'Murid', warna: 1, nilai: tren.map((t) => t.murid.total) }] })}${grafik({ jenis: 'batang', arah: 'v', mode: 'grup', judul: 'Murid per kelas', tinggi: 396, kategori: ag.murid.kelas.map((k) => `Kelas ${k.kelas}`), seri: [{ nama: 'Laki-laki', warna: 1, nilai: ag.murid.kelas.map((k) => k.l) }, { nama: 'Perempuan', warna: 2, nilai: ag.murid.kelas.map((k) => k.p) }] })}</div>` },
    { judul: 'Guru', isi: html`<div class="dua">${grafik({ jenis: 'batang', arah: 'v', judul: 'Guru menurut status', tinggi: 396, kategori: kt, seri: [['PNS', 1, 'pns'], ['PPPK', 2, 'pppk'], ['PPPK paruh waktu', 3, 'pppk_paruh'], ['Honorer/GTY', 4, 'honorer']].map(([nama, warna, k]) => ({ nama, warna, nilai: tren.map((t) => t.guru[k]) })) })}${grafik({ jenis: 'garis', judul: 'Guru bersertifikat pendidik', tinggi: 420, format: 'persen', kategori: kt, seri: [{ nama: 'Bersertifikat', warna: 1, nilai: tren.map((t) => t.guru.sertifikatPersen) }] })}</div>` },
    { judul: 'Ruang kelas', isi: html`<div class="dua">${grafik({ jenis: 'batang', mode: 'persen', judul: 'Kondisi ruang kelas per kecamatan', kategori: n, seri: kondisi.map(([nama, warna, k]) => ({ nama, warna, nilai: kec.map((x) => x.ag.ruang.kelas[k]) })) })}${grafik({ jenis: 'garis', judul: 'Ruang kelas layak', tinggi: 420, format: 'persen', kategori: kt, seri: [{ nama: 'Layak', warna: 1, nilai: tren.map((t) => t.ruang.layakPersen) }] })}</div>` },
    { judul: 'Sebaran murid', isi: html`<div class="peta-layar"><div data-peta></div><div data-skala></div></div>`, setelah: (el, geo) => {
      const w = kelasWarna(kec.map((k) => k.ag.murid.total)), m = new Map(kec.map((k) => [k.nama, k.ag.murid.total]));
      peta($('[data-peta]', el), { geo, tinggi: 470, titik: rows.filter((r) => r.lat !== null).map((r) => ({ lat: r.lat, lng: r.lng, nama: r.nama, warna: r.status === 'Negeri' ? 2 : 3 })), isi: (x) => w.warna(m.get(x) ?? null) });
      pasang($('[data-skala]', el), html`${skala(w, (v) => `${angka(v)} murid`)}<ul class="legenda"><li><i class="bulat" style="background:var(--s2)"></i>SD negeri</li><li><i class="bulat" style="background:var(--s3)"></i>SD swasta</li></ul>`);
    } },
    mk.length && { judul: 'Literasi dan numerasi', isi: grafik({ jenis: 'batang', arah: 'v', mode: 'grup', tinggi: 430, judul: 'Rata-rata skor Rapor Pendidikan per kecamatan', format: 'desimal', kategori: mk.map((x) => x.kecamatan), seri: [{ nama: 'Literasi', warna: 1, nilai: mk.map((x) => x.literasi) }, { nama: 'Numerasi', warna: 2, nilai: mk.map((x) => x.numerasi) }] }) },
    ag.bos.sekolah > 0 && { judul: `Dana BOS ${th}`, isi: html`<div class="butir-kisi tiga">${butir('Alokasi', rupiahRingkas(ag.bos.alokasi))}${butir('Realisasi', rupiahRingkas(ag.bos.realisasi))}${butir('Serapan', persen(ag.bos.serapan))}</div>${grafik({ jenis: 'batang', arah: 'v', tinggi: 250, judul: 'Serapan per kecamatan', format: (v) => persen(v, 0), kategori: n, seri: [{ nama: 'Serapan', warna: 1, nilai: kec.map((k) => k.ag.bos.serapan) }] })}` },
    umum.length && { judul: 'Pengumuman', isi: html`<ul class="umum">${umum.map((u) => html`<li><span>${tanggal(u.tanggal)}</span><h3>${u.judul}</h3><p>${u.ringkasan}</p></li>`)}</ul>` },
  ].filter(Boolean);
}

const akar = $('#kerangka');
let slide = [], i = 0, jeda = false, sisa = DETIK, geo = null, b;
function gambar() {
  const s = slide[i], isi = $('#isi-layar');
  kosongkanGrafik(isi);
  $('#judul-layar').textContent = s.judul;
  pasang(isi, s.isi);
  hidupkan(isi);
  s.setelah?.(isi, geo);
  $$('.titik i').forEach((t, j) => t.classList.toggle('on', j === i));
  sisa = DETIK;
}
const geser = (n) => { i = (i + n + slide.length) % slide.length; gambar(); };
const skalakan = () => { const k = Math.min(innerWidth / 1280, innerHeight / 720); $('.panggung').style.transform = `translate(-50%, -50%) scale(${k})`; };

async function mulai() {
  try {
    [b, geo] = await Promise.all([muatPublik(), ambilGeo()]);
    slide = susun(b);
    document.title = `Layar ${b.profil.nama_portal}`;
    pasang(akar, html`<main class="panggung"><header><div><b>${b.profil.nama_portal} ${b.profil.nama_daerah}</b><span>${b.profil.nama_dinas}. Tahun ajaran ${tahunAjaran(b.tahun[0])}</span></div><time id="jam"></time></header>
      <h1 id="judul-layar"></h1><section id="isi-layar" aria-live="off"></section>
      <footer><div class="titik">${slide.map(() => html`<i></i>`)}</div><span>${simulasi || b.profil.simulasi === 'Ya' ? 'DATA SIMULASI, bukan data sebenarnya' : `Data per ${tanggal(b.dibuat)}`}</span><span id="status-layar"></span></footer><div class="maju"><i></i></div></main>`);
    skalakan(); gambar();
  } catch (g) { galatHalaman(akar, g); setTimeout(() => location.reload(), 60000); }
}
addEventListener('resize', () => { if ($('.panggung')) skalakan(); });
addEventListener('keydown', (e) => {
  if (!slide.length) return;
  if (e.key === 'ArrowRight') geser(1);
  if (e.key === 'ArrowLeft') geser(-1);
  if (e.key === ' ') { e.preventDefault(); jeda = !jeda; $('#status-layar').textContent = jeda ? 'Dijeda' : ''; }
  if (e.key.toLowerCase() === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
});
document.addEventListener('dblclick', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); });
setInterval(() => {
  const j = $('#jam');
  if (!j) return;
  const d = new Date();
  j.textContent = `${d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  if (!jeda) { sisa -= 1; $('.maju i').style.width = `${((DETIK - sisa) / DETIK) * 100}%`; if (sisa <= 0) geser(1); }
}, 1000);
setTimeout(() => location.reload(), 30 * 60 * 1000); // ambil cuplikan terbaru tiap 30 menit
mulai();
