// Menyusun peta pasar: petak alami bersarang (sektor, lalu saham di dalamnya). Luas petak mengikuti ramainya transaksi.
// Dihitung di sini, bukan di HP. Cara: diagram pangkat (Voronoi berbobot) dengan titik digeser ke pusat petaknya berulang kali.
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
const center = (p) => { const A = area(p); if (Math.abs(A) < 1e-9) return p[0]; let x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], k = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; } return [x / (6 * A), y / (6 * A)]; };
// Potong poligon dengan setengah bidang a*x + b*y <= c
const cut = (p, a, b, c) => { const o = []; for (let i = 0; i < p.length; i++) { const s = p[i], e = p[(i + 1) % p.length], ds = a * s[0] + b * s[1] - c, de = a * e[0] + b * e[1] - c; if (ds <= 0) o.push(s); if (ds < 0 !== de < 0 && ds !== de) { const t = ds / (ds - de); o.push([s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t]); } } return o; };
const rand = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function split(poly, w, seed) {
  const n = w.length; if (n === 1) return [poly]; const sum = w.reduce((a, b) => a + b, 0), A = Math.abs(area(poly)), goal = w.map((x) => (x / sum) * A); const rnd = rand(seed), C = center(poly);
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const inside = (p) => { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], k = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); if (k && s && Math.sign(k) !== s) return false; s = s || Math.sign(k); } return true; };
  const pt = w.map(() => { for (let k = 0; k < 200; k++) { const p = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)]; if (inside(p)) return p; } return [C[0] + rnd(), C[1] + rnd()]; }); const r = goal.map((g) => g / Math.PI * 0.5); let cells;
  for (let it = 0; it < 260; it++) {
    cells = pt.map((p, i) => { let c = poly; for (let j = 0; j < n && c.length; j++) if (j !== i) { const q = pt[j]; c = cut(c, 2 * (q[0] - p[0]), 2 * (q[1] - p[1]), q[0] ** 2 + q[1] ** 2 - r[j] - (p[0] ** 2 + p[1] ** 2 - r[i])); } return c; });
    if (it === 259) break;
    for (let i = 0; i < n; i++) { if (cells[i].length < 3) { r[i] += goal[i] * 0.3; pt[i] = [pt[i][0] + (C[0] - pt[i][0]) * 0.05 + (rnd() - 0.5), pt[i][1] + (C[1] - pt[i][1]) * 0.05 + (rnd() - 0.5)]; continue; } pt[i] = center(cells[i]); const e = goal[i] - Math.abs(area(cells[i])); r[i] += e * 0.12; }
    const m = Math.min(...r); for (let i = 0; i < n; i++) r[i] -= m;
  }
  return cells;
}
exports.area = area;
// stocks: [{s, sec, val}] -> [{n: sektor, p: poligon datar, c: [[kode, poligon datar]]}]
exports.map = (stocks, W = 1000, H = 1400) => {
  const by = {}; for (const s of stocks) (by[s.sec] ||= []).push(s); const size = (s) => Math.max(3, Math.min(30, Math.sqrt((s.val || 0) / 1e9))) + 2; const secs = Object.keys(by).sort();
  const flat = (p) => p.flatMap((x) => [Math.round(x[0]), Math.round(x[1])]); const shape = split([[0, 0], [W, 0], [W, H], [0, H]], secs.map((k) => by[k].reduce((a, s) => a + size(s), 0)), 11);
  return secs.map((k, i) => { const l = by[k].sort((a, b) => (a.s < b.s ? -1 : 1)); return { n: k, p: flat(shape[i]), c: split(shape[i], l.map(size), 5 + i).map((c, j) => [l[j].s, flat(c)]) }; });
};
