const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/movers-hitung.js'), MV = require('../pipeline/movers.cjs'), A = require('../pipeline/load.cjs').A, CEK = require('../site/cek-hitung.js');
const S = (s, o) => ({ s, mk: 'id', val: 5e9, d: 0, w: 0, f: { mc: 1e12 }, day: '2026-12-23', ...o }), T = Date.UTC(2026, 11, 23);
test('gainer dan loser: urut, tanpa saham sepi, diam, suspensi, atau AS', () => {
  const l = [S('A', { d: 3, w: -8 }), S('B', { d: 9 }), S('C', { d: 20, val: 5e8 }), S('D', { d: 30, old: true }), S('E', { d: 40, mk: 'us' }), S('F', { d: -2, w: 4 }), S('G', { d: .01 }), S('H', { d: null })];
  eq.deepEqual(H.gerak(l, 1).map((x) => x.s), ['B', 'A']); eq.deepEqual(H.gerak(l, -1).map((x) => x.s), ['F']); eq.deepEqual(H.gerak(l, -1, 'w').map((x) => x.s), ['A']);
});
test('most active memakai nilai hari itu, dengan median sebagai cadangan', () => { const l = [S('A', { nt: [1e9, 9e9] }), S('B', { nt: [2e9, 3e9] })]; eq.deepEqual(H.aktif(l).map((x) => x.s), ['B', 'A']); eq.deepEqual(H.aktif(l, 'w').map((x) => x.s), ['A', 'B']); eq.equal(H.punyaNilai([S('A')]), false); eq.equal(H.nilai(S('A'), 'd'), 5e9); });
test('kontribusi: jumlahnya sama dengan perubahan total market cap dikali IHSG awal', () => {
  const l = [S('A', { d: 10, f: { mc: 110 } }), S('B', { d: -5, f: { mc: 285 } }), S('C', { d: 0, f: { mc: 600 } }), S('D', { d: 5, f: {} })], k = H.kontribusi(l, { p: 5050, d: 1, sp: [1, 5000, 1, 1, 1, 1, 5050] });
  eq.equal(k.saham, 3); eq.ok(Math.abs(k.naik[0].poin - 50) < 1e-6); eq.ok(Math.abs(k.turun[0].poin + 75) < 1e-6); eq.ok(Math.abs(k.jumlah + 25) < 1e-6); eq.ok(Math.abs(k.nyata - 50) < 1e-6); eq.equal(H.kontribusi(l, null), null); eq.equal(H.kontribusi([], { p: 1, d: 0 }), null);
});
test('ARA dan ARB: tepat di batas saja, FCA 10%, aksi korporasi tidak dihitung', () => {
  eq.equal(MV.ar(A, 100, 135, T), 1); eq.equal(MV.ar(A, 100, 134, T), 0); eq.equal(MV.ar(A, 1000, 1250, T), 1); eq.equal(MV.ar(A, 1000, 930, T), -1); eq.equal(MV.ar(A, 1000, 700, T), 0); eq.equal(MV.ar(A, 1000, 1100, T, true), 1); eq.equal(MV.ar(A, 1000, 900, T, true), -1); eq.equal(MV.ar(A, 1000.5, 930, T), 0); eq.equal(MV.ar(A, 50, 50, T), 0); eq.equal(MV.ar(A, 1000, 850, Date.UTC(2026, 8, 1)), -1);
  const l = [S('A', { ar: 1 }), S('B', { ar: -1, day: '2026-12-22' }), S('C', { ar: 0 })], b = H.batas(l, '2026-12-23'); eq.deepEqual([b.ara.length, b.arb.length, b.n], [1, 0, 2]); eq.equal(H.batas([S('A')], '2026-12-23'), null);
});
test('batas ARA mesin sama dengan yang dipakai Verifikasi klaim', () => { eq.ok(typeof CEK.batasAra === 'function'); for (const p of [50, 200, 201, 5000, 5001, 20000]) eq.equal(Math.round(A.arPct(p, T).ara * 100), CEK.batasAra(p)); });
test('nilai transaksi 1 hari dan 5 hari', () => eq.deepEqual(MV.nilai([1, 2, 2, 2, 2, 10], [9, 100, 100, 100, 100, 50]), [500, 1300]));
