import { html } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { INDIKATOR, ACUAN } from '../inti/acuan.js';
import { angka, rupiah } from '../inti/format.js';

mulaiPortal({
  kunci: 'tentang', judul: 'Tentang data', tanya: 'Sumber, definisi, dan ambang yang dipakai di portal dan dashboard.',
  isi: (b) => html`<div class="lebar isi-portal prosa">
    <h2 style="margin-top:0">Sumber data</h2><p>Data sekolah, murid, guru, dan sarana prasarana berasal dari Dapodik. Data BOS berasal dari laporan sekolah. Skor mutu berasal dari Rapor Pendidikan. Data penduduk berasal dari Disdukcapil atau BPS. Semua data dikelola ${b.profil.nama_bidang}.</p>
    <h2>Definisi indikator</h2><dl>${Object.values(INDIKATOR).map((i) => html`<dt style="font-weight:650;margin-top:12px">${i.label}</dt><dd style="margin:2px 0 0">${i.definisi}</dd>`)}
      <dt style="font-weight:650;margin-top:12px">Ruang kelas layak</dt><dd style="margin:2px 0 0">Ruang berkondisi baik atau rusak ringan. Rusak sedang dan rusak berat dihitung tidak layak.</dd>
      <dt style="font-weight:650;margin-top:12px">Kebutuhan guru</dt><dd style="margin:2px 0 0">Satu guru kelas per rombel, ditambah guru PAI dan PJOK menurut beban jam mengajar.</dd></dl>
    <h2>Ambang dan dasar hukum</h2><p>Ambang tanpa dasar hukum ditandai sebagai asumsi dinas dan dapat berubah.</p>
    <div class="tabel-wadah"><table class="tabel"><thead><tr><th>Ambang</th><th class="angka">Nilai</th><th>Dasar</th></tr></thead><tbody>${Object.entries(ACUAN).map(([k, v]) => html`<tr><td>${v.label}</td><td class="angka">${v.satuan === 'Rp' ? rupiah(b.acuan[k]) : `${angka(b.acuan[k])} ${v.satuan}`}</td><td>${v.sumber}</td></tr>`)}</tbody></table></div>
    <h2>Yang tidak diterbitkan</h2><p>Portal publik tidak memuat temuan per sekolah, kepatuhan BOS per sekolah, arus murid, status jabatan kepala sekolah, dan skor prioritas. Rata-rata mutu kecamatan hanya terbit bila paling sedikit tiga sekolah memiliki skor.</p></div>`,
});
