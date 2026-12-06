// BERKAS TURUNAN. Jangan diubah langsung.
// Sumber: situs/assets/js/inti/skema.js. Perbarui dengan: npm run skema-gs

const SIDIK_SKEMA = '7a7c1bce9ee5';

const SKEMA = {
 "kecamatan": {
  "tab": "Kecamatan",
  "jenis": "data",
  "kunci": [
   "kode"
  ],
  "ket": "Daftar kecamatan. Isi paling awal.",
  "kolom": [
   {
    "k": "kode",
    "judul": "Kode",
    "t": "teks",
    "wajib": true,
    "ket": "Kode wilayah, misalnya 01"
   },
   {
    "k": "nama",
    "judul": "Nama Kecamatan",
    "t": "teks",
    "wajib": true
   }
  ],
  "publik": [
   "kode",
   "nama"
  ]
 },
 "sekolah": {
  "tab": "Sekolah",
  "jenis": "data",
  "kunci": [
   "npsn"
  ],
  "ket": "Satu baris per sekolah. Sumber: Dapodik dan Referensi Data Kemendikdasmen.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "nama",
    "judul": "Nama Sekolah",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "kecamatan",
    "judul": "Kecamatan",
    "t": "teks",
    "wajib": true,
    "ket": "Harus sama dengan tab Kecamatan"
   },
   {
    "k": "desa",
    "judul": "Desa/Kelurahan",
    "t": "teks"
   },
   {
    "k": "alamat",
    "judul": "Alamat",
    "t": "teks"
   },
   {
    "k": "status",
    "judul": "Status",
    "t": "pilihan",
    "pilihan": [
     "Negeri",
     "Swasta"
    ],
    "wajib": true
   },
   {
    "k": "akreditasi",
    "judul": "Akreditasi",
    "t": "pilihan",
    "pilihan": [
     "A",
     "B",
     "C",
     "TT"
    ],
    "bawaan": "TT",
    "ket": "TT = belum terakreditasi"
   },
   {
    "k": "kepsek",
    "judul": "Kepala Sekolah",
    "t": "pilihan",
    "pilihan": [
     "Definitif",
     "Plt",
     "Kosong"
    ],
    "bawaan": "Definitif"
   },
   {
    "k": "akses",
    "judul": "Akses Jalan",
    "t": "pilihan",
    "pilihan": [
     "Biasa",
     "Sulit",
     "Sangat sulit"
    ],
    "bawaan": "Biasa"
   },
   {
    "k": "lat",
    "judul": "Lintang",
    "t": "desimal",
    "min": -11.5,
    "maks": 6.5,
    "ket": "Contoh -7.123456"
   },
   {
    "k": "lng",
    "judul": "Bujur",
    "t": "desimal",
    "min": 94,
    "maks": 142,
    "ket": "Contoh 108.123456"
   },
   {
    "k": "tahun_berdiri",
    "judul": "Tahun Berdiri",
    "t": "bulat",
    "min": 1850,
    "maks": 2100
   },
   {
    "k": "aktif",
    "judul": "Aktif",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Ya"
   }
  ],
  "publik": [
   "npsn",
   "nama",
   "kecamatan",
   "desa",
   "alamat",
   "status",
   "akreditasi",
   "akses",
   "lat",
   "lng",
   "tahun_berdiri",
   "aktif"
  ]
 },
 "murid": {
  "tab": "Murid",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Murid per kelas menurut jenis kelamin dan jumlah rombel.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "k1_l",
    "judul": "Kelas 1 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k1_p",
    "judul": "Kelas 1 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k1_rombel",
    "judul": "Kelas 1 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k2_l",
    "judul": "Kelas 2 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k2_p",
    "judul": "Kelas 2 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k2_rombel",
    "judul": "Kelas 2 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k3_l",
    "judul": "Kelas 3 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k3_p",
    "judul": "Kelas 3 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k3_rombel",
    "judul": "Kelas 3 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k4_l",
    "judul": "Kelas 4 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k4_p",
    "judul": "Kelas 4 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k4_rombel",
    "judul": "Kelas 4 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k5_l",
    "judul": "Kelas 5 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k5_p",
    "judul": "Kelas 5 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k5_rombel",
    "judul": "Kelas 5 Rombel",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k6_l",
    "judul": "Kelas 6 L",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k6_p",
    "judul": "Kelas 6 P",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "k6_rombel",
    "judul": "Kelas 6 Rombel",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": "*"
 },
 "khusus": {
  "tab": "Arus Murid",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "PIP, murid berkebutuhan khusus, mengulang, putus sekolah, mutasi, dan kelulusan.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "pip",
    "judul": "Penerima PIP",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "abk",
    "judul": "Murid Berkebutuhan Khusus",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "mengulang",
    "judul": "Mengulang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "putus",
    "judul": "Putus Sekolah",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pindah_masuk",
    "judul": "Pindah Masuk",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pindah_keluar",
    "judul": "Pindah Keluar",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lulus",
    "judul": "Lulus",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lanjut_smp",
    "judul": "Lanjut SMP/MTs",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": null
 },
 "guru": {
  "tab": "Guru",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Agregat per sekolah. Jangan menulis nama, NIP, atau NUPTK di tab ini.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "pns",
    "judul": "PNS",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pppk",
    "judul": "PPPK",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pppk_paruh",
    "judul": "PPPK Paruh Waktu",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "honorer",
    "judul": "Honorer/GTY",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_kelas",
    "judul": "Guru Kelas",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_pai",
    "judul": "Guru PAI",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_pjok",
    "judul": "Guru PJOK",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru_lain",
    "judul": "Guru Lainnya",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "sertifikat",
    "judul": "Bersertifikat Pendidik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "s1",
    "judul": "Minimal S1/D4",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "tendik",
    "judul": "Tenaga Kependidikan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_1",
    "judul": "ASN Pensiun Tahun ke-1",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_2",
    "judul": "ASN Pensiun Tahun ke-2",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_3",
    "judul": "ASN Pensiun Tahun ke-3",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_4",
    "judul": "ASN Pensiun Tahun ke-4",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pensiun_5",
    "judul": "ASN Pensiun Tahun ke-5",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": [
   "npsn",
   "tahun",
   "pns",
   "pppk",
   "pppk_paruh",
   "honorer",
   "guru_kelas",
   "guru_pai",
   "guru_pjok",
   "guru_lain",
   "sertifikat",
   "s1",
   "tendik"
  ]
 },
 "ruang": {
  "tab": "Ruang",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Jumlah ruang menurut tingkat kerusakan.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "kelas__baik",
    "judul": "Ruang kelas Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kelas__rusak_ringan",
    "judul": "Ruang kelas Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kelas__rusak_sedang",
    "judul": "Ruang kelas Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kelas__rusak_berat",
    "judul": "Ruang kelas Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__baik",
    "judul": "Perpustakaan Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rusak_ringan",
    "judul": "Perpustakaan Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rusak_sedang",
    "judul": "Perpustakaan Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rusak_berat",
    "judul": "Perpustakaan Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__baik",
    "judul": "Ruang guru Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__rusak_ringan",
    "judul": "Ruang guru Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__rusak_sedang",
    "judul": "Ruang guru Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "guru__rusak_berat",
    "judul": "Ruang guru Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__baik",
    "judul": "Ruang kepala sekolah Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__rusak_ringan",
    "judul": "Ruang kepala sekolah Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__rusak_sedang",
    "judul": "Ruang kepala sekolah Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "kepsek__rusak_berat",
    "judul": "Ruang kepala sekolah Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__baik",
    "judul": "UKS Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__rusak_ringan",
    "judul": "UKS Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__rusak_sedang",
    "judul": "UKS Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "uks__rusak_berat",
    "judul": "UKS Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__baik",
    "judul": "Toilet murid laki-laki Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__rusak_ringan",
    "judul": "Toilet murid laki-laki Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__rusak_sedang",
    "judul": "Toilet murid laki-laki Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_l__rusak_berat",
    "judul": "Toilet murid laki-laki Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__baik",
    "judul": "Toilet murid perempuan Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__rusak_ringan",
    "judul": "Toilet murid perempuan Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__rusak_sedang",
    "judul": "Toilet murid perempuan Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_p__rusak_berat",
    "judul": "Toilet murid perempuan Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__baik",
    "judul": "Toilet guru Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__rusak_ringan",
    "judul": "Toilet guru Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__rusak_sedang",
    "judul": "Toilet guru Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "toilet_guru__rusak_berat",
    "judul": "Toilet guru Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__baik",
    "judul": "Tempat ibadah Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__rusak_ringan",
    "judul": "Tempat ibadah Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__rusak_sedang",
    "judul": "Tempat ibadah Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ibadah__rusak_berat",
    "judul": "Tempat ibadah Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__baik",
    "judul": "Lab komputer Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__rusak_ringan",
    "judul": "Lab komputer Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__rusak_sedang",
    "judul": "Lab komputer Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lab_komputer__rusak_berat",
    "judul": "Lab komputer Rusak berat",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__baik",
    "judul": "Rumah dinas Baik",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__rusak_ringan",
    "judul": "Rumah dinas Rusak ringan",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__rusak_sedang",
    "judul": "Rumah dinas Rusak sedang",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "rumah_dinas__rusak_berat",
    "judul": "Rumah dinas Rusak berat",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": "*"
 },
 "fasilitas": {
  "tab": "Fasilitas",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Lahan, listrik, internet, air, dan perangkat.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "lahan",
    "judul": "Status Lahan",
    "t": "pilihan",
    "pilihan": [
     "Bersertifikat",
     "Belum bersertifikat",
     "Pinjam/sengketa"
    ],
    "bawaan": "Belum bersertifikat"
   },
   {
    "k": "luas_lahan",
    "judul": "Luas Lahan (m2)",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "listrik",
    "judul": "Listrik",
    "t": "pilihan",
    "pilihan": [
     "PLN",
     "Non-PLN",
     "Tidak ada"
    ],
    "bawaan": "PLN"
   },
   {
    "k": "internet",
    "judul": "Internet",
    "t": "pilihan",
    "pilihan": [
     "Baik",
     "Lemah",
     "Tidak ada"
    ],
    "bawaan": "Tidak ada"
   },
   {
    "k": "air",
    "judul": "Air Bersih",
    "t": "pilihan",
    "pilihan": [
     "Layak",
     "Tidak layak",
     "Tidak ada"
    ],
    "bawaan": "Layak"
   },
   {
    "k": "meja_kursi",
    "judul": "Meja Kursi Murid Layak (set)",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "laptop",
    "judul": "Laptop/Chromebook",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "papan_digital",
    "judul": "Papan Interaktif Digital",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "akses_difabel",
    "judul": "Akses Difabel",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Tidak"
   },
   {
    "k": "cuci_tangan",
    "judul": "Sarana Cuci Tangan",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Ya"
   }
  ],
  "publik": [
   "npsn",
   "tahun",
   "listrik",
   "internet",
   "air",
   "laptop",
   "papan_digital",
   "akses_difabel",
   "cuci_tangan"
  ]
 },
 "mutu": {
  "tab": "Mutu",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Skor Rapor Pendidikan 0 sampai 100. Kosongkan bila sekolah tidak memiliki skor.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "literasi",
    "judul": "Literasi",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "numerasi",
    "judul": "Numerasi",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "karakter",
    "judul": "Karakter",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "iklim_aman",
    "judul": "Iklim Keamanan",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "kebinekaan",
    "judul": "Iklim Kebinekaan",
    "t": "desimal",
    "min": 0,
    "maks": 100
   },
   {
    "k": "kualitas_ajar",
    "judul": "Kualitas Pembelajaran",
    "t": "desimal",
    "min": 0,
    "maks": 100
   }
  ],
  "publik": "mutu"
 },
 "bos": {
  "tab": "BOS",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun"
  ],
  "ket": "Penyaluran, realisasi, tanggal laporan, dan rincian komponen dalam rupiah penuh.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun anggaran"
   },
   {
    "k": "alokasi",
    "judul": "Alokasi",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "terima_t1",
    "judul": "Terima Tahap 1",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "terima_t2",
    "judul": "Terima Tahap 2",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "realisasi_t1",
    "judul": "Realisasi Tahap 1",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "realisasi_t2",
    "judul": "Realisasi Tahap 2",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "lapor_t1",
    "judul": "Tanggal Lapor Tahap 1",
    "t": "tanggal"
   },
   {
    "k": "lapor_akhir",
    "judul": "Tanggal Lapor Akhir",
    "t": "tanggal"
   },
   {
    "k": "murid_baru__rencana",
    "judul": "Rencana Penerimaan murid baru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "murid_baru__realisasi",
    "judul": "Realisasi Penerimaan murid baru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__rencana",
    "judul": "Rencana Perpustakaan dan buku",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "perpustakaan__realisasi",
    "judul": "Realisasi Perpustakaan dan buku",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pembelajaran__rencana",
    "judul": "Rencana Pembelajaran dan ekstrakurikuler",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "pembelajaran__realisasi",
    "judul": "Realisasi Pembelajaran dan ekstrakurikuler",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "asesmen__rencana",
    "judul": "Rencana Asesmen dan evaluasi",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "asesmen__realisasi",
    "judul": "Realisasi Asesmen dan evaluasi",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "administrasi__rencana",
    "judul": "Rencana Administrasi kegiatan sekolah",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "administrasi__realisasi",
    "judul": "Realisasi Administrasi kegiatan sekolah",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "profesi__rencana",
    "judul": "Rencana Pengembangan profesi guru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "profesi__realisasi",
    "judul": "Realisasi Pengembangan profesi guru",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "daya_jasa__rencana",
    "judul": "Rencana Langganan daya dan jasa",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "daya_jasa__realisasi",
    "judul": "Realisasi Langganan daya dan jasa",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "sarpras__rencana",
    "judul": "Rencana Pemeliharaan sarpras",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "sarpras__realisasi",
    "judul": "Realisasi Pemeliharaan sarpras",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "multimedia__rencana",
    "judul": "Rencana Alat multimedia pembelajaran",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "multimedia__realisasi",
    "judul": "Realisasi Alat multimedia pembelajaran",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "honor__rencana",
    "judul": "Rencana Pembayaran honor",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "honor__realisasi",
    "judul": "Realisasi Pembayaran honor",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": [
   "npsn",
   "tahun",
   "alokasi",
   "terima_t1",
   "terima_t2",
   "realisasi_t1",
   "realisasi_t2"
  ]
 },
 "penduduk": {
  "tab": "Penduduk",
  "jenis": "data",
  "kunci": [
   "kecamatan",
   "tahun"
  ],
  "ket": "Per kecamatan. Sumber: Disdukcapil atau BPS.",
  "kolom": [
   {
    "k": "kecamatan",
    "judul": "Kecamatan",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "usia_5",
    "judul": "Usia 5",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "usia_6",
    "judul": "Usia 6",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "usia_7_12",
    "judul": "Usia 7-12",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "ats_7_12",
    "judul": "Anak Tidak Sekolah 7-12",
    "t": "bulat",
    "min": 0
   }
  ],
  "publik": "*"
 },
 "program": {
  "tab": "Program",
  "jenis": "data",
  "kunci": [
   "npsn",
   "tahun",
   "nama"
  ],
  "ket": "Paket rehabilitasi, ruang kelas baru, sanitasi, dan bantuan lain.",
  "kolom": [
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks",
    "wajib": true,
    "ket": "8 angka, sesuai Dapodik"
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun anggaran"
   },
   {
    "k": "nama",
    "judul": "Nama Paket",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "jenis",
    "judul": "Jenis",
    "t": "pilihan",
    "pilihan": [
     "Rehabilitasi ruang kelas",
     "Ruang kelas baru",
     "Toilet dan sanitasi",
     "Perpustakaan",
     "Peralatan TIK",
     "Lainnya"
    ],
    "bawaan": "Lainnya"
   },
   {
    "k": "sumber",
    "judul": "Sumber Dana",
    "t": "pilihan",
    "pilihan": [
     "APBD",
     "DAK Fisik",
     "APBN",
     "CSR/Lainnya"
    ],
    "bawaan": "APBD"
   },
   {
    "k": "pagu",
    "judul": "Pagu",
    "t": "bulat",
    "min": 0
   },
   {
    "k": "fisik",
    "judul": "Progres Fisik (%)",
    "t": "bulat",
    "min": 0,
    "maks": 100
   },
   {
    "k": "keuangan",
    "judul": "Progres Keuangan (%)",
    "t": "bulat",
    "min": 0,
    "maks": 100
   },
   {
    "k": "mulai",
    "judul": "Mulai",
    "t": "tanggal",
    "wajib": true
   },
   {
    "k": "selesai",
    "judul": "Selesai",
    "t": "tanggal",
    "wajib": true
   },
   {
    "k": "keterangan",
    "judul": "Keterangan",
    "t": "teks"
   }
  ],
  "publik": null
 },
 "target": {
  "tab": "Target",
  "jenis": "data",
  "kunci": [
   "kode",
   "tahun"
  ],
  "ket": "Target Renstra/RPJMD per indikator per tahun.",
  "kolom": [
   {
    "k": "kode",
    "judul": "Kode Indikator",
    "t": "pilihan",
    "pilihan": [
     "aps",
     "kelas_layak",
     "sertifikat",
     "literasi",
     "numerasi",
     "serapan",
     "patuh_bos",
     "akreditasi"
    ],
    "wajib": true
   },
   {
    "k": "tahun",
    "judul": "Tahun",
    "t": "bulat",
    "min": 2010,
    "wajib": true,
    "maks": 2100,
    "ket": "Tahun awal tahun ajaran. 2026/2027 ditulis 2026"
   },
   {
    "k": "nilai",
    "judul": "Target",
    "t": "desimal",
    "wajib": true,
    "min": 0,
    "maks": 100
   }
  ],
  "publik": null
 },
 "pengumuman": {
  "tab": "Pengumuman",
  "jenis": "data",
  "kunci": [
   "kode"
  ],
  "ket": "Tampil di portal publik bila Terbit = Ya.",
  "kolom": [
   {
    "k": "kode",
    "judul": "Kode",
    "t": "teks",
    "wajib": true,
    "ket": "Huruf kecil dan tanda hubung, misalnya jadwal-spmb-2027"
   },
   {
    "k": "tanggal",
    "judul": "Tanggal",
    "t": "tanggal",
    "wajib": true
   },
   {
    "k": "kategori",
    "judul": "Kategori",
    "t": "pilihan",
    "pilihan": [
     "Informasi",
     "Edaran",
     "Jadwal",
     "Data"
    ],
    "bawaan": "Informasi"
   },
   {
    "k": "judul",
    "judul": "Judul",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "ringkasan",
    "judul": "Ringkasan",
    "t": "teks"
   },
   {
    "k": "isi",
    "judul": "Isi",
    "t": "teks",
    "wajib": true,
    "ket": "Pisahkan paragraf dengan baris kosong (Alt+Enter dua kali)"
   },
   {
    "k": "tautan",
    "judul": "Tautan Lampiran",
    "t": "teks",
    "ket": "https://..."
   },
   {
    "k": "terbit",
    "judul": "Terbit",
    "t": "pilihan",
    "pilihan": [
     "Ya",
     "Tidak"
    ],
    "bawaan": "Ya"
   }
  ],
  "publik": "pengumuman"
 },
 "pengaturan": {
  "tab": "Pengaturan",
  "jenis": "sistem",
  "kunci": [
   "kunci"
  ],
  "ket": "Identitas dinas dan ambang penilaian.",
  "kolom": [
   {
    "k": "kunci",
    "judul": "Kunci",
    "t": "teks",
    "wajib": true
   },
   {
    "k": "nilai",
    "judul": "Nilai",
    "t": "teks"
   },
   {
    "k": "keterangan",
    "judul": "Keterangan",
    "t": "teks"
   }
  ],
  "publik": [
   "kunci",
   "nilai"
  ]
 },
 "tindak_lanjut": {
  "tab": "Tindak Lanjut",
  "jenis": "sistem",
  "kunci": [
   "id"
  ],
  "ket": "Diisi dari dashboard. Boleh dibaca di sini, sebaiknya tidak diubah manual.",
  "kolom": [
   {
    "k": "id",
    "judul": "ID",
    "t": "teks"
   },
   {
    "k": "judul",
    "judul": "Judul",
    "t": "teks"
   },
   {
    "k": "bidang",
    "judul": "Bidang",
    "t": "teks"
   },
   {
    "k": "prioritas",
    "judul": "Prioritas",
    "t": "teks"
   },
   {
    "k": "status",
    "judul": "Status",
    "t": "teks"
   },
   {
    "k": "penanggung",
    "judul": "Penanggung Jawab",
    "t": "teks"
   },
   {
    "k": "tenggat",
    "judul": "Tenggat",
    "t": "teks"
   },
   {
    "k": "uraian",
    "judul": "Uraian",
    "t": "teks"
   },
   {
    "k": "npsn",
    "judul": "NPSN",
    "t": "teks"
   },
   {
    "k": "kecamatan",
    "judul": "Kecamatan",
    "t": "teks"
   },
   {
    "k": "dibuat_oleh",
    "judul": "Dibuat Oleh",
    "t": "teks"
   },
   {
    "k": "dibuat_pada",
    "judul": "Dibuat Pada",
    "t": "teks"
   },
   {
    "k": "selesai_pada",
    "judul": "Selesai Pada",
    "t": "teks"
   },
   {
    "k": "catatan",
    "judul": "Catatan (JSON)",
    "t": "teks"
   }
  ],
  "publik": null
 },
 "pengguna": {
  "tab": "Pengguna",
  "jenis": "rahasia",
  "kunci": [
   "username"
  ],
  "ket": "Kelola lewat menu Papan Data SD > Pengguna. Jangan mengetik sandi di sini.",
  "kolom": [
   {
    "k": "username",
    "judul": "Username",
    "t": "teks"
   },
   {
    "k": "nama",
    "judul": "Nama",
    "t": "teks"
   },
   {
    "k": "peran",
    "judul": "Peran",
    "t": "teks"
   },
   {
    "k": "sandi",
    "judul": "Sandi (teracak)",
    "t": "teks"
   },
   {
    "k": "wajib_ganti",
    "judul": "Wajib Ganti",
    "t": "teks"
   },
   {
    "k": "aktif",
    "judul": "Aktif",
    "t": "teks"
   },
   {
    "k": "masuk_akhir",
    "judul": "Masuk Terakhir",
    "t": "teks"
   },
   {
    "k": "lingkup",
    "judul": "Lingkup Tugas",
    "t": "teks"
   },
   {
    "k": "wilayah",
    "judul": "Wilayah Binaan",
    "t": "teks"
   }
  ],
  "publik": null
 },
 "catatan": {
  "tab": "Log",
  "jenis": "rahasia",
  "kunci": [
   "pada"
  ],
  "ket": "Jejak aktivitas. Terisi otomatis.",
  "kolom": [
   {
    "k": "pada",
    "judul": "Waktu",
    "t": "teks"
   },
   {
    "k": "oleh",
    "judul": "Pengguna",
    "t": "teks"
   },
   {
    "k": "aksi",
    "judul": "Aksi",
    "t": "teks"
   },
   {
    "k": "rincian",
    "judul": "Rincian",
    "t": "teks"
   }
  ],
  "publik": null
 }
};

