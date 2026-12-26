// Skor fundamental: dihitung tangan
const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/skor-hitung.js');
const Y = ['2023-12-31', '2024-12-31', '2025-12-31'], D = (o) => ({ cur: 'IDR', d: Object.fromEntries(Object.entries(o).map(([k, l]) => ['annual' + k, l.map((v, i) => [Y[i], v]).filter((x) => x[1] != null)])) });
const A = { TotalAssets: [1000, 1000, 1250], NetIncome: [40, 50, 100], OperatingCashFlow: [50, 60, 120], TotalDebt: [300, 300, 250], CurrentAssets: [200, 200, 300], CurrentLiabilities: [100, 100, 120], OrdinarySharesNumber: [1e6, 1e6, 1e6], GrossProfit: [200, 240, 330], OperatingRevenue: [1000, 1000, 1100], StockholdersEquity: [400, 450, 750], RetainedEarnings: [100, 150, 250], OperatingIncome: [60, 70, 125], CashAndCashEquivalents: [50, 50, 100] }, O = { hari: '2026-12-23', mc: 1000 }, N = (o, p) => H.nilai(D({ ...A, ...o }), { ...O, ...p });
test('F-Score sembilan dari sembilan, dengan angka pembandingnya', () => {
  const r = N(); eq.deepEqual([r.F, r.n, r.t], [9, 9, '2025-12-31']); eq.deepEqual(r.f, [[1, 10, 5], [1, 12, 6], [1, 10, 5], [1, 1.2, null], [1, 20, 30], [1, 2.5, 2], [1, 1, 1], [1, 30, 24], [1, 1.1, 1]]);
});
test('tiap kriteria gagal sendiri-sendiri', () => {
  const g = (o, p) => N(o, p).f.map((x) => x[0]).join(''); eq.equal(g({ NetIncome: [40, 50, -10] }), '010111111'); eq.equal(g({ OperatingCashFlow: [50, 60, 90] }), '111011111'); eq.equal(g({ OperatingCashFlow: [50, 60, -1] }), '101011111'); eq.equal(g({ TotalDebt: [300, 300, 400] }), '111101111'); eq.equal(g({ CurrentAssets: [200, 200, 230] }), '111110111');
  eq.equal(g({ OrdinarySharesNumber: [1e6, 1e6, 1.01e6] }), '111111011'); eq.equal(g({ OrdinarySharesNumber: [1e6, 1e6, 1.004e6] }), '111111111', 'program saham karyawan kecil'); eq.equal(g({ GrossProfit: [200, 240, 200] }), '111111101'); eq.equal(g({ OperatingRevenue: [1000, 1000, 900], GrossProfit: [200, 240, 330] }), '111111110'); eq.equal(g({ TotalDebt: [0, 0, 0] }), '111111111', 'tanpa utang');
});
test('pemecahan saham bukan penerbitan saham, dan data yang bolong tidak dihitung lulus', () => {
  const s = { splits: [['2025-06-01', 5]] }; eq.equal(N({ OrdinarySharesNumber: [1e6, 1e6, 5e6] }, s).f[6][0], 1); eq.equal(N({ OrdinarySharesNumber: [1e6, 1e6, 5e6] }).f[6][0], 0); eq.equal(N({ OrdinarySharesNumber: [5e6, 5e6, 5e6] }, s).f[6][0], 1, 'sudah disesuaikan sumber'); eq.equal(N({ OrdinarySharesNumber: [1e6, 1e6, 6e6] }, s).f[6][0], 0);
  const b = N({ GrossProfit: [null, null, null] }); eq.deepEqual([b.F, b.n, b.f[7][0]], [8, 8, null]); eq.equal(N({ GrossProfit: [null, null, null], CurrentAssets: [null, null, null] }).F, undefined); eq.equal(N({}, { bank: true }), null); eq.equal(N({}, { hari: '2028-12-23' }), null);
});
test("Z''-Score, EV/EBIT, dan ROIC", () => {
  const r = N(), x = [180 / 1250, 250 / 1250, 125 / 1250, 750 / 500]; eq.ok(Math.abs(r.z - (6.56 * x[0] + 3.26 * x[1] + 6.72 * x[2] + 1.05 * x[3])) < 1e-3); eq.equal(H.zona(r.z), 'aman'); eq.deepEqual([2.61, 2.6, 1.1, 1.09, null].map(H.zona), ['aman', 'abu', 'abu', 'bahaya', null]);
  eq.equal(r.ev, 9.2, '(1000 + 250 − 100) / 125'); eq.equal(r.ic, 13.89, '125 / (750 + 250 − 100)'); eq.equal(N({}, { keu: true }), null, 'sektor keuangan'); eq.equal(N({}, { mc: NaN }).ev, undefined); eq.equal(N({ OperatingIncome: [1, 1, -5] }).ev, undefined); eq.equal(N({ CashAndCashEquivalents: [0, 0, 990] }).ic, undefined, 'modal investasi terlalu kecil');
});
test('Greenblatt: peringkat gabungan, nilai sama berbagi peringkat', () => { const l = H.greenblatt([{ s: 'A', ev: 5, ic: 10 }, { s: 'B', ev: 4, ic: 30 }, { s: 'C', ev: 4, ic: 20 }, { s: 'D', ev: null, ic: 99 }]); eq.deepEqual(l.map((x) => [x.s, x.re, x.rr, x.r]), [['B', 1, 1, 2], ['C', 1, 2, 3], ['A', 3, 3, 6]]); eq.ok(H.utuh(H.ringkas(N())) && !H.utuh([1, 2])); });
test('kepentingan non-pengendali masuk ke EV, modal, dan liabilitas', () => {
  const g = { TotalEquityGrossMinorityInterest: [500, 550, 1000], NetIncomeIncludingNoncontrollingInterests: [50, 65, 130] }, r = N(g); eq.equal(r.ev, 11.2, '(1000 + 250 + 250 − 100) / 125'); eq.equal(r.ic, 10.87, '125 / (1000 + 250 − 100)'); eq.equal(r.x[3], 4, '1000 / 250'); eq.equal(r.f[3][0], 0, 'arus kas 120 di bawah laba grup 130');
  const b = N({ NetIncomeIncludingNoncontrollingInterests: [50, 65, 130] }); eq.deepEqual([b.nci, b.ev, b.ic, b.F], [1, undefined, undefined, 8]); eq.equal(N({ NetIncomeIncludingNoncontrollingInterests: [41, 52, 105] }).nci, undefined);
});
test('laba operasi yang dihentikan dikeluarkan, dan perusahaan rugi ditandai', () => {
  const r = N({ NetIncomeDiscontinuousOperations: [null, null, 60] }); eq.deepEqual(r.f[0], [1, 4, 5]); eq.equal(r.f[2][0], 0); const l = N({ NetIncome: [-90, -80, -10] }); eq.deepEqual([l.F, l.rugi, H.ringkas(l)[5]], [8, 1, 1]); eq.equal(H.ringkas(N())[5], 0); eq.equal(N({}, { mc: -200 }).en, 1);
});
test('setiap filter punya kata ringkas untuk daftar hasil', () => {
  const j = require('fs').readFileSync(require('path').join(__dirname, '../site/alat.js'), 'utf8'), a = j.slice(j.indexOf('const SYARAT = {'), j.indexOf('\n};', j.indexOf('const SYARAT = {'))), b = j.match(/const RINGKAS = \{(.*)\};/)[1], k = [...a.matchAll(/^  (\w+): \{ n: /gm)].map((x) => x[1]); eq.ok(k.length >= 15, k.length); for (const x of k) eq.match(b, new RegExp(`(^|[ ,])${x}: \\(`), x);
});
test('baris skor yang rusak ditolak', () => { eq.ok(H.utuh([9, 9, 3, null, 5, 0])); eq.ok(!H.utuh([12, 9, 3, null, 5, 0])); eq.ok(!H.utuh([1, 2])); });
