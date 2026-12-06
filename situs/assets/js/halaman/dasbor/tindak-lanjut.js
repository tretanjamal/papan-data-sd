import { html, $, pasang, param, roti, unduh, keCsv } from '../../inti/dom.js';
import { mulaiDasbor, wajibMasuk } from '../../komponen/kerangka-dasbor.js';
import { papanAngka, lencana, opsi } from '../../komponen/umum.js';
import { tlSimpan, tlCatatan, tlHapus } from '../../inti/data.js';
import { PILIHAN_TL } from '../../inti/skema.js';
import { angka, tanggal, waktu, hariIni } from '../../inti/format.js';

const saring = { bidang: '', penanggung: '' };
let terbukaAwal = Boolean(param('baru') || param('judul'));
const telat = (t) => t.status !== 'Selesai' && t.tenggat && t.tenggat < hariIni();
const TP = { Tinggi: 'kritis', Sedang: 'waspada', Rendah: null };

mulaiDasbor({
  kunci: 'tindak', judul: 'Tindak lanjut', saring: false, tanya: 'Daftar keputusan dan pekerjaan yang lahir dari temuan data, sampai selesai.',
  tombol: () => html`<button class="tombol" type="button" id="csv">Unduh CSV</button><button class="tombol utama" type="button" id="baru">Tambah tindak lanjut</button>`,
  render(c) {
    const semua = c.b.tl, t = semua.filter((x) => (!saring.bidang || x.bidang === saring.bidang) && (!saring.penanggung || x.penanggung === saring.penanggung));
    const pj = [...new Set(semua.map((x) => x.penanggung).filter(Boolean))].sort();
    const aktif = semua.filter((x) => x.status !== 'Selesai');
    return html`${papanAngka([{ label: 'Belum selesai', nilai: angka(aktif.length) }, { label: 'Lewat tenggat', nilai: angka(semua.filter(telat).length) }, { label: 'Prioritas tinggi', nilai: angka(aktif.filter((x) => x.prioritas === 'Tinggi').length) }, { label: 'Selesai', nilai: angka(semua.length - aktif.length), ket: semua.length ? `${angka(((semua.length - aktif.length) / semua.length) * 100)}% dari seluruhnya` : '' }])}
    <div class="pemilih"><div class="isian"><label for="sb">Bidang</label><select id="sb">${opsi([['', 'Semua bidang'], ...PILIHAN_TL.bidang.map((b) => [b, b])], saring.bidang)}</select></div><div class="isian"><label for="sp">Penanggung jawab</label><select id="sp">${opsi([['', 'Semua'], ...pj.map((p) => [p, p])], saring.penanggung)}</select></div></div>
    <div class="tl-kolom">${PILIHAN_TL.status.map((s) => { const d = t.filter((x) => x.status === s).sort((x, y) => (x.tenggat || '9999').localeCompare(y.tenggat || '9999')); return html`<div><h2><span>${s}</span><span class="redup">${d.length}</span></h2>${d.length ? d.map((x) => html`<button type="button" class="tl-kartu" data-id="${x.id}"><b>${x.judul}</b><span>${x.penanggung || 'Belum ada penanggung jawab'}</span><div class="bawah">${TP[x.prioritas] ? lencana(TP[x.prioritas], x.prioritas) : html`<span class="lencana">${x.prioritas}</span>`}<span class="lencana">${x.bidang}</span>${telat(x) ? lencana('kritis', `Lewat ${tanggal(x.tenggat)}`) : x.tenggat && x.status !== 'Selesai' ? html`<span>${tanggal(x.tenggat)}</span>` : ''}</div></button>`) : html`<p class="redup kecil">Tidak ada.</p>`}</div>`; })}</div><dialog id="dlg"></dialog>`;
  },
  setelah(el, c, ulang) {
    const dlg = $('#dlg', el);
    const ganti = (x) => { const i = c.b.tl.findIndex((y) => y.id === x.id); if (i < 0) c.b.tl.push(x); else c.b.tl[i] = x; };
    const isian = (k, l, v, x = '') => html`<div class="isian"><label for="t-${k}">${l}</label><input id="t-${k}" name="${k}" value="${v ?? ''}" ${x}></div>`;
    const pilihan = (k, l, v, daftar = PILIHAN_TL[k]) => html`<div class="isian"><label for="t-${k}">${l}</label><select id="t-${k}" name="${k}">${opsi(daftar.map((p) => [p, p]), v)}</select></div>`;
    // Akun PJ hanya dapat memilih bidang dalam lingkupnya; server memeriksa ulang.
    const bidangBoleh = (v) => PILIHAN_TL.bidang.filter((x) => !c.lingkup || c.lingkup.bidang === '*' || c.lingkup.bidang.includes(x) || x === v);
    const galat = (g) => { if (g.kode === 'SESI') { wajibMasuk(); return; } pasang($('#t-pesan', dlg), html`<p class="pesan galat">${g.kode ? g.message : 'Terjadi kesalahan. Coba lagi.'}</p>`); };
    const buka = (t) => {
      const lama = Boolean(t.id);
      pasang(dlg, html`<form method="dialog" id="tf"><h2 style="font-size:20px">${lama ? t.id : 'Tambah tindak lanjut'}</h2><div id="t-pesan" role="alert"></div>${isian('judul', 'Judul', t.judul, html`type="text" required maxlength="200"`)}
        <div class="dua-kolom">${pilihan('bidang', 'Bidang', t.bidang ?? bidangBoleh()[0], bidangBoleh(t.bidang))}${pilihan('prioritas', 'Prioritas', t.prioritas ?? 'Sedang')}${pilihan('status', 'Status', t.status ?? 'Baru')}</div>
        <div class="dua-kolom">${isian('penanggung', 'Penanggung jawab', t.penanggung ?? (lama ? '' : c.lingkup?.nama), html`type="text" maxlength="120"`)}${isian('tenggat', 'Tenggat', t.tenggat, html`type="date"`)}</div>
        <div class="dua-kolom"><div class="isian"><label for="t-kecamatan">Kecamatan</label><select id="t-kecamatan" name="kecamatan">${opsi([['', 'Semua'], ...c.b.kecamatan.map((k) => [k.nama, k.nama])], t.kecamatan ?? '')}</select></div>${isian('npsn', 'NPSN (bila satu sekolah)', t.npsn, html`type="text" inputmode="numeric" pattern="[0-9]{8}" title="8 angka" maxlength="8"`)}</div>
        <div class="isian"><label for="t-uraian">Uraian</label><textarea id="t-uraian" name="uraian" maxlength="4000">${t.uraian ?? ''}</textarea></div>
        ${lama ? html`<div><h3 style="font-size:16px;margin-bottom:8px">Catatan perkembangan</h3>${t.catatan.length ? html`<ul class="temuan">${t.catatan.map((k) => html`<li style="grid-template-columns:1fr"><div>${k.isi}<div class="redup kecil">${k.oleh}, ${waktu(k.pada)}</div></div></li>`)}</ul>` : html`<p class="redup">Belum ada catatan.</p>`}<div class="isian" style="margin-top:8px"><label for="t-catatan" class="sr">Catatan baru</label><textarea id="t-catatan" maxlength="2000" placeholder="Tulis perkembangan terbaru" style="min-height:64px"></textarea></div><p class="redup kecil" style="margin-top:8px">Dibuat ${t.dibuat_oleh}, ${waktu(t.dibuat_pada)}</p></div>` : ''}
        <div class="baris-tombol"><button class="tombol utama" id="t-simpan">Simpan</button><button type="button" class="tombol" id="t-batal">Batal</button>${lama && c.pengguna.peran !== 'operator' ? html`<button type="button" class="tombol hantu bahaya" id="t-hapus" style="margin-left:auto">Hapus</button>` : ''}</div></form>`);
      dlg.showModal();
      const kunci = (v) => dlg.querySelectorAll('button').forEach((b) => { b.disabled = v; });
      $('#t-batal', dlg).addEventListener('click', () => dlg.close());
      $('#tf', dlg).addEventListener('submit', async (e) => {
        e.preventDefault();
        const isi = Object.fromEntries(new FormData(e.target)), cat = $('#t-catatan', dlg)?.value.trim();
        kunci(true);
        try {
          let hasil = await tlSimpan({ ...isi, ...(lama ? { id: t.id } : {}) });
          if (cat) hasil = await tlCatatan(hasil.id, cat);
          ganti(hasil); dlg.close(); ulang(); roti('Tindak lanjut disimpan.');
        } catch (g) { kunci(false); galat(g); }
      });
      $('#t-hapus', dlg)?.addEventListener('click', async (e) => {
        if (!e.target.dataset.yakin) { e.target.dataset.yakin = '1'; e.target.textContent = 'Klik lagi untuk menghapus permanen'; return; }
        kunci(true);
        try { await tlHapus(t.id); c.b.tl.splice(c.b.tl.findIndex((y) => y.id === t.id), 1); dlg.close(); ulang(); roti('Tindak lanjut dihapus.'); } catch (g) { kunci(false); galat(g); }
      });
    };
    $('#baru', el).addEventListener('click', () => buka({}));
    $('#csv', el).addEventListener('click', () => unduh('tindak-lanjut.csv', keCsv(['ID', 'Judul', 'Bidang', 'Prioritas', 'Status', 'Penanggung jawab', 'Tenggat', 'Kecamatan', 'NPSN', 'Uraian'], c.b.tl.map((t) => [t.id, t.judul, t.bidang, t.prioritas, t.status, t.penanggung, t.tenggat, t.kecamatan, t.npsn, t.uraian]))));
    $('#sb', el).addEventListener('change', (e) => { saring.bidang = e.target.value; ulang(); });
    $('#sp', el).addEventListener('change', (e) => { saring.penanggung = e.target.value; ulang(); });
    $('.tl-kolom', el).addEventListener('click', (e) => { const k = e.target.closest('[data-id]'); if (k) buka(c.b.tl.find((t) => t.id === k.dataset.id)); });
    if (terbukaAwal) {
      terbukaAwal = false;
      const p = (k) => param(k) ?? '';
      buka({ judul: p('judul'), bidang: p('bidang') || undefined, uraian: p('uraian'), prioritas: p('prioritas') || undefined, npsn: p('npsn'), kecamatan: p('kecamatan') || p('kec') });
      history.replaceState(null, '', location.pathname);
    }
  },
});
