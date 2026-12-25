// Valuation band: jeda publikasi, laba 12 bulan, USD, split, dan pembacaan di HP. Angkanya dihitung tangan
const assert = require('assert'), test = require('node:test'), B = require('../pipeline/band.cjs'), H = require('../site/band-hitung.js'), h = (t) => Date.parse(t) / 864e5, dekat = (a, b, e = 1e-4) => assert.ok(Math.abs(a / b - 1) < e, `${a} bukan ${b}`);

test('laba 12 bulan: tahunan, trailing, atau empat kuartal berurutan; kuartal yang bolong tidak dijumlah', () => {
  const N = 'NetIncome', d = { annualNetIncome: [['2024-12-31', 400]], trailingNetIncome: [['2024-12-31', 401], ['2025-09-30', 450]], quarterlyNetIncome: [['2025-03-31', 100], ['2025-06-30', 110], ['2025-12-31', 130], ['2026-03-31', 140], ['2026-06-30', 150], ['2026-09-30', 160]] };
  assert.deepEqual(B.laba12(d, N), [[h('2024-12-31') + 100, '2024-12-31', 400], [h('2025-09-30') + 60, '2025-09-30', 450], [h('2026-09-30') + 60, '2026-09-30', 580]]);
});
test('laporan berlaku sesudah jeda publikasi; yang terakhir tersedia berlaku paling lambat hari data', () => {
  const l = [[100, 'a', 1000], [200, 'b', 2000]], s = [[100, 'a', 10], [200, 'b', 10]]; assert.deepEqual(B.perLembar(l, s, 250), [[100, 'a', 100], [200, 'b', 200]]); assert.deepEqual(B.perLembar(l, s, 150), [[100, 'a', 100], [150, 'b', 200]]);
  assert.deepEqual(B.perLembar(l, [[100, 'a', 10], [220, 'c', 20]], 250), [[100, 'a', 100], [200, 'b', 200], [220, 'b', 100]], 'jumlah saham berubah sendiri'); assert.deepEqual(B.perLembar(l, s, 250, 5), [[100, 'a', 20], [200, 'b', 40]], 'split 1:5 sesudah laporan');
});
test('band = rata-rata dan simpangan baku dari logaritma; laba negatif terlalu lama berarti tanpa band', () => {
  const p = B.pita([1, 1, 4, 4], 4, 'rugi'); dekat(p.m, 2); dekat(p.sd, Math.log(2)); assert.deepEqual(B.pita([1, 1, 0, 0], 4, 'rugi'), { x: 'rugi', p: 50 }); assert.deepEqual(B.pita([1, 1], 4, 'rugi'), { x: 'riwayat', p: 50 });
});
test('split: dikalikan hanya bila sesudah laporan terakhir dan jumlah sahamnya belum disesuaikan sumber', () => {
  const d = { quarterlyOrdinarySharesNumber: [['2026-06-30', 90], ['2026-09-30', 100]] }; assert.equal(B.belumPecah('X', d, [['2026-12-18', 5]]), 5); assert.equal(B.belumPecah('X', d, [['2025-07-15', 10]]), 1);
  assert.equal(B.belumPecah('X', d, [['2026-12-18', 5]], { 'X 2026-12-18': ['2026-09-30', 20] }), 1, 'dulu 20, sekarang 100: sudah dikalikan sumbernya'); assert.equal(B.belumPecah('X', d, [['2026-12-18', 5]], { 'X 2026-12-18': ['2026-09-30', 100] }), 5);
});
// Lima tahun hari kerja, harga tetap 1.000, 1.000 saham
const kal = []; for (let d = h('2023-06-01'); d <= h('2026-12-23'); d++) if (((d + 3) % 7 + 7) % 7 < 5) kal.push(d);
const raw = (ni, eq) => ({ cur: 'IDR', d: { annualNetIncomeCommonStockholders: ni, annualStockholdersEquity: eq, annualOrdinarySharesNumber: eq.map(([t]) => [t, 1000]) } });
const TH = ['2022-12-31', '2023-12-31', '2024-12-31', '2025-12-31'], isi = (a) => TH.map((t, i) => [t, a[i]]);
const susun = (o = {}) => B.susun({ s: 'AAAA', raw: raw(isi(o.ni || [1e5, 1e5, 1e5, 2e5]), isi([5e5, 5e5, 5e5, 5e5])), t: kal, c: kal.map((d) => (o.c ? o.c(d) : 1000)), kal, fx: o.fx || null, terbit: o.terbit || 0 });
test('PER 10x menjadi 5x tepat 100 hari sesudah laporan tahunan, bukan di akhir tahun', () => {
  const j = susun(), u = H.urai(j); assert.ok(H.utuh(j)); assert.ok(H.utuh(JSON.parse(JSON.stringify(j)))); const i = u.pe.v.findIndex((v) => v === 5), berlaku = h('2025-12-31') + 100; assert.ok(u.t[i] >= berlaku && u.t[i - 1] < berlaku); assert.equal(u.pe.v[0], 10); assert.equal(u.pb.v[0], 2); assert.ok(u.pe.lap.some((x) => x[0] === i && x[1] === '2025-12-31')); assert.equal(u.pe.n, 4);
  // 1 dari kira-kira 4 hari bernilai 5: mean dan SD dihitung ulang dari hari bursanya
  const w = kal.filter((d) => d >= h(j.h) - 1096), k = w.filter((d) => d >= berlaku).length / w.length, m = Math.exp((1 - k) * Math.log(10) + k * Math.log(5)); dekat(j.pe.m, m); dekat(j.pe.sd, Math.log(2) * Math.sqrt(k * (1 - k))); assert.equal(H.setahun(u, u.pe), 100);
});
test('emiten pelapor USD memakai kurs hari itu, dan harga di mean memakai kurs sekarang', () => {
  const j = susun({ ni: [10, 10, 10, 10], fx: (d) => (d < h('2026-12-01') ? 10000 : 20000), c: () => 1000 }), u = H.urai(j, { p: 1000, day: j.h, usd: 20000 }); // EPS US$0,01: Rp100 lalu Rp200
  assert.equal(u.pe.v[0], 10); assert.equal(u.pe.v.at(-1), 5); dekat(H.harga(u.pe, 0), j.pe.m * 200); dekat(H.harga(u.pe, 1), j.pe.m * Math.exp(j.pe.sd) * 200);
});
test('rugi: PER tidak ada, PBV tetap; garisnya putus dan tidak pernah negatif', () => {
  const j = susun({ ni: [1e5, -1e5, 1e5, 1e5] }), u = H.urai(j); assert.equal(j.pe.x, 'rugi'); assert.ok(j.pe.p > 25 && j.pe.p < 40); assert.equal(u.pe.ada, false); assert.equal(u.pb.ada, true); assert.ok(H.utuh(j));
  const k = H.urai({ ...j, pe: { m: 10, sd: .1 } }); assert.ok(k.pe.v.includes(null) && k.pe.v.every((v) => v === null || v > 0));
});
test('saham baru terbit sesudah laporan terakhir: band ditahan; laporan usang juga', () => { assert.equal(susun({ terbit: h('2026-10-05') }).pb.x, 'terbit'); assert.equal(B.susun({ s: 'A', raw: raw([['2022-12-31', 1]], [['2022-12-31', 1]]), t: kal, c: kal.map(() => 1), kal }).pe.x, 'laporan'); assert.ok(H.utuh(susun({ terbit: h('2026-10-05') }))); });
test('titik terakhir memakai harga terkini; minggu yang sama ditimpa, minggu baru ditambah', () => {
  const j = susun(), n = j.c.length, a = H.urai(j, { p: 1100, day: '2026-12-24' }), b = H.urai(j, { p: 900, day: '2026-12-28' }), c = H.urai(j, { p: 900, day: '2026-12-01' }); assert.equal(a.t.length, n); assert.equal(a.pe.v.at(-1), 5.5); assert.equal(b.t.length, n + 1); assert.equal(b.pe.v.at(-1), 4.5); assert.equal(c.pe.v.at(-1), 5, 'harga yang lebih lama tidak dipakai');
  dekat(a.pe.z.at(-1), Math.log(5.5 / j.pe.m) / j.pe.sd); assert.equal(H.utuh({ v: 1, s: 'A', pe: { m: 1, sd: 1 }, pb: { x: 'riwayat' } }), false);
});
test('zona support dan resistance selalu punya tebal, juga pada harga puluhan rupiah', () => {
  const fs = require('fs'), path = require('path'), t = fs.readFileSync(path.join(__dirname, '../pipeline/build.cjs'), 'utf8'), m = t.match(/const tebal = (\(j, lo, hi\) => .*?), zp = /); assert.ok(m); const f = eval(m[1]);
  assert.deepEqual(f('b', 90, 90), { lo: 89, hi: 90 }); assert.deepEqual(f('a', 32, 32), { lo: 32, hi: 33 }); assert.deepEqual(f('b', 90, 94), { lo: 90, hi: 94 });
});
test('laporan tahunan Amerika berlaku 60 hari sesudah tutup buku, Indonesia 100 hari', () => {
  const d = { annualNetIncome: [['2025-12-31', 5]] }; assert.equal(B.laba12(d, 'NetIncome')[0][0] - B.laba12(d, 'NetIncome', true)[0][0], 40); const e = { annualStockholdersEquity: [['2025-12-31', 5]] }; assert.equal(B.neraca(e, 'StockholdersEquity')[0][0] - B.neraca(e, 'StockholdersEquity', true)[0][0], 40);
});
