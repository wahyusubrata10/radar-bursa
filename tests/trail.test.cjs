const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/trail-hitung.js'), P = require('../pipeline/trail.cjs');
const naik = (n, f = () => 1) => { const c = Array.from({ length: n }, (_, i) => 1000 + i * 5 * f(i)); return { c, h: c.map((x) => x + 10), l: c.map((x) => x - 10) }; };

test('chandelier: high 22 hari dikurangi 3 ATR, dan tidak pernah turun selama harga di atasnya', () => {
  const d = naik(80), v = H.chandelier(d); eq.ok(Number.isNaN(v[20])); eq.ok(Math.abs(v[79] - (d.h[79] - 3 * 20)) < 1e-6); let z = 3; const c = [1000]; for (let i = 1; i < 400; i++) { z = (z * 16807) % 2147483647; c.push(c[i - 1] * (1 + (z / 2147483647 - .48) * .04)); } const e = { c, h: c.map((x) => x * 1.01), l: c.map((x) => x * .99) }, w = H.chandelier(e); for (let i = 23; i < 400; i++) if (c[i - 1] >= w[i - 1]) eq.ok(w[i] >= w[i - 1] - 1e-9);
});
test('low 20 hari tidak memakai hari ini, MA50 memakai', () => { const d = naik(60); eq.equal(H.low(d)[59], d.l[39]); eq.ok(Math.abs(H.ma(d)[59] - d.c.slice(10).reduce((a, x) => a + x, 0) / 50) < 1e-9); });
test('hari di bawah level dihitung berturut-turut dari hari terakhir', () => { eq.equal(H.tembus({ c: [5, 1, 5, 1, 1] }, [3, 3, 3, 3, 3]), 2); eq.equal(H.tembus({ c: [1, 5] }, [3, 3]), 0); eq.equal(H.tembus({ c: [1, 1] }, [NaN, 3]), 1); });
test('level dibulatkan ke atas ke fraksi, jadi artinya tidak berubah', () => { eq.equal(H.tik(4321, false), 4330); eq.equal(H.tik(4330, false), 4330); eq.equal(H.tik(5001, false), 5025); eq.equal(H.tik(12.341, true), 12.35); eq.equal(H.tik(12.34, true), 12.34); });
test('bentuk baris diperiksa di HP', () => { eq.ok(H.utuh([100, null, 90, 0, 0, 2])); for (const x of [null, [1, 2, 3], [0, 1, 1, 0, 0, 0], [1, 1, 1, 0, -1, 0]]) eq.ok(!H.utuh(x)); });
test('backtest: exit di open berikutnya dengan gap, fee terhitung, dan tanpa stop dipegang penuh', () => {
  const n = 900, t = Array.from({ length: n }, (_, i) => 19000 + i), S = Array.from({ length: 80 }, (_, s) => { const c = [], o = []; let p = 6000; for (let i = 0; i < n; i++) { const k = (i + s * 7) % 200; o.push(k === 150 ? p * .8 : p); p = k === 150 ? p * .8 : k > 150 ? p * 1.0055 : p * 1.001; c.push(p); } return { d: { t, o, c, h: c.map((x, i) => Math.max(x, o[i]) * 1.002), l: c.map((x, i) => Math.min(x, o[i]) * .998), vol: c.map(() => 1e7) }, bagi: {}, us: false }; });
  const r = P.rekam(S, t); eq.ok(r.n > 5000); eq.equal(r.r.x[3], 60); eq.ok(r.r.sl[2] < -15, 'gap 20% menembus stop 8%: ruginya mengikuti gap'); eq.ok(r.r.lo.every(Number.isFinite)); eq.equal(P.rekam(S.slice(0, 1), t.slice(0, 200)), null);
});
