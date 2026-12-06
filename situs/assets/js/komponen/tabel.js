// Tabel data: urut, cari, halaman, unduh CSV.
import { html, $, $$, pasang, unduh, keCsv } from '../inti/dom.js';

const daftar = new Map();
let nomor = 0;

// kolom: { k, judul, nilai(baris) -> nilai mentah, tampil(baris) -> teks/html, angka }
// saring: [{ judul, nilai(baris) -> teks, urutan: [pilihan dalam urutan tetap] }] menjadi pilihan di atas tabel.
export function tabel(spec) {
  const id = `t${(nomor += 1)}`;
  daftar.set(id, { per: 20, cari: true, halaman: 0, urut: null, arah: 1, kata: '', saring: [], pilih: {}, ...spec });
  return html`<div data-t="${id}"></div>`;
}
const nilaiDari = (k, b) => (k.nilai ? k.nilai(b) : b[k.k]);
const tampilDari = (k, b) => (k.tampil ? k.tampil(b) : nilaiDari(k, b) ?? '–');

function terpilih(s) {
  let r = s.baris.filter((b) => s.saring.every((f, i) => !s.pilih[i] || String(f.nilai(b) ?? '') === s.pilih[i]));
  if (s.kata) {
    const q = s.kata.toLowerCase();
    r = r.filter((b) => s.kolom.some((k) => !k.angka && String(nilaiDari(k, b) ?? '').toLowerCase().includes(q)));
  }
  if (s.urut !== null) {
    const k = s.kolom[s.urut];
    r = [...r].sort((a, b) => {
      const x = nilaiDari(k, a), y = nilaiDari(k, b);
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true })) * s.arah;
    });
  }
  return r;
}

function isi(el, s) {
  const r = terpilih(s), hal = Math.max(1, Math.ceil(r.length / s.per));
  s.halaman = Math.min(s.halaman, hal - 1);
  const awal = s.halaman * s.per, tampak = r.slice(awal, awal + s.per);
  const n = $('.jumlah-saring', el);
  if (n) n.textContent = `${r.length.toLocaleString('id-ID')} dari ${s.baris.length.toLocaleString('id-ID')} baris`;
  pasang($('.wadah', el), html`
    ${r.length ? html`<div class="tabel-wadah"><table class="tabel"><caption class="sr">${s.judul ?? 'Tabel data'}</caption>
      <thead><tr>${s.kolom.map((k, i) => html`<th scope="col" class="${k.angka ? 'angka' : ''}" aria-sort="${s.urut === i ? (s.arah > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-urut="${i}">${k.judul}</button></th>`)}</tr></thead>
      <tbody>${tampak.map((b) => html`<tr>${s.kolom.map((k) => html`<td class="${k.angka ? 'angka' : ''}">${tampilDari(k, b)}</td>`)}</tr>`)}</tbody>
      ${s.kaki ? html`<tfoot><tr>${s.kaki.map((v, i) => html`<td class="${s.kolom[i].angka ? 'angka' : ''}">${v}</td>`)}</tr></tfoot>` : ''}
    </table></div>` : html`<p class="kosong">${s.kata ? `Tidak ada hasil untuk "${s.kata}".` : Object.values(s.pilih).some(Boolean) ? 'Tidak ada baris yang cocok dengan saringan ini.' : s.kosong ?? 'Belum ada data untuk pilihan ini.'}</p>`}
    ${hal > 1 ? html`<div class="tabel-kaki"><span>${awal + 1}–${Math.min(awal + s.per, r.length)} dari ${r.length}</span><span class="baris-tombol"><button type="button" class="tombol mini" data-hal="-1" ${s.halaman === 0 ? 'disabled' : ''}>Sebelumnya</button><button type="button" class="tombol mini" data-hal="1" ${s.halaman >= hal - 1 ? 'disabled' : ''}>Berikutnya</button></span></div>` : ''}`);
}

export function hidupkanTabel(akar = document) {
  for (const el of $$('[data-t]', akar)) {
    if (el.dataset.hidup) continue;
    el.dataset.hidup = '1';
    const s = daftar.get(el.dataset.t);
    const pilihan = (f) => {
      const ada = [...new Set(s.baris.map((b) => String(f.nilai(b) ?? '')).filter(Boolean))];
      return f.urutan ? f.urutan.filter((x) => ada.includes(x)) : ada.sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
    };
    const saringHtml = s.saring.length ? html`<div class="tabel-saring">${s.saring.map((f, i) => html`<div class="isian"><label for="${el.dataset.t}-s${i}">${f.judul}</label><select id="${el.dataset.t}-s${i}" data-saring="${i}"><option value="">Semua</option>${pilihan(f).map((p) => html`<option value="${p}">${p}</option>`)}</select></div>`)}<div class="ujung"><span class="jumlah-saring redup" aria-live="polite"></span><button type="button" class="tombol mini hantu" data-hapus-saring>Hapus saringan</button></div></div>` : '';
    pasang(el, html`${saringHtml}${s.cari || s.unduh ? html`<div class="tabel-alat">${s.cari && s.baris.length > 8 ? html`<input type="search" placeholder="${s.petunjuk ?? 'Cari nama sekolah atau kecamatan'}" aria-label="${s.petunjuk ?? 'Cari di tabel'}">` : ''}${s.unduh ? html`<span class="kanan"><button type="button" class="tombol mini" data-unduh>Unduh CSV</button></span>` : ''}</div>` : ''}<div class="wadah"></div>`);
    isi(el, s);
    el.addEventListener('input', (e) => { if (e.target.type === 'search') { s.kata = e.target.value.trim(); s.halaman = 0; isi(el, s); } });
    el.addEventListener('change', (e) => { const i = e.target.dataset?.saring; if (i !== undefined) { s.pilih[i] = e.target.value; s.halaman = 0; isi(el, s); } });
    el.addEventListener('click', (e) => {
      const u = e.target.closest('[data-urut]'), h = e.target.closest('[data-hal]');
      if (u) {
        const i = Number(u.dataset.urut);
        s.arah = s.urut === i ? -s.arah : s.kolom[i].angka ? -1 : 1;
        s.urut = i; s.halaman = 0;
        isi(el, s);
        $(`[data-urut="${i}"]`, el)?.focus();
      } else if (h) { s.halaman += Number(h.dataset.hal); isi(el, s); } else if (e.target.closest('[data-hapus-saring]')) {
        s.pilih = {}; s.halaman = 0;
        $$('[data-saring]', el).forEach((x) => { x.value = ''; });
        isi(el, s);
      } else if (e.target.closest('[data-unduh]')) {
        unduh(`${s.unduh}.csv`, keCsv(s.kolom.map((k) => k.judul), terpilih(s).map((b) => s.kolom.map((k) => nilaiDari(k, b)))));
      }
    });
  }
}
export function kosongkanTabel(akar) { for (const el of $$('[data-t]', akar)) daftar.delete(el.dataset.t); }