const PILIHAN_TL = {
 "bidang": [
  "Kelembagaan",
  "Murid",
  "Guru",
  "Sarpras",
  "BOS",
  "Mutu",
  "Data"
 ],
 "prioritas": [
  "Tinggi",
  "Sedang",
  "Rendah"
 ],
 "status": [
  "Baru",
  "Dikerjakan",
  "Tertunda",
  "Selesai"
 ]
};

const PENGATURAN_BAWAAN = [
 [
  "profil.nama_daerah",
  "Kabupaten Contoh",
  ""
 ],
 [
  "profil.nama_dinas",
  "Dinas Pendidikan Kabupaten Contoh",
  ""
 ],
 [
  "profil.nama_bidang",
  "Bidang Pembinaan Sekolah Dasar",
  ""
 ],
 [
  "profil.nama_portal",
  "Papan Data SD",
  ""
 ],
 [
  "profil.alamat",
  "Alamat kantor dinas belum diisi",
  ""
 ],
 [
  "profil.kontak",
  "Kontak belum diisi",
  ""
 ],
 [
  "profil.ibu_kota",
  "Contoh",
  ""
 ],
 [
  "profil.nama_kadis",
  "Nama Kepala Dinas",
  ""
 ],
 [
  "profil.nip_kadis",
  "",
  ""
 ],
 [
  "profil.nama_kabid",
  "Nama Kepala Bidang",
  ""
 ],
 [
  "profil.nip_kabid",
  "",
  ""
 ],
 [
  "profil.mutu_publik",
  "Tidak",
  ""
 ],
 [
  "profil.bos_publik",
  "Ya",
  ""
 ],
 [
  "profil.tautan_spreadsheet",
  "",
  ""
 ],
 [
  "profil.simulasi",
  "Tidak",
  ""
 ],
 [
  "acuan.murid_per_rombel",
  "28",
  "Murid maksimal per rombel (murid). Kepmendikdasmen 14/2026, Tabel 1 (kondisi normal)"
 ],
 [
  "acuan.rombel_maks",
  "24",
  "Rombel maksimal per SD (rombel). Kepmendikdasmen 14/2026, Tabel 2 (kondisi normal)"
 ],
 [
  "acuan.sekolah_kecil",
  "60",
  "Batas sekolah kecil (murid). Asumsi dinas, sesuaikan dengan kebijakan daerah"
 ],
 [
  "acuan.jp_pai",
  "4",
  "Beban PAI per rombel (JP/minggu). Asumsi dinas, sesuaikan dengan struktur kurikulum"
 ],
 [
  "acuan.jp_pjok",
  "4",
  "Beban PJOK per rombel (JP/minggu). Asumsi dinas, sesuaikan dengan struktur kurikulum"
 ],
 [
  "acuan.jp_wajib",
  "24",
  "Beban mengajar minimal guru (JP/minggu). PP 74/2008 jo. PP 19/2017 (24 jam tatap muka), cocokkan dengan aturan terbaru"
 ],
 [
  "acuan.toilet_l",
  "60",
  "Murid laki-laki per toilet layak (murid). Permendiknas 24/2007, dipakai sebagai acuan praktis"
 ],
 [
  "acuan.toilet_p",
  "50",
  "Murid perempuan per toilet layak (murid). Permendiknas 24/2007, dipakai sebagai acuan praktis"
 ],
 [
  "acuan.biaya_rb",
  "185000000",
  "Biaya rehabilitasi per ruang rusak berat (Rp). Asumsi dinas, ganti dengan standar harga daerah"
 ],
 [
  "acuan.biaya_rs",
  "105000000",
  "Biaya rehabilitasi per ruang rusak sedang (Rp). Asumsi dinas, ganti dengan standar harga daerah"
 ],
 [
  "acuan.biaya_rkb",
  "265000000",
  "Biaya per ruang kelas baru (Rp). Asumsi dinas, ganti dengan standar harga daerah"
 ],
 [
  "acuan.bos_buku_min",
  "10",
  "Porsi minimal penyediaan buku (%). Permendikdasmen 8/2026 Pasal 42 ayat (2)"
 ],
 [
  "acuan.bos_sarpras_maks",
  "20",
  "Porsi maksimal pemeliharaan sarpras (%). Permendikdasmen 8/2026 Pasal 42 ayat (3)"
 ],
 [
  "acuan.bos_honor_negeri",
  "20",
  "Porsi maksimal honor, sekolah negeri (%). Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf a"
 ],
 [
  "acuan.bos_honor_swasta",
  "40",
  "Porsi maksimal honor, sekolah masyarakat (%). Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf b"
 ],
 [
  "acuan.bos_serap_t1",
  "50",
  "Realisasi tahap I minimal untuk syarat tahap II (%). Permendikdasmen 8/2026 Pasal 58 ayat (2)"
 ],
 [
  "acuan.mutu_baik",
  "70",
  "Skor literasi/numerasi kategori baik (skor). Ambang kerja dinas, cocokkan dengan Rapor Pendidikan"
 ],
 [
  "acuan.mutu_kurang",
  "40",
  "Skor literasi/numerasi kategori kurang (di bawah) (skor). Ambang kerja dinas, cocokkan dengan Rapor Pendidikan"
 ],
 [
  "acuan.jarak_gabung",
  "3",
  "Jarak maksimal antarsekolah untuk kajian penggabungan (km). Asumsi dinas, jarak garis lurus"
 ]
];

