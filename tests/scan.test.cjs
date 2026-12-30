'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), C = require('../site/scan-hitung.js'), T = require('../site/teknikal.js'), I = require('../site/indikator-hitung.js'), J = require('../pipeline/jejak.cjs'), P = require('../pipeline/scan.cjs');
const acak = (b) => () => (b = (b * 48271) % 2147483647) / 2147483647;
const jalan = (n, b = 7, g = 0) => { const u = acak(b), d = { t: [], o: [], h: [], l: [], c: [], vol: [] }; let p = 1000; for (let i = 0; i < n; i++) { const o = p * (1 + (u() - .5) * .01), c = o * (1 + (u() - .5) * .05 + g + Math.sin(i / 90) * .006); d.t.push(20000 + i); d.o.push(o); d.c.push(c); d.h.push(Math.max(o, c) * (1 + u() * .01)); d.l.push(Math.min(o, c) * (1 - u() * .01)); d.vol.push(1e6 * (.5 + u()) * (u() < .03 ? 6 : 1)); p = c; } return d; };
const potong = (d, m) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Array.isArray(v) ? v.slice(0, m) : v]));
const datar = (n = 40) => ({ t: Array.from({ length: n }, (_, i) => 20000 + i), o: new Array(n).fill(100), h: new Array(n).fill(102), l: new Array(n).fill(98), c: new Array(n).fill(100), vol: new Array(n).fill(1000) });
test('tidak mengintip: kejadian hari n sama walau hari berikutnya ditambahkan', () => { const d = jalan(1200), a = C.semua(d, T, I); eq.ok(C.KUNCI.filter((k) => a[k].length).length >= 24, C.KUNCI.filter((k) => !a[k].length).join()); for (const m of [230, 411, 777, 1199]) { const p = C.semua(potong(d, m), T, I); for (const k of C.KUNCI) eq.deepEqual(p[k], a[k].filter((i) => i < m), `${k} ${m}`); } });
test('silang dan batas cocok dengan hitungan langsung', () => { const d = jalan(400, 11), r = T.deret(d), a = C.semua(d, T, I), X = (f) => d.c.map((_, i) => i).filter((i) => i && f(i)); eq.deepEqual(a.up50, X((i) => d.c[i - 1] <= r.m50[i - 1] && d.c[i] > r.m50[i])); eq.deepEqual(a.rsd, X((i) => r.rsi[i - 1] >= 70 && r.rsi[i] < 70)); eq.deepEqual(a.mcd, X((i) => r.macd.m[i - 1] >= r.macd.s[i - 1] && r.macd.m[i] < r.macd.s[i])); eq.deepEqual(a.gpu, X((i) => d.l[i] > d.h[i - 1])); });
test('candle: inside bar, NR7, gap, volume spike, dan hari tanpa transaksi', () => {
  const d = datar(); d.h[39] = 101; d.l[39] = 99; let a = C.semua(d, T, I); eq.ok(a.ins.includes(39)); eq.ok(a.nr7.includes(39)); d.vol[39] = 0; a = C.semua(d, T, I); eq.ok(!a.ins.includes(39));
  const e = datar(); Object.assign(e.o, { 39: 106 }); e.h[39] = 109; e.l[39] = 105; e.c[39] = 108; e.vol[39] = 4000; a = C.semua(e, T, I); eq.ok(a.gpu.includes(39)); eq.ok(a.vsu.includes(39)); eq.ok(!a.vsd.includes(39));
  const g = datar(); g.o[39] = 95; g.h[39] = 96; g.l[39] = 94; g.c[39] = 95; eq.ok(C.semua(g, T, I).gpd.includes(39)); eq.ok(!C.semua(g, T, I, { ex: (i) => i === 39 }).gpd.includes(39)); // ex-date bukan gap down
});
test('kini: lima candle selesai, candle berjalan tidak ikut, dan isi cacat ditolak', () => {
  const d = jalan(300, 5), k = C.kini(d, T, I); eq.deepEqual(k.hari, d.t.slice(-5)); eq.ok(k.l.every(([n, t]) => C.DAFTAR[n] && k.hari.includes(t))); const s = C.semua(d, T, I); for (const [n, t] of k.l) eq.equal(t, d.t[s[C.KUNCI[n]].at(-1)]);
  const o = C.kini({ ...d, open: 1 }, T, I); eq.deepEqual(o.hari, d.t.slice(-6, -1)); eq.deepEqual(o, C.kini(potong(d, 299), T, I)); eq.equal(C.kini(potong(d, 50), T, I), null);
  eq.ok(C.utuh([[0, 0], [24, 4]])); for (const x of [null, [], [[25, 0]], [[0, 5]], [[0]], [['gold', 0]], [[-1, 0]], [[.5, 0]]]) eq.equal(C.utuh(x), false); eq.deepEqual(C.peta([[0, 2], [9, 0]]), { gold: 2, mcu: 0 }); eq.deepEqual(C.jumlah(['gold', 'mcd', 'ins', 'hi1']), { naik: 2, turun: 1, bersih: 1 });
});
test('kalender: hari yang dimiliki separuh emiten, terbaru dulu', () => eq.deepEqual(P.kalender([[1, 2, 3], [1, 2, 3], [2, 3, 4], [0, 1, 2]]), [3, 2, 1]));
test('rekam jejak: keunggulan yang ditanam ditemukan, data acak tidak', () => {
  const buat = (tambah) => Array.from({ length: 60 }, (_, z) => { const u = acak(100 + z * 37), d = datar(700), ev = []; let p = 1000, sisa = 0; for (let i = 0; i < 700; i++) { d.o[i] = p; if (i > 60 && u() < .02) { ev.push(i); sisa = 10; d.c[i] = p; continue; } p *= 1 + (u() - .5) * .04 + (sisa-- > 0 ? tambah : 0); d.c[i] = p; } return { d, bagi: [], cair: () => true, k: { a: ev } }; });
  const r = J.rekam(buat(0), ['a'], () => 1), t = J.rekam(buat(.004), ['a'], () => 1), b = J.rekam(buat(-.004), ['a'], () => 1); eq.equal(r.d.a.cap, 0, JSON.stringify(r.d)); eq.equal(t.d.a.cap, 1); eq.equal(b.d.a.cap, -1); eq.ok(Math.abs(t.d.a.beda - 4) < 1, String(t.d.a.beda)); eq.ok(J.utuh(t, { a: 1 })); eq.ok(Math.abs(t.d.a.setara - 4) < 1.2, String(t.d.a.setara)); eq.equal(J.utuh(t, {}), false);
});
test('nomor sinyal tidak berubah urutannya: berkas lama tetap terbaca', () => eq.equal(C.KUNCI.join(), 'gold,death,up50,dn50,stu,std,icu,icd,adx,mcu,mcd,rsu,rsd,sto,sqz,bbu,nr7,ins,vsu,vsd,pkt,gpu,gpd,hi1,lo1'));
test('rekam jejak: sinyal yang hanya muncul di saham uptrend tidak dinyatakan unggul', () => {
  const S = Array.from({ length: 80 }, (_, z) => { const u = acak(900 + z * 53), d = datar(800), ev = [], naik = z < 40 ? .002 : -.002; let p = 1000; for (let i = 0; i < 800; i++) { p *= 1 + (u() - .5) * .02 + naik; d.c[i] = p; d.o[i] = p; if (i > 60 && z < 40 && u() < .1) ev.push(i); } return { d, bagi: [], cair: () => true, k: { a: ev } }; });
  const r = J.rekam(S, ['a'], () => 1).d.a; eq.ok(r.t > 3.5 && r.beda > 1, JSON.stringify(r)); eq.ok(Math.abs(r.setara) < .4, JSON.stringify(r)); eq.equal(r.cap, 0);
});
test('range sempit di saham murah BEI dilewati, dan sinyal bearish di ex-date tidak dihitung', () => {
  const d = datar(); for (const k of ['o', 'h', 'l', 'c']) d[k] = d[k].map((x) => (x === 102 ? 101 : x === 98 ? 99 : x)); d.h[39] = 100.5; d.l[39] = 99.5; eq.ok(C.semua(d, T, I).ins.includes(39)); eq.ok(!C.semua(d, T, I, { id: true }).ins.includes(39));
  const e = jalan(700, 21), a = C.semua(e, T, I), x = a.dn50[0]; eq.ok(!C.semua(e, T, I, { ex: (i) => i === x }).dn50.includes(x)); eq.ok(a.pkt.every((v, i) => !i || v - a.pkt[i - 1] > 10));
});
