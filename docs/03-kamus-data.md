# Kamus data

Berkas ini dibuat otomatis oleh `npm run kamus`. Jangan diubah langsung.

## Tab spreadsheet

### Kecamatan

Daftar kecamatan. Isi paling awal. Status: sebagian kolom terbit (ditandai ●).

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Kode | ya | teks | Kode wilayah, misalnya 01 | ● |
| Nama Kecamatan | ya | teks |  | ● |

### Sekolah

Satu baris per sekolah. Sumber: Dapodik dan Referensi Data Kemendikdasmen. Status: sebagian kolom terbit (ditandai ●).

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik | ● |
| Nama Sekolah | ya | teks |  | ● |
| Kecamatan | ya | teks | Harus sama dengan tab Kecamatan | ● |
| Desa/Kelurahan |  | teks |  | ● |
| Alamat |  | teks |  | ● |
| Status | ya | pilihan | Negeri, Swasta | ● |
| Akreditasi |  | pilihan | A, B, C, TT. TT = belum terakreditasi | ● |
| Kepala Sekolah |  | pilihan | Definitif, Plt, Kosong |  |
| Akses Jalan |  | pilihan | Biasa, Sulit, Sangat sulit | ● |
| Lintang |  | desimal | min -11.5. maks 6.5. Contoh -7.123456 | ● |
| Bujur |  | desimal | min 94. maks 142. Contoh 108.123456 | ● |
| Tahun Berdiri |  | bulat | min 1850. maks 2100 | ● |
| Aktif |  | pilihan | Ya, Tidak | ● |

### Murid

Murid per kelas menurut jenis kelamin dan jumlah rombel. Status: terbit seluruhnya.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik | ● |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 | ● |
| Kelas 1 L |  | bulat | min 0 | ● |
| Kelas 1 P |  | bulat | min 0 | ● |
| Kelas 1 Rombel |  | bulat | min 0 | ● |
| Kelas 2 L |  | bulat | min 0 | ● |
| Kelas 2 P |  | bulat | min 0 | ● |
| Kelas 2 Rombel |  | bulat | min 0 | ● |
| Kelas 3 L |  | bulat | min 0 | ● |
| Kelas 3 P |  | bulat | min 0 | ● |
| Kelas 3 Rombel |  | bulat | min 0 | ● |
| Kelas 4 L |  | bulat | min 0 | ● |
| Kelas 4 P |  | bulat | min 0 | ● |
| Kelas 4 Rombel |  | bulat | min 0 | ● |
| Kelas 5 L |  | bulat | min 0 | ● |
| Kelas 5 P |  | bulat | min 0 | ● |
| Kelas 5 Rombel |  | bulat | min 0 | ● |
| Kelas 6 L |  | bulat | min 0 | ● |
| Kelas 6 P |  | bulat | min 0 | ● |
| Kelas 6 Rombel |  | bulat | min 0 | ● |

### Arus Murid

PIP, murid berkebutuhan khusus, mengulang, putus sekolah, mutasi, dan kelulusan. Status: tidak terbit ke publik.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik |  |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 |  |
| Penerima PIP |  | bulat | min 0 |  |
| Murid Berkebutuhan Khusus |  | bulat | min 0 |  |
| Mengulang |  | bulat | min 0 |  |
| Putus Sekolah |  | bulat | min 0 |  |
| Pindah Masuk |  | bulat | min 0 |  |
| Pindah Keluar |  | bulat | min 0 |  |
| Lulus |  | bulat | min 0 |  |
| Lanjut SMP/MTs |  | bulat | min 0 |  |

### Guru

Agregat per sekolah. Jangan menulis nama, NIP, atau NUPTK di tab ini. Status: sebagian kolom terbit (ditandai ●).

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik | ● |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 | ● |
| PNS |  | bulat | min 0 | ● |
| PPPK |  | bulat | min 0 | ● |
| PPPK Paruh Waktu |  | bulat | min 0 | ● |
| Honorer/GTY |  | bulat | min 0 | ● |
| Guru Kelas |  | bulat | min 0 | ● |
| Guru PAI |  | bulat | min 0 | ● |
| Guru PJOK |  | bulat | min 0 | ● |
| Guru Lainnya |  | bulat | min 0 | ● |
| Bersertifikat Pendidik |  | bulat | min 0 | ● |
| Minimal S1/D4 |  | bulat | min 0 | ● |
| Tenaga Kependidikan |  | bulat | min 0 | ● |
| ASN Pensiun Tahun ke-1 |  | bulat | min 0 |  |
| ASN Pensiun Tahun ke-2 |  | bulat | min 0 |  |
| ASN Pensiun Tahun ke-3 |  | bulat | min 0 |  |
| ASN Pensiun Tahun ke-4 |  | bulat | min 0 |  |
| ASN Pensiun Tahun ke-5 |  | bulat | min 0 |  |

