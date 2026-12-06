import { html, $, pasang, jalur, roti, unduh, keCsv, param } from '../../inti/dom.js';
import { mulaiDasbor, wajibMasuk } from '../../komponen/kerangka-dasbor.js';
import { anakMenu } from '../../komponen/kerangka-dasbor.js';
import { lembar, opsi, lencana } from '../../komponen/umum.js';
import { SKEMA } from '../../inti/skema.js';
import { bakukanBaris, periksaBaris, kunciBaris } from '../../inti/validasi.js';
import { simpanData, muatLengkap, simulasi } from '../../inti/data.js';
import { bacaBerkas } from '../../layanan/xlsx.js';
import { MODUL_DATA, URUTAN, TAB_SISTEM, kenaliLembar, siapkanImpor, rujukanDari } from '../../layanan/impor.js';
import { labelSekolah } from '../../layanan/cari.js';
import { angka } from '../../inti/format.js';
import { bolehTulis } from '../../inti/lingkup.js';

const TAB = [['manual', 'Isi manual', 'dasbor/input/'], ['unggah', 'Unggah Excel', 'dasbor/input/?cara=unggah'], ['templat', 'Templat dan petunjuk', 'dasbor/input/?cara=templat']];
const cara = TAB.some(([k]) => k === param('cara')) ? param('cara') : 'manual';
let modul = MODUL_DATA.includes(param('modul')) ? param('modul') : 'murid';
let hasilImpor = null, sedangSimpan = false;

const galat = (el, g) => { if (g?.kode === 'SESI') { wajibMasuk(); return; } pasang(el, html`<p class="pesan galat">${g?.kode || g?.message ? g.message : 'Terjadi kesalahan. Coba lagi.'}</p>`); };

// ------------------------------------------------------------------ manual
function isian(k, v) {
  const id = `f-${k.k}`, nilai = v ?? '';
  const ket = [k.wajib ? 'wajib' : '', k.ket ?? ''].filter(Boolean).join('. ');
  let kendali;
  if (k.t === 'pilihan') kendali = html`<select id="${id}" name="${k.k}">${opsi([['', '–'], ...k.pilihan.map((p) => [p, p])], nilai)}</select>`;
  else if (k.t === 'tanggal') kendali = html`<input id="${id}" name="${k.k}" type="date" value="${nilai}">`;
  else if (k.k === 'isi' || k.k === 'uraian') kendali = html`<textarea id="${id}" name="${k.k}" maxlength="5000">${nilai}</textarea>`;
  else if (k.t === 'teks') kendali = html`<input id="${id}" name="${k.k}" type="text" value="${nilai}" maxlength="500" ${k.k === 'npsn' ? html`list="daftar-npsn" inputmode="numeric"` : ''}>`;
  else kendali = html`<input id="${id}" name="${k.k}" type="text" inputmode="${k.t === 'bulat' ? 'numeric' : 'decimal'}" value="${nilai}">`;
  return html`<div class="isian"><label for="${id}">${k.judul}</label>${kendali}${ket ? html`<span class="bantu">${ket}</span>` : ''}</div>`;
}

const modulBoleh = (c) => MODUL_DATA.filter((m) => bolehTulis(c.lingkup, m));

function formManual(c) {
  const s = SKEMA[modul], kunci = s.kolom.filter((k) => s.kunci.includes(k.k)), lain = s.kolom.filter((k) => !s.kunci.includes(k.k));
  const bawaan = { tahun: c.tahun };
  return html`<div class="pemilih" style="margin-bottom:16px"><div class="isian"><label for="modul">Jenis data</label><select id="modul">${opsi(modulBoleh(c).map((m) => [m, SKEMA[m].tab]), modul)}</select></div></div>
    <p class="redup" style="margin-bottom:14px">${s.ket} Isi kolom kunci dulu: bila data itu sudah ada, isiannya muncul untuk diubah.</p>
    <form id="fm" novalidate><fieldset class="kunci-isian"><legend>Kunci</legend><div class="dua-kolom">${kunci.map((k) => isian(k, bawaan[k.k]))}</div><p id="status-kunci" class="kecil redup" aria-live="polite"></p></fieldset>
      <div class="isian-banyak">${lain.map((k) => isian(k, ''))}</div>
      <div id="pesan-fm" role="alert"></div>
      <div class="baris-tombol"><button class="tombol utama" ${sedangSimpan ? 'disabled' : ''}>Simpan</button><button type="button" class="tombol" id="kosongkan">Kosongkan isian</button></div></form>
    <datalist id="daftar-npsn">${c.b.rekap(c.tahun).map((r) => html`<option value="${r.npsn}">${labelSekolah(r)}</option>`)}</datalist>`;
}

