const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/compare-hitung.js');
test('yang unggul: arah, nilai kosong, seri, dan nilai yang tidak sah', () => { eq.deepEqual(H.unggul([1, 3, null], 1), [1]); eq.deepEqual(H.unggul([10, 4, 7], -1), [1]); eq.deepEqual(H.unggul([-5, 8, 12], -1, (v) => v > 0), [1]); eq.deepEqual(H.unggul([5, null], 1), []); eq.deepEqual(H.unggul([5, 9], 0), []); eq.deepEqual(H.unggul([5, 5, 5], 1), []); eq.deepEqual(H.unggul([5, 5, 1], 1), [0, 1]); eq.deepEqual(H.unggul([5.01, 5.04], 1, undefined, (x) => x.toFixed(1)), []); });
const d = (t0, n, f, l = () => true) => { const t = [], c = []; for (let i = 0; i < n; i++) if (l(t0 + i)) { t.push(t0 + i); c.push(f(i)); } return { t, c }; };
test('return dihitung dari hari bersama pertama', () => { const r = H.deret([d(100, 200, (i) => 100 + i), d(200, 100, (i) => 50)], 366); eq.equal(r.t[0], 200); eq.equal(r.t.at(-1), 299); eq.equal(r.v[0][0], 0); eq.ok(Math.abs(r.v[0].at(-1) - 49.5) < 1e-9); eq.equal(r.v[1].at(-1), 0); });
test('hari libur yang berbeda memakai harga terakhir; titik dibatasi dan hari terakhir ikut', () => { const r = H.deret([d(0, 1000, (i) => 1 + i, (t) => t % 7 < 5), d(0, 1000, () => 9, (t) => t % 7 !== 2)], 900, 180); eq.ok(r.t.length <= 181 && r.v.every((v) => v.length === r.t.length && v.every(Number.isFinite))); eq.equal(r.t.at(-1), 998); });
test('data kurang tidak digambar', () => { eq.equal(H.deret([], 31), null); eq.equal(H.deret([d(0, 50, () => 1), d(60, 50, () => 1)], 31), null); eq.equal(H.deret([d(0, 3, () => 1), d(0, 50, () => 1)], 31), null); });
test('paling banyak empat kode, tanpa kembar', () => eq.deepEqual(H.kode(['A', 'B', 'A', 'C', 'D', 'E']), ['A', 'B', 'C', 'D']));
test('garis bantu bulat dan memuat nol', () => { eq.deepEqual(H.kisi(-28, 21), [-20, 0, 20]); eq.deepEqual(H.kisi(0, 3), [0, 1, 2, 3]); eq.ok(H.kisi(-90, 1400).length <= 5); eq.deepEqual(H.kisi(0, 0), [0]); });
test('return di tabel sama dengan angka data saham', () => { const s = { d: 1, w: 2, m: 3, x: { m3: 4 }, y: 5 }; eq.deepEqual(H.RETURN[1].map(([, f]) => f(s)), [1, 2, 3, 4, 5]); });
test('metrik yang tidak berlaku untuk semua saham tidak dinilai', () => {
  eq.deepEqual(H.unggul([3, null, 5], 1, undefined, undefined, true), []); eq.deepEqual(H.unggul([3, 4, 5], 1, undefined, undefined, true), [2]); const m = Object.fromEntries(H.KELOMPOK.flatMap(([, b]) => b).map((x) => [x[0], x]));
  for (const n of ['DER', 'F-Score', 'EV/EBIT', 'ROIC']) eq.equal(m[n][5], true, n); eq.equal(m['Z-Score'][3], 0);
});