// ---- Aturan validasi, salinan dari situs/assets/js/inti/validasi.js ----
// Aturan isian data. Satu sumber untuk layar input, unggah Excel, dan Apps Script:
// `npm run skema-gs` menyalin berkas ini apa adanya (tanpa kata export) ke Skema.gs.
// Karena itu ditulis tanpa import dan tanpa fitur yang tidak ada di Apps Script.

function rapiTeks(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }

// Angka boleh angka atau teks gaya Indonesia: 1.234.567 atau 12,5 atau Rp 1.000.
function bacaAngka(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).trim().replace(/^Rp\s*/i, '').replace(/\s/g, '');
  if (s === '') return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

function duaDigit(n) { return (n < 10 ? '0' : '') + n; }
function isoTanggal(d) { return d.getFullYear() + '-' + duaDigit(d.getMonth() + 1) + '-' + duaDigit(d.getDate()); }

// Mengubah isi sel mentah menjadi nilai baku menurut jenis kolom.
// Hasil null berarti kosong. Hasil NaN berarti tidak terbaca (dilaporkan oleh periksaBaris).
function nilaiSel(v, k) {
  if (v === null || v === undefined) v = '';
  if (k.t === 'bulat' || k.t === 'desimal') return v === '' ? null : bacaAngka(v);
  if (k.t === 'tanggal') {
    if (v === '') return '';
    if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? 'tidak sah' : isoTanggal(v);
    // Excel menyimpan tanggal sebagai nomor hari sejak 30 Desember 1899.
    if (typeof v === 'number') return v > 20000 && v < 80000 ? isoTanggal(new Date(Math.round((v - 25569) * 86400000) + new Date().getTimezoneOffset() * 60000)) : 'tidak sah';
    let s = String(v).trim();
    const m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (m) s = m[3] + '-' + duaDigit(Number(m[2])) + '-' + duaDigit(Number(m[1]));
    const t = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!t) return s;
    const d = new Date(Number(t[1]), Number(t[2]) - 1, Number(t[3]));
    return d.getMonth() === Number(t[2]) - 1 && d.getDate() === Number(t[3]) ? s : 'tidak sah';
  }
  let s = String(v).trim();
  if (k.k === 'npsn' && /^\d{1,8}$/.test(s)) s = ('00000000' + s).slice(-8);
  if (k.t === 'pilihan') {
    if (s === '') return k.bawaan || '';
    for (let i = 0; i < k.pilihan.length; i += 1) if (rapiTeks(k.pilihan[i]) === rapiTeks(s)) return k.pilihan[i];
  }
  return s;
}

