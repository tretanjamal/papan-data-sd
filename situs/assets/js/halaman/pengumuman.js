import { html, jalur, param, tautanAman } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { tanggal } from '../inti/format.js';

const kode = param('kode');
mulaiPortal({
  kunci: 'pengumuman', judul: 'Pengumuman', tanya: kode ? '' : 'Informasi, edaran, dan jadwal untuk sekolah dan masyarakat.',
  isi(b) {
    const semua = [...(b.T.pengumuman ?? [])].sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal)));
    if (kode) {
      const u = semua.find((x) => x.kode === kode);
      if (!u) return html`<div class="lebar isi-portal"><p>Pengumuman tidak ditemukan atau sudah tidak terbit. <a href="${jalur('pengumuman/')}">Lihat semua pengumuman</a></p></div>`;
      const t = tautanAman(u.tautan);
      return html`<div class="lebar isi-portal"><article class="prosa"><p class="redup">${tanggal(u.tanggal)}, ${u.kategori}</p><h2 style="margin-top:4px;font-size:30px">${u.judul}</h2>${String(u.isi).split(/\n\s*\n/).map((p) => html`<p>${p}</p>`)}${t ? html`<p><a href="${t}" rel="noopener noreferrer" target="_blank">Buka lampiran</a></p>` : ''}<p style="margin-top:28px"><a href="${jalur('pengumuman/')}">Semua pengumuman</a></p></article></div>`;
    }
    return html`<div class="lebar isi-portal">${semua.length ? html`<ul class="daftar-pengumuman">${semua.map((u) => html`<li><span class="tgl">${tanggal(u.tanggal)}<br>${u.kategori}</span><div><h3><a href="${jalur('pengumuman/', { kode: u.kode })}">${u.judul}</a></h3><p>${u.ringkasan}</p></div></li>`)}</ul>` : html`<p>Belum ada pengumuman.</p>`}</div>`;
  },
});
