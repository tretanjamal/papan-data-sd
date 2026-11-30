import { html, $, pasang, jalur, aset } from '../inti/dom.js';
import { muatPublik, simulasi } from '../inti/data.js';
import { hidupkan } from './grafik.js';
import { hidupkanTabel } from './tabel.js';
import { ikon } from './ikon.js';
import { tanggal } from '../inti/format.js';

const MENU = [['sekolah', 'Data sekolah', 'sekolah/'], ['statistik', 'Statistik', 'statistik/'], ['peta', 'Peta', 'peta/'], ['pengumuman', 'Pengumuman', 'pengumuman/'], ['data', 'Data terbuka', 'data-terbuka/'], ['tentang', 'Tentang data', 'tentang/']];
const gambarLogo = () => html`<img src="${aset('logoPortal')}" alt="" width="40" height="40">`;

export const pitaSimulasi = (p) => (p?.simulasi === 'Ya' || simulasi ? html`<div class="pita-simulasi">Seluruh angka di situs ini adalah data simulasi, bukan data sekolah sebenarnya.</div>` : '');

export function galatHalaman(el, g, judul = 'Halaman tidak dapat dimuat') {
  console.error(g);
  pasang(el, html`<div class="memuat"><div><h2>${judul}</h2><p style="margin:8px 0 18px">${g?.kode ? g.message : 'Terjadi kesalahan saat menyiapkan halaman. Muat ulang, dan bila berulang laporkan ke admin.'}</p><button class="tombol utama" type="button" id="ulang">Muat ulang</button></div></div>`);
  $('#ulang', el)?.addEventListener('click', () => location.reload());
}

// hal: { kunci, judul, tanya, kepala (false untuk beranda), isi(b) -> html, setelah(el, b) }
export async function mulaiPortal(hal) {
  const akar = $('#kerangka');
  document.body.classList.add('portal-badan');
  pasang(akar, html`<div class="memuat"><div><div class="kapur-garis"></div>Memuat data</div></div>`);
  try {
    const b = await muatPublik();
    const p = b.profil;
    document.title = `${hal.judul} | ${p.nama_portal} ${p.nama_daerah}`;
    pasang(akar, html`<a class="lompat" href="#isi">Lompat ke isi</a><div class="portal">${pitaSimulasi(p)}
      <header class="kop"><div class="lebar"><a class="merek" href="${jalur('')}">${gambarLogo()}<span style="color:inherit"><b>${p.nama_portal}</b><span>${p.nama_dinas}</span></span></a>
        <button class="buka-menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Buka menu">${ikon('menu')}</button>
        <nav id="menu" aria-label="Menu utama">${MENU.map(([k, l, u]) => html`<a href="${jalur(u)}" ${hal.kunci === k ? html`aria-current="page"` : ''}>${l}</a>`)}<a class="masuk" href="${jalur('masuk/')}">Masuk dashboard</a></nav></div></header>
      ${hal.kepala === false ? '' : html`<div class="kepala-portal"><div class="lebar"><h1>${hal.judul}</h1>${hal.tanya ? html`<p>${hal.tanya}</p>` : ''}</div></div>`}
      <main id="isi" tabindex="-1"></main>
      <footer class="kaki"><div class="lebar"><div><b>${p.nama_dinas}</b>${p.nama_bidang}<br>${p.alamat}<br>${p.kontak}</div>
        <div><nav aria-label="Menu kaki">${MENU.slice(3).map(([, l, u]) => html`<a href="${jalur(u)}">${l}</a>`)}<a href="${jalur('layar/')}">Layar TV</a></nav><p style="margin-top:12px">Data per ${tanggal(b.dibuat)}</p></div></div></footer></div>`);
    const tombol = $('.buka-menu', akar);
    tombol.addEventListener('click', () => { const buka = $('#menu').classList.toggle('buka'); tombol.setAttribute('aria-expanded', buka); });
    const isi = $('#isi', akar);
    pasang(isi, hal.isi(b));
    hidupkan(isi); hidupkanTabel(isi);
    await hal.setelah?.(isi, b);
  } catch (g) { galatHalaman(akar, g); }
}
