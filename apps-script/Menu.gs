// Menu "Papan Data SD" di dalam spreadsheet.

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Papan Data SD')
    .addItem('1. Siapkan semua tab', 'siapkanTab')
    .addItem('2. Periksa data', 'periksaData')
    .addSeparator()
    .addSubMenu(ui.createMenu('Pengguna')
      .addItem('Tambah pengguna', 'tambahPengguna')
      .addItem('Atur ulang sandi', 'aturUlangSandi')
      .addItem('Aktifkan atau nonaktifkan', 'ubahAktif'))
    .addToUi();
}

// Aman dijalankan berulang. Hanya menambah tab dan kolom yang belum ada.
function siapkanTab() {
  const b = pakaiAktif_();
  PropertiesService.getScriptProperties().setProperty('ID_SPREADSHEET', b.getId());
  Object.keys(SKEMA).forEach(function (nama) {
    const s = SKEMA[nama];
    let t = b.getSheetByName(s.tab);
    if (!t) t = b.insertSheet(s.tab);
    const ada = t.getLastColumn() ? t.getRange(1, 1, 1, t.getLastColumn()).getValues()[0].map(rapi_) : [];
    s.kolom.forEach(function (k) {
      let n = ada.indexOf(rapi_(k.judul)) + 1;
      if (!n) {
        n = ada.length + 1;
        if (n > t.getMaxColumns()) t.insertColumnAfter(t.getMaxColumns());
        t.getRange(1, n).setValue(k.judul);
        ada.push(rapi_(k.judul));
      }
      if (t.getMaxRows() < 2) t.insertRowsAfter(1, 200);
      const r = t.getRange(2, n, t.getMaxRows() - 1, 1);
      if (k.t === 'teks' || k.t === 'tanggal') r.setNumberFormat('@');
      if (k.pilihan && s.jenis === 'data') r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(k.pilihan, true).setAllowInvalid(false).build());
    });
    t.getRange(1, 1, 1, t.getLastColumn()).setFontWeight('bold').setFontColor('#ffffff').setBackground('#17453b').setWrap(true);
    t.setFrozenRows(1);
    t.getRange(1, 1).setNote(s.ket);
  });
  const kunci = bacaObjek_('pengaturan').map(function (p) { return p.kunci; });
  PENGATURAN_BAWAAN.forEach(function (p) {
    if (kunci.indexOf(p[0]) < 0) tambahBaris_('pengaturan', { kunci: p[0], nilai: p[1], keterangan: p[2] });
  });
  ['pengguna', 'catatan'].forEach(function (n) { tab_(n).hideSheet(); });
  (b.getSheetByName(TAB_SALINAN) || b.insertSheet(TAB_SALINAN)).hideSheet();
  tandaiBasi_();
  kunciRahasia_();
  b.toast('Semua tab siap dipakai.', 'Papan Data SD');
}

// Memeriksa isi seluruh tab data dan menuliskan hasilnya ke tab "Hasil Periksa".
function periksaData() {
  pakaiAktif_();
  tandaiBasi_();
  const hasil = [], T = {};
  Object.keys(SKEMA).forEach(function (n) { if (SKEMA[n].jenis === 'data') T[n] = bacaObjek_(n); });
  const npsn = {}, kec = {};
  T.sekolah.forEach(function (s) { npsn[s.npsn] = true; });
  T.kecamatan.forEach(function (k) { kec[k.nama] = true; });
  Object.keys(T).forEach(function (n) {
    const s = SKEMA[n], lihat = {};
    T[n].forEach(function (o) {
      const id = s.kunci.map(function (k) { return o[k]; }).join(' / ');
      const lapor = function (p) { hasil.push([s.tab, id, p]); };
      if (lihat[id]) lapor('Baris ganda');
      lihat[id] = true;
      s.kolom.forEach(function (k) {
        const v = o[k.k];
        if (k.wajib && (v === '' || v === null)) lapor(k.judul + ' wajib diisi');
        if (v === '' || v === null) return;
        if (k.t === 'bulat' && Math.floor(v) !== v) lapor(k.judul + ' harus bilangan bulat');
        if (k.min !== undefined && typeof v === 'number' && v < k.min) lapor(k.judul + ' minimal ' + k.min);
        if (k.maks !== undefined && typeof v === 'number' && v > k.maks) lapor(k.judul + ' maksimal ' + k.maks);
        if (k.t === 'pilihan' && k.pilihan.indexOf(v) < 0) lapor(k.judul + ' harus salah satu dari: ' + k.pilihan.join(', '));
        if (k.t === 'tanggal' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) lapor(k.judul + ' bukan tanggal yang sah');
      });
      if (o.npsn !== undefined && !/^\d{8}$/.test(o.npsn)) lapor('NPSN harus 8 angka');
      else if (o.npsn !== undefined && n !== 'sekolah' && !npsn[o.npsn]) lapor('NPSN belum terdaftar di tab Sekolah');
      if (o.kecamatan !== undefined && o.kecamatan !== '' && !kec[o.kecamatan]) lapor('Kecamatan "' + o.kecamatan + '" belum terdaftar');
      if (n === 'guru') {
        const a = o.pns + o.pppk + o.pppk_paruh + o.honorer, c = o.guru_kelas + o.guru_pai + o.guru_pjok + o.guru_lain;
        if (a !== c) lapor('Jumlah menurut status (' + a + ') berbeda dengan jumlah menurut tugas (' + c + ')');
        if (o.sertifikat > a) lapor('Guru bersertifikat melebihi jumlah guru');
      }
      if (n === 'khusus' && o.lanjut_smp > o.lulus) lapor('Lanjut SMP/MTs melebihi jumlah lulus');
      if (n === 'bos' && o.realisasi_t1 + o.realisasi_t2 > o.terima_t1 + o.terima_t2) lapor('Realisasi melebihi dana yang diterima');
      if (n === 'penduduk' && o.ats_7_12 > o.usia_7_12) lapor('Anak tidak sekolah melebihi penduduk usia 7-12');
    });
  });
  const b = buku_();
  const t = b.getSheetByName('Hasil Periksa') || b.insertSheet('Hasil Periksa');
  t.clear();
  t.getRange(1, 1, 1, 3).setValues([['Tab', 'Baris', 'Masalah']]).setFontWeight('bold');
  if (hasil.length) t.getRange(2, 1, hasil.length, 3).setNumberFormat('@').setValues(hasil.map(function (r) { return r.map(aman_); }));
  b.setActiveSheet(t);
  b.toast(hasil.length ? hasil.length + ' masalah ditemukan.' : 'Tidak ada masalah.', 'Periksa data');
}

