/* Stress test: penurunan indeks terdalam, dan akibatnya ke satu susunan saham. Tanpa layar, dipakai pipeline/stres.cjs dan stres.js */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.STRESH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, N = 20, MIN = .04;
  // Penurunan terdalam dari closing ke closing dalam paling lama N hari bursa, tidak saling tumpang tindih. Hasil: [[indeks awal, indeks akhir, turun dalam pecahan]], terdalam lebih dulu
  function turun(c, banyak, maks = N) { const l = [], o = []; for (let i = 0; i < c.length; i++) for (let k = 1; k <= maks && i + k < c.length; k++) { const r = c[i + k] / c[i] - 1; if (r <= -MIN) l.push([i, i + k, r]); } l.sort((a, b) => a[2] - b[2] || a[0] - b[0]); for (const x of l) { if (o.length >= banyak) break; if (o.every((y) => x[1] < y[0] || x[0] > y[1])) o.push(x); } return o; }
  // Return portofolio (pecahan) di satu episode. L: [{ s, v: nilai rupiah, us }]; D: { kode: [beta, return persen tiap episode] }; ep: [awal, akhir, IHSG, S&P 500, kurs]. Saham tanpa harga di episode itu memakai beta kali indeksnya
  function episode(L, D, ep, k) {
    const l = L.map((x) => { const d = D[x.s] || [], ix = x.us ? ep[3] : ep[2]; let r = d[k + 1], kira = false; if (!ada(r)) { if (!ada(d[0]) || !ada(ix)) return { ...x, r: null }; r = Math.max(-100, d[0] * ix); kira = true; } if (x.us) r = ((1 + r / 100) * (1 + (ep[4] || 0) / 100) - 1) * 100; return { ...x, r, kira }; });
    const pakai = l.filter((x) => x.r !== null), v = pakai.reduce((a, x) => a + x.v, 0); return v > 0 ? { r: pakai.reduce((a, x) => a + x.v * x.r, 0) / v, v, l: l.sort((a, b) => (a.r === null) - (b.r === null) || a.v * a.r - b.v * b.r), kira: l.filter((x) => x.kira).map((x) => x.s), tanpa: l.filter((x) => x.r === null).map((x) => x.s) } : null;
  }
  // Pasar turun x persen: nilai kali beta. L sudah dari satu pasar
  function pasar(L, D, x) { const l = L.map((a) => ({ ...a, b: D[a.s] && ada(D[a.s][0]) ? D[a.s][0] : null })), y = l.filter((a) => a.b !== null), v = y.reduce((s, a) => s + a.v, 0); return v > 0 ? { v, beta: y.reduce((s, a) => s + a.v * a.b, 0) / v, u: -y.reduce((s, a) => s + Math.min(a.v, (a.v * a.b * x) / 100), 0), l: y.map((a) => ({ ...a, u: -Math.min(a.v, (a.v * a.b * x) / 100) })).sort((a, b) => a.u - b.u), tanpa: l.filter((a) => a.b === null).map((a) => a.s) } : null; }
  /* Rentang 80% di sekitar perkiraan r (persen, negatif): rk dari pipeline, v: nilai tiap saham. Jumlah saham efektif 1 / jumlah kuadrat bobot. Hasil: [bawah, atas] dalam persen, atau null */
  function rentang(rk, r, v) { if (!rk || !Array.isArray(rk.sd) || !rk.sd.length || !rk.sd.every((x) => Array.isArray(x) && x.length === 3 && x.every(ada))) return null; const t = v.reduce((a, x) => a + x, 0), n = 1 / v.reduce((a, x) => a + (x / t) ** 2, 0), l = rk.sd, i = Math.max(0, l.findLastIndex ? l.findLastIndex((x) => x[0] <= n + 1e-9) : l.filter((x) => x[0] <= n + 1e-9).length - 1), a = l[i], b = l[i + 1] || a, f = b === a ? 0 : (n - a[0]) / (b[0] - a[0]); return [1, 2].map((k) => Math.max(-100, r + a[k] + (b[k] - a[k]) * f)); }
  const utuh = (j) => !!j && Array.isArray(j.ep) && j.ep.length > 0 && j.ep.every((e) => Array.isArray(e) && ada(e[0]) && e[1] > e[0] && (ada(e[2]) || ada(e[3]))) && !!j.d && typeof j.d === 'object' && Object.values(j.d).every((x) => Array.isArray(x) && x.length === j.ep.length + 1 && x.every((y) => y === null || ada(y)));
  return { N, turun, episode, pasar, rentang, utuh };
});
