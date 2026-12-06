// Mencocokkan lembar Excel dengan tab data, membaca barisnya, memeriksa, dan
// membandingkan dengan data yang sudah ada. Murni, tanpa DOM, supaya bisa diuji.
import { SKEMA } from '../inti/skema.js';
import { bakukanBaris, periksaBaris, kunciBaris } from '../inti/validasi.js';

const rapi = (t) => String(t ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
export const MODUL_DATA = Object.keys(SKEMA).filter((n) => SKEMA[n].jenis === 'data');
// Urutan simpan: rujukan lebih dulu.
export const URUTAN = ['kecamatan', 'sekolah', ...MODUL_DATA.filter((n) => n !== 'kecamatan' && n !== 'sekolah')];

// Tab milik sistem tidak pernah diimpor walau judul kolomnya mirip tab data.
export const TAB_SISTEM = new Set([...Object.values(SKEMA).filter((x) => x.jenis !== 'data').map((x) => rapi(x.tab)), 'petunjuk', 'hasil periksa', 'salinan']);

// Lembar dikenali dari namanya, atau dari judul kolomnya bila namanya lain (misalnya CSV).
export function kenaliLembar(nama, isi, paksa = null) {
  if (paksa) return paksa;
  const n = rapi(nama);
  const cocok = MODUL_DATA.find((m) => rapi(SKEMA[m].tab) === n);
  if (cocok) return cocok;
  if (TAB_SISTEM.has(n)) return null;
  // Skor = jumlah kolom khas (bukan kunci) yang cocok, minimal dua. Semua kolom kunci wajib ada.
  // Bila dua tab sama kuat, lembar tidak ditebak.
  const judul = new Set((isi[0] ?? []).map(rapi));
  const skor = MODUL_DATA.map((m) => {
    const s = SKEMA[m], ada = (k) => judul.has(rapi(s.kolom.find((x) => x.k === k).judul));
    if (!s.kunci.every(ada)) return [m, 0];
    return [m, s.kolom.filter((k) => !s.kunci.includes(k.k) && judul.has(rapi(k.judul))).length];
  }).sort((x, y) => y[1] - x[1]);
  return skor[0][1] >= 2 && skor[0][1] !== skor[1][1] ? skor[0][0] : null;
}

// rujukan: { npsn, kecamatan } dari data yang ada. lama: baris objek data yang ada untuk modul ini.
export function siapkanImpor(modul, isi, { rujukan, lama }) {
  const s = SKEMA[modul];
  const judul = (isi[0] ?? []).map(rapi);
  const posisi = Object.fromEntries(s.kolom.map((k) => [k.k, judul.indexOf(rapi(k.judul))]));
  const hilangWajib = s.kolom.filter((k) => k.wajib && posisi[k.k] < 0).map((k) => k.judul);
  const hasil = { modul, tab: s.tab, baris: [], galat: [], baru: 0, ubah: 0, sama: 0, kolomDikenal: s.kolom.filter((k) => posisi[k.k] >= 0).length, kolomTotal: s.kolom.length, hilangWajib, contohUbah: [] };
  if (hilangWajib.length) return hasil;
  const indeksLama = new Map((lama ?? []).map((o) => [kunciBaris(s, o), o]));
  const lihat = new Set();
  for (let i = 1; i < isi.length; i += 1) {
    const r = isi[i] ?? [];
    if (!r.some((v) => String(v ?? '').trim() !== '')) continue;
    const mentah = {};
    for (const k of s.kolom) mentah[k.k] = posisi[k.k] >= 0 ? r[posisi[k.k]] : undefined;
    const kunci0 = kunciBaris(s, bakukanBaris(s, mentah));
    const ada = indeksLama.get(kunci0);
    // Kolom yang tidak ada di berkas mempertahankan nilai lama, bukan dikosongkan.
    for (const k of s.kolom) if (posisi[k.k] < 0) mentah[k.k] = ada ? ada[k.k] : undefined;
    const o = bakukanBaris(s, mentah);
    const g = periksaBaris(modul, s, o, rujukan);
    const kunci = kunciBaris(s, o);
    if (lihat.has(kunci)) g.push('Baris ganda dalam berkas');
    lihat.add(kunci);
    if (g.length) { hasil.galat.push({ baris: i + 1, kunci: s.kunci.map((k) => o[k]).join(' / '), pesan: g }); continue; }
    if (modul === 'sekolah') rujukan.npsn[o.npsn] = true;
    if (modul === 'kecamatan') rujukan.kecamatan[o.nama] = true;
    if (!ada) { hasil.baru += 1; hasil.baris.push(o); continue; }
    const beda = s.kolom.filter((k) => String(ada[k.k] ?? '') !== String(o[k.k] ?? ''));
    if (!beda.length) { hasil.sama += 1; continue; }
    hasil.ubah += 1; hasil.baris.push(o);
    if (hasil.contohUbah.length < 20) hasil.contohUbah.push({ kunci: s.kunci.map((k) => o[k]).join(' / '), ubah: beda.slice(0, 4).map((k) => `${k.judul}: ${ada[k.k] ?? ''} → ${o[k.k] ?? ''}`), lain: Math.max(0, beda.length - 4) });
  }
  return hasil;
}

export function rujukanDari(T) {
  return {
    npsn: Object.fromEntries((T.sekolah ?? []).map((s) => [String(s.npsn), true])),
    kecamatan: Object.fromEntries((T.kecamatan ?? []).map((k) => [k.nama, true])),
  };
}