function hidupkanManual(el, c, ulang) {
  const s = SKEMA[modul], f = $('#fm', el);
  const isiForm = (o) => s.kolom.forEach((k) => { if (!s.kunci.includes(k.k)) f.elements[k.k].value = o?.[k.k] ?? ''; });
  const cari = () => {
    const nilai = bakukanBaris(s, Object.fromEntries(s.kolom.map((k) => [k.k, f.elements[k.k].value])));
    if (!s.kunci.every((k) => nilai[k] !== '' && nilai[k] !== null)) { $('#status-kunci', el).textContent = ''; return; }
    const ada = (c.b.T[modul] ?? []).find((o) => kunciBaris(s, o) === kunciBaris(s, nilai));
    if (ada) isiForm(ada);
    const sek = nilai.npsn && c.b.rekap(c.tahun).find((r) => r.npsn === nilai.npsn);
    $('#status-kunci', el).textContent = `${sek ? `${sek.nama}. ` : ''}${ada ? 'Data sudah ada, isian dimuat untuk diubah.' : 'Data baru.'}`;
  };
  $('#modul', el).addEventListener('change', (e) => { modul = e.target.value; const u = new URL(location.href); u.searchParams.set('modul', modul); history.replaceState(null, '', u); ulang(); });
  s.kunci.forEach((k) => f.elements[k].addEventListener('change', cari));
  cari();
  $('#kosongkan', el).addEventListener('click', () => { isiForm(null); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const o = bakukanBaris(s, Object.fromEntries(s.kolom.map((k) => [k.k, f.elements[k.k].value])));
    const g = periksaBaris(modul, s, o, rujukanDari(c.b.T));
    const pesan = $('#pesan-fm', el);
    if (g.length) { pasang(pesan, html`<div class="pesan galat"><b>Belum bisa disimpan:</b><ul>${g.map((x) => html`<li>${x}</li>`)}</ul></div>`); return; }
    if (simulasi) { pasang(pesan, html`<p class="pesan">Isian sudah benar. Mode simulasi: data tidak dikirim ke spreadsheet.</p>`); return; }
    const t = $('button.utama', f); t.disabled = true; t.textContent = 'Menyimpan…';
    try {
      const r = await simpanData(modul, [o]);
      const b = await muatLengkap({ paksa: true });
      Object.assign(c.b, { T: b.T });
      roti(r.baru ? 'Data baru tersimpan.' : r.ubah ? 'Perubahan tersimpan.' : 'Tidak ada yang berubah.');
      pasang(pesan, html`<p class="pesan sukses">${r.baru ? 'Data baru tersimpan' : r.ubah ? 'Perubahan tersimpan' : 'Tidak ada yang berubah'}. Dashboard memakai data ini setelah dimuat ulang.</p>`);
    } catch (x) { galat(pesan, x); } finally { t.disabled = false; t.textContent = 'Simpan'; }
  });
}

