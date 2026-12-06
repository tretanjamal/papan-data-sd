import { html } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { menuSimulasi } from '../../komponen/menu-simulasi.js';
import { grafik } from '../../komponen/grafik.js';
import { papanAngka, lembar, metode } from '../../komponen/umum.js';
import { proyeksiMurid, rombelMinimal, kebutuhanGuru } from '../../layanan/simulasi.js';
import { angka, persen } from '../../inti/format.js';

mulaiDasbor({
  kunci: 'simulasi', sub: 'proyeksi', judul: 'Simulasi kebijakan', tanya: 'Berapa murid, rombel, guru, dan ruang kelas yang dibutuhkan tiga tahun ke depan?',
  render(c) {
    const riw = (kec) => c.riwayat.map((t) => { const ag = c.b.agregat(c.rowsTahun(t).filter((r) => !kec || r.kecamatan === kec)); return { tahun: t, kelas: ag.murid.kelas.map((k) => k.total), total: ag.murid.total }; }).filter((r) => r.total > 0);
    const p = proyeksiMurid(riw(), 3);
    if (!p) return html`${menuSimulasi(c, 'proyeksi')}<div class="lembar"><p class="kosong">Proyeksi membutuhkan data murid paling sedikit dua tahun.</p></div>`;
    const r = riw(), kini = r.at(-1), akhir = p.hasil.at(-1);
    const kec = c.kec.map((k) => { const h = proyeksiMurid(riw(k.nama), 3), n = k.ag.murid.total, a = h?.hasil.at(-1).total ?? null; return { nama: k.nama, kini: n, akhir: a, ubah: a === null || !n ? null : ((a - n) / n) * 100, rombel: a === null ? null : rombelMinimal(a, c.a), ruang: k.ag.ruang.kelas.layak, rombelKini: k.ag.murid.rombel }; });
    return html`${menuSimulasi(c, 'proyeksi')}
    ${papanAngka([{ label: `Murid ${kini.tahun}`, nilai: angka(kini.total) }, { label: `Murid ${akhir.tahun}`, nilai: angka(akhir.total), ket: `${akhir.total >= kini.total ? '+' : '−'}${persen(Math.abs(((akhir.total - kini.total) / kini.total) * 100))}` }, { label: 'Pertumbuhan kelas 1', nilai: persen((p.tumbuh - 1) * 100), ket: 'rata-rata per tahun' }, { label: 'Murid naik kelas', nilai: persen((p.bertahan.reduce((x, y) => x + y, 0) / 5) * 100), ket: 'rata-rata bertahan antarkelas' }, { label: 'Rombel paling sedikit', nilai: angka(rombelMinimal(akhir.total, c.a)), ket: `pada ${c.a.murid_per_rombel} murid per rombel` }, { label: 'Ruang kelas layak kini', nilai: angka(c.ag.ruang.kelas.layak) }])}
    <div class="kisi"><div class="lembar k7">${grafik({ jenis: 'garis', judul: 'Jumlah murid dan proyeksi', sub: 'Garis putus-putus adalah proyeksi', kategori: [...r.map((x) => String(x.tahun)), ...p.hasil.map((x) => String(x.tahun))], labelKategori: 'Tahun', proyeksiDari: r.length, seri: [{ nama: 'Murid', warna: 1, nilai: [...r.map((x) => x.total), ...p.hasil.map((x) => x.total)] }] })}</div>
      ${lembar('Proyeksi per kelas', '', html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Kelas</th><th class="angka">${kini.tahun}</th>${p.hasil.map((x) => html`<th class="angka">${x.tahun}</th>`)}</tr></thead><tbody>${[0, 1, 2, 3, 4, 5].map((i) => html`<tr><td>Kelas ${i + 1}</td><td class="angka">${angka(kini.kelas[i])}</td>${p.hasil.map((x) => html`<td class="angka">${angka(x.kelas[i])}</td>`)}</tr>`)}</tbody><tfoot><tr><td>Jumlah</td><td class="angka">${angka(kini.total)}</td>${p.hasil.map((x) => html`<td class="angka">${angka(x.total)}</td>`)}</tr><tr><td>Guru kelas minimal</td><td class="angka">${angka(rombelMinimal(kini.total, c.a))}</td>${p.hasil.map((x) => html`<td class="angka">${angka(kebutuhanGuru(rombelMinimal(x.total, c.a), c.a).kelas)}</td>`)}</tr></tfoot></table></div>`, { kelas: 'k5' })}
      <div class="lembar k6">${grafik({ jenis: 'batang', judul: `Perubahan murid sampai ${akhir.tahun}`, sub: 'Persen dari jumlah sekarang', format: 'persen', warnaNegatif: 2, kategori: kec.map((x) => x.nama), seri: [{ nama: 'Perubahan', warna: 1, nilai: kec.map((x) => x.ubah) }] })}</div>
      ${lembar('Kebutuhan per kecamatan', `Perkiraan tahun ${akhir.tahun}`, html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Kecamatan</th><th class="angka">Murid kini</th><th class="angka">Murid ${akhir.tahun}</th><th class="angka">Rombel kini</th><th class="angka">Rombel paling sedikit</th><th class="angka">Ruang layak</th></tr></thead><tbody>${kec.map((x) => html`<tr><td>${x.nama}</td><td class="angka">${angka(x.kini)}</td><td class="angka">${angka(x.akhir)}</td><td class="angka">${angka(x.rombelKini)}</td><td class="angka">${angka(x.rombel)}</td><td class="angka">${angka(x.ruang)}</td></tr>`)}</tbody></table></div>`, { kelas: 'k6' })}</div>
    ${metode(['Metode kohor bertahan: murid kelas 2 tahun depan = murid kelas 1 sekarang × rata-rata porsi bertahan yang diamati, dan seterusnya.', 'Murid kelas 1 mengikuti rata-rata pertumbuhan tahunan yang diamati. Perpindahan penduduk besar dan sekolah baru tidak terbaca.', 'Rombel paling sedikit mengasumsikan murid tersebar sempurna. Kebutuhan nyata lebih tinggi, terutama di daerah dengan sekolah kecil.'])}`;
  },
});
