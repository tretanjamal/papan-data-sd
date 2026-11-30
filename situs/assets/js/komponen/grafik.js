// Pustaka grafik SVG tanpa ketergantungan luar.
// Pemakaian: sisipkan grafik({...}) di templat, lalu panggil hidupkan(elemen).
// Setiap grafik punya tooltip, navigasi papan ketik, tampilan tabel, dan unduhan CSV.

import { html, lolos, unduh, keCsv, $, $$ } from '../inti/dom.js';
import { angka, rupiahRingkas, persen } from '../inti/format.js';

const daftar = new Map();
let nomor = 0;

const FORMAT = {
  angka: (n) => angka(n), desimal: (n) => angka(n, 1), persen: (n) => persen(n, 1), rupiah: rupiahRingkas,
  selisih: (n) => (n > 0 ? `+${angka(n)}` : angka(n)),
};
const fmt = (s) => (typeof s.format === 'function' ? s.format : FORMAT[s.format ?? 'angka']);
export const warna = (w) => (typeof w === 'number' ? `var(--s${w})` : `var(--${w})`);

export function grafik(spec) {
  const id = `g${(nomor += 1)}`;
  daftar.set(id, spec);
  const seri = spec.seri ?? spec.grup;
  const banyak = seri && seri.length > 1 && spec.jenis !== 'pita';
  return html`<figure class="grafik" id="${spec.id ?? id}" data-g="${id}">
    <figcaption><div><h3>${spec.judul}</h3>${spec.sub ? html`<p>${spec.sub}</p>` : ''}</div>
      <div class="alat"><button type="button" data-aksi="tabel" aria-pressed="false">Tabel</button><button type="button" data-aksi="csv" title="Unduh data grafik">CSV</button></div></figcaption>
    ${banyak ? html`<ul class="legenda">${seri.map((s) => html`<li><i class="${spec.jenis === 'garis' ? 'garis' : spec.jenis === 'sebar' ? 'bulat' : ''}" style="background:${warna(s.warna)}"></i>${s.nama}</li>`)}</ul>` : ''}
    <div class="kanvas"></div><div class="sebagai-tabel" hidden></div>
  </figure>`;
}