### Ruang

Jumlah ruang menurut tingkat kerusakan. Status: terbit seluruhnya.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik | ● |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 | ● |
| Ruang kelas Baik |  | bulat | min 0 | ● |
| Ruang kelas Rusak ringan |  | bulat | min 0 | ● |
| Ruang kelas Rusak sedang |  | bulat | min 0 | ● |
| Ruang kelas Rusak berat |  | bulat | min 0 | ● |
| Perpustakaan Baik |  | bulat | min 0 | ● |
| Perpustakaan Rusak ringan |  | bulat | min 0 | ● |
| Perpustakaan Rusak sedang |  | bulat | min 0 | ● |
| Perpustakaan Rusak berat |  | bulat | min 0 | ● |
| Ruang guru Baik |  | bulat | min 0 | ● |
| Ruang guru Rusak ringan |  | bulat | min 0 | ● |
| Ruang guru Rusak sedang |  | bulat | min 0 | ● |
| Ruang guru Rusak berat |  | bulat | min 0 | ● |
| Ruang kepala sekolah Baik |  | bulat | min 0 | ● |
| Ruang kepala sekolah Rusak ringan |  | bulat | min 0 | ● |
| Ruang kepala sekolah Rusak sedang |  | bulat | min 0 | ● |
| Ruang kepala sekolah Rusak berat |  | bulat | min 0 | ● |
| UKS Baik |  | bulat | min 0 | ● |
| UKS Rusak ringan |  | bulat | min 0 | ● |
| UKS Rusak sedang |  | bulat | min 0 | ● |
| UKS Rusak berat |  | bulat | min 0 | ● |
| Toilet murid laki-laki Baik |  | bulat | min 0 | ● |
| Toilet murid laki-laki Rusak ringan |  | bulat | min 0 | ● |
| Toilet murid laki-laki Rusak sedang |  | bulat | min 0 | ● |
| Toilet murid laki-laki Rusak berat |  | bulat | min 0 | ● |
| Toilet murid perempuan Baik |  | bulat | min 0 | ● |
| Toilet murid perempuan Rusak ringan |  | bulat | min 0 | ● |
| Toilet murid perempuan Rusak sedang |  | bulat | min 0 | ● |
| Toilet murid perempuan Rusak berat |  | bulat | min 0 | ● |
| Toilet guru Baik |  | bulat | min 0 | ● |
| Toilet guru Rusak ringan |  | bulat | min 0 | ● |
| Toilet guru Rusak sedang |  | bulat | min 0 | ● |
| Toilet guru Rusak berat |  | bulat | min 0 | ● |
| Tempat ibadah Baik |  | bulat | min 0 | ● |
| Tempat ibadah Rusak ringan |  | bulat | min 0 | ● |
| Tempat ibadah Rusak sedang |  | bulat | min 0 | ● |
| Tempat ibadah Rusak berat |  | bulat | min 0 | ● |
| Lab komputer Baik |  | bulat | min 0 | ● |
| Lab komputer Rusak ringan |  | bulat | min 0 | ● |
| Lab komputer Rusak sedang |  | bulat | min 0 | ● |
| Lab komputer Rusak berat |  | bulat | min 0 | ● |
| Rumah dinas Baik |  | bulat | min 0 | ● |
| Rumah dinas Rusak ringan |  | bulat | min 0 | ● |
| Rumah dinas Rusak sedang |  | bulat | min 0 | ● |
| Rumah dinas Rusak berat |  | bulat | min 0 | ● |

### Fasilitas

