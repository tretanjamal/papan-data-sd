import { html, $, pasang, jalur, aset, param, AKAR } from '../inti/dom.js';
import { muatLengkap, sesi, keluar, GalatApi } from '../inti/data.js';
import { hidupkan, kosongkanGrafik } from './grafik.js';
import { hidupkanTabel, kosongkanTabel } from './tabel.js';
import { ikon } from './ikon.js';
import { galatHalaman, pitaSimulasi } from './kerangka-portal.js';
import { lencana, opsi } from './umum.js';
import { tahunAjaran, waktu, hariIni } from '../inti/format.js';
import { urutkan } from '../layanan/temuan.js';
import { aturanLingkup, bolehHalaman, bolehTabel } from '../inti/lingkup.js';

const SIMULASI = [['rehabilitasi', 'dasbor/simulasi/rehabilitasi/'], ['guru', 'dasbor/simulasi/guru/'], ['penggabungan', 'dasbor/simulasi/penggabungan/'], ['proyeksi', 'dasbor/simulasi/proyeksi/']];
const MENU = [
  ['Pantau', [['pimpinan', 'Sekilas untuk pimpinan', 'dasbor/pimpinan/', 'baik'], ['ringkasan', 'Ringkasan', 'dasbor/'], ['kelembagaan', 'Kelembagaan', 'dasbor/kelembagaan/', 'sekolah'], ['murid', 'Murid', 'dasbor/murid/'], ['guru', 'Guru dan tendik', 'dasbor/guru/'], ['sarpras', 'Sarana prasarana', 'dasbor/sarpras/'], ['bos', 'Dana BOS', 'dasbor/bos/'], ['mutu', 'Mutu hasil belajar', 'dasbor/mutu/']]],
  ['Telusuri', [['sekolah', 'Profil sekolah', 'dasbor/sekolah/', 'cari'], ['peta', 'Peta', 'dasbor/peta/'], ['banding', 'Bandingkan', 'dasbor/banding/'], ['program', 'Program fisik', 'dasbor/program/']]],
  ['Putuskan', [['prioritas', 'Prioritas intervensi', 'dasbor/prioritas/'], ['simulasi', 'Simulasi kebijakan', 'dasbor/simulasi/rehabilitasi/'], ['tindak', 'Tindak lanjut', 'dasbor/tindak-lanjut/'], ['laporan', 'Laporan', 'dasbor/laporan/']]],
  ['Kelola', [['input', 'Input data', 'dasbor/input/', 'tambah'], ['kualitas', 'Kualitas data', 'dasbor/kualitas/'], ['pengaturan', 'Pengaturan', 'dasbor/pengaturan/'], ['layar', 'Layar TV', 'layar/']]],
];

export function wajibMasuk() {
  const s = sesi();
  const sini = location.pathname.slice(new URL(AKAR).pathname.length) + location.search;
  if (!s) { location.replace(jalur('masuk/', { ke: sini })); return null; }
  if (s.pengguna.wajibGanti && !sini.startsWith('akun/')) { location.replace(jalur('akun/')); return null; }
  return s.pengguna;
}

