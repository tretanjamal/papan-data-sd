# Papan Data SD

Portal dan dashboard pemantauan Sekolah Dasar untuk Dinas Pendidikan. Situs statis multi-halaman di GitHub Pages, basis data Google Spreadsheet, jembatan Google Apps Script.

## Isi

| Bagian | Untuk siapa | Isi |
|---|---|---|
| **Portal publik** | Masyarakat, sekolah | Beranda, data sekolah, profil sekolah, statistik, peta, pengumuman, data terbuka, tentang data |
| **Dashboard** | Pimpinan dan staf dinas (perlu akun) | Ringkasan, kelembagaan, murid, guru, sarpras, BOS, mutu, profil sekolah, peta, perbandingan, program fisik |
| **Alat keputusan** | Pimpinan | Prioritas intervensi, simulasi (rehabilitasi, pemerataan guru, penggabungan, proyeksi murid), tindak lanjut, laporan cetak |
| **Layar TV** | Lobi, ruang rapat | Papan berputar otomatis, tanpa akun |

## Coba sekarang

Klik dua kali `JALANKAN.bat`, atau:

```powershell
npm run lokal
```

Buka http://localhost:4173. Selama `apiUrl` di `situs/konfigurasi.js` kosong, situs memakai **data simulasi** dan dashboard dapat dimasuki tanpa sandi.

## Cara kerja

```
Google Spreadsheet (privat) ── Apps Script ──┬── dashboard, setelah login
                                             └── cuplikan publik ── GitHub Actions ── portal dan layar TV
```

Spreadsheet tidak pernah dibuka ke publik. Login diperiksa di Apps Script, bukan di JavaScript situs, karena semua berkas GitHub Pages dapat dilihat siapa pun. Portal hanya menerima kolom yang ada di daftar putih.

## Susunan folder

```
situs/                  semua yang terbit ke GitHub Pages
  konfigurasi.js        satu-satunya berkas yang perlu diubah saat pemasangan
  index.html, sekolah/, statistik/, peta/, dasbor/, layar/ ...   satu folder per halaman
  assets/css/           dasar, grafik, portal, dasbor, layar, cetak
  assets/js/inti/       data, skema, acuan regulasi, format, templat HTML
  assets/js/layanan/    mesin hitung murni: rekap, temuan, prioritas, simulasi, kualitas
  assets/js/komponen/   kerangka halaman, grafik, tabel, peta, ikon
  assets/js/halaman/    satu berkas per halaman
  data/                 data simulasi dan batas kecamatan
apps-script/            kode yang ditempel ke spreadsheet
spreadsheet/            templat siap unggah: kosong dan berisi contoh
alat/                   skrip pembuat halaman, templat, simulasi, dan penerbitan
tests/                  uji otomatis, termasuk tiruan Google Apps Script
docs/                   pemasangan, panduan pengguna, kamus data, arsitektur
aset/                   prompt siap pakai untuk gambar
```

## Dokumen

1. [Pemasangan](docs/01-pemasangan.md): spreadsheet, Apps Script, GitHub Pages
2. [Panduan pengguna](docs/02-panduan-pengguna.md): membaca dashboard dan memakainya untuk keputusan
3. [Kamus data](docs/03-kamus-data.md): setiap kolom, indikator, dan ambang
4. [Arsitektur dan keamanan](docs/04-arsitektur.md)
5. [Prompt aset](aset/PROMPT-ASET.md)

## Perintah

| Perintah | Guna |
|---|---|
| `npm run lokal` | Pratinjau dengan data simulasi |
| `npm run lokal:tiruan` | Pratinjau mode sungguhan melawan Apps Script tiruan |
| `node alat/sambung.mjs URL` | Memeriksa Apps Script terpasang dan menyimpan alamatnya |
| `npm run uji` | Menjalankan seluruh uji |
| `npm run skema-gs` | Memperbarui `apps-script/Skema.gs` dan berkas siap tempel |
| `npm run spreadsheet` | Membuat ulang templat spreadsheet (perlu `npm install`) |
| `npm run kamus` | Memperbarui kamus data |
| `npm run simulasi` | Membuat ulang data simulasi |
| `npm run halaman` | Membuat ulang berkas `index.html` tiap halaman |

## Data pribadi

Sistem ini sengaja hanya menyimpan **agregat per sekolah**. Jangan menambahkan nama, NIK, NISN, NIP, atau NUPTK guru dan murid ke spreadsheet. Jangan menyimpan data asli di repositori ini.
