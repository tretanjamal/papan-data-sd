// Tampilan pimpinan: enam bidang dengan warna lampu, kalimat sehari-hari, dan tombol tindakan.
// Tidak ada grafik rumit dan istilah teknis; rinciannya selalu satu klik di halaman bidang.
import { html } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { ikon } from '../../komponen/ikon.js';
import { temuanSarpras, temuanGuru, temuanBos, temuanMutu, temuanMurid, temuanKelembagaan, urutkan } from '../../layanan/temuan.js';
import { urutPrioritas, DIMENSI } from '../../layanan/prioritas.js';
import { angka, persen, rupiahRingkas, tanggal, hariIni, tahunAjaran } from '../../inti/format.js';

const LAMPU = {
  kritis: ['merah', 'Perlu tindakan segera'], serius: ['jingga', 'Perlu perhatian'],
  waspada: ['kuning', 'Dipantau'], baik: ['hijau', 'Baik'],
};
const tingkatTerburuk = (t) => urutkan(t)[0]?.tingkat ?? 'baik';
const dariSepuluh = (p) => (p === null || p === undefined ? '–' : Math.round(p / 10));
// Arah perubahan dalam kata. naikBaik: apakah angka naik berarti membaik.
function arah(kini, dulu, naikBaik, satuan = '') {
  if (kini === null || dulu === null || dulu === undefined || kini === undefined) return null;
  const d = kini - dulu;
  if (Math.abs(d) < 0.05) return { kata: 'Sama seperti tahun lalu', kelas: 'tetap' };
  // naikBaik null: perubahan dicatat tanpa dinilai baik atau buruk.
  if (naikBaik === null) return { kata: `${d > 0 ? 'Naik' : 'Turun'} ${angka(Math.abs(d))}${satuan} dari tahun lalu`, kelas: 'tetap' };
  const baik = d > 0 === naikBaik;
  return { kata: `${baik ? 'Membaik' : 'Memburuk'} dari tahun lalu (${d > 0 ? '+' : '−'}${angka(Math.abs(d), Number.isInteger(d) ? 0 : 1)}${satuan})`, kelas: baik ? 'naik' : 'turun' };
}
const salam = () => { const j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; };

