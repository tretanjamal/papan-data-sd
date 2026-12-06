// Satu definisi untuk semuanya: tab spreadsheet, validasi sel, templat Excel,
// Apps Script (lewat `npm run skema-gs`), dan pembacaan data di situs.
// Menambah kolom cukup di sini, lalu jalankan `npm run skema-gs` dan `npm run spreadsheet`.

import { JENIS_RUANG, KONDISI, KOMPONEN_BOS } from './acuan.js';

const teks = (k, judul, x = {}) => ({ k, judul, t: 'teks', ...x });
const bulat = (k, judul, x = {}) => ({ k, judul, t: 'bulat', min: 0, ...x });
const desimal = (k, judul, x = {}) => ({ k, judul, t: 'desimal', ...x });
const pilih = (k, judul, pilihan, x = {}) => ({ k, judul, t: 'pilihan', pilihan, ...x });
const tgl = (k, judul, x = {}) => ({ k, judul, t: 'tanggal', ...x });

const NPSN = teks('npsn', 'NPSN', { wajib: true, ket: '8 angka, sesuai Dapodik' });
const TAHUN = bulat('tahun', 'Tahun', { wajib: true, min: 2010, maks: 2100, ket: 'Tahun awal tahun ajaran. 2026/2027 ditulis 2026' });
const ANGGARAN = { ...TAHUN, ket: 'Tahun anggaran' };