// Konteks halaman: satu irisan data menurut tahun, kecamatan, dan status sekolah.
function konteks(b, f, hal, pengguna) {
  const saring = (rows) => rows.filter((r) => (!f.kec || r.kecamatan === f.kec) && (!f.st || r.status === f.st));
  const rows = saring(b.rekap(f.th));
  const c = {
    b, f, a: b.acuan, p: b.profil, pengguna, tahun: f.th, rows,
    lingkup: b.lingkup, boleh: (tab) => bolehTabel(b.lingkup, tab),
    ag: b.agregat(rows), kec: b.perKecamatan(rows),
    pdd: f.st ? null : b.penduduk(f.th, f.kec || null),
    rowsTahun: (th) => saring(b.rekap(th)),
    agTahun: (th) => b.agregat(saring(b.rekap(th))),
    riwayat: [...b.tahun].filter((t) => t <= f.th).sort((x, y) => x - y),
    ke: (p, q = {}) => jalur(p, { th: f.th === b.tahun[0] ? null : f.th, kec: f.kec || null, st: f.st || null, ...q }),
    sekolah: (r) => html`<a href="${jalur('dasbor/sekolah/', { npsn: r.npsn, th: f.th === b.tahun[0] ? null : f.th })}">${r.nama}</a>`,
    // Akun berwilayah binaan tidak pernah melihat angka seluruh kabupaten.
    daerah: b.lingkup?.wilayahTampil.length ? 'Wilayah binaan' : b.profil.nama_daerah,
    wilayah: f.kec ? `Kecamatan ${f.kec}` : b.lingkup?.wilayahTampil.length ? `wilayah binaan (${b.lingkup.wilayahTampil.join(', ')})` : b.profil.nama_daerah,
  };
  c.lalu = b.tahun.includes(f.th - 1) ? c.agTahun(f.th - 1) : null;
  c.tren = (fn) => c.riwayat.map((t) => fn(c.agTahun(t), t));
  return c;
}

export const daftarTemuan = (c, t, maks = 99) => (t.length ? html`<ul class="temuan">${urutkan(t).slice(0, maks).map((x) => html`<li><div>${lencana(x.tingkat)}</div><div><h3>${x.judul}</h3><p>${x.uraian}</p></div><div class="aksi">
  <a class="tombol mini" href="${c.ke(x.tautan)}">Lihat</a>${x.tingkat !== 'baik' ? html`<a class="tombol mini hantu" href="${c.ke('dasbor/tindak-lanjut/', { judul: x.saran, bidang: x.bidang, uraian: `${x.judul}. ${x.uraian}`, prioritas: x.tingkat === 'kritis' ? 'Tinggi' : 'Sedang' })}">Tindak lanjuti</a>` : ''}</div></li>`)}</ul>` : html`<p class="kosong">Tidak ada temuan untuk pilihan ini.</p>`);

// hal: { kunci, judul, tanya, saring (false = tanpa filter), render(c) -> html, setelah(el, c, ulang) }
export async function mulaiDasbor(hal) {
  const pengguna = wajibMasuk();
  if (!pengguna) return;
  const akar = $('#kerangka');
  document.title = `${hal.judul} | Dashboard SD`;
  // Halaman di luar lingkup tugas dialihkan ke halaman awal akun. Data tetap disaring server.
  const lingkup = aturanLingkup(pengguna);
  if (!bolehHalaman(lingkup, hal.kunci, hal.sub)) {
    if (lingkup.awal) { location.replace(jalur(lingkup.awal)); return; }
    pasang(akar, html`<main class="masuk-hal"><div class="kanan"><div class="kotak"><h2>Lingkup tugas tidak dikenal</h2><p>Akun ${pengguna.nama} memakai lingkup tugas "${lingkup.nama}" yang tidak dikenal. Minta admin memperbaikinya lewat menu Papan Data SD, Pengguna, Ubah lingkup tugas.</p><button type="button" class="tombol" id="keluar">Keluar</button></div></div></main>`);
    $('#keluar').addEventListener('click', keluar);
    return;
  }
  pasang(akar, html`<a class="lompat" href="#isi">Lompat ke isi</a><div class="dasbor"><aside class="samping" id="samping"></aside><div><div class="bilah" id="bilah"><span class="redup">Memuat data</span></div><main class="isi-dasbor" id="isi" tabindex="-1"><div class="memuat"><div><div class="kapur-garis"></div>Memuat data</div></div></main></div></div>`);
  gambarSamping(hal, pengguna, null);
  try {
    const b = await muatLengkap();
    if (!b.tahun.length) throw new GalatApi('KOSONG', 'Spreadsheet belum berisi data murid. Isi tab Murid terlebih dahulu.');
    jalankan(hal, b, pengguna);
  } catch (g) {
    if (g.kode === 'SESI') { wajibMasuk(); return; }
    galatHalaman($('#isi'), g);
  }
}

