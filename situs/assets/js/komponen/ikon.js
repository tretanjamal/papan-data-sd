import { mentah } from '../inti/dom.js';

// Ikon garis 24×24, satu gaya untuk seluruh situs.
const P = {
  ringkasan: '<path d="M3 4h18v12H3z"/><path d="M8 20h8M12 16v4M7 12l3-3 2 2 5-4"/>',
  sekolah: '<path d="M3 10 12 5l9 5M5 10v10h14V10M12 5V2h4v2h-4M10 20v-5h4v5"/>',
  murid: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/>',
  guru: '<path d="M3 5h12v9H3zM15 8h6M6 18h6"/><circle cx="18" cy="13" r="2"/><path d="M14.5 20c.4-2.4 1.7-3.6 3.5-3.6s3.1 1.2 3.5 3.6"/>',
  sarpras: '<path d="M4 21V9l8-5 8 5v12M4 21h16M9 21v-6h6v6M8 11h2M14 11h2"/>',
  bos: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  mutu: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',
  peta: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  prioritas: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  simulasi: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  program: '<path d="M4 21h16M6 21v-6h12v6M9 15V9h6v6M12 9V3l4 2-4 2"/>',
  banding: '<path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>',
  tindak: '<path d="M9 5h11M9 12h11M9 19h11M3 5l1.5 1.5L7 4M3 12l1.5 1.5L7 11M3 19l1.5 1.5L7 18"/>',
  laporan: '<path d="M6 2h9l4 4v16H6zM14 2v5h5M9 12h7M9 16h7"/>',
  kualitas: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5"/>',
  pengaturan: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  layar: '<rect x="2" y="4" width="20" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', cari: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>',
  segar: '<path d="M20 11a8 8 0 1 0-1 5M20 5v6h-6"/>', tema: '<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>', unduh: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>', cetak: '<path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z"/>', tambah: '<path d="M12 5v14M5 12h14"/>', keluar: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  baik: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', waspada: '<path d="M12 4 2.5 20h19zM12 10v4M12 17v.5"/>', serius: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16v.5"/>', kritis: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 7v6M12 16v.5"/>',
};
export const ikon = (n) => mentah(`<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ''}</svg>`);
