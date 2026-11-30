// Ambang dan acuan penilaian. Nilai bawaan di bawah dapat diubah admin lewat
// menu Pengaturan tanpa menyentuh kode. `sumber` ditampilkan apa adanya di layar
// agar pembaca tahu angka mana yang berdasar regulasi dan mana asumsi dinas.

export const ACUAN = {
  murid_per_rombel: { nilai: 28, satuan: 'murid', label: 'Murid maksimal per rombel', kelompok: 'Murid', sumber: 'Kepmendikdasmen 14/2026, Tabel 1 (kondisi normal)' },
  rombel_maks:      { nilai: 24, satuan: 'rombel', label: 'Rombel maksimal per SD', kelompok: 'Murid', sumber: 'Kepmendikdasmen 14/2026, Tabel 2 (kondisi normal)' },
  sekolah_kecil:    { nilai: 60, satuan: 'murid', label: 'Batas sekolah kecil', kelompok: 'Murid', sumber: 'Asumsi dinas, sesuaikan dengan kebijakan daerah' },

  jp_pai:   { nilai: 4, satuan: 'JP/minggu', label: 'Beban PAI per rombel', kelompok: 'Guru', sumber: 'Asumsi dinas, sesuaikan dengan struktur kurikulum' },
  jp_pjok:  { nilai: 4, satuan: 'JP/minggu', label: 'Beban PJOK per rombel', kelompok: 'Guru', sumber: 'Asumsi dinas, sesuaikan dengan struktur kurikulum' },
  jp_wajib: { nilai: 24, satuan: 'JP/minggu', label: 'Beban mengajar minimal guru', kelompok: 'Guru', sumber: 'PP 74/2008 jo. PP 19/2017 (24 jam tatap muka), cocokkan dengan aturan terbaru' },

  toilet_l: { nilai: 60, satuan: 'murid', label: 'Murid laki-laki per toilet layak', kelompok: 'Sarpras', sumber: 'Permendiknas 24/2007, dipakai sebagai acuan praktis' },
  toilet_p: { nilai: 50, satuan: 'murid', label: 'Murid perempuan per toilet layak', kelompok: 'Sarpras', sumber: 'Permendiknas 24/2007, dipakai sebagai acuan praktis' },
  biaya_rb: { nilai: 185000000, satuan: 'Rp', label: 'Biaya rehabilitasi per ruang rusak berat', kelompok: 'Sarpras', sumber: 'Asumsi dinas, ganti dengan standar harga daerah' },
  biaya_rs: { nilai: 105000000, satuan: 'Rp', label: 'Biaya rehabilitasi per ruang rusak sedang', kelompok: 'Sarpras', sumber: 'Asumsi dinas, ganti dengan standar harga daerah' },
  biaya_rkb: { nilai: 265000000, satuan: 'Rp', label: 'Biaya per ruang kelas baru', kelompok: 'Sarpras', sumber: 'Asumsi dinas, ganti dengan standar harga daerah' },

  bos_buku_min:     { nilai: 10, satuan: '%', label: 'Porsi minimal penyediaan buku', kelompok: 'BOS', sumber: 'Permendikdasmen 8/2026 Pasal 42 ayat (2)' },
  bos_sarpras_maks: { nilai: 20, satuan: '%', label: 'Porsi maksimal pemeliharaan sarpras', kelompok: 'BOS', sumber: 'Permendikdasmen 8/2026 Pasal 42 ayat (3)' },
  bos_honor_negeri: { nilai: 20, satuan: '%', label: 'Porsi maksimal honor, sekolah negeri', kelompok: 'BOS', sumber: 'Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf a' },
  bos_honor_swasta: { nilai: 40, satuan: '%', label: 'Porsi maksimal honor, sekolah masyarakat', kelompok: 'BOS', sumber: 'Permendikdasmen 8/2026 Pasal 42 ayat (4) huruf b' },
  bos_serap_t1:     { nilai: 50, satuan: '%', label: 'Realisasi tahap I minimal untuk syarat tahap II', kelompok: 'BOS', sumber: 'Permendikdasmen 8/2026 Pasal 58 ayat (2)' },

  mutu_baik:   { nilai: 70, satuan: 'skor', label: 'Skor literasi/numerasi kategori baik', kelompok: 'Mutu', sumber: 'Ambang kerja dinas, cocokkan dengan Rapor Pendidikan' },
  mutu_kurang: { nilai: 40, satuan: 'skor', label: 'Skor literasi/numerasi kategori kurang (di bawah)', kelompok: 'Mutu', sumber: 'Ambang kerja dinas, cocokkan dengan Rapor Pendidikan' },

  jarak_gabung: { nilai: 3, satuan: 'km', label: 'Jarak maksimal antarsekolah untuk kajian penggabungan', kelompok: 'Kebijakan', sumber: 'Asumsi dinas, jarak garis lurus' },
};

