const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/pairs-hitung.js'), P = require('../pipeline/pairs.cjs');
const acak = (b) => () => ((b = (b * 16807) % 2147483647) / 2147483647) - .5, hari = (n, d = 19000) => Array.from({ length: n }, (_, i) => d + i);
// Dua saham dengan gerak bersama; selisihnya kembali ke rata-rata sebesar k per hari
const pasang = (n, k, b = 7) => { const r = acak(b), a = [], c = []; let m = 0, s = 0; for (let i = 0; i < n; i++) { m += r() * .04; s += -k * s + r() * .02; a.push(1000 * Math.exp(m + s / 2)); c.push(500 * Math.exp(m - s / 2)); } return [{ t: hari(n), c: a }, { t: hari(n), c }]; };

test('dividen dikembalikan: harga yang turun sebesar dividen di ex-date tidak mengubah log harga', () => {
  const t = hari(4), d = new Date(t[2] * 864e5).toISOString().slice(0, 10), x = H.seri({ t, c: [100, 100, 90, 90] }, [[d, 10]]); eq.ok(x.l.every((v) => Math.abs(v - x.l[0]) < 1e-12));
  eq.deepEqual(H.seri({ t, c: [100, 100, 90, 90] }, [['2001-01-01', 10]]).l, [100, 100, 90, 90].map(Math.log), 'ex-date sebelum riwayat tidak dihitung'); eq.ok(Math.abs(H.seri({ t, c: [100, 100, 90, 90] }, [[d, 95]]).l[2] - Math.log(90)) < 1e-12, 'dividen yang tidak masuk akal dilewati');
  const y = H.seri({ t, c: [10000, 10000, 9000, 9000], q: 100 }, [[d, 10]]); eq.deepEqual(y.p, [100, 100, 90, 90], 'harga simpanan yang dikali 100 dikembalikan ke harga per lembar'); eq.deepEqual(y.l, x.l);
});
test('z-score sama dengan hitungan langsung dan hanya memakai data sampai hari itu', () => {
  const [a, b] = pasang(400, .05), g = H.gabung(H.seri(a), H.seri(b)), u = H.ukur(g.r); eq.equal(u.z[H.N - 2], null); eq.ok(u.z[H.N - 1] !== null);
  for (const i of [H.N - 1, 200, 399]) { const l = g.r.slice(i - H.N + 1, i + 1), m = l.reduce((p, x) => p + x, 0) / H.N, sd = Math.sqrt(l.reduce((p, x) => p + (x - m) ** 2, 0) / H.N); eq.ok(Math.abs(u.z[i] - (g.r[i] - m) / sd) < 1e-6); }
  eq.ok(Math.abs(H.ukur(g.r.slice(0, 251)).z[250] - u.z[250]) < 1e-9); eq.ok(H.ukur(Array(200).fill(1)).z.every((z) => z === null || z === 0));
});
test('hanya hari yang ada di kedua saham, dan menukar posisi membalik z-score', () => {
  const [a, b] = pasang(300, .05), c = { t: b.t.filter((_, i) => i % 7), c: b.c.filter((_, i) => i % 7) }, x = H.ringkas(H.seri(a), H.seri(c)), y = H.ringkas(H.seri(c), H.seri(a)); eq.equal(x.t.length, c.t.length); eq.ok(Math.abs(x.zk + y.zk) < 1e-9); eq.ok(Math.abs(x.kor - y.kor) < 1e-12); eq.equal(H.tinggal('A', 'B', x.zk), H.tinggal('A', 'B', -y.zk));
  eq.equal(H.ringkas(H.seri({ t: a.t.slice(0, 150), c: a.c.slice(0, 150) }), H.seri(b)), null);
});
test('half-life mendekati nilai sebenarnya bila rasionya kembali, dan kosong bila rasionya terus menjauh', () => {
  const [a, b] = pasang(1200, .1), g = H.gabung(H.seri(a), H.seri(b)), h = H.paruh(g.r, 1150); eq.ok(h > 4.5 && h < 9.5, String(h));
  // Sampel 250 hari: median half-life terkoreksi dekat nilai asli, dan random walk kebanyakan kosong
  const tengah = (k) => { const l = Array.from({ length: 200 }, (_, z) => { const r = acak(100 + z * 7919), s = [0]; for (let i = 1; i < 400; i++) s.push(s[i - 1] * (1 - k) + r()); return H.paruh(s) ?? Infinity; }).sort((a, b) => a - b); return [l[100], l.filter((x) => x === Infinity).length / 200]; }, [m, ] = tengah(1 - .5 ** (1 / 20)), [, kosong] = tengah(0); eq.ok(m > 16 && m < 27, String(m)); eq.ok(kosong > .4, String(kosong)); eq.equal(H.paruh(Array.from({ length: 300 }, (_, i) => i ** 1.5)), null); eq.equal(H.paruh(Array(300).fill(2)), null);
});
test('daftar: sesektor, korelasi cukup, yang lebih likuid di depan', () => {
  const [a, b] = pasang(400, .05), r = acak(99), z = { t: a.t, c: a.t.map(() => 100 * Math.exp(r() * .05)) }, S = [['KECIL', a, 1, 'X'], ['BESAR', b, 9, 'X'], ['ACAK', z, 5, 'X'], ['LAIN', b, 5, 'Y']].map(([s, h, val, sec]) => ({ s, val, sec, l: H.seri(h) })), k = P.kini(S);
  eq.equal(k.length, 1); eq.deepEqual(k[0].slice(0, 2), ['BESAR', 'KECIL']); eq.ok(H.utuh(k[0])); eq.ok(!H.utuh(['A', 'B', .5, null, 3, 1]) && !H.utuh(['A', 'B', .5, 1, 0, 1]) && !H.utuh(null));
});
test('rekam jejak: selisih yang memang kembali terbaca, dan harga setelah jendela tidak mengubah kejadian sebelumnya', () => {
  const n = 1000, buat = (k, tepi) => Array.from({ length: 12 }, (_, g) => pasang(n, k, 11 + g * 31)).flat().map((h, i) => { const c = h.c.map((x, j) => (tepi && j > 960 ? x * (1 + (i % 5) / 9) : x)); return { sec: 'S' + (i >> 1), d: { t: h.t, c, o: [c[0], ...c.slice(0, -1)] }, bagi: [], cair: () => true }; });
  const x = P.rekam(buat(.05)); eq.ok(x && x.n >= 100, JSON.stringify(x)); eq.equal(x.cap, 1); eq.ok(x.kena > x.acak && x.tutup > 0); eq.ok(P.utuhRk(x)); eq.ok(x.bersih < x.tutup - .8); eq.ok(Math.abs(P.biaya(100, false) - 1.4) < 1e-9); eq.ok(P.rekam(buat(.05, true)).n >= x.n - 60); eq.equal(P.rekam(buat(.05).slice(0, 2)), null);
});
