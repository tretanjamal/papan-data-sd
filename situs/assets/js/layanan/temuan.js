// Mesin temuan: mengubah angka menjadi kalimat yang bisa langsung dibahas di rapat.
// Setiap temuan memuat tingkat, fakta, dan saran tindak lanjut.

import { angka, persen, rupiahRingkas } from '../inti/format.js';
import { TENGGAT_BOS } from '../inti/acuan.js';

const BOBOT = { kritis: 0, serius: 1, waspada: 2, baik: 3 };
export const urutkan = (t) => [...t].sort((a, b) => BOBOT[a.tingkat] - BOBOT[b.tingkat]);

const teratas = (kec, fn) => [...kec].map((k) => ({ nama: k.nama, v: fn(k) })).filter((x) => x.v !== null && x.v !== undefined).sort((x, y) => y.v - x.v);
const T = (tingkat, bidang, judul, uraian, saran, tautan) => ({ tingkat, bidang, judul, uraian, saran, tautan });

export function temuanKelembagaan(ag, kec) {
  const t = [];
  const s = ag.sekolah;
  if (s.akreditasi.TT + s.akreditasi.C > 0) {
    const p = ((s.akreditasi.TT + s.akreditasi.C) / s.total) * 100;
    t.push(T(p > 20 ? 'serius' : 'waspada', 'Kelembagaan', `${angka(s.akreditasi.TT + s.akreditasi.C)} sekolah berakreditasi C atau belum terakreditasi`,
      `Setara ${persen(p)} dari seluruh sekolah. Terbanyak di Kecamatan ${teratas(kec, (k) => k.ag.sekolah.akreditasi.TT + k.ag.sekolah.akreditasi.C)[0]?.nama}.`,
      'Dampingi pemenuhan instrumen akreditasi sekolah yang belum terakreditasi', 'dasbor/kelembagaan/#akreditasi'));
  }
  const kosong = s.kepsek.Kosong + s.kepsek.Plt;
  if (kosong > 0) {
    t.push(T(s.kepsek.Kosong > 5 ? 'serius' : 'waspada', 'Kelembagaan', `${angka(kosong)} sekolah belum memiliki kepala sekolah definitif`,
      `${angka(s.kepsek.Plt)} dijabat pelaksana tugas dan ${angka(s.kepsek.Kosong)} kosong.`,
      'Usulkan pengisian jabatan kepala sekolah definitif', 'dasbor/kelembagaan/#kepsek'));
  }
  return t;
}

export function temuanMurid(ag, kec, pdd, a, lalu) {
  const t = [];
  const m = ag.murid;
  if (lalu?.murid.total) {
    const d = ((m.total - lalu.murid.total) / lalu.murid.total) * 100;
    t.push(T(d < 0 ? 'waspada' : 'baik', 'Murid', `Jumlah murid ${d < 0 ? 'turun' : 'naik'} ${persen(Math.abs(d))} dari tahun lalu`,
      `Dari ${angka(lalu.murid.total)} menjadi ${angka(m.total)} murid. Murid kelas 1 ${angka(m.kelas[0].total)}, kelas 6 ${angka(m.kelas[5].total)}.`,
      'Sesuaikan rencana kebutuhan rombel dan guru dengan tren murid', 'dasbor/murid/#tren'));
  }
  if (m.padat > 0) {
    const atas = teratas(kec, (k) => k.ag.murid.padat)[0];
    t.push(T(m.padat / m.sekolah > 0.15 ? 'serius' : 'waspada', 'Murid', `${angka(m.padat)} sekolah punya kelas di atas ${a.murid_per_rombel} murid`,
      `Terbanyak di Kecamatan ${atas.nama} (${angka(atas.v)} sekolah). Batas normal diatur Kepmendikdasmen 14/2026.`,
      'Atur kuota SPMB dan zonasi untuk sekolah padat', 'dasbor/murid/#kepadatan'));
  }
  if (m.kecil > 0) {
    t.push(T('waspada', 'Murid', `${angka(m.kecil)} sekolah memiliki kurang dari ${a.sekolah_kecil} murid`,
      'Biaya per murid tinggi dan guru sulit memenuhi jam mengajar. Perlu kajian penggabungan atau pengajaran multigrade.',
      'Kaji penggabungan sekolah kecil yang berdekatan', 'dasbor/simulasi/penggabungan/'));
  }
  if (pdd?.ats > 0) {
    t.push(T(pdd.aps < 98 ? 'kritis' : 'serius', 'Murid', `${angka(pdd.ats)} anak usia 7–12 tahun tidak bersekolah`,
      `Angka partisipasi sekolah ${persen(pdd.aps, 2)}. Indikator ini termasuk Standar Pelayanan Minimal.`,
      'Verifikasi anak tidak sekolah bersama desa dan kembalikan ke satuan pendidikan', 'dasbor/murid/#partisipasi'));
  }
  if (ag.khusus.putus > 0) {
    const atas = teratas(kec, (k) => k.ag.khusus.putus)[0];
    t.push(T(ag.khusus.putusPerSeribu > 1.5 ? 'serius' : 'waspada', 'Murid', `${angka(ag.khusus.putus)} murid putus sekolah tahun ini`,
      `Setara ${angka(ag.khusus.putusPerSeribu, 1)} per seribu murid. Terbanyak di Kecamatan ${atas.nama} (${angka(atas.v)} murid).`,
      'Telusuri penyebab putus sekolah dan salurkan PIP atau bantuan daerah', 'dasbor/murid/#arus'));
  }
  return t;
}

