/* Fear & Greed: komponen, zona, dan hitungannya. Tanpa layar, dipakai pipeline/sentimen.cjs dan sentimen.js */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.SENTIH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, JENDELA = 500, MIN = 250;
  // [nama, isi, cara tulis nilainya]. Semuanya sudah dibalik bila perlu: skor tinggi selalu berarti greed
  const KOMPONEN = {
    mom: ['Momentum', 'Indeks terhadap MA125', 'pct'],
    lebar: ['Market breadth', 'Saham di atas MA50', 'p'],
    puncak: ['52W high vs low', 'Selisih saham 52W high dan 52W low, 10 hari', 'poin'],
    vol: ['Volatilitas', 'Volatilitas 20 hari, disetahunkan', 'p'],
    arus: ['Volume', 'Porsi transaksi di saham yang naik, 10 hari', 'p'],
    aman: ['Safe haven', 'Return indeks dikurangi return emas, 20 hari', 'poin'],
    kurs: ['Rupiah', 'Rupiah terhadap dolar, 20 hari', 'pct'],
  }, KUNCI = Object.keys(KOMPONEN), BALIK = ['vol'];
  const ZONA = [['Extreme fear', 25], ['Fear', 45], ['Neutral', 56], ['Greed', 76], ['Extreme greed', 101]], zona = (v) => ZONA.findIndex((z) => v < z[1]);
  // Persentil nilai hari itu di antara JENDELA hari terakhir termasuk hari itu. Hari sesudahnya tidak ikut dihitung
  function persentil(v, balik) { return v.map((x, i) => { if (!ada(x)) return null; const l = v.slice(Math.max(0, i - JENDELA + 1), i + 1).filter(ada); if (l.length < MIN) return null; let k = 0, s = 0; for (const y of l) if (y < x) k++; else if (y === x) s++; const p = ((k + (s - 1) / 2) / (l.length - 1)) * 100; return balik ? 100 - p : p; }); }
  const rerata = (v, n) => { let s = 0, c = 0; return v.map((x, i) => { if (ada(x)) { s += x; c++; } if (i >= n && ada(v[i - n])) { s -= v[i - n]; c--; } return i >= n - 1 && c === n ? s / n : null; }); };
  /* c: closing indeks; naik: porsi transaksi di saham yang naik (0..1); di50: porsi saham di atas MA50; tl: selisih high dan low (0..1); emas, kurs: closing di hari yang sama, boleh kosong */
  function nilai({ c, naik, di50, tl, emas, kurs }) {
    const m = rerata(c, 125), r = c.map((x, i) => (i ? Math.log(x / c[i - 1]) : null)), k20 = (v, i) => (i >= 20 && v && v[i] > 0 && v[i - 20] > 0 ? (v[i] / v[i - 20] - 1) * 100 : null), per = (v) => v.map((x) => (ada(x) ? x * 100 : null));
    const vol = c.map((_, i) => { if (i < 20) return null; const l = r.slice(i - 19, i + 1), u = l.reduce((a, x) => a + x, 0) / 20; return Math.sqrt((l.reduce((a, x) => a + (x - u) ** 2, 0) / 19) * 252) * 100; });
    return { mom: c.map((x, i) => (m[i] ? (x / m[i] - 1) * 100 : null)), lebar: per(di50), puncak: per(rerata(tl, 10)), vol, arus: per(rerata(naik, 10)), aman: emas ? c.map((_, i) => { const a = k20(c, i), b = k20(emas, i); return a === null || b === null ? null : a - b; }) : null, kurs: kurs ? c.map((_, i) => { const b = k20(kurs, i); return b === null ? null : (1 / (1 + b / 100) - 1) * 100; }) : null };
  }
  // Indeks: rata-rata sederhana semua persentil, minimal lima komponen
  function indeks(n) { const K = KUNCI.filter((k) => n[k]), p = Object.fromEntries(K.map((k) => [k, persentil(n[k], BALIK.includes(k))])), t = n[K[0]].length, v = []; for (let i = 0; i < t; i++) { const l = K.map((k) => p[k][i]).filter((x) => x !== null); v.push(l.length >= 5 ? l.reduce((a, x) => a + x, 0) / l.length : null); } return { v, p }; }
  return { JENDELA, MIN, KOMPONEN, KUNCI, ZONA, zona, persentil, rerata, nilai, indeks };
});
