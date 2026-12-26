'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), X = require('../site/xray-hitung.js'), A = require('../site/asli-hitung.js');
const dekat = (a, b, e = .01) => eq.ok(Math.abs(a - b) <= e, `${a} bukan ${b}`);
test('XIRR: satu setoran, setoran bertahap, dan yang tidak punya jawaban', () => {
  dekat(X.xirr([['2025-01-01', -100], ['2026-01-01', 110]]), 10); dekat(X.xirr([['2024-01-01', -100], ['2025-12-31', 81]]), -10, .05); dekat(X.xirr([['2024-12-31', -100], ['2025-12-31', -100], ['2026-12-31', 231]]), 10, .02);
  eq.equal(X.xirr([['2025-01-01', -100]]), null); eq.equal(X.xirr([['2025-01-01', 100], ['2026-01-01', 5]]), null);
});
const riwayat = { v: 1, sampai: '2026-01-01', ihsg: [['2025-01-01', 7000], ['2025-07-01', 7350], ['2026-01-01', 7700]], d: { AAA: { v: [['2025-06-01', 50]] }, BBB: { p: [['2025-03-01', 5, 1]] } } };
const B = { hari: '2026-01-01', saham: { AAA: { s: 'AAA', p: 1100, day: '2026-01-01' }, BBB: { s: 'BBB', p: 90, day: '2026-01-01' } }, riwayat, ihsg: 7700 }, tx = (id, s, a, t, q, h) => ({ id, s, a, t, q, h: h * 100 }), j = { v: 1, tx: [tx('aaaa', 'AAA', 'beli', '2025-01-01', 1000, 1000), tx('bbbb', 'BBB', 'beli', '2025-01-01', 1000, 500), tx('cccc', 'BBB', 'jual', '2025-07-01', 2500, 100)] };
test('sumber return tepat sampai rupiah: harga + dividen - fee = total P/L', () => {
  const { l, t } = A.hitung(j, B), s = X.sumber(l); eq.equal(s.untung, t.untung); eq.equal(s.harga + s.dividen - s.fee, t.untung); eq.equal(s.dividen, 45000); eq.equal(s.harga, 100000 + (250000 - 250000) + (225000 - 250000)); dekat(s.saham.reduce((a, x) => a + x.pct, 0), t.pct, 1e-9); eq.equal(s.saham[0].s, 'AAA');
});
test('dua pembanding sekaligus: tanggal dan nominal sama, IHSG termasuk dividen', () => {
  const k = X.kinerja(j, B), t = A.hitung(j, B).t; eq.equal(k.porto.u, t.untung); eq.equal(k.beli, t.beli); const satu = { v: 1, tx: [j.tx[0]] }, a = X.kinerja(satu, B); dekat(a.ihsg.pct, (1.1 * (1 + X.NET) - 1) * 100, .01); dekat(a.ihsg.xirr, a.ihsg.pct, .02); dekat(a.deposito.pct, 3, .02); dekat(a.deposito.xirr, 3, .02);
  eq.ok(k.ihsg.u < (t.beli * .135)); eq.equal(X.kinerja(satu, { ...B, riwayat: null }).ihsg, null); eq.ok(X.kinerja(satu, { ...B, riwayat: null }).deposito);
});
test('XIRR belum ditampilkan sebelum setahun', () => { const k = X.kinerja({ v: 1, tx: [tx('dddd', 'AAA', 'beli', '2025-07-01', 100, 1000)] }, B); eq.equal(k.porto.xirr, null); eq.ok(k.ihsg.pct > 0); });
test('PER gabungan memakai rata-rata harmonik dan melaporkan cakupan', () => { const g = X.gabung([{ v: 100, pe: 10, pb: 1, div: 4 }, { v: 100, pe: 30, div: 0 }, { v: 200, pe: null }]); dekat(g.pe[0], 15); dekat(g.pe[1], .5); dekat(g.div[0], 2); eq.deepEqual(g.rc, [null, 0]); });
const L = [{ s: 'A', q: 6000, p: 1000, lot: 100 }, { s: 'B', q: 2000, p: 1000, lot: 100 }, { s: 'C', q: 2000, p: 1000, lot: 100 }];
const jumlah = (r, l) => l.reduce((a, x) => a + (x.q + (r.aksi.find((y) => y.s === x.s)?.a === 'jual' ? -1 : 1) * (r.aksi.find((y) => y.s === x.s)?.lembar || 0)) * x.p, 0);
const catat = (r, l) => l.map((x) => { const y = r.aksi.find((z) => z.s === x.s); return y ? { ...x, q: x.q + (y.a === 'jual' ? -1 : 1) * y.lembar } : x; });
test('batas bobot: kelebihan dialihkan, lot bulat, uang tidak hilang', () => {
  const r = X.rebalance(L, { cara: 'batas', w: 40 }); eq.deepEqual([r.aksi[0].s, r.aksi[0].a, r.aksi[0].lot], ['A', 'jual', 20]); eq.deepEqual(r.aksi.slice(1).map((x) => x.a), ['beli', 'beli']); eq.ok(r.l.every((x) => x.jadi <= 41)); eq.ok(r.kas < 200000); dekat(jumlah(r, L) + r.kas + r.fee, 10000000, .01);
});
test('batas yang tidak mungkin dicapai dikatakan, bukan disuruh jual terus', () => { const r = X.rebalance(L, { cara: 'batas', w: 25 }); eq.equal(r.mustahil, true); eq.deepEqual(r.aksi, []); });
test('setelah saran dicatat, tidak ada saran kedua untuk batas yang sama', () => { let z = 11, n = 0; const a = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3000; i++) { const l = Array.from({ length: 2 + Math.floor(a() * 9) }, (_, k) => ({ s: 'S' + k, q: 100 * (1 + Math.floor(a() * 900)), p: 50 + Math.floor(a() * 9000), lot: 100, beku: a() < .1, tolak: a() < .3 })), w = [15, 20, 25, 30, 40][Math.floor(a() * 5)], r = X.rebalance(l, { cara: 'batas', w }); if (r.mustahil || !r.aksi.length) continue; n++; eq.deepEqual(X.rebalance(catat(r, l), { cara: 'batas', w }).aksi, []); eq.ok(r.l.every((x) => x.jadi <= w + 1 + 1e-6 || l.find((y) => y.s === x.s).beku)); eq.ok(!r.aksi.some((x) => x.a === 'beli' && l.find((y) => y.s === x.s).tolak)); } eq.ok(n > 300, String(n)); });
test('dana baru tidak menyisihkan jatah untuk saham yang ditolak', () => { const r = X.rebalance([{ s: 'A', q: 1000, p: 1000, lot: 100, tolak: true }, { s: 'B', q: 1000, p: 1000, lot: 100 }, { s: 'C', q: 2000, p: 1000, lot: 100 }], { cara: 'dana', dana: 5000000 }); eq.ok(r.kas < 200000, String(r.kas)); eq.ok(!r.aksi.some((x) => x.s === 'A')); });
test('bobot rata: jual lalu beli dalam lot, kas tidak pernah minus', () => {
  const r = X.rebalance(L, { cara: 'rata' }); eq.ok(r.kas >= 0); eq.ok(r.l.every((x) => Math.abs(x.jadi - 33.3) < 1.5), JSON.stringify(r.l)); dekat(jumlah(r, L) + r.kas + r.fee, 10000000, .01); eq.ok(r.aksi.every((x) => Number.isInteger(x.lot)));
});
test('dana baru: hanya membeli, tidak melebihi dana', () => { const r = X.rebalance(L, { cara: 'dana', dana: 3000000 }); eq.ok(r.aksi.length && r.aksi.every((x) => x.a === 'beli' && x.s !== 'A')); eq.ok(r.kas >= -1e-6); });
test('suspensi tidak disentuh, saham yang ditolak tidak ditambah, lot ganjil tetap', () => {
  const r = X.rebalance([{ ...L[0], beku: true }, { ...L[1], tolak: true }, { s: 'C', q: 50, p: 1000, lot: 100 }], { cara: 'rata', dana: 1000000 }); eq.ok(!r.aksi.some((x) => x.s === 'A' || (x.s === 'B' && x.a === 'beli'))); const o = X.rebalance([{ s: 'C', q: 50, p: 1000, lot: 100 }], { cara: 'batas', w: 10 }); eq.deepEqual(o.aksi, []);
});
test('acak 400 portofolio: kas tidak minus, uang utuh, berhenti', () => { let z = 7; const a = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 400; i++) { const l = Array.from({ length: 1 + Math.floor(a() * 9) }, (_, k) => ({ s: 'S' + k, q: Math.floor(a() * 90000) + 1, p: 50 + Math.floor(a() * 20000), lot: 100, beku: a() < .1, tolak: a() < .2 })), dana = Math.floor(a() * 2e7); for (const cara of ['batas', 'rata', 'dana']) { const r = X.rebalance(l, { cara, w: 10 + Math.floor(a() * 40), dana }); eq.ok(r.kas >= -1e-3); dekat(jumlah(r, l) + r.kas + r.fee, l.reduce((t, x) => t + x.q * x.p, 0) + (cara === 'dana' ? dana : 0), .5); if (cara === 'dana') eq.ok(r.aksi.every((x) => x.a === 'beli')); } } });
