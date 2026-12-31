/* Edge metrics: rumus keenam fitur dan kasus tepinya. Tidak boleh ada NaN atau Infinity untuk masukan apa pun */
const test = require('node:test'), eq = require('node:assert'), fs = require('fs'), path = require('path'), E = require('../site/edge-hitung.js'), P = require('../pipeline/edge.cjs'), A = require('../site/asli-hitung.js'), T = require('../site/tema-hitung.js');
const akar = path.join(__dirname, '..'), baca = (f) => fs.readFileSync(path.join(akar, f), 'utf8');
// Deret datar n hari: closing 1.000, rentang 10, volume 1 juta, wick 30% atas dan bawah. ubah: { indeks: { o, h, l, c, vol } }, indeks negatif dari belakang
const deret = (n, ubah = {}, dasar = {}) => { const b = { o: 996, h: 1003, l: 993, c: 1000, vol: 1e6, ...dasar }, d = { q: 1, t: [], o: [], h: [], l: [], c: [], vol: [] }; for (let i = 0; i < n; i++) { const x = { ...b, ...(ubah[i] || ubah[i - n] || {}) }; d.t.push(20000 + i); for (const k of ['o', 'h', 'l', 'c', 'vol']) d[k].push(x[k]); } return d; };
const bersih = (x) => JSON.stringify(x, (k, v) => { if (typeof v === 'number') eq.ok(Number.isFinite(v), `${k} = ${v}`); return v; });

test('data kosong, kurang dari 20 candle, volume nol, dan High sama dengan Low: null atau 0, tidak pernah NaN', () => {
  const kosong = [undefined, null, {}, { o: [], h: [], l: [], c: [], vol: [] }, deret(1), deret(19)]; for (const d of kosong) for (const f of ['stealth', 'trap', 'cost', 'gerak']) eq.equal(E[f](d), null, f);
  const nol = deret(80, {}, { vol: 0 }); for (const f of ['stealth', 'trap', 'cost', 'gerak']) eq.equal(E[f](nol), null, f);
  const rata = deret(80, {}, { o: 50, h: 50, l: 50, c: 50 }); for (const f of ['stealth', 'trap', 'cost', 'gerak']) bersih(E[f](rata)); eq.deepEqual(E.bayang(rata, 5), { bawah: 0, atas: 0 }); eq.equal(E.trap(rata).skor, 0); eq.equal(E.cost(rata).jarak, 0);
  for (const n of [20, 21, 25, 60, 61]) for (const f of ['stealth', 'trap', 'cost', 'gerak']) bersih(E[f](deret(n))); eq.ok(E.stealth(deret(20)));
  const acak = deret(120); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) { const c = 50 + Math.floor(r() * 50), o = 50 + Math.floor(r() * 50); acak.c[i] = c; acak.o[i] = o; acak.h[i] = Math.max(o, c) + Math.floor(r() * 3); acak.l[i] = Math.min(o, c) - Math.floor(r() * 3); acak.vol[i] = r() < .3 ? 0 : Math.floor(r() * 1e6); }
  for (let i = 0; i < 120; i++) for (const f of ['stealth', 'trap', 'cost', 'gerak']) bersih(E[f](acak, i));
});

