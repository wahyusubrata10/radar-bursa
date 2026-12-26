'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), M = require('../pipeline/minggu.cjs'), dt = (d) => Date.parse(d + 'T02:00:00Z') / 1000;
test('minggu: hari terakhir tiap minggu, minggu tanpa transaksi memakai harga terakhir, listing baru mulai belakangan', () => {
  const t = ['2026-12-07', '2026-12-11', '2026-12-14', '2026-12-18', '2026-12-21', '2026-12-23'].map(dt), o = M.susun({ A: { t, c: [100, 110, 112, 120, 121, 90] }, B: { t: t.slice(0, 2), c: [50, 55.555] }, C: { t: t.slice(4), c: [7, 8] } }, ['A']);
  eq.deepEqual(o.t.map((d) => new Date(d * 864e5).toISOString().slice(0, 10)), ['2026-12-11', '2026-12-18', '2026-12-23']); eq.deepEqual(o.d, { A: [0, 110, 10, -30], B: [0, 55.56, 0, 0], C: [2, 8] });
});
test('lompatan 12:1 yang belum disesuaikan dibuang bersama riwayat sebelumnya, seperti di grafik saham', () => {
  const t = Array.from({ length: 40 }, (_, i) => dt('2026-10-01') + i * 86400), c = t.map((_, i) => (i < 20 ? 3280 : 272 + i)); c[5] = null; const h = M.potong({ t, c }); eq.equal(h.c.length, 20); eq.equal(h.c[0], 292); eq.equal(h.t[0], t[20]); eq.equal(c.length, 40, 'simpanan tidak berubah'); eq.equal(M.potong({ t, c: t.map(() => 100) }).c.length, 40);
});