function gambarSamping(hal, pengguna, b) {
  const el = $('#samping');
  const telat = b ? b.tl.filter((t) => t.status !== 'Selesai' && t.tenggat && t.tenggat < hariIni()).length : 0;
  const q = b ? { th: param('th'), kec: param('kec'), st: param('st') } : {};
  const l = aturanLingkup(pengguna), sim = SIMULASI.find(([k]) => bolehHalaman(l, 'simulasi', k));
  const terlihat = ([k]) => (k !== 'pengaturan' || pengguna.peran === 'admin') && (k !== 'input' || pengguna.peran !== 'pimpinan') && (k !== 'layar' || !l) && bolehHalaman(l, k) && (k !== 'simulasi' || sim);
  pasang(el, html`<a class="merek" href="${jalur('dasbor/')}"><img src="${aset('logoPortal')}" alt="" width="36" height="36"><span style="color:inherit;margin:0"><b>${b?.profil.nama_portal ?? 'Papan Data SD'}</b><span>${b?.profil.nama_daerah ?? ''}</span></span></a>
    <nav aria-label="Menu dashboard">${MENU.filter(([, m]) => m.some(terlihat)).map(([g, m]) => html`<h2>${g}</h2>${m.filter(terlihat).map(([k, l, u, i]) => html`<a href="${jalur(k === 'simulasi' ? sim[1] : u, k === 'layar' ? {} : q)}" ${hal.kunci === k ? html`aria-current="page"` : ''}>${ikon(i ?? (k === 'ringkasan' ? 'ringkasan' : k))}${l}${k === 'tindak' && telat ? html`<span class="jml" title="${telat} lewat tenggat">${telat}</span>` : ''}</a>`)}`)}</nav>
    <div class="akun"><b>${pengguna.nama}</b><span>${{ admin: 'Admin', pimpinan: 'Pimpinan', operator: 'Operator' }[pengguna.peran]}${l?.nama ? ` · ${l.nama}` : ''}</span>${l?.wilayahTampil.length ? html`<span>Wilayah: ${l.wilayahTampil.join(', ')}</span>` : ''}<div class="aksi"><a href="${jalur('akun/')}">Ganti sandi</a><button type="button" id="keluar">Keluar</button></div></div>`);
  $('#keluar').addEventListener('click', keluar);
}

