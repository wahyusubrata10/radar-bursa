'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), A = require('../site/acara-hitung.js'), h = A.hariKe;
test('kejadian dipasang ke lilin pertama yang memuatnya', () => {
  const T = ['2026-12-21', '2026-12-22', '2026-12-23'].map(h), l = A.susun({ dv: [['2026-12-22', 35], ['2027-01-05', 10], ['2020-01-01', 1], ['2026-12-21', 0]], pecah: [['2026-12-22', 5], ['2026-12-21', 1]], kabar: [{ d: Date.parse('2026-12-21T18:30:00Z'), t: 'larut malam WIB' }, { d: Date.parse('2026-12-26T03:00:00Z'), t: 'akhir pekan' }], tx: [{ a: 'beli', t: '2026-12-21', q: 100 }, { a: 'jual', t: Date.parse('2026-12-23T02:00:00Z'), q: 100 }] }), m = A.pasang(T, l);
  eq.deepEqual([...m].map(([i, a]) => [i, a.map((x) => x.j).join('')]), [[0, 'B'], [1, 'DSN'], [2, 'JN']]);
});
test('lilin mingguan bertanggal hari terakhirnya', () => { const T = ['2026-12-11', '2026-12-18', '2026-12-23'].map(h); eq.deepEqual([...A.pasang(T, A.susun({ dv: [['2026-12-14', 1], ['2026-12-09', 1], ['2026-12-04', 1]] }), 7).keys()], [0, 1]); eq.equal(A.pasang([], []).size, 0); });
test('tanda berdekatan digabung, hurufnya sesuai isi', () => {
  const x = (j) => ({ j }), g = A.gabung([[0, [x('D')]], [1, [x('N')]], [9, [x('B')]]], (i) => i * 10, 20); eq.deepEqual(g.map((k) => [k.x, k.isi.length]), [[0, 2], [90, 1]]);
  eq.deepEqual([[x('D')], [x('D'), x('D')], [x('N')], [x('N'), x('N')], [x('B'), x('N')]].map(A.huruf), ['D', 'D', 'N', '2', '2']);
  const r = A.gabung(Array.from({ length: 12 }, (_, i) => [i, [x('N')]]), (i) => i * 10, 25); eq.deepEqual(r.map((k) => [k.x, k.isi.length]), [[0, 3], [30, 3], [60, 3], [90, 3]], 'event berurutan tidak merambat jadi satu tanda');
});