export function temuanGuru(ag, kec, a) {
  const t = [];
  const g = ag.guru;
  if (!g.sekolah) return t;
  if (g.kurang > 0) {
    const atas = teratas(kec, (k) => k.ag.guru.kurang);
    const berlebih = g.kelas.lebih + g.pai.lebih + g.pjok.lebih;
    t.push(T(g.kurang / g.butuh > 0.1 ? 'kritis' : 'serius', 'Guru', `Kekurangan ${angka(g.kurang)} guru di ${angka(g.sekolahKurang)} sekolah`,
      `Guru kelas ${angka(g.kelas.kurang)}, PAI ${angka(g.pai.kurang)}, PJOK ${angka(g.pjok.kurang)}. Di sisi lain ada kelebihan ${angka(berlebih)} guru di sekolah lain. Terparah: ${atas[0].nama} (${angka(atas[0].v)}).`,
      'Susun rencana redistribusi guru antarsekolah', 'dasbor/simulasi/guru/'));
  }
  const p5 = g.pensiun.reduce((x, y) => x + y, 0);
  if (p5 > 0) {
    t.push(T(p5 / g.asn > 0.2 ? 'serius' : 'waspada', 'Guru', `${angka(p5)} guru ASN memasuki usia pensiun dalam lima tahun`,
      `Tahun ini ${angka(g.pensiun[0])} orang. Total lima tahun setara ${persen((p5 / g.asn) * 100)} guru ASN.`,
      'Masukkan proyeksi pensiun ke usulan formasi ASN', 'dasbor/guru/#pensiun'));
  }
  if (g.honorerPersen > 10) {
    t.push(T(g.honorerPersen > 25 ? 'serius' : 'waspada', 'Guru', `${persen(g.honorerPersen)} guru masih berstatus honorer`,
      `${angka(g.honorer)} dari ${angka(g.total)} guru. Pembiayaannya membebani komponen honor BOS.`,
      'Petakan guru honorer yang memenuhi syarat formasi PPPK', 'dasbor/guru/#status'));
  }
  if (g.sertifikatPersen !== null && g.sertifikatPersen < 80) {
    t.push(T('waspada', 'Guru', `${persen(100 - g.sertifikatPersen)} guru belum bersertifikat pendidik`,
      `${angka(g.total - g.sertifikat)} guru belum mengikuti atau belum lulus PPG.`,
      'Data dan dorong guru mengikuti PPG', 'dasbor/guru/#kualifikasi'));
  }
  return t;
}

