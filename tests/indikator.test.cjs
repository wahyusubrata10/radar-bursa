const test = require('node:test'), eq = require('node:assert'), H = require('../site/indikator-hitung.js'), TK = require('../site/teknikal.js');
let z = 7; const acak = () => (z = (z * 48271) % 2147483647) / 2147483647;
const buat = (n, f = () => (acak() - .5) * .05) => { const d = { t: [], o: [], h: [], l: [], c: [], vol: [] }; let p = 1000; for (let i = 0; i < n; i++) { const o = p; p *= 1 + f(i); d.t.push(20000 + i); d.o.push(o); d.c.push(p); d.h.push(Math.max(o, p) * (1 + acak() * .01)); d.l.push(Math.min(o, p) * (1 - acak() * .01)); d.vol.push(1e6 * (1 + acak())); } return d; };
const potong = (d, n) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice(0, n)])), sama = (a, b) => eq.ok(Object.is(a, b) || Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a)), `${a} vs ${b}`);

test('SuperTrend: garis di bawah harga saat naik, di atas saat turun, dan pindah sisi hanya bila closing menembusnya', () => {
  const d = buat(500), { v, s } = H.superTrend(d); let pindah = 0;
  for (let i = 10; i < 500; i++) { if (!s[i]) continue; if (s[i] > 0) eq.ok(d.c[i] >= v[i]); else eq.ok(d.c[i] <= v[i]); if (s[i - 1] && s[i] === s[i - 1]) eq.ok(s[i] > 0 ? v[i] >= v[i - 1] - 1e-9 : v[i] <= v[i - 1] + 1e-9, `mundur di ${i}`); else if (s[i - 1]) { pindah++; eq.ok(s[i] > 0 ? d.c[i] > v[i - 1] - 1e-9 : d.c[i] < v[i - 1] + 1e-9); } }
  eq.ok(pindah > 3);
});
test('SuperTrend: tren lurus tidak pernah berpindah sisi', () => { const a = H.superTrend(buat(200, () => .01)), b = H.superTrend(buat(200, () => -.01)); eq.ok(a.s.slice(30).every((x) => x === 1)); eq.ok(b.s.slice(30).every((x) => x === -1)); });
test('Ichimoku: contoh dihitung tangan, awan 26 lilin di depan harga', () => {
  const n = 60, d = { t: [], o: [], h: [], l: [], c: [], vol: [] }; for (let i = 0; i < n; i++) { d.t.push(i); d.h.push(i + 10); d.l.push(i); d.o.push(i + 5); d.c.push(i + 6); d.vol.push(1); }
  const r = H.ichimoku(d); eq.equal(r.te[59], (69 + 51) / 2); eq.equal(r.ki[59], (69 + 34) / 2); eq.equal(r.A.length, 85); eq.equal(r.A[84], (60 + 51.5) / 2); eq.equal(r.B[84], (69 + 8) / 2); eq.ok(Number.isNaN(r.B[75])); eq.ok(!Number.isNaN(r.B[76])); eq.equal(r.ch[0], d.c[25]); eq.equal(r.ch[34], d.c[59]); eq.ok(Number.isNaN(r.ch[35]));
});
test('VWAP: harga rata tertimbang volume, dan kosong bila tidak ada transaksi', () => { const d = buat(60); let s = 0, v = 0; for (let i = 40; i < 60; i++) { s += ((d.h[i] + d.l[i] + d.c[i]) / 3) * d.vol[i]; v += d.vol[i]; } sama(H.vwap(d)[59], s / v); eq.ok(Number.isNaN(H.vwap(d)[18])); eq.ok(H.vwap({ ...d, vol: d.vol.map(() => 0) }).every(Number.isNaN)); });
test('Heikin Ashi: badan di dalam sumbu, tren lurus satu warna', () => { const d = buat(200, () => .01), r = H.heikin(d); for (let i = 0; i < 200; i++) eq.ok(r.h[i] >= Math.max(r.o[i], r.c[i]) && r.l[i] <= Math.min(r.o[i], r.c[i])); eq.ok(r.c.slice(5).every((x, i) => x > r.o[i + 5])); });
test('tidak ada indikator yang memakai lilin sesudahnya', () => {
  const d = buat(300), e = potong(d, 200), a = H.deret(d), b = H.deret(e);
  for (let i = 0; i < 200; i++) { sama(a.st.v[i], b.st.v[i]); eq.equal(a.st.s[i], b.st.s[i]); sama(a.vw[i], b.vw[i]); sama(a.ha.o[i], b.ha.o[i]); sama(a.ic.te[i], b.ic.te[i]); sama(a.ic.ki[i], b.ic.ki[i]); sama(a.ic.A[i + 25], b.ic.A[i + 25]); sama(a.ic.B[i + 25], b.ic.B[i + 25]); }
});
test('bacaan: arah, dan kosong bila riwayat pendek', () => {
  const d = buat(200, () => .01), r = H.deret(d); for (const k of ['strend', 'ichi', 'vwap', 'heikin']) eq.equal(H.baca(k, d, r)[0], 1, k); const s = H.baca('strend', d, r); eq.ok(s[2] < 30);
  const p = buat(9), q = H.deret(p); eq.equal(H.baca('strend', p, q), null); eq.equal(H.baca('ichi', p, q), null); eq.equal(H.baca('vwap', p, q), null);
});
test('awan dipecah tepat di titik silang', () => { const A = [1, 2, 3], B = [2, 2.5, 1], a = H.awan(A, B, 0, 2); eq.equal(a.length, 2); eq.deepEqual(a.map((x) => x[0]), [-1, 1]); const t = a[0][1].at(-1); sama(t[1], t[2]); sama(t[0], a[1][1][0][0]); sama(t[0], 1.2); eq.deepEqual(H.awan([NaN, 1], [1, 1], 0, 1), []); });
test('riwayat pendek dan harga diam tidak menghasilkan galat', () => { for (const n of [1, 2, 15]) { const d = buat(n, () => 0), r = H.deret(d); r.st; r.ic; r.vw; r.ha; eq.equal(r.st.v.length, n); } eq.ok(TK); });
test('Anchored VWAP: mulai dari low, high setahun, atau awal tahun, dan sama dengan rata-rata tertimbang sejak itu', () => {
  const t0 = Date.UTC(2025, 0, 1) / 864e5, N = 600, d = { t: [], c: [], h: [], l: [], vol: [] }; for (let i = 0; i < N; i++) { const p = 100 + 20 * Math.sin(i / 40); d.t.push(t0 + i); d.c.push(p); d.h.push(p + 1); d.l.push(p - 1); d.vol.push(1 + (i % 7)); }
  d.l[10] = 1; const a = H.jangkar(d, 'low'), b = H.jangkar(d, 'high'), y = H.jangkar(d, 'ytd'); eq.ok(a >= N - 366 && d.l[a] === Math.min(...d.l.slice(N - 366))); eq.equal(d.h[b], Math.max(...d.h.slice(N - 366))); eq.equal(new Date(d.t[y] * 864e5).toISOString().slice(0, 10), '2026-01-01');
  const v = H.avwap(d, a); eq.ok(Number.isNaN(v[a - 1])); let s = 0, w = 0; for (let i = a; i < N; i++) { s += ((d.h[i] + d.l[i] + d.c[i]) / 3) * d.vol[i]; w += d.vol[i]; } eq.ok(Math.abs(v[N - 1] - s / w) < 1e-9); const r = H.deret({ ...d, o: d.c }); eq.equal(r.av('high').i, b); eq.equal(r.av('low').i, a);
});
