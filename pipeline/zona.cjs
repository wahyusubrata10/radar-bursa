// Lantai dan atap: rentang harga tempat harga pernah berbalik minimal dua kali. Lebar dibatasi, yang lama dan yang sering jebol gugur.
// Hanya memakai data sampai batang `upto` (titik balik dipakai setelah terkonfirmasi).
const P = { look: 250, half: 0.45, life: 120, minVisit: 2, sep: 5, breakAtr: 0.5, maxCross: 3, max: 2, farAtr: 10 };
function zones(cd, piv, atr, upto, o = {}) {
  const p = Object.assign({}, P, o), { h, l, c, v } = cd, now = c[upto], A = atr[upto], from = Math.max(0, upto - p.look + 1);
  const tick = o.tick || (() => 0);
  let vs = 0, vn = 0; for (let i = Math.max(0, upto - 60); i <= upto; i++) { vs += v[i]; vn++; } const va = vs / vn || 1;
  // bobot titik: baru > lama, ramai > sepi
  let pts = piv.filter((x) => x.conf <= upto && x.i >= from).map((x) => ({ i: x.i, p: x.price, w: Math.pow(0.5, (upto - x.i) / p.life) * Math.min(1.5, Math.max(0.7, Math.sqrt(v[x.i] / va))) }));
  // setengah lebar zona memakai rata-rata gerak harian sekarang, minimal 1 fraksi harga
  const half = Math.max(p.half * A, tick(now)); const out = [];
  while (pts.length) {
    let best = null;
    for (const q of pts) { // jendela [q, q + 2*half]
      const m = pts.filter((x) => x.p >= q.p && x.p <= q.p + 2 * half); const s = m.reduce((a, x) => a + x.w, 0);
      if (!best || s > best.s) best = { m, s };
    }
    const is = best.m.map((x) => x.i).sort((a, b) => a - b); let vis = 0, prev = -99; for (const i of is) { if (i - prev >= p.sep) vis++; prev = i; }
    const lo = Math.min(...best.m.map((x) => x.p)), hi = Math.max(...best.m.map((x) => x.p));
    pts = pts.filter((x) => !best.m.includes(x));
    if (vis < p.minVisit) continue;
    const z = { lo, hi, n: vis, last: is[is.length - 1], first: is[0], s: best.s };
    if (hi - lo < 0.5 * half) { const mid = (lo + hi) / 2; z.lo = mid - half / 4; z.hi = mid + half / 4; }
    if (out.some((y) => z.lo <= y.hi + 0.25 * A && z.hi >= y.lo - 0.25 * A)) continue; // terlalu mepet dengan zona yang lebih kuat
    // gugur: harga penutupan bolak-balik menembus zona sejak sentuhan pertama
    let side = 0, cross = 0; for (let i = z.first; i <= upto; i++) { const t = c[i] > z.hi + p.breakAtr * A ? 1 : c[i] < z.lo - p.breakAtr * A ? -1 : 0; if (t && side && t !== side) { cross++; z.lastCross = i; } if (t) side = t; }
    z.cross = cross; if (cross > p.maxCross) continue;
    z.s = z.s / (1 + 0.35 * cross); z.k = z.n >= 4 && z.s >= 1.6 ? 3 : z.n >= 3 && z.s >= 0.9 ? 2 : 1;
    if (z.lo > now + p.farAtr * A || z.hi < now - p.farAtr * A) continue;
    out.push(z);
  }
  const mid = (z) => (z.lo + z.hi) / 2;
  return { all: out, inside: out.filter((z) => now >= z.lo && now <= z.hi), sup: out.filter((z) => z.hi < now).sort((a, b) => b.hi - a.hi), res: out.filter((z) => z.lo > now).sort((a, b) => a.lo - b.lo), mid };
}
module.exports = { zones, P };
