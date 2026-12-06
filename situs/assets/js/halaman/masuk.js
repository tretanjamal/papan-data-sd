import { html, $, pasang, jalur, aset, param, AKAR } from '../inti/dom.js';
import { masuk, masukSimulasi, sesi, simulasi } from '../inti/data.js';
import { halamanAwal, LINGKUP } from '../inti/lingkup.js';

// Tujuan setelah masuk harus berada di dalam situs ini.
function tujuan() {
  try {
    const u = new URL(param('ke') || halamanAwal(sesi()?.pengguna), AKAR);
    return u.href.startsWith(AKAR.href) ? u.href : jalur('dasbor/');
  } catch { return jalur('dasbor/'); }
}
if (sesi()) location.replace(tujuan());

pasang($('#kerangka'), html`<main class="masuk-hal"><div class="kiri"><a href="${jalur('')}">Kembali ke portal</a><div><h1>Data dulu, lalu keputusan</h1><p>Dashboard pemantauan sekolah dasar: kelembagaan, murid, guru, sarana prasarana, dana BOS, dan mutu hasil belajar.</p></div>${aset('ilustrasiMasuk') ? html`<img class="ilustrasi" src="${aset('ilustrasiMasuk')}" alt="">` : ''}<p>Akses hanya untuk pegawai dinas yang memiliki akun.</p></div>
  <div class="kanan">${simulasi
    ? html`<div class="kotak"><h2>Mode simulasi</h2><p>Situs belum tersambung ke spreadsheet. Anda dapat mencoba seluruh dashboard memakai data simulasi, tanpa sandi.</p><button class="tombol utama" type="button" data-peran="pimpinan">Masuk sebagai pimpinan</button><button class="tombol" type="button" data-peran="operator">Masuk sebagai operator</button><button class="tombol" type="button" data-peran="admin">Masuk sebagai admin</button><h3 class="kecil" style="margin:14px 0 6px">Penanggung jawab (PJ)</h3>${Object.keys(LINGKUP).map((l) => html`<button class="tombol" type="button" data-peran="operator" data-lingkup="${l}">${l}${l === 'Pengawas SD' ? ' (Robatal, Omben)' : ''}</button>`)}<p class="kecil redup">Catatan tindak lanjut yang Anda buat di mode ini hanya tersimpan di peramban ini.</p></div>`
    : html`<form id="f"><h2>Masuk dashboard</h2><div id="pesan" role="alert"></div><div class="isian"><label for="u">Username</label><input id="u" name="u" type="text" autocomplete="username" autocapitalize="none" required maxlength="60"></div><div class="isian"><label for="s">Sandi</label><input id="s" name="s" type="password" autocomplete="current-password" required maxlength="200"></div><button class="tombol utama">Masuk</button><p class="kecil redup">Lupa sandi? Minta admin mengatur ulang lewat menu Papan Data SD di spreadsheet.</p></form>`}</div></main>`);

document.addEventListener('click', (e) => {
  const p = e.target.dataset?.peran;
  if (p && simulasi) { const l = e.target.dataset.lingkup ?? ''; masukSimulasi(p, l, l === 'Pengawas SD' ? ['Robatal', 'Omben'] : []); location.replace(tujuan()); }
});
$('#f')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const t = $('button', e.target);
  t.disabled = true; t.textContent = 'Memeriksa…';
  try {
    const p = await masuk(e.target.u.value, e.target.s.value);
    location.replace(p.wajibGanti ? jalur('akun/') : tujuan());
  } catch (g) {
    pasang($('#pesan'), html`<p class="pesan galat">${g.kode ? g.message : 'Terjadi kesalahan. Coba lagi.'}</p>`);
    t.disabled = false; t.textContent = 'Masuk';
    e.target.s.value = ''; e.target.s.focus();
  }
});