Lahan, listrik, internet, air, dan perangkat. Status: sebagian kolom terbit (ditandai ●).

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik | ● |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 | ● |
| Status Lahan |  | pilihan | Bersertifikat, Belum bersertifikat, Pinjam/sengketa |  |
| Luas Lahan (m2) |  | bulat | min 0 |  |
| Listrik |  | pilihan | PLN, Non-PLN, Tidak ada | ● |
| Internet |  | pilihan | Baik, Lemah, Tidak ada | ● |
| Air Bersih |  | pilihan | Layak, Tidak layak, Tidak ada | ● |
| Meja Kursi Murid Layak (set) |  | bulat | min 0 |  |
| Laptop/Chromebook |  | bulat | min 0 | ● |
| Papan Interaktif Digital |  | bulat | min 0 | ● |
| Akses Difabel |  | pilihan | Ya, Tidak | ● |
| Sarana Cuci Tangan |  | pilihan | Ya, Tidak | ● |

### Mutu

Skor Rapor Pendidikan 0 sampai 100. Kosongkan bila sekolah tidak memiliki skor. Status: terbit hanya bila `mutu_publik` = Ya.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik |  |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 |  |
| Literasi |  | desimal | min 0. maks 100 |  |
| Numerasi |  | desimal | min 0. maks 100 |  |
| Karakter |  | desimal | min 0. maks 100 |  |
| Iklim Keamanan |  | desimal | min 0. maks 100 |  |
| Iklim Kebinekaan |  | desimal | min 0. maks 100 |  |
| Kualitas Pembelajaran |  | desimal | min 0. maks 100 |  |

### BOS

Penyaluran, realisasi, tanggal laporan, dan rincian komponen dalam rupiah penuh. Status: sebagian kolom terbit (ditandai ●).

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik | ● |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun anggaran | ● |
| Alokasi |  | bulat | min 0 | ● |
| Terima Tahap 1 |  | bulat | min 0 | ● |
| Terima Tahap 2 |  | bulat | min 0 | ● |
| Realisasi Tahap 1 |  | bulat | min 0 | ● |
| Realisasi Tahap 2 |  | bulat | min 0 | ● |
| Tanggal Lapor Tahap 1 |  | tanggal |  |  |
| Tanggal Lapor Akhir |  | tanggal |  |  |
| Rencana Penerimaan murid baru |  | bulat | min 0 |  |
| Realisasi Penerimaan murid baru |  | bulat | min 0 |  |
| Rencana Perpustakaan dan buku |  | bulat | min 0 |  |
| Realisasi Perpustakaan dan buku |  | bulat | min 0 |  |
| Rencana Pembelajaran dan ekstrakurikuler |  | bulat | min 0 |  |
| Realisasi Pembelajaran dan ekstrakurikuler |  | bulat | min 0 |  |
| Rencana Asesmen dan evaluasi |  | bulat | min 0 |  |
| Realisasi Asesmen dan evaluasi |  | bulat | min 0 |  |
| Rencana Administrasi kegiatan sekolah |  | bulat | min 0 |  |
| Realisasi Administrasi kegiatan sekolah |  | bulat | min 0 |  |
| Rencana Pengembangan profesi guru |  | bulat | min 0 |  |
| Realisasi Pengembangan profesi guru |  | bulat | min 0 |  |
| Rencana Langganan daya dan jasa |  | bulat | min 0 |  |
| Realisasi Langganan daya dan jasa |  | bulat | min 0 |  |
| Rencana Pemeliharaan sarpras |  | bulat | min 0 |  |
| Realisasi Pemeliharaan sarpras |  | bulat | min 0 |  |
| Rencana Alat multimedia pembelajaran |  | bulat | min 0 |  |
| Realisasi Alat multimedia pembelajaran |  | bulat | min 0 |  |
| Rencana Pembayaran honor |  | bulat | min 0 |  |
| Realisasi Pembayaran honor |  | bulat | min 0 |  |

### Penduduk

Per kecamatan. Sumber: Disdukcapil atau BPS. Status: terbit seluruhnya.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Kecamatan | ya | teks |  | ● |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 | ● |
| Usia 5 |  | bulat | min 0 | ● |
| Usia 6 |  | bulat | min 0 | ● |
| Usia 7-12 |  | bulat | min 0 | ● |
| Anak Tidak Sekolah 7-12 |  | bulat | min 0 | ● |

