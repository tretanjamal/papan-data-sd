import { html, $, jalur, param, pasang } from '../inti/dom.js';
import { mulaiPortal } from '../komponen/kerangka-portal.js';
import { AKR, opsi } from '../komponen/umum.js';
import { angka, tahunAjaran } from '../inti/format.js';

const PER = 25;
const f = { q: param('q') ?? '', kec: param('kec') ?? '', st: param('st') ?? '', akr: param('akr') ?? '', hal: 0 };

mulaiPortal({
  kunci: 'sekolah', judul: 'Data sekolah', tanya: 'Cari sekolah dasar menurut nama, NPSN, kecamatan, status, atau akreditasi.',
  isi: (b) => html`<div class="lebar isi-portal"><form class="saring" id="saring" role="search">
    <div class="isian"><label for="q">Nama sekolah atau NPSN</label><input id="q" name="q" type="search" value="${f.q}" autocomplete="off"></div>
    <div class="isian"><label for="kec">Kecamatan</label><select id="kec" name="kec">${opsi([['', 'Semua'], ...b.kecamatan.map((k) => [k.nama, k.nama])], f.kec)}</select></div>
    <div class="isian"><label for="st">Status</label><select id="st" name="st">${opsi([['', 'Semua'], ['Negeri', 'Negeri'], ['Swasta', 'Swasta']], f.st)}</select></div>
    <div class="isian"><label for="akr">Akreditasi</label><select id="akr" name="akr">${opsi([['', 'Semua'], ['A', 'A'], ['B', 'B'], ['C', 'C'], ['TT', 'Belum terakreditasi']], f.akr)}</select></div></form>
    <div id="hasil" aria-live="polite"></div></div>`,
  setelah(el, b) {
    const rows = b.rekap(b.tahun[0]);
    const gambar = () => {
      const q = f.q.trim().toLowerCase();
      const r = rows.filter((s) => (!q || s.nama.toLowerCase().includes(q) || s.npsn.includes(q) || s.desa.toLowerCase().includes(q)) && (!f.kec || s.kecamatan === f.kec) && (!f.st || s.status === f.st) && (!f.akr || s.akreditasi === f.akr));
      const hal = Math.max(1, Math.ceil(r.length / PER));
      f.hal = Math.min(f.hal, hal - 1);
      pasang($('#hasil', el), html`<p class="redup" style="margin-bottom:12px">${angka(r.length)} sekolah ditemukan, data tahun ajaran ${tahunAjaran(b.tahun[0])}</p>
        ${r.length ? html`<ul class="sekolah-hasil">${r.slice(f.hal * PER, (f.hal + 1) * PER).map((s) => html`<li><div><a href="${jalur('sekolah/profil/', { npsn: s.npsn })}">${s.nama}</a><div class="redup">NPSN ${s.npsn}, ${s.desa}, Kecamatan ${s.kecamatan}</div></div>
          <div class="angka-sekolah"><span><b>${angka(s.murid?.total)}</b>murid</span><span><b>${angka(s.guru?.total)}</b>guru</span><span><b>${AKR[s.akreditasi]}</b>akreditasi</span><span><b>${s.status}</b>status</span></div></li>`)}</ul>
        ${hal > 1 ? html`<div class="tabel-kaki"><span>Halaman ${f.hal + 1} dari ${hal}</span><span class="baris-tombol"><button class="tombol mini" type="button" data-hal="-1" ${f.hal === 0 ? 'disabled' : ''}>Sebelumnya</button><button class="tombol mini" type="button" data-hal="1" ${f.hal >= hal - 1 ? 'disabled' : ''}>Berikutnya</button></span></div>` : ''}` : html`<p class="kosong">Tidak ada sekolah yang cocok. Coba kurangi saringan atau periksa ejaan nama sekolah.</p>`}`);
    };
    $('#saring', el).addEventListener('input', (e) => {
      f[e.target.name] = e.target.value; f.hal = 0;
      const u = new URL(location.href);
      for (const k of ['q', 'kec', 'st', 'akr']) { if (f[k]) u.searchParams.set(k, f[k]); else u.searchParams.delete(k); }
      history.replaceState(null, '', u);
      gambar();
    });
    $('#saring', el).addEventListener('submit', (e) => e.preventDefault());
    el.addEventListener('click', (e) => { const h = e.target.closest('[data-hal]'); if (h) { f.hal += Number(h.dataset.hal); gambar(); scrollTo({ top: 0 }); } });
    gambar();
  },
});