test('Stealth Absorption: bobot 30, 35, 35 dan tiap syaratnya', () => {
  const datar = E.stealth(deret(60)); eq.equal(datar.skor, 30); eq.equal(datar.mask, 2, 'hanya sideways');
  const vol = deret(60, Object.fromEntries([-5, -4, -3, -2, -1].map((i) => [i, { vol: 2e6 }]))); eq.equal(E.stealth(vol).skor, 65, 'rata-rata 5 hari 1,6x'); eq.ok(E.stealth(vol).mask & 4); eq.ok(E.lolosStealth(E.stealth(vol)));
  const wick = { o: 1004, h: 1010, l: 980, c: 1005 }, w1 = deret(60, { '-1': wick }), w2 = deret(60, { '-1': wick, '-3': wick }); eq.equal(E.stealth(w1).skor, 30, 'satu sesi belum cukup'); eq.equal(E.stealth(w2).skor, 65); eq.equal(E.lolosStealth(E.stealth(w2)), false, 'tanpa volume tidak lolos preset');
  const semua = deret(60, { ...Object.fromEntries([-5, -4, -2].map((i) => [i, { vol: 2e6 }])), '-3': { ...wick, vol: 2e6 }, '-1': { ...wick, vol: 2e6 } }); eq.equal(E.stealth(semua).skor, 100);
  const bawah = deret(60, { '-1': { o: 996, h: 998, l: 988, c: 992, vol: 1.3e6 } }); eq.ok(E.stealth(bawah).mask & 8, 'volume 1,3x di area low'); eq.equal(E.stealth(deret(60, { '-1': { o: 996, h: 998, l: 988, c: 992, vol: 1.1e6 } })).mask & 8, 0);
  const liar = {}; for (let i = 0; i < 55; i++) liar[i] = { h: 1060, l: 940 }; const tenang = deret(60, liar); eq.ok(E.stealth(tenang).mask & 1, 'ATR 5 jauh di bawah ATR 20');
});

test('Trap Risk: upper wick, gagal close, divergensi volume, dan tingkatnya', () => {
  eq.deepEqual(E.trap(deret(60)), { skor: 0, level: 0, mask: 0 });
  const wick = { o: 1000, h: 1040, l: 995, c: 1005 }; const a = E.trap(deret(60, { '-1': wick })); eq.equal(a.skor, 35); eq.equal(a.level, 1);
  eq.equal(E.trap(deret(60, { '-1': { o: 900, h: 940, l: 895, c: 905 } })).mask & 1, 0, 'jauh dari high 20 hari');
  const dua = E.trap(deret(60, { '-3': { h: 1020 }, '-1': { h: 1030 } })); eq.equal(dua.mask & 2, 2); eq.equal(E.trap(deret(60, { '-1': { h: 1030 } })).mask & 2, 0, 'satu kali belum cukup');
  const v = E.trap(deret(60, { '-1': { vol: 3e6 } })); eq.equal(v.mask, 4); eq.equal(v.skor, 30); eq.equal(E.trap(deret(60, { '-1': { vol: 3e6, o: 1000, c: 1020, h: 1021 } })).mask & 4, 0, 'candle kuat bukan trap');
  const t = E.trap(deret(60, { '-3': { h: 1020 }, '-1': { ...wick, vol: 3e6 } })); eq.equal(t.level, 2); eq.equal(t.skor, 100);
  eq.equal(E.trap(deret(60, { '-1': { o: 1000, h: 1005, l: 1000, c: 1000 } })).mask & 1, 0, 'satu fraksi harga bukan wick');
  eq.deepEqual([0, 29, 30, 59, 60, 100].map(E.tingkat), [0, 0, 1, 1, 2, 2]);
  const f = deret(60, { '-1': { c: 1010 } }); eq.equal(E.ritel(f, 59), null, 'tanpa frekuensi tidak ditebak'); f.frek = new Array(60).fill(1000); f.frek[59] = 2000; eq.equal(E.ritel(f, 59), true); eq.equal(E.trap(f).mask & 8, 8); f.frek[59] = 1000; eq.equal(E.ritel(f, 59), false); f.frek[56] = 0; eq.equal(E.ritel(f, 59), null);
});

