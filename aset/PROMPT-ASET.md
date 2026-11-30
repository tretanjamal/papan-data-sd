# Prompt aset siap pakai

Situs **sudah lengkap tanpa gambar tambahan**. Aset di bawah opsional dan mempercantik. Salin prompt apa adanya ke pembuat gambar (ChatGPT, Gemini, Midjourney, Ideogram, dan sejenisnya). Prompt ditulis dalam bahasa Inggris karena hasilnya lebih konsisten.

## Palet (selalu disertakan di prompt)

| Nama | Hex | Guna |
|---|---|---|
| Hijau papan | `#17453B` | warna utama |
| Hijau papan gelap | `#103229` | bidang dalam |
| Putih kapur | `#F3F7F1` | garis dan teks |
| Kuning pensil | `#F2B705` | penanda |
| Kayu bingkai | `#A8793C` | bingkai papan |
| Merah seragam SD | `#B3262E` | rok dan celana murid, dipakai hemat |

## Daftar aset

| No | Berkas | Ukuran | Dipakai di | Cara memasang |
|---|---|---|---|---|
| 1 | `logo-daerah.png` | 512×512, transparan | Kop laporan | **Jangan dibuat dengan AI.** Minta berkas resmi lambang daerah ke Bagian Umum/Diskominfo |
| 2 | `logo-portal.svg` atau `.png` | 512×512, transparan | Kepala situs, menu | Isi `logoPortal` di `situs/konfigurasi.js` |
| 3 | `ilustrasi-masuk.webp` | 1200×900, transparan | Halaman masuk | Isi `ilustrasiMasuk` |
| 4 | `ilustrasi-beranda.webp` | 2400×720 | Bagian bawah beranda | Isi `ilustrasiBeranda` |
| 5 | `bagikan.png` | 1200×630 | Pratinjau tautan WhatsApp/Facebook | Cukup letakkan berkasnya, dipasang otomatis saat terbit |
| 6 | Latar presentasi | 1920×1080 | Slide paparan ke pimpinan | Tidak dipakai situs |
| 7 | Poster QR | A3 tegak | Lobi dinas dan sekolah | Tidak dipakai situs |
| 8 | Spanduk peluncuran | 4:1 | Acara peluncuran | Tidak dipakai situs |
| 9 | Video pembuka | 16:9, 8 detik | Pembuka paparan | Tidak dipakai situs |

Semua berkas situs diletakkan di `situs/assets/img/`. Kompres ke bawah 300 KB (squoosh.app).

---

## 2. Logo portal

```
Minimal flat vector logo mark for an Indonesian elementary school data portal named "Papan Data SD". A wooden-framed classroom statistics board seen straight on: thin warm wood frame (#A8793C), dark green board surface (#103229), faint chalk grid lines (#F3F7F1 at low opacity) forming a small data table, one bold pencil-yellow (#F2B705) line rising across the grid, two short wooden easel legs. Geometric, crisp edges, 2 to 3 stroke weights only, readable at 32 pixels, centered with generous padding, transparent background. No text, no letters, no gradients, no shadows, no 3D, no government emblem, no Garuda.
```

## 3. Ilustrasi halaman masuk

```
Flat editorial illustration with subtle paper grain. An Indonesian education officer in a plain khaki civil-servant uniform and a school principal stand side by side in front of a large green wall-mounted school statistics board with a wooden frame, reading it together. The board shows only abstract chalk grid lines, small bar shapes and one pencil-yellow trend line, no readable text or numbers. Calm, focused mood. Restricted palette: deep board green #17453B, darker green #103229, chalk white #F3F7F1, pencil yellow #F2B705, wood #A8793C, warm brown skin tones. Simple confident shapes, no outlines, soft flat shading, isolated on a fully transparent background, 4:3 composition with the figures in the lower two thirds. No logos, no flags, no emblems, no lettering, faces simplified without photographic detail.
```

## 4. Ilustrasi lebar beranda