### Program

Paket rehabilitasi, ruang kelas baru, sanitasi, dan bantuan lain. Status: tidak terbit ke publik.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| NPSN | ya | teks | 8 angka, sesuai Dapodik |  |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun anggaran |  |
| Nama Paket | ya | teks |  |  |
| Jenis |  | pilihan | Rehabilitasi ruang kelas, Ruang kelas baru, Toilet dan sanitasi, Perpustakaan, Peralatan TIK, Lainnya |  |
| Sumber Dana |  | pilihan | APBD, DAK Fisik, APBN, CSR/Lainnya |  |
| Pagu |  | bulat | min 0 |  |
| Progres Fisik (%) |  | bulat | min 0. maks 100 |  |
| Progres Keuangan (%) |  | bulat | min 0. maks 100 |  |
| Mulai | ya | tanggal |  |  |
| Selesai | ya | tanggal |  |  |
| Keterangan |  | teks |  |  |

### Target

Target Renstra/RPJMD per indikator per tahun. Status: tidak terbit ke publik.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Kode Indikator | ya | pilihan | aps, kelas_layak, sertifikat, literasi, numerasi, serapan, patuh_bos, akreditasi |  |
| Tahun | ya | bulat | min 2010. maks 2100. Tahun awal tahun ajaran. 2026/2027 ditulis 2026 |  |
| Target | ya | desimal | min 0. maks 100 |  |

### Pengumuman

Tampil di portal publik bila Terbit = Ya. Status: terbit bila Terbit = Ya.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Kode | ya | teks | Huruf kecil dan tanda hubung, misalnya jadwal-spmb-2027 |  |
| Tanggal | ya | tanggal |  |  |
| Kategori |  | pilihan | Informasi, Edaran, Jadwal, Data |  |
| Judul | ya | teks |  |  |
| Ringkasan |  | teks |  |  |
| Isi | ya | teks | Pisahkan paragraf dengan baris kosong (Alt+Enter dua kali) |  |
| Tautan Lampiran |  | teks | https://... |  |
| Terbit |  | pilihan | Ya, Tidak |  |

### Pengaturan

Identitas dinas dan ambang penilaian. Status: sebagian kolom terbit (ditandai ●).

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Kunci | ya | teks |  | ● |
| Nilai |  | teks |  | ● |
| Keterangan |  | teks |  |  |

### Tindak Lanjut

Diisi dari dashboard. Boleh dibaca di sini, sebaiknya tidak diubah manual. Status: tidak terbit ke publik.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| ID |  | teks |  |  |
| Judul |  | teks |  |  |
| Bidang |  | teks |  |  |
| Prioritas |  | teks |  |  |
| Status |  | teks |  |  |
| Penanggung Jawab |  | teks |  |  |
| Tenggat |  | teks |  |  |
| Uraian |  | teks |  |  |
| NPSN |  | teks |  |  |
| Kecamatan |  | teks |  |  |
| Dibuat Oleh |  | teks |  |  |
| Dibuat Pada |  | teks |  |  |
| Selesai Pada |  | teks |  |  |
| Catatan (JSON) |  | teks |  |  |

### Pengguna

Kelola lewat menu Papan Data SD > Pengguna. Jangan mengetik sandi di sini. Status: rahasia, tidak pernah dikirim ke situs.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Username |  | teks |  |  |
| Nama |  | teks |  |  |
| Peran |  | teks |  |  |
| Sandi (teracak) |  | teks |  |  |
| Wajib Ganti |  | teks |  |  |
| Aktif |  | teks |  |  |
| Masuk Terakhir |  | teks |  |  |
| Lingkup Tugas |  | teks |  |  |
| Wilayah Binaan |  | teks |  |  |

### Log

Jejak aktivitas. Terisi otomatis. Status: rahasia, tidak pernah dikirim ke situs.

| Kolom | Wajib | Jenis | Isi | Publik |
|---|---|---|---|---|
| Waktu |  | teks |  |  |
| Pengguna |  | teks |  |  |
| Aksi |  | teks |  |  |
| Rincian |  | teks |  |  |

## Indikator bertarget