// ------------------------------------------------------------------- tooltip
let tip;
function tampilTip(x, y, judul, baris) {
  if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'status'); document.body.append(tip); }
  tip.replaceChildren();
  if (judul) { const s = document.createElement('strong'); s.textContent = judul; tip.append(s); }
  for (const b of baris) {
    const d = document.createElement('div');
    d.className = 'b';
    if (b.warna) { const i = document.createElement('i'); i.style.background = b.warna; d.append(i); }
    const v = document.createElement('b'), n = document.createElement('span');
    v.textContent = b.nilai; n.textContent = b.nama;
    d.append(v, n);
    tip.append(d);
  }
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - r.width - 8))}px`;
  tip.style.top = `${y + 16 + r.height > innerHeight ? Math.max(8, y - r.height - 12) : y + 16}px`;
}
export const tutupTip = () => { if (tip) tip.hidden = true; };
export const bukaTip = tampilTip;

// ------------------------------------------------------------------ pengukur
const kanvasUkur = document.createElement('canvas').getContext('2d');
const lebarTeks = (t, px = 12.5, w = 400) => { kanvasUkur.font = `${w} ${px}px Archivo, 'Segoe UI', sans-serif`; return kanvasUkur.measureText(t).width; };
const potong = (t, maks) => { if (lebarTeks(t) <= maks) return t; let s = t; while (s.length > 3 && lebarTeks(`${s}…`) > maks) s = s.slice(0, -1); return `${s.trim()}…`; };

function tikBagus(min, maks, n = 4) {
  if (min === maks) maks = min + 1;
  const kasar = (maks - min) / n, p = 10 ** Math.floor(Math.log10(kasar));
  const langkah = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= kasar);
  const a = Math.floor(min / langkah) * langkah, t = [];
  for (let v = a; v < maks + langkah * 0.999; v += langkah) t.push(Number(v.toFixed(8)));
  return t;
}
const batangKanan = (x, y, w, h, r) => { const k = Math.min(r, w, h / 2); return `M${x} ${y}h${w - k}a${k} ${k} 0 0 1 ${k} ${k}v${h - 2 * k}a${k} ${k} 0 0 1 ${-k} ${k}h${-(w - k)}z`; };
const batangKiri = (x, y, w, h, r) => { const k = Math.min(r, w, h / 2); return `M${x + w} ${y}h${-(w - k)}a${k} ${k} 0 0 0 ${-k} ${k}v${h - 2 * k}a${k} ${k} 0 0 0 ${k} ${k}h${w - k}z`; };
const batangAtas = (x, y, w, h, r) => { const k = Math.min(r, w / 2, h); return `M${x} ${y + h}v${-(h - k)}a${k} ${k} 0 0 1 ${k} ${-k}h${w - 2 * k}a${k} ${k} 0 0 1 ${k} ${k}v${h - k}z`; };
const teks = (x, y, t, kelas = '', anchor = 'start') => `<text x="${x}" y="${y}" class="${kelas}" text-anchor="${anchor}">${lolos(t)}</text>`;
const tanda = (i, isi, label, tautan) =>
  (tautan ? `<a href="${lolos(tautan)}" aria-label="${lolos(label)}"><g class="tanda" data-i="${i}">${isi}</g></a>` : `<g class="tanda" data-i="${i}" tabindex="0" role="img" aria-label="${lolos(label)}">${isi}</g>`);

// ------------------------------------------------------------ batang mendatar
function batangH(s, W) {
  const f = fmt(s), n = s.kategori.length, grup = s.mode === 'grup' ? s.seri.length : 1;
  const tebal = grup > 1 ? 11 : s.padat ? 14 : 18, langkah = grup > 1 ? grup * (tebal + 2) + 14 : tebal + (s.padat ? 10 : 14);
  const kiri = Math.min(W * 0.42, Math.max(...s.kategori.map((k) => lebarTeks(k))) + 12);
  const total = (i) => s.seri.reduce((t, x) => t + Math.max(0, x.nilai[i] ?? 0), 0);
  const persenMode = s.mode === 'persen';
  const semua = s.seri.flatMap((x) => x.nilai).filter((v) => v !== null);
  const min = Math.min(0, ...semua);
  const maks = persenMode ? 100 : (s.maks ?? Math.max(s.acuan?.nilai ?? 0, s.mode === 'grup' ? Math.max(...semua, 0) : Math.max(...s.kategori.map((_, i) => total(i)), 0))) || 1;
  const labelNilai = (i) => (persenMode ? '' : s.seri.length === 1 ? f(s.seri[0].nilai[i]) : s.mode === 'grup' ? '' : f(total(i)));
  const kanan = persenMode ? 10 : grup > 1 ? 26 : Math.max(...s.kategori.map((_, i) => lebarTeks(labelNilai(i), 12.5, 600)), 0) + 12;
  const kiriNeg = min < 0 ? Math.max(...s.seri[0].nilai.filter((v) => v < 0).map((v) => lebarTeks(f(v), 12.5, 600)), 0) + 10 : 0;
  const x0 = kiri + kiriNeg, lebar = Math.max(40, W - x0 - kanan), skala = lebar / (maks - min), nol = x0 - min * skala;
  const atas = s.acuan ? 22 : 4, H = atas + n * langkah + (persenMode || grup > 1 ? 22 : 2);
  let o = '';
  if (persenMode) for (const t of [0, 25, 50, 75, 100]) o += `<line class="kisi-garis" x1="${x0 + t * skala}" x2="${x0 + t * skala}" y1="${atas}" y2="${H - 20}"/>${teks(x0 + t * skala, H - 5, `${t}%`, 'tik', 'middle')}`;
  // Batang berkelompok tidak memuat nilai di ujungnya, jadi sumbu bilangan ditampilkan.
  if (grup > 1) for (const t of tikBagus(0, maks, W < 420 ? 2 : 4).filter((v) => v <= maks * 1.001 && (Number.isInteger(v) || s.format))) o += `<line class="kisi-garis" x1="${nol + t * skala}" x2="${nol + t * skala}" y1="${atas}" y2="${H - 20}"/>${teks(nol + t * skala, H - 5, f(t), 'tik', 'middle')}`;
  s.kategori.forEach((k, i) => {
    const y = atas + i * langkah;
    let isi = `<rect class="sasar" x="0" y="${y}" width="${W}" height="${langkah}" rx="3"/>${teks(kiri - 8, y + langkah / 2 + 4.5, potong(k, kiri - 10), '', 'end')}`;
    if (grup > 1) {
      s.seri.forEach((x, j) => { const w = Math.max(0, x.nilai[i] ?? 0) * skala; if (w > 0) isi += `<path class="bentuk" d="${batangKanan(nol, y + 7 + j * (tebal + 2), w, tebal, 4)}" style="fill:${warna(x.warna)}"/>`; });
    } else {
      const yb = y + (langkah - tebal) / 2, t = total(i);
      let x = nol;
      const ada = s.seri.map((z, j) => ({ z, j, v: persenMode ? (t ? ((z.nilai[i] ?? 0) / t) * 100 : 0) : z.nilai[i] ?? 0 })).filter((q) => q.v !== 0);
      ada.forEach((q, urut) => {
        const w = Math.abs(q.v) * skala, akhir = urut === ada.length - 1;
        const wn = s.warnai ? s.warnai(i) : q.z.warna;
        if (q.v < 0) { isi += `<path class="bentuk" d="${batangKiri(nol - w, yb, w, tebal, 4)}" style="fill:${warna(s.warnaNegatif ?? wn)}"/>`; return; }
        const lw = Math.max(1, w - (akhir ? 0 : 2));
        isi += `<path class="bentuk" d="${akhir ? batangKanan(x, yb, lw, tebal, 4) : `M${x} ${yb}h${lw}v${tebal}h${-lw}z`}" style="fill:${warna(wn)}"/>`;
        x += w;
      });
      const v = s.seri[0].nilai[i];
      if (!persenMode) isi += s.seri.length === 1 && v < 0 ? teks(nol + v * skala - 6, y + langkah / 2 + 4.5, f(v), 'nilai', 'end') : teks(x + 6, y + langkah / 2 + 4.5, labelNilai(i), 'nilai');
    }
    o += tanda(i, isi, `${k}: ${s.seri.map((x) => `${x.nama} ${f(x.nilai[i])}`).join(', ')}`, s.tautan?.[i]);
  });
  o += `<line class="dasar" x1="${nol}" x2="${nol}" y1="${atas}" y2="${atas + n * langkah}"/>`;
  if (s.acuan && !persenMode) { const xa = nol + s.acuan.nilai * skala; o += `<line class="acuan" x1="${xa}" x2="${xa}" y1="${atas - 4}" y2="${atas + n * langkah}"/>${teks(Math.min(xa, W - lebarTeks(s.acuan.label, 12, 600) / 2 - 2), 12, s.acuan.label, 'acuan-teks', 'middle')}`; }
  return { H, o };
}

// -------------------------------------------------------------- batang tegak
function batangV(s, W) {
  const f = fmt(s), n = s.kategori.length, tumpuk = s.mode !== 'grup';
  const total = (i) => s.seri.reduce((t, x) => t + (x.nilai[i] ?? 0), 0);
  const puncak = Math.max(...(tumpuk ? s.kategori.map((_, i) => total(i)) : s.seri.flatMap((x) => x.nilai)), s.acuan?.nilai ?? 0, 0) || 1;
  const tik = tikBagus(0, s.maks ?? puncak), maks = tik.at(-1);
  const kiri = Math.max(...tik.map((t) => lebarTeks(f(t), 12))) + 10, atas = 20, bawah = 26, H = s.tinggi ?? 250, hp = H - atas - bawah;
  const ruang = (W - kiri - 4) / n, y = (v) => atas + hp - (v / maks) * hp;
  let o = tik.map((t) => `<line class="kisi-garis" x1="${kiri}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>${teks(kiri - 7, y(t) + 4, f(t), 'tik', 'end')}`).join('');
  const jg = tumpuk ? 1 : s.seri.length, tebal = Math.min(24, (ruang * 0.7) / jg - (jg > 1 ? 2 : 0));
  const tiap = Math.ceil(Math.max(...s.kategori.map((k) => lebarTeks(k))) / Math.max(1, ruang - 6));
  s.kategori.forEach((k, i) => {
    const tengah = kiri + ruang * (i + 0.5);
    let isi = `<rect class="sasar" x="${tengah - ruang / 2}" y="${atas}" width="${ruang}" height="${hp}"/>`;
    if (tumpuk) {
      let dasar = 0;
      const ada = s.seri.filter((x) => (x.nilai[i] ?? 0) > 0);
      ada.forEach((x, j) => {
        const v = x.nilai[i], yt = y(dasar + v), h = Math.max(1, y(dasar) - yt - (j > 0 ? 2 : 0));
        isi += `<path class="bentuk" d="${j === ada.length - 1 ? batangAtas(tengah - tebal / 2, yt, tebal, h, 4) : `M${tengah - tebal / 2} ${yt}h${tebal}v${h}h${-tebal}z`}" style="fill:${warna(s.warnai ? s.warnai(i) : x.warna)}"/>`;
        dasar += v;
      });
      if (n <= 12 && lebarTeks(f(total(i)), 12.5, 600) < ruang) isi += teks(tengah, y(total(i)) - 6, f(total(i)), 'nilai', 'middle');
    } else {
      const w = jg * (tebal + 2) - 2;
      s.seri.forEach((x, j) => { const v = x.nilai[i] ?? 0, h = y(0) - y(v); if (h > 0) isi += `<path class="bentuk" d="${batangAtas(tengah - w / 2 + j * (tebal + 2), y(v), tebal, h, 4)}" style="fill:${warna(x.warna)}"/>`; });
    }
    if (i % tiap === 0) isi += teks(tengah, H - 7, k, '', 'middle');
    o += tanda(i, isi, `${k}: ${s.seri.map((x) => `${x.nama} ${f(x.nilai[i])}`).join(', ')}`, s.tautan?.[i]);
  });
  o += `<line class="dasar" x1="${kiri}" x2="${W}" y1="${y(0)}" y2="${y(0)}"/>`;
  if (s.acuan) o += `<line class="acuan" x1="${kiri}" x2="${W}" y1="${y(s.acuan.nilai)}" y2="${y(s.acuan.nilai)}"/>${teks(W, y(s.acuan.nilai) - 6, s.acuan.label, 'acuan-teks', 'end')}`;
  return { H, o };
}

