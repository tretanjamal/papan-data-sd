// Sumber data situs.
// Mode simulasi (apiUrl kosong): membaca berkas JSON simulasi.
// Mode langsung: portal membaca cuplikan publik, dashboard membaca Apps Script setelah masuk.

import konfigurasi from '../../../konfigurasi.js';
import { AKAR, jalur } from './dom.js';
import { buatBasis } from '../layanan/rekap.js';
import { hariIni } from './format.js';
import { aturanLingkup, saringLingkup, bolehTl, npsnWilayah } from './lingkup.js';

export const simulasi = !konfigurasi.apiUrl;
const KUNCI_SESI = 'papan-sesi';
const KUNCI_TL = 'papan-tl-simulasi';
const UMUR_TEMBOLOK = 10 * 60 * 1000;

export class GalatApi extends Error {
  constructor(kode, pesan) { super(pesan); this.kode = kode; }
}

// ---------------------------------------------------------------------- sesi
export const sesi = () => { try { return JSON.parse(sessionStorage.getItem(KUNCI_SESI)); } catch { return null; } };
const simpanSesi = (s) => sessionStorage.setItem(KUNCI_SESI, JSON.stringify(s));
async function bersihkan() {
  sessionStorage.removeItem(KUNCI_SESI);
  sessionStorage.removeItem(KUNCI_TEMBOLOK);
  await tembolokHapus();
}

// text/plain menghindari preflight CORS yang tidak didukung Apps Script.
async function kirim(isi) {
  let r;
  try {
    r = await fetch(konfigurasi.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi), redirect: 'follow' });
  } catch {
    throw new GalatApi('JARINGAN', 'Tidak dapat terhubung ke server data. Periksa koneksi internet lalu coba lagi.');
  }
  let j;
  try { j = await r.json(); } catch { throw new GalatApi('JAWABAN', 'Server data tidak menjawab dengan benar. Pastikan Apps Script dipublikasikan untuk "Siapa saja".'); }
  if (!j.ok) {
    if (j.kode === 'SESI') await bersihkan();
    throw new GalatApi(j.kode, j.pesan);
  }
  return j.isi;
}
const api = (aksi, isi = {}) => kirim({ aksi, token: sesi()?.token, ...isi });

export async function masuk(username, sandi) {
  const h = await kirim({ aksi: 'masuk', username, sandi });
  await tembolokHapus();
  simpanSesi(h);
  return h.pengguna;
}
export function masukSimulasi(peran, lingkup = '', wilayah = []) {
  const nama = lingkup ? `${lingkup} (simulasi)` : { pimpinan: 'Kepala Bidang (simulasi)', operator: 'Operator (simulasi)', admin: 'Admin (simulasi)' }[peran];
  simpanSesi({ token: null, pengguna: { username: lingkup ? lingkup.toLowerCase().replace(/\W+/g, '-') : peran, nama, peran, lingkup, wilayah, wajibGanti: false } });
}
export async function gantiSandi(lama, baru) {
  const h = await api('gantiSandi', { lama, baru });
  simpanSesi(h);
  return h.pengguna;
}
export async function keluar() {
  if (!simulasi) { try { await api('keluar'); } catch { /* sesi lokal tetap dihapus */ } }
  await bersihkan();
  location.href = jalur('');
}

// ---------------------------------------------------- tembolok IndexedDB
function bukaDb() {
  return new Promise((ya, tidak) => {
    const r = indexedDB.open('papan-data-sd', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('isi');
    r.onsuccess = () => ya(r.result);
    r.onerror = () => tidak(r.error);
  });
}
async function tembolok(mode, fn) {
  try {
    const d = await bukaDb();
    return await new Promise((ya, tidak) => {
      const t = d.transaction('isi', mode), r = fn(t.objectStore('isi'));
      t.oncomplete = () => { d.close(); ya(r.result); };
      t.onerror = () => { d.close(); tidak(t.error); };
    });
  } catch { return null; }
}
// Isi tembolok dienkripsi dengan kunci yang hanya hidup di sessionStorage. Begitu tab
// ditutup, sisa data di komputer bersama tidak dapat dibaca lagi.
const KUNCI_TEMBOLOK = 'papan-kunci';
async function kunciAes(buat) {
  if (!globalThis.crypto?.subtle) return null;
  let k = sessionStorage.getItem(KUNCI_TEMBOLOK);
  if (!k) {
    if (!buat) return null;
    k = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
    sessionStorage.setItem(KUNCI_TEMBOLOK, k);
  }
  return crypto.subtle.importKey('raw', Uint8Array.from(atob(k), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function tembolokBaca() {
  try {
    const k = await kunciAes(false), v = k && await tembolok('readonly', (s) => s.get('lengkap'));
    if (!v?.iv) return null;
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.iv }, k, v.isi)));
  } catch { return null; }
}
async function tembolokTulis(v) {
  try {
    const k = await kunciAes(true);
    if (!k) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const isi = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(v)));
    await tembolok('readwrite', (s) => s.put({ iv, isi }, 'lengkap'));
  } catch { /* tembolok hanya percepatan */ }
}
const tembolokHapus = () => tembolok('readwrite', (s) => s.clear());

