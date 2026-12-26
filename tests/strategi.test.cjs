'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), H = require('../site/strategi-hitung.js'), P = require('../pipeline/strategi.cjs'), { URUT } = require('../site/rapor-hitung.js');
const S = (o = {}) => ({ s: 'AAAA', mk: 'id', sec: 'Kesehatan', p: 1000, f: { mc: 2e13, pe: 10, pb: 2 }, ...o }), R = (o = {}) => ({ c: URUT.map(([, k]) => o[k] || [null, null, null, null, 'data']) });
const K = (o = {}) => ({ fx: 1, y: ['2022-12-31', '2023-12-31', '2024-12-31', '2025-12-31'], d: { ni: [[1e6, 2e6, 2e6, 2e6], [], 2.5e6], eq: [[5e6, 8e6, 9e6, 1e7], [], 1e7], rev: [[8e6, 9e6, 9e6, 1e7], [], 1e7], gp: [[4e6, 5e6, 5e6, 5e6], [], 5e6], debt: [[0, 0, 0, 3e6], [], 5e6], as: [[1e7, 1e7, 1e7, 2e7], [], 2e7], ocf: [[2e6, 2e6, 3e6, 3e6], [], 3e6], fcf: [[1e6, 1e6, 2e6, -1e6], [], 1e6], ...o }, f: { t: '2025-12-31', x: [.3] } });
test('ukuran laporan dihitung dari angka yang sama', () => {
  const o = P.laporan(S(), K(), R({ laba3: [1, 25, 5], cr: [1, 2.5, 1], der: [1, 50, 100] }), ['2026-09-30', 120, 100, 30, 20], 16000);
  eq.equal(o.pe3, 10); eq.equal(o.graham, 20); eq.equal(o.rugiN, 0); eq.equal(o.roeMin, 20); eq.equal(o.gm, 50); eq.equal(o.nm, 25); eq.equal(o.utangLaba, 2); eq.equal(o.nwc, 50); eq.equal(o.capex, (7 / 7) * 100); eq.equal(o.fcfN, 1); eq.equal(o.peg, .4); eq.ok(Math.abs(o.revQ - 20) < 1e-9 && Math.abs(o.epsQ - 50) < 1e-9); eq.equal(o.cr, 2.5);
});
test('rugi, ekuitas negatif, dan tanpa dividen tidak lolos diam-diam', () => {
  const o = P.laporan(S({ f: { mc: 2e13, nm: -5 } }), K({ ni: [[1e6, -2e6, -2e6, -2e6], [], -1e6], eq: [[5e6, 8e6, -1, -2], [], -2] }), R({ laba3: [0, null, 5, null, '!rugi'], dps: [0, 0, 0, null, '!tanpa'], yld: [0, 0, 3, null, '!tanpa'], rutin: [0, 0, 3, null, '!tanpa'] }), ['2026-09-30', 1, 2, -5, 3], 16000);
  eq.deepEqual([o.pe3, o.graham, o.roeMin, o.utangLaba, o.capex, o.peg, o.dps, o.epsQ, o.laba3], Array(9).fill(false)); eq.equal(o.rugiN, 4); eq.equal(o.rutin, 0); const g = H.nilai(o, 'id'); eq.equal(g.dividen[2][0], 0); eq.equal(g.graham[6][0], 0);
});
test('bank tidak memakai DER dan current ratio, dan tidak dinilai di Graham', () => {
  const r = R({ cr: [1, 4, 4], der: [1, 15, 10], yld: [1, 6, 3], rutin: [1, 3, 3], dps: [1, 5, 0], pay: [1, 60, 80], perS: [1, 9, 12] }), o = P.laporan(S({ sec: 'Keuangan' }), { ...K(), bank: 1 }, r, null, 16000); eq.equal(o.cr, undefined); eq.equal(o.der, undefined); eq.equal(o.gm, undefined); eq.equal(o.capex, undefined);
  const q = H.ringkas(H.nilai(o, 'id'), true), i = (k) => H.KUNCI.indexOf(k) * 2; eq.deepEqual(q.slice(i('graham'), i('graham') + 2), [0, 0]); eq.deepEqual(q.slice(i('dividen'), i('dividen') + 2), [5, 5]); eq.ok(H.utuh(q));
});
test('ukuran harga: uptrend lolos semua trend template, downtrend tidak', () => {
  const buat = (f) => { const c = Array.from({ length: 300 }, (_, i) => f(i)); return P.harga({ t: c.map((_, i) => 20000 + Math.floor(i * 1.45)), c, h: c.map((x) => x * 1.01), l: c.map((x) => x * .99), vol: c.map((_, i) => (i % 2 ? 100 : 50)) }); }, naik = H.nilai({ ...buat((i) => 100 + i + (i % 2 ? 1 : -1)), rs: 90 }, 'id'), turun = H.nilai({ ...buat((i) => 500 - i), rs: 10 }, 'id');
  eq.ok(naik.minervini.every((x) => x[0] === 1)); eq.ok(turun.minervini.every((x) => x[0] === 0)); eq.equal(naik.canslim[5][0], 1); eq.deepEqual(P.harga({ t: [1], c: [1], h: [1], l: [1], vol: [1] }), {});
});
test('batas, rentang, median sektor, dan ringkasan', () => {
  eq.equal(H.lulus(0, '>+', 0), false); eq.equal(H.lulus(0, '<', 0), true); eq.equal(H.lulus(50, 'r', [15, 50]), true); eq.equal(H.lulus(51, 'r', [15, 50]), false); const g = H.nilai({ perS: 9, sektor: 12, mc: 3e9 }, 'us'); eq.deepEqual(g.lynch[4], [1, 9, 12]); eq.deepEqual(g.graham[0], [1, 3e9]); eq.deepEqual(H.nilai({ perS: 9 }, 'id').lynch[4], [null, null]);
  eq.ok(H.utuhRinci(g)); eq.deepEqual(H.ringkas(g), Array(12).fill(0)); const u = H.urut([{ s: { val: 1 }, r: [5, 6] }, { s: { val: 2 }, r: [7, 8] }, { s: { val: 3 }, r: [0, 0] }, { s: { val: 4 }, r: [6, 6] }], 0); eq.deepEqual(u.map((x) => x.s.val), [4, 2, 1]);
});
test('indeks terhadap MA50', () => { eq.ok(P.indeks(Array.from({ length: 60 }, (_, i) => 100 + i)) > 0); eq.ok(Number.isNaN(P.indeks([1, 2]))); });
test('langkah strategi jalan sesudah laporan keuangan di Actions', () => { const y = fs.readFileSync(path.join(__dirname, '../.github/workflows/update.yml'), 'utf8'); eq.ok(y.indexOf('pipeline/strategi.cjs') > y.indexOf('pipeline/keuangan.cjs') && y.indexOf('pipeline/keuangan.cjs') > y.indexOf('pipeline/rapor.cjs')); });