// ------------------------------------------------------------------ unggah
const ringkasImpor = (h) => html`${h.peringatan ? html`<p class="pesan" style="margin-bottom:12px">${h.peringatan}</p>` : ''}
  <div class="tabel-wadah"><table class="tabel"><thead><tr><th>Lembar di berkas</th><th>Masuk ke tab</th><th class="angka">Baru</th><th class="angka">Diubah</th><th class="angka">Sama</th><th class="angka">Salah</th><th>Keterangan</th></tr></thead>
  <tbody>${h.lembar.map((x) => html`<tr><td>${x.nama}</td><td>${x.hasil ? x.hasil.tab : html`<span class="redup">dilewati</span>`}</td>${x.hasil ? html`<td class="angka">${angka(x.hasil.baru)}</td><td class="angka">${angka(x.hasil.ubah)}</td><td class="angka">${angka(x.hasil.sama)}</td><td class="angka">${x.hasil.galat.length ? lencana('kritis', angka(x.hasil.galat.length)) : '0'}</td><td>${x.hasil.hilangWajib.length ? `Kolom wajib tidak ada: ${x.hasil.hilangWajib.join(', ')}` : x.hasil.kolomDikenal < x.hasil.kolomTotal ? `${x.hasil.kolomTotal - x.hasil.kolomDikenal} kolom tidak ada di berkas, nilai lamanya dipertahankan` : ''}</td>` : html`<td colspan="5">${x.alasan}</td>`}</tr>`)}</tbody></table></div>
  ${h.lembar.some((x) => x.hasil?.galat.length) ? html`<h3 style="margin:18px 0 8px;font-size:16px">Baris yang salah (tidak ikut disimpan)</h3><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tab</th><th class="angka">Baris Excel</th><th>Kunci</th><th>Masalah</th></tr></thead><tbody>${h.lembar.flatMap((x) => (x.hasil?.galat ?? []).slice(0, 60).map((g) => html`<tr><td>${x.hasil.tab}</td><td class="angka">${g.baris}</td><td>${g.kunci}</td><td>${g.pesan.join('; ')}</td></tr>`))}</tbody></table></div><p class="kecil redup" style="margin-top:6px">Perbaiki di Excel lalu unggah ulang. Baris yang benar tetap bisa disimpan sekarang.</p>` : ''}
  ${h.lembar.some((x) => x.hasil?.contohUbah.length) ? html`<details style="margin-top:14px"><summary>Contoh data yang akan berubah</summary><ul>${h.lembar.flatMap((x) => (x.hasil?.contohUbah ?? []).map((u) => html`<li><b>${x.hasil.tab} ${u.kunci}</b>: ${u.ubah.join('; ')}${u.lain ? `; dan ${u.lain} kolom lain` : ''}</li>`))}</ul></details>` : ''}`;

function bagianUnggah(c) {
  const siap = hasilImpor ? hasilImpor.lembar.reduce((t, x) => t + (x.hasil?.baris.length ?? 0), 0) : 0;
  return html`<div class="lembar"><label class="zona-unggah" for="berkas"><b>Pilih berkas Excel atau CSV</b><span>atau seret berkas ke sini. Format: templat Papan Data SD (.xlsx) atau CSV satu tab.</span><input id="berkas" type="file" accept=".xlsx,.csv"></label>
    <p class="kecil redup" style="margin-top:10px">Tidak ada yang tersimpan sebelum Anda menekan Simpan. Data yang ada dengan kunci sama (misalnya NPSN dan tahun) diperbarui, sisanya ditambahkan. Tidak ada data yang dihapus.</p></div>
    <div id="hasil-unggah">${hasilImpor ? lembar(`Hasil pemeriksaan: ${hasilImpor.nama}`, `${angka(siap)} baris siap disimpan.`, html`${ringkasImpor(hasilImpor)}<div class="baris-tombol" style="margin-top:16px"><button class="tombol utama" id="simpan-impor" ${siap && !sedangSimpan ? '' : 'disabled'}>Simpan ${angka(siap)} baris</button><button class="tombol" id="batal-impor">Batalkan</button></div><div id="pesan-impor" role="alert" style="margin-top:12px"></div>`) : ''}</div>`;
}

