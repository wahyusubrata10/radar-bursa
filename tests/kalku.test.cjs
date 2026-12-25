const test = require('node:test'), eq = require('node:assert'), fs = require('fs'), path = require('path');
const K = require('../site/kalku-hitung.js'), A = require('../site/asli-hitung.js'), P = require('../site/pilih-hitung.js'); const RB = require('../pipeline/load.cjs');
const sah = (maks) => { const l = []; for (let p = 1; p <= maks; p += A.tik(p)) l.push(p); return l; };

test('ARA dan ARB: hitung tangan', () => {
  eq.deepEqual(K.batas(1000), { ara: 1250, arb: 930 }); eq.deepEqual(K.batas(9750), { ara: 11700, arb: 9075 }); // 9.750 x 1,2 = 11.700; x 0,93 = 9.067,5 naik ke 9.075
  eq.deepEqual(K.batas(200), { ara: 270, arb: 186 }); eq.deepEqual(K.batas(202), { ara: 252, arb: 188 }); // 202 x 1,25 = 252,5; x 0,93 = 187,86
  eq.deepEqual(K.batas(180), { ara: 242, arb: 168 }); // 243 turun ke fraksi Rp2
  eq.deepEqual(K.batas(5000), { ara: 6250, arb: 4650 }); eq.deepEqual(K.batas(5025), { ara: 6025, arb: 4680 }); // 6.030 turun ke Rp25; 4.673,25 naik ke Rp10
  for (const p of [11, 12, 13, 14]) eq.equal(K.batas(p).arb, p - 1); eq.deepEqual(K.batas(10), { ara: 11, arb: 9 }); eq.deepEqual(K.batas(1), { ara: 2, arb: 1 });
});
test('FCA dan akselerasi 10%', () => { eq.deepEqual(K.batas(1000, true), { ara: 1100, arb: 900 }); eq.deepEqual(K.batas(40, true), { ara: 44, arb: 36 }); eq.deepEqual(K.batas(10, true), { ara: 11, arb: 9 }); eq.deepEqual(K.batas(11, true), { ara: 12, arb: 10 }); eq.deepEqual(K.batas(505, true), { ara: 555, arb: 456 }); });
test('persen ARA/ARB dan fraksi sama dengan aturan di engine', () => {
  const t = Date.UTC(2026, 11, 24); for (const p of sah(60000)) { const e = RB.A.arPct(p, t), x = K.batas(p); eq.equal(RB.A.tick(p), A.tik(p)); if (p > 10) { eq.equal(Math.round(e.arb * 100), K.ARB); eq.ok(x.ara <= p * (1 + e.ara) + 1e-6 && x.ara + A.tik(x.ara) > p * (1 + e.ara) - 1e-6, `ara ${p}`); if (x.arb !== p - 1) eq.ok(x.arb >= p * (1 - e.arb) - 1e-6, `arb ${p}`); }
    eq.equal(K.fraksi(x.ara * 100), null); eq.equal(K.fraksi(x.arb * 100), null); }
});
test('batas harga sama persis dengan engine di semua harga sampai 60.000', () => { const t = Date.UTC(2026, 11, 24), beda = []; for (const p of sah(60000)) { const e = RB.A.limits(p, t), x = K.batas(p); if (e.ara !== x.ara || e.arb !== x.arb) beda.push([p, e.ara, x.ara, e.arb, x.arb]); } eq.deepEqual(beda, []); });
test('beruntun berantai dari hari sebelumnya', () => {
  const l = K.beruntun(1000, false, 5); eq.deepEqual(l.map((x) => x.ara), [1250, 1560, 1950, 2430, 3030]); eq.deepEqual(l.map((x) => x.arb), [930, 865, 805, 750, 700]); eq.equal(l[1].naik.toFixed(1), '56.0'); eq.equal(l[4].turun.toFixed(1), '-30.0'); // 1.562,5 ke 1.560; 2.437,5 ke 2.430; 3.037,5 ke 3.030
  eq.deepEqual(K.beruntun(0), []); eq.deepEqual(K.beruntun(NaN), []);
});

