import { html, param } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { grafik, meter } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { papanAngka, lembar, lencana, AKR } from '../../komponen/umum.js';
import { skorSekolah, indeks, bobotBawaan, DIMENSI } from '../../layanan/prioritas.js';
import { JENIS_RUANG, KOMPONEN_BOS } from '../../inti/acuan.js';
import { angka, persen, rupiah, rupiahRingkas, tanggal } from '../../inti/format.js';

const npsn = param('npsn');
// Indeks prioritas menggabungkan semua bidang, jadi hanya tampil bagi akun yang melihat semua tab.
const lengkap = (c) => !c.lingkup || c.lingkup.tabel === '*';
const UKURAN = ['Kecil', 'Sedang', 'Besar', 'Belum ada data murid'];
const ukuran = (r, a) => (!r.murid ? 'Belum ada data murid' : r.murid.total < a.sekolah_kecil ? 'Kecil' : r.murid.total < 168 ? 'Sedang' : 'Besar');
// Ambang tingkat prioritas mengikuti sebaran indeks pada data simulasi; sesuaikan bila perlu.
const PRIORITAS = ['Tinggi', 'Sedang', 'Rendah', 'Belum dinilai'];
const tingkatPrioritas = (v) => (v === null ? 'Belum dinilai' : v >= 40 ? 'Tinggi' : v >= 20 ? 'Sedang' : 'Rendah');
// Catatan khusus satu sekolah, memakai ambang yang sama dengan mesin temuan.
function catatanSekolah(r, a) {
  const t = [];
  const k = r.ruang?.kelas;
  if (k?.rusak_berat) t.push(['kritis', `${k.rusak_berat} ruang kelas rusak berat`, 'Sarpras']);
  if (r.ruang?.kurang) t.push(['serius', `Kekurangan ${r.ruang.kurang} ruang kelas`, 'Sarpras']);
  if (r.ruang?.toilet.cukup === false) t.push(['waspada', `Toilet murid belum cukup (${r.ruang.toilet.l} L, ${r.ruang.toilet.p} P yang layak)`, 'Sarpras']);
  if (r.fasilitas && r.fasilitas.lahan !== 'Bersertifikat') t.push(['waspada', `Lahan: ${r.fasilitas.lahan.toLowerCase()}`, 'Sarpras']);
  if (r.guru?.kurang) t.push([r.guru.kurang >= 3 ? 'kritis' : 'serius', `Kekurangan ${r.guru.kurang} guru (kelas ${Math.min(0, r.guru.selisih.kelas)}, PAI ${Math.min(0, r.guru.selisih.pai)}, PJOK ${Math.min(0, r.guru.selisih.pjok)})`, 'Guru']);
  if (r.murid?.rasioMaks > a.murid_per_rombel) t.push(['serius', `Kelas terpadat ${angka(r.murid.rasioMaks, 1)} murid per rombel`, 'Murid']);
  if (r.murid && r.murid.total < a.sekolah_kecil) t.push(['waspada', `Sekolah kecil, ${r.murid.total} murid`, 'Murid']);
  if (r.khusus?.putus) t.push(['serius', `${r.khusus.putus} murid putus sekolah`, 'Murid']);
  for (const x of ['literasi', 'numerasi']) if (r.mutu?.[x] !== null && r.mutu?.[x] < a.mutu_kurang) t.push(['kritis', `Skor ${x} ${angka(r.mutu[x], 1)}, kategori kurang`, 'Mutu']);
  if (r.bos?.patuh && !r.bos.patuh.honor) t.push(['serius', `Honor BOS ${persen(r.bos.porsi.honor)}, batas ${r.bos.batasHonor}%`, 'BOS']);
  if (r.bos?.patuh && !r.bos.patuh.sarpras) t.push(['waspada', `Pemeliharaan BOS ${persen(r.bos.porsi.sarpras)}, batas ${a.bos_sarpras_maks}%`, 'BOS']);
  if (r.bos?.patuh && !r.bos.patuh.buku) t.push(['waspada', `Belanja buku ${persen(r.bos.porsi.buku)}, minimal ${a.bos_buku_min}%`, 'BOS']);
  if (r.bos?.laporan.kode === 'gugur') t.push(['kritis', r.bos.laporan.label, 'BOS']);
  if (r.bos?.laporan.kode === 'terlambat') t.push(['serius', `Laporan BOS: ${r.bos.laporan.label.toLowerCase()}`, 'BOS']);
  if (r.kepsek !== 'Definitif') t.push(['waspada', `Kepala sekolah: ${r.kepsek}`, 'Kelembagaan']);
  const u = { kritis: 0, serius: 1, waspada: 2 };
  return t.sort((x, y) => u[x[0]] - u[y[0]]);
}

