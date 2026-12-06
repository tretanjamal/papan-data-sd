# Pemasangan

Siapkan **akun Google khusus milik dinas** untuk aplikasi ini (bukan akun pribadi, bukan akun yang menyimpan spreadsheet lain). Aktifkan verifikasi dua langkah.

Nama menu Google dan GitHub di bawah dapat sedikit berbeda menurut bahasa dan versi tampilan.

Pada pemasangan pertama, pakai **data contoh** dulu. Setelah semuanya jalan, ganti dengan data asli.

## 1. Unggah spreadsheet

1. Buka [drive.google.com](https://drive.google.com) dengan akun dinas.
2. Seret `spreadsheet/Papan-Data-SD-contoh.xlsx` ke jendela Drive.
3. Klik dua kali berkasnya, lalu **File > Simpan sebagai Google Spreadsheet**. Tab baru terbuka. **Pakai yang baru ini**, yang lama boleh dihapus.
4. **File > Setelan**: Lokal *Indonesia*, Zona waktu *(GMT+07:00) Jakarta* (sesuaikan bila WITA/WIT), simpan.

Biarkan berkas berstatus **Dibatasi**. Jangan memakai *Publikasikan ke web* atau *Siapa saja yang memiliki link*.

## 2. Tempel kode

1. Di spreadsheet: **Ekstensi > Apps Script**.
2. Hapus semua isi `Kode.gs` di editor. Buka `apps-script/siap-tempel/Kode.gs` di komputer Anda, salin semuanya, tempel.
3. Ikon gerigi **Setelan Project** > centang **Tampilkan file manifes "appsscript.json" di editor**.
4. Kembali ke **Editor**, buka `appsscript.json`, ganti seluruh isinya dengan isi `apps-script/siap-tempel/appsscript.json`.
5. **Simpan project** (Ctrl+S).

## 3. Siapkan tab dan izin

1. Muat ulang halaman spreadsheet. Tunggu beberapa detik, menu **Papan Data SD** muncul di kanan menu Bantuan.
2. **Papan Data SD > 1. Siapkan semua tab**. Google meminta izin. Pada layar "Google belum memverifikasi aplikasi ini": **Lanjutan > Buka (tidak aman)**. Peringatan itu muncul untuk semua skrip buatan sendiri yang belum diajukan verifikasi ke Google.
3. Izin yang diminta hanya untuk **spreadsheet tempat skrip dipasang** (*currentonly*). Bila layar izin menyebut *semua spreadsheet Anda*, batalkan dan periksa `appsscript.json`. Akun khusus tetap disarankan supaya data dinas tidak dimiliki akun pribadi.
4. Setelah muncul "Semua tab siap dipakai", jalankan **2. Periksa data**. Hasilnya harus "Tidak ada masalah".

## 4. Terbitkan API

1. Di editor Apps Script: **Terapkan > Deployment baru**. Ikon gerigi > **Aplikasi web**.
2. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**. (Bukan "Siapa saja yang memiliki akun Google".)
3. **Terapkan**, lalu salin **URL aplikasi web** yang berakhiran `/exec`.

"Siapa saja" berarti alamatnya boleh dipanggil situs. Datanya tetap tertutup tanpa login, dan langkah 5 membuktikannya. Bila pilihan "Siapa saja" tidak ada, admin Google Workspace dinas membatasinya. Minta dibuka, atau pakai akun Gmail khusus.

## 5. Sambungkan dan buktikan aman

Jalankan di folder proyek, ganti dengan URL Anda:

```powershell
node alat/sambung.mjs https://script.google.com/macros/s/XXXX/exec
```

Perintah ini memeriksa bahwa spreadsheet terbaca, semua data tertutup tanpa login, login menolak akun asing, dan cuplikan publik tidak memuat data tertutup. Bila semua lolos, alamatnya disimpan ke `situs/konfigurasi.js`. Bila ada yang salah, pesannya menyebut perbaikannya. Perintah ini tidak meminta dan tidak mengirim sandi Anda.

## 6. Buat pengguna

Di spreadsheet: **Papan Data SD > Pengguna > Tambah pengguna**. Peran:

- `admin`: semua, termasuk Pengaturan
- `pimpinan`: melihat semua, membuat dan menghapus tindak lanjut
- `operator`: melihat semua, mengisi data lewat Input data, membuat dan mengubah tindak lanjut

Untuk pimpinan dan operator, menu lalu menanyakan **lingkup tugas** (penanggung jawab) dan **wilayah binaan**. Kosongkan keduanya untuk akses semua data. Server menyaring data sebelum dikirim, jadi akun berlingkup tidak dapat melihat data di luar lingkupnya walau membuka alamat halaman secara langsung.

| Lingkup tugas | Melihat | Mengisi | Tindak lanjut |
|---|---|---|---|
| Seksi GTK | identitas sekolah, murid, guru | Guru | bidang Guru, atau yang ditugaskan ke Seksi GTK |
| Seksi Sarpras SD | identitas sekolah, murid, ruang, fasilitas, program fisik | Ruang, Fasilitas, Program | bidang Sarpras, atau yang ditugaskan ke Seksi Sarpras SD |
| Tim Manajemen BOSP | identitas sekolah, murid, BOS | BOS | bidang BOS, atau yang ditugaskan ke Tim Manajemen BOSP |
| Pengawas SD | semua bidang, hanya sekolah di wilayah binaan | Mutu | semua bidang di wilayah binaan dan tingkat kabupaten |

Wilayah binaan berisi nama kecamatan dipisah koma, misalnya `Robatal, Omben`, dan bisa dipakai untuk lingkup mana pun. Pengawas tanpa wilayah binaan melihat seluruh kabupaten. Ubah lingkup akun yang sudah ada lewat **Pengguna > Ubah lingkup tugas**. Perubahan berlaku pada permintaan data berikutnya. Admin selalu melihat semua data.

Akun yang dibuat sebelum fitur ini belum punya kolom Lingkup Tugas dan Wilayah Binaan. Jalankan **1. Siapkan semua tab** sekali untuk menambahkan kedua kolom itu ke tab Pengguna.

Sandi sementara tampil sekali. Sampaikan langsung kepada orangnya, jangan lewat grup. Sandi wajib diganti saat masuk pertama.

Coba sekarang: jalankan `JALANKAN.bat`, buka **Masuk dashboard**, masuk dengan akun tadi.

## 7. Terbitkan ke GitHub Pages

Pages pada paket gratis memerlukan repositori **publik**. Repositori ini tidak memuat data asli maupun sandi.

1. Identitas commit ikut terbit di repositori publik. Pakai alamat *noreply* GitHub supaya email pribadi tidak terbuka: GitHub > **Settings > Emails** > centang **Keep my email addresses private**, salin alamat `...@users.noreply.github.com`.

   ```powershell
   git init -b main
   ```
   ```powershell
   git config user.name "Bidang SD"
   ```
   ```powershell
   git config user.email "ALAMAT-ANDA@users.noreply.github.com"
   ```
2. Simpan dan unggah:

   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Papan Data SD"
   ```
   ```powershell
   gh repo create papan-data-sd --public --source . --push
   ```
3. Di GitHub: **Settings > Pages > Source: GitHub Actions**.
4. Tab **Actions > Terbitkan situs > Run workflow**. Setelah hijau, situs ada di `https://NAMA-AKUN.github.io/papan-data-sd/`.

Run pertama yang berjalan sebelum langkah 3 akan gagal. Itu wajar, jalankan ulang.

Portal diperbarui otomatis pukul 06.00, 12.00, dan 18.00 WIB (GitHub dapat menundanya beberapa menit). Untuk saat itu juga, tekan **Run workflow**. GitHub dapat menghentikan jadwal pada repositori publik yang 60 hari tanpa perubahan. Bila terjadi, aktifkan lagi di tab Actions.

## 8. Beralih ke data asli

1. Di spreadsheet, hapus isi baris 2 ke bawah pada semua tab data: Kecamatan, Sekolah, Murid, Arus Murid, Guru, Ruang, Fasilitas, Mutu, BOS, Penduduk, Program, Target, Pengumuman. Jangan hapus baris judul, Pengaturan, dan Pengguna.
2. Isi berurutan: **Pengaturan**, **Kecamatan**, **Sekolah**, lalu tab lain. Dengan menempel, pilih **Tempel khusus > Hanya nilai**.
3. **Papan Data SD > 2. Periksa data**, perbaiki sampai tidak ada masalah.
4. Di tab Pengaturan, ubah `profil.simulasi` menjadi `Tidak`.

| Tab | Sumber yang biasa dipakai |
|---|---|
| Sekolah, Murid, Guru, Ruang, Fasilitas | Unduhan Dapodik |
| Arus Murid | Dapodik dan laporan sekolah |
| BOS | Laporan ARKAS/BOSP |
| Mutu | Rapor Pendidikan |
| Penduduk | Disdukcapil atau BPS |
| Program | Seksi sarpras |
| Target | Renstra/RPJMD |

Data tahun baru ditambahkan sebagai **baris baru**. Jangan menimpa tahun lama, karena tren dihitung dari sana.

## 9. Batas kecamatan di peta

Batas bawaan adalah rekaan dan otomatis disembunyikan begitu situs tersambung ke spreadsheet. Ganti `situs/data/kecamatan.geojson` dengan batas resmi (Bappeda atau Ina-Geoportal BIG):

- format GeoJSON, koordinat lintang-bujur (EPSG:4326)
- `properties.nama` sama persis dengan nama di tab Kecamatan
- sederhanakan dengan mapshaper.org hingga di bawah 1 MB

## Memperbarui kode di kemudian hari

Tempel ulang `apps-script/siap-tempel/Kode.gs`, simpan, lalu **Terapkan > Kelola deployment > ikon pensil > Versi: Versi baru > Terapkan**. Jangan membuat deployment baru, karena alamatnya berubah. Jalankan **Siapkan semua tab** bila ada kolom baru, lalu ulangi langkah 5.

## Bila ada masalah

| Gejala | Penyebab dan perbaikan |
|---|---|
| Menu Papan Data SD tidak muncul | Kode belum disimpan, atau halaman belum dimuat ulang |
| "Jawaban bukan data" saat langkah 5 | Akses bukan *Siapa saja*, atau URL berakhiran `/dev` |
| "Siapkan semua tab belum dijalankan" | Lakukan langkah 3 di spreadsheet yang sama dengan skripnya |
| "bukan versi terbaru" | Setelah menempel kode, deployment belum diperbarui ke **Versi baru** |
| Galat izin setelah manifes diganti | Jalankan **Siapkan semua tab** sekali lagi untuk menyetujui izin, lalu terapkan versi baru |
| Workflow gagal "Tab Sekolah kosong" | Sengaja berhenti agar situs lama tidak tertimpa. Isi tab lalu jalankan ulang |
| Dashboard lambat pada pembukaan pertama | Seluruh spreadsheet dibaca sekaligus. Setelahnya memakai tembolok 10 menit |
| "Terlalu banyak percobaan masuk" | Tunggu 15 menit |
