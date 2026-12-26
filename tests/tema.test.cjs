'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), H = require('../site/tema-hitung.js'), K = require('../site/kalimat.js');
const S = (s, o = {}) => ({ s, n: s, mk: 'id', d: 1, w: 2, m: 3, y: 4, x: { m3: 5 }, f: { mc: 1e12, pe: 10, pb: 1, div: 2, nm: 5 }, ...o }), dekat = (a, b, e = 1e-9) => eq.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test('daftar: id unik, tidak ada anggota ganda, dan minimal tiga anggota', () => {
  eq.equal(new Set(H.SEMUA.map((t) => t.id)).size, H.SEMUA.length);
  for (const t of H.SEMUA) { eq.equal(new Set(t.a).size, t.a.length, t.id); eq.ok(t.a.length >= H.MIN, t.id); eq.ok(t.n && t.k && !/\.$/.test(t.k), t.id); eq.ok(t.a.every((c) => /^[A-Z.-]{1,6}$/.test(c)), t.id); }
});
test('emiten yang pengendalinya sudah berganti tidak ada di grup lamanya', () => {
  const a = (id) => H.KODE[id].a; eq.ok(!a('g-mnc').includes('IATA')); for (const c of ['SILO', 'NOBU', 'LPPF', 'GMTD']) eq.ok(!a('g-lippo').includes(c), c); eq.ok(!a('g-djarum').includes('SUPR')); eq.ok(!a('batubara').includes('HRUM')); eq.ok(!a('migas').includes('ESSA'));
});
test('ringkasan: rata-rata bobot sama, saham tanpa data dan yang tidak diperdagangkan tidak dihitung', () => {
  const B = { A: S('A', { m: 10 }), B: S('B', { m: -4 }), C: S('C', { m: 0 }), D: S('D', { m: null }), E: S('E', { m: 99, old: 1 }), F: S('F', { mk: 'us', m: 50 }) }, L = H.anggota({ a: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], mk: 'id' }, (c) => B[c]);
  eq.deepEqual(L.map((s) => s.s), ['A', 'B', 'C', 'D']); const r = H.ringkas(L, 'm'); eq.equal(r.n, 3); dekat(r.r, 2); eq.equal(r.naik, 1); eq.equal(r.turun, 1); eq.equal(H.ringkas(L.slice(0, 2), 'm').r, null, 'dua saham belum cukup'); eq.equal(H.ringkas([], 'd').r, null);
});
test('fundamental memakai median, dan yang rugi tidak ikut median PER', () => {
  const L = [S('A', { f: { mc: 1e12, pe: 5, pb: 1, div: 0, nm: 3 } }), S('B', { f: { mc: 2e12, pe: 100, pb: 3, div: 4, nm: 3 } }), S('C', { f: { mc: 3e12, pe: null, pb: 2, div: 2, nm: -3 } }), S('D', { f: { mc: 0, pe: -4, pb: null, nm: null } })], f = H.fundamental(L); eq.equal(f.mc, 6e12); eq.equal(f.pe, 52.5); eq.equal(f.pb, 2); eq.equal(f.div, 2); eq.equal(f.rugi, 1);
});
test('return indeks acuan per masa', () => {
  const sp = Array.from({ length: 66 }, (_, i) => 100 + i), ix = { p: 165, d: .5, m: 2, sp }; eq.equal(H.acuan(ix, 'd'), .5); eq.equal(H.acuan(ix, 'm'), 2); dekat(H.acuan(ix, 'w'), (165 / 160 - 1) * 100); dekat(H.acuan(ix, 'm3'), (165 / 102 - 1) * 100); eq.equal(H.acuan({ ...ix, y: -40.4 }, 'y'), -40.4); eq.equal(H.acuan(ix, 'y'), null, 'tanpa angka 250 hari tidak diperkirakan'); eq.equal(H.acuan(null, 'd'), null); eq.equal(H.acuan({ p: 1, d: 1 }, 'w'), null);
});
test('indeks tema: rata-rata anggota yang sudah tercatat, dihitung tangan, bulan depan tidak mengubah masa lalu', () => {
  const J = { e: 119, d: { IHSG: [60, new Array(60).fill(10)], A: [60, new Array(60).fill(20)], B: [60, new Array(60).fill(0)], C: [100, new Array(20).fill(100)], D: [110, [5]] } }, x = H.indeks(J, ['A', 'B', 'C'], 'IHSG'); eq.equal(x.V.length, 61); eq.equal(x.mula, 2); eq.equal(x.n, 3); eq.equal(x.b0, 59); dekat(x.V[40], 1.01 ** 40, 1e-9); dekat(x.V[60], 1.01 ** 40 * 1.04 ** 20, 1e-9); dekat(x.B[60], 1.01 ** 60, 1e-9);
  const J2 = { e: 120, d: Object.fromEntries(['IHSG', 'A', 'B', 'C'].map((k) => [k, [J.d[k][0], [...J.d[k][1], 500]]])) }, y = H.indeks(J2, ['A', 'B', 'C'], 'IHSG', 61); for (let i = 0; i <= 60; i++) dekat(y.V[i], x.V[i], 1e-9);
  eq.equal(H.indeks(J, ['A'], 'IHSG'), null); eq.equal(H.indeks(J, ['A', 'B'], 'SPX'), null);
});
test('keanggotaan per emiten', () => { eq.deepEqual(H.milik('BREN').map((t) => t.id), ['terbarukan', 'g-barito']); eq.deepEqual(H.milik('XXXX'), []); });
test('pencarian nama grup menampilkan anggotanya, nama emiten tetap menang', () => {
  const l = ['BRPT', 'BREN', 'ASII', 'UNTR', 'NVDA', 'BBCA'].map((c, i) => S(c, { n: ['Barito Pacific', 'Barito Renewables', 'Astra International', 'United Tractors', 'NVIDIA', 'Bank Central Asia'][i], mk: c === 'NVDA' ? 'us' : 'id', sec: 'X', val: 1e10, sc: 50, hi: 10, lo: 1, p: 5 })), C = { stocks: l, modal: 1e6, usd: 16000, milik: new Set(), pantau: new Set(), baik: new Set(), buruk: new Set(), idr: (s) => s.p, unit: () => 100 }, j = (q) => { const r = K.jalan(q, C); return r ? r.l.map((s) => s.s).sort() : null; };
  eq.deepEqual(j('grup prajogo'), ['BREN', 'BRPT']); eq.deepEqual(j('prajogo pangestu'), ['BREN', 'BRPT']); eq.deepEqual(j('grup astra'), ['ASII', 'UNTR']); eq.deepEqual(j('magnificent 7'), ['NVDA']); eq.ok(j('astra').includes('ASII') && !j('astra').includes('UNTR'));
});
test('termuat di halaman dan simpanan luring, sebelum pencarian', () => { const b = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'), h = b('index.html'), w = b('sw.js'); for (const f of ['tema-hitung.js', 'tema.js']) { eq.ok(h.includes(`src="${f}"`), f); eq.ok(w.includes(`'${f}'`), f); } eq.ok(h.indexOf('tema-hitung.js') < h.indexOf('"kalimat.js"') && h.indexOf('rakit.js') < h.indexOf('"tema.js"')); });
