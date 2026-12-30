// Dompet Asli: uang sungguhan, jadi semua angka di sini dihitung tangan sampai rupiah
const assert = require('assert'), test = require('node:test'), fs = require('fs'), path = require('path'), A = require('../site/asli-hitung.js'), P = require('../pipeline/asli.cjs');
let n = 0; const tx = (a, s, t, lot, h, id) => ({ id: id || 'id' + String(++n).padStart(4, '0'), s, a, t, q: Math.round(lot * 100), h: Math.round(h * 100) }), beli = (...x) => tx('beli', ...x), jual = (...x) => tx('jual', ...x), j = (l, banding = null) => ({ v: 1, banding, tx: l });
const B = (o = {}) => ({ hari: '2026-12-23', saham: { BBCA: { s: 'BBCA', p: 5950 }, ...o.saham }, riwayat: { sampai: '2026-12-23', ihsg: o.ihsg || [['2021-12-23', 6555.55], ['2024-06-03', 7000], ['2025-01-15', 7200], ['2026-12-23', 5189.21]], d: o.d || {} }, ihsg: o.kini || 5189 });
// Pembukuan harus selalu setimbang: uang masuk = uang keluar + untung, dilihat dari dua arah
const imbang = (r) => { for (const x of [...r.l, r.t]) { assert.equal(x.untung, x.nilai + x.jual + x.dividen - x.beli); for (const k of ['modal', 'nilai', 'beli', 'jual', 'terjual', 'dividen', 'untung']) assert.ok(Number.isSafeInteger(x[k]), k); } for (const x of r.l) assert.equal(x.modal + x.dasar, x.beli); };

