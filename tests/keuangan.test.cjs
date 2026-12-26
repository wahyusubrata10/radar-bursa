'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), P = require('../pipeline/keuangan.cjs'), H = require('../site/keuangan-hitung.js');
const J = 1e6, T = (l) => l.map(([t, v]) => [t, v * J]);
const RAW = { cur: 'IDR', d: { annualOperatingRevenue: T([['2022-12-31', 100], ['2023-12-31', 110], ['2024-12-31', 120], ['2025-12-31', 133.1]]), annualNetIncomeCommonStockholders: T([['2022-12-31', 10], ['2023-12-31', -5], ['2024-12-31', 12], ['2025-12-31', 20]]), quarterlyOperatingRevenue: T([['2025-09-30', 30], ['2025-12-31', 35], ['2026-03-31', 36], ['2026-06-30', 37], ['2026-09-30', 40]]), quarterlyNetIncomeCommonStockholders: T([['2025-09-30', 4], ['2025-12-31', 5], ['2026-03-31', 6], ['2026-06-30', 7], ['2026-09-30', 8]]), annualTotalAssets: T([['2025-12-31', 500]]), quarterlyTotalAssets: T([['2026-06-30', 550]]), annualStockholdersEquity: T([['2025-12-31', 200]]), quarterlyStockholdersEquity: T([['2026-06-30', 220]]), annualCashDividendsPaid: T([['2025-12-31', -8]]), annualFreeCashFlow: T([['2025-12-31', 12]]), annualOperatingCashFlow: T([['2025-12-31', 18]]) } };
const K = { s: 'AAAA', ...P.susun(RAW, { hari: '2026-12-23', fx: 1, sh: 1e9 }) };
test('keuangan: kolom, 12 bulan terakhir dari empat kuartal, dividen positif, saldo terbaru', () => {
  eq.equal(H.utuh(K), true); eq.deepEqual(K.y, ['2022-12-31', '2023-12-31', '2024-12-31', '2025-12-31']); eq.equal(K.h, '2026-09-30'); eq.deepEqual(K.d.rev[2], 148); eq.equal(K.d.ni[2], 26); eq.deepEqual(K.d.dv[0], [null, null, null, 8]); eq.equal(K.d.dv[2], null, 'tanpa kuartal dividen: tidak ditebak'); eq.equal(K.d.as[2], 550); eq.equal(K.sh, 1000);
});
test('keuangan: angka trailing didahulukan, dan bisa lebih baru dari kuartal terakhir', () => {
  const r = structuredClone(RAW); r.d.quarterlyOperatingRevenue.pop(); r.d.quarterlyNetIncomeCommonStockholders.pop(); r.d.trailingNetIncomeCommonStockholders = T([['2026-09-30', 27]]); r.d.trailingOperatingRevenue = T([['2026-09-30', 149]]); const k = P.susun(r, { hari: '2026-12-23', fx: 1, sh: 1 }); eq.equal(k.h, '2026-09-30'); eq.equal(k.d.ni[2], 27); eq.equal(k.d.rev[2], 149); eq.equal(k.d.as[2], 550);
});
test('keuangan: laporan basi dan laporan kosong tidak ditampilkan', () => {
  eq.equal(P.susun(RAW, { hari: '2029-12-23' }), null); eq.equal(P.susun({ cur: 'IDR', d: {} }, { hari: '2026-12-23' }), null); eq.equal(P.susun(null, {}), null); eq.equal(H.utuh({ v: 1, s: 'A', y: ['x'], q: [], d: { rev: [[1, 2], [], null] } }), false);
});
test('tabel: baris turunan, satuan, bank tanpa DER', () => {
  const t = H.tabel(K, 'laba', 'y'), b = Object.fromEntries(t.baris.map((x) => [x[0], x[3]])); eq.equal(t.t.length, 5); eq.equal(t.ttm, true); eq.equal(b.nm[0], 10); eq.equal(b.nm[1] < 0, true); eq.equal(b.gp, undefined); eq.deepEqual(t.unit, [1, 'juta']);
  const n = H.tabel(K, 'neraca', 'y').baris.map((x) => x[0]); eq.deepEqual(n, ['as', 'eq', 'roe']); eq.equal(H.tabel(K, 'neraca', 'y').baris.at(-1)[3].at(-1).toFixed(2), '11.82'); eq.deepEqual(H.tabel({ ...K, bank: 1 }, 'neraca', 'y').baris.map((x) => x[0]), ['as', 'eq', 'ea', 'roe']); eq.equal(H.tabel(K, 'kas', 'y').baris.find((x) => x[0] === 'cx')[3][3], 6); eq.equal(H.tabel(K, 'laba', 'q').t.length, 5);
});
test('yoy dan CAGR: dasar negatif tidak dijadikan persen', () => {
  eq.deepEqual(H.yoy(K, 'rev', 'y').map((x) => x && +x.toFixed(2)), [null, 10, 9.09, 10.92]); eq.deepEqual(H.yoy(K, 'ni', 'y').map((x) => x && Math.round(x)), [null, -150, null, 67]); eq.equal(H.yoy(K, 'rev', 'q').at(-1).toFixed(2), '33.33'); eq.equal(H.cagr(K, 'rev').toFixed(3), '10.000'); eq.equal(H.cagr({ ...K, d: { ni: [[-1, 1, 1, 5], [], null] } }, 'ni'), null);
});
test('fair value: dihitung tangan, dan return serta growth tersirat adalah kebalikannya', () => {
  // EPS 100, growth 10%, payout 50%, 2 tahun, r 10%: dividen 55/1,1 + 60,5/1,21 = 100; harga akhir 121 x 10 / 1,21 = 1.000
  const a = { eps: 100, g: 10, pe: 10, r: 10, n: 2, bagi: 50 }; eq.equal(H.wajar(a).toFixed(6), '1100.000000'); eq.equal(H.hasil(1100, a).toFixed(6), '10.000000'); eq.equal(H.tersirat(1100, a).toFixed(6), '10.000000'); eq.ok(H.hasil(900, a) > 10 && H.tersirat(900, a) < 10); eq.equal(H.tersirat(1e12, a), null);
});
test('skenario: urut dari bear ke bull, exit PER tidak menganggap valuasi pasti pulih, growth dibatasi', () => {
  for (const x of [{ p: 90, eps: 10, laba3: 60, per: { m: 12, sd: .3 }, med: 9, payout: 47 }, { p: 60, eps: 10, laba3: -20, per: null, med: 9, payout: null }, { p: 400, eps: 10, laba3: null, rev3: null, per: { m: 80, sd: .5 }, med: 9, payout: 300, us: true }, { p: 62, eps: 10, laba3: 5, per: { m: 26, sd: .4 }, med: 9, payout: 95 }, { p: 10, eps: 10, laba3: 5, per: { m: 2.4, sd: .4 }, med: 9, payout: 20 }]) {
    const s = H.skenario(x), v = s.map(H.wajar), kini = x.p / x.eps; eq.ok(v[0] < v[1] && v[1] < v[2], v.join()); eq.ok(s[0].pe <= kini + .25, 'bear tidak di atas PER sekarang'); eq.ok(s[1].pe <= 1.25 * kini + .25); eq.ok(s[2].pe <= 1.5 * kini + .25); eq.ok(s.every((a) => a.g >= -8 && a.g <= 15 && a.pe >= 1 && a.pe <= Math.max(x.us ? 35 : 25, kini) && a.bagi >= 0 && a.bagi <= 100));
  }
  eq.equal(H.skenario({ p: 9, eps: 1, laba3: 10, per: { m: 16, sd: .3 }, med: 8, payout: 0 })[1].pe, 11.5, 'dibatasi 1,25x PER sekarang (11,25)'); eq.equal(H.skenario({ p: 16, eps: 1, laba3: 10, per: { m: 9, sd: .3 }, med: 8, payout: 0 })[1].pe, 12, 'akar 16 x 9');
});
test('fair value tidak tampil bila laba 12 bulan tidak mewakili usahanya; EPS siklikal dibatasi', () => {
  const o = { pe: 8, ni: 100, op: 130, tahunan: [80, 90, 100, 110] }; eq.equal(H.pagar(o), null); for (const x of [{ pe: 61 }, { old: 1 }, { luar: true }, { op: -1 }, { op: 40 }, { tahunan: [-500, 90, 100] }]) eq.ok(H.pagar({ ...o, ...x }), JSON.stringify(x)); eq.equal(H.pagar({ ...o, op: 40, keuangan: true }), null); eq.equal(H.pagar({ ...o, op: null }), null);
  eq.equal(H.epsRata(10, 130), 15); eq.equal(H.epsRata(10, 12), 12); eq.equal(H.epsRata(10, -3), null); eq.equal(H.epsRata(100, 2, 7000), null); eq.equal(H.epsRata(100, 2, 100), 2);
});