function jalankan(hal, b, pengguna) {
  const pilihTahun = Number(param('th'));
  const f = {
    th: b.tahun.includes(pilihTahun) ? pilihTahun : b.tahun[0],
    kec: b.kecamatan.some((k) => k.nama === param('kec')) ? param('kec') : '',
    st: ['Negeri', 'Swasta'].includes(param('st')) ? param('st') : '',
  };
  document.body.insertAdjacentHTML('afterbegin', String(pitaSimulasi(b.profil)));
  gambarSamping(hal, pengguna, b);
  const bilah = $('#bilah'), isi = $('#isi');
  pasang(bilah, html`<button type="button" class="tombol-ikon buka-menu" aria-label="Buka menu" aria-controls="samping">${ikon('menu')}</button>
    ${hal.saring === false ? '' : html`<label class="sr" for="f-th">Tahun</label><select id="f-th" data-f="th">${opsi(b.tahun.map((t) => [t, `Tahun ${tahunAjaran(t)}`]), f.th)}</select>
    <label class="sr" for="f-kec">Kecamatan</label><select id="f-kec" data-f="kec">${opsi([['', 'Semua kecamatan'], ...b.kecamatan.map((k) => [k.nama, k.nama])], f.kec)}</select>
    <label class="sr" for="f-st">Status sekolah</label><select id="f-st" data-f="st">${opsi([['', 'Negeri dan swasta'], ['Negeri', 'Negeri'], ['Swasta', 'Swasta']], f.st)}</select>`}
    <div class="kanan"><span class="segar">Data per ${waktu(b.dibuat)}</span><button type="button" class="tombol-ikon" id="segarkan" title="Ambil data terbaru" aria-label="Ambil data terbaru">${ikon('segar')}</button><button type="button" class="tombol-ikon" id="tema" title="Ganti tema terang atau gelap" aria-label="Ganti tema terang atau gelap">${ikon('tema')}</button><button type="button" class="tombol-keluar" id="keluar-atas" title="Keluar dari dashboard">${ikon('keluar')}<span>Keluar</span></button></div>`);

  const gambar = (pertama = false) => {
    const c = konteks(b, f, hal, pengguna);
    kosongkanGrafik(isi); kosongkanTabel(isi);
    pasang(isi, html`${hal.judul && hal.kepala !== false ? html`<div class="kepala-halaman"><div><h1>${hal.judul}</h1>${hal.tanya ? html`<p>${typeof hal.tanya === 'function' ? hal.tanya(c) : hal.tanya}</p>` : ''}</div>${hal.tombol ? html`<div class="baris-tombol">${hal.tombol(c)}</div>` : ''}</div>` : ''}${hal.render(c)}`);
    hidupkan(isi); hidupkanTabel(isi);
    hal.setelah?.(isi, c, () => gambar());
    if (pertama && location.hash) { try { $(location.hash)?.scrollIntoView(); } catch { /* hash bukan selektor sah */ } }
  };
  bilah.addEventListener('change', (e) => {
    const k = e.target.dataset.f;
    if (!k) return;
    f[k] = k === 'th' ? Number(e.target.value) : e.target.value;
    const u = new URL(location.href);
    const atur = (n, v) => (v ? u.searchParams.set(n, v) : u.searchParams.delete(n));
    atur('th', f.th === b.tahun[0] ? '' : f.th); atur('kec', f.kec); atur('st', f.st);
    history.replaceState(null, '', u);
    gambarSamping(hal, pengguna, b);
    gambar();
  });
  $('#keluar-atas').addEventListener('click', keluar);
  $('#tema').addEventListener('click', () => {
    const gelap = document.documentElement.dataset.tema !== 'gelap';
    if (gelap) document.documentElement.dataset.tema = 'gelap'; else delete document.documentElement.dataset.tema;
    try { localStorage.setItem('papan-tema', gelap ? 'gelap' : 'terang'); } catch { /* abaikan */ }
  });
  $('#segarkan').addEventListener('click', async (e) => {
    const t = e.currentTarget;
    t.disabled = true; isi.classList.add('usang');
    try { await muatLengkap({ paksa: true }); location.reload(); } catch (g) {
      t.disabled = false; isi.classList.remove('usang');
      if (g.kode === 'SESI') wajibMasuk(); else galatHalaman(isi, g, 'Data terbaru belum dapat diambil');
    }
  });
  const samping = $('#samping');
  const tutup = () => { samping.classList.remove('buka'); $('.tirai')?.remove(); };
  $('.buka-menu', bilah).addEventListener('click', () => {
    samping.classList.add('buka');
    const t = document.createElement('button');
    t.className = 'tirai'; t.type = 'button'; t.setAttribute('aria-label', 'Tutup menu');
    t.addEventListener('click', tutup);
    document.body.append(t);
    $('a', samping)?.focus();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
  try { gambar(true); } catch (g) { galatHalaman(isi, g); }
}

export const anakMenu = (c, aktif, daftar) => html`<nav class="anak-menu" aria-label="Submenu">${daftar.map(([k, l, u]) => html`<a href="${c.ke(u)}" ${k === aktif ? html`aria-current="page"` : ''}>${l}</a>`)}</nav>`;

