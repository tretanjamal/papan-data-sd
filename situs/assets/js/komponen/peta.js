// Peta SVG dari GeoJSON batas kecamatan dan titik sekolah. Tanpa layanan peta luar.
import { $, pasang, html, lolos } from '../inti/dom.js';
import { bukaTip, tutupTip, warna } from './grafik.js';

const cincin = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);

// opsi: { geo, titik:[{lat,lng,nama,warna,baris:[{nilai,nama}],tautan}], isi(nama)->css, tipIsi(nama)->baris, klikKec(nama), aktif, tinggi, namaKec }
export function peta(el, opsi) {
  const { geo, titik = [], tinggi = 460 } = opsi;
  const fitur = geo?.features ?? [];
  const semua = [...fitur.flatMap((f) => cincin(f.geometry).flatMap((p) => p[0])), ...titik.map((t) => [t.lng, t.lat])];
  el.classList.add('peta');
  el.style.height = `${tinggi}px`;
  if (!semua.length) { pasang(el, html`<p class="kosong">Belum ada koordinat sekolah atau batas kecamatan.</p>`); return null; }

  const xs = semua.map((p) => p[0]), ys = semua.map((p) => p[1]);
  const b = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  const kos = Math.cos((((b.y0 + b.y1) / 2) * Math.PI) / 180);
  const S = 1000 / Math.max((b.x1 - b.x0) * kos, b.y1 - b.y0, 1e-6);
  const X = (x) => (x - b.x0) * kos * S, Y = (y) => (b.y1 - y) * S;
  const L = X(b.x1), T = Y(b.y0), p = 30;
  const awal = [-p, -p, L + 2 * p, T + 2 * p];
  let vb = [...awal];

  const pusat = (f) => { const r = cincin(f.geometry).map((q) => q[0]).sort((m, n) => n.length - m.length)[0]; const a = r.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]); return [X(a[0] / r.length), Y(a[1] / r.length)]; };
  const bisa = Boolean(opsi.klikKec);
  const svg = `<svg viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Peta sebaran">
    <g>${fitur.map((f, i) => `<path data-kec="${i}" class="${bisa ? 'bisa' : ''} ${opsi.aktif === f.properties.nama ? 'aktif' : ''}" ${bisa ? `tabindex="0" role="button" aria-label="Kecamatan ${lolos(f.properties.nama)}"` : ''} style="${opsi.isi ? `fill:${opsi.isi(f.properties.nama)}` : ''}" d="${cincin(f.geometry).map((q) => q.map((r) => `${r.map((c, j) => `${j ? 'L' : 'M'}${X(c[0]).toFixed(1)} ${Y(c[1]).toFixed(1)}`).join('')}z`).join('')).join('')}"/>`).join('')}</g>
    <g class="lapis-titik">${titik.map((t, i) => `<circle data-t="${i}" cx="${X(t.lng).toFixed(1)}" cy="${Y(t.lat).toFixed(1)}" r="5" style="fill:${warna(t.warna)};${t.tautan ? 'cursor:pointer' : ''}"/>`).join('')}</g>
    <g class="lapis-nama">${opsi.namaKec === false ? '' : fitur.map((f) => { const [x, y] = pusat(f); return `<text class="nama" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${lolos(f.properties.nama)}</text>`; }).join('')}</g></svg>
    ${/rekaan/i.test(geo?.name ?? '') ? '<p class="cap-rekaan">Peta rekaan. Letak dan batas kecamatan tidak sesuai aslinya.</p>' : ''}<div class="kendali"><button type="button" data-z="in" aria-label="Perbesar">+</button><button type="button" data-z="out" aria-label="Perkecil">−</button><button type="button" data-z="0" aria-label="Kembali ke tampilan awal" style="font-size:13px">1:1</button></div>`;
  el.innerHTML = svg;
  const s = $('svg', el);

  // Ukuran titik dan huruf dijaga tetap dalam piksel layar saat diperbesar.
  const terap = () => {
    s.setAttribute('viewBox', vb.join(' '));
    const k = Math.max(vb[2] / (el.clientWidth || 600), vb[3] / tinggi);
    el.querySelectorAll('circle').forEach((c) => c.setAttribute('r', (4.6 * k).toFixed(2)));
    el.querySelectorAll('.nama').forEach((n) => { n.style.fontSize = `${12.5 * k}px`; n.style.strokeWidth = `${3 * k}px`; });
  };
  const zoom = (f, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => {
    const w = Math.min(awal[2], Math.max(awal[2] / 14, vb[2] * f)), r = w / vb[2];
    vb = w >= awal[2] ? [...awal] : [cx - (cx - vb[0]) * r, cy - (cy - vb[1]) * r, w, vb[3] * r];
    terap();
  };
  const keSvg = (e) => { const q = s.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; return q.matrixTransform(s.getScreenCTM().inverse()); };
  $('.kendali', el).addEventListener('click', (e) => { const z = e.target.dataset.z; if (z === 'in') zoom(0.6); if (z === 'out') zoom(1 / 0.6); if (z === '0') { vb = [...awal]; terap(); } });
  s.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey && vb[2] >= awal[2] && e.deltaY > 0) return; e.preventDefault(); const q = keSvg(e); zoom(e.deltaY < 0 ? 0.8 : 1.25, q.x, q.y); }, { passive: false });
  let seret = null, geser = false;
  s.addEventListener('pointerdown', (e) => { seret = keSvg(e); geser = false; });
  addEventListener('pointerup', () => { seret = null; });
  s.addEventListener('pointermove', (e) => {
    if (seret && e.buttons && vb[2] < awal[2]) {
      const q = keSvg(e), dx = seret.x - q.x, dy = seret.y - q.y;
      if (Math.hypot(dx, dy) > vb[2] * 0.004) geser = true;
      vb = [vb[0] + dx, vb[1] + dy, vb[2], vb[3]];
      terap();
      return;
    }
    const c = e.target.closest('circle'), k = e.target.closest('path');
    if (c) { const t = titik[c.dataset.t]; bukaTip(e.clientX, e.clientY, t.nama, t.baris ?? []); } else if (k && (opsi.tipIsi || bisa)) { const n = fitur[k.dataset.kec].properties.nama; bukaTip(e.clientX, e.clientY, `Kecamatan ${n}`, opsi.tipIsi?.(n) ?? []); } else tutupTip();
  });
  s.addEventListener('pointerleave', tutupTip);
  s.addEventListener('click', (e) => {
    if (geser) return;
    const c = e.target.closest('circle'), k = e.target.closest('path');
    if (c && titik[c.dataset.t].tautan) location.href = titik[c.dataset.t].tautan;
    else if (k && bisa) opsi.klikKec(fitur[k.dataset.kec].properties.nama);
  });
  s.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.kec && bisa) { e.preventDefault(); opsi.klikKec(fitur[e.target.dataset.kec].properties.nama); } });
  terap();
  new ResizeObserver(terap).observe(el);
  return { terap };
}

// Kelas kuantil satu warna untuk choropleth. Kelas terbalik bila nilai rendah berarti buruk
// tidak diperlukan: gelap selalu berarti nilai lebih besar, dan skala ditulis di legenda.
export function kelasWarna(nilai, n = 5) {
  const u = [...nilai].filter((v) => v !== null && v !== undefined).sort((a, b) => a - b);
  const batas = [...Array(n - 1)].map((_, i) => u[Math.floor(((i + 1) * u.length) / n)]);
  const CAMPUR = [14, 34, 56, 80, 100];
  return {
    batas, min: u[0], maks: u.at(-1),
    warna: (v) => (v === null || v === undefined ? 'var(--garis-2)' : `color-mix(in srgb, var(--s1) ${CAMPUR[batas.filter((b) => v >= b).length]}%, var(--kertas))`),
    tangga: CAMPUR.map((c) => `color-mix(in srgb, var(--s1) ${c}%, var(--kertas))`),
  };
}
export const skala = (k, f) => html`<div class="skala"><span style="margin-left:0">${f(k.min)}</span>${k.tangga.map((w) => html`<i style="background:${w}"></i>`)}<span>${f(k.maks)}</span></div>`;
