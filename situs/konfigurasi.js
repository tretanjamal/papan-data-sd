// Satu-satunya berkas yang perlu diubah untuk menyambungkan situs ke spreadsheet.
// Tempel alamat Web App Apps Script di bawah (berakhiran /exec).
// Selama kosong, situs berjalan dalam mode simulasi.
//
// Alamat ini bukan rahasia. Data di baliknya tetap dilindungi akun dan sandi.
export default {
  apiUrl: '',

  // Gambar pelengkap, opsional. Isi dengan nama berkas di situs/assets/img/ setelah
  // gambarnya dibuat (lihat aset/PROMPT-ASET.md). Kosong berarti tidak ditampilkan.
  aset: {
    logoPortal: 'logo.svg',
    logoDaerah: 'logo-daerah.svg',
    ilustrasiMasuk: '',
    ilustrasiBeranda: '',
  },
};
