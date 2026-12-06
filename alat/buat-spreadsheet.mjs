// Membuat dua buku kerja di folder spreadsheet/ untuk diunggah ke Google Drive
// lalu dibuka sebagai Google Spreadsheet:
//   Papan-Data-SD-kosong.xlsx  judul kolom, pilihan isian, petunjuk
//   Papan-Data-SD-contoh.xlsx  sama, berisi data simulasi
import ExcelJS from 'exceljs';
import { readFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKEMA } from '../situs/assets/js/inti/skema.js';
import { ACUAN, PROFIL_BAWAAN } from '../situs/assets/js/inti/acuan.js';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const simulasi = JSON.parse(readFileSync(resolve(AKAR, 'situs/data/simulasi.json'), 'utf8')).tabel;
const HIJAU = 'FF17453B', KUNING = 'FFF2B705';

async function buat(berkas, denganData) {
  const wb = new ExcelJS.Workbook();
  const p = wb.addWorksheet('Petunjuk', { properties: { tabColor: { argb: KUNING } } });
  p.columns = [{ width: 18 }, { width: 34 }, { width: 10 }, { width: 14 }, { width: 80 }];
  p.addRow(['Papan Data SD']).font = { bold: true, size: 16 };
  p.addRow([denganData ? 'Berisi DATA SIMULASI. Jangan dipakai sebagai dasar keputusan.' : 'Buku kerja kosong siap isi.']);
  for (const t of ['Urutan isi: Pengaturan, Kecamatan, Sekolah, lalu tab lainnya.', 'Judul kolom di baris 1 jangan diubah. Kolom boleh digeser, dan kolom bantu boleh ditambah di sebelah kanan.', 'Data baru tiap tahun ditambahkan sebagai baris baru dengan tahun berbeda. Jangan menimpa tahun lama.', 'Jangan menulis nama, NIK, NISN, NIP, atau NUPTK guru dan murid di buku kerja ini.', 'Setelah Apps Script terpasang, jalankan menu Papan Data SD > Periksa data.']) p.addRow([t]);
  p.addRow([]);
  const h = p.addRow(['Tab', 'Kolom', 'Wajib', 'Jenis', 'Isi yang diterima']);
  h.font = { bold: true };
  for (const s of Object.values(SKEMA).filter((x) => x.jenis === 'data')) {
    for (const k of s.kolom) p.addRow([s.tab, k.judul, k.wajib ? 'Ya' : 'Tidak', k.t, [k.pilihan?.join(', '), k.min !== undefined && `minimal ${k.min}`, k.maks !== undefined && `maksimal ${k.maks}`, k.t === 'tanggal' && 'contoh 31/07/2026', k.ket].filter(Boolean).join('. ')]);
  }
  for (const [nama, s] of Object.entries(SKEMA)) {
    if (s.jenis === 'rahasia') continue; // dibuat oleh menu "Siapkan semua tab"
    const ws = wb.addWorksheet(s.tab, { views: [{ state: 'frozen', ySplit: 1, xSplit: s.kunci[0] === 'npsn' ? 1 : 0 }] });
    ws.columns = s.kolom.map((k) => ({ header: k.judul, width: Math.max(11, Math.min(34, k.judul.length + 2)), style: k.t === 'teks' || k.t === 'tanggal' ? { numFmt: '@' } : {} }));
    ws.getRow(1).eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HIJAU } }; c.alignment = { wrapText: true, vertical: 'middle' }; });
    if (nama === 'pengaturan') {
      const isi = { ...PROFIL_BAWAAN, simulasi: denganData ? 'Ya' : 'Tidak' };
      for (const [k, v] of Object.entries(isi)) ws.addRow([`profil.${k}`, v, '']);
      for (const [k, v] of Object.entries(ACUAN)) ws.addRow([`acuan.${k}`, String(v.nilai), `${v.label} (${v.satuan}). ${v.sumber}`]);
      ws.getColumn(2).width = 40; ws.getColumn(3).width = 90;
    } else if (denganData && simulasi[nama]) for (const b of simulasi[nama].baris) ws.addRow(b);
    if (s.jenis === 'data') {
      s.kolom.forEach((k, i) => {
        if (!k.pilihan) return;
        const huruf = ws.getColumn(i + 1).letter;
        ws.dataValidations.add(`${huruf}2:${huruf}5000`, { type: 'list', allowBlank: true, formulae: [`"${k.pilihan.join(',')}"`] });
      });
    }
  }
  await wb.xlsx.writeFile(resolve(AKAR, 'spreadsheet', berkas));
  console.log('spreadsheet/', berkas);
}
await buat('Papan-Data-SD-kosong.xlsx', false);
// Templat yang diunduh admin dari halaman Input data adalah buku kerja kosong yang sama.
mkdirSync(resolve(AKAR, 'situs', 'unduhan'), { recursive: true });
copyFileSync(resolve(AKAR, 'spreadsheet', 'Papan-Data-SD-kosong.xlsx'), resolve(AKAR, 'situs', 'unduhan', 'Papan-Data-SD-templat.xlsx'));
console.log('situs/unduhan/ Papan-Data-SD-templat.xlsx');
await buat('Papan-Data-SD-contoh.xlsx', true);
