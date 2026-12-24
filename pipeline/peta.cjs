// Menyusun peta pasar: petak persegi yang rapi (sektor, lalu saham di dalamnya). Luas petak mengikuti ramainya transaksi.
// Cara: treemap "squarified", yaitu petak ditata per baris dan sebisanya mendekati bujur sangkar.
const tata = (w, x, y, W, H) => {
  const S = w.reduce((a, b) => a + b, 0), l = w.map((v, i) => [i, (v / S) * W * H]).sort((a, b) => b[1] - a[1] || a[0] - b[0]), o = []; let k = 0;
  while (k < l.length) {
    const s = Math.min(W, H), buruk = (r) => { const t = r.reduce((a, b) => a + b[1], 0); return Math.max(...r.map(([, a]) => Math.max((s * s * a) / (t * t), (t * t) / (s * s * a)))); };
    let r = [l[k]]; while (k + r.length < l.length && buruk([...r, l[k + r.length]]) <= buruk(r)) r.push(l[k + r.length]); k += r.length;
    const t = r.reduce((a, b) => a + b[1], 0), tebal = t / s; let p = 0; for (const [i, a] of r) { const q = a / tebal; o[i] = W >= H ? [x, y + p, tebal, q] : [x + p, y, q, tebal]; p += q; }
    if (W >= H) { x += tebal; W -= tebal; } else { y += tebal; H -= tebal; }
  }
  return o;
};
exports.tata = tata;
// stocks: [{s, sec, val}] -> [{n: sektor, p: poligon datar, c: [[kode, poligon datar]]}]
exports.map = (stocks, W = 1000, H = 1400) => {
  const by = {}; for (const s of stocks) (by[s.sec] ||= []).push(s); const size = (s) => Math.max(3, Math.min(30, Math.sqrt((s.val || 0) / 1e9))) + 2, secs = Object.keys(by).sort();
  const datar = ([x, y, w, h]) => { const a = Math.round(x), b = Math.round(y), c = Math.round(x + w), d = Math.round(y + h); return [a, b, c, b, c, d, a, d]; }, kotak = tata(secs.map((k) => by[k].reduce((a, s) => a + size(s), 0)), 0, 0, W, H);
  return secs.map((k, i) => { const l = by[k].sort((a, b) => (a.s < b.s ? -1 : 1)); return { n: k, p: datar(kotak[i]), c: tata(l.map(size), ...kotak[i]).map((c, j) => [l[j].s, datar(c)]) }; });
};
