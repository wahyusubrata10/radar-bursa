const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/daftar-hitung.js');
test('daftar dari simpanan atau cadangan dibersihkan', () => {
  const l = H.bersih([{ id: 'a', n: '  Dividen  ', s: ['BBCA', 'BBCA', 'x y', 5, 'AAPL'] }, { id: 'a', n: 'Bank', s: null }, { n: 'dividen', s: [] }, { n: '' }, null, 7, { n: 'A\u202eB\u0000', s: ['ANTM'] }]); eq.deepEqual(l.map((x) => [x.n, x.s]), [['Dividen', ['BBCA', 'AAPL']], ['Bank', []], ['AB', ['ANTM']]]); eq.equal(new Set(l.map((x) => x.id)).size, 3);
  for (const x of [null, undefined, 'x', {}, 5]) eq.deepEqual(H.bersih(x), []); eq.equal(H.bersih(Array.from({ length: 40 }, (_, i) => ({ n: 'D' + i }))).length, H.MAKS); eq.equal(H.bersih([{ n: 'x'.repeat(99) }])[0].n.length, 24);
});
test('nama kosong, kembar, dan daftar penuh ditolak; ganti nama sendiri boleh', () => { const l = H.bersih([{ id: 'a', n: 'Bank' }]); eq.ok(H.bisa(l, ' ')); eq.ok(H.bisa(l, 'BANK')); eq.equal(H.bisa(l, 'BANK', 'a'), null); eq.equal(H.bisa(l, 'Energi'), null); eq.ok(H.bisa(Array.from({ length: H.MAKS }, (_, i) => ({ id: '' + i, n: 'D' + i })), 'Baru')); });
test('isi mengikuti watchlist; bintang dilepas tidak tampil tetapi tidak terhapus', () => { let l = H.bersih([{ id: 'a', n: 'Bank' }]); l = H.alih(l, 'a', 'BBRI'); l = H.alih(l, 'a', 'BBCA'); eq.deepEqual(H.isi(l[0], ['BBCA', 'ANTM', 'BBRI']), ['BBCA', 'BBRI']); eq.deepEqual(H.isi(l[0], ['ANTM']), []); eq.deepEqual(H.isi(null, ['ANTM']), ['ANTM']); eq.deepEqual(H.alih(l, 'a', 'BBRI')[0].s, ['BBCA']); });
test('ringkasan harian dan urutan', () => {
  const r = H.ringkas([{ d: 2 }, { d: -1 }, { d: 0 }, { d: null }, { d: 9, old: 1 }], .5); eq.equal(r.n, 5); eq.equal(r.naik, 1); eq.equal(r.turun, 1); eq.ok(Math.abs(r.rata - 1 / 3) < 1e-9 && Math.abs(r.beda + 1 / 6) < 1e-9); eq.equal(H.ringkas([], 1).rata, null);
  const l = [{ s: 'B', v: null }, { s: 'A', v: 2 }, { s: 'C', v: 5 }]; eq.deepEqual(H.urut(l, (x) => x.v, -1).map((x) => x.s), ['C', 'A', 'B']); eq.deepEqual(H.urut(l, (x) => x.v, 1).map((x) => x.s), ['A', 'C', 'B']); eq.deepEqual(H.urut(l, (x) => x.s, 1).map((x) => x.s), ['A', 'B', 'C']);
});
test('selisih dari IHSG hanya memakai saham BEI', () => { const r = H.ringkas([{ mk: 'id', d: 2 }, { mk: 'us', d: -4 }], .5); eq.equal(r.rata, -1); eq.equal(r.beda, 1.5); eq.equal(r.us, true); eq.equal(H.ringkas([{ mk: 'us', d: 1 }], .5).beda, null); });