// --------------------------------------------------------------------- garis
function garis(s, W) {
  const f = fmt(s), v = s.seri.flatMap((x) => x.nilai).filter((x) => x !== null && x !== undefined);
  const lo = Math.min(...v), hi = Math.max(...v, s.acuan?.nilai ?? -Infinity), sela = (hi - lo) * 0.12 || hi * 0.05 || 1;
  const tik = tikBagus(s.min ?? Math.max(lo >= 0 ? 0 : -Infinity, lo - sela), hi + sela * 0.3), [min, maks] = [tik[0], tik.at(-1)];
  const label = s.seri.length <= 4;
  const kiri = Math.max(...tik.map((t) => lebarTeks(f(t), 12))) + 10;
  const kanan = Math.max(...s.seri.map((x) => lebarTeks(f(x.nilai.findLast((q) => q !== null) ?? 0), 12.5, 600)), 0) + 16;
  const atas = 14, bawah = 26, H = s.tinggi ?? 250, hp = H - atas - bawah, n = s.kategori.length;
  const x = (i) => kiri + 8 + (n === 1 ? 0 : (i / (n - 1)) * (W - kiri - kanan - 8)), y = (q) => atas + hp - ((q - min) / (maks - min)) * hp;
  let o = tik.map((t) => `<line class="kisi-garis" x1="${kiri}" x2="${W - kanan + 8}" y1="${y(t)}" y2="${y(t)}"/>${teks(kiri - 7, y(t) + 4, f(t), 'tik', 'end')}`).join('');
  const tiap = Math.ceil((Math.max(...s.kategori.map((k) => lebarTeks(k))) + 8) / ((W - kiri - kanan) / Math.max(1, n - 1)));
  s.kategori.forEach((k, i) => { if (i % tiap === 0 || i === n - 1) o += teks(x(i), H - 7, k, '', 'middle'); });
  if (s.acuan) o += `<line class="acuan" x1="${kiri}" x2="${W - kanan + 8}" y1="${y(s.acuan.nilai)}" y2="${y(s.acuan.nilai)}"/>${teks(kiri + 4, y(s.acuan.nilai) - 6, s.acuan.label, 'acuan-teks')}`;
  const ujung = [];
  for (const g of s.seri) {
    const ttk = g.nilai.map((q, i) => (q === null || q === undefined ? null : [x(i), y(q), q])).filter(Boolean);
    const jadi = (a) => a.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    const batas = s.proyeksiDari ?? n;
    // Arsiran hanya sah bila sumbu mulai dari nol; selain itu luasnya melebih-lebihkan perubahan.
    if (s.area && s.seri.length === 1 && min === 0) o += `<path d="${jadi(ttk)}L${ttk.at(-1)[0]} ${y(min)}L${ttk[0][0]} ${y(min)}z" style="fill:${warna(g.warna)};opacity:.1"/>`;
    o += `<path d="${jadi(ttk.slice(0, batas))}" fill="none" style="stroke:${warna(g.warna)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (batas < n) o += `<path d="${jadi(ttk.slice(batas - 1))}" fill="none" style="stroke:${warna(g.warna)}" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    const a = ttk.at(-1);
    if (a) { o += `<circle cx="${a[0]}" cy="${a[1]}" r="4.5" style="fill:${warna(g.warna)};stroke:var(--kertas)" stroke-width="2"/>`; ujung.push({ y: a[1], x: a[0], t: f(a[2]) }); }
  }
  // Label ujung hanya dipasang bila tidak saling menindih; legenda dan tooltip memuat semuanya.
  if (label) { ujung.sort((a, b) => a.y - b.y).forEach((u, i, arr) => { if (i === 0 || u.y - arr[i - 1].y >= 15) o += teks(u.x + 9, u.y + 4.5, u.t, 'nilai'); else u.y = arr[i - 1].y; }); }
  o += `<line class="dasar silang" x1="0" x2="0" y1="${atas}" y2="${atas + hp}" visibility="hidden"/>`;
  s.kategori.forEach((k, i) => {
    const l = n === 1 ? W : (W - kiri - kanan) / (n - 1);
    o += `<g class="tanda" data-i="${i}" data-x="${x(i)}" tabindex="0" role="img" aria-label="${lolos(`${k}: ${s.seri.map((g) => `${g.nama} ${f(g.nilai[i])}`).join(', ')}`)}"><rect class="sasar" style="fill:transparent" x="${x(i) - l / 2}" y="${atas}" width="${l}" height="${hp}"/></g>`;
  });
  return { H, o };
}