export const SKEMA = {
  kecamatan: {
    tab: 'Kecamatan', jenis: 'data', kunci: ['kode'], ket: 'Daftar kecamatan. Isi paling awal.',
    kolom: [teks('kode', 'Kode', { wajib: true, ket: 'Kode wilayah, misalnya 01' }), teks('nama', 'Nama Kecamatan', { wajib: true })],
    publik: ['kode', 'nama'],
  },
  sekolah: {
    tab: 'Sekolah', jenis: 'data', kunci: ['npsn'], ket: 'Satu baris per sekolah. Sumber: Dapodik dan Referensi Data Kemendikdasmen.',
    kolom: [
      NPSN, teks('nama', 'Nama Sekolah', { wajib: true }), teks('kecamatan', 'Kecamatan', { wajib: true, ket: 'Harus sama dengan tab Kecamatan' }),
      teks('desa', 'Desa/Kelurahan'), teks('alamat', 'Alamat'), pilih('status', 'Status', ['Negeri', 'Swasta'], { wajib: true }),
      pilih('akreditasi', 'Akreditasi', ['A', 'B', 'C', 'TT'], { bawaan: 'TT', ket: 'TT = belum terakreditasi' }),
      pilih('kepsek', 'Kepala Sekolah', ['Definitif', 'Plt', 'Kosong'], { bawaan: 'Definitif' }),
      pilih('akses', 'Akses Jalan', ['Biasa', 'Sulit', 'Sangat sulit'], { bawaan: 'Biasa' }),
      desimal('lat', 'Lintang', { min: -11.5, maks: 6.5, ket: 'Contoh -7.123456' }), desimal('lng', 'Bujur', { min: 94, maks: 142, ket: 'Contoh 108.123456' }),
      bulat('tahun_berdiri', 'Tahun Berdiri', { min: 1850, maks: 2100 }), pilih('aktif', 'Aktif', ['Ya', 'Tidak'], { bawaan: 'Ya' }),
    ],
    publik: ['npsn', 'nama', 'kecamatan', 'desa', 'alamat', 'status', 'akreditasi', 'akses', 'lat', 'lng', 'tahun_berdiri', 'aktif'],
  },
  murid: {
    tab: 'Murid', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'Murid per kelas menurut jenis kelamin dan jumlah rombel.',
    kolom: [NPSN, TAHUN, ...[1, 2, 3, 4, 5, 6].flatMap((n) => [bulat(`k${n}_l`, `Kelas ${n} L`), bulat(`k${n}_p`, `Kelas ${n} P`), bulat(`k${n}_rombel`, `Kelas ${n} Rombel`)])],
    publik: '*',
  },
  khusus: {
    tab: 'Arus Murid', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'PIP, murid berkebutuhan khusus, mengulang, putus sekolah, mutasi, dan kelulusan.',
    kolom: [NPSN, TAHUN, bulat('pip', 'Penerima PIP'), bulat('abk', 'Murid Berkebutuhan Khusus'), bulat('mengulang', 'Mengulang'), bulat('putus', 'Putus Sekolah'), bulat('pindah_masuk', 'Pindah Masuk'), bulat('pindah_keluar', 'Pindah Keluar'), bulat('lulus', 'Lulus'), bulat('lanjut_smp', 'Lanjut SMP/MTs')],
    publik: null,
  },
  guru: {
    tab: 'Guru', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'Agregat per sekolah. Jangan menulis nama, NIP, atau NUPTK di tab ini.',
    kolom: [
      NPSN, TAHUN, bulat('pns', 'PNS'), bulat('pppk', 'PPPK'), bulat('pppk_paruh', 'PPPK Paruh Waktu'), bulat('honorer', 'Honorer/GTY'),
      bulat('guru_kelas', 'Guru Kelas'), bulat('guru_pai', 'Guru PAI'), bulat('guru_pjok', 'Guru PJOK'), bulat('guru_lain', 'Guru Lainnya'),
      bulat('sertifikat', 'Bersertifikat Pendidik'), bulat('s1', 'Minimal S1/D4'), bulat('tendik', 'Tenaga Kependidikan'),
      ...[1, 2, 3, 4, 5].map((n) => bulat(`pensiun_${n}`, `ASN Pensiun Tahun ke-${n}`)),
    ],
    publik: ['npsn', 'tahun', 'pns', 'pppk', 'pppk_paruh', 'honorer', 'guru_kelas', 'guru_pai', 'guru_pjok', 'guru_lain', 'sertifikat', 's1', 'tendik'],
  },
  ruang: {
    tab: 'Ruang', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'Jumlah ruang menurut tingkat kerusakan.',
    kolom: [NPSN, TAHUN, ...Object.entries(JENIS_RUANG).flatMap(([j, lj]) => Object.entries(KONDISI).map(([c, lc]) => bulat(`${j}__${c}`, `${lj} ${lc}`)))],
    publik: '*',
  },
  fasilitas: {
    tab: 'Fasilitas', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'Lahan, listrik, internet, air, dan perangkat.',
    kolom: [
      NPSN, TAHUN, pilih('lahan', 'Status Lahan', ['Bersertifikat', 'Belum bersertifikat', 'Pinjam/sengketa'], { bawaan: 'Belum bersertifikat' }), bulat('luas_lahan', 'Luas Lahan (m2)'),
      pilih('listrik', 'Listrik', ['PLN', 'Non-PLN', 'Tidak ada'], { bawaan: 'PLN' }), pilih('internet', 'Internet', ['Baik', 'Lemah', 'Tidak ada'], { bawaan: 'Tidak ada' }),
      pilih('air', 'Air Bersih', ['Layak', 'Tidak layak', 'Tidak ada'], { bawaan: 'Layak' }), bulat('meja_kursi', 'Meja Kursi Murid Layak (set)'),
      bulat('laptop', 'Laptop/Chromebook'), bulat('papan_digital', 'Papan Interaktif Digital'), pilih('akses_difabel', 'Akses Difabel', ['Ya', 'Tidak'], { bawaan: 'Tidak' }), pilih('cuci_tangan', 'Sarana Cuci Tangan', ['Ya', 'Tidak'], { bawaan: 'Ya' }),
    ],
    publik: ['npsn', 'tahun', 'listrik', 'internet', 'air', 'laptop', 'papan_digital', 'akses_difabel', 'cuci_tangan'],
  },
  mutu: {
    tab: 'Mutu', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'Skor Rapor Pendidikan 0 sampai 100. Kosongkan bila sekolah tidak memiliki skor.',
    kolom: [NPSN, TAHUN, ...[['literasi', 'Literasi'], ['numerasi', 'Numerasi'], ['karakter', 'Karakter'], ['iklim_aman', 'Iklim Keamanan'], ['kebinekaan', 'Iklim Kebinekaan'], ['kualitas_ajar', 'Kualitas Pembelajaran']].map(([k, l]) => desimal(k, l, { min: 0, maks: 100 }))],
    publik: 'mutu', // hanya bila Pengaturan "mutu_publik" = Ya
  },
  bos: {
    tab: 'BOS', jenis: 'data', kunci: ['npsn', 'tahun'], ket: 'Penyaluran, realisasi, tanggal laporan, dan rincian komponen dalam rupiah penuh.',
    kolom: [
      NPSN, ANGGARAN, bulat('alokasi', 'Alokasi'), bulat('terima_t1', 'Terima Tahap 1'), bulat('terima_t2', 'Terima Tahap 2'),
      bulat('realisasi_t1', 'Realisasi Tahap 1'), bulat('realisasi_t2', 'Realisasi Tahap 2'), tgl('lapor_t1', 'Tanggal Lapor Tahap 1'), tgl('lapor_akhir', 'Tanggal Lapor Akhir'),
      ...Object.entries(KOMPONEN_BOS).flatMap(([k, l]) => [bulat(`${k}__rencana`, `Rencana ${l}`), bulat(`${k}__realisasi`, `Realisasi ${l}`)]),
    ],
    publik: ['npsn', 'tahun', 'alokasi', 'terima_t1', 'terima_t2', 'realisasi_t1', 'realisasi_t2'], // hanya bila Pengaturan "bos_publik" = Ya
  },
  penduduk: {
    tab: 'Penduduk', jenis: 'data', kunci: ['kecamatan', 'tahun'], ket: 'Per kecamatan. Sumber: Disdukcapil atau BPS.',
    kolom: [teks('kecamatan', 'Kecamatan', { wajib: true }), TAHUN, bulat('usia_5', 'Usia 5'), bulat('usia_6', 'Usia 6'), bulat('usia_7_12', 'Usia 7-12'), bulat('ats_7_12', 'Anak Tidak Sekolah 7-12')],
    publik: '*',
  },
  program: {
    tab: 'Program', jenis: 'data', kunci: ['npsn', 'tahun', 'nama'], ket: 'Paket rehabilitasi, ruang kelas baru, sanitasi, dan bantuan lain.',
    kolom: [
      NPSN, ANGGARAN, teks('nama', 'Nama Paket', { wajib: true }), pilih('jenis', 'Jenis', ['Rehabilitasi ruang kelas', 'Ruang kelas baru', 'Toilet dan sanitasi', 'Perpustakaan', 'Peralatan TIK', 'Lainnya'], { bawaan: 'Lainnya' }),
      pilih('sumber', 'Sumber Dana', ['APBD', 'DAK Fisik', 'APBN', 'CSR/Lainnya'], { bawaan: 'APBD' }), bulat('pagu', 'Pagu'), bulat('fisik', 'Progres Fisik (%)', { maks: 100 }), bulat('keuangan', 'Progres Keuangan (%)', { maks: 100 }),
      tgl('mulai', 'Mulai', { wajib: true }), tgl('selesai', 'Selesai', { wajib: true }), teks('keterangan', 'Keterangan'),
    ],
    publik: null,
  },
  target: {
    tab: 'Target', jenis: 'data', kunci: ['kode', 'tahun'], ket: 'Target Renstra/RPJMD per indikator per tahun.',
    kolom: [pilih('kode', 'Kode Indikator', ['aps', 'kelas_layak', 'sertifikat', 'literasi', 'numerasi', 'serapan', 'patuh_bos', 'akreditasi'], { wajib: true }), TAHUN, desimal('nilai', 'Target', { wajib: true, min: 0, maks: 100 })],
    publik: null,
  },
  pengumuman: {
    tab: 'Pengumuman', jenis: 'data', kunci: ['kode'], ket: 'Tampil di portal publik bila Terbit = Ya.',
    kolom: [
      teks('kode', 'Kode', { wajib: true, ket: 'Huruf kecil dan tanda hubung, misalnya jadwal-spmb-2027' }), tgl('tanggal', 'Tanggal', { wajib: true }), pilih('kategori', 'Kategori', ['Informasi', 'Edaran', 'Jadwal', 'Data'], { bawaan: 'Informasi' }),
      teks('judul', 'Judul', { wajib: true }), teks('ringkasan', 'Ringkasan'), teks('isi', 'Isi', { wajib: true, ket: 'Pisahkan paragraf dengan baris kosong (Alt+Enter dua kali)' }), teks('tautan', 'Tautan Lampiran', { ket: 'https://...' }), pilih('terbit', 'Terbit', ['Ya', 'Tidak'], { bawaan: 'Ya' }),
    ],
    publik: 'pengumuman', // hanya baris Terbit = Ya
  },
  pengaturan: {
    tab: 'Pengaturan', jenis: 'sistem', kunci: ['kunci'], ket: 'Identitas dinas dan ambang penilaian.',
    kolom: [teks('kunci', 'Kunci', { wajib: true }), teks('nilai', 'Nilai'), teks('keterangan', 'Keterangan')],
    publik: ['kunci', 'nilai'],
  },
  tindak_lanjut: {
    tab: 'Tindak Lanjut', jenis: 'sistem', kunci: ['id'], ket: 'Diisi dari dashboard. Boleh dibaca di sini, sebaiknya tidak diubah manual.',
    kolom: ['id', 'judul', 'bidang', 'prioritas', 'status', 'penanggung', 'tenggat', 'uraian', 'npsn', 'kecamatan', 'dibuat_oleh', 'dibuat_pada', 'selesai_pada', 'catatan'].map((k) => teks(k, { id: 'ID', judul: 'Judul', bidang: 'Bidang', prioritas: 'Prioritas', status: 'Status', penanggung: 'Penanggung Jawab', tenggat: 'Tenggat', uraian: 'Uraian', npsn: 'NPSN', kecamatan: 'Kecamatan', dibuat_oleh: 'Dibuat Oleh', dibuat_pada: 'Dibuat Pada', selesai_pada: 'Selesai Pada', catatan: 'Catatan (JSON)' }[k])),
    publik: null,
  },
  pengguna: {
    tab: 'Pengguna', jenis: 'rahasia', kunci: ['username'], ket: 'Kelola lewat menu Papan Data SD > Pengguna. Jangan mengetik sandi di sini.',
    kolom: ['username', 'nama', 'peran', 'sandi', 'wajib_ganti', 'aktif', 'masuk_akhir', 'lingkup', 'wilayah'].map((k) => teks(k, { username: 'Username', nama: 'Nama', peran: 'Peran', lingkup: 'Lingkup Tugas', wilayah: 'Wilayah Binaan', sandi: 'Sandi (teracak)', wajib_ganti: 'Wajib Ganti', aktif: 'Aktif', masuk_akhir: 'Masuk Terakhir' }[k])),
    publik: null,
  },
  catatan: {
    tab: 'Log', jenis: 'rahasia', kunci: ['pada'], ket: 'Jejak aktivitas. Terisi otomatis.',
    kolom: ['pada', 'oleh', 'aksi', 'rincian'].map((k) => teks(k, { pada: 'Waktu', oleh: 'Pengguna', aksi: 'Aksi', rincian: 'Rincian' }[k])),
    publik: null,
  },
};

