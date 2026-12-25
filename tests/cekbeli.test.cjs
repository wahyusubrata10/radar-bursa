// Cek sebelum beli: uang sungguhan, jadi angkanya dihitung tangan
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), A = require('../site/asli-hitung.js'), C = require('../site/cekbeli-hitung.js');
let n = 0; const beli = (s, t, lot, h) => ({ id: 'id' + String(++n).padStart(4, '0'), s, a: 'beli', t, q: lot * 100, h: h * 100 }), j = (tx, o = {}) => ({ v: 1, banding: null, tx, ...o });
const HARI = '2026-12-23', S = { BBCA: { s: 'BBCA', mk: 'id', sec: 'Keuangan', p: 6000, day: HARI }, BBRI: { s: 'BBRI', mk: 'id', sec: 'Keuangan', p: 4000, day: HARI }, TLKM: { s: 'TLKM', mk: 'id', sec: 'Infrastruktur', p: 3000, day: HARI }, AAPL: { s: 'AAPL', mk: 'us', sec: 'Teknologi', p: 200, day: '2026-12-24' } };
const B = (o = {}) => ({ hari: HARI, usd: 18000, saham: S, riwayat: null, ...o }), x = (s, lot, h, o = {}) => ({ s, q: lot * 100, h: h * 100, ...o }), dekat = (a, b, m = 1e-9) => eq.ok(Math.abs(a - b) < m, `${a} bukan ${b}`);

