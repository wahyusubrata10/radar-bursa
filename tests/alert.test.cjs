const test = require('node:test'), eq = require('node:assert'), AH = require('../site/alert-hitung.js'), TK = require('../site/teknikal.js'), G = require('../site/ingat.js'), P = require('../pipeline/alert.cjs'), D = require('../pipeline/dorong.cjs');
const T0 = 20000, deret = (c, vol = c.map(() => 100), x = {}) => ({ t: c.map((_, i) => T0 + i), c, vol, ...x }), H = (d, tahan) => AH.deret(d, tahan, TK), B = AH.B, rata = (n, v) => new Array(n).fill(v), tgl = (i) => AH.tgl(T0 + i);
const acak = (n, z = 7, g = .05) => { const c = [1000], v = []; const a = () => (z = (z * 48271) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { if (i) c.push(Math.max(50, Math.round(c[i - 1] * (1 + (a() - .5) * g)))); v.push(Math.round(100 + a() * 900)); } return deret(c, v); };

test('RSI, RVOL, MA, dan high 55 hari sama dengan hitungan lugas dari definisinya', () => {
  const d = acak(420), x = H(d), sma = (i, n) => d.c.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n; let ag = 0, al = 0;
  for (let i = 1; i < 420; i++) {
    const u = d.c[i] - d.c[i - 1], g = Math.max(u, 0), l = Math.max(-u, 0); if (i <= 14) { ag += g / 14; al += l / 14; } else { ag = (ag * 13 + g) / 14; al = (al * 13 + l) / 14; } if (i >= 14) eq.ok(Math.abs(x.r[i] - (100 - 100 / (1 + ag / al))) <= .0501, 'rsi ' + i); // Wilder
    if (i >= 20) eq.ok(Math.abs(x.v[i] - d.vol[i] / (d.vol.slice(i - 20, i).reduce((a, b) => a + b) / 20)) <= .00501, 'rvol ' + i); else eq.ok(Number.isNaN(x.v[i]));
    const atap = (j) => Math.max(...d.c.slice(j - 55, j)), up = i >= 56 && d.c[i - 1] <= atap(i - 1) && d.c[i] > atap(i); eq.equal(!!(x.b[i] & B.hi), up, 'high ' + i);
    for (const [n, a, b] of [[50, B.a50, B.b50], [200, B.a200, B.b200]]) { const ada = i >= n; eq.equal(!!(x.b[i] & a), ada && d.c[i - 1] <= sma(i - 1, n) && d.c[i] > sma(i, n), `naik ${n} ${i}`); eq.equal(!!(x.b[i] & b), ada && d.c[i - 1] >= sma(i - 1, n) && d.c[i] < sma(i, n), `turun ${n} ${i}`); }
  }
});
test('contoh tangan: RVOL 3x dan breakout di hari ke-60', () => {
  const c = rata(61, 100); c[60] = 101; const v = rata(61, 200); v[60] = 600; const x = H(deret(c, v)); eq.equal(x.v[60], 3); eq.equal(x.b[60], B.hi | B.a50); eq.deepEqual(AH.riwayat({ hi: 55, rv: 2 }, x).i, [60]); eq.deepEqual(AH.riwayat({ hi: 55, rv: 3 }, x).i, [], 'harus di atas ambang, bukan sama'); eq.deepEqual(AH.riwayat({ hi: 55, m50: -1 }, x).i, []);
});
test('hanya saat menyeberang: satu kejadian selama syarat bertahan, lagi setelah sempat lepas', () => {
  const c = [...rata(30, 100)]; for (let i = 0; i < 8; i++) c.push(c.at(-1) - 3); for (let i = 0; i < 25; i++) c.push(c.at(-1) + 2); for (let i = 0; i < 12; i++) c.push(c.at(-1) - 4); const x = H(deret(c)), r = AH.riwayat({ rb: 30 }, x), di = x.r.map((v) => v < 30);
  eq.ok(di.filter(Boolean).length > 8); eq.equal(r.n, 2); for (const i of r.i) eq.ok(di[i] && !di[i - 1]);
});
test('ex-date, stock split, dan hari tanpa transaksi menahan pemicu', () => {
  const c = rata(61, 100); c[60] = 101; const d = deret(c); eq.equal(AH.riwayat({ hi: 55 }, H(d)).n, 1); eq.equal(AH.riwayat({ hi: 55 }, H(d, [tgl(60)])).n, 0); eq.equal(AH.riwayat({ hi: 55 }, H(d, [tgl(59)])).n, 1); const v = rata(61, 100); v[60] = 0; eq.equal(AH.riwayat({ hi: 55 }, H(deret(c, v))).n, 0);
});
test('lilin hari berjalan tidak pernah memicu, sampai menjadi closing', () => {
  const c = rata(62, 100); c[61] = 120; const v = rata(62, 100); v[61] = 900; const buka = H(deret(c, v, { open: 1 })), tutup = H(deret(c, v, { open: 0 })); eq.equal(buka.c.length, 61); eq.equal(AH.riwayat({ hi: 55, rv: 2 }, buka).n, 0); eq.equal(AH.riwayat({ hi: 55, rv: 2 }, tutup).n, 1); eq.equal(AH.kemas(buka).hari.at(-1), tgl(60)); eq.equal(AH.kemas(tutup).hari.at(-1), tgl(61));
});
test('riwayat: return median hanya bila sampel minimal 10, dibanding semua hari di periode yang sama', () => {
  const d = acak(700, 11, .09), x = H(d), r = AH.riwayat({ ra: 55 }, x), f = (i) => (d.c[i + 21] / d.c[i + 1] - 1) * 100, m = (l) => { l.sort((a, b) => a - b); const n = l.length; return n % 2 ? l[(n - 1) / 2] : (l[n / 2] + l[n / 2 - 1]) / 2; };
  eq.ok(r.sampel >= 10); eq.equal(r.sampel, r.i.filter((i) => i + 21 < 700).length); eq.ok(Math.abs(r.med - m(r.i.filter((i) => i + 21 < 700).map(f))) < 1e-9); const s = []; for (let i = r.a; i + 21 < 700; i++) s.push(f(i)); eq.ok(Math.abs(r.semua - m(s)) < 1e-9); const q = AH.riwayat({ rb: 12 }, x); eq.ok(q.sampel < 10); eq.equal(q.med, null); eq.equal(q.semua, null);
  const p = H(deret(Array.from({ length: 900 }, (_, i) => 1000 + (i % 7)))); eq.ok(AH.riwayat({ rb: 30 }, p).a >= 900 - 730); eq.equal(AH.riwayat({ rb: 30 }, p).bulan, 24); eq.equal(AH.riwayat({ m200: 1 }, H(acak(300))).a, 200, 'MA200 baru dinilai setelah terisi');
});
test('riwayat pendek atau kosong tidak menggagalkan apa pun', () => { for (const n of [1, 2, 15, 40]) { const x = H(acak(n)); eq.equal(AH.riwayat({ m200: 1, hi: 55 }, x).n, 0); eq.equal(AH.riwayat({ m200: 1 }, x).bulan, 0); } eq.equal(AH.kemas(H(acak(1))), null); });
test('riwayat dua tahun disambung dengan lima tahun hanya bila harganya bertemu', () => { const l = { ...acak(500), q: 1 }, h = { t: l.t.slice(300), c: l.c.slice(300).map((x) => x * 100), vol: l.vol.slice(300), q: 100, open: 0 }, z = AH.sambung(h, l); eq.equal(z.c.length, 500); eq.equal(z.c[10], l.c[10] * 100); eq.equal(z.vol[400], l.vol[400]); eq.equal(AH.sambung(h, { ...l, c: l.c.map((x) => x * 5) }).c.length, 200); eq.equal(AH.sambung(h, null), h); eq.equal(AH.sambung(h, {}), h); });

const isi = (o) => ({ id: 'a1', s: 'AAAA', k: { rb: 30 }, dari: tgl(57), at: 5, ...o });
test('alert rusak dibuang dan kunci asing ditolak seluruhnya', () => {
  eq.equal(AH.bersih([isi()]).length, 1); for (const o of [{ s: 'aaaa' }, { s: '<b>' }, { s: 5 }, { k: {} }, { k: null }, { k: [30] }, { k: { rb: '30' } }, { k: { rb: 30, ra: 70 } }, { k: { rb: 2 } }, { k: { m50: 2 } }, { k: { hi: 20 } }, { k: { rv: NaN } }, { k: { rb: 30, harga: 5 } }, { k: { constructor: 1 } }, { k: JSON.parse('{"__proto__":1}') }, { dari: '2026' }, { dari: 5 }, { dari: '2026-99-99' }, { at: 'x' }, { id: '' }, { id: '<>' }]) eq.deepEqual(AH.bersih([isi(o)]), [], JSON.stringify(o));
  for (const x of [null, 5, {}, 'a', [null, 5, 'x', []]]) eq.deepEqual(AH.bersih(x), []); eq.equal(AH.bersih([isi(), isi()]).length, 1, 'id kembar'); eq.equal(AH.bersih(Array.from({ length: 99 }, (_, i) => isi({ id: 'x' + i }))).length, 40);
  const [a] = AH.bersih([isi({ id: 'a"b<c', asing: 1, picu: [tgl(3), 'x', 5, tgl(3), tgl(1)], baca: 0 })]); eq.deepEqual(Object.keys(a), ['id', 's', 'k', 'dari', 'at', 'picu', 'baca']); eq.equal(a.id, 'abc'); eq.deepEqual(a.picu, [tgl(1), tgl(3)]);
});

// Saham buatan yang breakout tepat di closing terakhir
const pasar = (o = {}) => { const c = rata(61, 100); c[60] = 105; const v = rata(61, 100); v[60] = 400; const h = { s: 'AAAA', q: 1, t0: T0, dt: rata(60, 1), c, vol: v, open: 0, ...o.h }, s = { s: 'AAAA', mk: 'id', p: 105, day: tgl(60), ...o.s }, th = P.pasang([s], [h]); return { id: { day: tgl(60), th }, stocks: [s] }; };
const A = (o) => isi({ k: { hi: 55, rv: 2 }, ...o });
test('pipeline sampai HP: satu kejadian, id terikat tanggal, notifikasi tanpa rupiah, lot, atau kepemilikan', () => {
  const L = JSON.parse(JSON.stringify(pasar())), l = AH.cek([A()], L); eq.equal(l.length, 1); eq.equal(l[0].id, 'k:a1:' + tgl(60)); eq.equal(l[0].judul, 'AAAA: Breakout 55 hari + RVOL > 2x'); eq.match(l[0].isi, /^Terpicu di closing .+ RSI 100, RVOL 4,0x\. Bukan sinyal beli\.$/); eq.doesNotMatch(l[0].judul + l[0].isi, /\bRp|rupiah|\blot|lembar|posisi|portofolio|milik|punya|105/i);
  eq.deepEqual(AH.cek([A({ dari: tgl(60) })], L), [], 'closing yang sudah terlihat saat dipasang tidak memicu'); eq.deepEqual(AH.cek([A({ s: 'BBBB' })], L), []); eq.deepEqual(AH.cek([A()], pasar({ h: { open: 1 } })), [], 'bursa masih buka'); eq.deepEqual(AH.cek([A()], pasar({ s: { old: true } })), []); eq.deepEqual(AH.cek([A()], pasar({ s: { dv: [[tgl(60), 5]] } })), [], 'ex-date'); eq.deepEqual(AH.cek([A()], pasar({ s: { pecah: [[tgl(60), 5]] } })), [], 'hari split');
});
test('data lama tanpa status, atau status rusak, tidak menggagalkan apa pun', () => { const L = pasar(); for (const u of [{ id: {}, stocks: [{ s: 'AAAA', mk: 'id' }] }, { stocks: [{ s: 'AAAA', mk: 'id', ta: [[1], [1], [1]] }] }, { ...L, id: {} }, { ...L, stocks: [{ ...L.stocks[0], ta: [[1], [2, 3], []] }] }, { ...L, stocks: [{ ...L.stocks[0], ta: 'x' }] }, {}, null]) eq.deepEqual(AH.cek([A()], u), []); eq.deepEqual(AH.cek(undefined, L), []); eq.equal(AH.status(undefined, L), null); });
test('stock split sesudah alert dipasang: syaratnya tetap, dan status dihitung dari harga yang sudah disesuaikan', () => { const c = rata(63, 100); c[62] = 104; const a = AH.kemas(H(deret(c), [tgl(61)])), b = AH.kemas(H(deret(c.map((x) => x / 5), rata(63, 500)), [tgl(61)])); eq.deepEqual(a, b); });
test('saham yang tanggal closingnya beda dari bursa membawa tanggalnya sendiri', () => { const h = (s, t0) => ({ s, q: 1, t0, dt: rata(60, 1), c: rata(61, 100), vol: rata(61, 100), open: 0 }), l = ['A', 'B', 'C'].map((s) => ({ s, mk: 'id' })), th = P.pasang(l, [h('A', T0), h('B', T0), h('C', T0 - 1)]); eq.deepEqual(th, [55, 56, 57, 58, 59, 60].map(tgl)); eq.equal(l[0].ta.length, 3); eq.equal(l[2].ta[3].at(-1), tgl(59)); eq.equal(AH.status(l[2], { id: { th } }).hari.at(-1), tgl(59)); eq.equal(P.pasang([], []), undefined); });
test('satu push per kejadian, walau datanya sempat mundur; yang menumpuk cukup yang terbaru', () => {
  const x = AH.cek([A()], pasar()); let r = G.baru(x, null); eq.equal(r.baru.length, 1); r = G.baru(x, r.sudah); eq.equal(r.baru.length, 0); r = G.baru([], r.sudah); r = G.baru(x, r.sudah); eq.equal(r.baru.length, 0, 'berbeda dari alert harga'); const lama = G.baru([], { 'k:a:2026-01-01': Date.now() - 40 * 864e5, 'p:A': 1 }); eq.deepEqual(lama.sudah, {});
  const t = AH.terbaru([{ id: 'a:1' }, { id: 'k:1:2026-01-02', a: '1', d: '2026-01-02' }, { id: 'k:1:2026-01-05', a: '1', d: '2026-01-05' }, { id: 'k:2:2026-01-02', a: '2', d: '2026-01-02' }]); eq.deepEqual(t.map((y) => y.id), ['a:1', 'k:1:2026-01-05', 'k:2:2026-01-02']);
});
test('push penutupan menunggu closing hari ini masuk status alert', () => { const g = (th) => { const at = Date.parse('2027-01-04T09:18:00Z'); return D.giliran({ at, id: { day: '2027-01-04', th } }, at); }; eq.equal(g(['2027-01-01']), ''); eq.equal(g(['2027-01-01', '2027-01-04']), '2027-01-04 tutup'); eq.equal(g(undefined), '2027-01-04 tutup');  const m = Date.parse('2027-01-04T10:47:00Z'); eq.equal(D.giliran({ at: m, id: { day: '2027-01-04', th: ['2027-01-01'] } }, m), '2027-01-04 tutup', 'tidak menunggu selamanya'); });
