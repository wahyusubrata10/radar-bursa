/* Chart Twin: bentuk chart yang dinormalkan dan kemiripannya. Dipakai pipeline/twin.cjs, twin-uji.cjs, dan layarnya */
'use strict';
const TWINH = (() => {
  const JENDELA = [20, 60, 120], TITIK = 20, MAJU = 60, N = 40;
  // y: log harga W hari. Rata-rata per ruas, dikurangi rata-ratanya, panjang vektor 1: perkalian titik dua bentuk = korelasi
  const bentuk = (y, a, W, o = new Float32Array(TITIK), k = 0) => { let m = 0; for (let i = 0; i < TITIK; i++) { const x0 = a + Math.floor((i * W) / TITIK), x1 = a + Math.floor(((i + 1) * W) / TITIK); let s = 0; for (let j = x0; j < x1; j++) s += y[j]; o[k + i] = s / (x1 - x0); m += o[k + i] / TITIK; } let n = 0; for (let i = 0; i < TITIK; i++) { o[k + i] -= m; n += o[k + i] ** 2; } n = Math.sqrt(n); if (!(n > 1e-6)) return null; for (let i = 0; i < TITIK; i++) o[k + i] /= n; return o; };
  const gejolak = (y, a, W) => { let s = 0; for (let j = a + 1; j < a + W; j++) s += (y[j] - y[j - 1]) ** 2; return Math.sqrt(s / (W - 1)); };
  const kuantil = (l, q) => { const s = [...l].sort((a, b) => a - b), x = (s.length - 1) * q, i = Math.floor(x); return s[i] + (s[Math.min(s.length - 1, i + 1)] - s[i]) * (x - i); };
  /* t: [{ m: [log harga maju x 1000 tiap 2 hari] }] -> ringkasan pada hari ke-h (20, 40, atau 60) */
  const ringkas = (t, h) => { const l = t.map((x) => Math.exp(x.m[h / 2 - 1] / 1000) - 1); return { n: l.length, naik: l.filter((x) => x > 0).length, p10: kuantil(l, .1), p25: kuantil(l, .25), p50: kuantil(l, .5), p75: kuantil(l, .75), p90: kuantil(l, .9) }; };
  // Kelompok rekam jejak yang memuat bagian twin yang naik (0-1)
  const kelompok = (kal, x) => kal.find((b, i) => x < b[0] || i === kal.length - 1);
  return { JENDELA, TITIK, MAJU, N, bentuk, gejolak, kuantil, ringkas, kelompok };
})();
if (typeof module !== 'undefined') module.exports = TWINH;