// ---------------------------------------------------------------- pemuatan
async function ambilJson(berkas) {
  const r = await fetch(new URL(berkas, AKAR), { cache: 'no-cache' });
  if (!r.ok) throw new GalatApi('BERKAS', `Berkas ${berkas} tidak ditemukan.`);
  return r.json();
}
// Batas rekaan hanya untuk data simulasi, tidak pernah digabung dengan titik sekolah asli.
export async function ambilGeo() {
  const g = await ambilJson('data/kecamatan.geojson').catch(() => null);
  return !simulasi && /rekaan/i.test(g?.name ?? '') ? null : g;
}

export async function muatPublik() {
  let d;
  if (simulasi) d = await ambilJson('data/publik-simulasi.json');
  else {
    try { d = await ambilJson('data/publik.json'); } catch {
      const r = await fetch(`${konfigurasi.apiUrl}?aksi=publik`).catch(() => null);
      const j = r ? await r.json().catch(() => null) : null;
      if (!j?.ok) throw new GalatApi('PUBLIK', 'Data publik belum tersedia. Coba beberapa saat lagi.');
      d = j.isi;
    }
  }
  return { ...buatBasis(d.tabel), dibuat: d.dibuat };
}

const tlSimulasi = () => { try { return JSON.parse(localStorage.getItem(KUNCI_TL)) ?? CONTOH_TL; } catch { return CONTOH_TL; } };
const tlTulis = (x) => localStorage.setItem(KUNCI_TL, JSON.stringify(x));

export async function muatLengkap({ paksa = false } = {}) {
  let d;
  if (simulasi) d = await ambilJson('data/simulasi.json');
  else {
    const pemilik = sesi()?.pengguna?.username;
    const simpan = paksa ? null : await tembolokBaca();
    // Tembolok hanya berlaku untuk akun yang memuatnya.
    if (simpan && simpan.pemilik === pemilik && Date.now() - simpan.pada < UMUR_TEMBOLOK) d = simpan.isi;
    else {
      d = await api('data', { segar: paksa });
      await tembolokTulis({ pemilik, pada: Date.now(), isi: d });
    }
  }
  // Server sudah menyaring menurut lingkup tugas akun. Sesi diperbarui bila admin mengubah lingkupnya.
  const s = sesi();
  if (d.pengguna && s && JSON.stringify(d.pengguna) !== JSON.stringify(s.pengguna)) simpanSesi({ ...s, pengguna: d.pengguna });
  const a = aturanLingkup(d.pengguna ?? s?.pengguna);
  const b = { ...buatBasis(saringLingkup(d.tabel, a)), dibuat: d.dibuat, tautan: a ? null : d.tautan ?? null, lingkup: a };
  const nb = npsnWilayah(a, b.T.sekolah);
  b.tl = simulasi ? tlSimulasi().filter((t) => bolehTl(a, t, nb)) : b.T.tindak_lanjut.map((t) => ({ ...t, catatan: bacaCatatan(t.catatan) }));
  return b;
}
const bacaCatatan = (s) => { try { return JSON.parse(s || '[]'); } catch { return []; } };

