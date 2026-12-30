const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/stres-hitung.js'), P = require('../pipeline/stres.cjs');

test('penurunan terdalam: puncak ke lembah, tidak tumpang tindih, terdalam lebih dulu', () => {
  const c = [...Array(30).fill(100), 95, 90, 80, ...Array(30).fill(100), 95, 88, ...Array(30).fill(100)], l = H.turun(c, 5); eq.equal(l.length, 2); eq.deepEqual(l[0].slice(0, 2).map((i) => c[i]), [100, 80]); eq.ok(Math.abs(l[1][2] + .12) < 1e-9);
  eq.equal(H.turun(Array.from({ length: 200 }, (_, i) => 100 + i), 5).length, 0); for (const [a, b] of l) eq.ok(b - a <= H.N);
});
test('episode: bobot rupiah, saham US ikut kurs, tanpa harga memakai beta, tanpa keduanya dilewati', () => {
  const D = { A: [1, -10], B: [2, null], U: [1, -20], N: [null, null] }, ep = [1, 2, -5, -15, 10], h = H.episode([{ s: 'A', v: 300, us: false }, { s: 'B', v: 100, us: false }], D, ep, 0); eq.equal(h.r, -10); eq.deepEqual(h.kira, ['B']); eq.equal(h.v, 400);
  const u = H.episode([{ s: 'U', v: 100, us: true }], D, ep, 0); eq.ok(Math.abs(u.r + 12) < 1e-9); const n = H.episode([{ s: 'A', v: 100 }, { s: 'N', v: 900 }, { s: 'X', v: 5 }], D, ep, 0); eq.equal(n.r, -10); eq.equal(n.v, 100); eq.deepEqual(n.tanpa, ['N', 'X']); eq.equal(H.episode([{ s: 'X', v: 5 }], D, ep, 0), null);
});
test('pasar turun: nilai kali beta, rugi satu saham tidak melewati nilainya', () => {
  const h = H.pasar([{ s: 'A', v: 100 }, { s: 'B', v: 100 }, { s: 'X', v: 50 }], { A: [1], B: [4] }, 30); eq.equal(h.u, -130); eq.equal(h.v, 200); eq.equal(h.beta, 2.5); eq.equal(h.l[0].s, 'B'); eq.deepEqual(h.tanpa, ['X']); eq.equal(H.pasar([{ s: 'X', v: 1 }], {}, 10), null);
});
test('return di episode memakai harga terakhir yang diketahui, paling lama 7 hari', () => { const d = { t: [100, 101, 110], c: [50, 40, 60] }; eq.ok(Math.abs(P.ubah(d, 100, 105) + 20) < 1e-9); eq.equal(P.ubah(d, 100, 109), null); eq.equal(P.ubah(d, 99, 101), null); });
test('susun: satu baris per emiten dengan jumlah episode yang sama, bentuknya lolos pemeriksaan HP', () => {
  let z = 3; const r = () => ((z = (z * 16807) % 2147483647) / 2147483647) - .5, n = 500, t = Array.from({ length: n }, (_, i) => 1000 + i), g = t.map((_, i) => r() * .01 + (i > 300 && i < 312 ? -.02 : 0)), buat = (b) => { let c = 100; return { t, c: g.map((x) => (c *= 1 + b * x + r() * .002)) }; };
  const I = { id: buat(1), us: buat(.2), kurs: buat(0) }, S = Array.from({ length: 60 }, (_, i) => ({ s: `S${i}`, us: false, ...buat(i % 2 ? 1.5 : .5) })), o = P.susun(S, I); eq.ok(H.utuh({ ...o })); eq.ok(o.ep.some((e) => e[2] < -15)); const k = o.ep.findIndex((e) => e[2] < -15); eq.ok(o.d.S1[k + 1] < o.d.S0[k + 1]); eq.ok(o.d.S1[0] > 1 && o.d.S0[0] < 1); eq.equal(H.utuh({ ep: o.ep, d: { A: [1] } }), false);
  eq.equal(P.uji(S, I.id), null, 'episode terlalu sedikit');
});
test('rentang: poin di sekitar perkiraan menurut jumlah saham efektif, rugi maksimal 100%', () => {
  const rk = { n: 25, maks: 25, sd: [[1, -10, 10], [5, -5, 6], [10, -4, 5]] }; eq.deepEqual(H.rentang(rk, -20, [7]), [-30, -10]); eq.deepEqual(H.rentang(rk, -20, [1, 1, 1, 1, 1]).map(Math.round), [-25, -14]); eq.deepEqual(H.rentang(rk, -20, Array(50).fill(1)), [-24, -15]); eq.deepEqual(H.rentang(rk, -98, [1]), [-100, -88]);
  const [a] = H.rentang(rk, -20, [1, 1, 1]); eq.ok(a > -30 && a < -25); const [b] = H.rentang(rk, -20, [98, 1, 1]); eq.ok(b < -29); eq.equal(H.rentang({ sd: [[1, null, 2]] }, -5, [1]), null); eq.equal(H.rentang(null, -5, [1]), null);
});
test('kurs: bar yang ditandai 23.00 UTC (musim panas London) dihitung sebagai hari berikutnya', () => {
  const J = require('../pipeline/jaga.cjs'), t = Date.UTC(2026, 6, 1) / 1000, x = J.kurs({ t: [t - 3600, t + 86400, t + 5000], c: [1, 2, 3] }); eq.deepEqual(x.t, [t, t + 86400, t + 5000]); eq.deepEqual(x.c, [1, 2, 3]); eq.equal(J.kurs(null), null);
});
test('saham yang tidak ditransaksikan sepanjang episode tidak dianggap tahan turun', () => {
  const d = { t: [1, 2, 3, 4], c: [50, 50, 50, 60], v: [9, 0, 0, 5] }; eq.ok(P.diam(d, 1, 3)); eq.ok(!P.diam(d, 1, 4)); eq.ok(!P.diam({ t: [1, 2], c: [1, 1] }, 1, 2), 'tanpa data volume tidak ditebak');
});
