/* Hitungan Pairs: rasio harga dua saham, z-score, korelasi, dan half-life. Tanpa layar, dipakai pairs.js dan pipeline/pairs.cjs, supaya daftar dan layar rincian selalu sama */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.PAIRH = m; })(this, () => {
  'use strict';
  const N = 120, BATAS = 2, KOR = .5, SETAHUN = 250, MIN = N + 60, ada = Number.isFinite, hari = (d) => Math.round(Date.parse(`${d}T00:00:00Z`) / 864e5);
  // Log harga dengan dividen dikembalikan, supaya hari ex-date tidak terbaca sebagai harga yang tertinggal. h: { t, c, q: pembagi harga simpanan, 1 bila kosong }, dv: [[tanggal, per lembar]]. p: harga per lembar
  function seri(h, dv = []) {
    const C = h.q > 1 ? h.c.map((x) => x / h.q) : h.c;
    const g = new Map(); for (const [d, v] of dv) { const x = hari(d), i = h.t.findIndex((t) => t >= x); if (i > 0 && h.t[i - 1] < x && v > 0 && v < C[i - 1] * .9) g.set(i, (g.get(i) || 0) + v); }
    let k = 0; return { t: h.t, p: C, l: C.map((c, i) => { if (g.has(i)) k += Math.log(C[i - 1] / (C[i - 1] - g.get(i))); return c > 0 ? Math.log(c) + k : NaN; }) };
  }
  // Hari yang ada di kedua saham. r: log rasio
  function gabung(a, b) { const m = new Map(b.t.map((t, i) => [t, i])), o = { t: [], r: [], a: [], b: [] }; a.t.forEach((t, i) => { const j = m.get(t); if (j === undefined || !ada(a.l[i]) || !ada(b.l[j])) return; o.t.push(t); o.a.push(a.l[i]); o.b.push(b.l[j]); o.r.push(a.l[i] - b.l[j]); }); return o; }
  // Rata-rata dan simpangan baku N hari terakhir termasuk hari itu, seperti Bollinger Bands
  function ukur(r, n = N) {
    const m = r.map(() => null), sd = r.map(() => null), z = r.map(() => null), p = r[0] || 0; let s = 0, q = 0;
    for (let i = 0; i < r.length; i++) { const x = r[i] - p; s += x; q += x * x; if (i >= n) { const y = r[i - n] - p; s -= y; q -= y * y; } if (i < n - 1) continue; const u = s / n, v = q / n - u * u; m[i] = u + p; sd[i] = Math.sqrt(Math.max(0, v)); z[i] = sd[i] > 1e-6 ? (x - u) / sd[i] : 0; }
    return { m, sd, z };
  }
  // Korelasi return harian
  function kor(a, b, w = SETAHUN) { let n = 0, x = 0, y = 0, xy = 0, xx = 0, yy = 0; for (let i = Math.max(1, a.length - w); i < a.length; i++) { const p = a[i] - a[i - 1], q = b[i] - b[i - 1]; n++; x += p; y += q; xy += p * q; xx += p * p; yy += q * q; } const v = (xx / n - (x / n) ** 2) * (yy / n - (y / n) ** 2); return n >= 60 && v > 1e-16 ? (xy / n - (x / n) * (y / n)) / Math.sqrt(v) : null; }
  // Half-life AR(1): hari sampai setengah jarak ke rata-rata hilang. Koefisien dari sampel pendek selalu terlihat lebih cepat kembali daripada aslinya, jadi dikoreksi dengan cara Kendall. Kosong bila sesudah koreksi rasionya tidak terlihat kembali dalam setahun
  function paruh(r, w = SETAHUN) { const d = r.slice(-w - 1); if (d.length < 60) return null; let n = 0, x = 0, y = 0, xy = 0, xx = 0; for (let i = 1; i < d.length; i++) { const p = d[i - 1] - d[0], q = d[i] - d[i - 1]; n++; x += p; y += q; xy += p * q; xx += p * p; } const v = xx / n - (x / n) ** 2; if (!(v > 1e-12)) return null; const b = (xy / n - (x / n) * (y / n)) / v; const f = 1 + b + (1 + 3 * (1 + b)) / n; if (!(f > 0 && f < 1)) return null; const h = -Math.LN2 / Math.log(f); return h <= SETAHUN ? h : null; }
  function ringkas(a, b) { const g = gabung(a, b); if (g.r.length < MIN) return null; const u = ukur(g.r), i = g.r.length - 1; return { ...g, ...u, zk: u.z[i], jarak: (Math.exp(g.r[i] - u.m[i]) - 1) * 100, kor: kor(g.a, g.b), hl: paruh(g.r) }; }
  // Baris daftar: [saham 1, saham 2, korelasi, z-score, half-life atau null, jarak rasio ke rata-rata dalam persen]
  const utuh = (x) => Array.isArray(x) && x.length === 6 && typeof x[0] === 'string' && typeof x[1] === 'string' && [x[2], x[3], x[5]].every(ada) && (x[4] === null || x[4] > 0);
  // Yang tertinggal: saham pertama bila rasionya di bawah rata-rata
  const tinggal = (a, b, z) => (z < 0 ? a : b);
  return { N, BATAS, KOR, SETAHUN, MIN, hari, seri, gabung, ukur, kor, paruh, ringkas, utuh, tinggal };
});
