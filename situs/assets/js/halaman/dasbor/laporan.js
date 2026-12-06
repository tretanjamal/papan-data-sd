import { html, $, param, aset } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { opsi, AKR } from '../../komponen/umum.js';
import { temuanSemua, temuanBos, temuanSarpras, temuanGuru } from '../../layanan/temuan.js';
import { urutPrioritas } from '../../layanan/prioritas.js';
import { nilaiIndikatorSemua } from '../../layanan/rekap.js';
import { simulasiRehab } from '../../layanan/simulasi.js';
import { INDIKATOR, JENIS_RUANG, KOMPONEN_BOS, KONDISI } from '../../inti/acuan.js';
import { simulasi, sesi } from '../../inti/data.js';
import { aturanLingkup, bolehHalaman } from '../../inti/lingkup.js';
import { labelSekolah, cariSekolah } from '../../layanan/cari.js';
import { angka, persen, rupiah, rupiahRingkas, tanggal, tahunAjaran, hariIni, nilaiIndikator } from '../../inti/format.js';

const JENIS = [['ringkas', 'Laporan eksekutif'], ['sarpras', 'Laporan sarana prasarana'], ['guru', 'Laporan guru'], ['bos', 'Laporan dana BOS'], ['sekolah', 'Profil sekolah']].filter(([k]) => bolehHalaman(aturanLingkup(sesi()?.pengguna), 'laporan', k));
let jenis = JENIS.some(([k]) => k === param('jenis')) ? param('jenis') : JENIS[0]?.[0], npsn = param('npsn') ?? '';

const tb = (judul, baris, kaki) => html`<table><thead><tr>${judul.map((j, i) => html`<th class="${i ? 'angka' : ''}">${j}</th>`)}</tr></thead><tbody>${baris.map((b) => html`<tr>${b.map((v, i) => html`<td class="${i ? 'angka' : ''}">${v}</td>`)}</tr>`)}</tbody>${kaki ? html`<tfoot><tr>${kaki.map((v, i) => html`<td class="${i ? 'angka' : ''}">${v}</td>`)}</tr></tfoot>` : ''}</table>`;
const teks = (judul, baris) => html`<table class="kiri"><thead><tr>${judul.map((j) => html`<th>${j}</th>`)}</tr></thead><tbody>${baris.map((b) => html`<tr>${b.map((v) => html`<td>${v}</td>`)}</tr>`)}</tbody></table>`;
const poin = (t) => html`<ol>${t.map((x) => html`<li><b>${x.judul}.</b> ${x.uraian}</li>`)}</ol>`;
const saran = (t) => html`<ol>${[...new Set(t.filter((x) => x.tingkat !== 'baik').map((x) => x.saran))].map((s) => html`<li>${s}.</li>`)}</ol>`;