test('Anchored Accumulation Cost: titik awal, VWAP, dan empat zona', () => {
  const d = deret(80, { 50: { o: 1000, h: 1010, l: 990, c: 1008, vol: 9e6 } }), a = E.anchor(d, 79); eq.deepEqual(a, { i: 50, jenis: 0 });
  const p = E.avwap(d, 50, 79), hr = ((1010 + 990 + 1008) / 3 * 9e6 + (1003 + 993 + 1000) / 3 * 29e6) / 38e6; eq.ok(Math.abs(p - hr) < 1e-9);
  eq.equal(E.anchor(deret(80, { 50: { h: 1010, l: 990, c: 991, vol: 9e6 } }), 79).jenis, 1, 'closing di paruh bawah tidak dipakai'); eq.equal(E.anchor(deret(80, { 77: { h: 1010, c: 1008, vol: 9e6 } }), 79).jenis, 1, 'lima sesi terakhir belum dipakai');
  const low = E.anchor(deret(80, { 40: { l: 940 } }), 79); eq.equal(low.jenis, 1); eq.equal(E.anchor(deret(80, { 5: { h: 1010, c: 1008, vol: 9e6 } }), 79).jenis, 1, 'di luar 60 sesi');
  eq.equal(E.zona(0, true, false), 1); eq.equal(E.zona(4, true, false), 1); eq.equal(E.zona(4.1, true, false), 0); eq.equal(E.zona(2, false, false), 0, 'volume tidak sepi'); eq.equal(E.zona(-3.1, false, true), 2); eq.equal(E.zona(-3, false, true), 0); eq.equal(E.zona(-10, false, false), 0); eq.equal(E.zona(18.1, true, false), 3); eq.equal(E.zona(18, true, false), 0); eq.equal(E.zona(NaN, true, true), null);
  const turun = deret(80, { 50: { h: 1010, c: 1008, vol: 9e6 }, '-2': { o: 990, h: 990, l: 950, c: 955, vol: 3e6 }, '-1': { o: 950, h: 955, l: 930, c: 935, vol: 3e6 } }); eq.equal(E.cost(turun).zona, 2); eq.ok(E.cost(turun).jarak < -3);
});

test('rotasi free float: satuan, estimasi, dan tidak pernah mengarang', () => {
  const r = E.rotasi([1e6, 2e6, 3e6], 1e9, 10); eq.deepEqual([r.r1, r.r3, r.est, r.abnormal], [3, 6, false, false]); eq.equal(E.rotasi([0, 0, 3.1e6], 1e9, 10).abnormal, true); eq.equal(E.rotasi([3e6, 3e6, 3e6], 1e9, 10).abnormal, true, '9% dalam 3 hari');
  const e = E.rotasi([1e6, 2e6, 3e6], 1e9, null); eq.equal(e.est, true); eq.ok(e.r1 <= r.r1, 'estimasi selalu batas bawah'); for (const x of [[[], 1e9, 10], [null, 1e9, 10], [[1, 2, 3], 0, 10], [[1, 2, NaN], 1e9, 10], [[1, 2, 3], NaN, null]]) eq.equal(E.rotasi(...x), null); eq.equal(E.rotasi([1e6, 2e6, 3e6], 1e9, 0).est, true);
  eq.equal(E.lembar(5, true), 500); eq.equal(E.lembar(5, false), 5); eq.equal(E.lembar(null, true), null); eq.equal(E.pos52(75, 50, 100), 50); eq.equal(E.pos52(50, 50, 50), null);
  eq.deepEqual([[199, 1], [200, 2], [499, 2], [500, 5], [1999, 5], [2000, 10], [4999, 10], [5000, 25]].map(([p]) => E.tik(p)), [1, 2, 2, 5, 5, 10, 10, 25]); eq.deepEqual([5412.6, 1234.4, 333.3, 0.4, 0].map(E.keTik), [5425, 1235, 334, 1, null]);
});

test('leader dan laggard: syarat, likuiditas, dan Trap Risk High tidak ikut', () => {
  const g = (o) => ({ d: 0, rv: 1, brk: false, r3: 0, r5: 0, utuh: true, trap: 0, val: 1e10, ...o }), m = { AAAA: g({ d: 5, rv: 2, r3: 6, r5: 7 }), BBBB: g({}), CCCC: g({ trap: 2 }), DDDD: g({ utuh: false }), EEEE: g({ r5: 3 }), FFFF: g({ val: 1e6 }) }, G = [{ id: 'x', n: 'X', a: Object.keys(m).concat('ZZZZ') }], r = E.radar(G, (k) => m[k] || null, 1e9);
  eq.equal(r.length, 1); eq.deepEqual(r[0].leader, ['AAAA']); eq.deepEqual(r[0].laggard, ['BBBB']); eq.equal(r[0].n, 5); eq.equal(E.leader(g({ d: 5, rv: 1.4 })), false); eq.equal(E.leader(g({ brk: true })), true); eq.equal(E.leader(null), false); eq.equal(E.radar(G, () => null, 0).length, 0);
  eq.equal(E.gerak(deret(60, { '-1': { c: 1015, h: 1016 } })).brk, true); eq.equal(E.gerak(deret(60, { '-1': { c: 985, l: 980 } })).utuh, false);
});

