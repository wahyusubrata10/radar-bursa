/* Accumulation / Distribution ringkas per saham dari harga dan volume harian (deret ARUS). Pengganti broker summary yang datanya tidak tersedia gratis: yang dibandingkan hari-hari volume terbesar, bukan broker. Tidak menyentuh layar. */
'use strict';
const BANDARH = (() => {
  const N = 20, A = typeof ARUS === 'object' ? ARUS : require('./arus-hitung.js');
  /* D: ARUS.deret, h: riwayat harga (untuk volume). Hasil: { f, fase, lama, avg, sejak, jarak %, top3, top5 [bagian akumulasi 0..1], kons bagian volume 5 hari terbesar, net } */
  function ukur(D, vol) {
    const n = D.n - 1; if (n < N || D.f[n] == null) return null; const a = n - N + 1, hr = []; let V = 0, S = 0; for (let i = a; i <= n; i++) { V += D.v[i]; S += D.a[i]; if (D.v[i] > 0) hr.push(i); } if (hr.length < A.MIN_HARI && hr.length < 10) return null; if (!(V > 0)) return null;
    const fase = A.fase(D.f[n]), lama = A.lama(D, n), besar = [...hr].sort((x, y) => D.v[y] - D.v[x] || y - x);
    // Bagian akumulasi: nilai di sisi beli dibagi seluruh nilai hari-hari itu. a = tekanan (-1..1) dikali nilai
    const sisi = (k) => { let b = 0, t = 0; for (const i of besar.slice(0, k)) { b += (D.v[i] + D.a[i]) / 2; t += D.v[i]; } return t ? b / t : null; };
    // Harga rata-rata tertimbang volume sejak fase akumulasi atau distribusi dimulai. Fase baru terbaca dari 20 hari ke belakang, jadi rentangnya minimal 20 hari
    const m = Math.max(0, Math.min(a, n - lama - N + 2)), r = fase === 'n' ? a : m; let u = 0, q = 0; for (let i = r; i <= n; i++) if (vol[i] > 0) { u += D.v[i]; q += vol[i]; } const avg = q ? u / q : null;
    return { f: D.f[n], fase, lama, avg, sejak: D.t[r], jarak: avg ? (D.c[n] / avg - 1) * 100 : null, top3: sisi(3), top5: sisi(5), kons: besar.slice(0, 5).reduce((s, i) => s + D.v[i], 0) / V, net: S / N, hari: D.t[n] };
  }
  return { N, ukur };
})();
if (typeof module !== 'undefined') module.exports = BANDARH;
