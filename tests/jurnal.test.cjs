// Jurnal trading: angka dihitung tangan
const test = require('node:test'), eq = require('node:assert/strict'), J = require('../site/jurnal-hitung.js'), A = require('../site/asli-hitung.js');
let n = 0; const tx = (a, s, t, lot, h) => ({ id: 'id' + String(++n).padStart(4, '0'), s, a, t, q: lot * 100, h: h * 100 }), B = (o = {}) => ({ hari: '2026-12-23', saham: { BBCA: { p: 5000 }, ANTM: { p: 3000 }, ...o.saham }, riwayat: { sampai: '2026-12-23', ihsg: [['2021-12-23', 6500]], d: o.d || {} }, ihsg: 5000 });
const l = (x, b) => A.hitung({ v: 1, banding: null, tx: x }, b).l, R = (x, b) => J.riil(l(x, b), (s) => A.faktaDari(b, s).pecah, (s) => b.saham[s] && b.saham[s].p);
test('penjualan sebagian memakai cost basis rata-rata, dan jumlahnya sama dengan realized P/L', () => {
  const x = [tx('beli', 'BBCA', '2024-06-03', 10, 9275), tx('beli', 'BBCA', '2025-01-15', 5, 9000), tx('jual', 'BBCA', '2025-06-02', 6, 9500), tx('jual', 'BBCA', '2025-07-02', 9, 8000)], b = B(), r = R(x, b);
  eq.deepEqual(r.map((z) => [z.t, z.u, z.dasar, z.buka]), [['2025-07-02', 7182000 - 8277398, 8277398, '2024-06-03'], ['2025-06-02', 167485, 5518265, '2024-06-03']]); eq.equal(r[0].u + r[1].u, l(x, b)[0].terjual);
});
test('dibuka lagi setelah ditutup: lama pegang dihitung dari pembukaan yang baru', () => { const r = R([tx('beli', 'BBCA', '2024-06-03', 1, 9000), tx('jual', 'BBCA', '2024-06-13', 1, 9100), tx('beli', 'BBCA', '2025-01-02', 1, 9000), tx('jual', 'BBCA', '2025-01-05', 1, 9100)], B()); eq.deepEqual(r.map((z) => J.hari(z.buka, z.t)), [3, 10]); });
test('harga setelah exit disesuaikan stock split sesudah penjualan saja', () => {
  const b = B({ d: { BBCA: { p: [['2025-03-01', 2, 1]] } } }), r = R([tx('beli', 'BBCA', '2024-06-03', 2, 9000), tx('jual', 'BBCA', '2025-01-02', 1, 8000), tx('jual', 'BBCA', '2025-03-01', 2, 4000)], b); eq.deepEqual(r.map((z) => z.kini), [25, 25]);
  eq.equal(R([tx('beli', 'XXXX', '2024-06-03', 1, 90), tx('jual', 'XXXX', '2024-06-04', 1, 91)], B())[0].kini, null);
});
test('statistik', () => {
  const z = (u, dasar, h, kini = 0) => ({ s: 'A', t: '2026-05-20', buka: `2026-05-${String(20 - h).padStart(2, '0')}`, u, dasar, kini }), r = J.ringkas([z(300, 1000, 2, 10), z(100, 1000, 4, -10), z(200, 1000, 6), z(-100, 1000, 10, -30), z(-200, 500, 12, 5), z(0, 1000, 1)]);
  eq.deepEqual([r.n, r.w, r.r, r.u, r.win, r.pf, r.aw, r.ar], [6, 3, 2, 300, 50, 2, 200, 150]); eq.ok(Math.abs(r.payoff - 4 / 3) < 1e-9); eq.ok(Math.abs(r.impas - 300 / 7) < 1e-9); eq.equal(r.harap, 50); eq.deepEqual([r.lw, r.lr], [4, 11]); eq.ok(Math.abs(r.awp - 20) < 1e-9); eq.equal(r.arp, -25); eq.deepEqual(r.sr, { n: 2, v: -12.5 });
  const s = J.ringkas([z(10, 100, 1)]); eq.deepEqual([s.pf, s.ar, s.payoff, s.impas, s.lr], [null, null, null, null, null]); eq.equal(J.temuan(s), null);
  eq.match(J.temuan(J.ringkas([z(300, 1000, 2), z(100, 1000, 4), z(200, 1000, 6), z(-100, 1000, 10), z(-200, 500, 12), z(-10, 500, 12)]))[0], /ditahan lebih lama/);
  // Di titik impas win rate, expectancy tepat nol
  const p = J.ringkas([z(300, 1, 1), z(-100, 1, 1), z(-100, 1, 1), z(-100, 1, 1)]); eq.equal(p.u, 0); eq.ok(Math.abs(p.win - p.impas) < 1e-9);
});
test('batang: bulan kosong tetap ada, jumlahnya sama dengan total, dan periode panjang diringkas', () => {
  const z = (t, u) => ({ t, u }), a = [z('2026-12-02', 5), z('2026-10-31', -3), z('2026-10-01', 1), z('2026-07-01', 9)], b = J.batang(J.saring(a, '2026-12-23', 6), '2026-12-23', 6); eq.deepEqual(b.map((x) => x.u), [9, 0, 0, -2, 0, 5]); eq.equal(J.saring(a, '2026-12-23', 3).length, 3);
  eq.equal(J.batang(a, '2026-12-23', 0).length, 6); const c = J.batang([...a, z('2024-11-01', 2)], '2026-12-23', 0); eq.equal(c[0].langkah, 3); eq.deepEqual([c[0].y, c[0].m, c.length], [2024, 9, 9]); eq.equal(c.reduce((s, x) => s + x.u, 0), 14); eq.ok(J.dalam(c[0], '2024-12-31') && !J.dalam(c[0], '2025-01-01'));
  eq.equal(J.batang([z('2021-11-01', 2)], '2026-12-23', 0)[0].langkah, 12); eq.equal(J.saring([z('2025-12-31', 1), z('2026-01-01', 1)], '2026-12-23', 12).length, 1);
});
test('simulasi: posisi dibaca dari pembelian sebelumnya', () => {
  const d = (t) => Date.parse(t + 'T03:00:00Z'), r = J.simulasi([{ t: d('2026-12-10'), s: 'A', a: 'jual', q: 1, v: 110, g: 10, p: 100 }, { t: d('2026-12-05'), s: 'A', a: 'beli', q: 1, v: 50 }, { t: d('2026-12-01'), s: 'A', a: 'beli', q: 1, v: 50 }, { t: d('2026-11-01'), s: 'B', a: 'jual', q: 1, v: 90, g: -10, p: 0 }], () => [], () => 120);
  eq.deepEqual(r.map((x) => [x.s, x.buka, x.u, x.dasar, x.kini == null ? null : Math.round(x.kini)]), [['A', '2026-12-01', 10, 100, 20], ['B', null, -10, 100, null]]);
});
