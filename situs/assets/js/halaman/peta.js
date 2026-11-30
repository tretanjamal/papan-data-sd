import { html, $, jalur, pasang } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { peta, kelasWarna, skala } from '../komponen/peta.js';
import { ambilGeo } from '../inti/data.js';
import { AKR, opsi } from '../komponen/umum.js';
import { angka, persen } from '../inti/format.js';

const UKURAN = {
  murid: ['Jumlah murid', (k) => k.ag.murid.total, (v) => angka(v)],
  sekolah: ['Jumlah sekolah', (k) => k.ag.sekolah.total, (v) => angka(v)],
  layak: ['Ruang kelas layak', (k) => k.ag.ruang.layakPersen, (v) => persen(v)],
  rasio: ['Murid per rombel', (k) => k.ag.murid.rasio, (v) => angka(v, 1)],
  sertifikat: ['Guru bersertifikat', (k) => k.ag.guru.sertifikatPersen, (v) => persen(v)],
};
mulaiPortal({
  kunci: 'peta', judul: 'Peta sekolah', tanya: 'Warna wilayah menunjukkan nilai per kecamatan, titik menunjukkan lokasi sekolah. Klik titik untuk membuka profil sekolah.',
  isi: () => html`<div class="lebar isi-portal"><div class="pemilih" style="display:flex;gap:14px;flex-wrap:wrap"><div class="isian" style="min-width:220px"><label for="ukuran">Warna wilayah</label><select id="ukuran">${opsi(Object.entries(UKURAN).map(([k, v]) => [k, v[0]]), 'murid')}</select></div></div>
    <div><div id="peta"></div><div id="skala"></div><ul class="legenda" style="margin-top:8px"><li><i class="bulat" style="background:var(--s2)"></i>SD negeri</li><li><i class="bulat" style="background:var(--s3)"></i>SD swasta</li></ul></div></div>`,
  async setelah(el, b) {
    const geo = await ambilGeo(), rows = b.rekap(b.tahun[0]), kec = b.perKecamatan(rows), cari = new Map(kec.map((k) => [k.nama, k]));
    const titik = rows.filter((r) => r.lat !== null && r.lng !== null).map((r) => ({ lat: r.lat, lng: r.lng, nama: r.nama, warna: r.status === 'Negeri' ? 2 : 3, tautan: jalur('sekolah/profil/', { npsn: r.npsn }), baris: [{ nilai: angka(r.murid?.total), nama: 'murid' }, { nilai: angka(r.guru?.total), nama: 'guru' }, { nilai: AKR[r.akreditasi], nama: 'akreditasi' }] }));
    const gambar = () => {
      const [l, n, f] = UKURAN[$('#ukuran', el).value];
      const w = kelasWarna(kec.map(n));
      const t = document.createElement('div');
      $('#peta', el).replaceChildren(t);
      peta(t, { geo, titik, tinggi: Math.min(640, Math.max(420, innerHeight - 220)), isi: (nm) => w.warna(cari.has(nm) ? n(cari.get(nm)) : null), tipIsi: (nm) => (cari.has(nm) ? [{ nilai: f(n(cari.get(nm))), nama: l }] : []) });
      pasang($('#skala', el), skala(w, f));
    };
    $('#ukuran', el).addEventListener('change', gambar);
    gambar();
  },
});
