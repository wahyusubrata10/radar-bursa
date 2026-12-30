// Lembar posisi riil: persen terhadap modal, urutan menurut stop loss, dan pembanding IHSG. Angkanya dihitung tangan
const fs = require('fs'), path = require('path'), test = require('node:test'), assert = require('node:assert'), A = require('../site/asli-hitung.js'), P = require('../site/posisi-hitung.js');
let n = 0; const tx = (a, s, t, lot, h) => ({ id: 'id' + String(++n).padStart(4, '0'), s, a, t, q: lot * 100, h: h * 100 }), beli = (...x) => tx('beli', ...x), jual = (...x) => tx('jual', ...x), j = (l, sl) => ({ v: 1, banding: null, tx: l, ...(sl ? { sl } : {}) });
const IX = [['2024-06-03', 7000], ['2025-01-15', 8000], ['2026-06-01', 5000], ['2026-12-22', 5500], ['2026-12-23', 6000]];
const B = (o = {}) => ({ hari: '2026-12-23', saham: { BBRI: { s: 'BBRI', p: 2990 }, ...o.saham }, riwayat: 'riwayat' in o ? o.riwayat : { sampai: '2026-12-23', ihsg: IX, d: o.d || {} }, ihsg: 6000 });
const satu = (l, b = B()) => A.hitung(j(l), b).l[0], dekat = (a, b, k) => assert.ok(Math.abs(a - b) < 1e-9, `${k || ''} ${a} bukan ${b}`);