const daftar = {
  kunci: 'sekolah', judul: 'Profil sekolah', tanya: 'Pilih sekolah untuk membuka profil lengkap.',
  render: (c) => lembar('', '', tabel({ judul: 'Daftar sekolah', baris: c.rows, per: 25, unduh: `daftar-sekolah-${c.tahun}`, petunjuk: 'Cari nama, NPSN, desa, atau kecamatan', saring: [
    { judul: 'Kecamatan', nilai: (r) => r.kecamatan }, { judul: 'Status', nilai: (r) => r.status }, { judul: 'Akreditasi', nilai: (r) => AKR[r.akreditasi], urutan: ['A', 'B', 'C', 'Belum'] },
    { judul: 'Akses', nilai: (r) => r.akses, urutan: ['Biasa', 'Sulit', 'Sangat sulit'] }, { judul: 'Kepala sekolah', nilai: (r) => r.kepsek, urutan: ['Definitif', 'Plt', 'Kosong'] },
    { judul: 'Ukuran', nilai: (r) => ukuran(r, c.a), urutan: UKURAN }, ...(lengkap(c) ? [{ judul: 'Prioritas', nilai: (r) => tingkatPrioritas(indeks(skorSekolah(r, c.a), bobotBawaan())), urutan: PRIORITAS }] : [])],
  kolom: [{ judul: 'Sekolah', nilai: (r) => r.nama, tampil: (r) => c.sekolah(r) }, { judul: 'NPSN', nilai: (r) => r.npsn }, { judul: 'Kecamatan', nilai: (r) => r.kecamatan }, { judul: 'Desa', nilai: (r) => r.desa }, { judul: 'Status', nilai: (r) => r.status }, { judul: 'Murid', angka: true, nilai: (r) => r.murid?.total ?? null, tampil: (r) => angka(r.murid?.total) }, ...(lengkap(c) ? [{ judul: 'Indeks prioritas', angka: true, nilai: (r) => indeks(skorSekolah(r, c.a), bobotBawaan()), tampil: (r) => angka(indeks(skorSekolah(r, c.a), bobotBawaan())) }] : [])] })),
};