// --------------------------------------------------------------------- sebar
function sebar(s, W) {
  const fx = FORMAT[s.sumbuX.format ?? 'angka'], fy = FORMAT[s.sumbuY.format ?? 'angka'];
  const tx = tikBagus(s.sumbuX.min ?? Math.min(...s.titik.map((p) => p.x)), Math.max(...s.titik.map((p) => p.x)), 5), ty = tikBagus(s.sumbuY.min ?? Math.min(...s.titik.map((p) => p.y)), Math.max(...s.titik.map((p) => p.y)), 5);
  const kiri = Math.max(...ty.map((t) => lebarTeks(fy(t), 12))) + 10, atas = 24, bawah = 44, H = s.tinggi ?? 360;
  const x = (v) => kiri + ((v - tx[0]) / (tx.at(-1) - tx[0])) * (W - kiri - 12), y = (v) => atas + (1 - (v - ty[0]) / (ty.at(-1) - ty[0])) * (H - atas - bawah);
  let o = ty.map((t) => `<line class="kisi-garis" x1="${kiri}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>${teks(kiri - 7, y(t) + 4, fy(t), 'tik', 'end')}`).join('');
  o += tx.map((t) => teks(x(t), H - bawah + 17, fx(t), 'tik', 'middle')).join('');
  o += teks(kiri, 12, s.sumbuY.nama) + teks(W, H - 4, s.sumbuX.nama, '', 'end');
  if (s.acuanX) o += `<line class="acuan" x1="${x(s.acuanX.nilai)}" x2="${x(s.acuanX.nilai)}" y1="${atas}" y2="${H - bawah}"/>${teks(x(s.acuanX.nilai) + 5, atas + 12, s.acuanX.label, 'acuan-teks')}`;
  if (s.acuanY) o += `<line class="acuan" x1="${kiri}" x2="${W}" y1="${y(s.acuanY.nilai)}" y2="${y(s.acuanY.nilai)}"/>${teks(W, y(s.acuanY.nilai) - 6, s.acuanY.label, 'acuan-teks', 'end')}`;
  s.titik.forEach((p) => { o += `<circle cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="4.5" style="fill:${warna(s.grup[p.g].warna)};stroke:var(--kertas);opacity:.85" stroke-width="1.5"/>`; });
  o += `<circle class="sorot-titik" r="8" fill="none" style="stroke:var(--tinta)" stroke-width="2" visibility="hidden"/><rect class="sasar lapis" x="${kiri}" y="${atas}" width="${W - kiri}" height="${H - atas - bawah}" style="fill:transparent;cursor:pointer"/>`;
  return { H, o, pos: s.titik.map((p) => [x(p.x), y(p.y)]), fx, fy };
}