// ------------------------------------------------------------------- pengguna

function tanya_(judul, teks) {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt(judul, teks, ui.ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui.Button.OK ? r.getResponseText().trim() : null;
}
function sandiSementara_() {
  return 'Sd' + Utilities.getUuid().replace(/-/g, '').slice(0, 10) + '7';
}

function tambahPengguna() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Tambah pengguna', 'Username (huruf kecil, angka, titik):');
  if (username === null) return;
  if (!/^[a-z0-9.]{3,30}$/.test(username)) return ui.alert('Username harus 3 sampai 30 karakter: huruf kecil, angka, atau titik.');
  if (cariPengguna_(username)) return ui.alert('Username sudah dipakai.');
  const nama = tanya_('Tambah pengguna', 'Nama lengkap atau jabatan:');
  if (!nama) return;
  const peran = tanya_('Tambah pengguna', 'Peran: admin, pimpinan, atau operator');
  if (peran === null) return;
  if (['admin', 'pimpinan', 'operator'].indexOf(peran) < 0) return ui.alert('Peran harus admin, pimpinan, atau operator.');
  const sandi = sandiSementara_();
  tambahBaris_('pengguna', { username: username, nama: nama, peran: peran, sandi: acakSandi_(sandi), wajib_ganti: 'Ya', aktif: 'Ya', masuk_akhir: '' });
  catat_('spreadsheet', 'Tambah pengguna', username + ' (' + peran + ')');
  ui.alert('Pengguna dibuat', 'Sandi sementara untuk ' + username + ':\n\n' + sandi + '\n\nSampaikan langsung kepada yang bersangkutan. Sandi ini hanya tampil sekali dan wajib diganti saat masuk pertama.', ui.ButtonSet.OK);
}

function aturUlangSandi() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Atur ulang sandi', 'Username:');
  if (username === null) return;
  const p = cariPengguna_(username);
  if (!p) return ui.alert('Username tidak ditemukan.');
  const sandi = sandiSementara_();
  ubahBaris_('pengguna', 'username', p.username, { sandi: acakSandi_(sandi), wajib_ganti: 'Ya' });
  catat_('spreadsheet', 'Atur ulang sandi', p.username);
  ui.alert('Sandi diatur ulang', 'Sandi sementara untuk ' + p.username + ':\n\n' + sandi, ui.ButtonSet.OK);
}

function ubahAktif() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Aktifkan atau nonaktifkan', 'Username:');
  if (username === null) return;
  const p = cariPengguna_(username);
  if (!p) return ui.alert('Username tidak ditemukan.');
  const baru = p.aktif === 'Ya' ? 'Tidak' : 'Ya';
  ubahBaris_('pengguna', 'username', p.username, { aktif: baru });
  catat_('spreadsheet', baru === 'Ya' ? 'Aktifkan pengguna' : 'Nonaktifkan pengguna', p.username);
  ui.alert(p.username + (baru === 'Ya' ? ' diaktifkan.' : ' dinonaktifkan.'));
}
