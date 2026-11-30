import { html, $, $$, param } from '../../inti/dom.js';
import { mulaiDasbor } from '../../komponen/kerangka-dasbor.js';
import { grafik } from '../../komponen/grafik.js';
import { tabel } from '../../komponen/tabel.js';
import { lembar, metode } from '../../komponen/umum.js';
import { DIMENSI, bobotBawaan, bacaBobot, urutPrioritas } from '../../layanan/prioritas.js';
import { angka } from '../../inti/format.js';

let bobot = bacaBobot(Object.fromEntries(Object.keys(DIMENSI).map((k) => [`b_${k}`, param(`b_${k}`) ?? undefined])));
mulaiDasbor({
  kunci: 'prioritas', judul: 'Prioritas intervensi', tanya: 'Urutan sekolah yang paling membutuhkan intervensi. Ubah bobot sesuai fokus kebijakan, daftar menyesuaikan.',
  render(c) {
    const u = urutPrioritas(c.rows, c.a, bobot).map((x, i) => ({ ...x, no: i + 1 }));
    const tot = Object.values(bobot).reduce((a, b) => a + b, 0) || 1;
    const kec = c.kec.map((k) => { const v = u.filter((x) => x.r.kecamatan === k.nama); return { nama: k.nama, v: v.length ? v.reduce((t, x) => t + x.indeks, 0) / v.length : null, n: v.filter((x) => x.no <= 20).length }; }).filter((x) => x.v !== null).sort((x, y) => y.v - x.v);
    return html`${lembar('Bobot kebijakan', 'Bobot dinormalkan otomatis. Alamat halaman menyimpan pilihan Anda, jadi bisa dibagikan ke rekan.', html`<form id="bobot"><div class="bobot">${Object.entries(DIMENSI).map(([k, d]) => html`<div><label for="b-${k}"><span>${d.label}</span><output>${angka((bobot[k] / tot) * 100)}%</output></label><input type="range" id="b-${k}" name="${k}" min="0" max="50" step="5" value="${Math.min(50, bobot[k])}"><p>${d.penjelasan}</p></div>`)}</div><div style="margin-top:14px"><button type="button" class="tombol mini" id="bawaan">Kembalikan bobot awal</button></div></form>`)}
    <div class="kisi"><div class="lembar k5">${grafik({ jenis: 'batang', judul: 'Rata-rata indeks per kecamatan', format: 'desimal', kategori: kec.map((x) => x.nama), seri: [{ nama: 'Indeks', warna: 1, nilai: kec.map((x) => x.v) }], tip: (i) => [{ nilai: angka(kec[i].n), nama: 'sekolah masuk 20 besar' }] })}</div>
    <div class="lembar k7">${grafik({ jenis: 'batang', judul: 'Dua puluh sekolah teratas', sub: 'Sumbangan tiap dimensi terhadap indeks', format: 'desimal', padat: true, kategori: u.slice(0, 20).map((x) => x.r.nama), tautan: u.slice(0, 20).map((x) => c.ke('dasbor/sekolah/', { npsn: x.r.npsn })), seri: Object.entries(DIMENSI).map(([k, d], i) => ({ nama: d.label, warna: i + 1, nilai: u.slice(0, 20).map((x) => { const p = Object.keys(bobot).reduce((t, y) => t + (x.skor[y] === null ? 0 : bobot[y]), 0); return x.skor[k] === null || !p ? 0 : (x.skor[k] * bobot[k]) / p; }) })) })}</div>
    ${lembar('Daftar lengkap', 'Skor 0–100 per dimensi, makin tinggi makin mendesak.', tabel({ judul: 'Prioritas', baris: u, per: 25, unduh: `prioritas-${c.tahun}`, kolom: [{ judul: 'No', angka: true, nilai: (x) => x.no }, { judul: 'Sekolah', nilai: (x) => x.r.nama, tampil: (x) => c.sekolah(x.r) }, { judul: 'Kecamatan', nilai: (x) => x.r.kecamatan }, { judul: 'Indeks', nilai: (x) => x.indeks, tampil: (x) => html`<span class="skor-batang"><i style="--w:${x.indeks}%"></i>${angka(x.indeks)}</span>` }, ...Object.entries(DIMENSI).map(([k, d]) => ({ judul: d.label, angka: true, nilai: (x) => x.skor[k], tampil: (x) => angka(x.skor[k]) })), { judul: 'Murid', angka: true, nilai: (x) => x.r.murid?.total ?? null, tampil: (x) => angka(x.r.murid?.total) }] }))}</div>
    ${metode(['Skor tiap dimensi dihitung terhadap standar, bukan peringkat. Perbaikan di satu sekolah tidak mengubah skor sekolah lain.', 'Dimensi yang belum ada datanya dikeluarkan dari perhitungan, bukan dianggap nol.', 'Indeks membantu menyaring. Keputusan akhir tetap memerlukan verifikasi lapangan.'])}`;
  },
  setelah(el, c, ulang) {
    const simpan = () => {
      const u = new URL(location.href), b0 = bobotBawaan();
      for (const [k, v] of Object.entries(bobot)) { if (v !== b0[k]) u.searchParams.set(`b_${k}`, v); else u.searchParams.delete(`b_${k}`); }
      history.replaceState(null, '', u);
      const y = scrollY, fokus = document.activeElement?.id;
      ulang(); scrollTo(0, y);
      if (fokus) document.getElementById(fokus)?.focus({ preventScroll: true });
    };
    $('#bobot', el).addEventListener('input', () => { const t = $$('input', el).filter((i) => i.type === 'range'), n = t.reduce((a, i) => a + Number(i.value), 0) || 1; t.forEach((i) => { $('output', i.parentElement).textContent = `${angka((i.value / n) * 100)}%`; }); });
    $('#bobot', el).addEventListener('change', () => { bobot = Object.fromEntries($$('#bobot input', el).map((i) => [i.name, Number(i.value)])); if (Object.values(bobot).every((v) => !v)) bobot = bobotBawaan(); simpan(); });
    $('#bawaan', el).addEventListener('click', () => { bobot = bobotBawaan(); simpan(); });
  },
});