function pita(s) {
  const f = fmt(s), t = s.bagian.reduce((a, b) => a + b.nilai, 0) || 1;
  return html`<div class="pita-bagian" role="img" aria-label="${s.bagian.map((b) => `${b.nama} ${f(b.nilai)} (${angka((b.nilai / t) * 100, 1)}%)`).join(', ')}">
    ${s.bagian.filter((b) => b.nilai > 0).map((b) => html`<span data-tip="${b.nama}" data-nilai="${f(b.nilai)} (${angka((b.nilai / t) * 100, 1)}%)" style="flex:${b.nilai} 1 0;background:${warna(b.warna)};color:${b.gelap ? '#14241e' : '#fff'}">${b.nilai / t > 0.09 ? `${angka((b.nilai / t) * 100)}%` : ''}</span>`)}</div>
    <ul class="pita-legenda">${s.bagian.map((b) => html`<li><i style="background:${warna(b.warna)}"></i>${b.nama}<b>${f(b.nilai)}</b></li>`)}</ul>`;
}

// -------------------------------------------------------------------- tabel
function dataTabel(s) {
  if (s.jenis === 'pita') return { judul: ['Bagian', 'Jumlah'], baris: s.bagian.map((b) => [b.nama, b.nilai]) };
  if (s.jenis === 'sebar') return { judul: ['Nama', 'Kelompok', s.sumbuX.nama, s.sumbuY.nama], baris: s.titik.map((p) => [p.nama, s.grup[p.g].nama, p.x, p.y]) };
  return { judul: [s.labelKategori ?? 'Kategori', ...s.seri.map((x) => x.nama)], baris: s.kategori.map((k, i) => [k, ...s.seri.map((x) => x.nilai[i])]) };
}
function pasangTabel(el, s) {
  const f = fmt(s), d = dataTabel(s);
  el.innerHTML = String(html`<div class="tabel-wadah"><table class="tabel"><caption class="sr">${s.judul}</caption><thead><tr>${d.judul.map((j, i) => html`<th scope="col" class="${i && typeof d.baris[0]?.[i] !== 'string' ? 'angka' : ''}">${j}</th>`)}</tr></thead>
    <tbody>${d.baris.map((b) => html`<tr>${b.map((v, i) => (typeof v === 'string' ? html`<td>${v}</td>` : html`<td class="angka">${s.jenis === 'sebar' ? angka(v, 1) : f(v)}</td>`))}</tr>`)}</tbody></table></div>`);
}

