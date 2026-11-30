import { html, $, pasang } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { peta, kelasWarna, skala } from '../../komponen/peta.js';
import { ambilGeo } from '../../inti/data.js';
import { opsi } from '../../komponen/umum.js';
import { angka, persen } from '../../inti/format.js';
import { urutPrioritas } from '../../layanan/prioritas.js';

const WILAYAH = {
  prioritas: ['Rata-rata indeks prioritas', (k, p) => { const v = k.rows.map((r) => p.get(r.npsn)).filter((x) => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }, (v) => angka(v, 1)],
  tidaklayak: ['Ruang kelas tidak layak', (k) => (k.ag.ruang.layakPersen === null ? null : 100 - k.ag.ruang.layakPersen), (v) => persen(v)],
  kurangguru: ['Kekurangan guru', (k) => k.ag.guru.kurang, (v) => angka(v)],
  literasi: ['Literasi', (k) => k.ag.mutu.literasi, (v) => angka(v, 1)], numerasi: ['Numerasi', (k) => k.ag.mutu.numerasi, (v) => angka(v, 1)],
  serapan: ['Serapan BOS', (k) => k.ag.bos.serapan, (v) => persen(v)], rasio: ['Murid per rombel', (k) => k.ag.murid.rasio, (v) => angka(v, 1)], murid: ['Jumlah murid', (k) => k.ag.murid.total, (v) => angka(v)],
};
// Titik dibagi dua kelompok (perlu perhatian atau tidak) supaya tetap terbaca di atas warna wilayah.
const TITIK = {
  rb: ['Ada ruang kelas rusak berat', (r) => r.ruang?.kelas.rusak_berat > 0], guru: ['Kekurangan guru', (r) => r.guru?.kurang > 0], ruang: ['Kekurangan ruang kelas', (r) => r.ruang?.kurang > 0], padat: ['Kelas padat', (r, a) => r.murid?.rasioMaks > a.murid_per_rombel],
  toilet: ['Toilet belum cukup', (r) => r.ruang?.toilet.cukup === false], internet: ['Tanpa internet', (r) => r.fasilitas?.internet === 'Tidak ada'], mutu: ['Literasi atau numerasi kurang', (r, a) => r.mutu && (r.mutu.literasi < a.mutu_kurang || r.mutu.numerasi < a.mutu_kurang)], bos: ['Tidak patuh komponen BOS', (r) => r.bos?.patuhSemua === false], kecil: ['Sekolah kecil', (r, a) => r.murid?.total < a.sekolah_kecil],
};
const pilih = { w: 'prioritas', t: 'rb' };
let geo;
mulaiDasbor({
  kunci: 'peta', judul: 'Peta', tanya: 'Warna wilayah menunjukkan nilai kecamatan. Titik oranye menandai sekolah yang memenuhi kondisi pilihan Anda.',
  render: (c) => html`<div class="lembar"><div class="pemilih" style="margin-bottom:16px"><div class="isian"><label for="w">Warna wilayah</label><select id="w">${opsi(Object.entries(WILAYAH).map(([k, v]) => [k, v[0]]), pilih.w)}</select></div><div class="isian"><label for="t">Tandai sekolah</label><select id="t">${opsi(Object.entries(TITIK).map(([k, v]) => [k, v[0]]), pilih.t)}</select></div></div>
    <div id="peta"></div><div id="ket"></div></div>`,
  async setelah(el, c) {
    geo ??= await ambilGeo();
    const semua = c.b.rekap(c.tahun).filter((r) => !c.f.st || r.status === c.f.st), kec = c.b.perKecamatan(semua), cari = new Map(kec.map((k) => [k.nama, k]));
    const p = new Map(urutPrioritas(semua, c.a).map((x) => [x.r.npsn, x.indeks]));
    const gambar = () => {
      const [l, n, f] = WILAYAH[pilih.w], [lt, uji] = TITIK[pilih.t], w = kelasWarna(kec.map((k) => n(k, p)));
      const tampak = c.rows.filter((r) => r.lat !== null && r.lng !== null), kena = tampak.filter((r) => uji(r, c.a));
      const titik = [...tampak.filter((r) => !uji(r, c.a)).map((r) => [r, 'abu']), ...kena.map((r) => [r, 2])].map(([r, warna]) => ({ lat: r.lat, lng: r.lng, nama: r.nama, warna, tautan: c.ke('dasbor/sekolah/', { npsn: r.npsn }), baris: [{ nilai: angka(p.get(r.npsn)), nama: 'indeks prioritas' }, { nilai: angka(r.murid?.total), nama: 'murid' }, { nilai: angka(r.ruang?.kelas.rusak_berat), nama: 'ruang rusak berat' }, { nilai: angka(r.guru?.kurang), nama: 'kurang guru' }] }));
      const d = document.createElement('div');
      $('#peta', el).replaceChildren(d);
      peta(d, { geo, titik, aktif: c.f.kec, tinggi: Math.max(440, innerHeight - 330), isi: (nm) => w.warna(cari.has(nm) ? n(cari.get(nm), p) : null), tipIsi: (nm) => (cari.has(nm) ? [{ nilai: f(n(cari.get(nm), p)), nama: l }, { nilai: angka(cari.get(nm).rows.filter((r) => uji(r, c.a)).length), nama: `sekolah: ${lt.toLowerCase()}` }] : []), klikKec: (nm) => { const s = $('#f-kec'); s.value = s.value === nm ? '' : nm; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      pasang($('#ket', el), html`${skala(w, f)}<ul class="legenda" style="margin-top:8px"><li><i class="bulat" style="background:var(--s2)"></i>${lt}: ${angka(kena.length)} sekolah</li><li><i class="bulat" style="background:var(--abu)"></i>Sekolah lain: ${angka(tampak.length - kena.length)}</li></ul>${geo ? '' : html`<p class="pesan" style="margin-top:10px">Batas kecamatan belum tersedia. Letakkan berkas GeoJSON di situs/data/kecamatan.geojson.</p>`}`);
    };
    el.querySelector('#w').addEventListener('change', (e) => { pilih.w = e.target.value; gambar(); });
    el.querySelector('#t').addEventListener('change', (e) => { pilih.t = e.target.value; gambar(); });
    gambar();
  },
});
