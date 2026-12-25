const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/musim-hitung.js'), P = require('../pipeline/musim.cjs');
const B = (t, m) => t * 12 + m - 1, dtk = (s) => Date.parse(s) / 1000;
test('bulan terakhir tidak dihitung selesai sebelum ada harga di bulan berikutnya', () => {
  const t = ['2026-10-30', '2026-11-02', '2026-11-30', '2026-12-01', '2026-12-23'].map(dtk), cl = P.closing(t, [100, 105, 110, 111, 150], 25200); eq.deepEqual([...cl], [[B(2026, 10), 100], [B(2026, 11), 110]]);
  const r = P.retur(cl); eq.equal(r.size, 1); eq.ok(Math.abs(r.get(B(2026, 11)) - 10) < 1e-9);
  eq.equal(P.retur(new Map([[1, 100], [3, 120]])).size, 0, 'bulan yang bolong tidak menghasilkan return');
});
test('stock split yang belum disesuaikan dibetulkan, yang sudah disesuaikan tidak disentuh', () => {
  const b0 = B(2020, 1); let x = P.bersih({ b0, c: [1000, 1010, 1020, 205, 210], sp: [[b0 + 3, 5]] }); eq.equal(x.betul, 1); eq.equal(x.cl.get(b0), 200); eq.equal(x.potong, 0);
  x = P.bersih({ b0, c: [200, 202, 204, 205, 210], sp: [[b0 + 3, 5]] }); eq.equal(x.betul, 0); eq.equal(x.cl.get(b0), 200);
  x = P.bersih({ b0, c: [10, 11, 12, 60, 61], sp: [] }); eq.equal(x.potong, 3); eq.deepEqual([...x.cl.values()], [60, 61], 'lompatan 5x tanpa split: riwayat lama dibuang');
  x = P.bersih({ b0, c: [90, 100, 100, 100, 100, 40, 41], sp: [] }); eq.equal(x.potong, 5, 'jatuh sesudah harga diam');
  x = P.bersih({ b0, c: [100, 110, 90, 40, 95], sp: [] }); eq.equal(x.potong, 0, 'krisis bukan data rusak');
});
test('harga harian menimpa bulanan, closing terakhir disimpan, dan paling banyak 20 tahun', () => {
  const b0 = B(2000, 1), c = Array.from({ length: B(2026, 11) - b0 + 1 }, (_, i) => 100 + i), t = [], d = []; for (let x = Date.UTC(2026, 8, 1); x <= Date.UTC(2026, 11, 10); x += 864e5) { t.push(x / 1000); d.push(new Date(x).getUTCMonth() === 11 ? 999 : 500 + 50 * (new Date(x).getUTCMonth() - 8)); }
  const g = P.gabung({ b0, c, sp: [] }, { t, c: d }, 25200); eq.equal(g.pc, 600); eq.ok(Math.abs(g.r.get(B(2026, 11)) - (600 / 550 - 1) * 100) < 1e-9); eq.equal(Math.min(...g.r.keys()), B(2007, 1)); eq.equal(Math.max(...g.r.keys()), B(2026, 11));
  eq.equal(P.gabung({ b0, c, sp: [] }, null, 0).pc, null);
});
test('harga diam enam bulan dianggap tidak ada transaksi', () => { const b0 = B(2020, 1), g = P.gabung({ b0, c: [50, 50, 50, 50, 50, 50, 50, 60, 66], sp: [] }, null, 0); eq.deepEqual([...g.r.keys()], [b0 + 7, b0 + 8]); });
test('bulan berjalan: hanya tepat sesudah berkas, dan tidak saat ada split', () => {
  const j = { v: 1, ...H.kemas(new Map([[B(2026, 10), 1], [B(2026, 11), -2.04]])), pc: 200 }; eq.deepEqual(j.r, [10, -20]); eq.ok(H.utuh(j)); const k = H.berjalan(j, 210, '2026-12-23'); eq.equal(k.b, B(2026, 12)); eq.ok(Math.abs(k.r - 5) < 1e-9);
  eq.equal(H.berjalan(j, 210, '2027-01-05'), null); eq.equal(H.berjalan(j, 42, '2026-12-23', [['2026-12-10', 5]]), null); eq.equal(H.berjalan({ ...j, pc: undefined }, 210, '2026-12-23'), null);
  const T = H.tabel(j, k); eq.equal(T.length, 1); eq.equal(T[0].jalan, 11); eq.equal(H.statistik(j).bulan[11].n, 0, 'bulan berjalan tidak masuk statistik');
});
test('statistik: median, persen naik, dan syarat lima tahun', () => {
  const m = new Map(); for (let t = 0; t < 5; t++) for (let b = 0; b < 12; b++) m.set((2015 + t) * 12 + b, b ? 1 : [5, -1, 2, 3, -4][t]); const s = H.statistik(H.kemas(m)); eq.equal(s.cukup, true); eq.equal(s.bulan[0].med, 2); eq.equal(s.bulan[0].naik, 60); m.delete(2015 * 12); eq.equal(H.statistik(H.kemas(m)).cukup, false);
});
test('uji paruh: pola tertanam ditemukan, data acak tidak', () => {
  let z = 5; const acak = () => { z = (z * 16807) % 2147483647; return z / 2147483647 - .5; }, buat = (pola) => Array.from({ length: 30 }, () => { const m = new Map(); for (let t = 0; t < 14; t++) for (let b = 0; b < 12; b++) m.set((2010 + t) * 12 + b, acak() * 10 + (pola && b === 6 ? 8 : 0)); return m; });
  const a = H.uji(buat(true), { ulang: 200 }), n = H.uji(buat(false), { ulang: 200 }); eq.equal(a.n, 30); eq.ok(a.p < .02 && a.lebih > 6, JSON.stringify(a)); eq.ok(n.p > .05, JSON.stringify(n)); eq.equal(H.uji([new Map([[1, 2]])]), null);
});
test('berkas rusak ditolak', () => { for (const j of [null, {}, { v: 1, b0: 5, r: [] }, { v: 1, b0: 5, r: ['1'] }, { v: 2, b0: 5, r: [1] }]) eq.equal(H.utuh(j), false); });
test('angka uji yang bukan angka ditolak', () => { const M = require('../site/musim-hitung.js'), j = { v: 1, b0: 1, r: [1, null] }; require('node:assert/strict').ok(M.utuh(j)); require('node:assert/strict').ok(!M.utuh({ ...j, u: { n: '<img>', lebih: 1, menang: 2, p: 1 } })); require('node:assert/strict').ok(M.utuh({ ...j, u: { n: 1, lebih: 1, menang: 2, p: 1 } })); });