test('rugi di stop loss dalam persen modal, sesudah fee', () => {
  const x = satu([beli('BBRI', '2026-06-01', 10, 3240)]); assert.equal(x.modal, 3244860); // 3.240.000 + 4.860
  const r = P.hasil(x, 254000); assert.equal(r.u, 2533650 - 3244860); assert.equal(r.u, -711210); assert.equal(r.pct.toFixed(1), '-21.9'); // 2.540.000 - 6.350
  assert.equal(P.hasil(x, 299000).u, x.nilai - x.modal, 'di harga sekarang sama dengan rugi berjalan'); assert.ok(P.hasil(x, 400000).pct > 0);
  assert.equal(P.hasil(x, 0), null); assert.equal(P.hasil({ q: 0, modal: 0 }, 1000), null); assert.equal(P.hasil(null, 1000), null);
});
test('rugi di stop loss memakai modal posisi terbuka saja, bukan seluruh pembelian', () => {
  const x = satu([beli('BBRI', '2025-01-15', 10, 4000), jual('BBRI', '2026-06-01', 5, 5000)]), r = P.hasil(x, 200000); assert.equal(x.modal, 2003000); assert.equal(r.u, 997500 - 2003000); dekat(r.pct, -1005500 / 20030);
});
test('urutan: yang lewat stop loss paling atas, lalu yang terdekat, tanpa stop loss, dan tanpa harga', () => {
  const x = (s, h) => ({ s, sl: h ? { h: h * 100 } : null }), saham = { JAUH: { p: 1000 }, DEKAT: { p: 1000 }, LEWAT: { p: 1000 }, PARAH: { p: 1000 }, TANPA: { p: 1000 }, HENTI: { p: 1000, old: true } }, l = [x('GAIB', 1), x('HENTI', 1200), x('TANPA'), x('JAUH', 800), x('DEKAT', 990), x('LEWAT', 1010), x('PARAH', 1300)];
  assert.deepEqual(P.urutan(l, saham).map((y) => y.s), ['PARAH', 'LEWAT', 'DEKAT', 'JAUH', 'TANPA', 'GAIB', 'HENTI']); assert.equal(l[0].s, 'GAIB', 'daftar asal tidak diubah'); assert.deepEqual(P.urutan([], {}), []);
  assert.ok(P.jarak(101000, 1000) < 0); dekat(P.jarak(90000, 1000), 10); assert.equal(P.jarak(0, 1000), null);
});
test('sejak beli: satu pembelian sama dengan rugi berjalan, IHSG dari tanggal yang sama', () => {
  const l = [beli('BBRI', '2026-06-01', 10, 3240)], r = P.sejakBeli(j(l), B(), 'BBRI'), x = satu(l); assert.equal(r.t, '2026-06-01'); dekat(r.saham, P.hasil(x, 299000).pct); assert.equal(r.saham.toFixed(1), '-8.1'); assert.ok(Math.abs(r.ihsg - 20) < 1e-4); assert.equal(r.tahap, false);
  assert.deepEqual(P.sejakBeli({ ...j(l), banding: 'deposito' }, B(), 'BBRI'), r, 'benchmark pilihan tidak mengubahnya');
});
test('sejak beli bertahap: IHSG ditimbang menurut nominal tiap tanggal', () => {
  // Rp1.001.500 saat IHSG 8.000 (-25%) dan Rp3.004.500 saat 5.000 (+20%): (-250.375 + 600.900) / 4.006.000 = +8,75%
  const r = P.sejakBeli(j([beli('BBRI', '2025-01-15', 10, 1000), beli('BBRI', '2026-06-01', 10, 3000)]), B(), 'BBRI'); assert.equal(r.t, '2025-01-15'); assert.ok(r.tahap); assert.ok(Math.abs(r.ihsg - 8.75) < 1e-3); dekat(r.saham, ((5980000 - 14950 - 4006000) / 4006000) * 100);
});
test('sejak beli: putaran yang sudah ditutup tidak ikut', () => {
  const l = [beli('BBRI', '2024-06-03', 10, 1000), jual('BBRI', '2025-01-15', 10, 9000), beli('BBRI', '2026-06-01', 10, 3240)], r = P.sejakBeli(j(l), B(), 'BBRI'); assert.equal(r.t, '2026-06-01'); assert.equal(r.saham.toFixed(1), '-8.1'); assert.ok(Math.abs(r.ihsg - 20) < 1e-4);
});
test('sejak beli: dividen dikeluarkan karena IHSG tidak memuatnya, dan split tidak terbaca sebagai rugi', () => {
  const l = [beli('BBRI', '2026-06-01', 10, 3240)], r = P.sejakBeli(j(l), B({ d: { BBRI: { v: [['2026-07-01', 200]] } } }), 'BBRI'); assert.equal(r.saham.toFixed(1), '-8.1'); assert.ok(r.dividen);
  const s = P.sejakBeli(j([beli('BBRI', '2026-06-01', 10, 6480)]), B({ d: { BBRI: { p: [['2026-07-01', 2, 1]] } } }), 'BBRI'); assert.equal(s.saham.toFixed(1), '-8.1');
});
test('sejak beli tidak ditampilkan bila tidak sebanding', () => {
  const l = [beli('BBRI', '2026-06-01', 10, 3240)], nol = (x, b, k) => assert.equal(P.sejakBeli(j(x), b, 'BBRI'), null, k);
  nol(l, B({ riwayat: null }), 'riwayat belum termuat'); nol([beli('BBRI', '2022-01-10', 10, 3240)], B(), 'sebelum riwayat IHSG'); nol([beli('BBRI', '2026-12-23', 10, 2990)], B(), 'dibeli di hari data'); nol([beli('BBRI', '2026-12-28', 10, 2990)], B(), 'dibeli sesudah hari data');
  nol([beli('BBRI', '2026-12-10', 10, 3240)], B({ riwayat: { sampai: '2026-12-01', ihsg: [['2026-12-01', 5000]], d: {} } }), 'IHSG di tanggal itu belum ada'); nol(l, B({ saham: { BBRI: { p: 2990, old: true } } }), 'tidak diperdagangkan'); nol(l, B({ saham: { BBRI: { p: 2990, day: '2026-12-22' } } }), 'harga saham tertinggal dari IHSG'); nol(l, B({ saham: { BBRI: undefined } }), 'tanpa harga');
  nol(l, B({ d: { BBRI: { r: [['2026-08-01', .9]] } } }), 'rights issue sesudah beli'); assert.ok(P.sejakBeli(j(l), B({ d: { BBRI: { r: [['2025-08-01', .9]] } } }), 'BBRI'), 'rights issue sebelum beli tidak berpengaruh');
  nol([...l, jual('BBRI', '2026-12-22', 10, 3000)], B(), 'posisi sudah ditutup'); nol([], B(), 'tidak dipegang');
});
test('P/L posisi terbuka tidak mencampur untung dari putaran lama', () => {
  // Beli 10 lot di 5.000, jual di 6.000, beli lagi di 6.400, kini 5.950
  const b = B({ saham: { BBCA: { p: 5950 } } }), x = A.hitung(j([beli('BBCA', '2024-06-03', 10, 5000), jual('BBCA', '2025-01-15', 10, 6000), beli('BBCA', '2026-06-01', 10, 6400)]), b).l[0], r = P.PL(x);
  assert.equal(x.modal, 6409600); assert.equal(r.u, 5935125 - 6409600); assert.equal(r.pct.toFixed(1), '-7.4'); assert.ok(x.untung > 0, 'totalnya untung, jadi tidak boleh dipakai di daftar'); assert.equal(r.u, P.hasil(x, 595000).u);
  const d = satu([beli('BBRI', '2026-06-01', 10, 3240)], B({ d: { BBRI: { v: [['2026-07-01', 200]] } } })); assert.equal(P.PL(d).pct.toFixed(1), '-8.1', 'dividen hanya di Total P/L');
  const t = satu([beli('BBRI', '2026-06-01', 10, 3000), jual('BBRI', '2026-12-22', 10, 3300)]); assert.equal(P.PL(t).u, t.untung, 'posisi ditutup: totalnya'); assert.equal(P.PL(satu([beli('XXXX', '2026-06-01', 1, 500)])), null, 'tanpa harga');
});
test('rugi 10% modal atau lebih tidak disebut sesuai plan', () => { assert.ok(P.rugiBesar({ q: 1, adaHarga: true, modal: 1000, nilai: 900 })); assert.ok(!P.rugiBesar({ q: 1, adaHarga: true, modal: 1000, nilai: 901 })); assert.ok(!P.rugiBesar({ q: 1, adaHarga: false, modal: 1000, nilai: 1000 })); assert.ok(!P.rugiBesar({ q: 0, untung: -5, beli: 10 })); });
test('jarak ke stop loss: satu rumus di semua layar', () => {
  assert.equal(P.jarak(50000, 611).toFixed(1), '18.2'); // (611 - 500) / 611, bukan 22,2% dari 500
  const baca = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'), lajur = baca('lajur.js'), asli = baca('asli.js'); assert.ok(!/s\.p \/ h - 1|% di atas stop loss/.test(lajur)); assert.match(lajur, /Jarak ke stop loss \$\{F1\.format\(POSISI\.jarak\(/);
  assert.match(lajur, /POSISI\.PL\(r\)/); assert.ok(!/\br\.untung \//.test(lajur)); assert.match(asli, /pl = POSISI\.PL\(x\)/); assert.ok(!/x\.untung \/ \(x\.beli/.test(asli), 'daftar posisi tidak memakai total');
});
test('batas rugi memakai average dikurangi dividen net dari lembar yang masih dipegang', () => {
  assert.equal(P.impas({ q: 100, modal: 100000, dvSisa: 10000 }), 900); assert.equal(P.impas({ q: 0 }), 0); assert.equal(P.lewatBatas({ q: 100, modal: 100000, dvSisa: 10000 }, 766), false); assert.equal(P.lewatBatas({ q: 100, modal: 100000, dvSisa: 10000 }, 765), true);
  const b = (t, q) => ({ id: t + q, s: 'X', a: 'beli', t, q, h: 475000 }), j = (t, q) => ({ ...b(t, q), id: 'j' + t, a: 'jual' }), ex = ['2026-05-10', 377], D = 377 * .9, h = (tx, pecah = []) => P.impas(A.jalan(tx, { pecah, dv: [ex] }, '2026-12-01', 400000, null)) / 100, M = 4750 * 1.0015;
  const sama = (x, y) => assert.ok(Math.abs(x - y) < .5, `${x} ${y}`);
  sama(h([b('2026-05-04', 1000), b('2026-06-01', 3000), j('2026-07-01', 2000)]), M - D / 4); // tambah lalu jual separuh
  sama(h([b('2026-05-04', 2000), j('2026-06-01', 1000), b('2026-07-01', 1000)]), M - D / 2); // jual lalu beli lagi
  sama(h([b('2026-05-04', 2000), j('2026-07-01', 8000)], [['2026-06-01', 5, 1]]), (M - D) / 5); // split lalu jual sebagian
  sama(h([b('2026-05-04', 2000)], [['2026-06-01', 1, 5]]), (M - D) * 5); // reverse split
  sama(h([b('2026-05-04', 1000), j('2026-05-10', 1000), b('2026-05-10', 1000)]), M); // tutup lalu buka lagi di ex-date
});