```
Wide panoramic flat illustration, 10:3 aspect ratio, of an Indonesian rural district seen from a slightly elevated angle in the morning: five single-storey elementary school buildings with tiled roofs and a schoolyard flagpole, scattered between terraced rice fields, coconut trees, a winding road and low hills, children in white shirts and red bottoms (#B3262E) walking to school. Thin pencil-yellow (#F2B705) connecting lines with small dots link the schools like a data network laid over the land. Palette limited to board green #17453B, mid greens, chalk white #F3F7F1, pencil yellow, wood #A8793C, small touches of red. Even horizon, quiet sky with ample empty space on the left third. Flat shapes, subtle paper texture, no text, no logos, no gradients mesh, no photorealism.
```

## 5. Gambar pratinjau tautan

```
Social sharing card, 1200x630 pixels, flat design. Full-bleed dark green school statistics board (#103229) inside a thin wooden frame (#A8793C). Faint chalk grid like a hand-ruled data table covers the right half with small chalk-white bar shapes and one pencil-yellow (#F2B705) rising line. Left half is clean empty board reserved for a headline. Exact headline text in a wide bold grotesque typeface, chalk white: "Papan Data SD". Smaller second line: "Portal data sekolah dasar". Correct spelling, no other text, no logos, no people, high contrast, safe margins of 80 pixels.
```

Bila huruf hasil AI kurang rapi, hapus bagian teks dari prompt lalu tambahkan judul lewat Canva dengan huruf **Archivo Expanded Bold**.

## 6. Latar presentasi

```
Presentation slide background, 1920x1080, flat. Deep green classroom board texture (#17453B) with very subtle chalk dust, extremely faint chalk grid lines along the right edge and bottom, a thin pencil-yellow (#F2B705) horizontal rule near the lower left. The central 80 percent is clean and even in tone for text legibility. No text, no icons, no logos, no people, no gradients.
```

## 7. Poster QR

```
A3 portrait poster layout, flat vector style. Top half: a wooden-framed green school statistics board (#103229, frame #A8793C) with chalk grid and abstract bar shapes, two Indonesian elementary pupils in white shirts and red bottoms (#B3262E) pointing at it. Bottom half: chalk-white (#F3F7F1) area with a large empty square placeholder in the center for a QR code and clear empty space above and below it for text to be added later. Pencil-yellow (#F2B705) accents only. Friendly, orderly, government public-service tone. No text, no logos, no emblem.
```

Teks yang ditambahkan sendiri: **"Lihat data sekolah di sekitar Anda"**, lalu **"Pindai untuk membuka Papan Data SD"**.

## 8. Spanduk peluncuran

```
Wide event banner, 4:1 aspect ratio, flat vector style. Deep green board background (#17453B) with faint chalk grid lines. Far left: cluster of simple elementary school buildings in lighter greens. Far right: a hand holding a yellow pencil (#F2B705) drawing a rising line across the grid. Wide empty center for headline text to be added later. Thin wood-colored (#A8793C) border. No text, no logos, no emblem, no gradients.
```

## 9. Video pembuka (Veo, Kling, Runway)

```
8 second 16:9 shot, locked-off camera. A clean green classroom statistics board in a wooden frame, warm morning light from a side window. An unseen hand draws a neat chalk table grid, then short chalk bars appear one by one, then a yellow pencil line rises smoothly across the bars from left to right and stops. Chalk dust floats softly in the light. Realistic materials, calm documentary mood, natural classroom ambience, no people in frame except the hand, no readable text, no numbers, no logos.
```

---

## Memeriksa hasil sebelum dipakai

- Tidak ada lambang negara, lambang daerah, atau logo kementerian buatan AI. Lambang resmi hanya dari berkas resmi.
- Tidak ada tulisan atau angka acak yang dapat terbaca sebagai data.
- Seragam murid SD putih-merah, tidak ada atribut yang menyinggung.
- Tidak memakai wajah orang sungguhan tanpa izin, terutama anak.
- Teks tetap terbaca bila gambar dipasang di belakangnya.