| Kode | Indikator | Definisi |
|---|---|---|
| `aps` | Angka partisipasi sekolah 7–12 | Penduduk usia 7–12 tahun yang bersekolah dibagi seluruh penduduk usia 7–12 tahun. |
| `kelas_layak` | Ruang kelas layak | Ruang kelas baik dan rusak ringan dibagi seluruh ruang kelas. |
| `sertifikat` | Guru bersertifikat pendidik | Guru bersertifikat pendidik dibagi seluruh guru. |
| `literasi` | Kemampuan literasi | Rata-rata skor literasi sekolah pada Rapor Pendidikan. |
| `numerasi` | Kemampuan numerasi | Rata-rata skor numerasi sekolah pada Rapor Pendidikan. |
| `serapan` | Serapan BOS Reguler | Realisasi belanja dibagi dana yang diterima. |
| `patuh_bos` | Sekolah patuh komponen BOS | Sekolah yang memenuhi batas buku, pemeliharaan, dan honor sekaligus. |
| `akreditasi` | Sekolah terakreditasi A atau B | Sekolah berakreditasi A atau B dibagi seluruh sekolah. |

## Ambang

| Kunci | Ambang | Bawaan | Dasar |
|---|---|---|---|
| `acuan.murid_per_rombel` | Murid maksimal per rombel | 28 murid | Kepmendikdasmen 14/2026, Tabel 1 (kondisi normal) |
| `acuan.rombel_maks` | Rombel maksimal per SD | 24 rombel | Kepmendikdasmen 14/2026, Tabel 2 (kondisi normal) |
| `acuan.sekolah_kecil` | Batas sekolah kecil | 60 murid | Asumsi dinas, sesuaikan dengan kebijakan daerah |
| `acuan.jp_pai` | Beban PAI per rombel | 4 JP/minggu | Asumsi dinas, sesuaikan dengan struktur kurikulum |
| `acuan.jp_pjok` | Beban PJOK per rombel | 4 JP/minggu | Asumsi dinas, sesuaikan dengan struktur kurikulum |
| `acuan.jp_wajib` | Beban mengajar minimal guru | 24 JP/minggu | PP 74/2008 jo. PP 19/2017 (24 jam tatap muka), cocokkan dengan aturan terbaru |
| `acuan.toilet_l` | Murid laki-laki per toilet layak | 60 murid | Permendiknas 24/2007, dipakai sebagai acuan praktis |
| `acuan.toilet_p` | Murid perempuan per toilet layak | 50 murid | Permendiknas 24/2007, dipakai sebagai acuan praktis |
| `acuan.biaya_rb` | Biaya rehabilitasi per ruang rusak berat | 185000000 Rp | Asumsi dinas, ganti dengan standar harga daerah |
| `acuan.biaya_rs` | Biaya rehabilitasi per ruang rusak sedang | 105000000 Rp | Asumsi dinas, ganti dengan standar harga daerah |
| `acuan.biaya_rkb` | Biaya per ruang kelas baru | 265000000 Rp | Asumsi dinas, ganti dengan standar harga daerah |
| `acuan.bos_buku_min` | Porsi minimal penyediaan buku | 10 % | Permendikdasmen 8/2026 Pasal 42 ayat (2) |
| `acuan.bos_sarpras_maks` | Porsi maksimal pemeliharaan sarpras | 20 % | Permendikdasmen 8/2026 Pasal 42 ayat (3) |
| `acuan.bos_honor_negeri` | Porsi maksimal honor, sekolah negeri | 20 % | Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf a |
| `acuan.bos_honor_swasta` | Porsi maksimal honor, sekolah masyarakat | 40 % | Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf b |
| `acuan.bos_serap_t1` | Realisasi tahap I minimal untuk syarat tahap II | 50 % | Permendikdasmen 8/2026 Pasal 58 ayat (2) |
| `acuan.mutu_baik` | Skor literasi/numerasi kategori baik | 70 skor | Ambang kerja dinas, cocokkan dengan Rapor Pendidikan |
| `acuan.mutu_kurang` | Skor literasi/numerasi kategori kurang (di bawah) | 40 skor | Ambang kerja dinas, cocokkan dengan Rapor Pendidikan |
| `acuan.jarak_gabung` | Jarak maksimal antarsekolah untuk kajian penggabungan | 3 km | Asumsi dinas, jarak garis lurus |
