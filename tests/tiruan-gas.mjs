// Tiruan layanan Google Apps Script secukupnya untuk menjalankan berkas .gs asli
// di Node. Dipakai uji otomatis dan `npm run lokal:tiruan`.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import vm from 'node:vm';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bertanda = (buf) => [...buf].map((b) => (b > 127 ? b - 256 : b));
const keBuf = (x) => (typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map((b) => b & 255)));
// Sheets menjalankan teks berawalan "=" sebagai rumus; petik tunggal di depan menjadikannya teks.
const simpanSel = (v) => {
  if (typeof v !== 'string') return v;
  if (v.startsWith("'")) return v.slice(1);
  if (/^[=+]/.test(v)) return `#RUMUS!${v}`;
  return v;
};

class Lembar {
  constructor(nama) { this.nama = nama; this.d = []; this.tersembunyi = false; }
  getName() { return this.nama; }
  getLastRow() { return this.d.length; }
  getLastColumn() { return this.d.reduce((m, r) => Math.max(m, r.length), 0); }
  getMaxRows() { return 1000; }
  getMaxColumns() { return 200; }
  insertColumnAfter() {}
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  appendRow(r) { this.d.push(r.map(simpanSel)); }
  deleteRow(n) { this.d.splice(n - 1, 1); }
  hideSheet() { this.tersembunyi = true; }
  setFrozenRows() {}
  clear() { this.d = []; }
  getRange(r, c, nr = 1, nc = 1) {
    const s = this;
    const rantai = {
      getValues: () => [...Array(nr)].map((_, i) => [...Array(nc)].map((__, j) => s.d[r - 1 + i]?.[c - 1 + j] ?? '')),
      setValue(v) { while (s.d.length < r) s.d.push([]); const b = s.d[r - 1]; while (b.length < c) b.push(''); b[c - 1] = simpanSel(v); return rantai; },
      setValues(m) { m.forEach((baris, i) => baris.forEach((v, j) => s.getRange(r + i, c + j).setValue(v))); return rantai; },
    };
    for (const f of ['setNumberFormat', 'setDataValidation', 'setFontWeight', 'setFontColor', 'setBackground', 'setWrap', 'setNote']) rantai[f] = () => rantai;
    return rantai;
  }
}

export function buatGas() {
  const lembar = new Map();
  // Seperti Google: saat berjalan sebagai aplikasi web, getActiveSpreadsheet dan getUi
  // tidak tersedia, dan openById hanya mengenal ID yang benar.
  let web = false;
  const ID = 'id-spreadsheet-uji';
  const buku = {
    getId: () => ID,
    getSheetByName: (n) => lembar.get(n) ?? null,
    insertSheet: (n) => { const l = new Lembar(n); lembar.set(n, l); return l; },
    getSpreadsheetTimeZone: () => 'Asia/Jakarta',
    getUrl: () => 'https://docs.google.com/spreadsheets/d/uji/edit',
    toast: () => {}, setActiveSheet: () => {},
  };
  const jawabUi = [], pesanUi = [];
  const ui = {
    ButtonSet: { OK: 1, OK_CANCEL: 2 }, Button: { OK: 'ok', CANCEL: 'batal' },
    prompt: () => { const t = jawabUi.shift(); return { getSelectedButton: () => (t === undefined ? 'batal' : 'ok'), getResponseText: () => t ?? '' }; },
    alert: (...a) => { pesanUi.push(a.filter((x) => typeof x === 'string').join(' ')); },
    createMenu: () => { const m = { addItem: () => m, addSeparator: () => m, addSubMenu: () => m, addToUi: () => {} }; return m; },
  };
  const cache = new Map(), prop = new Map();
  const validasi = { requireValueInList: () => validasi, setAllowInvalid: () => validasi, build: () => ({}) };
  const log = [];
  const ctx = vm.createContext({
    console: { error: (...a) => log.push(a.join(' ')), log: () => {} },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => (web ? null : buku),
      getUi: () => { if (web) throw new Error('Cannot call SpreadsheetApp.getUi() from this context.'); return ui; },
      openById: (id) => { if (id !== ID) throw new Error('Unexpected error while getting the method or property openById'); return buku; },
      flush: () => {}, newDataValidation: () => validasi },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, String(v)), remove: (k) => cache.delete(k) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop.get(k) ?? null, setProperty: (k, v) => prop.set(k, v) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this; }, getContent() { return t; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      getUuid: () => randomUUID(),
      newBlob: (t) => ({ getBytes: () => bertanda(Buffer.from(t, 'utf8')) }),
      computeDigest: (_a, t) => bertanda(createHash('sha256').update(t, 'utf8').digest()),
      computeHmacSha256Signature: (v, k) => bertanda(createHmac('sha256', keBuf(k)).update(keBuf(v)).digest()),
      formatDate: (d, _z, f) => { const x = new Date(d.getTime() + 7 * 3600e3).toISOString(); return f === 'yyyy-MM-dd' ? x.slice(0, 10) : f === 'yyMMdd' ? x.slice(2, 10).replaceAll('-', '') : `${x.slice(0, 19)}+07:00`; },
    },
  });
  for (const f of ['Skema.gs', ...readdirSync(resolve(AKAR, 'apps-script')).filter((n) => n.endsWith('.gs') && n !== 'Skema.gs')]) {
    vm.runInContext(readFileSync(resolve(AKAR, 'apps-script', f), 'utf8'), ctx, { filename: f });
  }
  const g = {
    ctx, lembar, cache, prop, log, jawabUi, pesanUi,
    // Tiap panggilan web adalah eksekusi baru: variabel global kembali kosong.
    sebagaiWeb(fn) {
      vm.runInContext("if (typeof bukuSimpan_ !== 'undefined') bukuSimpan_ = null", ctx);
      web = true;
      try { return JSON.parse(fn().getContent()); } finally { web = false; vm.runInContext("if (typeof bukuSimpan_ !== 'undefined') bukuSimpan_ = null", ctx); }
    },
    post: (o) => g.sebagaiWeb(() => ctx.doPost({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } })),
    get: (p = {}) => g.sebagaiWeb(() => ctx.doGet({ parameter: p })),
    skema: () => vm.runInContext('SKEMA', ctx),
    // Mengisi tab dari bentuk tabel situs { kolom, baris }.
    isi(tabel) {
      ctx.siapkanTab();
      const s = g.skema();
      for (const [n, t] of Object.entries(tabel)) {
        const l = lembar.get(s[n]?.tab);
        if (!l) continue;
        if (n === 'pengaturan') l.d.length = 1;
        for (const b of t.baris) l.d.push(b.map((v) => v ?? ''));
      }
    },
    // Menjalankan menu Tambah pengguna dan mengembalikan sandi sementaranya.
    tambahPengguna(username, nama, peran, lingkup = '', wilayah = '') {
      jawabUi.push(username, nama, peran);
      if (peran !== 'admin') jawabUi.push(lingkup, wilayah);
      ctx.tambahPengguna();
      return pesanUi.at(-1).match(/\n\n(\S+)\n\n/)?.[1];
    },
  };
  return g;
}