export function temuanSarpras(ag, kec, a) {
  const t = [];
  const r = ag.ruang;
  if (!r.sekolah) return t;
  if (r.kelas.rusak_berat > 0) {
    const atas = teratas(kec, (k) => k.ag.ruang.kelas.rusak_berat);
    t.push(T(r.kelas.rusak_berat / r.kelas.total > 0.05 ? 'kritis' : 'serius', 'Sarpras', `${angka(r.kelas.rusak_berat)} ruang kelas rusak berat di ${angka(r.sekolahRB)} sekolah`,
      `Terbanyak di Kecamatan ${atas[0].nama} (${angka(atas[0].v)} ruang). Estimasi rehabilitasi rusak berat dan sedang ${rupiahRingkas(r.biayaRehab)}.`,
      'Prioritaskan rehabilitasi ruang kelas rusak berat', 'dasbor/simulasi/rehabilitasi/'));
  }
  if (r.kurang > 0) {
    t.push(T('serius', 'Sarpras', `${angka(r.sekolahKurang)} sekolah kekurangan ${angka(r.kurang)} ruang kelas`,
      'Jumlah rombel melebihi ruang kelas, sehingga sebagian kelas masuk siang atau berbagi ruang.',
      'Usulkan ruang kelas baru atau atur ulang rombel', 'dasbor/sarpras/#ruang'));
  }
  if (r.toiletKurang > 0) {
    t.push(T(r.toiletKurang / r.sekolah > 0.3 ? 'serius' : 'waspada', 'Sarpras', `${angka(r.toiletKurang)} sekolah belum memenuhi rasio toilet murid`,
      `Acuan 1 toilet layak per ${a.toilet_l} murid laki-laki dan ${a.toilet_p} murid perempuan.`,
      'Masukkan pembangunan toilet ke usulan sanitasi sekolah', 'dasbor/sarpras/#sanitasi'));
  }
  const f = ag.fasilitas;
  const tanpa = f.internet['Tidak ada'] || 0;
  if (tanpa > 0) {
    t.push(T('waspada', 'Sarpras', `${angka(tanpa)} sekolah belum memiliki internet`,
      `Tambahan ${angka(f.internet.Lemah || 0)} sekolah terhubung dengan sinyal lemah. ${angka(f.listrik['Tidak ada'] || 0)} sekolah belum berlistrik.`,
      'Koordinasikan akses internet sekolah dengan Diskominfo', 'dasbor/sarpras/#utilitas'));
  }
  const blm = (f.lahan['Belum bersertifikat'] || 0) + (f.lahan['Pinjam/sengketa'] || 0);
  if (blm > 0) {
    t.push(T((f.lahan['Pinjam/sengketa'] || 0) > 5 ? 'serius' : 'waspada', 'Sarpras', `${angka(blm)} sekolah berdiri di lahan belum bersertifikat`,
      `${angka(f.lahan['Pinjam/sengketa'] || 0)} di antaranya lahan pinjam atau sengketa. Status lahan menghambat usulan DAK fisik.`,
      'Percepat sertifikasi lahan sekolah bersama BKAD dan BPN', 'dasbor/sarpras/#lahan'));
  }
  return t;
}