mulaiDasbor({
  kunci: 'pimpinan', judul: 'Sekilas untuk pimpinan', kepala: false,
  render(c) {
    const { ag, lalu, a } = c;
    const kec = c.kec;
    const bidang = [
      { kunci: 'sarpras', judul: 'Ruang kelas', ikon: 'sarpras', t: temuanSarpras(ag, kec, a), besar: `${dariSepuluh(ag.ruang.layakPersen)} dari 10`, kecil: 'ruang kelas layak dipakai', rinci: `${angka(ag.ruang.kelas.rusak_berat)} ruang rusak berat, ${angka(ag.ruang.kurang)} ruang masih kurang`, ubah: arah(ag.ruang.layakPersen, lalu?.ruang.layakPersen, true, ' poin'), ke: 'dasbor/sarpras/' },
      { kunci: 'guru', judul: 'Guru', ikon: 'guru', t: temuanGuru(ag, kec, a), besar: ag.guru.kurang ? `Kurang ${angka(ag.guru.kurang)}` : 'Cukup', kecil: ag.guru.kurang ? 'guru dari yang dibutuhkan' : 'jumlah guru sesuai kebutuhan', rinci: `1 guru untuk ${angka(ag.guru.rasioMurid)} murid. ${angka(ag.guru.pensiun[0])} guru ASN pensiun tahun ini`, ubah: arah(ag.guru.kurang, lalu?.guru.kurang, false, ' guru'), ke: 'dasbor/guru/' },
      { kunci: 'bos', judul: 'Dana BOS', ikon: 'bos', t: temuanBos(ag, kec, a, c.tahun), besar: persen(ag.bos.serapan, 0), kecil: `dana BOS ${c.tahun} sudah dipakai sekolah`, rinci: `Sisa ${rupiahRingkas(ag.bos.sisa)}. ${angka(ag.bos.laporan.gugur + ag.bos.laporan.terlambat)} sekolah terlambat atau tidak melapor`, ubah: null, ke: 'dasbor/bos/' },
      { kunci: 'mutu', judul: 'Hasil belajar', ikon: 'mutu', t: temuanMutu(ag, kec, a, lalu), besar: `${angka(ag.mutu.literasi)} dan ${angka(ag.mutu.numerasi)}`, kecil: 'nilai membaca dan berhitung, dari 100', rinci: `${angka(ag.mutu.kategori.numerasi.kurang + ag.mutu.kategori.literasi.kurang)} nilai sekolah masih kategori kurang`, ubah: arah(ag.mutu.numerasi, lalu?.mutu.numerasi, true, ' poin berhitung'), ke: 'dasbor/mutu/' },
      { kunci: 'murid', judul: 'Murid', ikon: 'murid', t: temuanMurid(ag, kec, c.pdd, a, lalu), besar: angka(ag.murid.total), kecil: 'murid SD', rinci: c.pdd ? `${angka(c.pdd.ats)} anak usia SD tidak sekolah` : `${angka(ag.khusus.putus)} murid putus sekolah`, ubah: arah(ag.murid.total, lalu?.murid.total, null, ' murid'), ke: 'dasbor/murid/' },
      { kunci: 'kelembagaan', judul: 'Sekolah', ikon: 'sekolah', t: temuanKelembagaan(ag, kec), besar: angka(ag.sekolah.total), kecil: 'sekolah dasar', rinci: `${angka(ag.sekolah.akreditasi.C + ag.sekolah.akreditasi.TT)} belum akreditasi A atau B. ${angka(ag.sekolah.kepsek.Plt + ag.sekolah.kepsek.Kosong)} tanpa kepala sekolah definitif`, ubah: null, ke: 'dasbor/kelembagaan/' },
    ].map((b) => ({ ...b, tingkat: tingkatTerburuk(b.t) }));
    const hitung = (t) => bidang.filter((b) => b.tingkat === t).length;
    const putus = urutkan(bidang.flatMap((b) => b.t)).filter((t) => t.tingkat === 'kritis' || t.tingkat === 'serius').slice(0, 5);
    const kabar = bidang.flatMap((b) => b.t).filter((t) => t.tingkat === 'baik').slice(0, 3);
    const prio = urutPrioritas(c.rows, a);
    const kecPrio = c.kec.map((k) => {
      const v = prio.filter((x) => x.r.kecamatan === k.nama);
      if (!v.length) return null;
      const rata = (d) => v.reduce((t, x) => t + (x.skor[d] ?? 0), 0) / v.length;
      const alasan = Object.keys(DIMENSI).map((d) => [d, rata(d)]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([d]) => DIMENSI[d].label.toLowerCase());
      return { nama: k.nama, nilai: v.reduce((t, x) => t + x.indeks, 0) / v.length, alasan, sekolah: v.length };
    }).filter(Boolean).sort((x, y) => y.nilai - x.nilai).slice(0, 3);
    const sapaan = c.pengguna.nama.replace(/\s*\(simulasi\)/, '');
    return html`<div class="pimpinan">
      <header class="sapa"><div><p>${salam()}, ${sapaan}</p><h1>Keadaan SD ${c.wilayah}</h1><p class="redup">Tahun ajaran ${tahunAjaran(c.tahun)}. Data per ${tanggal(c.b.dibuat)}.</p></div>
        <div class="baris-tombol jangan-cetak"><button class="tombol" type="button" id="cetak">${ikon('cetak')}Cetak satu halaman</button><a class="tombol" href="${c.ke('dasbor/')}">Tampilan lengkap</a></div></header>
      <p class="kalimat-utama">Dari enam bidang, <b>${hitung('kritis')} perlu tindakan segera</b>, ${hitung('serius')} perlu perhatian, ${hitung('waspada')} dipantau, dan ${hitung('baik')} baik.</p>
      <div class="lampu-kisi">${bidang.map((b) => html`<a class="lampu ${LAMPU[b.tingkat][0]}" href="${c.ke(b.ke)}">
        <span class="status">${ikon(b.tingkat)}${LAMPU[b.tingkat][1]}</span>
        <h2>${ikon(b.ikon)}${b.judul}</h2><p class="besar">${b.besar}</p><p class="kecil-besar">${b.kecil}</p><p class="rinci">${b.rinci}</p>
        ${b.ubah ? html`<p class="ubah ${b.ubah.kelas}">${b.ubah.kata}</p>` : ''}<span class="lanjut">Lihat rincian</span></a>`)}</div>
      <section class="lembar putusan"><h2>Yang perlu Bapak/Ibu putuskan</h2>${putus.length ? html`<ol>${putus.map((t) => html`<li><div><p class="masalah">${t.judul}</p><p class="usul"><b>Usulan:</b> ${t.saran}.</p></div><div class="baris-tombol jangan-cetak"><a class="tombol utama" href="${c.ke('dasbor/tindak-lanjut/', { judul: t.saran, bidang: t.bidang, uraian: `${t.judul}. ${t.uraian}`, prioritas: t.tingkat === 'kritis' ? 'Tinggi' : 'Sedang' })}">Tugaskan</a><a class="tombol" href="${c.ke(t.tautan)}">Lihat data</a></div></li>`)}</ol>` : html`<p>Tidak ada masalah besar saat ini.</p>`}</section>
      <div class="kisi">
        <section class="lembar k6"><h2>Kecamatan yang paling perlu dibantu</h2><ol class="kec-prio">${kecPrio.map((k) => html`<li><a href="${c.ke('dasbor/pimpinan/', { kec: k.nama })}"><b>${k.nama}</b></a><span>Masalah utama: ${k.alasan.join(' dan ')}</span></li>`)}</ol><p class="kecil redup">Klik nama kecamatan untuk melihat keadaan kecamatan itu saja.</p></section>
        <section class="lembar k6"><h2>Kabar baik</h2>${kabar.length ? html`<ul class="kabar">${kabar.map((t) => html`<li>${ikon('baik')}${t.judul}</li>`)}</ul>` : html`<p class="redup">Belum ada kemajuan yang menonjol dibanding tahun lalu.</p>`}
          <h2 style="margin-top:18px">Tugas yang sedang berjalan</h2><p>${angka(c.b.tl.filter((t) => t.status !== 'Selesai').length)} tugas belum selesai, <b>${angka(c.b.tl.filter((t) => t.status !== 'Selesai' && t.tenggat && t.tenggat < hariIni()).length)} lewat tenggat</b>. <a href="${c.ke('dasbor/tindak-lanjut/')}">Lihat daftar tugas</a></p></section>
      </div>
      <details class="lembar jangan-cetak"><summary>Arti warna</summary><ul class="arti">${Object.entries(LAMPU).map(([k, [w, l]]) => html`<li><span class="lampu-titik ${w}"></span><b>${l}</b>: ${{ kritis: 'ada masalah besar yang dampaknya langsung ke murid.', serius: 'ada masalah yang perlu direncanakan penyelesaiannya.', waspada: 'ada hal kecil yang perlu diawasi.', baik: 'tidak ada masalah.' }[k]}</li>`)}</ul></details>
    </div>`;
  },
  setelah(el) { el.querySelector('#cetak')?.addEventListener('click', () => window.print()); },
});
