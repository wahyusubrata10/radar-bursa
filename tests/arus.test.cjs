const test = require('node:test'), eq = require('node:assert'), A = require('../site/arus-hitung.js'), P = require('../pipeline/arus.cjs');
const tgl = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
// Deret datar di 100: rentang 98-102, closing di tempat yang diminta
const buat = (n, f = () => ({})) => { const d = { t: [], h: [], l: [], c: [], vol: [], q: 1 }; for (let i = 0; i < n; i++) { const x = { h: 102, l: 98, c: 100, vol: 1000, ...f(i) }; d.t.push(20000 + i); for (const k of ['h', 'l', 'c', 'vol']) d[k].push(x[k]); } return d; };
const akhir = (a) => a[a.length - 1];

test('tekanan: closing di tengah rentang netral, di puncak +1, di dasar -1', () => {
  eq.equal(akhir(A.deret(buat(80)).f), 0);
  const naik = A.deret(buat(80, (i) => ({ h: 100 + i, l: 98 + i, c: 100 + i }))), turun = A.deret(buat(80, (i) => ({ h: 202 - i, l: 200 - i, c: 200 - i })));
  eq.equal(akhir(naik.f), 1); eq.equal(akhir(turun.f), -1); eq.ok(naik.f.every((x) => x == null || (x >= -1 && x <= 1)));
});
test('rentang memakai closing kemarin: gap naik lalu ditutup di bawah tidak dihitung tekanan jual penuh', () => { const d = buat(80); d.h[79] = 110; d.l[79] = 106; d.c[79] = 106; const D = A.deret(d); eq.ok(Math.abs(D.a[79] / D.v[79] - (212 - 110 - 100) / 10) < 1e-9); });
test('rentang nol berarti tekanan nol, bukan NaN', () => { const D = A.deret(buat(80, () => ({ h: 100, l: 100 }))); eq.equal(akhir(D.f), 0); eq.ok(D.a.every((x) => x === 0)); });
test('ex-date: penurunan sebesar dividen tidak terbaca sebagai tekanan jual atau harga turun', () => {
  const d = buat(90, (i) => (i < 85 ? {} : { h: 92, l: 88, c: 90 })), dv = [[tgl(20085), 10]], D = A.deret(d, dv), T = A.deret(d);
  eq.equal(D.a[85], 0); eq.ok(T.a[85] < 0); eq.equal(akhir(D.p), 0); eq.equal(akhir(T.p), -10);
  const libur = buat(90, (i) => (i < 85 ? {} : { h: 92, l: 88, c: 90 })); libur.t = libur.t.map((t, i) => (i >= 85 ? t + 3 : t)); eq.equal(A.deret(libur, dv).a[85], 0, 'ex-date di hari libur berlaku di hari bursa berikutnya');
});
test('stock split yang belum disesuaikan memutus rentang, tidak membuat tekanan palsu', () => { const D = A.deret(buat(90, (i) => (i < 85 ? { h: 510, l: 490, c: 500 } : {}))); eq.equal(D.a[85], 0); });
test('money flow tidak berubah oleh split, satuan harga, atau besar volume', () => {
  const f = (i) => ({ c: 100 + ((i * 7) % 5) - 2, vol: 1000 + ((i * 37) % 11) * 90 }), a = A.deret(buat(120, f)), d = buat(120, f), b = A.deret({ ...d, h: d.h.map((x) => x * 100), l: d.l.map((x) => x * 100), c: d.c.map((x) => x * 100), vol: d.vol.map((x) => x * 3), q: 100 });
  eq.deepEqual(a.f, b.f); eq.deepEqual(a.i, b.i); A.kumulatif(a, 60).forEach((x, i) => eq.ok(Math.abs(x - A.kumulatif(b, 60)[i]) < 1e-9));
});
test('intensity: pembandingnya 60 hari sebelumnya, hari itu sendiri tidak ikut', () => { const D = A.deret(buat(80, (i) => ({ vol: i === 79 ? 5000 : 1000 }))); eq.equal(akhir(D.i), 5); eq.equal(D.i[59], null); eq.equal(D.i[60], 1); });
test('hari tanpa transaksi: bernilai nol, dan saham yang jarang ditransaksikan tidak diberi fase', () => {
  const D = A.deret(buat(120, (i) => ({ vol: i % 3 ? 0 : 1000, c: 102 }))); eq.equal(akhir(D.f), null); eq.equal(akhir(D.i), null); eq.equal(A.ringkas(D), null);
  const E = A.deret(buat(120, (i) => ({ vol: i % 3 ? 1000 : 0 }))); eq.equal(akhir(E.f), 0); eq.equal(E.i[117], 0);
});
test('lilin yang belum selesai tidak ikut dihitung', () => { const d = buat(81); d.h[80] = 150; d.c[80] = 150; d.vol[80] = 9e6; eq.deepEqual(A.ringkas(A.deret({ ...d, open: 1 })), A.ringkas(A.deret(buat(80))).map((x, i) => (i === 3 ? 61 : x))); });
test('fase dan divergensi mengikuti angka yang tertulis', () => {
  eq.deepEqual([.15, .14, -.15, -.14, 0, null].map(A.fase), ['a', 'n', 'd', 'n', 'n', null]);
  eq.equal(A.beda(.1, 0), 'p'); eq.equal(A.beda(.1, .1), ''); eq.equal(A.beda(-.1, 0), 'm'); eq.equal(A.beda(-.1, -1), ''); eq.equal(A.beda(null, 1), ''); eq.equal(A.bulat(-.001, 2), 0); eq.ok(!Object.is(A.bulat(-.001, 2), -0));
  eq.deepEqual(A.sinyal([.15, 3, 0, 1]), ['arus', 'intens']); eq.deepEqual(A.sinyal([-.5, 2.9, 0, 1]), []); eq.deepEqual(A.sinyal(null), []);
});
test('garis kumulatif mulai dari nol di awal rentang, dalam hari transaksi', () => { const D = A.deret(buat(120, (i) => ({ h: 100 + i, l: 98 + i, c: 100 + i, vol: 1e5 / (100 + i) }))), k = A.kumulatif(D, 100); eq.equal(k.length, 20); eq.equal(k[0], 0); eq.ok(Math.abs(akhir(k) - 19) < 1e-6); eq.equal(A.kumulatif(A.deret(buat(80, () => ({ vol: 0 })))), null); });
test('riwayat pendek dan data kosong tidak membuat galat', () => { eq.equal(A.ringkas(A.deret(buat(30))), null); eq.equal(A.ringkas(A.deret(buat(0))), null); });
test('pipeline dan HP: angka dari berkas yang sama persis sama, dan saham tidak likuid tidak menyalakan sinyal', () => {
  const d = buat(100, (i) => ({ h: 100 + i, l: 98 + i, c: 100 + i, vol: i === 99 ? 9000 : 1000 })), h = { s: 'AAAA', q: 1, t0: d.t[0], dt: d.t.slice(1).map((x, i) => x - d.t[i]), h: d.h, l: d.l, c: d.c, vol: d.vol }, S = [{ s: 'AAAA', val: 2e9, sg: ['tembus'] }, { s: 'AAAA', val: 1e6 }, { s: 'AAAA', val: 2e9, old: true }, { s: 'BBBB', val: 2e9 }];
  P.pasang(S, [h]); eq.deepEqual(S[0].mf, A.ringkas(A.deret({ ...h, t: d.t }))); eq.deepEqual(S[0].sg, ['tembus', 'arus', 'intens']); eq.ok(S[1].mf && !(S[1].sg || []).length); eq.ok(!S[2].mf && !S[3].mf);
});
test('rekam jejak: selisih dihitung terhadap saham lain di hari yang sama', () => {
  // 50 saham, 600 hari. Saham 0-9 selalu ditutup di puncak rentang dan naik 0,1% per hari, sisanya diam
  const L = Array.from({ length: 50 }, (_, s) => A.deret(buat(600, (i) => { const c = s < 10 ? 100 * 1.001 ** i : 100; return { c, h: s < 10 ? c : c + 2, l: c - 2, vol: 1e9 }; }))), r = A.rekam(L); eq.equal(r.saham, 50); eq.equal(r.d.a.beda, A.bulat((1.001 ** 20 - 1) * 100 * (40 / 49), 1)); eq.equal(r.d.a.menang, 100); eq.ok(r.d.n.beda < 0); eq.equal(r.d.a.n, 10 * (600 - 60 - 20)); eq.ok(!r.d.d); eq.ok(A.utuh({ id: r })); eq.equal(A.rekam(L.slice(0, 20)), null); eq.ok(!A.utuh({ id: { saham: 1, d: { a: { n: 1 } } } })); eq.ok(!A.utuh(null));
});