test('Kill Switch: tiga sebab, dan diam bila datanya tidak ada', () => {
  eq.deepEqual(E.kill(900, 950, null), ['invalidation']); eq.deepEqual(E.kill(950, 950, null), []); eq.deepEqual(E.kill(900, 0, { zona: 2, jarak: -4, trap: 0 }), ['cost']); eq.deepEqual(E.kill(900, 0, { zona: 0, jarak: -4, trap: 1 }), []); eq.deepEqual(E.kill(900, 950, { zona: 2, jarak: -4, trap: 2 }), ['invalidation', 'cost', 'trap']); eq.deepEqual(E.kill(0, 0, undefined), []); eq.deepEqual(E.kill(NaN, 950, {}), []);
});

test('portofolio: thesis, fee, dan invalidation price selamat melewati export dan import', () => {
  const tx = [{ id: 'aaaa', s: 'BBCA', a: 'beli', t: '2026-12-01', q: 1000, h: 600000 }], j = A.pasangFee(A.pasangTesis(A.pasangStop({ v: 1, banding: null, tx }, 'BBCA', { h: 550000, at: '2026-12-01' }), 'BBCA', 'Breakout'), { b: 10, s: 20 }), k = A.bersih(JSON.parse(JSON.stringify(j))); eq.deepEqual(k, j); eq.deepEqual(k.ts, { BBCA: 'Breakout' }); eq.deepEqual(k.fee, { b: 10, s: 20 }); eq.equal(k.sl.BBCA.h, 550000);
  try { A.aturFee(k.fee); eq.equal(A.bayar(100, 100000), 100100); eq.equal(A.terima(100, 100000), 99800); } finally { A.aturFee(null); } eq.equal(A.bayar(100, 100000), 100150); eq.equal(A.terima(100, 100000), 99750);
  const rusak = A.bersih({ v: 1, tx, ts: { BBCA: 'Asal', TLKM: 'Breakout' }, fee: { b: -5, s: 20 } }); eq.equal(rusak.ts, undefined); eq.equal(rusak.fee, undefined); eq.ok(rusak.tx.length, 'transaksinya tetap dipakai'); for (const f of [{ b: 15, s: 5 }, { b: 1.5, s: 25 }, { b: 300, s: 25 }, null, 'x']) eq.equal(A.feeSah(f), null);
  eq.equal(A.pasangFee(j, { b: 15, s: 25 }).fee, undefined, 'default tidak disimpan'); eq.equal(A.pasangTesis(j, 'BBCA', '').ts, undefined); eq.deepEqual(A.bersih({ v: 1, tx: [] }), { v: 1, banding: null, tx: [] }, 'sesudah reset'); eq.deepEqual(A.TESIS, ['Stealth Absorption', 'Laggard Play', 'Breakout', 'Bagger Play', 'Lainnya']);
});