const ISI = {
  ringkas(c) {
    const { ag, lalu } = c, t = temuanSemua({ ag, kec: c.kec, pdd: c.pdd, a: c.a, lalu, tahun: c.tahun });
    const nilai = nilaiIndikatorSemua(ag, c.pdd), target = c.b.target(c.tahun), prio = urutPrioritas(c.rows, c.a).slice(0, 15);
    const pj = [...t].slice(0, 8);
    return { judul: 'Laporan Eksekutif Keadaan Sekolah Dasar', isi: html`<h2>1. Gambaran umum</h2><p>Pada tahun ajaran ${tahunAjaran(c.tahun)}, ${c.wilayah} memiliki ${angka(ag.sekolah.total)} sekolah dasar (${angka(ag.sekolah.negeri)} negeri dan ${angka(ag.sekolah.swasta)} swasta) dengan ${angka(ag.murid.total)} murid dalam ${angka(ag.murid.rombel)} rombel, diajar oleh ${angka(ag.guru.total)} guru. Ruang kelas layak pakai ${persen(ag.ruang.layakPersen)}. Rata-rata literasi ${angka(ag.mutu.literasi, 1)} dan numerasi ${angka(ag.mutu.numerasi, 1)}. Serapan BOS ${persen(ag.bos.serapan)} dari ${rupiahRingkas(ag.bos.terima)} yang diterima sekolah.</p>
      <h2>2. Capaian terhadap target</h2>${tb(['Indikator', 'Capaian', 'Target', 'Selisih'], Object.entries(INDIKATOR).map(([k, i]) => [i.label, nilaiIndikator(nilai[k], i.satuan), target[k] === undefined ? '–' : nilaiIndikator(target[k], i.satuan), target[k] === undefined || nilai[k] === null ? '–' : `${nilai[k] >= target[k] ? '+' : '−'}${angka(Math.abs(nilai[k] - target[k]), 1)}`]))}
      <h2>3. Temuan utama</h2>${poin(pj)}
      ${c.kec.length > 1 ? html`<h2>4. Keadaan per kecamatan</h2>${tb(['Kecamatan', 'Sekolah', 'Murid', 'Kurang guru', 'Ruang layak', 'Literasi', 'Numerasi', 'Serapan BOS'], c.kec.map((k) => [k.nama, angka(k.ag.sekolah.total), angka(k.ag.murid.total), angka(k.ag.guru.kurang), persen(k.ag.ruang.layakPersen, 0), angka(k.ag.mutu.literasi, 1), angka(k.ag.mutu.numerasi, 1), persen(k.ag.bos.serapan, 0)]), ['Jumlah', angka(ag.sekolah.total), angka(ag.murid.total), angka(ag.guru.kurang), persen(ag.ruang.layakPersen, 0), angka(ag.mutu.literasi, 1), angka(ag.mutu.numerasi, 1), persen(ag.bos.serapan, 0)])}` : ''}
      <h2>${c.kec.length > 1 ? 5 : 4}. Sekolah prioritas</h2>${tb(['Sekolah', 'Indeks', 'Murid', 'Rusak berat', 'Kurang guru', 'Numerasi'], prio.map((x) => [`${x.r.nama}`, angka(x.indeks), angka(x.r.murid?.total), angka(x.r.ruang?.kelas.rusak_berat), angka(x.r.guru?.kurang), angka(x.r.mutu?.numerasi, 1)]))}
      <h2>${c.kec.length > 1 ? 6 : 5}. Rekomendasi</h2>${saran(pj)}` };
  },
  sarpras(c) {
    const r = c.ag.ruang, t = temuanSarpras(c.ag, c.kec, c.a), k = c.rows.filter((x) => x.ruang?.kelas.rusak_berat > 0).sort((x, y) => y.ruang.kelas.rusak_berat - x.ruang.kelas.rusak_berat), penuh = simulasiRehab(c.rows, c.a, Number.MAX_SAFE_INTEGER);
    return { judul: 'Laporan Sarana dan Prasarana Sekolah Dasar', isi: html`<h2>1. Kondisi ruang</h2>${tb(['Jenis ruang', ...Object.values(KONDISI), 'Jumlah'], Object.entries(JENIS_RUANG).map(([j, l]) => [l, ...Object.keys(KONDISI).map((x) => angka(r.jenis[j][x])), angka(r.jenis[j].total)]))}
      <h2>2. Ruang kelas per kecamatan</h2>${tb(['Kecamatan', 'Ruang', 'Layak', 'Rusak sedang', 'Rusak berat', 'Kurang ruang', 'Toilet kurang'], c.kec.map((x) => [x.nama, angka(x.ag.ruang.kelas.total), persen(x.ag.ruang.layakPersen, 0), angka(x.ag.ruang.kelas.rusak_sedang), angka(x.ag.ruang.kelas.rusak_berat), angka(x.ag.ruang.kurang), angka(x.ag.ruang.toiletKurang)]))}
      <h2>3. Temuan</h2>${poin(t)}<h2>4. Kebutuhan anggaran</h2><p>Rehabilitasi seluruh ruang rusak berat dan rusak sedang di sekolah negeri memerlukan sekitar ${rupiah(penuh.kebutuhanTotal)} untuk ${angka(penuh.rbTotal)} ruang rusak berat dan ${angka(penuh.rsTotal)} ruang rusak sedang. Angka ini memakai biaya satuan asumsi dan perlu disesuaikan dengan standar harga daerah.</p>
      <h2>5. Sekolah dengan ruang kelas rusak berat</h2>${tb(['Sekolah', 'Ruang', 'Rusak berat', 'Rusak sedang', 'Estimasi biaya'], k.map((x) => [x.nama, angka(x.ruang.kelas.total), angka(x.ruang.kelas.rusak_berat), angka(x.ruang.kelas.rusak_sedang), rupiah(x.ruang.biayaRehab)]))}<h2>6. Rekomendasi</h2>${saran(t)}` };
  },
  guru(c) {
    const g = c.ag.guru, t = temuanGuru(c.ag, c.kec, c.a), k = c.rows.filter((x) => x.guru?.kurang > 0).sort((x, y) => y.guru.kurang - x.guru.kurang).slice(0, 40);
    return { judul: 'Laporan Keadaan Guru Sekolah Dasar', isi: html`<h2>1. Kebutuhan dan ketersediaan</h2>${tb(['Jenis', 'Tersedia', 'Dibutuhkan', 'Kurang', 'Lebih'], [['Guru kelas', g.kelas], ['Guru PAI', g.pai], ['Guru PJOK', g.pjok]].map(([l, x]) => [l, angka(x.ada), angka(x.butuh), angka(x.kurang), angka(x.lebih)]))}
      <h2>2. Status dan kualifikasi</h2>${tb(['Kecamatan', 'Guru', 'PNS', 'PPPK', 'Paruh waktu', 'Honorer', 'Bersertifikat', 'Kurang'], c.kec.map((x) => [x.nama, angka(x.ag.guru.total), angka(x.ag.guru.pns), angka(x.ag.guru.pppk), angka(x.ag.guru.pppk_paruh), angka(x.ag.guru.honorer), persen(x.ag.guru.sertifikatPersen, 0), angka(x.ag.guru.kurang)]), ['Jumlah', angka(g.total), angka(g.pns), angka(g.pppk), angka(g.pppk_paruh), angka(g.honorer), persen(g.sertifikatPersen, 0), angka(g.kurang)])}
      <h2>3. Proyeksi pensiun guru ASN</h2>${tb(['Tahun', ...g.pensiun.map((_, i) => String(c.tahun + i)), 'Jumlah'], [['Guru pensiun', ...g.pensiun.map((v) => angka(v)), angka(g.pensiun.reduce((a, b) => a + b, 0))]])}
      <h2>4. Temuan</h2>${poin(t)}<h2>5. Sekolah dengan kekurangan terbesar</h2>${tb(['Sekolah', 'Rombel', 'Guru', 'Selisih kelas', 'Selisih PAI', 'Selisih PJOK'], k.map((x) => [x.nama, angka(x.murid?.rombel), angka(x.guru.total), angka(x.guru.selisih.kelas), angka(x.guru.selisih.pai), angka(x.guru.selisih.pjok)]))}<h2>6. Rekomendasi</h2>${saran(t)}` };
  },
  bos(c) {
    const b = c.ag.bos, t = temuanBos(c.ag, c.kec, c.a, c.tahun), bina = c.rows.filter((r) => r.bos && (r.bos.patuhSemua === false || ['gugur', 'terlambat'].includes(r.bos.laporan.kode)));
    return { judul: `Laporan Dana BOS Reguler Tahun Anggaran ${c.tahun}`, isi: html`<h2>1. Penyaluran dan realisasi</h2><p>Alokasi ${rupiah(b.alokasi)} untuk ${angka(b.sekolah)} sekolah. Diterima ${rupiah(b.terima)}, direalisasikan ${rupiah(b.realisasi)} (${persen(b.serapan)}), sisa ${rupiah(b.sisa)}.</p>${tb(['Kecamatan', 'Alokasi', 'Diterima', 'Realisasi', 'Serapan', 'Patuh'], c.kec.map((k) => [k.nama, rupiah(k.ag.bos.alokasi), rupiah(k.ag.bos.terima), rupiah(k.ag.bos.realisasi), persen(k.ag.bos.serapan), persen(k.ag.bos.patuhPersen, 0)]), ['Jumlah', rupiah(b.alokasi), rupiah(b.terima), rupiah(b.realisasi), persen(b.serapan), persen(b.patuhPersen, 0)])}
      <h2>2. Realisasi per komponen</h2>${tb(['Komponen', 'Rencana', 'Realisasi', 'Porsi dari alokasi'], Object.entries(KOMPONEN_BOS).map(([k, l]) => [l, rupiah(b.komponen[k].rencana), rupiah(b.komponen[k].realisasi), persen(b.alokasi ? (b.komponen[k].realisasi / b.alokasi) * 100 : null)]))}
      <h2>3. Pelaporan tahap I</h2><p>Tepat waktu ${angka(b.laporan.tepat)} sekolah, terlambat ${angka(b.laporan.terlambat)}, gugur ${angka(b.laporan.gugur)}, belum jatuh tempo ${angka(b.laporan.menunggu)}. Tenggat 31 Juli ${c.tahun}, batas akhir 25 Oktober ${c.tahun} (Permendikdasmen 8/2026 Pasal 56, 59, dan 60).</p><h2>4. Temuan</h2>${poin(t)}
      <h2>5. Sekolah yang perlu pembinaan</h2>${teks(['Sekolah', 'Kecamatan', 'Buku', 'Pemeliharaan', 'Honor', 'Laporan'], bina.map((r) => [r.nama, r.kecamatan, persen(r.bos.porsi?.buku), persen(r.bos.porsi?.sarpras), persen(r.bos.porsi?.honor), r.bos.laporan.label]))}<h2>6. Rekomendasi</h2>${saran(t)}` };
  },
  sekolah(c) {
    const r = c.b.rekap(c.tahun).find((x) => x.npsn === npsn);
    if (!r) return { judul: 'Profil Sekolah', isi: html`<p>Ketik nama atau NPSN pada isian di atas, lalu pilih dari daftar. Nama yang dipakai beberapa sekolah harus dipilih beserta NPSN-nya.</p>` };
    const riw = c.riwayat.map((t) => [t, c.b.rekap(t).find((x) => x.npsn === npsn) ?? {}]);
    return { judul: `Profil ${r.nama}`, isi: html`<h2>1. Identitas</h2>${teks(['Uraian', 'Keterangan'], [['NPSN', r.npsn], ['Alamat', [r.alamat, `Kecamatan ${r.kecamatan}`].filter(Boolean).join(', ')], ['Status', r.status], ['Akreditasi', AKR[r.akreditasi]], ['Kepala sekolah', r.kepsek], ['Akses', r.akses], ['Status lahan', r.fasilitas?.lahan ?? '–'], ['Listrik', r.fasilitas?.listrik ?? '–'], ['Internet', r.fasilitas?.internet ?? '–'], ['Air bersih', r.fasilitas?.air ?? '–']])}
      <h2>2. Murid</h2>${tb(['Kelas', ...[1, 2, 3, 4, 5, 6].map(String), 'Jumlah'], r.murid ? [['Laki-laki', ...r.murid.kelas.map((k) => angka(k.l)), angka(r.murid.l)], ['Perempuan', ...r.murid.kelas.map((k) => angka(k.p)), angka(r.murid.p)], ['Rombel', ...r.murid.kelas.map((k) => angka(k.rombel)), angka(r.murid.rombel)]] : [])}
      <h2>3. Guru</h2>${r.guru ? tb(['Guru', 'PNS', 'PPPK', 'Paruh waktu', 'Honorer', 'Bersertifikat', 'Kurang'], [[angka(r.guru.total), angka(r.guru.pns), angka(r.guru.pppk), angka(r.guru.pppk_paruh), angka(r.guru.honorer), angka(r.guru.sertifikat), angka(r.guru.kurang)]]) : html`<p>Belum ada data.</p>`}
      <h2>4. Ruang</h2>${r.ruang ? tb(['Jenis', ...Object.values(KONDISI)], Object.entries(JENIS_RUANG).filter(([j]) => r.ruang.jenis[j].total).map(([j, l]) => [l, ...Object.keys(KONDISI).map((k) => angka(r.ruang.jenis[j][k]))])) : html`<p>Belum ada data.</p>`}
      <h2>5. Perkembangan</h2>${tb(['Tahun', 'Murid', 'Guru', 'Ruang layak', 'Literasi', 'Numerasi', 'Alokasi BOS', 'Serapan'], riw.map(([t, x]) => [String(t), angka(x.murid?.total), angka(x.guru?.total), angka(x.ruang?.kelas.layak), angka(x.mutu?.literasi, 1), angka(x.mutu?.numerasi, 1), rupiah(x.bos?.alokasi), persen(x.bos?.serapan, 0)]))}` };
  },
};

