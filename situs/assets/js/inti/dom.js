// Templat HTML kecil dengan pelolosan otomatis. Semua nilai yang disisipkan
// diloloskan kecuali hasil html`` lain, sehingga data spreadsheet tidak bisa
// menyisipkan markup.

import konfigurasi from '../../../konfigurasi.js';

class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }
const PETA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const lolos = (v) => String(v).replace(/[&<>"']/g, (c) => PETA[c]);
const jadi = (v) => {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (v instanceof Aman) return v.s;
  if (Array.isArray(v)) return v.map(jadi).join('');
  return lolos(v);
};
export const html = (s, ...v) => new Aman(s.reduce((t, x, i) => t + x + (i < v.length ? jadi(v[i]) : ''), ''));
// Hanya untuk markup yang dibuat kode sendiri, tidak pernah untuk data.
export const mentah = (s) => new Aman(s);

export const $ = (s, akar = document) => akar.querySelector(s);
export const $$ = (s, akar = document) => [...akar.querySelectorAll(s)];
export const pasang = (el, isi) => { el.innerHTML = jadi(isi); return el; };

// Alamat situs dihitung dari lokasi modul ini, sehingga situs berjalan di
// domain sendiri maupun di bawah nama repositori GitHub Pages.
export const AKAR = new URL('../../../', import.meta.url);
export const jalur = (p = '', q = null) => {
  const u = new URL(p, AKAR);
  if (q) for (const [k, v] of Object.entries(q)) if (v !== null && v !== undefined && v !== '') u.searchParams.set(k, v);
  return u.pathname + u.search + u.hash;
};
// Alamat gambar dari konfigurasi, atau null bila slotnya kosong.
export const aset = (k) => { const n = konfigurasi.aset?.[k]; return n ? jalur(`assets/img/${n}`) : null; };
export const param = (k) => new URLSearchParams(location.search).get(k);
// Hanya tautan http(s) yang boleh dipakai dari data spreadsheet.
export const tautanAman = (t) => (/^https?:\/\//i.test(String(t ?? '').trim()) ? String(t).trim() : null);

export function roti(teks) {
  $('.roti')?.remove();
  const d = document.createElement('div');
  d.className = 'roti';
  d.setAttribute('role', 'status');
  d.textContent = teks;
  document.body.append(d);
  setTimeout(() => d.remove(), 4200);
}

export function unduh(nama, isi, tipe = 'text/csv;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isi], { type: tipe }));
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// Teks berawalan = + - @ diberi petik agar tidak dijalankan sebagai rumus di Excel.
export function keCsv(judul, baris) {
  const sel = (v) => {
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v ?? '');
    return /[",;\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return `﻿${[judul, ...baris].map((r) => r.map(sel).join(',')).join('\r\n')}\r\n`;
}