// Pilihan isian tindak lanjut, dipakai formulir dan pemeriksaan server.
export const PILIHAN_TL = {
  bidang: ['Kelembagaan', 'Murid', 'Guru', 'Sarpras', 'BOS', 'Mutu', 'Data'],
  prioritas: ['Tinggi', 'Sedang', 'Rendah'],
  status: ['Baru', 'Dikerjakan', 'Tertunda', 'Selesai'],
};

// Tabel terkirim sebagai { kolom: [...], baris: [[...]] } agar ringkas.
export const keObjek = (tabel) =>
  (tabel ? tabel.baris.map((b) => Object.fromEntries(tabel.kolom.map((k, i) => [k, b[i]]))) : []);

// Pengaturan yang tidak pernah terbit: NIP pejabat dan tautan spreadsheet.
const TERTUTUP = /^profil[.](nip_|tautan_)/;

// Penyaring publik. Dipakai pembuat data simulasi; Apps Script memakai aturan yang sama.
export function saringPublik(tabel, pengaturan) {
  const ya = (k) => (pengaturan[k] ?? '') === 'Ya';
  const hasil = {};
  for (const [nama, s] of Object.entries(SKEMA)) {
    if (!s.publik || !tabel[nama]) continue;
    if (nama === 'bos' && !ya('profil.bos_publik')) continue;
    if (s.publik === 'mutu' && !ya('profil.mutu_publik')) continue;
    const { kolom, baris } = tabel[nama];
    if (s.publik === 'pengumuman') {
      const i = kolom.indexOf('terbit');
      hasil[nama] = { kolom, baris: baris.filter((b) => b[i] === 'Ya') };
    } else if (Array.isArray(s.publik)) {
      const idx = s.publik.map((k) => kolom.indexOf(k));
      hasil[nama] = { kolom: s.publik, baris: baris.map((b) => idx.map((i) => b[i])) };
    } else hasil[nama] = { kolom, baris };
  }
  if (hasil.pengaturan) hasil.pengaturan.baris = hasil.pengaturan.baris.filter((b) => !TERTUTUP.test(b[0]));
  if (tabel.mutu && tabel.sekolah) hasil.mutu_kecamatan = rataMutu(tabel);
  return hasil;
}

// Rata-rata mutu per kecamatan. Kecamatan dengan kurang dari 3 sekolah berskor
// tidak diterbitkan karena angkanya dapat ditelusuri ke satu sekolah.
export function rataMutu(tabel) {
  const kec = new Map(keObjek(tabel.sekolah).map((s) => [s.npsn, s.kecamatan]));
  const g = new Map();
  for (const m of keObjek(tabel.mutu)) {
    const k = `${kec.get(m.npsn)}|${m.tahun}`;
    if (!g.has(k)) g.set(k, { lit: [], num: [] });
    if (typeof m.literasi === 'number') g.get(k).lit.push(m.literasi);
    if (typeof m.numerasi === 'number') g.get(k).num.push(m.numerasi);
  }
  const rata = (x) => (x.length >= 3 ? Math.round((x.reduce((t, v) => t + v, 0) / x.length) * 10) / 10 : null);
  return {
    kolom: ['kecamatan', 'tahun', 'literasi', 'numerasi', 'sekolah'],
    baris: [...g].filter(([k]) => !k.startsWith('undefined')).map(([k, v]) => { const [n, t] = k.split('|'); return [n, Number(t), rata(v.lit), rata(v.num), v.lit.length]; }),
  };
}
