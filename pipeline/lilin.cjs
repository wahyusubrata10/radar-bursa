// Lilin harian yang dikirim ke HP, dipakai build.cjs (saham yang dianalisis penuh) dan ringan.cjs (emiten lain)
const RB = require('./load.cjs'), { zones } = require('./zona.cjs'), { A, I } = RB;
exports.dayOf = (t, off) => new Date((t + off) * 1000).toISOString().slice(0, 10);
// Berkas per saham: lilin harian dua tahun, lantai dan atap, serta batas naik-turun harian. Harga berupa bilangan bulat (harga asli = angka / q).
exports.lilin = (s, mk, kurs) => {
  const Z0 = s.cd, cd = s.live ? Object.fromEntries(Object.entries(s.cd).map(([k, v]) => [k, [...v, ...s.sela.map((x) => x[k]), s.live[k]]])) : s.cd, n = cd.c.length, a = Math.max(0, n - 510), us = mk === 'us', off = us ? 0 : 25200, last = n - 1;
  const q = us ? 1 : cd.c.slice(a).every(Number.isInteger) ? 1 : 100, I0 = (k) => cd[k].slice(a).map((x) => Math.round(x * q)); // harga AS sudah dalam sen
  const t = cd.t.slice(a).map((x) => Math.floor((x + off) / 86400)); const piv = s.F && s.F.st ? s.F.st.piv : RB.S.pivots(cd.h, cd.l, 3, 3);
  const Z = zones(Z0, piv, I.atr(Z0.h, Z0.l, Z0.c, 14), Z0.c.length - 1, { tick: A.tick }); /* harga puluhan rupiah: pembulatan tidak boleh membuat zona setebal nol, dan pelebarannya menjauhi harga */ const tebal = (j, lo, hi) => (hi > lo ? { lo, hi } : j === 'b' ? { lo: lo - 1, hi } : { lo, hi: lo + 1 }), zp = (z, j) => ({ j, ...tebal(j, Math.round(z.lo * q), Math.round(z.hi * q)), n: z.n, x: z.cross, a: Math.max(0, z.first - a), b: z.last - a });
  const z = [...Z.inside.map((x) => zp(x, 'd')), ...Z.sup.slice(0, 3).map((x) => zp(x, 'b')), ...Z.res.slice(0, 3).map((x) => zp(x, 'a'))];
  const day = exports.dayOf(cd.t[last], off); const p3 = (x) => (x ? +x.toPrecision(3) : 0);
  return { v: 2, s: s.sym, day, open: s.live ? 1 + s.sela.length : 0, q: us ? 100 : q, t0: t[0], dt: t.slice(1).map((x, i) => x - t[i]), o: I0('o'), h: I0('h'), l: I0('l'), c: I0('c'), vol: us ? cd.v.slice(a).map((x) => p3((x * 100) / kurs)) : cd.v.slice(a).map(p3), z };
};
// Lompatan harga yang mustahil dalam sehari berarti riwayat lamanya belum disesuaikan: buang bagian sebelum lompatan.
exports.trim = (cd) => { let a = 0; for (let i = 1; i < cd.c.length; i++) { const r = cd.c[i] / cd.c[i - 1]; if (r > 1.65 || r < 0.55) a = i; } if (a) for (const k in cd) cd[k] = cd[k].slice(a); return cd; };