test('portofolio kosong: belum ada bobot, sesudah pembelian pertama 100%', () => {
  const r = C.cek(j([]), B(), x('BBCA', 5, 6000), 510000); eq.equal(r.sblm.n, 0); eq.equal(r.sblm.bobot, null); eq.equal(r.sblm.sektor, null); eq.equal(r.sblm.hasil, null);
  eq.equal(r.ssdh.n, 1); eq.equal(r.ssdh.bobot, 100); eq.equal(r.ssdh.sektor, 100); eq.equal(r.bayar, 3004500, '3.000.000 + 0,15%');
  eq.equal(r.ssdh.hasil, 2550000 - 6375 - 3004500, 'jual 500 lembar di 5.100 setelah fee 0,25%, dikurangi modal'); dekat(r.ssdh.hasilPct, (-460875 / 2992500) * 100); eq.deepEqual(r.awas, { bobot: true, n: true });
});
test('sebelum dan sesudah: bobot saham, sektor, dan jumlah saham dari nilai setelah fee jual', () => {
  const p = j([beli('BBRI', '2026-06-02', 10, 4100), beli('TLKM', '2026-06-02', 20, 2800)]), r = C.cek(p, B(), x('BBCA', 5, 5900), 0); // 3.990.000 dan 5.985.000, lalu 2.992.500
  eq.equal(r.sblm.nilai, 9975000); eq.equal(r.sblm.bobot, 0); dekat(r.sblm.sektor, 40); eq.equal(r.sblm.n, 2);
  eq.equal(r.ssdh.nilai, 12967500); dekat(r.ssdh.bobot, (2992500 / 12967500) * 100); dekat(r.ssdh.sektor, (6982500 / 12967500) * 100); eq.equal(r.ssdh.n, 3); eq.equal(r.ssdh.hasil, null, 'tanpa stop loss tidak ditebak'); eq.deepEqual(r.awas, { bobot: false, n: true });
});
test('sesudah sama persis dengan yang tampil di Portofolio bila pembelian itu dicatat, juga lewat stock split', () => {
  const riwayat = { sampai: HARI, ihsg: [], d: { BBCA: { p: [['2026-09-01', 5, 1]], v: [['2026-10-01', 50]] } } }, p = j([beli('BBCA', '2026-05-04', 2, 30000), beli('TLKM', '2026-06-02', 20, 2800)]), b = B({ riwayat }), y = x('BBCA', 1, 29000, { t: '2026-08-03' }), r = C.cek(p, b, y, 550000);
  const catat = A.hitung(A.pasang(p, { id: 'abcd1234', a: 'beli', ...y }), b), o = catat.l.find((z) => z.s === 'BBCA'); eq.equal(o.q, 1500); eq.equal(r.ssdh.x.q, 1500); eq.equal(r.ssdh.nilai, catat.t.nilai); eq.equal(r.ssdh.hasil, A.hasilDi(o, 550000)); dekat(r.ssdh.bobot, (o.nilai / catat.t.nilai) * 100); eq.equal(p.tx.length, 2, 'catatan aslinya tidak berubah');
});
test('menambah saham yang sudah dipegang: jumlah saham tetap, rugi sebelum dan sesudah di stop loss yang sama', () => {
  const p = j([beli('BBCA', '2026-06-02', 10, 6500), beli('BBRI', '2026-06-02', 10, 4000)]), r = C.cek(p, B(), x('BBCA', 10, 6000), 550000); eq.equal(r.sblm.n, 2); eq.equal(r.ssdh.n, 2);
  eq.equal(r.sblm.hasil, 5486250 - 6509750); eq.equal(r.ssdh.hasil, 10972500 - 6509750 - 6009000);
});
test('batas catatan: tepat 25% dan 5 saham tidak diberi catatan', () => {
  const kode = ['A1', 'A2', 'A3', 'A4', 'A5'], saham = { ...S, ...Object.fromEntries(kode.map((k) => [k, { s: k, mk: 'id', sec: 'Energi', p: 1000, day: HARI }])) }, b = B({ saham }), tiga = j(kode.slice(0, 3).map((k) => beli(k, '2026-06-02', 10, 1000)));
  const r = C.cek(tiga, b, x('A4', 10, 1000), 0); eq.equal(r.ssdh.bobot, 25); eq.deepEqual(r.awas, { bobot: false, n: true }); const empat = j(kode.slice(0, 4).map((k) => beli(k, '2026-06-02', 10, 1000))); eq.deepEqual(C.cek(empat, b, x('A5', 10, 1000), 0).awas, { bobot: false, n: false }); eq.deepEqual(C.cek(empat, b, x('A5', 20, 1000), 0).awas, { bobot: true, n: false });
});
test('posisi tanpa harga: sebesar cost basis, disebut, dan tidak masuk sektor mana pun', () => {
  const r = C.cek(j([beli('ZZZZ', '2026-06-02', 10, 1000)]), B(), x('BBCA', 1, 6000), 0); eq.equal(r.sblm.nilai, 1001500); eq.deepEqual(r.tanpa, ['ZZZZ']); eq.equal(r.sblm.sektor, 0); dekat(r.ssdh.sektor, (598500 / 1600000) * 100);
  eq.deepEqual(C.cek(j([beli('BBRI', '2026-06-02', 1, 4000)]), B({ saham: { ...S, BBRI: { ...S.BBRI, old: true } } }), x('BBCA', 1, 6000), 0).lama, ['BBRI']);
});
test('saham AS dirupiahkan dengan kurs, saham BEI tidak tersentuh', () => {
  const p = j([beli('BBRI', '2026-06-02', 10, 4000)]), r = C.cek(p, B(), { s: 'AAPL', q: 2, h: 20050 }, 170 * 18000 * 100); // US$200,50 x 2 x 18.000
  eq.equal(r.bayar, 7218000 + 10827); eq.equal(r.ssdh.x.nilai, 7200000 - 18000); eq.equal(r.sblm.nilai, 3990000); dekat(r.ssdh.bobot, (7182000 / 11172000) * 100); eq.equal(r.ssdh.hasil, 6120000 - 15300 - 7228827); eq.equal(S.AAPL.p, 200);
});
test('isian yang belum lengkap atau tidak masuk akal: sesudah tidak ada, sebelum tetap', () => {
  const p = j([beli('BBRI', '2026-06-02', 10, 4000)]); for (const y of [x('BBCA', 0, 6000), x('BBCA', 1, 0), { s: 'BBCA', q: 1.5, h: 600000 }, { s: 'BBCA', q: 1e11, h: 1e10 }, { s: 'BBCA', q: NaN, h: 1 }]) { const r = C.cek(p, B(), y, 0); eq.equal(r.ssdh, null); eq.equal(r.bayar, 0); eq.equal(r.sblm.n, 1); eq.deepEqual(r.awas, { bobot: false, n: false }); }
});
test('pilihan stop loss: dari harga order bila di bawah harga sekarang, yang terpasang didahulukan', () => {
  const l = (h, o) => C.stop(S.BBCA, h, o).map((y) => [y.n, y.h, !!y.awal]); eq.deepEqual(l(6000), [['−10%', 5400, false], ['−15%', 5100, true]]); eq.deepEqual(l(5000), [['−10%', 4500, false], ['−15%', 4250, true]]);
  eq.deepEqual(l(7000), l(6000), 'order di atas harga sekarang'); eq.deepEqual(l(0), l(6000), 'pembelian yang sudah lewat'); eq.deepEqual(l(6000, { pasang: 5400, plan: 5550 }), [['Terpasang', 5400, true], ['−15%', 5100, false], ['Trading plan', 5550, false]]);
  eq.deepEqual(C.stop(S.AAPL, 200).map((y) => y.h), [180, 170]);
});
test('harga beli di bawah stop loss: hanya untuk pembelian yang direncanakan atau di hari data, bukan tanggal lampau', () => {
  const d = (h, t, s = 5500) => C.dibawah(B(), { s: 'BBCA', q: 100, h: h * 100, ...(t ? { t } : {}) }, s); eq.equal(d(5400), true); eq.equal(d(5400, HARI), true); eq.equal(d(5400, '2026-12-24'), true); eq.equal(d(5400, '2026-12-22'), false); eq.equal(d(5400, '2024-03-01'), false);
  eq.equal(d(5500), false, 'tepat di stop loss'); eq.equal(d(5600), false); eq.equal(d(7000, '', 6500), true, 'harga sekarang 6.000 sudah di bawahnya'); eq.equal(d(7000, '2024-03-01', 6500), false); eq.equal(d(0), false); eq.equal(d(5400, '', 0), false);
});
const KOR = { v: 1, at: 1, id: { w: 250, h: HARI, k: ['BBCA', 'BBRI', 'TLKM', 'UNVR'], r: [73, 20, -5, 11, 40, null] }, us: { w: 250, h: HARI, k: ['AAPL', 'MSFT'], r: [55] } };
test('korelasi: segitiga atas terbaca benar dari dua arah, beda bursa atau data kurang tidak ada', () => {
  const r = (a, b) => { const x = C.korelasi(KOR, a, b); return x && x.r; }; eq.deepEqual([r('BBCA', 'BBRI'), r('BBCA', 'TLKM'), r('BBCA', 'UNVR'), r('BBRI', 'TLKM'), r('BBRI', 'UNVR'), r('TLKM', 'UNVR')], [.73, .2, -.05, .11, .4, null]);
  eq.equal(r('UNVR', 'BBRI'), .4); eq.equal(r('MSFT', 'AAPL'), .55); eq.equal(r('BBCA', 'AAPL'), null); eq.equal(r('BBCA', 'GOTO'), null); eq.equal(r('BBCA', 'BBCA'), null);
});
test('korelasi tertinggi: saham itu sendiri tidak ikut, yang lemah ditandai, yang tidak bisa dibandingkan disebut, berkas tidak ada berarti tidak tampil', () => {
  eq.deepEqual(C.tertinggi(KOR, 'BBCA', ['TLKM', 'BBCA', 'BBRI', 'AAPL', 'GOTO']), { s: 'BBRI', r: .73, w: 250, nyata: true, tanpa: ['AAPL', 'GOTO'] }); eq.equal(C.tertinggi(KOR, 'BBRI', ['TLKM']).nyata, false, '0,11 di bawah 2/akar(250)');
  eq.equal(C.tertinggi(KOR, 'BBCA', ['BBCA']), null); eq.equal(C.tertinggi(KOR, 'BBCA', []), null); eq.equal(C.tertinggi(KOR, 'BBCA', ['AAPL']).s, null); eq.equal(C.tertinggi(null, 'BBCA', ['BBRI']), null);
});
test('kor.json yang rusak atau disisipi ditolak sebelum masuk layar', () => {
  eq.ok(C.korUtuh(KOR)); const u = (f) => { const j = structuredClone(KOR); f(j); return C.korUtuh(j); };
  for (const f of [(j) => { j.v = 2; }, (j) => { delete j.id; }, (j) => { j.id.w = '250<b>'; }, (j) => { j.id.r[0] = '<img>'; }, (j) => { j.id.r[0] = 101; }, (j) => { j.id.r[0] = .5; }, (j) => { j.id.r.pop(); }, (j) => { j.id.k[0] = '<b>'; }, (j) => { j.id.k[1] = 'BBCA'; }, (j) => { j.id.h = 'kemarin'; }, (j) => { j.us = null; }]) eq.equal(u(f), false, String(f)); eq.equal(C.korUtuh(null), false);
});
test('termuat di halaman dan di simpanan offline, tersambung ke formulir dan halaman saham, tanpa permintaan berkas per saham dan tanpa label aman', () => {
  const b = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'), h = b('index.html'); for (const f of ['cekbeli-hitung.js', 'cekbeli.js']) { eq.ok(h.includes(`src="${f}"`)); eq.ok(b('sw.js').includes(`'${f}'`)); eq.ok(!/fetch\(|loadHist|localStorage|store\.set/.test(b(f)), f); eq.ok(!/\baman\b/i.test(b(f)), f); }
  eq.ok(h.indexOf('asli-hitung.js') < h.indexOf('cekbeli-hitung.js') && h.indexOf('asli.js') < h.indexOf('cekbeli.js')); eq.ok(b('asli.js').includes('id="cb-f"') && b('asli.js').includes('CEKBELI.formulir()')); eq.ok(b('app.js').includes('CEKBELI.tombol(s)'));
});