// ------------------------------------------------------------------ menggambar
const PELUKIS = { batang: (s, W) => (s.arah === 'v' ? batangV(s, W) : batangH(s, W)), garis, sebar };
function gambar(fig) {
  const s = daftar.get(fig.dataset.g), k = $('.kanvas', fig), W = Math.floor(k.clientWidth);
  if (!W) return;
  if (s.jenis === 'pita') { k.innerHTML = String(pita(s)); return; }
  const kosong = s.jenis === 'sebar' ? !s.titik.length : !s.kategori.length || s.seri.every((x) => x.nilai.every((v) => v === null || v === undefined));
  if (kosong) { k.innerHTML = '<p class="kosong">Belum ada data untuk pilihan ini.</p>'; return; }
  const { H, o, pos, fx, fy } = PELUKIS[s.jenis](s, W);
  k.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${lolos(s.judul)}">${o}</svg>`;
  if (s.jenis === 'sebar') pasangSebar(k, s, pos, fx, fy);
}

function barisTip(s, i) {
  const f = fmt(s), t = s.mode === 'persen' ? s.seri.reduce((a, x) => a + (x.nilai[i] ?? 0), 0) : 0;
  const b = s.seri.map((x) => ({ warna: warna(s.warnai ? s.warnai(i) : s.warnaNegatif && x.nilai[i] < 0 ? s.warnaNegatif : x.warna), nilai: f(x.nilai[i]) + (t ? ` (${angka(((x.nilai[i] ?? 0) / t) * 100, 1)}%)` : ''), nama: x.nama }));
  if (s.tip) b.push(...s.tip(i));
  return b;
}
function pasangSebar(k, s, pos, fx, fy) {
  const svg = $('svg', k), lapis = $('.lapis', k), cincin = $('.sorot-titik', k);
  let kini = -1;
  lapis.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    let d = 900; kini = -1;
    pos.forEach(([x, y], i) => { const q = (x - mx) ** 2 + (y - my) ** 2; if (q < d) { d = q; kini = i; } });
    if (kini < 0) { cincin.setAttribute('visibility', 'hidden'); tutupTip(); return; }
    cincin.setAttribute('cx', pos[kini][0]); cincin.setAttribute('cy', pos[kini][1]); cincin.setAttribute('visibility', 'visible');
    const p = s.titik[kini];
    tampilTip(e.clientX, e.clientY, p.nama, [{ nilai: fx(p.x), nama: s.sumbuX.nama }, { nilai: fy(p.y), nama: s.sumbuY.nama }, { warna: warna(s.grup[p.g].warna), nilai: '', nama: s.grup[p.g].nama }]);
  });
  lapis.addEventListener('pointerleave', () => { cincin.setAttribute('visibility', 'hidden'); tutupTip(); });
  lapis.addEventListener('click', () => { if (kini >= 0 && s.titik[kini].tautan) location.href = s.titik[kini].tautan; });
}

