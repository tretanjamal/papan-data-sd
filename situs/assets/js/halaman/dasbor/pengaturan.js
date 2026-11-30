import { html, $, pasang } from '../../inti/dom.js';
import { mulaiDasbor, wajibMasuk } from '../../komponen/kerangka-dasbor.js';
import { lembar, opsi } from '../../komponen/umum.js';
import { simpanPengaturan, simulasi } from '../../inti/data.js';
import { ACUAN } from '../../inti/acuan.js';

const PROFIL = [['nama_daerah', 'Nama daerah'], ['nama_dinas', 'Nama dinas'], ['nama_bidang', 'Nama bidang'], ['nama_portal', 'Nama portal'], ['alamat', 'Alamat kantor'], ['kontak', 'Kontak'], ['ibu_kota', 'Tempat tanda tangan laporan'], ['nama_kadis', 'Nama kepala dinas'], ['nip_kadis', 'NIP kepala dinas'], ['nama_kabid', 'Nama kepala bidang'], ['nip_kabid', 'NIP kepala bidang']];
const SAKLAR = [['bos_publik', 'Tampilkan alokasi dan serapan BOS per sekolah di portal publik'], ['mutu_publik', 'Tampilkan skor mutu per sekolah di portal publik'], ['simulasi', 'Tampilkan pita "data simulasi"']];
mulaiDasbor({
  kunci: 'pengaturan', judul: 'Pengaturan', saring: false, tanya: 'Identitas dinas, data yang terbit ke publik, dan ambang penilaian.',
  render(c) {
    if (c.pengguna.peran !== 'admin') return html`<div class="lembar"><p class="kosong">Halaman ini hanya untuk admin.</p></div>`;
    const kel = [...new Set(Object.values(ACUAN).map((a) => a.kelompok))];
    return html`${simulasi ? html`<p class="pesan">Mode simulasi: perubahan tidak dapat disimpan. Sambungkan spreadsheet lebih dulu (lihat docs/01-pemasangan.md).</p>` : ''}<div id="pesan" role="alert"></div><form id="f" style="display:grid;gap:18px">
      ${lembar('Identitas', '', html`<div class="dua-kolom">${PROFIL.map(([k, l]) => html`<div class="isian"><label for="p-${k}">${l}</label><input type="text" id="p-${k}" name="profil.${k}" value="${c.p[k]}" maxlength="300"></div>`)}</div>`)}
      ${lembar('Yang terbit ke publik', '', html`<div class="dua-kolom">${SAKLAR.map(([k, l]) => html`<div class="isian"><label for="p-${k}">${l}</label><select id="p-${k}" name="profil.${k}">${opsi([['Ya', 'Ya'], ['Tidak', 'Tidak']], c.p[k])}</select></div>`)}</div>`)}
      ${kel.map((g) => lembar(`Ambang ${g}`, '', html`<div class="dua-kolom" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${Object.entries(ACUAN).filter(([, v]) => v.kelompok === g).map(([k, v]) => html`<div class="isian"><label for="a-${k}">${v.label} (${v.satuan})</label><input type="number" step="any" min="0" id="a-${k}" name="acuan.${k}" value="${c.a[k]}" required><span class="bantu">${v.sumber}</span></div>`)}</div>`))}
      <div><button class="tombol utama" ${simulasi ? 'disabled' : ''}>Simpan pengaturan</button></div></form>`;
  },
  setelah(el, c) {
    $('#f', el)?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('button', e.target), isi = Object.fromEntries([...new FormData(e.target)].filter(([k, v]) => { const [g, n] = k.split('.'); return String(g === 'profil' ? c.p[n] : c.a[n]) !== v; }));
      if (!Object.keys(isi).length) { pasang($('#pesan', el), html`<p class="pesan">Tidak ada perubahan.</p>`); return; }
      b.disabled = true;
      try { await simpanPengaturan(isi); location.reload(); } catch (g) { b.disabled = false; if (g.kode === 'SESI') wajibMasuk(); else { pasang($('#pesan', el), html`<p class="pesan galat">${g.kode ? g.message : 'Terjadi kesalahan. Coba lagi.'}</p>`); scrollTo({ top: 0 }); } }
    });
  },
});