function bakukanBaris(s, mentah) {
  const o = {};
  s.kolom.forEach(function (k) { o[k.k] = nilaiSel(mentah[k.k], k); });
  return o;
}

function kunciBaris(s, o) {
  return s.kunci.map(function (k) { return rapiTeks(o[k]); }).join('|');
}

// rujukan: { npsn: {npsn: true}, kecamatan: {nama: true} } atau null untuk melewati cek rujukan.
function periksaBaris(nama, s, o, rujukan) {
  const g = [];
  s.kolom.forEach(function (k) {
    const v = o[k.k];
    const kosong = v === '' || v === null || v === undefined;
    if (k.wajib && kosong) g.push(k.judul + ' wajib diisi');
    if (kosong) return;
    if (typeof v === 'number' && isNaN(v)) { g.push(k.judul + ' bukan angka'); return; }
    if (k.t === 'bulat' && Math.floor(v) !== v) g.push(k.judul + ' harus bilangan bulat');
    if (k.min !== undefined && typeof v === 'number' && v < k.min) g.push(k.judul + ' minimal ' + k.min);
    if (k.maks !== undefined && typeof v === 'number' && v > k.maks) g.push(k.judul + ' maksimal ' + k.maks);
    if (k.t === 'pilihan' && k.pilihan.indexOf(v) < 0) g.push(k.judul + ' harus salah satu dari: ' + k.pilihan.join(', '));
    if (k.t === 'tanggal' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) g.push(k.judul + ' bukan tanggal yang sah (contoh 31/07/2026)');
    if (k.t === 'teks' && String(v).length > 5000) g.push(k.judul + ' terlalu panjang');
  });
  if (o.npsn !== undefined && o.npsn !== '' && !/^\d{8}$/.test(o.npsn)) g.push('NPSN harus 8 angka');
  else if (rujukan && o.npsn !== undefined && nama !== 'sekolah' && !rujukan.npsn[o.npsn]) g.push('NPSN ' + o.npsn + ' belum terdaftar di tab Sekolah');
  if (rujukan && o.kecamatan !== undefined && o.kecamatan !== '' && !rujukan.kecamatan[o.kecamatan]) g.push('Kecamatan "' + o.kecamatan + '" belum terdaftar');
  if (g.length) return g;
  if (nama === 'guru') {
    const a = o.pns + o.pppk + o.pppk_paruh + o.honorer, c = o.guru_kelas + o.guru_pai + o.guru_pjok + o.guru_lain;
    if (a !== c) g.push('Jumlah guru menurut status (' + a + ') berbeda dengan menurut tugas (' + c + ')');
    if (o.sertifikat > a) g.push('Guru bersertifikat melebihi jumlah guru');
    if (o.s1 > a) g.push('Guru S1/D4 melebihi jumlah guru');
  }
  if (nama === 'khusus' && o.lanjut_smp > o.lulus) g.push('Lanjut SMP/MTs melebihi jumlah lulus');
  if (nama === 'bos' && o.realisasi_t1 + o.realisasi_t2 > o.terima_t1 + o.terima_t2) g.push('Realisasi melebihi dana yang diterima');
  if (nama === 'penduduk' && o.ats_7_12 > o.usia_7_12) g.push('Anak tidak sekolah melebihi penduduk usia 7-12');
  if (nama === 'program' && o.mulai && o.selesai && o.mulai > o.selesai) g.push('Tanggal selesai mendahului tanggal mulai');
  return g;
}

