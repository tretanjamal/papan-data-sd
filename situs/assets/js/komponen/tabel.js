// Tabel data: urut, cari, halaman, unduh CSV.
import { html, $, $$, pasang, unduh, keCsv } from '../inti/dom.js';

const daftar = new Map();
let nomor = 0;

// kolom: { k, judul, nilai(baris) -> nilai mentah, tampil(baris) -> teks/html, angka }
export function tabel(spec) {
  const id = `t${(nomor += 1)}`;
  daftar.set(id, { per: 20, cari: true, halaman: 0, urut: null, arah: 1, kata: '', ...spec });
  return html`<div data-t="${id}"></div>`;
}
const nilaiDari = (k, b) => (k.nilai ? k.nilai(b) : b[k.k]);
const tampilDari = (k, b) => (k.tampil ? k.tampil(b) : nilaiDari(k, b) ?? '–');

function terpilih(s) {
  let r = s.baris;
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
  pasang($('.wadah', el), html`
    ${r.length ? html`<div class="tabel-wadah"><table class="tabel"><caption class="sr">${s.judul ?? 'Tabel data'}</caption>
      <thead><tr>${s.kolom.map((k, i) => html`<th scope="col" class="${k.angka ? 'angka' : ''}" aria-sort="${s.urut === i ? (s.arah > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-urut="${i}">${k.judul}</button></th>`)}</tr></thead>
      <tbody>${tampak.map((b) => html`<tr>${s.kolom.map((k) => html`<td class="${k.angka ? 'angka' : ''}">${tampilDari(k, b)}</td>`)}</tr>`)}</tbody>
      ${s.kaki ? html`<tfoot><tr>${s.kaki.map((v, i) => html`<td class="${s.kolom[i].angka ? 'angka' : ''}">${v}</td>`)}</tr></tfoot>` : ''}
    </table></div>` : html`<p class="kosong">${s.kata ? `Tidak ada hasil untuk "${s.kata}".` : s.kosong ?? 'Belum ada data untuk pilihan ini.'}</p>`}
    ${hal > 1 ? html`<div class="tabel-kaki"><span>${awal + 1}–${Math.min(awal + s.per, r.length)} dari ${r.length}</span><span class="baris-tombol"><button type="button" class="tombol mini" data-hal="-1" ${s.halaman === 0 ? 'disabled' : ''}>Sebelumnya</button><button type="button" class="tombol mini" data-hal="1" ${s.halaman >= hal - 1 ? 'disabled' : ''}>Berikutnya</button></span></div>` : ''}`);
}

export function hidupkanTabel(akar = document) {
  for (const el of $$('[data-t]', akar)) {
    if (el.dataset.hidup) continue;
    el.dataset.hidup = '1';
    const s = daftar.get(el.dataset.t);
    pasang(el, html`${s.cari || s.unduh ? html`<div class="tabel-alat">${s.cari && s.baris.length > 8 ? html`<input type="search" placeholder="${s.petunjuk ?? 'Cari nama sekolah atau kecamatan'}" aria-label="${s.petunjuk ?? 'Cari di tabel'}">` : ''}${s.unduh ? html`<span class="kanan"><button type="button" class="tombol mini" data-unduh>Unduh CSV</button></span>` : ''}</div>` : ''}<div class="wadah"></div>`);
    isi(el, s);
    el.addEventListener('input', (e) => { if (e.target.type === 'search') { s.kata = e.target.value.trim(); s.halaman = 0; isi(el, s); } });
    el.addEventListener('click', (e) => {
      const u = e.target.closest('[data-urut]'), h = e.target.closest('[data-hal]');
      if (u) {
        const i = Number(u.dataset.urut);
        s.arah = s.urut === i ? -s.arah : s.kolom[i].angka ? -1 : 1;
        s.urut = i; s.halaman = 0;
        isi(el, s);
        $(`[data-urut="${i}"]`, el)?.focus();
      } else if (h) { s.halaman += Number(h.dataset.hal); isi(el, s); } else if (e.target.closest('[data-unduh]')) {
        unduh(`${s.unduh}.csv`, keCsv(s.kolom.map((k) => k.judul), terpilih(s).map((b) => s.kolom.map((k) => nilaiDari(k, b)))));
      }
    });
  }
}
export function kosongkanTabel(akar) { for (const el of $$('[data-t]', akar)) daftar.delete(el.dataset.t); }