test('average down: hitung tangan', () => { // 10 lot di 1.000 dan 10 lot di 800
  const x = K.average(1000, 100000, 1000, 80000); eq.equal(x.a, 90000); eq.equal(x.q, 2000); eq.equal(x.tambah, 801200); eq.equal(x.modal, 1001500 + 801200); eq.equal(x.bep, 905); // 1.802.700 / 2.000 / 0,9975 = 903,6, fraksi Rp5
  eq.equal(K.average(1000, 100000, 0, 80000), null); eq.equal(K.average(100, 123456, 300, 100000).a, 105864);
});
test('BEP: harga sah terendah yang menutup modal', () => { for (const q of [100, 700, 12300]) for (const h of sah(12000).filter((_, i) => i % 7 === 0)) { const m = A.bayar(q, h * 100), b = K.bep(m, q); eq.ok(A.terima(q, b * 100) >= m); eq.equal(K.fraksi(b * 100), null); let s = b - 1; while (s > 0 && K.fraksi(s * 100)) s--; if (s > 0) eq.ok(A.terima(q, s * 100) < m, `${q} ${h} ${b}`); } });
test('target average: lot minimum, dan mustahil dikatakan', () => {
  const x = K.target(1000, 100000, 80000, 85000); eq.equal(x.lot, 30); eq.equal(x.a, 85000); eq.equal(K.target(1000, 100000, 80000, 90000).lot, 10); const y = K.target(1000, 100000, 80000, 87000); eq.equal(y.lot, 19); eq.ok(y.a <= 87000 && K.average(1000, 100000, 1800, 80000).a > 87000); // 1000 x 130 / 70 = 1.857 lembar
  eq.equal(K.target(1000, 80000, 100000, 90000).lot, 10); eq.equal(K.target(1000, 100000, 80000, 80000).salah, 'mustahil'); eq.equal(K.target(1000, 100000, 80000, 70000).salah, 'mustahil'); eq.equal(K.target(1000, 100000, 80000, 110000).salah, 'mustahil'); eq.equal(K.target(1000, 100000, 100000, 90000).salah, 'mustahil'); eq.equal(K.target(1000, 100000, 80000, 100000).salah, 'sama'); eq.equal(K.target(1e10, 100000, 80000, 80001).salah, 'besar'); eq.equal(K.target(1000, 100000, 80000, 0), null);
});

test('P/L net: hitung tangan', () => { // 10 lot, 1.000 ke 1.100
  const x = K.hasil(1000, 100000, 110000); eq.deepEqual([x.modal, x.terima, x.untung, x.feeBeli, x.feeJual, x.pajak], [1001500, 1097250, 95750, 1500, 1650, 1100]); eq.equal(x.bep, 1005); eq.equal(x.pct.toFixed(2), '9.56'); eq.equal(x.modal, A.bayar(1000, 100000)); eq.equal(x.terima, A.terima(1000, 110000));
  eq.equal(K.hasil(1000, 100000, 100000).untung, -4000); eq.equal(K.hasil(0, 1, 1), null); eq.equal(K.hasil(1e11, 1e10, 1e10), null);
});

test('position size memakai PILIH.lot dan tidak melebihi risiko maupun modal', () => { // Rp10 juta, 2%, 1.000, SL 950
  const x = K.ukuran(1e7, 200, 100000, 95000); eq.equal(x.maks, 200000); eq.equal(x.lot, 37); eq.equal(x.rugi, 199338); eq.equal(x.bayar, 3705550); eq.equal(x.ikat, 'risiko'); eq.equal(x.lot, P.lot(100150, 100150 - 94762, 1e7, 200000)); // rugi 1 lot 5.388
  const y = K.ukuran(1e6, 1000, 100000, 99500); eq.equal(y.ikat, 'modal'); eq.equal(y.lot, 9); eq.equal(K.ukuran(1e6, 100, 100000, 100000).salah, 'sl');
  const z = K.ukuran(1e5, 100, 100000, 90000); eq.equal(z.salah, 'kecil'); eq.ok(K.ukuran(z.perlu, 100, 100000, 90000).lot >= 1); eq.equal(K.ukuran(0, 100, 1, 1), null); eq.equal(K.ukuran(1e7, 0, 100000, 95000), null);
  for (const m of [1e6, 33333333, 987654321]) for (const r of [50, 100, 250]) for (const [e, s] of [[100000, 97500], [6700, 6300], [987500, 900000]]) { const u = K.ukuran(m, r, e, s); if (u.lot) eq.ok(u.rugi <= u.maks && u.bayar <= m); }
});