// ---- Lingkup tugas akun, salinan dari situs/assets/js/inti/lingkup.js ----
// Lingkup tugas akun penanggung jawab (PJ): data apa yang boleh dilihat dan diisi.
// Satu sumber untuk situs dan Apps Script: `npm run skema-gs` menyalin berkas ini apa adanya
// (tanpa kata export) ke Skema.gs. Karena itu ditulis tanpa import, seperti validasi.js.
//
// Server menyaring data sebelum dikirim, jadi pembatasan ini tidak bergantung pada situs.
// Situs memakai aturan yang sama untuk menyusun menu dan halaman.

// tabel    tab data yang terlihat selain TABEL_DASAR ('*' = semua tab)
// tulis    tab yang boleh diisi lewat Input data
// bidang   bidang tindak lanjut yang terlihat (selain yang penanggung jawabnya lingkup ini)
// halaman  kunci menu dashboard yang terbuka; simulasi dan laporan: subhalaman yang terbuka
// awal     halaman pertama setelah masuk
var LINGKUP = {
  'Seksi GTK': {
    tabel: ['guru'], tulis: ['guru'], bidang: ['Guru'],
    halaman: ['guru', 'sekolah', 'simulasi', 'tindak', 'laporan', 'input', 'kualitas'], simulasi: ['guru'], laporan: ['guru'], awal: 'dasbor/guru/',
  },
  'Seksi Sarpras SD': {
    tabel: ['ruang', 'fasilitas', 'program'], tulis: ['ruang', 'fasilitas', 'program'], bidang: ['Sarpras'],
    halaman: ['sarpras', 'program', 'sekolah', 'simulasi', 'tindak', 'laporan', 'input', 'kualitas'], simulasi: ['rehabilitasi'], laporan: ['sarpras'], awal: 'dasbor/sarpras/',
  },
  'Tim Manajemen BOSP': {
    tabel: ['bos'], tulis: ['bos'], bidang: ['BOS'],
    halaman: ['bos', 'sekolah', 'tindak', 'laporan', 'input', 'kualitas'], simulasi: [], laporan: ['bos'], awal: 'dasbor/bos/',
  },
  // Pengawas melihat semua bidang, tetapi hanya sekolah di wilayah binaannya (kolom Wilayah Binaan).
  'Pengawas SD': {
    tabel: '*', tulis: ['mutu'], bidang: '*',
    halaman: '*', simulasi: '*', laporan: '*', awal: 'dasbor/',
  },
};

