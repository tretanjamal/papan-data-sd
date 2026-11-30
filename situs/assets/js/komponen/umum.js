// Potongan tampilan yang dipakai banyak halaman.
import { html } from '../inti/dom.js';
import { ikon } from './ikon.js';

export const TINGKAT = { kritis: 'Kritis', serius: 'Serius', waspada: 'Waspada', baik: 'Baik' };
export const lencana = (tingkat, teks = TINGKAT[tingkat]) => html`<span class="lencana ${tingkat}">${ikon(tingkat)}${teks}</span>`;
export const lencanaNetral = (teks) => html`<span class="lencana">${teks}</span>`;
export const AKR = { A: 'A', B: 'B', C: 'C', TT: 'Belum' };

// Papan angka. butir: [{ label, nilai, satuan, ket }]
// Jumlah kolom dipilih agar baris terakhir tidak menyisakan sel kosong.
const KOLOM_PAPAN = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 4 };
export const papanAngka = (butir) => html`<dl class="papan-angka" style="--n:${KOLOM_PAPAN[butir.filter(Boolean).length] ?? 4}">${butir.filter(Boolean).map((b) => html`<div><dt>${b.label}</dt><dd>${b.nilai}${b.satuan ? html`<small>${b.satuan}</small>` : ''}</dd>${b.ket ? html`<div class="ket">${b.ket}</div>` : ''}</div>`)}</dl>`;

export const lembar = (judul, sub, isi, x = {}) => html`<div class="lembar ${x.kelas ?? ''}" ${x.id ? html`id="${x.id}"` : ''}>${judul ? html`<header><h3>${judul}</h3>${sub ? html`<p>${sub}</p>` : ''}</header>` : ''}${isi}</div>`;
export const metode = (butir) => html`<details class="catatan-metode"><summary>Cara menghitung</summary><ul>${butir.map((b) => html`<li>${b}</li>`)}</ul></details>`;

// Kelas kalor 1–5 menurut kuantil. `buruk` mengembalikan angka yang makin besar makin perlu perhatian.
export function kelasKalor(nilai) {
  const u = nilai.filter((v) => v !== null && v !== undefined).sort((a, b) => a - b);
  return (v) => {
    if (v === null || v === undefined || !u.length) return 'q0';
    const r = u.filter((x) => x < v).length / Math.max(1, u.length - 1);
    return `q${Math.min(5, 1 + Math.floor(r * 5 * 0.999))}`;
  };
}
export const opsi = (daftar, pilih) => daftar.map(([v, l]) => html`<option value="${v}" ${String(v) === String(pilih) ? 'selected' : ''}>${l}</option>`);
