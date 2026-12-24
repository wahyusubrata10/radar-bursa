const { test } = require('node:test'), assert = require('node:assert'), X = require('../site/kenapa.js');
const deret = (f, n = 400, t0 = 0) => { const c = [1000]; for (let i = 1; i < n; i++) c.push(c[i - 1] * (1 + f(i))); return { t: c.map((_, i) => t0 + i), c }; }, pasar = (i) => Math.sin(i * 1.7) * .02, dekat = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} bukan ${b}`);
test('beta: dihitung di hari yang sama, lalu disusutkan separuh ke 1', () => {
  const ix = deret(pasar); dekat(X.betaSusut(ix, ix), 1); dekat(X.betaSusut(deret((i) => 2 * pasar(i)), ix), 1.5); dekat(X.betaSusut(deret((i) => -pasar(i)), ix), 0); dekat(X.betaSusut(deret(() => 0), ix), .5);
  const x = deret((i) => 2 * pasar(i)), bolong = { t: x.t.filter((t) => t % 9), c: x.c.filter((_, i) => x.t[i] % 9) }; dekat(X.betaSusut(bolong, ix), 1.5, .02);
});
test('beta: hanya 250 hari terakhir, dan di bawah 120 hari sama tidak dihitung', () => {
  const ix = deret(pasar), x = deret((i) => (i < 150 ? 5 : 1) * pasar(i)); dekat(X.betaSusut(x, ix), 1);
  assert.equal(X.betaSusut({ t: ix.t.slice(-120), c: ix.c.slice(-120) }, ix), null); assert.ok(X.betaSusut({ t: ix.t.slice(-121), c: ix.c.slice(-121) }, ix)); assert.equal(X.betaSusut(ix, { t: ix.t.map((t) => t + 1000), c: ix.c }), null); assert.equal(X.betaSusut(ix, deret(() => 0)), null, 'IHSG diam: tidak dibagi nol');
});
test('IHSG turun 5%: jumlah nilai x beta x 5%, yang betanya tidak ada disebut', () => {
  assert.deepEqual(X.turunPasar([{ s: 'A', v: 1e6, beta: 1 }, { s: 'B', v: 2e6, beta: 1.5 }, { s: 'C', v: 9e6, beta: null }]), { rugi: 200000, tanpa: ['C'] }); assert.equal(X.turunPasar([{ s: 'C', v: 1, beta: null }]), null); assert.equal(X.turunPasar([]), null);
});
test('volatilitas: 250 hari terakhir, saham baru tidak dinilai', () => {
  const c = deret((i) => (i < 140 ? 0 : i % 2 ? .02 : -.02)).c; dekat(X.volHarian(c), .02, 1e-6); assert.equal(X.volHarian(c.slice(0, 120)), null); assert.equal(X.volHarian(c.slice(0, 121)), 0);
});
test('porsi risiko: bobot x volatilitas, berjumlah 100%, urut dari yang terbesar', () => {
  const r = X.bagiRisiko([{ s: 'A', v: 6e6, vol: .01 }, { s: 'B', v: 4e6, vol: .03 }]); assert.deepEqual(r.map((x) => x.s), ['B', 'A']); dekat(r[0].w, 40); dekat(r[0].r, 1200 / 18); dekat(r[0].r + r[1].r, 100);
  assert.equal(X.bagiRisiko([{ s: 'A', v: 1, vol: .01 }]), null); assert.equal(X.bagiRisiko([]), null); assert.equal(X.bagiRisiko([{ s: 'A', v: 1, vol: .01 }, { s: 'B', v: 1, vol: null }]), null);
  const n = X.bagiRisiko([{ s: 'A', v: 1, vol: null }, { s: 'B', v: 1, vol: .01 }, { s: 'C', v: 2, vol: .01 }]); assert.deepEqual(n.map((x) => x.s), ['C', 'B', 'A']); assert.equal(n[2].r, null); dekat(n[2].w, 25);
});
test('porsi risiko: lima terbesar, sisanya digabung tanpa kehilangan bobot', () => {
  const r = X.bagiRisiko([1, 2, 3, 4, 5, 6, 7].map((v) => ({ s: 'S' + v, v, vol: v === 1 ? null : .02 }))); assert.deepEqual(r.map((x) => x.s), ['S7', 'S6', 'S5', 'S4', 'S3', 'Lainnya']); dekat(r.reduce((a, x) => a + x.w, 0), 100); dekat(r.reduce((a, x) => a + x.r, 0), 100); assert.equal(X.bagiRisiko([1, 2, 3, 4, 5].map((v) => ({ s: 'S' + v, v, vol: .02 }))).length, 5);
});