// Selalu terkirim kepada akun berlingkup: identitas sekolah dan dasar perhitungan rasio.
var TABEL_DASAR = ['kecamatan', 'sekolah', 'murid', 'pengaturan', 'tindak_lanjut'];

function rapiLingkup(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }
function adaDi(daftar, x) { return daftar === '*' || daftar.indexOf(x) >= 0; }

// "Robatal, Omben" menjadi ['Robatal', 'Omben'].
function daftarWilayah(teks) {
  var w = Array.isArray(teks) ? teks : String(teks === null || teks === undefined ? '' : teks).split(/[,;\n]/);
  return w.map(function (x) { return String(x).trim(); }).filter(Boolean);
}

// Aturan yang berlaku untuk satu akun { peran, lingkup, wilayah }.
// null berarti tanpa batas: admin, atau akun tanpa lingkup dan tanpa wilayah.
function aturanLingkup(p) {
  if (!p || p.peran === 'admin') return null;
  var nama = String(p.lingkup || '').trim(), w = daftarWilayah(p.wilayah);
  if (!nama && !w.length) return null;
  var l = nama ? LINGKUP[nama] : null;
  // Lingkup yang tidak dikenal menutup semua tab data, bukan membukanya.
  if (nama && !l) l = { tabel: [], tulis: [], bidang: [], halaman: [], simulasi: [], laporan: [], awal: null };
  if (!l) l = { tabel: '*', tulis: '*', bidang: '*', halaman: '*', simulasi: '*', laporan: '*', awal: 'dasbor/' };
  return {
    nama: nama, dikenal: !nama || Boolean(LINGKUP[nama]),
    tabel: l.tabel, tulis: l.tulis, bidang: l.bidang, halaman: l.halaman, simulasi: l.simulasi, laporan: l.laporan, awal: l.awal,
    wilayah: w.map(rapiLingkup), wilayahTampil: w,
  };
}

