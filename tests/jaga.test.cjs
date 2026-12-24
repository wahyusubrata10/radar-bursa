const { test } = require('node:test'), assert = require('node:assert'), J = require('../pipeline/jaga.cjs');
const buat = (c, v) => ({ timestamp: c.map((_, i) => 1758850000 + i * 86400), events: {}, indicators: { quote: [{ open: [...c], high: [...c], low: [...c], close: [...c], volume: v || c.map(() => 1000) }] } });
const K = 1063.3333 / 1440;
test('harga sebelum saham baru yang tertinggal disamakan skalanya', () => {
  const r = buat([1310, 1325, 1355 * K, 1325 * K, 1350 * K, 1410 * K, 1440 * K, 1030, 1080]), j = J.betulkan(r), c = r.indicators.quote[0].close;
  assert.equal(j.kali.length, 1); assert.ok(Math.abs(j.kali[0][1] - 0.7384) < 1e-4); assert.ok(Math.abs(c[1] - 1325 * K) < 0.01); assert.equal(c[7], 1030); assert.deepEqual(J.betulkan(r).kali, []);
});
test('riwayat normal dan pemecahan yang sudah disesuaikan tidak disentuh', () => {
  for (const c of [[1000, 1010, 1005, 990, 1000], [251.25, 253.75, 250, 252, 256], [1000, 1005, 730, 720, 725]]) { const r = buat(c); assert.deepEqual(J.betulkan(r), { kali: [], buang: 0 }); assert.deepEqual(r.indicators.quote[0].close, c); }
});
test('sehari palsu tanpa transaksi dibuang', () => { const r = buat([291, 298, 43.3, 286], [5, 5, 0, 5]); assert.equal(J.betulkan(r).buang, 1); assert.equal(r.indicators.quote[0].close[2], null); });
test('lelang berkala dikenali dari jam transaksinya', () => {
  const buatJam = (f) => { const t = [], v = []; for (let d = 0; d < 20; d++) for (const m of f(d)) { t.push(Date.UTC(2026, 10, 1 + d, 2, m) / 1000); v.push(9); } return { timestamp: t, indicators: { quote: [{ volume: v }] } }; };
  assert.equal(J.lelang(buatJam(() => [0, 60, 120, 180, 240])), 100); assert.ok(J.lelang(buatJam((d) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => x * 35 + (d % 5) * 5))) < 50); assert.equal(J.lelang(buatJam(() => [0])), null);
});
test('lilin hari ini dibuang selama bursa masih buka, dan dipakai sesudah tutup', () => {
  const J = require('../pipeline/jaga.cjs'), d = (s) => Date.parse(s), x = { t: [d('2026-12-23T09:00:00+07:00') / 1e3, d('2026-12-28T09:17:00+07:00') / 1e3], c: [1, 2], v: [9, 1], ev: { a: 1 } };
  assert.deepEqual(J.potongHariIni(x, 'id', d('2026-12-28T09:17:00+07:00')).c, [1]); assert.deepEqual(J.potongHariIni(x, 'id', d('2026-12-28T16:47:00+07:00')).c, [1, 2]); assert.deepEqual(J.potongHariIni(x, 'id', d('2026-12-29T05:00:00+07:00')).c, [1, 2]); assert.deepEqual(J.potongHariIni(x, 'id', d('2026-12-28T09:17:00+07:00')).ev, { a: 1 });
  const us = { t: [d('2026-12-28T09:30:00-05:00') / 1e3], c: [5] }; assert.equal(J.potongHariIni(us, 'us', d('2026-12-29T02:00:00+07:00')).c.length, 0); assert.equal(J.potongHariIni(us, 'us', d('2026-12-29T05:23:00+07:00')).c.length, 1);
});
test('simpanan harian diperbarui begitu bursa tutup, tidak diulang terus', () => {
  const J = require('../pipeline/jaga.cjs'), d = (s) => Date.parse(s + '+07:00');
  assert.equal(J.segar(d('2026-12-28T09:17'), 'id', d('2026-12-28T15:47')), true); assert.equal(J.segar(d('2026-12-28T09:17'), 'id', d('2026-12-28T16:47')), false); assert.equal(J.segar(d('2026-12-28T16:47'), 'id', d('2026-12-28T17:20')), true); assert.equal(J.segar(d('2026-12-28T16:47'), 'id', d('2026-12-29T09:17')), true); assert.equal(J.segar(d('2026-12-28T16:47'), 'id', d('2026-12-29T16:47')), false); assert.equal(J.segar(0, 'id', d('2026-12-28T09:17')), false); assert.equal(J.segar(-Infinity, 'id'), false);
});
