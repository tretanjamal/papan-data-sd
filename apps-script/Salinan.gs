// Salinan siap kirim: seluruh tab data disimpan sebagai JSON di tab tersembunyi, supaya
// API membaca satu tab, bukan belasan. Pengaturan dan Tindak Lanjut selalu dibaca langsung.
// Salinan dianggap basi bila ada edit sesudahnya, atau umurnya melewati batas (untuk
// perubahan yang tidak memicu onEdit, misalnya impor berkas).

const TAB_SALINAN = 'Salinan';
const UMUR_SALINAN = 3600000; // 1 jam
const PANJANG_SEL = 45000; // batas Google 50.000 karakter per sel

function tandaiBasi_() {
  PropertiesService.getScriptProperties().setProperty('BASI', String(Date.now()));
}

// Pemicu sederhana: berjalan otomatis pada setiap edit manual, tanpa izin tambahan.
function onEdit() { tandaiBasi_(); }

function namaData_() {
  return Object.keys(SKEMA).filter(function (n) { return SKEMA[n].jenis === 'data'; });
}

function bacaSalinan_() {
  const t = buku_().getSheetByName(TAB_SALINAN);
  const n = t ? t.getLastRow() : 0;
  if (n < 2) return null;
  try {
    const sel = t.getRange(1, 1, n, 1).getValues().map(function (r) { return String(r[0]).slice(1); });
    const kepala = JSON.parse(sel[0]);
    const basi = Number(PropertiesService.getScriptProperties().getProperty('BASI') || 0);
    if (kepala.sidik !== SIDIK_SKEMA || kepala.pada <= basi || Date.now() - kepala.pada > UMUR_SALINAN) return null;
    const isi = sel.slice(1).join('');
    // Panjang berbeda berarti sedang ditulis proses lain.
    if (isi.length !== kepala.panjang) return null;
    return { waktu: kepala.waktu, tabel: JSON.parse(isi) };
  } catch (x) { return null; }
}

function susunSalinan_() {
  const pada = Date.now(), waktu = waktu_(), tabel = {};
  namaData_().forEach(function (n) { tabel[n] = bacaTabel_(n); });
  const t = buku_().getSheetByName(TAB_SALINAN);
  const kunci = LockService.getScriptLock();
  // Gagal menyimpan salinan tidak boleh menggagalkan permintaan.
  if (t && kunci.tryLock(3000)) {
    try {
      const isi = JSON.stringify(tabel), sel = [];
      for (let i = 0; i < isi.length; i += PANJANG_SEL) sel.push(['~' + isi.slice(i, i + PANJANG_SEL)]);
      sel.unshift(['~' + JSON.stringify({ pada: pada, waktu: waktu, sidik: SIDIK_SKEMA, panjang: isi.length })]);
      t.clear();
      if (t.getMaxRows() < sel.length) t.insertRowsAfter(t.getMaxRows(), sel.length - t.getMaxRows());
      t.getRange(1, 1, sel.length, 1).setNumberFormat('@').setValues(sel);
      SpreadsheetApp.flush();
    } catch (x) { console.error(x && x.stack ? x.stack : x); } finally { kunci.releaseLock(); }
  }
  return { waktu: waktu, tabel: tabel };
}

function tabelData_(segar) {
  return (segar ? null : bacaSalinan_()) || susunSalinan_();
}
