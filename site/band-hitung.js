/* Valuation band: hitungan tanpa layar, supaya bisa diuji. Berkasnya data/n/<KODE>.json dari pipeline/band.cjs. */
'use strict';
const BANDH = (() => {
  const HARI = 864e5, ke = (t) => Math.floor(Date.parse(t) / HARI), tgl = (d) => new Date(d * HARI).toISOString().slice(0, 10);
  const pitaSah = (p) => p && ((typeof p.x === 'string' && (p.p == null || Number.isFinite(p.p))) || (p.m > 0 && p.sd > 0)), naik = (l) => Array.isArray(l) && l.length > 0 && l.every((x, i) => Number.isFinite(x[0]) && typeof x[1] === 'string' && Number.isFinite(x[2]) && (!i || x[0] >= l[i - 1][0]));
  const utuh = (j) => !!j && j.v === 1 && typeof j.s === 'string' && pitaSah(j.pe) && pitaSah(j.pb) && (!!(j.pe.x && j.pb.x) || (Array.isArray(j.c) && Array.isArray(j.dt) && j.c.length === j.dt.length + 1 && j.c.length > 20 && (!j.k || j.k.length === j.c.length) && naik(j.e) && naik(j.b)));
  // Nilai per lembar yang berlaku pada hari h: indeks di l, atau -1
  const berlaku = (l, h) => { let k = -1; while (k + 1 < l.length && l[k + 1][0] <= h) k++; return k; };

  /* kini: { p: harga sekarang, day: tanggalnya, usd: kurs sekarang }. Titik terakhir memakai harga itu, supaya angkanya sama dengan PER dan PBV di tempat lain.
     Hasil: { t, c, k, pe: deret, pb: deret }; tiap deret { ada, x, p, m, sd, v: nilai tiap minggu atau null, z: jaraknya dari mean dalam SD, per: [EPS atau BVPS dalam mata uang harga], lap: [[indeks minggu, tanggal buku]], n: jumlah laporan } */
  function urai(j, kini) {
    if (!j.c) return { s: j.s, h: j.h, pe: { ada: false, ...j.pe }, pb: { ada: false, ...j.pb } };
    const t = [j.t0]; for (const x of j.dt) t.push(t.at(-1) + x); const c = j.c.map((x) => x / j.q), k = j.k ? j.k.slice() : null, minggu = (h) => Math.floor((h + 3) / 7);
    if (kini && kini.p > 0 && ke(kini.day) >= t.at(-1)) { const h = ke(kini.day), sama = minggu(h) === minggu(t.at(-1)), i = sama ? t.length - 1 : t.length; t[i] = h; c[i] = kini.p; if (k) k[i] = kini.usd > 0 ? kini.usd : k[i] || k.at(-1); }
    const deret = (l, p) => {
      if (p.x) return { ada: false, ...p }; const lm = Math.log(p.m), o = { ada: true, m: p.m, sd: p.sd, v: [], z: [], per: [], lap: [], n: 0 }; let dulu = null;
      t.forEach((h, i) => { const b = berlaku(l, h), per = b < 0 ? null : l[b][2] * (k ? k[i] : 1), v = per > 0 ? c[i] / per : null; o.per.push(per); o.v.push(v); o.z.push(v ? (Math.log(v) - lm) / p.sd : null); if (b >= 0 && l[b][1] !== dulu) { if (dulu !== null) o.lap.push([i, l[b][1]]); dulu = l[b][1]; o.n++; } });
      o.buku = t.map((h) => { const b = berlaku(l, h); return b < 0 ? null : l[b][1]; }); return o;
    };
    return { s: j.s, h: j.h, t, c, k, pe: deret(j.e, j.pe), pb: deret(j.b, j.pb) };
  }
  // Nilai di tingkat z SD, dan harga padanannya dengan laba atau nilai buku yang berlaku sekarang
  const tingkat = (d, z) => Math.exp(Math.log(d.m) + z * d.sd), harga = (d, z) => { const per = d.per.at(-1); return per > 0 ? tingkat(d, z) * per : null; };
  // Perubahan laba atau nilai buku per lembar dibanding setahun sebelumnya (52 minggu), persen; null bila dasarnya tidak positif
  const setahun = (u, d) => { const h = u.t.at(-1) - 364; let i = -1; u.t.forEach((x, n) => { if (x <= h) i = n; }); const a = i < 0 ? null : d.per[i], b = d.per.at(-1); return a > 0 && b != null ? (b / a - 1) * 100 : null; };
  return { utuh, urai, tingkat, harga, setahun, tgl, ke };
})();
if (typeof module === 'object') module.exports = BANDH;