const rinci = {
  kunci: 'sekolah', judul: 'Profil sekolah', kepala: false,
  render(c) {
    const r = c.b.rekap(c.tahun).find((x) => x.npsn === npsn);
    if (!r) return html`<div class="kepala-halaman"><div><h1>Sekolah tidak ditemukan</h1><p>NPSN ${npsn} tidak terdaftar atau tidak aktif. <a href="${c.ke('dasbor/sekolah/', { npsn: null })}">Kembali ke daftar sekolah</a></p></div></div>`;
    const riw = c.riwayat.map((t) => c.b.rekap(t).find((x) => x.npsn === npsn) ?? {});
    const kecAg = c.b.agregat(c.b.rekap(c.tahun).filter((x) => x.kecamatan === r.kecamatan)), kabAg = c.b.agregat(c.b.rekap(c.tahun));
    const catat = catatanSekolah(r, c.a), skor = skorSekolah(r, c.a), idx = indeks(skor, bobotBawaan());
    const prog = (c.b.T.program ?? []).filter((p) => String(p.npsn) === npsn), tl = c.b.tl.filter((t) => t.npsn === npsn);
    const ruang = r.ruang ? Object.entries(JENIS_RUANG).filter(([k]) => r.ruang.jenis[k].total > 0) : [];
    const ada = c.boleh, semua = lengkap(c);
    const beda = [
      ['Murid per rombel', r.murid?.rasio, kecAg.murid.rasio, kabAg.murid.rasio, (v) => angka(v, 1), 'murid'], ['Murid per guru', r.guru?.rasioMurid, kecAg.guru.rasioMurid, kabAg.guru.rasioMurid, (v) => angka(v, 1), 'guru'],
      ['Guru bersertifikat', r.guru?.total ? (r.guru.sertifikat / r.guru.total) * 100 : null, kecAg.guru.sertifikatPersen, kabAg.guru.sertifikatPersen, (v) => persen(v, 0), 'guru'], ['Ruang kelas layak', r.ruang?.kelas.total ? (r.ruang.kelas.layak / r.ruang.kelas.total) * 100 : null, kecAg.ruang.layakPersen, kabAg.ruang.layakPersen, (v) => persen(v, 0), 'ruang'],
      ['Literasi', r.mutu?.literasi, kecAg.mutu.literasi, kabAg.mutu.literasi, (v) => angka(v, 1), 'mutu'], ['Numerasi', r.mutu?.numerasi, kecAg.mutu.numerasi, kabAg.mutu.numerasi, (v) => angka(v, 1), 'mutu'], ['Serapan BOS', r.bos?.serapan, kecAg.bos.serapan, kabAg.bos.serapan, (v) => persen(v, 0), 'bos'],
    ].filter((x) => ada(x[5]));
    return html`<div class="kepala-halaman"><div><h1>${r.nama}</h1><p>NPSN ${r.npsn}. ${r.desa ? `${r.desa}, ` : ''}Kecamatan ${r.kecamatan}. Akses ${r.akses.toLowerCase()}. <a href="${c.ke('dasbor/sekolah/', { npsn: null })}">Daftar sekolah</a></p></div><div class="baris-tombol">${semua ? html`<a class="tombol" href="${c.ke('dasbor/laporan/', { jenis: 'sekolah', npsn: r.npsn })}">Cetak profil</a>` : ''}<a class="tombol utama" href="${c.ke('dasbor/tindak-lanjut/', { baru: 1, npsn: r.npsn, kecamatan: r.kecamatan, judul: `Tindak lanjut ${r.nama}`, bidang: catat.find((x) => !c.lingkup || c.lingkup.bidang === '*' || c.lingkup.bidang.includes(x[2]))?.[2] ?? (c.lingkup && c.lingkup.bidang !== '*' ? c.lingkup.bidang[0] : 'Kelembagaan'), uraian: catat.slice(0, 4).map((x) => x[1]).join('. ') })}">Buat tindak lanjut</a></div></div>
    ${papanAngka([{ label: 'Status', nilai: r.status, ket: `akreditasi ${AKR[r.akreditasi]}` }, { label: 'Murid', nilai: angka(r.murid?.total), ket: r.murid && `${angka(r.murid.rombel)} rombel` }, ada('guru') && { label: 'Guru', nilai: angka(r.guru?.total), ket: r.guru && `${angka(r.guru.asn)} ASN, kurang ${angka(r.guru.kurang)}` }, ada('ruang') && { label: 'Ruang kelas', nilai: angka(r.ruang?.kelas.total), ket: r.ruang && `${angka(r.ruang.kelas.rusak_berat)} rusak berat` }, ada('mutu') && { label: 'Literasi', nilai: angka(r.mutu?.literasi, 1) }, ada('mutu') && { label: 'Numerasi', nilai: angka(r.mutu?.numerasi, 1) }, ada('bos') && { label: `BOS ${c.tahun}`, nilai: rupiahRingkas(r.bos?.alokasi), ket: `terserap ${persen(r.bos?.serapan, 0)}` }, semua && { label: 'Indeks prioritas', nilai: angka(idx), ket: 'makin tinggi makin mendesak' }].filter(Boolean))}
    <div class="kisi">
      ${lembar('Catatan untuk sekolah ini', '', catat.length ? html`<ul class="temuan">${catat.map(([t, x, b]) => html`<li><div>${lencana(t)}</div><div><h3>${x}</h3></div><span class="redup kecil">${b}</span></li>`)}</ul>` : html`<p class="kosong">Tidak ada catatan. Sekolah memenuhi semua ambang.</p>`, { kelas: semua ? 'k7' : '' })}
      ${semua ? lembar('Rincian indeks prioritas', 'Skor 0–100 per dimensi', meter(Object.entries(DIMENSI).map(([k, d]) => ({ nama: `${d.label} (bobot ${d.bobot})`, persen: skor[k] ?? 0, teks: skor[k] === null ? 'belum ada data' : angka(skor[k]) }))), { kelas: 'k5' }) : ''}
      ${lembar('Dibandingkan rata-rata', '', html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Indikator</th><th class="angka">Sekolah ini</th><th class="angka">Kecamatan</th><th class="angka">${c.daerah}</th></tr></thead><tbody>${beda.map(([l, s, k, b, f]) => html`<tr><td>${l}</td><td class="angka"><b>${f(s)}</b></td><td class="angka">${f(k)}</td><td class="angka">${f(b)}</td></tr>`)}</tbody></table></div>`, { kelas: 'k6' })}
      <div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Jumlah murid', kategori: c.riwayat.map(String), labelKategori: 'Tahun', area: true, min: 0, seri: [{ nama: 'Murid', warna: 1, nilai: riw.map((x) => x.murid?.total ?? null) }] })}</div>
      ${ada('mutu') ? html`<div class="lembar k6">${grafik({ jenis: 'garis', judul: 'Literasi dan numerasi', format: 'desimal', kategori: c.riwayat.map(String), labelKategori: 'Tahun', seri: [{ nama: 'Literasi', warna: 1, nilai: riw.map((x) => x.mutu?.literasi ?? null) }, { nama: 'Numerasi', warna: 2, nilai: riw.map((x) => x.mutu?.numerasi ?? null) }] })}</div>` : ''}
      <div class="lembar k6">${grafik({ jenis: 'batang', arah: 'v', mode: 'grup', judul: 'Murid per kelas', kategori: [1, 2, 3, 4, 5, 6].map((k) => `Kelas ${k}`), seri: [{ nama: 'Laki-laki', warna: 1, nilai: r.murid?.kelas.map((k) => k.l) ?? [] }, { nama: 'Perempuan', warna: 2, nilai: r.murid?.kelas.map((k) => k.p) ?? [] }] })}</div>
      ${ada('ruang') ? html`<div class="lembar k6">${grafik({ jenis: 'batang', judul: 'Kondisi ruang', kategori: ruang.map(([, l]) => l), seri: [['Baik', 'o4', 'baik'], ['Rusak ringan', 'o2', 'rusak_ringan'], ['Rusak sedang', 'serius', 'rusak_sedang'], ['Rusak berat', 'kritis', 'rusak_berat']].map(([nama, warna, k]) => ({ nama, warna, nilai: ruang.map(([j]) => r.ruang.jenis[j][k]) })) })}</div>` : ''}
      ${ada('bos') ? html`<div class="lembar k6">${grafik({ jenis: 'batang', mode: 'grup', judul: `Belanja BOS ${c.tahun}`, sub: r.bos ? `Diterima ${rupiah(r.bos.terima)}, realisasi ${rupiah(r.bos.realisasi)}` : '', format: 'rupiah', kategori: Object.values(KOMPONEN_BOS), seri: [{ nama: 'Realisasi', warna: 1, nilai: Object.keys(KOMPONEN_BOS).map((k) => r.bos?.komponen[k].realisasi ?? null) }, { nama: 'Rencana', warna: 'abu', nilai: Object.keys(KOMPONEN_BOS).map((k) => r.bos?.komponen[k].rencana ?? null) }] })}</div>` : ''}
      ${ada('fasilitas') ? lembar('Fasilitas', '', html`<dl class="identitas">${[['Lahan', r.fasilitas?.lahan], ['Luas lahan', r.fasilitas && `${angka(r.fasilitas.luas_lahan)} m²`], ['Listrik', r.fasilitas?.listrik], ['Internet', r.fasilitas?.internet], ['Air bersih', r.fasilitas?.air], ['Laptop/Chromebook', r.fasilitas && angka(r.fasilitas.laptop)], ['Papan interaktif', r.fasilitas && angka(r.fasilitas.papan_digital)], ['Meja kursi layak', r.fasilitas && angka(r.fasilitas.meja_kursi)], ['Akses difabel', r.fasilitas?.akses_difabel], ['Cuci tangan', r.fasilitas?.cuci_tangan]].map(([l, v]) => html`<div><dt>${l}</dt><dd>${v || '–'}</dd></div>`)}</dl>`, { kelas: 'k6' }) : ''}
      ${ada('program') ? lembar('Program fisik', '', prog.length ? html`<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tahun</th><th>Paket</th><th>Sumber</th><th class="angka">Pagu</th><th class="angka">Fisik</th><th>Selesai</th></tr></thead><tbody>${prog.map((p) => html`<tr><td>${p.tahun}</td><td>${p.jenis}</td><td>${p.sumber}</td><td class="angka">${rupiahRingkas(Number(p.pagu))}</td><td class="angka">${p.fisik}%</td><td>${tanggal(p.selesai)}</td></tr>`)}</tbody></table></div>` : html`<p class="redup">Belum ada paket fisik tercatat.</p>`, { kelas: 'k6' }) : ''}
      ${lembar('Tindak lanjut', '', tl.length ? html`<ul class="temuan">${tl.map((t) => html`<li><div>${t.status}</div><div><h3>${t.judul}</h3><p>${t.penanggung}, tenggat ${tanggal(t.tenggat)}</p></div></li>`)}</ul>` : html`<p class="redup">Belum ada tindak lanjut untuk sekolah ini.</p>`, { kelas: 'k6' })}
    </div>`;
  },
};
mulaiDasbor(npsn ? rinci : daftar);