test('recovery', () => { eq.equal(K.pulih(5000), 100); eq.equal(K.pulih(2000), 25); eq.equal(K.pulih(9000), 900); eq.equal(K.pulih(1e4), null); eq.equal(K.pulih(0), null); eq.equal(K.pulih(3333).toFixed(1), '50.0'); });

test('rights issue: hitung tangan', () => { // 4 lama 1 baru, cum 1.000, tebus 800
  const x = K.rights(4, 1, 100000, 80000, 1000, 110000); eq.equal(x.teori, 96000); eq.equal(x.bulat, 960); eq.equal(x.hmetd, 16000); eq.equal(x.kali, .96); eq.equal(x.dilusi, 20); eq.equal(x.n, 250); eq.equal(x.dana, 200000); eq.equal(x.nilai, 40000); eq.equal(x.a, 104000);
  // Nilai pemegang saham tidak berubah: 1.000 x 1.000 + 200.000 = 1.250 x 960
  eq.equal(1000 * 1000 + x.dana, 1250 * 960); eq.equal(1000 * 960 + x.nilai, 1000 * 1000);
  // Sama dengan mencatat penebusan sebagai pembelian di portofolio riil (di sana ditambah fee beli)
  eq.equal(A.kotor(1000, 110000) + A.kotor(250, 80000), A.kotor(1250, x.a)); const y = K.rights(1000, 325, 157000, 120000); eq.equal(y.teori, 147925); eq.equal(y.bulat, 1480); eq.equal(y.n, undefined);
  eq.equal(K.rights(3, 1, 100000, 120000, 100, 100000).hmetd, 0); eq.equal(K.rights(3, 1, 100000, 80000, 100).n, 33); eq.equal(K.rights(3, 1, 100000, 80000, 100).a, undefined); eq.equal(K.rights(0, 1, 1, 1), null); eq.equal(K.rights(1000, 1, 100000, 80000, 100, 90000).a, 90000);
});