const pengamat = new ResizeObserver((es) => es.forEach((e) => { const f = e.target.closest('.grafik'); const w = Math.floor(e.contentRect.width); if (f && Number(f.dataset.w) !== w && w) { f.dataset.w = w; gambar(f); } }));

export function hidupkan(akar = document) {
  for (const fig of $$('.grafik[data-g]', akar)) {
    if (fig.dataset.hidup) continue;
    fig.dataset.hidup = '1';
    const s = daftar.get(fig.dataset.g), k = $('.kanvas', fig);
    gambar(fig);
    fig.dataset.w = Math.floor(k.clientWidth);
    pengamat.observe(k);
    const tunjuk = (e, x, y) => {
      const g = e.target.closest?.('.tanda, .pita-bagian > span, a');
      const t = g?.matches?.('a') ? $('.tanda', g) : g;
      if (!t) { tutupTip(); return; }
      if (t.dataset.tip) { tampilTip(x, y, null, [{ nilai: t.dataset.nilai, nama: t.dataset.tip }]); return; }
      if (t.dataset.i === undefined) return;
      const garisSilang = $('.silang', fig);
      if (garisSilang && t.dataset.x) { garisSilang.setAttribute('x1', t.dataset.x); garisSilang.setAttribute('x2', t.dataset.x); garisSilang.setAttribute('visibility', 'visible'); }
      tampilTip(x, y, s.kategori[t.dataset.i], barisTip(s, Number(t.dataset.i)));
    };
    const tutup = () => { tutupTip(); $('.silang', fig)?.setAttribute('visibility', 'hidden'); };
    if (s.jenis !== 'sebar') {
      k.addEventListener('pointermove', (e) => tunjuk(e, e.clientX, e.clientY));
      k.addEventListener('pointerleave', tutup);
      k.addEventListener('focusin', (e) => { const r = e.target.getBoundingClientRect(); if (e.target.matches(':focus-visible')) tunjuk(e, r.left + r.width / 2, r.top + r.height / 2); });
      k.addEventListener('focusout', tutup);
    }
    fig.addEventListener('click', (e) => {
      const a = e.target.closest('[data-aksi]')?.dataset.aksi;
      if (a === 'csv') { const d = dataTabel(s); unduh(`${s.judul.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, keCsv(d.judul, d.baris)); }
      if (a === 'tabel') {
        const el = $('.sebagai-tabel', fig), buka = el.hidden;
        if (buka && !el.innerHTML) pasangTabel(el, s);
        el.hidden = !buka; k.hidden = buka;
        $('.legenda', fig)?.toggleAttribute('hidden', buka);
        e.target.closest('button').setAttribute('aria-pressed', buka);
        e.target.closest('button').textContent = buka ? 'Grafik' : 'Tabel';
      }
    });
  }
}
// Dipanggil sebelum isi halaman diganti agar spesifikasi lama tidak menumpuk.
export function kosongkanGrafik(akar) {
  for (const f of $$('.grafik[data-g]', akar)) { pengamat.unobserve($('.kanvas', f)); daftar.delete(f.dataset.g); }
  tutupTip();
}

// Daftar meter: satu rasio per baris terhadap batasnya.
export const meter = (baris) => html`<ul class="meter-daftar">${baris.map((b) => html`<li><span>${b.nama}</span><b>${b.teks}</b><div class="rel"><div class="isi" style="width:${Math.max(0, Math.min(100, b.persen ?? 0))}%;${b.warna ? `background:var(--${b.warna})` : ''}"></div>${b.batas !== undefined ? html`<i class="batas" style="left:${Math.min(100, b.batas)}%" title="Target ${b.batas}"></i>` : ''}</div></li>`)}</ul>`;

