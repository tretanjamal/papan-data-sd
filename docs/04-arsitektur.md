# Arsitektur dan keamanan

## Keputusan utama

| Keputusan | Alasan |
|---|---|
| Situs statis tanpa proses build dan tanpa pustaka luar | Berjalan di GitHub Pages, tidak ada dependensi yang kedaluwarsa, mudah diserahterimakan |
| Spreadsheet privat di balik Apps Script | Publish-to-web atau berbagi tautan akan membuka seluruh data kepada siapa pun |
| Satu definisi skema (`inti/skema.js`) | Templat Excel, Apps Script, situs, dan kamus data selalu selaras. Uji otomatis menolak bila berbeda |
| Satu mesin hitung (`layanan/rekap.js`) | Angka yang sama tidak pernah dihitung dengan dua cara |
| Cuplikan publik lewat GitHub Actions | Portal cepat dan tidak menghabiskan kuota Apps Script |
| Hanya agregat per sekolah | Tidak ada data pribadi yang perlu dilindungi sejak awal |

## Alur data

- **Dashboard**: peramban mengirim token ke Apps Script (POST `text/plain`), menerima semua tabel, menghitung di peramban. Data ditembolok 10 menit dalam keadaan terenkripsi, kuncinya hilang saat tab ditutup.
- **Portal dan TV**: membaca `data/publik.json` hasil GitHub Actions. Bila berkas itu belum ada, membaca langsung `?aksi=publik`.

## Pengamanan

| Ancaman | Penanganan |
|---|---|
| Orang tanpa akun membaca data | Setiap aksi POST memeriksa token di server. Halaman dashboard tanpa data tidak bernilai |
| Sandi bocor dari spreadsheet | PBKDF2-HMAC-SHA256 dengan garam per akun dan kunci rahasia di Script Properties |
| Menebak sandi | Lima kali gagal mengunci username 15 menit |
| Akun pegawai yang pindah | Dinonaktifkan lewat menu, sesi langsung gugur pada permintaan berikutnya |
| Kolom sensitif ikut terbit | Daftar putih kolom di skema, diuji otomatis, dan diperiksa ulang sebelum terbit |
| Skor mutu satu sekolah tertebak dari rata-rata | Rata-rata kecamatan ditahan bila kurang dari tiga sekolah berskor |
| Penyisipan skrip lewat isian | Semua nilai diloloskan otomatis oleh `html\`\``, ditambah Content Security Policy |
| Penyisipan rumus ke spreadsheet atau CSV | Teks berawalan `= + - @` ditulis sebagai teks |
| Pemalsuan penulis tindak lanjut | Nama dan waktu diisi server dari sesi |
| Pengalihan ke situs lain setelah login | Tujuan harus berada di dalam situs |

## Batas yang perlu diketahui

- Izin skrip dibatasi `spreadsheets.currentonly`. [Dokumentasi Google](https://developers.google.com/apps-script/guides/bound) menyatakan `getActiveSpreadsheet()` tidak tersedia di aplikasi web, tetapi pada pemasangan uji 30 November 2026 fungsi itu berjalan. Bila Google kelak menutupnya, cadangan `openById` di kode memerlukan izin `spreadsheets` penuh.
- API membaca tab tersembunyi *Salinan*, yang disusun ulang setelah ada edit, setelah satu jam, atau saat tombol segarkan ditekan. Pengaturan dan Tindak Lanjut selalu dibaca langsung. Impor berkas tidak memicu edit: jalankan **Siapkan semua tab** sesudahnya, karena *Ganti spreadsheet* juga membuang tab Pengguna, Log, dan Salinan.
- Editor spreadsheet dapat membaca semua data dan mengubah Apps Script. Batasi jumlahnya.
- Apps Script tidak mengetahui alamat IP, jadi penguncian berlaku per username. Orang iseng dapat mengunci akun orang lain selama 15 menit.
- Sesi berlaku paling lama 6 jam (batas CacheService).
- GitHub Pages tidak mendukung header kustom, sehingga CSP dipasang lewat meta dan `frame-ancestors` tidak tersedia.
- Diuji dengan 180 sekolah × 5 tahun. Perkiraan wajar sampai beberapa ratus sekolah. Bila pembukaan dashboard mulai terasa lambat, pertimbangkan basis data sungguhan. Mesin hitung dan halaman dapat dipakai ulang, yang berubah hanya `inti/data.js`.
- Batas Apps Script: 30 eksekusi bersamaan per pengguna (semua panggilan dihitung ke akun pemilik skrip) dan 6 menit per eksekusi. Portal dan TV tidak memakainya karena membaca cuplikan. Sumber: [kuota Apps Script](https://developers.google.com/apps-script/guides/services/quotas).

## Menambah kolom atau indikator

1. Tambah kolom di `situs/assets/js/inti/skema.js`. Isi `publik` bila boleh terbit.
2. Pakai kolomnya di `layanan/rekap.js`, lalu di halaman yang sesuai.
3. Jalankan `npm run skema-gs`, `npm run kamus`, `npm run spreadsheet`, `npm run uji`.
4. Tempel ulang `apps-script/siap-tempel/Kode.gs`, terapkan versi baru, jalankan **Siapkan semua tab**, lalu `node alat/sambung.mjs URL`.

## Dasar hukum yang dipakai

- Permendikdasmen Nomor 8 Tahun 2026 (Juknis BOSP): Pasal 42 batas komponen, Pasal 56 tenggat laporan, Pasal 58 syarat tahap II, Pasal 59 pemotongan, Pasal 60 gugur.
- Kepmendikdasmen Nomor 14 Tahun 2026: Tabel 1 murid per rombel (SD 28), Tabel 2 rombel per satuan (SD 24).

Ambang lain (beban JP PAI dan PJOK, rasio toilet, batas skor mutu, batas sekolah kecil, biaya per ruang) adalah asumsi kerja yang ditandai di Pengaturan. Cocokkan dengan kebijakan daerah sebelum dipakai memutuskan.