function bolehTabel(a, nama) { return !a || TABEL_DASAR.indexOf(nama) >= 0 || adaDi(a.tabel, nama); }
function bolehTulis(a, nama) { return !a || adaDi(a.tulis, nama); }
// sub: nama subhalaman simulasi atau jenis laporan, bila ada.
function bolehHalaman(a, kunci, sub) {
  if (!a) return true;
  if (!adaDi(a.halaman, kunci)) return false;
  if (sub && kunci === 'simulasi') return adaDi(a.simulasi, sub);
  if (sub && kunci === 'laporan') return adaDi(a.laporan, sub);
  return true;
}

// NPSN sekolah di wilayah binaan, dari daftar objek sekolah. null bila tanpa batas wilayah.
function npsnWilayah(a, sekolah) {
  if (!a || !a.wilayah.length) return null;
  var hasil = {};
  sekolah.forEach(function (s) { if (a.wilayah.indexOf(rapiLingkup(s.kecamatan)) >= 0) hasil[String(s.npsn)] = true; });
  return hasil;
}

// Tindak lanjut terlihat bila bidangnya termasuk lingkup (atau ditugaskan ke lingkup ini)
// dan, untuk akun berwilayah, sekolah atau kecamatannya ada di wilayah binaan.
// Tindak lanjut tingkat kabupaten (tanpa sekolah dan kecamatan) terlihat oleh semua yang sebidang.
function bolehTl(a, t, npsnBoleh) {
  if (!a) return true;
  var sebidang = adaDi(a.bidang, t.bidang) || (a.nama !== '' && rapiLingkup(t.penanggung) === rapiLingkup(a.nama));
  if (!sebidang) return false;
  if (!a.wilayah.length) return true;
  if (t.npsn) return Boolean(npsnBoleh && npsnBoleh[String(t.npsn)]);
  if (t.kecamatan) return a.wilayah.indexOf(rapiLingkup(t.kecamatan)) >= 0;
  return true;
}

