/* Trailing stop: level exit yang naik mengikuti harga. Dipakai layar (trail.js), pipeline (trail.cjs), dan tes.
   d: { h, l, c } sejajar. Tiap deret memuat level di penutupan hari itu; exit bila closing di bawahnya */
(function (akar, buat) { if (typeof module === 'object' && module.exports) module.exports = buat(); else akar.TRAILH = buat(); })(this, () => {
  'use strict';
  const ada = Number.isFinite, kosong = (n) => new Array(n).fill(NaN);
  const JENIS = { ce: ['Chandelier', 'High 22 hari dikurangi 3 ATR, tidak pernah turun selama uptrend'], lo: ['Low 20 hari', 'Harga terendah 20 hari sebelumnya'], ma: ['MA50', 'Simple moving average 50 hari'] };
  const N = 22, KALI = 3;
  function chandelier(d, n = N, k = KALI) {
    const m = d.c.length, o = kosong(m); let a = NaN, s = 0;
    for (let i = 0; i < m; i++) {
      const tr = i ? Math.max(d.h[i] - d.l[i], Math.abs(d.h[i] - d.c[i - 1]), Math.abs(d.l[i] - d.c[i - 1])) : d.h[i] - d.l[i]; if (i < n) { s += tr; if (i === n - 1) a = s / n; } else a = (a * (n - 1) + tr) / n; if (i < n - 1) continue;
      let hh = -Infinity; for (let j = i - n + 1; j <= i; j++) if (d.h[j] > hh) hh = d.h[j]; const x = hh - k * a; o[i] = ada(o[i - 1]) && d.c[i - 1] >= o[i - 1] ? Math.max(o[i - 1], x) : x;
    }
    return o;
  }
  const low = (d, n = 20) => { const o = kosong(d.c.length); for (let i = n; i < o.length; i++) { let x = Infinity; for (let j = i - n; j < i; j++) if (d.l[j] < x) x = d.l[j]; o[i] = x; } return o; };
  const ma = (d, n = 50) => { const o = kosong(d.c.length); let s = 0; for (let i = 0; i < o.length; i++) { s += d.c[i]; if (i >= n) s -= d.c[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
  const deret = (d) => ({ ce: chandelier(d), lo: low(d), ma: ma(d) });
  // Berapa hari berturut-turut closing sudah di bawah level, sampai hari terakhir
  const tembus = (d, v) => { let i = d.c.length - 1, n = 0; while (i >= 0 && ada(v[i]) && d.c[i] < v[i]) { n++; i--; } return n; };
  // Dibulatkan ke atas ke fraksi harga: closing di bawah angka ini sama artinya dengan closing di bawah levelnya
  const tik = (p, us) => { const t = us ? .01 : p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25; return Math.round(Math.ceil(p / t - 1e-6) * t * 100) / 100; };
  const utuh = (x) => Array.isArray(x) && x.length === 6 && x.every((v, i) => (i < 3 ? v === null || (ada(v) && v > 0) : Number.isInteger(v) && v >= 0));
  return { JENIS, chandelier, low, ma, deret, tembus, tik, utuh };
});