mulaiDasbor({
  kunci: 'laporan', judul: 'Laporan', tanya: 'Susun laporan siap cetak dari data terbaru. Pilih tahun dan kecamatan di bilah atas.',
  tombol: () => html`<button class="tombol utama" type="button" id="cetak">Cetak atau simpan PDF</button>`,
  render(c) {
    const l = ISI[jenis](c), p = c.p;
    return html`<div class="pemilih jangan-cetak"><div class="isian"><label for="j">Jenis laporan</label><select id="j">${opsi(JENIS, jenis)}</select></div>${jenis === 'sekolah' ? html`<div class="isian"><label for="s">Sekolah</label><input id="s" type="text" list="ds" value="${c.b.rekap(c.tahun).filter((r) => r.npsn === npsn).map(labelSekolah)[0] ?? ''}" placeholder="Nama atau NPSN"><datalist id="ds">${c.b.rekap(c.tahun).map((r) => html`<option value="${labelSekolah(r)}">Kecamatan ${r.kecamatan}</option>`)}</datalist></div>` : ''}</div>
    <article class="a4"><header class="kop-surat"><img src="${aset('logoDaerah')}" alt=""><div><span>Pemerintah ${p.nama_daerah}</span><b>${p.nama_dinas}</b><span>${p.nama_bidang}</span><small>${[p.alamat, p.kontak].join('. ')}</small></div></header>
      ${simulasi || p.simulasi === 'Ya' ? html`<p class="cap-simulasi">DATA SIMULASI. Tidak untuk dipakai sebagai dasar keputusan.</p>` : ''}
      <h1>${l.judul}</h1><p class="sub">${jenis === 'sekolah' ? '' : `${c.wilayah}${c.f.st ? `, sekolah ${c.f.st.toLowerCase()}` : ''}. `}Tahun ajaran ${tahunAjaran(c.tahun)}</p>${l.isi}
      <footer class="ttd"><div></div><div>${p.ibu_kota}, ${tanggal(hariIni())}<br>Kepala ${p.nama_bidang}<br><br><br><br><b>${p.nama_kabid}</b>${p.nip_kabid ? html`<br>NIP ${p.nip_kabid}` : ''}</div></footer><p class="sumber">Sumber: ${p.nama_portal}, data per ${tanggal(c.b.dibuat)}.</p></article>`;
  },
  setelah(el, c, ulang) {
    $('#cetak', el).addEventListener('click', () => window.print());
    const simpan = () => { const u = new URL(location.href); u.searchParams.set('jenis', jenis); if (npsn && jenis === 'sekolah') u.searchParams.set('npsn', npsn); else u.searchParams.delete('npsn'); history.replaceState(null, '', u); ulang(); };
    $('#j', el).addEventListener('change', (e) => { jenis = e.target.value; simpan(); });
    $('#s', el)?.addEventListener('change', (e) => { const r = cariSekolah(c.b.rekap(c.tahun), e.target.value); npsn = r?.npsn ?? ''; simpan(); });
  },
});
