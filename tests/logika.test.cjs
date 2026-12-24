// Latihan, kebiasaan, dan jeda: hitungan di site/logika.js
const assert = require('assert'), test = require('node:test'), X = require('../site/logika.js'), { nasib } = require('../pipeline/nasib.cjs'), RB = require('../pipeline/load.cjs');
const h = 864e5, now = Date.UTC(2026, 11, 23, 10), T = (d) => now - d * h, seri = (c) => ({ t: c.map((_, i) => Math.floor((now + 7 * 36e5) / h) - c.length + 1 + i), c });
const b = (s, d, o = {}) => ({ t: T(d), s, a: 'beli', q: 1000, v: 1001500, p: 1000, cut: 950, t1: 1100, tot: 1e7, rs: 55000, ps: 1e6, w: 1, at: 3, ...o }), j = (s, d, p) => ({ t: T(d), s, a: 'jual', q: 1000, v: p * 997.5, p, g: p * 997.5 - 1001500 });
test('kebiasaan: jual untung terlalu cepat, tidak patuh batas rugi, dan pembelian terlalu besar', () => {
  const tx = [], hg = {}; for (let k = 0; k < 5; k++) { tx.push(b('U' + k, 20), j('U' + k, 15, 1030)); hg['U' + k] = seri(Array(30).fill(1010)); }
  for (let k = 0; k < 3; k++) { tx.push(b('R' + k, 20, { rs: 3e5 }), j('R' + k, k ? 10 : 3, 900)); hg['R' + k] = seri([...Array(18).fill(1000), ...Array(12).fill(900)]); }
  const r = X.rapor(tx, hg, now); assert.equal(r.cepat.n, 5); assert.ok(r.cepat.ganggu); assert.equal(r.patuh.d, 3); assert.equal(r.patuh.n, 2); assert.equal(r.besar.n, 3); assert.ok(r.besar.ganggu);
});
test('catatan kosong tidak menilai apa-apa', () => { const r = X.rapor([], {}, now); assert.ok(Object.values(r).every((x) => !x.siap)); });
test('jeda: rugi besar disebut, pembelian wajar tidak diganggu', () => {
  const a = { p: 1770, hi: 1780, at: 2.84, d: -.56, w: 1.4, tot: 1e7, rs: 410844, ps: 3e6, punya: false, rata: 0, kini: now, tx: [], s: 'SRTG' }; assert.equal(X.jeda(a)[0], 'rugi'); assert.deepEqual(X.jeda({ ...a, rs: 1e5 }), []); assert.ok(X.jeda({ ...a, rs: 1e5, punya: true, rata: 2000 }).includes('tambah')); assert.ok(X.jeda({ ...a, rs: 1e5, tx: [j('BBCA', .2, 900)] }).includes('balas'));
});
test('rekap latihan: hasil dan pembanding asal beli', () => { const r = X.rekap([{ a: 'beli', u: 10, p: 10, b: 10 }, { a: 'lewat', u: 0, p: 0, b: -30 }]); assert.equal(r.hasil, 10); assert.equal(r.asal, -20); assert.equal(r.nyata, null, 'dua soal belum bisa dinilai'); });
test('dividen tidak dianggap kena batas rugi, dan uangnya dihitung', () => {
  const l = [[100, 101, 99, 100], [100, 101, 99, 100], [92, 93, 91, 92], [92, 93, 91, 92]], k = { o: l.map((x) => x[0]), h: l.map((x) => x[1]), l: l.map((x) => x[2]), c: l.map((x) => x[3]) }, p = { lo: 98, hi: 101, cut: 95, t1: 110 };
  assert.equal(nasib(k, 1, p).hasil, 'rugi'); const z = nasib({ ...k, dv: { 2: 8 } }, 1, p); assert.equal(z.hasil, 'jalan'); assert.ok(z.pct > -2 && z.pct < 0, String(z.pct));
});
test('batas turun harian: 7% sejak 19 Okt 2026, dan minimal turun Rp1', () => { const A = RB.A, t = Date.UTC(2026, 11, 1); assert.equal(A.limits(1000, t).arb, 930); assert.equal(A.limits(1000, Date.UTC(2026, 9, 1)).arb, 850); assert.equal(A.limits(12, t).arb, 11); assert.equal(A.limits(1000, t).ara, 1250); });