test('biaya beli 0,15% dan jual 0,25%, dibulatkan ke rupiah terdekat, setengah ke atas', () => {
  assert.equal(A.bayar(1000, 927500), 9288913); assert.equal(A.terima(600, 950000), 5685750); assert.equal(A.bayar(100, 5000), 5008, '5.000 + 7,5'); assert.equal(A.terima(100, 5000), 4987, '5.000 - 12,5 yang dibulatkan jadi 13');
  assert.equal(A.kali(1e12, 123457, 1000000), 123457000000, 'angka besar tidak boleh meleset');
});
test('beli bertahap lalu jual sebagian: modal rata-rata, dan pembukuannya setimbang', () => {
  const r = A.hitung(j([beli('BBCA', '2024-06-03', 10, 9275), beli('BBCA', '2025-01-15', 5, 9000), jual('BBCA', '2025-06-02', 6, 9500)]), B()), x = r.l[0]; imbang(r);
  assert.equal(x.beli, 9288913 + 4506750); assert.equal(x.jual, 5685750); assert.equal(x.dasar, 5518265); assert.equal(x.modal, 8277398); assert.equal(x.terjual, 167485); assert.equal(x.q, 900); assert.equal(x.nilai, 5355000 - 13388); assert.equal(x.untung, 5341612 - 8277398 + 167485);
});
test('jual semua: modal habis tepat nol, walau pembagiannya tidak bulat', () => {
  const r = A.hitung(j([beli('BBCA', '2024-06-03', 3, 9275), jual('BBCA', '2024-06-04', 1, 9300), jual('BBCA', '2024-06-05', 1, 9300), jual('BBCA', '2024-06-06', 1, 9300)]), B()), x = r.l[0]; imbang(r); assert.equal(x.modal, 0); assert.equal(x.q, 0); assert.equal(x.nilai, 0); assert.equal(x.dasar, x.beli);
});
test('dividen: hanya yang dibeli sebelum dan belum dijual pada tanggalnya, sesudah pajak 10%', () => {
  const d = { BBCA: { v: [['2024-06-03', 100], ['2025-03-21', 250], ['2025-12-03', 55.5]] } }, r = A.hitung(j([beli('BBCA', '2024-06-03', 10, 9275), jual('BBCA', '2025-03-21', 4, 9000)]), B({ d })), x = r.l[0]; imbang(r);
  assert.deepEqual(x.dvl.map((z) => [z.t, z.q, z.b]), [['2025-03-21', 1000, 225000], ['2025-12-03', 600, 29970]]); assert.equal(x.dividen, 254970);
});
test('pemecahan: lembar bertambah, modal tetap, dan dividen sesudahnya memakai lembar baru', () => {
  const d = { BMRI: { p: [['2023-04-04', 2, 1]], v: [['2023-03-27', 529.3368], ['2024-03-20', 353.9575]] } }, S = { BMRI: { s: 'BMRI', p: 5000 } }, r = A.hitung(j([beli('BMRI', '2023-01-10', 1, 9000), beli('BMRI', '2023-04-04', 1, 5200)]), B({ d, saham: S })), x = r.l[0]; imbang(r);
  assert.equal(x.q, 300, '100 jadi 200, yang dibeli di hari pemecahan tidak ikut dipecah'); assert.equal(x.beli, 901350 + 520780); assert.equal(x.modal, x.beli);
  assert.equal(x.dvl[0].b, 52934 - 5293); assert.equal(x.dvl[1].b, 106187 - 10619); assert.equal(x.nilai, 1500000 - 3750);
});
test('pemecahan tidak bulat: pecahan selembar dibuang, bukan dibulatkan naik', () => { const r = A.hitung(j([beli('MEGA', '2022-01-10', 1, 10000)]), B({ d: { MEGA: { p: [['2022-03-10', 1744113, 1000000], ['2026-04-10', 2, 1]] } }, saham: { MEGA: { p: 3000 } } })); assert.equal(r.l[0].q, 348); });
test('pemecahan dan dividen yang tercatat di dua berkas tidak dihitung dua kali, yang baru saja terjadi tetap ikut', () => {
  const r = { p: [['2026-04-10', 2, 1]], v: [['2026-05-05', 162.683]] }, s = { pecah: [['2026-04-10', 2], ['2026-12-18', 5]], dv: [['2026-12-22', 7], ['2026-12-10', 20], ['2026-05-05', 32.5366]] };
  const f = A.fakta(r, '2026-12-01', s, '2026-12-23'); assert.deepEqual(f.pecah.map((x) => [x[0], x[1] / x[2]]), [['2026-04-10', 2], ['2026-12-18', 5]]); assert.deepEqual(f.dv.map((x) => x[0]), ['2026-05-05', '2026-12-10', '2026-12-22']);
  assert.equal(f.dv[1][1], 100, 'Rp20 sesudah dipecah 5 berarti Rp100 per lembar lama'); assert.equal(f.dv[2][1], 7);
  assert.deepEqual(A.fakta(r, '2026-05-05', s, '2026-12-23').dv.length, 3, 'tanggal yang sama tidak dobel'); assert.equal(A.fakta(null, null, s, '2026-12-20').dv.length, 2, 'yang belum terjadi tidak dihitung');
  const S = { PRDA: { p: 565, ...s } }, x = j([beli('PRDA', '2026-01-05', 1, 5000)]), b = B({ d: { PRDA: r }, saham: S }); b.riwayat.sampai = '2026-12-01'; assert.deepEqual(A.hitung(x, b), A.hitung(x, b)); assert.equal(A.hitung(x, b).l[0].q, 1000); assert.equal(x.tx[0].q, 100, 'catatan aslinya tidak pernah diubah');
});
test('pembanding dipasang di tanggal beli tiap transaksi, dan ikut dijual sebagian yang sama', () => {
  const l = [beli('BBCA', '2024-06-03', 10, 9275), beli('BBCA', '2025-01-15', 5, 9000)], r = A.hitung(j(l, 'ihsg'), B()); assert.equal(r.t.kembar, Math.round((9288913 / 7000 + 4506750 / 7200) * 5189));
  const s = A.hitung(j([...l, jual('BBCA', '2025-01-15', 15, 9000)], 'ihsg'), B()); assert.equal(s.t.kembar, Math.round((9288913 / 7000) * 7200 + 4506750), 'dijual semua: berhenti di hari jual');
  assert.equal(A.hitung(j([beli('BBCA', '2025-01-18', 1, 9000)], 'ihsg'), B()).t.kembar, Math.round((901350 / 7200) * 5189), 'bursa tutup: penutupan terakhir sebelumnya');
  assert.equal(A.hitung(j([beli('BBCA', '2020-01-02', 1, 9000)], 'ihsg'), B()).t.kembar, null, 'sebelum riwayat: jangan menebak'); assert.equal(A.hitung(j(l), B()).t.kembar, null);
  assert.equal(A.hitung(j([beli('BBCA', '2025-12-23', 1, 10000)], 'deposito'), B()).t.kembar, Math.round(1001500 * 1.03)); assert.equal(A.hitung(j([beli('BBCA', '2026-12-24', 1, 10000)], 'deposito'), B()).t.kembar, 1001500, 'dibeli hari ini: belum berbunga');
});
test('urutan mencatat tidak mengubah hasil', () => { const l = [beli('BBCA', '2024-06-03', 10, 9275), beli('BBCA', '2025-01-15', 5, 9000), jual('BBCA', '2025-06-02', 6, 9500)]; assert.deepEqual(A.hitung(j([l[2], l[1], l[0]], 'ihsg'), B()).t, A.hitung(j(l, 'ihsg'), B()).t); });
test('menjual lebih dari yang dipunya ditolak, juga kalau pembeliannya diubah belakangan', () => {
  const b1 = beli('BBCA', '2024-06-03', 10, 9275), k = jual('BBCA', '2025-06-02', 6, 9500), x = j([b1, k]); assert.equal(A.periksa(x, B(), 'BBCA'), null); assert.equal(A.punya(x, B(), 'BBCA', '2025-06-02', k.id), 1000); assert.equal(A.punya(x, B(), 'BBCA', '2024-06-02'), 0);
  assert.deepEqual(A.periksa(A.pasang(x, { ...b1, q: 500 }), B(), 'BBCA'), { id: k.id, t: '2025-06-02', punya: 500, q: 600 }); assert.equal(A.pasang(x, { ...b1, q: 500 }).tx.length, 2, 'menyimpan dua kali tidak menggandakan'); assert.equal(A.bersih(A.buang(x, b1.id)), null, 'penjualan tanpa pembelian');
  const r = A.hitung(j([b1, { ...k, q: 1100 }]), B()); imbang(r); assert.equal(r.t.salah, true); assert.equal(r.l[0].q, 1000);
});
test('saham tanpa harga dihitung sebesar modalnya dan ditandai', () => { const r = A.hitung(j([beli('XXXX', '2024-06-03', 1, 500)]), B()); assert.equal(r.l[0].adaHarga, false); assert.equal(r.t.untung, 0); });
test('cadangan bolak-balik utuh, dan hasil hitungnya sama', () => { const x = j([beli('BBCA', '2024-06-03', 10, 9275.5), jual('BBCA', '2025-06-02', 6, 9500)], 'ihsg'), y = A.bersih(JSON.parse(JSON.stringify(x))); assert.deepEqual(y, x); assert.deepEqual(A.hitung(y, B()), A.hitung(x, B())); assert.deepEqual(A.bersih(y), y); assert.deepEqual(A.bersih(j([])), j([])); });
test('data rusak ditolak seluruhnya', () => {
  const b = beli('BBCA', '2024-06-03', 10, 9275), rusak = (o) => A.bersih(j([{ ...b, ...o }])); assert.ok(rusak({}));
  for (const o of [{ q: 0 }, { q: -100 }, { q: 1.5 }, { q: '100' }, { q: null }, { h: 0 }, { h: NaN }, { h: Infinity }, { h: 927500.5 }, { t: '2024-02-30' }, { t: '2024-6-3' }, { t: 1717372800000 }, { t: '1999-01-01' }, { s: '<b>' }, { s: 'bbca' }, { s: '__proto__' }, { a: 'hapus' }, { a: 'jual' }, { id: '' }, { id: '"><img' }, { q: 1e11, h: 1e10 }]) assert.equal(rusak(o), null, JSON.stringify(o));
  assert.equal(A.bersih(j([b, b])), null, 'catatan kembar'); assert.equal(A.bersih(j([b, null])), null); for (const x of [null, 5, 'x', [], {}, { v: 2, tx: [] }, { v: 1, tx: {} }, { v: 1, tx: [], banding: 'emas' }]) assert.equal(A.bersih(x), null); assert.equal('x' in A.bersih({ ...j([{ ...b, x: 1 }]) }).tx[0], false, 'isi asing dibuang');
});
test('harga tanggal beli dikembalikan ke harga yang sungguh terjadi hari itu', () => {
  const h = { t0: 19450, dt: [1, 3, 1], c: [500000, 525000, 520000, 522500], q: 100 }, t = (d) => new Date((19450 + d) * 864e5).toISOString().slice(0, 10), r = { p: [[t(4), 2, 1]] };
  assert.deepEqual(A.hargaHari(h, t(1), r), { t: t(1), p: 10500, pas: true }); assert.deepEqual(A.hargaHari(h, t(3), r), { t: t(1), p: 10500, pas: true }, 'akhir pekan'); assert.equal(A.hargaHari(h, t(4), r).p, 5200); assert.equal(A.hargaHari(h, t(-1), r), null); assert.equal(A.hargaHari(null, t(1), r), null);
  assert.equal(A.hargaHari({ ...h, c: h.c.map((x) => x + 777) }, t(4), r).pas, false, 'bukan kelipatan harga bursa: ditandai perkiraan');
});
test('pipeline: dividen kembali ke rupiah aslinya, IHSG lengkap, dan yang lewat lima tahun tetap tersimpan', () => {
  const T = (d) => Date.UTC(2022, 0, 3 + d, 2) / 1000, N = 260, t = Array.from({ length: N }, (_, i) => T(i)), c = t.map((_, i) => 1000 + i), x = { t, o: c, h: c, l: c, c, v: c.map(() => 1e6), ev: { splits: { a: { date: T(100), numerator: 5, denominator: 1 } }, dividends: { a: { date: T(50), amount: 32.5366 }, b: { date: T(150), amount: 40 } } } }, h = { '^JKSE': { t, c: c.map((v, i) => (i === 7 ? null : v + .123)) }, 'AAA.JK': x };
  const o = P.ringkas(h, null, 1), tg = (d) => new Date(T(d) * 1000).toISOString().slice(0, 10); assert.equal(o.ihsg.length, N - 1); assert.deepEqual(o.d.AAA.v, [[tg(50), 162.683], [tg(150), 40]]); assert.deepEqual(o.d.AAA.p, [[tg(100), 5, 1]]); assert.equal(o.sampai, tg(N - 1));
  const lama = { v: 1, ihsg: [['2020-05-05', 4600], [tg(0), 1]], d: { AAA: { v: [['2020-06-06', 9], [tg(50), 1]] }, ZZZ: { v: [['2020-06-06', 3]] } } }, z = P.ringkas(h, lama, 1); assert.deepEqual(z.ihsg[0], ['2020-05-05', 4600]); assert.equal(z.ihsg[1][1], 1000.12, 'yang baru menang'); assert.deepEqual(z.d.AAA.v.map((q) => q[1]), [9, 162.683, 40]); assert.ok(z.d.ZZZ); assert.throws(() => P.ringkas({}, null, 1));
});
test('catatan asli tidak punya jalan keluar dari HP', () => { const s = fs.readFileSync(path.join(__dirname, '../site/asli.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '../site/asli-hitung.js'), 'utf8'); assert.deepEqual([...s.matchAll(/fetch\(([^)]*)/g)].map((x) => x[1]), ['`data/l/${encodeURIComponent(s']); assert.ok(!/sendBeacon|XMLHttp|WebSocket|https?:/.test(s)); assert.ok(!/\bW\./.test(s), 'tidak menyentuh dompet mainan'); });

test('pipeline: saham yang menerbitkan saham baru kembali ke dividen dan harga aslinya', () => {
  const T = (d) => Date.parse(d + 'T02:00:00Z') / 1000, t = Array.from({ length: 400 }, (_, i) => T('2022-01-03') + i * 86400), c = t.map(() => 1000), x = { t, o: c, h: c, l: c, c, v: c, ev: { dividends: { a: { date: T('2022-07-11'), amount: 49.347 }, b: { date: T('2023-05-24'), amount: 20 } } } }, o = P.ringkas({ '^JKSE': { t, c }, 'TBLA.JK': x, 'AAAA.JK': x }, null, 1);
  assert.deepEqual(o.d.TBLA.v, [['2022-07-11', 50], ['2023-05-24', 20]]); assert.deepEqual(o.d.TBLA.r, [['2023-04-05', .98694]]); assert.equal(o.d.AAAA.v[0][1], 49.347); assert.ok(!o.d.AAAA.r);
});
test('pipeline: hari IHSG yang kosong diisi, dan tidak diisi kalau urutannya tidak cocok', () => {
  const t = Array.from({ length: 260 }, (_, i) => Date.UTC(2026, 0, 3 + i, 2) / 1000), c = t.map((_, i) => 5000 + i * 7), sp = c.slice(-66).map(Math.round), x = { t, o: c, h: c, l: c, c, v: c }, h = { '^JKSE': { t, c: c.map((v, i) => (i === 250 ? null : v)) }, 'BBCA.JK': x }, tg = new Date(t[250] * 1000).toISOString().slice(0, 10), nilai = (o) => (o.ihsg.find((q) => q[0] === tg) || [])[1];
  assert.equal(nilai(P.ringkas(h, null, 1, sp)), c[250]); assert.equal(nilai(P.ringkas(h, null, 1)), undefined); assert.equal(nilai(P.ringkas(h, null, 1, sp.map((v) => v + 7))), undefined, 'bergeser sehari: jangan dipakai');
  assert.equal(nilai(P.ringkas(h, { v: 1, ihsg: [[tg, 123]], d: {} }, 1)), 123, 'yang pernah tersimpan tidak hilang');
});
test('hari yang sama: jual habis lalu beli lagi mengikuti urutan mencatat, dan tetap sah kalau dicatat terbalik', () => {
  const a = beli('BBCA', '2025-06-02', 10, 9400), k = jual('BBCA', '2025-09-01', 10, 8000), b = beli('BBCA', '2025-09-01', 10, 7900), r = A.hitung(j([a, k, b]), B()), x = r.l[0]; imbang(r); assert.equal(x.modal, 7911850); assert.equal(x.terjual, -1434100); assert.equal(x.untung, A.hitung(j([a, b, k]), B()).l[0].untung);
  const z = A.hitung(j([jual('BBCA', '2025-09-01', 10, 8000), beli('BBCA', '2025-09-01', 10, 7900)]), B()).l[0]; assert.equal(z.salah, null); assert.equal(z.q, 0);
});
/* ---------- stop loss ---------- */
const sl = (s, h, at) => ({ [s]: { h: Math.round(h * 100), at } }), sL = (x, b) => A.hitung(x, b).l[0].sl;
test('stop loss: tersimpan utuh, data lama tetap sah, dan yang rusak dibuang tanpa membuang transaksi', () => {
  const l = [beli('BBCA', '2026-06-03', 10, 6000), beli('BBRI', '2026-06-03', 10, 3000)], lama = j(l), baru = { ...lama, sl: sl('BBCA', 5500, '2026-12-01') };
  assert.equal('sl' in A.bersih(lama), false); assert.deepEqual(A.bersih(JSON.parse(JSON.stringify(baru))), baru, 'cadangan lalu dipulihkan'); assert.deepEqual(A.bersih(A.bersih(baru)), baru);
  for (const x of [{ h: 0, at: '2026-12-01' }, { h: -5, at: '2026-12-01' }, { h: 1.5, at: '2026-12-01' }, { h: '550000', at: '2026-12-01' }, { h: 550000, at: '2026-02-31' }, { h: 550000 }, null, 7]) { const r = A.bersih({ ...lama, sl: { BBCA: x, ...sl('BBRI', 2800, '2026-12-01') } }); assert.deepEqual(r.tx, l); assert.deepEqual(r.sl, sl('BBRI', 2800, '2026-12-01')); }
  for (const x of [[], 'x', 5, null, sl('TLKM', 1, '2026-12-01')]) { const r = A.bersih({ ...lama, sl: x }); assert.equal(r.tx.length, 2); assert.equal('sl' in r, false); }
});
test('stop loss: catat, ubah, dan hapus transaksi tidak menghilangkannya; pasang dan hapus tidak menyentuh yang lain', () => {
  const a = beli('BBCA', '2026-06-03', 10, 6000), x = A.pasangStop(j([a], 'ihsg'), 'BBCA', { h: 550000, at: '2026-12-01' }); assert.deepEqual(A.pasang(x, beli('BBCA', '2026-06-04', 1, 6000)).sl, x.sl); assert.deepEqual(A.buang(x, 'zz').sl, x.sl);
  const y = A.pasangStop(x, 'BBRI', { h: 280000, at: '2026-12-02' }); assert.deepEqual(Object.keys(y.sl), ['BBCA', 'BBRI']); assert.deepEqual(A.pasangStop(y, 'BBRI', null), x); const z = A.pasangStop(x, 'BBCA', null); assert.equal('sl' in z, false); assert.equal(z.banding, 'ihsg'); assert.equal(x.sl.BBCA.h, 550000, 'yang lama tidak ikut berubah');
});
test('stop loss saat stock split dan ex-date: disesuaikan waktu dibaca, hanya yang sesudah dipasang', () => {
  const d = { BBCA: { p: [['2026-03-10', 2, 1], ['2026-09-10', 5, 1]], v: [['2026-03-01', 100], ['2026-08-01', 50], ['2026-10-01', 7.5]] } }, x = { ...j([beli('BBCA', '2026-01-05', 10, 9000)]), sl: sl('BBCA', 4050, '2026-06-01') }, b = B({ d });
  assert.deepEqual(sL(x, b), { h: 79250, at: '2026-06-01', ubah: true }, '(4.050 - 50) / 5 - 7,5'); assert.equal(x.sl.BBCA.h, 405000, 'simpanan tidak berubah'); assert.deepEqual(sL(x, b), sL(x, b));
  assert.equal(sL({ ...x, sl: sl('BBCA', 4050, '2026-10-01') }, b).h, 405000, 'dipasang di hari ex-date: harganya sudah turun'); assert.equal(sL({ ...x, sl: sl('BBCA', 4050, '2026-10-01') }, b).ubah, false);
  const c = { BBCA: { p: [['2026-09-10', 5, 1]], v: [['2026-09-10', 10]] } }; assert.equal(sL({ ...x, sl: sl('BBCA', 4000, '2026-06-01') }, B({ d: c })).h, 79000, 'hari yang sama: dipecah dulu, lalu dividen');
  assert.equal(sL({ ...x, sl: sl('BBCA', 5, '2026-09-30') }, b), null, 'habis dimakan dividen: dianggap tidak ada'); assert.equal(sL(x, { ...b, hari: '2026-08-15' }).h, 400000, 'yang belum terjadi tidak dihitung');
});
test('stop loss: posisi habis lalu dibuka lagi tidak memakai yang lama', () => {
  const a = beli('BBCA', '2026-06-03', 10, 6000), k = jual('BBCA', '2026-09-01', 10, 6500), c = beli('BBCA', '2026-10-01', 5, 6200), x = { ...j([a]), sl: sl('BBCA', 5500, '2026-07-01') }; assert.equal(sL(x, B()).h, 550000);
  assert.equal(sL({ ...x, tx: [a, k] }, B()), null, 'posisi habis'); assert.equal(sL({ ...x, tx: [a, k, c] }, B()), null, 'dibuka lagi'); assert.equal(sL({ ...x, tx: [a, k, c], sl: sl('BBCA', 5800, '2026-10-01') }, B()).h, 580000);
  assert.equal(sL({ ...x, tx: [a, jual('BBCA', '2026-09-01', 4, 6500), c] }, B()).h, 550000, 'dijual sebagian: tetap berlaku'); assert.equal(sL({ ...x, tx: [a, beli('BBCA', '2026-08-01', 5, 6100)] }, B()).h, 550000, 'tambah posisi: tetap berlaku'); assert.equal(A.hitung({ ...x, tx: [a, k, c] }, B()).l[0].buka, '2026-10-01');
});
test('hasil bila kena stop loss: sama dengan P/L sekarang bila harganya sama', () => {
  const o = A.hitung(j([beli('BBCA', '2026-06-03', 10, 6000)]), B()).l[0]; assert.equal(A.hasilDi(o, 595000), o.nilai - o.modal); { const z = A.hitung(j([beli('BBCA', '2026-01-05', 100, 7000), { ...beli('BBCA', '2026-02-05', 100, 8000), id: 'jual01', a: 'jual' }, { ...beli('BBCA', '2026-06-03', 100, 5950), id: 'lagi01' }]), B()).l[0]; assert.ok(A.hasilDi(z, 505000) < 0); } assert.equal(A.hasilDi(o, 550000), 5500000 - 13750 - 6009000);
});
test('usulan stop loss: -10% dan -15% ke bawah sesuai fraksi, -15% yang terpilih, dan semuanya di bawah harga', () => {
  assert.deepEqual(A.usulStop(2990, { lantai: 2890, plan: 2870 }), [{ n: '−10%', h: 2690 }, { n: '−15%', h: 2540, awal: true }, { n: 'Support', h: 2890 }, { n: 'Trading plan', h: 2870 }]);
  // Posisi rugi: dihitung dari average, tidak pernah melewati rugi 20%, dan kosong kalau batas 15% sudah lewat
  assert.deepEqual(A.usulStop(4040, { avg: 4757, lantai: 3880, plan: 3630 }), [{ n: 'Support', h: 3880 }]); assert.deepEqual(A.usulStop(4040, { avg: 4757 }), []); assert.deepEqual(A.usulStop(4500, { avg: 4757 }), [{ n: '−10% dari average', h: 4290 }, { n: '−15% dari average', h: 4050, awal: true }]); assert.deepEqual(A.usulStop(5000, { avg: 4757 }).map((x) => x.h), [4500, 4250], 'posisi untung tetap dari last'); assert.ok(!A.usulStop(4100, { avg: 4000, lantai: 3000 }).some((x) => x.n === 'Support'), 'untung tipis tetap terikat batas 20%'); assert.ok(A.usulStop(4100, { lantai: 3000 }).some((x) => x.n === 'Support')); assert.equal(A.lantaiRugi(4757), 3820); for (let v = 50; v < 20000; v += 37) assert.ok(A.lantaiRugi(v) * .9975 >= v * .8 - 1e-6, String(v));
  assert.deepEqual(A.usulStop(1000).map((x) => x.h), [900, 850], 'tidak meleset karena pecahan biner'); assert.deepEqual(A.usulStop(5800).map((x) => x.h), [5200, 4930], 'fraksi mengikuti harga hasilnya'); assert.deepEqual(A.usulStop(100, { lantai: 101, plan: 100 }).map((x) => x.n), ['−10%', '−15%'], 'tidak di atas harga'); assert.deepEqual(A.usulStop(1000, { lantai: 852 }).map((x) => x.n), ['−10%', '−15%'], 'harga yang sama tidak diulang'); assert.deepEqual(A.usulStop(1), []);
});
test('harga stop loss yang diketik diperiksa', () => {
  assert.equal(A.cekStop(0, 2990).salah, 'kosong'); assert.equal(A.cekStop(299000, 2990).salah, 'atas'); assert.deepEqual(A.cekStop(287300, 2990), { salah: 'fraksi', dekat: 2870 }); assert.deepEqual(A.cekStop(298900, 2990), { salah: 'fraksi', dekat: 2980 }, 'saran tidak boleh sama dengan harga sekarang'); const r = A.cekStop(254000, 2990); assert.equal(r.salah, null); assert.ok(Math.abs(r.jarak - 15.05) < .01);
});