test('angka format Indonesia', () => {
  eq.equal(K.baca('1.500'), 150000); eq.equal(K.baca('1.500,5'), 150050); eq.equal(K.baca('1532.5'), 153250); eq.equal(K.baca('12.500.000'), 1250000000); for (const t of ['', ' ', ',', '.', 'abc', '1,234', null, undefined, '-5', '99999999999999999999']) eq.equal(K.baca(t), 0, String(t));
  for (const h of [50, 100, 150000, 150050, 123456789]) eq.equal(K.baca(K.tulis(h)), h); eq.equal(K.tulis(150050), '1.500,5'); eq.equal(K.tulis(0), '');
  const ketik = (s, bulat) => [...s].reduce((d, c) => K.rapikan(d + c, d, bulat, /[.,]/.test(c)), ''); eq.equal(ketik('1500'), '1.500'); eq.equal(ketik('1.500'), '1.500'); eq.equal(ketik('1500,25'), '1.500,25'); eq.equal(K.baca(ketik('1532.5')), 153250); eq.equal(ketik('12500000'), '12.500.000'); eq.equal(ketik('12.500.000', true), '12.500.000'); eq.equal(ketik('007'), '7'); eq.equal(ketik(',5'), '0,5'); eq.equal(ketik('0,5'), '0,5');
  eq.equal(K.rapikan('1.50', '1.500', false, false), '150'); eq.equal(K.rapikan('1.50', '1.500', false, true), '150'); eq.equal(K.rapikan('1532.5', '12.500.000', false, true), '1.532.5'); eq.ok(K.baca(K.rapikan('9'.repeat(20), '', true)) > 0); eq.equal(K.rapikan('Rp 1.250.000', '', true), '1.250.000');
});
test('isian bulat membuang desimal, ribuan tetap utuh', () => {
  const tempel = (t) => K.baca(K.rapikan(t, '', true, true), true); for (const [t, x] of [['1.500,00', 1500], ['1.500,50', 1500], ['10.000.000,00', 1e7], ['Rp 1.500,00', 1500], ['1.500,-', 1500], ['1.500', 1500], ['1500', 1500], ['1500.50', 1500], ['1,500,000', 1.5e6], ['1,532.50', 1532]]) eq.equal(tempel(t), x * 100, t);
  const ketik = (s) => [...s].reduce((d, c) => K.rapikan(d + c, d, true, /[.,]/.test(c)), ''); for (const [t, x] of [['1500,00', 1500], ['1.500,00', 1500], ['1.500', 1500], ['1500', 1500], ['10000000,50', 1e7], ['1500.50', 1500], ['1.500.000', 1.5e6]]) eq.equal(K.baca(ketik(t), true), x * 100, t); eq.equal(K.rapikan('1.500', '1.500,', true, false), '1.500'); eq.equal(K.baca('1.500,75'), 150075);
});
test('tempelan bergaya Inggris: yang jelas dibaca, yang ambigu ditandai', () => { eq.ok(K.kabur('1,500') && K.kabur('Rp 12,500')); for (const t of ['1.500', '1,50', '0,500', '1,500,000', '1,532.50', '1.500,00', '1500,000']) eq.ok(!K.kabur(t), t); eq.equal(K.baca(K.rapikan('1,532.50')), 153250); eq.equal(K.baca(K.rapikan('1,500,000')), 150000000); });
test('position size: tidak ada satu lot lagi yang masih muat', () => {
  let n = 0, s = 7; const a = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3000; i++) { const m = Math.floor(1e6 * 1e5 ** a()), r = 50 + Math.floor(a() * 450), e0 = Math.floor(50 + a() * 15000), e = e0 - (e0 % A.tik(e0)), s0 = Math.floor(e * (.8 + .18 * a())), sl = s0 - (s0 % A.tik(s0)), u = K.ukuran(m, r, e * 100, sl * 100); if (!u || !u.lot) continue; n++; const ok = (l) => A.bayar(l * 100, e * 100) <= m && A.bayar(l * 100, e * 100) - A.terima(l * 100, sl * 100) <= u.maks; eq.ok(ok(u.lot) && !ok(u.lot + 1), JSON.stringify([m, r, e, sl, u.lot])); } eq.ok(n > 1500);
});
test('isian dari halaman saham mengikuti posisi riil tanpa menimpa ubahan tangan', () => {
  const pos = (q, h) => ({ q, modal: A.bayar(q, h * 100) }), X = (o = {}) => ({ s: 'BBRI', p: 2990, d: '2026-12-23', cut: 2800, khusus: false, pos: null, ...o }), nol = K.bersih(null);
  const a = K.isiDari(nol, X({ pos: pos(10000, 3700) })); eq.deepEqual([a.i.q, a.i.pq, a.i.rq, a.i.a, a.i.ra, a.i.beli, a.i.jual, a.i.sl], ['100', '100', '100', '3.700', '3.700', '3.700', '2.990', '2.800']); eq.deepEqual(K.bersih(JSON.parse(JSON.stringify(a))), a); eq.equal(K.posisi(a).a, 370000);
  const t = { ...a, i: { ...a.i, a: '3.650', h: '2.900', n: '50' } }; eq.deepEqual(K.isiDari(t, X({ pos: pos(10000, 3700) })).i, t.i); // tidak ada yang berubah: ubahan tangan utuh
  const b = K.isiDari(t, X({ pos: { q: 20000, modal: A.bayar(10000, 370000) + A.bayar(10000, 299000) } })); eq.deepEqual([b.i.q, b.i.a, b.i.h, b.i.n], ['200', '3.345', '2.900', '50']); // posisi berubah, harga sama
  const c = K.isiDari(t, X({ p: 3000, d: '2026-12-28', cut: 2850 })); for (const k of ['q', 'a', 'pq', 'rq', 'ra', 'jual']) eq.equal(c.i[k], undefined, k); eq.deepEqual([c.i.beli, c.i.tutup, c.i.h, c.i.sl, c.pos], ['3.000', '3.000', '2.900', '2.850', undefined]); // dijual habis
  const d = K.isiDari(t, X({ p: 3000, pos: undefined })); eq.equal(d.i.q, '100'); eq.equal(d.i.tutup, '3.000'); eq.equal(d.pos, t.pos); // riwayat belum termuat: bukan habis
  const e = K.isiDari(nol, X()), m = { ...e, i: { ...e.i, q: '5', a: '3.000' } }; eq.equal(K.isiDari(m, X({ p: 3000 })).i.q, '5'); // posisi ketikan sendiri tidak dihapus
  const f = K.isiDari(t, X({ s: 'GIAA', p: 40, khusus: true, cut: 0 })); eq.equal(f.papan, 'khusus'); for (const k of ['q', 'a', 'n', 'sl', 'jual']) eq.equal(f.i[k], undefined); eq.deepEqual(K.isiDari({ ...e, i: {} }, X(), false).i, {});
});
test('masa berlaku ARB terhadap lima hari bursa berikutnya', () => { const buka = (t) => new Date(t).getUTCDay() % 6 > 0; eq.equal(K.masa('2026-12-24', buka), ''); eq.equal(K.masa('2027-06-23', buka), ''); eq.equal(K.masa('2027-06-24', buka), 'lewat'); eq.equal(K.masa('2027-06-29', buka), 'lewat'); eq.equal(K.masa('2027-06-30', buka), 'habis'); eq.equal(K.masa('2027-08-01', buka), 'habis'); });
test('label di layar', () => { const l = fs.readFileSync(path.join(__dirname, '../site/kalku.js'), 'utf8'); eq.equal(l.split('Average sekarang (tanpa fee)').length, 3); for (const t of ['Belum termasuk dividen', 'IPO hari pertama: harga IPO', 'ARA berikutnya', 'Harga sampai Rp14: ARB Rp1']) eq.ok(l.includes(t), t); eq.ok(!/AR[AB] besok/.test(l)); });
test('simpanan: yang rusak dibuang, yang sah kembali utuh', () => {
  const j = { v: 1, k: 'pl', papan: 'khusus', cara: 'target', s: 'BBCA', p: 6500, d: '2026-12-23', i: { beli: '1.000', jual: '1.100,5' } }; eq.deepEqual(K.bersih(j), j); for (const x of [null, 5, [], { v: 2 }, { v: 1, k: '<b>', i: { beli: '<img>', aneh: '1', jual: 5 }, s: '"><' }]) eq.deepEqual(K.bersih(x), { v: 1, k: 'ara', papan: 'reguler', cara: 'lot', s: '', i: {} });
});
test('ikut termuat di halaman, di simpanan offline, dan di cadangan', () => { const b = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'); for (const f of ['kalku-hitung.js', 'kalku.js']) { eq.ok(b('index.html').includes(`src="${f}"`)); eq.ok(b('sw.js').includes(`'${f}'`)); } eq.ok(/kalku: store\.get\('kalku'/.test(b('app.js'))); });
test('harga beli posisi riil tidak tertimpa harga pasar walau dulu sama persis', () => {
  const x = (p, pos) => ({ s: 'BBRI', p, d: '2026-12-23', cut: 0, khusus: false, pos }), pos = { q: 10000, modal: A.bayar(10000, 299000) }, a = K.isiDari({ i: {} }, x(2990, pos)); eq.equal(a.i.beli, '2.990');
  const b = K.isiDari(a, x(3300, pos)); eq.deepEqual([b.i.beli, b.i.a, b.i.tutup], ['2.990', '2.990', '3.300']); eq.equal(K.isiDari(b, x(3300, undefined)).i.beli, '2.990');
  const c = K.isiDari({ i: {} }, x(2990, null)); eq.equal(K.isiDari(c, x(3300, null)).i.beli, '3.300');
});
test('cadangan rusak: posisi nol dan tanggal mustahil dibuang', () => { const b = (o) => K.bersih({ v: 1, s: 'BBRI', ...o }); for (const pos of ['0/5', '5/0', '05/5']) eq.equal(b({ pos }).pos, undefined, pos); eq.equal(b({ pos: '10000/3005' }).pos, '10000/3005'); eq.equal(b({ d: '2026-99-99' }).d, undefined); eq.equal(b({ d: '2026-12-23' }).d, '2026-12-23'); });
