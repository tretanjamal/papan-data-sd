import { html, $, pasang, jalur } from '../inti/dom.js';
import { gantiSandi, simulasi } from '../inti/data.js';
import { halamanAwal } from '../inti/lingkup.js';
import { wajibMasuk } from '../komponen/kerangka-dasbor.js';

const p = wajibMasuk();
if (p) {
  pasang($('#kerangka'), html`<main class="masuk-hal"><div class="kiri"><a href="${jalur('dasbor/')}">Kembali ke dashboard</a><div><h1>Ganti sandi</h1><p>${p.wajibGanti ? 'Sandi sementara wajib diganti sebelum dashboard dapat dibuka.' : `Anda masuk sebagai ${p.nama}.`}</p></div><p>Sesi di perangkat lain otomatis berakhir setelah sandi diganti.</p></div>
    <div class="kanan">${simulasi ? html`<div class="kotak"><h2>Mode simulasi</h2><p>Akun simulasi tidak memakai sandi.</p><a class="tombol utama" href="${jalur('dasbor/')}">Kembali ke dashboard</a></div>` : html`<form id="f"><h2>Sandi baru</h2><div id="pesan" role="alert"></div><input type="text" autocomplete="username" value="${p.username}" hidden>
      <div class="isian"><label for="l">Sandi sekarang</label><input id="l" type="password" autocomplete="current-password" required></div>
      <div class="isian"><label for="b">Sandi baru</label><input id="b" type="password" autocomplete="new-password" required minlength="10" aria-describedby="b-b"><span class="bantu" id="b-b">Minimal 10 karakter, memuat huruf dan angka.</span></div>
      <div class="isian"><label for="u">Ulangi sandi baru</label><input id="u" type="password" autocomplete="new-password" required></div><button class="tombol utama">Simpan sandi</button></form>`}</div></main>`);
  $('#f')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const galat = (t) => pasang($('#pesan'), html`<p class="pesan galat">${t}</p>`);
    if ($('#b').value !== $('#u').value) { galat('Ulangan sandi baru belum sama.'); return; }
    const t = $('button', e.target);
    t.disabled = true;
    try { const u = await gantiSandi($('#l').value, $('#b').value); location.replace(jalur(halamanAwal(u))); } catch (g) {
      t.disabled = false;
      if (g.kode === 'SESI') wajibMasuk(); else galat(g.kode ? g.message : 'Terjadi kesalahan. Coba lagi.');
    }
  });
}