test('berkas: candle berjalan dibuang, bentuk ringkas bolak-balik, dan yang rusak ditolak', () => {
  const n = 60, h = { q: 1, t0: 20000, dt: new Array(n - 1).fill(1), open: 1 }, d0 = deret(n, { '-1': { vol: 9e7, c: 2000, h: 2000 } }); for (const k of ['o', 'h', 'l', 'c', 'vol']) h[k] = d0[k]; const d = P.deret(h); eq.equal(d.c.length, n - 1); eq.equal(d.t.at(-1), 20000 + n - 2);
  const s = { s: 'AAAA', p: 1000, f: { mc: 1e12 }, lo: 500, hi: 1500 }, x = P.satu(d, s, { t: { AAAA: [10, 1] } }); eq.ok(E.utuhSatu(x)); const u = E.urai(x); eq.equal(u.rot.ff, 10); eq.equal(u.rot.r1, 1); eq.equal(u.w, 50); eq.equal(u.trap.level, 0); eq.equal(E.urai(P.satu(d, { ...s, f: {} }, { t: {} })).rot, null); eq.equal(E.urai(P.satu(d, s, { t: {} })).rot.est, true); eq.equal(P.satu(deret(10), s, { t: {} }), null);
  for (const y of [null, 0, {}, { ...x, a: [0, 1, 0, 1, 0] }, { ...x, a: [10, 1, 9, 1, 0] }, { ...x, s: [NaN, 0] }]) eq.equal(E.urai(y), null); const J = { v: 1, hari: '2026-12-23', d: Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['A' + (100 + i), x])), ff: [], hsc: { d: {} } }; eq.ok(E.utuh(J)); eq.equal(E.utuh({ ...J, d: {} }), false); eq.equal(E.utuh({ ...J, d: { ...J.d, B: { s: 1 } } }), false); eq.equal(E.utuh(null), false);
});

test('free float dan daftar grup: isinya sah, dan nama grup tidak ditulis di berkas layar', () => {
  const F = JSON.parse(baca('pipeline/free-float.json')); eq.ok(Object.keys(F.t).length > 300); for (const [k, [v, i]] of Object.entries(F.t)) { eq.match(k, /^[A-Z0-9]{4}$/); eq.ok(v > 0 && v <= 100, k); eq.ok(F.s[i], k); eq.equal(v < 15, F.d[k] === v, k); } for (const [t, u] of F.s) { eq.match(t, /^20\d\d-\d\d-\d\d$/); eq.match(u, /^https:\/\/www\.cnbcindonesia\.com\//); } eq.ok(Object.values(F.hsc.d).every((v) => v > 90 && v <= 100));
  const G = require('../site/groups.js'); eq.deepEqual(Object.keys(G), ['id', 'grup', 'us']); const id = T.SEMUA.map((t) => t.id); eq.equal(new Set(id).size, id.length); for (const t of T.SEMUA) { eq.ok(t.a.length >= 3, t.id); eq.equal(new Set(t.a).size, t.a.length, t.id); } eq.ok(T.KODE.telko.a.includes('TLKM'));
  const layar = baca('site/edge.js'); for (const t of G.grup) eq.ok(!layar.includes(t[1]), t[1]); eq.ok(!/document|localStorage|fetch\(/.test(baca('site/edge-hitung.js')), 'modul analitik tidak menyentuh layar');
  const html = baca('site/index.html'), sw = baca('site/sw.js'); for (const f of ['groups.js', 'edge-hitung.js', 'edge.js']) { eq.ok(html.includes(`src="${f}"`), f); eq.ok(sw.includes(`'${f}'`), f); } eq.ok(html.indexOf('groups.js') < html.indexOf('tema-hitung.js') && html.indexOf('src="edge-hitung.js"') < html.indexOf('src="edge.js"'));
});

test('rekam jejak penurunan: porsi turun 10% dalam 20 hari, dan Kill Switch tidak mengalahkan stop loss di beranda', () => {
  const B = Array.from({ length: 50 }, (_, i) => ({ d: deret(120, i < 10 ? { 90: { l: 850 } } : {}) })), K = B.map((_, i) => Object.fromEntries(P.KUNCI.map((k) => [k, k === 'kill' && i < 10 ? Array.from({ length: 12 }, (_, j) => 72 + j) : []])));
  const r = P.turun(B, K); eq.deepEqual(Object.keys(r), ['kill'], 'kurang dari 100 kejadian tidak dipakai'); eq.deepEqual(r.kill, [100, 18]); eq.deepEqual(P.turun([], []), {});
  const U = require('../site/rumah-hitung.js').urut; const u = U([{ s: 'A', d: 'riil', j: 'tanpa' }, { s: 'B', d: 'riil', j: 'kill' }, { s: 'C', d: 'riil', j: 'stop' }]); eq.deepEqual([u.utama, ...u.sisa].map((x) => x.s), ['C', 'B', 'A']);
});
