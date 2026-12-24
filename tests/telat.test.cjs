const test = require('node:test'), eq = require('node:assert'), P = require('../pipeline/plain.cjs');
test('laporan keuangan yang belum terbit di sumber ditandai sesudah tenggat dan kelonggaran 21 hari', () => {
  eq.equal(P.laporanTelat('2026-06-30', '2026-12-23'), 'Laporan Q3 2026'); eq.equal(P.laporanTelat('2026-09-30', '2026-12-23'), ''); eq.equal(P.laporanTelat('2026-06-30', '2026-11-10'), ''); eq.equal(P.laporanTelat('2026-06-30', '2026-11-21'), 'Laporan Q3 2026');
  eq.equal(P.laporanTelat('2026-09-30', '2027-03-31'), ''); eq.equal(P.laporanTelat('2026-09-30', '2027-04-25'), 'Laporan tahunan 2026'); eq.equal(P.laporanTelat('2026-12-31', '2027-05-25'), 'Laporan Q1 2027'); eq.equal(P.laporanTelat('', '2027-05-25'), ''); eq.equal(P.laporanTelat('2026-09-30', '2027-01-10'), '');
});
const S = (o = {}, f = {}) => ({ idx: true, arb: .07, sector: 'Energi', plan: { bias: 1, invalid: 90, targets: [130], entry: [98, 101], type: '' }, f: { close: 100, atrPct: 3, medValue20: 5e9, avgValue20: 5e9, ...f }, ...o });
test('jarak stop loss dihitung dalam sesi ARB', () => {
  eq.equal(P.sesiArb(S()), 2); eq.equal(P.sesiArb(S({ plan: { bias: 1, invalid: 93, targets: [] } })), 1); eq.equal(P.sesiArb(S({ plan: { bias: 1, invalid: 80, targets: [] } })), 4); eq.equal(P.sesiArb(S({}, { ppk: 1 })), 1); eq.equal(P.sesiArb(S({ idx: false })), 0); eq.equal(P.sesiArb(S({ plan: { bias: 1, invalid: 105, targets: [] } })), 0);
  eq.ok(P.warn(S({ plan: { bias: 1, invalid: 80, targets: [130], entry: [98, 101] } }), { usaha: 50 }).some((x) => /4 sesi ARB/.test(x))); eq.ok(!P.warn(S(), { usaha: 50 }).some((x) => /ARB/.test(x)));
});
test('likuiditas memakai median, bukan rata-rata yang tertarik satu hari ramai', () => { eq.ok(P.warn(S({}, { medValue20: 5e8, avgValue20: 9e9 }), { usaha: 50 }).some((x) => /Likuiditas/.test(x))); eq.ok(!P.warn(S({}, { medValue20: 2e9, avgValue20: 5e8 }), { usaha: 50 }).some((x) => /Likuiditas/.test(x))); });
test('pertumbuhan laba tidak dipuji bila laporannya sudah lama', () => { const r = { usaha: 90 }, f = { roe: 20, netMargin: 10, epsGrowth: 40 }; eq.ok(P.why(S({}, f), r).some((x) => /EPS/.test(x))); eq.ok(!P.why(S({ telat: 'Laporan Q3 2026' }, f), r).some((x) => /EPS|Fundamental/.test(x))); eq.ok(P.warn(S({ telat: 'Laporan Q3 2026' }, f), r)[0].startsWith('Laporan Q3 2026')); });