async function prosesBerkas(file, c, ulang) {
  const el = $('#hasil-unggah');
  pasang(el, html`<div class="lembar"><p>Membaca ${file.name}…</p></div>`);
  try {
    const buku = await bacaBerkas(file);
    const rujukan = rujukanDari(c.b.T), lembarList = [];
    const nama = Object.keys(buku);
    // Diproses menurut urutan rujukan supaya sekolah baru di berkas yang sama dikenali.
    const peta = nama.map((n) => ({ nama: n, modul: kenaliLembar(n, buku[n]) }));
    const boleh = modulBoleh(c);
    for (const m of URUTAN.filter((x) => boleh.includes(x))) for (const p of peta.filter((x) => x.modul === m)) lembarList.push({ nama: p.nama, hasil: siapkanImpor(m, buku[p.nama], { rujukan, lama: c.b.T[m] }) });
    for (const p of peta.filter((x) => x.modul && !boleh.includes(x.modul))) if (buku[p.nama].slice(1).some((r) => r.some((v) => v !== ''))) lembarList.push({ nama: p.nama, alasan: `Tab ${SKEMA[p.modul].tab} di luar lingkup tugas akun ini, tidak diimpor` });
    for (const p of peta.filter((x) => !x.modul)) lembarList.push({ nama: p.nama, alasan: TAB_SISTEM.has(p.nama.trim().toLowerCase()) ? 'Tab sistem atau petunjuk, tidak diimpor' : 'Judul kolom tidak cocok dengan tab mana pun' });
    const dobel = URUTAN.filter((m) => peta.filter((x) => x.modul === m).length > 1);
    hasilImpor = { nama: file.name, lembar: lembarList, peringatan: dobel.length ? `Ada lebih dari satu lembar untuk tab ${dobel.map((m) => SKEMA[m].tab).join(', ')}. Semuanya diperiksa; baris dengan kunci sama ditandai ganda.` : '' };
  } catch (x) {
    hasilImpor = null;
    pasang(el, html`<p class="pesan galat">${x.message || 'Berkas tidak dapat dibaca.'}</p>`);
    return;
  }
  ulang();
}

function hidupkanUnggah(el, c, ulang) {
  const masuk = $('#berkas', el), zona = $('.zona-unggah', el);
  masuk.addEventListener('change', () => { if (masuk.files[0]) prosesBerkas(masuk.files[0], c, ulang); });
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('aktif'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('aktif'));
  zona.addEventListener('drop', (e) => { e.preventDefault(); zona.classList.remove('aktif'); if (e.dataTransfer.files[0]) prosesBerkas(e.dataTransfer.files[0], c, ulang); });
  $('#batal-impor', el)?.addEventListener('click', () => { hasilImpor = null; ulang(); });
  $('#simpan-impor', el)?.addEventListener('click', async (e) => {
    const pesan = $('#pesan-impor', el), t = e.currentTarget;
    if (simulasi) { pasang(pesan, html`<p class="pesan">Pemeriksaan selesai. Mode simulasi: data tidak dikirim ke spreadsheet.</p>`); return; }
    sedangSimpan = true; t.disabled = true;
    const ringkas = [];
    try {
      for (const x of hasilImpor.lembar.filter((l) => l.hasil?.baris.length)) {
        t.textContent = `Menyimpan ${x.hasil.tab}…`;
        const r = await simpanData(x.hasil.modul, x.hasil.baris, (n) => { t.textContent = `Menyimpan ${x.hasil.tab}: ${angka(n)} dari ${angka(x.hasil.baris.length)}`; });
        ringkas.push(`${x.hasil.tab}: ${angka(r.baru)} baru, ${angka(r.ubah)} diubah`);
      }
      hasilImpor = null; sedangSimpan = false;
      const b = await muatLengkap({ paksa: true });
      Object.assign(c.b, { T: b.T });
      ulang();
      pasang($('#hasil-unggah'), html`<p class="pesan sukses">Tersimpan. ${ringkas.join('. ')}. Muat ulang halaman dashboard untuk melihat angka terbaru.</p>`);
    } catch (x) {
      sedangSimpan = false; t.disabled = false; t.textContent = 'Coba simpan lagi';
      galat(pesan, x);
      if (ringkas.length) pesan.insertAdjacentHTML('beforeend', String(html`<p class="pesan" style="margin-top:8px">Sudah tersimpan sebelum galat: ${ringkas.join('. ')}. Menyimpan ulang aman, data yang sama tidak digandakan.</p>`));
    }
  });
}