export function temuanBos(ag, kec, a, tahun) {
  const t = [];
  const b = ag.bos;
  if (!b.sekolah) return t;
  if (b.laporan.gugur > 0) {
    t.push(T('kritis', 'BOS', `${angka(b.laporan.gugur)} sekolah tidak menyampaikan laporan tahap I sampai 25 Oktober`,
      `Menurut ${TENGGAT_BOS.sumber}, sekolah tersebut tidak menerima tahap II tahun ${tahun}.`,
      'Panggil kepala sekolah dan bendahara, susun berita acara keterlambatan', 'dasbor/bos/#laporan'));
  }
  if (b.laporan.terlambat > 0) {
    t.push(T('serius', 'BOS', `${angka(b.laporan.terlambat)} sekolah terlambat melapor dan terkena potongan`,
      'Pemotongan tahap II sebesar 2% sampai 4% menurut lama keterlambatan.',
      'Dampingi pelaporan BOS sekolah yang terlambat', 'dasbor/bos/#laporan'));
  }
  if (b.langgar.honor > 0) {
    t.push(T('serius', 'BOS', `${angka(b.langgar.honor)} sekolah membayar honor di atas batas`,
      `Batas ${a.bos_honor_negeri}% untuk sekolah negeri dan ${a.bos_honor_swasta}% untuk sekolah masyarakat (Pasal 42 ayat 4).`,
      'Minta penyesuaian ARKAS pada komponen honor', 'dasbor/bos/#kepatuhan'));
  }
  if (b.langgar.buku > 0) {
    t.push(T('waspada', 'BOS', `${angka(b.langgar.buku)} sekolah belum mencapai ${a.bos_buku_min}% belanja buku`,
      'Penyediaan buku adalah komponen wajib (Pasal 42 ayat 2).',
      'Ingatkan sekolah memenuhi belanja buku sebelum tutup tahun', 'dasbor/bos/#kepatuhan'));
  }
  if (b.langgar.sarpras > 0) {
    t.push(T('waspada', 'BOS', `${angka(b.langgar.sarpras)} sekolah melampaui ${a.bos_sarpras_maks}% pemeliharaan sarpras`,
      'Batas pemeliharaan diatur pada Pasal 42 ayat 3.',
      'Alihkan kebutuhan rehabilitasi ke usulan APBD atau DAK', 'dasbor/bos/#kepatuhan'));
  }
  if (b.serapan !== null) {
    const rendah = teratas(kec, (k) => (k.ag.bos.serapan === null ? null : -k.ag.bos.serapan))[0];
    t.push(T(b.serapan < 60 ? 'serius' : b.serapan < 80 ? 'waspada' : 'baik', 'BOS', `Serapan BOS ${persen(b.serapan)}`,
      `Sisa dana di rekening sekolah ${rupiahRingkas(b.sisa)}. Terendah di Kecamatan ${rendah?.nama} (${persen(-rendah?.v)}).`,
      'Pantau rencana belanja sekolah dengan serapan rendah', 'dasbor/bos/#serapan'));
  }
  return t;
}

export function temuanMutu(ag, kec, a, lalu) {
  const t = [];
  const m = ag.mutu;
  if (!m.sekolah) return t;
  for (const k of ['literasi', 'numerasi']) {
    const c = m.kategori[k];
    if (c.kurang > 0) {
      const rendah = teratas(kec, (x) => (x.ag.mutu[k] === null ? null : -x.ag.mutu[k]))[0];
      t.push(T(c.kurang / c.total > 0.15 ? 'kritis' : 'serius', 'Mutu', `${angka(c.kurang)} sekolah memiliki ${k} di bawah ${a.mutu_kurang}`,
        `Rata-rata ${k} ${angka(m[k], 1)}. Terendah Kecamatan ${rendah.nama} (${angka(-rendah.v, 1)}).`,
        `Fokuskan pendampingan ${k} pada sekolah kategori kurang`, 'dasbor/mutu/#sebaran'));
    }
    if (lalu?.mutu[k] && m[k] !== null) {
      const d = m[k] - lalu.mutu[k];
      if (Math.abs(d) >= 0.5) {
        t.push(T(d < 0 ? 'serius' : 'baik', 'Mutu', `Skor ${k} ${d < 0 ? 'turun' : 'naik'} ${angka(Math.abs(d), 1)} poin`,
          `Dari ${angka(lalu.mutu[k], 1)} menjadi ${angka(m[k], 1)}.`,
          d < 0 ? `Evaluasi program ${k} tahun lalu` : `Sebarkan praktik baik ${k} antarkecamatan`, 'dasbor/mutu/#tren'));
      }
    }
  }
  if (m.kualitas_ajar !== null && m.kualitas_ajar < 60) {
    t.push(T('waspada', 'Mutu', `Kualitas pembelajaran rata-rata ${angka(m.kualitas_ajar, 1)}`,
      'Indikator ini berkaitan langsung dengan capaian literasi dan numerasi.',
      'Perkuat komunitas belajar dan supervisi pengawas', 'dasbor/mutu/#dimensi'));
  }
  return t;
}

export const temuanSemua = ({ ag, kec, pdd, a, lalu, tahun }) => urutkan([
  ...temuanSarpras(ag, kec, a), ...temuanGuru(ag, kec, a), ...temuanBos(ag, kec, a, tahun),
  ...temuanMutu(ag, kec, a, lalu), ...temuanMurid(ag, kec, pdd, a, lalu), ...temuanKelembagaan(ag, kec),
]);
