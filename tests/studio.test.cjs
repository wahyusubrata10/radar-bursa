'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), S = require('../site/studio-hitung.js'), dekat = (a, b, e = 1e-9) => eq.ok(Math.abs(a - b) <= e, `${a} bukan ${b}`);
test('Fibonacci: 0% di akhir gerakan, 100% di awalnya, dua arah', () => { const a = S.fib(1000, 2000), b = S.fib(2000, 1000); dekat(a[0][1], 2000); dekat(a.at(-1)[1], 1000); dekat(a.find((x) => x[0] === .618)[1], 1382); dekat(b.find((x) => x[0] === .618)[1], 1618); });
test('ayunan memilih high dan low terbesar menurut urutan waktu', () => { const d = { h: [5, 9, 7, 6], l: [4, 6, 2, 5] }; eq.deepEqual(S.ayunan(d, 0, 3), [{ i: 1, v: 9 }, { i: 2, v: 2 }]); eq.deepEqual(S.ayunan({ h: [5, 6, 9], l: [1, 5, 7] }, 0, 2), [{ i: 0, v: 1 }, { i: 2, v: 9 }]); eq.equal(S.ayunan({ h: [5], l: [5] }, 0, 0), null); });
test('deret pembanding hanya memakai harga pada atau sebelum hari itu', () => { eq.deepEqual(S.selaras([1, 2, 3, 6], { t: [2, 4, 7], c: [10, 20, 30] }), [null, 10, 10, 20]); });
test('perbandingan mulai dari nol di batang pertama yang tampak', () => { const f = [[100, 110, 121], [null, 50, 25]], m = S.mulai(f, 0, 2); eq.equal(S.persen(f[0], m[0], 0), 0); dekat(S.persen(f[0], m[0], 2), 21); eq.equal(S.persen(f[1], m[1], 0), null); dekat(S.persen(f[1], m[1], 2), -50); eq.equal(S.mulai([[null, null]], 0, 1)[0], null); });
test('buku Replay: fee dua sisi, hasil berantai, pembanding ditahan', () => {
  const fee = { b: .0015, s: .0025 }; let b = S.buku(fee); eq.equal(S.jual(b, 1, 100), b); b = S.beli(b, 0, 100); eq.equal(S.beli(b, 1, 50), b); dekat(S.hasil(b, 100, 100).terbuka, ((.9975 / 1.0015) - 1) * 100); b = S.jual(b, 5, 110); b = S.jual(S.beli(b, 6, 100), 9, 90); const h = S.hasil(b, 90, 100), k = .9975 / 1.0015; dekat(h.total, (1.1 * k * .9 * k - 1) * 100); eq.deepEqual([h.n, h.menang, h.terbuka], [2, 1, null]); dekat(h.tahan, (.9 * k - 1) * 100);
});
test('potongan Replay tidak membawa apa pun dari masa depan', () => { const d = { t: [1, 2, 3], o: [1, 2, 3], h: [1, 2, 3], l: [1, 2, 3], c: [1, 2, 3], vol: [1, 2, 3], z: [{ lo: 3 }], open: 1, q: 1 }, p = S.potong(d, 2); eq.deepEqual([p.c, p.z, p.open], [[1, 2], null, 0]); eq.equal(d.c.length, 3); });
test('Compare di 1W dan 1M: pembanding memakai harga di hari terakhir batang itu, bukan periode sesudahnya', () => {
  const TK = require('../site/teknikal.js'), t = [], c = []; for (let d = 20000; d < 20200; d++) if (![6, 0].includes(new Date(d * 864e5).getUTCDay())) { t.push(d); c.push(d); }
  const o = { t, o: c, h: c, l: c, c, vol: c.map(() => 1), q: 1 }; for (const tf of ['D', 'W', 'M']) { const l = TK.lipat(o, tf); eq.ok(l.t.length > 5); eq.deepEqual(S.selaras(l.t, { t, c }), l.c); }
});