function keObjekLingkup(t) {
  return t.baris.map(function (b) { var o = {}; t.kolom.forEach(function (k, i) { o[k] = b[i]; }); return o; });
}

// Menyaring tabel { nama: { kolom, baris } } menurut aturan. Tab di luar lingkup tidak ikut sama sekali.
function saringLingkup(tabel, a) {
  if (!a) return tabel;
  var hasil = {}, npsnBoleh = tabel.sekolah ? npsnWilayah(a, keObjekLingkup(tabel.sekolah)) : null;
  var kecBoleh = function (k) { return !a.wilayah.length || a.wilayah.indexOf(rapiLingkup(k)) >= 0; };
  Object.keys(tabel).forEach(function (n) {
    if (!bolehTabel(a, n) || n === 'pengguna' || n === 'catatan') return;
    var t = tabel[n], baris = t.baris;
    var iN = t.kolom.indexOf('npsn'), iK = t.kolom.indexOf(n === 'kecamatan' ? 'nama' : 'kecamatan');
    if (n === 'tindak_lanjut') {
      baris = baris.filter(function (b, i) { return bolehTl(a, keObjekLingkup({ kolom: t.kolom, baris: [b] })[0], npsnBoleh); });
    } else if (a.wilayah.length) {
      if (iN >= 0) baris = baris.filter(function (b) { return Boolean(npsnBoleh && npsnBoleh[String(b[iN])]); });
      else if (iK >= 0) baris = baris.filter(function (b) { return kecBoleh(b[iK]); });
      else if (n !== 'pengaturan') baris = [];
    }
    hasil[n] = { kolom: t.kolom, baris: baris };
  });
  return hasil;
}

// Pemeriksaan satu baris kiriman Input data terhadap lingkup. Hasil '' berarti boleh.
// npsnBoleh: NPSN di wilayah binaan; npsnSemua: semua NPSN yang sudah terdaftar (null bila tidak diketahui).
function periksaLingkup(a, modul, o, npsnBoleh, npsnSemua) {
  if (!a) return '';
  if (!bolehTulis(a, modul)) return 'Akun ini tidak boleh mengisi tab tersebut';
  if (!a.wilayah.length) return '';
  var dalam = function (k) { return a.wilayah.indexOf(rapiLingkup(k)) >= 0; };
  if (modul === 'sekolah') {
    if (!dalam(o.kecamatan)) return 'Kecamatan ' + o.kecamatan + ' di luar wilayah binaan';
    if (npsnBoleh && npsnBoleh[String(o.npsn)]) return '';
    return npsnSemua && npsnSemua[String(o.npsn)] ? 'NPSN ' + o.npsn + ' terdaftar di luar wilayah binaan' : '';
  }
  if ('npsn' in o) return npsnBoleh && npsnBoleh[String(o.npsn)] ? '' : 'NPSN ' + o.npsn + ' di luar wilayah binaan';
  if (modul === 'penduduk') return dalam(o.kecamatan) ? '' : 'Kecamatan ' + o.kecamatan + ' di luar wilayah binaan';
  return 'Tab ini hanya dapat diisi akun tanpa batas wilayah';
}

// Halaman pertama setelah masuk.
function halamanAwal(p) {
  var a = aturanLingkup(p);
  if (a && a.nama) return a.awal || 'akun/';
  return p && p.peran === 'pimpinan' ? 'dasbor/pimpinan/' : 'dasbor/';
}