test('jumlah saham yang turun mendadak tidak dipakai untuk PER, PBV, dan market cap', () => {
  const F = require('../pipeline/fund.cjs'), n = (l) => ({ d: { annualOrdinarySharesNumber: l } }); eq.equal(F.sahamJanggal(n([['2022-12-31', 2296], ['2023-12-31', 1173], ['2024-12-31', 1170]])), true); eq.equal(F.sahamJanggal(n([['2022-12-31', 100], ['2023-12-31', 92], ['2024-12-31', 400]])), false, 'buyback biasa dan rights issue'); eq.equal(F.sahamJanggal(n([['2022-12-31', 100], ['2023-12-31', 10]]), [['2023-06-01', .1]]), false, 'reverse split tercatat'); eq.equal(F.sahamJanggal(null), false);
  const h = new Date(Date.now() - 80 * 864e5).toISOString().slice(0, 10), raw = (a) => ({ cur: 'IDR', d: { annualNetIncome: [[h, 50]], annualStockholdersEquity: [[h, 200]], annualOrdinarySharesNumber: [['2022-12-31', a], [h, 10]] } }); eq.equal(F.derive(raw(10), { price: 20, fx: 1 }).pe, 4); const x = F.derive(raw(20), { price: 20, fx: 1 }); eq.ok(Number.isNaN(x.pe) && Number.isNaN(x.pb) && Number.isNaN(x.marketCap)); eq.equal(x.roe, 25);
});
test('exit PER awal tidak melewati batas slider 50x', () => { for (const s of H.skenario({ eps: 1, p: 59, laba3: 10, per: { m: 55, sd: .2 }, med: 20, us: true })) eq.ok(s.pe <= 50, s.k); });
test('selisih angka 12 bulan sumber dan jumlah empat kuartal', () => { const j = (t) => ({ q: ['a', 'b', 'c', 'd'], h: 'd', d: { rev: [[1], [10, 10, 10, 10], t], ni: [[1], [1, 1, 1, null], 9] } }); eq.equal(H.bedaTtm(j(40)), false); eq.equal(H.bedaTtm(j(43)), true); eq.equal(H.bedaTtm({ ...j(43), h: 'c' }), false); });
test('tahun buku kembar dari sumber dibuang, yang angkanya berbeda tetap ada', () => {
  const S = (l) => l.map(([t, v]) => [t, v]), raw = (ni) => ({ cur: 'IDR', d: { annualTotalRevenue: S([['2023-12-31', 9e8], ['2024-03-31', 1e9], ['2024-12-31', 1e9]]), annualNetIncome: S([['2023-12-31', 1e8], ['2024-03-31', ni], ['2024-12-31', 2e8]]) } });
  eq.deepEqual(P.susun(raw(2e8), { hari: '2025-06-01' }).y, ['2023-12-31', '2024-12-31']); eq.equal(P.susun(raw(3e8), { hari: '2025-06-01' }).y.length, 3);
});