// ----------------------------------------------------------- tindak lanjut
export async function tlSimpan(isi) {
  if (!simulasi) { const r = await api('tlSimpan', { isi }); await tembolokHapus(); return { ...r, catatan: bacaCatatan(r.catatan) }; }
  const semua = tlSimulasi(), kini = new Date().toISOString();
  const lama = semua.find((x) => x.id === isi.id);
  const baru = { catatan: [], dibuat_oleh: sesi().pengguna.nama, dibuat_pada: kini, ...lama, ...isi };
  baru.id ||= `TL-${hariIni().slice(2).replaceAll('-', '')}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
  baru.selesai_pada = baru.status === 'Selesai' ? lama?.selesai_pada || kini : '';
  tlTulis(lama ? semua.map((x) => (x.id === baru.id ? baru : x)) : [...semua, baru]);
  return baru;
}
export async function tlCatatan(id, teks) {
  if (!simulasi) { const r = await api('tlCatatan', { id, teks }); await tembolokHapus(); return { ...r, catatan: bacaCatatan(r.catatan) }; }
  const semua = tlSimulasi(), t = semua.find((x) => x.id === id);
  t.catatan = [...t.catatan, { isi: teks, oleh: sesi().pengguna.nama, pada: new Date().toISOString() }];
  tlTulis(semua);
  return t;
}
export async function tlHapus(id) {
  if (!simulasi) { await api('tlHapus', { id }); await tembolokHapus(); return; }
  tlTulis(tlSimulasi().filter((x) => x.id !== id));
}
// Menyimpan baris data ke satu tab, dikirim bertahap supaya tidak melewati batas Apps Script.
// Mode simulasi: tidak ada yang dikirim; jumlahnya dihitung oleh pemanggil.
export async function simpanData(modul, baris, kemajuan = () => {}) {
  if (simulasi) throw new GalatApi('SIMULASI', 'Mode simulasi: data tidak disimpan. Sambungkan spreadsheet untuk menyimpan sungguhan.');
  const hasil = { baru: 0, ubah: 0, sama: 0 };
  for (let i = 0; i < baris.length; i += 400) {
    const r = await api('simpan', { modul, baris: baris.slice(i, i + 400) });
    hasil.baru += r.baru; hasil.ubah += r.ubah; hasil.sama += r.sama;
    kemajuan(Math.min(baris.length, i + 400));
  }
  await tembolokHapus();
  return hasil;
}

export async function simpanPengaturan(isi) {
  if (simulasi) throw new GalatApi('SIMULASI', 'Pengaturan tidak dapat disimpan dalam mode simulasi.');
  await api('pengaturan', { isi });
  await tembolokHapus();
}

const CONTOH_TL = [
  { id: 'TL-261102-A1F0', judul: 'Rehabilitasi ruang kelas rusak berat Kecamatan Robatal', bidang: 'Sarpras', prioritas: 'Tinggi', status: 'Dikerjakan', penanggung: 'Seksi Sarpras SD', tenggat: '2026-12-15', uraian: 'Verifikasi lapangan dan susun usulan anggaran perubahan.', npsn: '', kecamatan: 'Robatal', dibuat_oleh: 'Kepala Bidang (simulasi)', dibuat_pada: '2026-11-02T09:12:00+07:00', selesai_pada: '', catatan: [{ isi: 'Survei 6 dari 10 sekolah selesai.', oleh: 'Operator (simulasi)', pada: '2026-11-19T14:20:00+07:00' }] },
  { id: 'TL-261105-B7C2', judul: 'Pemanggilan sekolah yang tidak melapor BOS tahap I', bidang: 'BOS', prioritas: 'Tinggi', status: 'Baru', penanggung: 'Tim Manajemen BOSP', tenggat: '2026-11-20', uraian: '', npsn: '', kecamatan: '', dibuat_oleh: 'Kepala Bidang (simulasi)', dibuat_pada: '2026-11-05T10:00:00+07:00', selesai_pada: '', catatan: [] },
  { id: 'TL-261011-C310', judul: 'Redistribusi guru PJOK antarkecamatan', bidang: 'Guru', prioritas: 'Sedang', status: 'Tertunda', penanggung: 'Seksi GTK', tenggat: '2027-01-31', uraian: 'Menunggu hasil analisis beban kerja dari BKPSDM.', npsn: '', kecamatan: '', dibuat_oleh: 'Operator (simulasi)', dibuat_pada: '2026-10-11T08:30:00+07:00', selesai_pada: '', catatan: [] },
  { id: 'TL-260918-D4E8', judul: 'Pendampingan literasi sekolah kategori kurang', bidang: 'Mutu', prioritas: 'Sedang', status: 'Selesai', penanggung: 'Pengawas SD', tenggat: '2026-11-15', uraian: '', npsn: '', kecamatan: 'Karang Penang', dibuat_oleh: 'Kepala Bidang (simulasi)', dibuat_pada: '2026-09-18T08:00:00+07:00', selesai_pada: '2026-11-12T15:00:00+07:00', catatan: [] },
];