// ------------------------------------------------------------------ templat
const bagianTemplat = (c) => html`<div class="kisi">${lembar('Templat Excel', 'Satu buku kerja berisi semua tab, judul kolom, pilihan isian, dan lembar Petunjuk.', html`<p><a class="tombol utama" href="${jalur('unduhan/Papan-Data-SD-templat.xlsx')}" download>Unduh templat Excel</a></p>
    <ol style="margin:14px 0 0;padding-left:20px"><li>Isi tab yang diperlukan saja. Tab lain boleh dibiarkan kosong atau dihapus.</li><li>Jangan mengubah judul kolom di baris pertama. Urutan kolom boleh berubah.</li><li>Satu baris untuk satu sekolah dan satu tahun. Data tahun baru ditulis sebagai baris baru.</li><li>Angka boleh ditulis 1.250.000 atau 1250000. Tanggal ditulis 31/07/2026.</li><li>Unggah di tab Unggah Excel, periksa hasilnya, lalu tekan Simpan.</li></ol>`, { kelas: 'k6' })}
  ${lembar('Data yang ada sekarang', 'Unduh, ubah di Excel, lalu unggah kembali. Hanya baris yang berubah yang disimpan.', html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tab</th><th class="angka">Baris</th><th>Unduh</th></tr></thead><tbody>${modulBoleh(c).map((m) => html`<tr><td>${SKEMA[m].tab}</td><td class="angka">${angka((c.b.T[m] ?? []).length)}</td><td><span class="baris-tombol"><button class="tombol mini" type="button" data-csv="${m}">Data (CSV)</button><button class="tombol mini hantu" type="button" data-kosong="${m}">Templat kosong</button></span></td></tr>`)}</tbody></table></div>`, { kelas: 'k6' })}</div>`;

mulaiDasbor({
  kunci: 'input', judul: 'Input data', saring: false,
  tanya: 'Tambah atau perbarui data sekolah dengan mengisi formulir, atau unggah banyak data sekaligus dari Excel.',
  render(c) {
    if (c.pengguna.peran === 'pimpinan') return html`<div class="lembar"><p class="kosong">Input data dilakukan oleh admin atau operator.</p></div>`;
    const boleh = modulBoleh(c);
    if (!boleh.length) return html`<div class="lembar"><p class="kosong">Lingkup tugas akun ini tidak mencakup pengisian data.</p></div>`;
    if (!boleh.includes(modul)) modul = boleh[0];
    return html`${simulasi ? html`<p class="pesan">Mode simulasi: formulir dan unggahan dapat dicoba dan diperiksa, tetapi tidak disimpan.</p>` : ''}${anakMenu(c, cara, TAB)}
      ${cara === 'manual' ? lembar('', '', formManual(c)) : cara === 'unggah' ? bagianUnggah(c) : bagianTemplat(c)}`;
  },
  setelah(el, c, ulang) {
    if (c.pengguna.peran === 'pimpinan' || !modulBoleh(c).length) return;
    if (cara === 'manual') hidupkanManual(el, c, ulang);
    if (cara === 'unggah') hidupkanUnggah(el, c, ulang);
    el.addEventListener('click', (e) => {
      const m = e.target.dataset?.csv ?? e.target.dataset?.kosong;
      if (!m) return;
      const s = SKEMA[m], isi = e.target.dataset.csv ? c.b.T[m] ?? [] : [];
      unduh(`${s.tab.toLowerCase().replace(/\W+/g, '-')}${isi.length ? '' : '-templat'}.csv`, keCsv(s.kolom.map((k) => k.judul), isi.map((o) => s.kolom.map((k) => o[k.k]))));
    });
  },
});
