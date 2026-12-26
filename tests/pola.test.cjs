'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), P = require('../site/pola-hitung.js'), PP = require('../pipeline/pola.cjs');
// Harga buatan: garis lurus antara titik [hari, harga], rentang harian 1%
const buat = (T, ekor = {}) => { const c = []; for (let i = 0; i < T.length - 1; i++) for (let x = T[i][0]; x < T[i + 1][0]; x++) c.push(T[i][1] + ((T[i + 1][1] - T[i][1]) * (x - T[i][0])) / (T[i + 1][0] - T[i][0])); c.push(T.at(-1)[1]); return { t: c.map((_, i) => 20000 + i), o: c, c, h: c.map((x) => x * 1.005), l: c.map((x) => x * .995), vol: c.map(() => 100), q: 1, open: 0, ...ekor }; };
const jenis = (T) => { const r = P.kini(buat(T)); return r && [r.j, r.s, r.x != null]; };
const awal = [[0, 100], [40, 100]];
test('titik balik hanya dipakai setelah terkonfirmasi', () => { const d = buat([...awal, [60, 130], [80, 100], [100, 125]]), p = P.balik(d); eq.ok(p.length >= 2); for (const x of p) eq.ok(x.k > x.i); eq.equal(p.find((x) => x.t === 1).i, 60); });
test('double bottom: terbentuk, breakout, dan batal', () => {
  const T = [...awal, [50, 130], [70, 100], [85, 115], [100, 100.5]]; eq.deepEqual(jenis([...T, [108, 111]]), ['db', 1, false]); eq.deepEqual(jenis([...T, [115, 117]]), ['db', 1, true]); const r = P.kini(buat([...T, [115, 117]])); eq.ok(Math.abs(r.batas - 115.6) < .5); eq.ok(Math.abs(r.target - 131.6) < 1); eq.ok(r.inv < 100);
  eq.notEqual((jenis([...T, [110, 90]]) || [])[0], 'db');
});
test('double top dan head and shoulders berarah turun', () => {
  eq.deepEqual(jenis([[0, 70], [40, 70], [60, 100], [75, 87], [90, 99.5], [104, 85.5]]), ['dt', -1, true]); eq.deepEqual(jenis([[0, 70], [40, 70], [60, 100], [72, 88], [88, 118], [104, 89], [118, 101], [130, 86]]), ['hs', -1, true]);
});
test('ascending triangle, cup and handle, dan bull flag', () => {
  eq.equal(jenis([...awal, [44, 90], [58, 120], [70, 100], [84, 120], [94, 109], [102, 117]])[0], 'asc');
  const u = Array.from({ length: 81 }, (_, i) => [60 + i, 100 + 22 * ((i - 40) / 40) ** 4]); eq.deepEqual(jenis([[0, 100], [40, 100], ...u, [150, 114], [158, 120]]).slice(0, 2), ['cup', 1]); eq.equal(jenis([[0, 100], [20, 100], [30, 112], [45, 100], [70, 100], [85, 135], [93, 126], [96, 128]])[0], 'flag');
});
test('harga datar, riwayat pendek, dan data kosong: tanpa pattern', () => { eq.equal(P.kini(buat([[0, 100], [200, 100]])), null); eq.equal(P.kini(buat([[0, 100], [50, 130]])), null); eq.equal(P.kemas({}, null), null); });
test('kejadian tidak berubah bila hari berikutnya ditambahkan (tanpa mengintip masa depan)', () => {
  let x = 7; const acak = () => (x = (x * 16807) % 2147483647) / 2147483647, c = [100]; for (let i = 1; i < 700; i++) c.push(c[i - 1] * (1 + (acak() - .5) * .07)); const D = (n) => ({ t: c.slice(0, n).map((_, i) => i), c: c.slice(0, n), h: c.slice(0, n).map((v) => v * 1.01), l: c.slice(0, n).map((v) => v * .99), vol: c.slice(0, n).map(() => 1) }), k = (n) => P.kejadian(D(n)).map((e) => [e.n, e.j, e.s, e.batas.toFixed(6)].join());
  const penuh = k(700); eq.ok(penuh.length > 5, penuh.length); for (const n of [300, 450, 555]) eq.deepEqual(k(n), penuh.filter((e) => +e.split(',')[0] < n));
});
test('hasil kemas utuh, harga dibagi q, dan penjaga bentuk', () => {
  const T = [...awal, [50, 130], [70, 100], [85, 115], [100, 100.5], [115, 117]], d = buat(T.map(([a, b]) => [a, b * 100]), { q: 100 }), k = P.kemas(d, P.kini(d)); eq.ok(P.utuh(k)); eq.ok(Math.abs(k[3] - 115.6) < .5); eq.ok(k[2] > 20100); eq.equal(k[6], 1); eq.ok(!P.utuh([...k.slice(0, 8)])); eq.ok(!P.utuh(['xx', ...k.slice(1)])); eq.ok(JSON.stringify(k).length < 400);
});
test('rekam jejak: return dibanding saham lain, dan saham tidak likuid tidak ikut', () => {
  let x = 3; const acak = () => (x = (x * 16807) % 2147483647) / 2147483647, S = Array.from({ length: 60 }, () => { const c = [100]; for (let i = 1; i < 500; i++) c.push(c[i - 1] * (1 + (acak() - .5) * .06)); return { d: { t: c.map((_, i) => i), c, h: c.map((v) => v * 1.01), l: c.map((v) => v * .99), vol: c.map(() => 1) }, bagi: [], cair: () => true }; }), r = P.rekam(S); eq.ok(r && r.n > 200); eq.ok(PP.utuhRk(r)); for (const k in r.d) { eq.equal(r.d[k].cap, 0, `${k} harga acak tidak boleh terbukti`); eq.ok(r.d[k].kena >= 0 && r.d[k].kena <= 100); } eq.equal(P.rekam(S.map((y) => ({ ...y, cair: () => false }))), null);
});
test('langkah chart pattern ada di Actions setelah harga lima tahun tersedia', () => { const y = fs.readFileSync(path.join(__dirname, '../.github/workflows/update.yml'), 'utf8'); eq.ok(y.indexOf('pipeline/pola.cjs') > y.indexOf('pipeline/panjang.cjs')); });
test('sisi datar memakai garis horizontal di titik terluar', () => { const r = P.kini(buat([...awal, [44, 90], [58, 120], [70, 100], [84, 118.8], [94, 109], [102, 116]])); eq.equal(r.j, 'asc'); eq.ok(Math.abs(r.batas - 120.6) < .01, r.batas); });
test('double top di tengah penurunan bukan pola pembalikan', () => { eq.notEqual((jenis([[0, 160], [30, 160], [50, 86], [60, 100], [75, 87], [90, 99.5], [100, 90]]) || [])[0], 'dt'); eq.notEqual((jenis([[0, 60], [30, 60], [50, 114], [70, 100], [85, 115], [100, 100.5], [108, 111]]) || [])[0], 'db'); });
test('bentuk V bukan cup and handle', () => { eq.notEqual((jenis([[0, 100], [40, 100], [60, 122], [100, 100], [140, 122], [150, 114], [158, 120]]) || [])[0], 'cup'); });
test('target tidak dipotong: pola yang target turunnya lebih dari 50% dibuang', () => { const r = P.kini(buat([[0, 40], [40, 40], [60, 100], [75, 58], [90, 99.5], [104, 60]])); eq.ok(!r || r.j !== 'dt'); });
test('pola selesai bila targetnya sudah tersentuh', () => { const T = [...awal, [50, 130], [70, 100], [85, 115], [100, 100.5], [115, 117]]; eq.equal(P.kini(buat(T)).j, 'db'); const d = buat([...T, [116, 118]]); d.h[d.h.length - 1] = 140; eq.notEqual((P.kini(d) || {}).j, 'db'); });
test('wedge: empat titik saja belum cukup, lilin breakout tidak dihitung sebagai sentuhan', () => { const T = [[0, 100], [40, 100], [50, 130], [62, 104], [74, 117], [90, 95]], j = jenis([...T, [98, 113]]); eq.ok(!j || j[0] !== 'fw', JSON.stringify(j)); });
test('pola di bawah 10 fraksi dibuang untuk saham BEI', () => { eq.equal(PP.cukup(['desc', -1, 0, 23, 14], 'id'), false); eq.equal(PP.cukup(['db', 1, 0, 396, 466], 'id'), true); eq.equal(PP.cukup(['db', 1, 0, 23, 14], 'us'), true); });
