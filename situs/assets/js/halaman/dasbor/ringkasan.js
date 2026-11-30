import { html } from '../../inti/dom.js';
import { mulaiDasbor, daftarTemuan } from '../../komponen/kerangka-dasbor.js';
import { grafik, meter } from '../../komponen/grafik.js';
import { papanAngka, lembar, kelasKalor } from '../../komponen/umum.js';
import { temuanSemua } from '../../layanan/temuan.js';
import { urutPrioritas } from '../../layanan/prioritas.js';
import { nilaiIndikatorSemua } from '../../layanan/rekap.js';
import { INDIKATOR } from '../../inti/acuan.js';
import { angka, persen, rupiahRingkas, nilaiIndikator } from '../../inti/format.js';

// Kolom papan kecamatan. `buruk`: makin besar makin perlu perhatian, dipakai untuk kepekatan warna.
const KOLOM = [
  ['Murid per rombel', (k) => k.ag.murid.rasio, (v) => angka(v, 1), (v) => v],
  ['Kurang guru', (k) => (k.ag.guru.butuh ? (k.ag.guru.kurang / k.ag.guru.butuh) * 100 : null), (v) => persen(v, 0), (v) => v],
  ['Ruang tak layak', (k) => (k.ag.ruang.layakPersen === null ? null : 100 - k.ag.ruang.layakPersen), (v) => persen(v, 0), (v) => v],
  ['Toilet kurang', (k) => (k.ag.ruang.sekolah ? (k.ag.ruang.toiletKurang / k.ag.ruang.sekolah) * 100 : null), (v) => persen(v, 0), (v) => v],
  ['Literasi', (k) => k.ag.mutu.literasi, (v) => angka(v, 1), (v) => -v],
  ['Numerasi', (k) => k.ag.mutu.numerasi, (v) => angka(v, 1), (v) => -v],
  ['Serapan BOS', (k) => k.ag.bos.serapan, (v) => persen(v, 0), (v) => -v],
  ['Tidak patuh BOS', (k) => (k.ag.bos.patuhPersen === null ? null : 100 - k.ag.bos.patuhPersen), (v) => persen(v, 0), (v) => v],
];

