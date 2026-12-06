// Pembaca berkas Excel (.xlsx) dan CSV tanpa pustaka luar.
// .xlsx adalah arsip ZIP berisi XML; isinya dibongkar dengan DecompressionStream bawaan peramban.
// Hasil: { namaLembar: [[sel, sel, ...], ...] } dengan sel berupa teks atau angka.

const BATAS_BERKAS = 15 * 1024 * 1024;
const BATAS_ISI = 80 * 1024 * 1024; // pengaman terhadap berkas bom ZIP

const ENTITAS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const xmlTeks = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return ENTITAS[e] ?? m;
});
const atribut = (tag, nama) => tag.match(new RegExp(`\\b${nama}="([^"]*)"`))?.[1] ?? null;

async function bacaZip(buf) {
  const d = new DataView(buf), u8 = new Uint8Array(buf);
  let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i -= 1) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Berkas bukan Excel .xlsx yang sah.');
  const jumlah = d.getUint16(e + 10, true);
  let p = d.getUint32(e + 16, true);
  const isi = new Map();
  let total = 0;
  for (let n = 0; n < jumlah; n += 1) {
    if (d.getUint32(p, true) !== 0x02014b50) throw new Error('Berkas Excel rusak.');
    const cara = d.getUint16(p + 10, true), ukuran = d.getUint32(p + 20, true), asli = d.getUint32(p + 24, true);
    const pn = d.getUint16(p + 28, true), pe = d.getUint16(p + 30, true), pk = d.getUint16(p + 32, true), lokal = d.getUint32(p + 42, true);
    const nama = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + pn));
    p += 46 + pn + pe + pk;
    if (!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(nama)) continue;
    total += asli;
    if (total > BATAS_ISI) throw new Error('Isi berkas terlalu besar.');
    const awal = lokal + 30 + d.getUint16(lokal + 26, true) + d.getUint16(lokal + 28, true);
    const data = u8.subarray(awal, awal + ukuran);
    if (cara === 0) isi.set(nama, new TextDecoder().decode(data));
    else if (cara === 8) isi.set(nama, await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    else throw new Error('Cara kompresi Excel tidak dikenal.');
  }
  return isi;
}

export async function bacaXlsx(buf) {
  const z = await bacaZip(buf);
  const wb = z.get('xl/workbook.xml'), rels = z.get('xl/_rels/workbook.xml.rels');
  if (!wb || !rels) throw new Error('Berkas bukan buku kerja Excel.');
  const target = {};
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) target[atribut(m[0], 'Id')] = atribut(m[0], 'Target');
  const bersama = [];
  for (const m of (z.get('xl/sharedStrings.xml') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    bersama.push(xmlTeks([...m[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  }
  const hasil = {};
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const nama = xmlTeks(atribut(m[0], 'name') ?? '');
    const rid = atribut(m[0], 'r:id');
    const jalur = `xl/${String(target[rid] ?? '').replace(/^\/?xl\//, '').replace(/^\//, '')}`;
    const xml = z.get(jalur);
    if (!xml) continue;
    const baris = [];
    for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>|<row\b[^>]*\/>/g)) {
      const nomor = Number(atribut(r[0], 'r')) || baris.length + 1;
      const sel = [];
      for (const c of (r[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = atribut(c[1], 'r'), t = atribut(c[1], 't');
        const kolom = ref ? [...ref.replace(/\d/g, '')].reduce((a, h) => a * 26 + h.charCodeAt(0) - 64, 0) - 1 : sel.length;
        const v = c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        let nilai;
        if (t === 's') nilai = bersama[Number(v)] ?? '';
        else if (t === 'inlineStr') nilai = xmlTeks([...(c[2] ?? '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''));
        else if (t === 'str' || t === 'e') nilai = v === undefined ? '' : xmlTeks(v);
        else if (t === 'b') nilai = v === '1' ? 'TRUE' : 'FALSE';
        else nilai = v === undefined ? '' : Number(v);
        sel[kolom] = nilai;
      }
      baris[nomor - 1] = Array.from(sel, (x) => (x === undefined ? '' : x));
    }
    hasil[nama] = Array.from(baris, (x) => x ?? []);
  }
  return hasil;
}

// CSV dengan pemisah koma atau titik koma (Excel berbahasa Indonesia memakai titik koma).
export function bacaCsv(teks) {
  const t = teks.replace(/^﻿/, '');
  const pertama = t.split(/\r?\n/)[0] ?? '';
  const pisah = (pertama.match(/;/g)?.length ?? 0) > (pertama.match(/,/g)?.length ?? 0) ? ';' : ',';
  const baris = [];
  let sel = '', b = [], kutip = false;
  for (let i = 0; i < t.length; i += 1) {
    const h = t[i];
    if (kutip) {
      if (h === '"' && t[i + 1] === '"') { sel += '"'; i += 1; } else if (h === '"') kutip = false; else sel += h;
    } else if (h === '"') kutip = true;
    else if (h === pisah) { b.push(sel); sel = ''; } else if (h === '\n' || h === '\r') {
      if (h === '\r' && t[i + 1] === '\n') i += 1;
      b.push(sel); baris.push(b); b = []; sel = '';
    } else sel += h;
  }
  if (sel !== '' || b.length) { b.push(sel); baris.push(b); }
  return baris;
}

export async function bacaBerkas(file) {
  if (file.size > BATAS_BERKAS) throw new Error('Berkas lebih dari 15 MB. Pecah menjadi beberapa berkas.');
  const buf = await file.arrayBuffer();
  if (/\.csv$/i.test(file.name)) return { [file.name.replace(/\.csv$/i, '')]: bacaCsv(new TextDecoder().decode(buf)) };
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Unggah berkas .xlsx atau .csv. Berkas .xls lama: buka di Excel lalu Simpan Sebagai .xlsx.');
  return bacaXlsx(buf);
}
