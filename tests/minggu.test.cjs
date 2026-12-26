'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), M = require('../pipeline/minggu.cjs'), dt = (d) => Date.parse(d + 'T02:00:00Z') / 1000;
test('minggu: hari terakhir tiap minggu, minggu tanpa transaksi memakai harga terakhir, listing baru mulai belakangan', () => {
  const t = ['2026-12-07', '2026-12-11', '2026-12-14', '2026-12-18', '2026-12-21', '2026-12-23'].map(dt), o = M.susun({ A: { t, c: [100, 110, 112, 120, 121, 90] }, B: { t: t.slice(0, 2), c: [50, 55.555] }, C: { t: t.slice(4), c: [7, 8] } }, ['A']);
  eq.deepEqual(o.t.map((d) => new Date(d * 864e5).toISOString().slice(0, 10)), ['2026-12-11', '2026-12-18', '2026-12-23']); eq.deepEqual(o.d, { A: [0, 110, 10, -30], B: [0, 55.56, 0, 0], C: [2, 8] });
});
