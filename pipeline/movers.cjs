// Bahan market movers per saham BEI: nilai transaksi 1 hari dan 5 hari, dan apakah harganya tepat di batas auto rejection.
// Batasnya memakai aturan mesin (engine/analysis.js), sama dengan hitungan sesi ARB di plain.cjs. Saham FCA: 10% dua arah
const p3 = (x) => (x > 0 ? +x.toPrecision(3) : 0);
exports.nilai = (c, v) => { const n = c.length, j = (k) => { let a = 0; for (let i = Math.max(0, n - k); i < n; i++) if (c[i] > 0 && v[i] > 0) a += c[i] * v[i]; return p3(a); }; return [j(1), j(5)]; };
// 1: di ARA, -1: di ARB, 0: di antaranya. Harga di luar batas berarti harga acuannya bukan closing kemarin (misalnya sesudah aksi korporasi), jadi tidak dihitung
exports.ar = (A, kemarin, kini, waktu, fca) => {
  if (!(kemarin > 0 && kini > 0) || !Number.isInteger(kemarin)) return 0; let { ara, arb } = A.limits(kemarin, waktu);
  if (fca && kemarin > 10) { ara = A.rt(kemarin * 1.1, 'down'); arb = Math.max(1, A.rt(kemarin * .9, 'up')); }
  return kini === ara && ara > kemarin ? 1 : kini === arb && arb < kemarin ? -1 : 0;
};