mulaiDasbor({
  kunci: 'ringkasan', judul: 'Ringkasan', tanya: (c) => `Keadaan ${c.wilayah} dan hal yang perlu diputuskan.`,
  render(c) {
    const { ag, lalu } = c;
    const t = temuanSemua({ ag, kec: c.kec, pdd: c.pdd, a: c.a, lalu, tahun: c.tahun });
    const nilai = nilaiIndikatorSemua(ag, c.pdd), target = c.b.target(c.tahun);
    const beda = (kini, dulu, d = 0, s = '') => (dulu === null || dulu === undefined || kini === null ? '' : html`<b>${kini - dulu >= 0 ? '+' : '−'}${angka(Math.abs(kini - dulu), d)}${s}</b> dari tahun lalu`);
    const prio = urutPrioritas(c.rows, c.a).slice(0, 8);
    const jumlah = (x) => t.filter((y) => y.tingkat === x).length;
    return html`${papanAngka([
      { label: 'Sekolah', nilai: angka(ag.sekolah.total), ket: `${angka(ag.sekolah.negeri)} negeri, ${angka(ag.sekolah.swasta)} swasta` },
      { label: 'Murid', nilai: angka(ag.murid.total), ket: beda(ag.murid.total, lalu?.murid.total) },
      { label: 'Guru', nilai: angka(ag.guru.total), ket: `kurang ${angka(ag.guru.kurang)} dari kebutuhan` },
      { label: 'Ruang kelas layak', nilai: persen(ag.ruang.layakPersen), ket: beda(ag.ruang.layakPersen, lalu?.ruang.layakPersen, 1, ' poin') },
      { label: 'Literasi', nilai: angka(ag.mutu.literasi, 1), ket: beda(ag.mutu.literasi, lalu?.mutu.literasi, 1) },
      { label: 'Numerasi', nilai: angka(ag.mutu.numerasi, 1), ket: beda(ag.mutu.numerasi, lalu?.mutu.numerasi, 1) },
      { label: 'Serapan BOS', nilai: persen(ag.bos.serapan), ket: `sisa ${rupiahRingkas(ag.bos.sisa)}` },
      c.pdd && { label: 'Partisipasi 7–12', nilai: persen(c.pdd.aps), ket: `${angka(c.pdd.ats)} anak tidak sekolah` },
    ])}
    <div class="kisi">
      ${lembar('Perlu keputusan', `${jumlah('kritis')} temuan kritis dan ${jumlah('serius')} serius dari ${t.length} temuan. Diurutkan menurut tingkat.`, daftarTemuan(c, t, 7), { kelas: 'k8' })}
      ${lembar('Capaian terhadap target', `Target tahun ${c.tahun}. Garis tegak menandai target.`, Object.keys(target).length ? meter(Object.entries(INDIKATOR).filter(([k]) => nilai[k] !== null).map(([k, i]) => ({ nama: i.label, persen: nilai[k], batas: target[k], teks: `${nilaiIndikator(nilai[k], i.satuan)}${target[k] !== undefined ? ` / ${nilaiIndikator(target[k], i.satuan)}` : ''}`, warna: target[k] === undefined || nilai[k] >= target[k] ? 's1' : nilai[k] >= target[k] * 0.95 ? 'waspada' : 'kritis' }))) : html`<p class="redup">Isi tab Target di spreadsheet untuk membandingkan capaian dengan target Renstra.</p>`, { kelas: 'k4' })}
      ${c.kec.length > 1 ? lembar('Papan kecamatan', 'Makin pekat warnanya, makin perlu perhatian dibanding kecamatan lain. Klik nama kecamatan untuk menyaring.', html`<div class="tabel-wadah"><table class="tabel kalor"><thead><tr><th>Kecamatan</th><th class="angka">Sekolah</th><th class="angka">Murid</th>${KOLOM.map(([l]) => html`<th style="text-align:center">${l}</th>`)}</tr></thead><tbody>${(() => {
        const kelas = KOLOM.map(([, n, , buruk]) => kelasKalor(c.kec.map((k) => { const v = n(k); return v === null ? null : buruk(v); })));
        return c.kec.map((k) => html`<tr><td><a href="${c.ke('dasbor/', { kec: k.nama })}">${k.nama}</a></td><td class="angka">${angka(k.ag.sekolah.total)}</td><td class="angka">${angka(k.ag.murid.total)}</td>${KOLOM.map(([, n, f, buruk], i) => { const v = n(k); return html`<td class="q ${kelas[i](v === null ? null : buruk(v))}">${f(v)}</td>`; })}</tr>`);
      })()}</tbody></table></div>`) : ''}
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Literasi dan numerasi', sub: 'Rata-rata skor sekolah', format: 'desimal', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Literasi', warna: 1, nilai: c.tren((x) => x.mutu.literasi) }, { nama: 'Numerasi', warna: 2, nilai: c.tren((x) => x.mutu.numerasi) }] })}</div>
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', judul: 'Ruang kelas tidak layak', sub: 'Jumlah ruang rusak sedang dan rusak berat', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Rusak sedang', warna: 'serius', nilai: c.tren((x) => x.ruang.kelas.rusak_sedang) }, { nama: 'Rusak berat', warna: 'kritis', nilai: c.tren((x) => x.ruang.kelas.rusak_berat) }] })}</div>
      ${lembar('Sekolah paling mendesak', 'Indeks prioritas 0–100 dari lima dimensi.', html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Sekolah</th><th>Kecamatan</th><th>Indeks</th><th class="angka">Rusak berat</th><th class="angka">Kurang guru</th><th class="angka">Numerasi</th></tr></thead><tbody>${prio.map((x) => html`<tr><td>${c.sekolah(x.r)}</td><td>${x.r.kecamatan}</td><td><span class="skor-batang"><i style="--w:${x.indeks}%"></i>${angka(x.indeks)}</span></td><td class="angka">${angka(x.r.ruang?.kelas.rusak_berat)}</td><td class="angka">${angka(x.r.guru?.kurang)}</td><td class="angka">${angka(x.r.mutu?.numerasi, 1)}</td></tr>`)}</tbody></table></div><p style="margin-top:12px"><a href="${c.ke('dasbor/prioritas/')}">Buka daftar prioritas lengkap</a></p>`)}
    </div>`;
  },
});
