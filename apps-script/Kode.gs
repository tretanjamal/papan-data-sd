// Pintu masuk API Papan Data SD.
// GET  ?aksi=publik  cuplikan publik, dipakai GitHub Actions dan cadangan portal
// GET  ?aksi=cek     memastikan Apps Script terpasang dengan benar
// POST               semua hal yang memerlukan akun
//
// Apps Script selalu menjawab HTTP 200, jadi keberhasilan dibaca dari kolom `ok`.

function doGet(e) {
  const aksi = (e && e.parameter && e.parameter.aksi) || 'cek';
  return jawab_(function () {
    if (aksi === 'publik') return dataPublik_();
    // Benar-benar membuka spreadsheet, supaya pemasangan yang salah langsung ketahuan.
    if (aksi === 'cek') return { nama: 'Papan Data SD', sidik: SIDIK_SKEMA, siap: Object.keys(SKEMA).every(function (n) { return Boolean(tab_(n)); }) };
    throw galat_('AKSI', 'Aksi tidak dikenal.');
  });
}

function doPost(e) {
  return jawab_(function () {
    let p;
    try { p = JSON.parse(e.postData.contents); } catch (x) { throw galat_('FORMAT', 'Permintaan tidak dapat dibaca.'); }
    if (!p || typeof p !== 'object') throw galat_('FORMAT', 'Permintaan tidak dapat dibaca.');
    if (p.aksi === 'masuk') return masuk_(p.username, p.sandi);

    const sesi = wajibMasuk_(p.token);
    if (p.aksi === 'keluar') return keluar_(p.token);
    if (p.aksi === 'gantiSandi') return gantiSandi_(sesi, p.lama, p.baru);
    if (sesi.wajibGanti) throw galat_('GANTI_SANDI', 'Ganti sandi awal Anda sebelum melanjutkan.');

    switch (p.aksi) {
      case 'data': return dataLengkap_(sesi, p.segar === true);
      case 'tlSimpan': return tlSimpan_(sesi, p.isi);
      case 'tlCatatan': return tlCatatan_(sesi, p.id, p.teks);
      case 'tlHapus': return tlHapus_(sesi, p.id);
      case 'pengaturan': return simpanPengaturan_(sesi, p.isi);
      case 'simpan': return simpanData_(sesi, p.modul, p.baris);
      default: throw galat_('AKSI', 'Aksi tidak dikenal.');
    }
  });
}

function jawab_(fn) {
  let hasil;
  try {
    hasil = { ok: true, isi: fn() };
  } catch (x) {
    // Galat yang kita buat sendiri boleh dibaca pengguna. Galat lain hanya masuk log.
    if (!x || !x.kode) console.error(x && x.stack ? x.stack : x);
    hasil = { ok: false, kode: (x && x.kode) || 'SERVER', pesan: (x && x.kode && x.message) || 'Terjadi kesalahan di server. Coba lagi beberapa saat.' };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

function galat_(kode, pesan) {
  const x = new Error(pesan);
  x.kode = kode;
  return x;
}