// Tenggat laporan BOS tahap I (bulan-hari) dan pemotongan tahap II-nya.
export const TENGGAT_BOS = {
  batas: '07-31',
  potongan: [['08-31', 2], ['09-30', 3], ['10-25', 4]],
  gugur: '10-25',
  sumber: 'Permendikdasmen 8/2026 Pasal 56, 59, dan 60',
};

export const KOMPONEN_BOS = {
  murid_baru: 'Penerimaan murid baru',
  perpustakaan: 'Perpustakaan dan buku',
  pembelajaran: 'Pembelajaran dan ekstrakurikuler',
  asesmen: 'Asesmen dan evaluasi',
  administrasi: 'Administrasi kegiatan sekolah',
  profesi: 'Pengembangan profesi guru',
  daya_jasa: 'Langganan daya dan jasa',
  sarpras: 'Pemeliharaan sarpras',
  multimedia: 'Alat multimedia pembelajaran',
  honor: 'Pembayaran honor',
};

export const JENIS_RUANG = {
  kelas: 'Ruang kelas', perpustakaan: 'Perpustakaan', guru: 'Ruang guru', kepsek: 'Ruang kepala sekolah',
  uks: 'UKS', toilet_l: 'Toilet murid laki-laki', toilet_p: 'Toilet murid perempuan', toilet_guru: 'Toilet guru',
  ibadah: 'Tempat ibadah', lab_komputer: 'Lab komputer', rumah_dinas: 'Rumah dinas',
};
export const KONDISI = { baik: 'Baik', rusak_ringan: 'Rusak ringan', rusak_sedang: 'Rusak sedang', rusak_berat: 'Rusak berat' };

// Indikator yang punya target tahunan (Renstra/RPJMD).
export const INDIKATOR = {
  aps:         { label: 'Angka partisipasi sekolah 7–12', satuan: '%', definisi: 'Penduduk usia 7–12 tahun yang bersekolah dibagi seluruh penduduk usia 7–12 tahun.' },
  kelas_layak: { label: 'Ruang kelas layak', satuan: '%', definisi: 'Ruang kelas baik dan rusak ringan dibagi seluruh ruang kelas.' },
  sertifikat:  { label: 'Guru bersertifikat pendidik', satuan: '%', definisi: 'Guru bersertifikat pendidik dibagi seluruh guru.' },
  literasi:    { label: 'Kemampuan literasi', satuan: 'skor', definisi: 'Rata-rata skor literasi sekolah pada Rapor Pendidikan.' },
  numerasi:    { label: 'Kemampuan numerasi', satuan: 'skor', definisi: 'Rata-rata skor numerasi sekolah pada Rapor Pendidikan.' },
  serapan:     { label: 'Serapan BOS Reguler', satuan: '%', definisi: 'Realisasi belanja dibagi dana yang diterima.' },
  patuh_bos:   { label: 'Sekolah patuh komponen BOS', satuan: '%', definisi: 'Sekolah yang memenuhi batas buku, pemeliharaan, dan honor sekaligus.' },
  akreditasi:  { label: 'Sekolah terakreditasi A atau B', satuan: '%', definisi: 'Sekolah berakreditasi A atau B dibagi seluruh sekolah.' },
};

export const PROFIL_BAWAAN = {
  nama_daerah: 'Kabupaten Contoh',
  nama_dinas: 'Dinas Pendidikan Kabupaten Contoh',
  nama_bidang: 'Bidang Pembinaan Sekolah Dasar',
  nama_portal: 'Papan Data SD',
  alamat: 'Alamat kantor dinas belum diisi',
  kontak: 'Kontak belum diisi',
  ibu_kota: 'Contoh',
  nama_kadis: 'Nama Kepala Dinas', nip_kadis: '',
  nama_kabid: 'Nama Kepala Bidang', nip_kabid: '',
  mutu_publik: 'Tidak',
  bos_publik: 'Ya',
  tautan_spreadsheet: '',
  simulasi: 'Tidak',
};
