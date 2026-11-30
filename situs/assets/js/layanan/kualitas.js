// Pemeriksaan kualitas data: kelengkapan per modul dan kejanggalan antarkolom.

export const MODUL_DATA = { murid: 'Murid', khusus: 'Arus murid', guru: 'Guru', ruang: 'Ruang', fasilitas: 'Fasilitas', mutu: 'Mutu', bos: 'BOS' };

export function kelengkapan(rows) {
  return Object.fromEntries(Object.keys(MODUL_DATA).map((k) => [k, rows.filter((r) => r[k]).length]));
}

export function kejanggalan(rows) {
  const hasil = [];
  const tambah = (r, bidang, pesan) => hasil.push({ id: r.id, npsn: r.npsn, nama: r.nama, kecamatan: r.kecamatan, bidang, pesan });
  for (const r of rows) {
    if (r.lat === null || r.lng === null) tambah(r, 'Identitas', 'Koordinat belum diisi, sekolah tidak muncul di peta');
    if (r.murid) {
      if (r.murid.total > 0 && r.murid.rombel === 0) tambah(r, 'Murid', 'Ada murid tetapi jumlah rombel 0');
      for (const k of r.murid.kelas) {
        if (k.total > 0 && k.rombel === 0) tambah(r, 'Murid', `Kelas ${k.kelas} punya ${k.total} murid tanpa rombel`);
        if (k.rombel > 0 && k.total / k.rombel > 50) tambah(r, 'Murid', `Kelas ${k.kelas} rata-rata ${Math.round(k.total / k.rombel)} murid per rombel, periksa isian`);
      }
      if (r.khusus && r.khusus.pip > r.murid.total) tambah(r, 'Murid', 'Penerima PIP melebihi jumlah murid');
    }
    if (r.khusus && r.khusus.lanjut_smp > r.khusus.lulus) tambah(r, 'Murid', 'Murid lanjut SMP melebihi jumlah lulusan');
    if (r.guru) {
      const tugas = r.guru.guru_kelas + r.guru.guru_pai + r.guru.guru_pjok + r.guru.guru_lain;
      if (tugas !== r.guru.total) tambah(r, 'Guru', `Jumlah menurut status (${r.guru.total}) berbeda dengan jumlah menurut tugas (${tugas})`);
      if (r.guru.sertifikat > r.guru.total) tambah(r, 'Guru', 'Guru bersertifikat melebihi jumlah guru');
      if (r.guru.s1 > r.guru.total) tambah(r, 'Guru', 'Guru S1 melebihi jumlah guru');
      if (r.guru.pensiun.reduce((t, x) => t + x, 0) > r.guru.asn) tambah(r, 'Guru', 'Proyeksi pensiun melebihi jumlah guru ASN');
    }
    if (r.ruang && r.murid && r.ruang.kelas.total === 0) tambah(r, 'Sarpras', 'Ruang kelas tercatat 0');
    if (r.bos) {
      if (r.bos.realisasi > r.bos.terima) tambah(r, 'BOS', 'Realisasi melebihi dana yang diterima');
      if (r.bos.terima > r.bos.alokasi) tambah(r, 'BOS', 'Dana diterima melebihi alokasi');
      if (r.bos.porsi && Math.abs(r.bos.totalKomponen - r.bos.realisasi) > Math.max(100000, r.bos.realisasi * 0.01)) tambah(r, 'BOS', 'Jumlah realisasi per komponen berbeda dengan realisasi total');
    }
  }
  return hasil;
}
