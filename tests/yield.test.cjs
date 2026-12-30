const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/yield-hitung.js'), P = require('../pipeline/yield.cjs');
const dv = [['2026-04-10', 12], ['2025-12-20', 3], ['2025-04-15', 10], ['2024-04-20', 9], ['2023-04-20', 8], ['2022-04-20', 6]];

test('dividen per tahun kalender; tahun yang datanya tidak utuh kosong, tahun tanpa dividen nol', () => {
  eq.deepEqual(H.tahunan(dv, '2026-12-30', '2021-12-23'), [6, 8, 9, 13, 12]); eq.deepEqual(H.tahunan(dv, '2026-12-30', '2023-03-01'), [null, null, 9, 13, 12]); eq.deepEqual(H.tahunan(dv.slice(3), '2026-12-30', null), [6, 8, 9, 0, 0]); eq.equal(H.tahunan(dv, '2026-03-01', null)[4], 0, 'ex-date yang belum lewat tidak dihitung');
});
test('konsistensi dan pertumbuhan hanya dari tahun yang sudah selesai', () => {
  eq.deepEqual(H.rutin([6, 8, 9, 13, 0]), [4, 4]); eq.deepEqual(H.rutin([null, 8, 0, 13, 5]), [2, 3]); eq.ok(Math.abs(H.tumbuh([8, 10, 12, 27, 0]) - 50) < 1e-9); eq.equal(H.tumbuh([141, 692, 1674, 312, 0]), null, 'fluktuatif'); eq.ok(H.goyah([51, 42, 49, 245, 0])); eq.ok(!H.goyah([null, 4, 5, 9, 1])); eq.equal(H.tumbuh([8, 0, 1, 27, 5]), null); eq.ok(H.naik([1, 2, 2.5, 3, 0])); eq.ok(!H.naik([1, 2, 2, 3, 0]), 'sama dengan tahun lalu bukan naik'); eq.ok(!H.naik([null, 1, 2, 3, 4]), 'data belum empat tahun'); eq.ok(!H.naik([1, 9, 2, 3, 9])); eq.ok(!H.naik([2, 2, 2, 2, 3])); eq.equal(H.tumbuh([null, null, 5, 6, 7]), null); eq.ok(Math.abs(H.tumbuh([null, 4, 5, 9, 1]) - 50) < 1e-9);
});
test('perkiraan ex-date: pembayaran setahun terakhir ditambah 52 minggu, yang terdekat', () => {
  eq.deepEqual(H.berikut(dv, '2026-12-30'), ['2027-04-09', 12]); eq.deepEqual(H.berikut(dv, '2026-12-10'), ['2026-12-19', 3]); eq.equal(H.berikut(dv.slice(2), '2026-12-30'), null); eq.equal(H.berikut([], '2026-12-30'), null);
});
test('bentuk baris diperiksa di HP', () => { eq.ok(H.utuh([[1, null, 0, 2, 3], '2027-04-09', 2])); eq.ok(H.utuh([[1, 1, 0, 2, 3], null, 0])); for (const x of [null, [[1, 2], null, 0], [[1, 2, 3, 4, -1], null, 0], [[1, 2, 3, 4, 5], 'besok', 1], [[1, 2, 3, 4, 5], '2027-04-09', 0]]) eq.ok(!H.utuh(x)); });
test('rekam jejak: penurunan di ex-date dan kenaikan sebelumnya terbaca, tanggal estimasi tidak ikut melihat ke depan', () => {
  let z = 9; const r = () => ((z = (z * 16807) % 2147483647) / 2147483647) - .5, n = 1200, t = Array.from({ length: n }, (_, i) => 19000 + i), ix = { t, c: t.map(() => 5000) }, X = Array.from({ length: 60 }, (_, s) => { const c = [], g = (s * 6.3) | 0, ex = [60 + g, 60 + g + 390, 60 + g + 750]; let p = 1000; for (let i = 0; i < n; i++) { p *= 1 + r() * .004; if (ex.some((e) => i > e - 21 && i < e)) p *= 1.003; if (ex.includes(i)) p *= .96; c.push(p); } return { t, c, k: c.map(() => 1), dv: ex.map((e) => [t[e], c[e - 1] * .05]) }; });
  const k = P.rekam(X, ix); eq.equal(k.n, 180); eq.ok(Math.abs(k.turun - 80) <= 3, String(k.turun)); eq.ok(k.naik > 5 && k.naik < 7, String(k.naik)); eq.equal(k.capn, 1); eq.ok(k.kira < 7, String(k.kira)); eq.ok(k.bersih < k.kira); eq.ok(k.cum < 1, String(k.cum)); eq.ok(k.meleset <= 26); eq.equal(P.rekam(X.slice(0, 5), ix), null);
});
test('dividen sebelum stock split yang belum dibagi sumbernya dibetulkan, dividen besar tanpa split dibiarkan', () => {
  const t = Array.from({ length: 30 }, (_, i) => 1.7e9 + i * 86400), x = { t, c: t.map(() => 500), ev: { splits: { a: { date: t[20], numerator: 10, denominator: 1 } } } }, h = (i) => Math.floor((t[i] + 25200) / 86400); eq.deepEqual(P.setelahSplit(x, [[h(5), 120], [h(6), 5], [h(25), 120]], false), [[h(5), 12], [h(6), 5], [h(25), 120]]); eq.deepEqual(P.setelahSplit({ t, c: x.c, ev: {} }, [[h(5), 120]], false), [[h(5), 120]]);
});
