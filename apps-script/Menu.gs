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
      .addItem('Ubah lingkup tugas', 'ubahLingkup')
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
  const ruj = rujukan_();
  Object.keys(T).forEach(function (n) {
    const s = SKEMA[n], lihat = {};
    T[n].forEach(function (o) {
      const id = s.kunci.map(function (k) { return o[k]; }).join(' / ');
      const lapor = function (p) { hasil.push([s.tab, id, p]); };
      if (lihat[id]) lapor('Baris ganda');
      lihat[id] = true;
      periksaBaris(n, s, o, ruj).forEach(lapor);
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
  const l = peran === 'admin' ? { lingkup: '', wilayah: '' } : tanyaLingkup_('Tambah pengguna');
  if (!l) return;
  const sandi = sandiSementara_();
  tambahBaris_('pengguna', { username: username, nama: nama, peran: peran, lingkup: l.lingkup, wilayah: l.wilayah, sandi: acakSandi_(sandi), wajib_ganti: 'Ya', aktif: 'Ya', masuk_akhir: '' });
  catat_('spreadsheet', 'Tambah pengguna', username + ' (' + peran + (l.lingkup ? ', ' + l.lingkup : '') + (l.wilayah ? ', ' + l.wilayah : '') + ')');
  ui.alert('Pengguna dibuat', 'Sandi sementara untuk ' + username + ':\n\n' + sandi + '\n\nSampaikan langsung kepada yang bersangkutan. Sandi ini hanya tampil sekali dan wajib diganti saat masuk pertama.', ui.ButtonSet.OK);
}

// Menanyakan lingkup tugas dan wilayah binaan. Hasil null bila dibatalkan atau isian salah.
function tanyaLingkup_(judul) {
  const ui = SpreadsheetApp.getUi(), nama = Object.keys(LINGKUP);
  const j = tanya_(judul, 'Lingkup tugas. Ketik nomornya, atau kosongkan untuk semua data:\n' + nama.map(function (n, i) { return (i + 1) + '. ' + n; }).join('\n'));
  if (j === null) return null;
  const lingkup = j === '' ? '' : nama[Number(j) - 1] || nama.filter(function (n) { return rapi_(n) === rapi_(j); })[0];
  if (lingkup === undefined) { ui.alert('Lingkup tugas tidak dikenal. Ketik nomor 1 sampai ' + nama.length + ', atau kosongkan.'); return null; }
  const w = tanya_(judul, 'Wilayah binaan: nama kecamatan, pisahkan dengan koma.' + (lingkup === 'Pengawas SD' ? ' Isi dengan kecamatan binaan pengawas ini.' : '') + '\nKosongkan untuk seluruh kabupaten.');
  if (w === null) return null;
  const kec = bacaObjek_('kecamatan').map(function (k) { return k.nama; });
  const wilayah = [], salah = [];
  daftarWilayah(w).forEach(function (x) {
    const cocok = kec.filter(function (k) { return rapi_(k) === rapi_(x); })[0];
    if (cocok) { if (wilayah.indexOf(cocok) < 0) wilayah.push(cocok); } else salah.push(x);
  });
  if (salah.length) { ui.alert('Kecamatan tidak ada di tab Kecamatan: ' + salah.join(', ')); return null; }
  return { lingkup: lingkup, wilayah: wilayah.join(', ') };
}

function ubahLingkup() {
  pakaiAktif_();
  const ui = SpreadsheetApp.getUi();
  const username = tanya_('Ubah lingkup tugas', 'Username:');
  if (username === null) return;
  const p = cariPengguna_(username);
  if (!p) return ui.alert('Username tidak ditemukan.');
  if (p.peran === 'admin') return ui.alert('Admin selalu dapat melihat semua data. Lingkup tugas hanya berlaku untuk pimpinan dan operator.');
  const l = tanyaLingkup_('Ubah lingkup tugas ' + p.username);
  if (!l) return;
  ubahBaris_('pengguna', 'username', p.username, { lingkup: l.lingkup, wilayah: l.wilayah });
  catat_('spreadsheet', 'Ubah lingkup tugas', p.username + ': ' + (l.lingkup || 'semua data') + (l.wilayah ? ', ' + l.wilayah : ''));
  ui.alert(p.username + ' sekarang: ' + (l.lingkup || 'semua data') + (l.wilayah ? ', wilayah ' + l.wilayah : ', seluruh kabupaten') + '.\nBerlaku pada permintaan data berikutnya.');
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
