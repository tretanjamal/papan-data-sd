// Aturan isian data. Satu sumber untuk layar input, unggah Excel, dan Apps Script:
// `npm run skema-gs` menyalin berkas ini apa adanya (tanpa kata export) ke Skema.gs.
// Karena itu ditulis tanpa import dan tanpa fitur yang tidak ada di Apps Script.

function rapiTeks(t) { return String(t === null || t === undefined ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }

// Angka boleh angka atau teks gaya Indonesia: 1.234.567 atau 12,5 atau Rp 1.000.
export function bacaAngka(v) {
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
export function nilaiSel(v, k) {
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

export function bakukanBaris(s, mentah) {
  const o = {};
  s.kolom.forEach(function (k) { o[k.k] = nilaiSel(mentah[k.k], k); });
  return o;
}

export function kunciBaris(s, o) {
  return s.kunci.map(function (k) { return rapiTeks(o[k]); }).join('|');
}

// rujukan: { npsn: {npsn: true}, kecamatan: {nama: true} } atau null untuk melewati cek rujukan.
export function periksaBaris(nama, s, o, rujukan) {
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
