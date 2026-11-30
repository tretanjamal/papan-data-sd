// Skrip biasa di <head> agar tema terpasang sebelum halaman tampil.
(function () {
  try {
    if (localStorage.getItem('papan-tema') === 'gelap') document.documentElement.dataset.tema = 'gelap';
  } catch (e) { /* penyimpanan diblokir: pakai tema terang */ }
})();
