const test = require('node:test'), eq = require('node:assert'), G = require('../site/ingat.js'), I = require('../pipeline/ikut.cjs');
const S = (o) => ({ s: 'AAAA', p: 1000, day: '2026-12-23', v: 'tunggu', ...o }), T = Date.parse('2026-12-01');
test('pengingat turun dan naik kena tepat di harganya, tidak sebelum itu', () => {
  const a = { id: '1', s: 'AAAA', j: 'turun', h: 1000, at: T };
  eq.equal(G.kena(a, S()), true); eq.equal(G.kena(a, S({ p: 1005 })), false);
  eq.equal(G.kena({ ...a, j: 'naik' }, S({ p: 995 })), false); eq.equal(G.kena({ ...a, j: 'naik' }, S({ p: 1005 })), true);
});
test('data lama dan saham yang hilang tidak memicu pengingat', () => { const a = { id: '1', s: 'AAAA', j: 'turun', h: 5000, at: T }; eq.equal(G.kena(a, S({ old: true })), false); eq.equal(G.kena(a, undefined), false); });
test('saham dipecah sesudah pengingat dibuat tidak dianggap jatuh', () => {
  const a = { id: '1', s: 'AAAA', j: 'turun', h: 4500, at: T }, s = S({ p: 1000, pecah: [['2026-12-10', 5]] });
  eq.equal(G.harga(a, s), 900); eq.equal(G.kena(a, s), false); eq.equal(G.harga({ ...a, at: Date.parse('2026-12-15') }, s), 4500);
});
test('posisi: batas rugi dan target; saham pantauan hanya bila sesuai syarat dan belum dimiliki', () => {
  const m = [{ s: 'AAAA', cut: 950, t1: 1100, at: T }], id = (d, s) => G.cek(d, [s]).map((x) => x.id[0]).join('');
  eq.equal(id({ milik: m }, S()), ''); eq.equal(id({ milik: m }, S({ p: 945 })), 'r'); eq.equal(id({ milik: m }, S({ p: 1100 })), 't');
  eq.equal(id({ pantau: ['AAAA'] }, S({ v: 'menarik' })), 'p'); eq.equal(id({ pantau: ['AAAA'], milik: m }, S({ v: 'menarik' })), ''); eq.equal(id({ pantau: ['AAAA'] }, S()), '');
});
test('posisi riil: kena stop loss dikabari tanpa rupiah dan lot, tanpa target, dan ikut split serta ex-date', () => {
  const m = { s: 'AAAA', cut: 950, at: T, r: 1 }, cek = (x, s) => G.cek({ milik: [{ ...m, ...x }] }, [s]); eq.deepEqual(cek({}, S({ p: 950 })), []); eq.deepEqual(cek({}, S({ p: 99999 })), [], 'tidak punya target'); eq.deepEqual(cek({}, S({ p: 900, old: true })), []);
  const [k] = cek({}, S({ p: 945 })); eq.equal(k.id, 'R:AAAA:950'); eq.equal(k.judul, 'AAAA 945, di bawah stop loss 950'); eq.ok(!/Rp|lot|lembar/i.test(k.judul + k.isi));
  eq.deepEqual(cek({}, S({ p: 200, pecah: [['2026-12-10', 5]] })), []); eq.equal(cek({}, S({ p: 185, pecah: [['2026-12-10', 5]] })).length, 1); eq.deepEqual(cek({}, S({ p: 910, dv: [['2026-12-10', 50]] })), []); eq.equal(cek({ at: Date.parse('2026-12-10') }, S({ p: 910, dv: [['2026-12-10', 50]] })).length, 1);
  const d = { milik: [m, { s: 'AAAA', cut: 950, t1: 1100, at: T }], pantau: ['AAAA'] }; eq.deepEqual(G.cek(d, [S({ p: 945 })]).map((x) => x.id[0]), ['R', 'r'], 'riil dan simulasi terpisah'); eq.equal(G.cek({ milik: [m], pantau: ['AAAA'] }, [S({ v: 'menarik' })]).length, 1);
});
test('satu kejadian dikabari sekali, dan bisa lagi setelah sempat pulih', () => {
  const x = [{ id: 'p:A' }]; let r = G.baru(x, null); eq.equal(r.baru.length, 1); r = G.baru(x, r.sudah); eq.equal(r.baru.length, 0); r = G.baru([], r.sudah); r = G.baru(x, r.sudah); eq.equal(r.baru.length, 1);
});
// Data buatan: saham P mengikuti komoditas, saham Q acak
const buat = () => { let z = 5; const a = () => ((z = (z * 48271) % 2147483647) / 2147483647 - .5) * .04, t0 = Date.parse('2022-01-03T02:00:00Z') / 1000, h = { K: { t: [], c: [] }, '^JKSE': { t: [], c: [] }, 'P.JK': { t: [], c: [] }, 'Q.JK': { t: [], c: [] } }, c = { K: 100, '^JKSE': 100, 'P.JK': 100, 'Q.JK': 100 }; for (let i = 0; i < 1400; i++) { if (i % 7 > 3) continue; const k = a(), m = a() / 3; c.K *= 1 + k; c['^JKSE'] *= 1 + m; c['P.JK'] *= 1 + m + .8 * k + a() / 2; c['Q.JK'] *= 1 + m + a(); for (const y in c) { h[y].t.push(t0 + i * 86400); h[y].c.push(c[y]); } } return h; };
test('komoditas: yang ikut ditemukan dengan besar yang benar, yang acak ditolak', () => {
  const asli = { ...I.PASANG }; for (const k in I.PASANG) delete I.PASANG[k]; I.PASANG.X = ['K', 'P Q', '']; try {
    const o = I.ringkas(buat(), 1), [p, q] = [o.d.X.find((x) => x[0] === 'P'), o.d.X.find((x) => x[0] === 'Q')]; eq.equal(p[2], 2); eq.ok(Math.abs(p[3] - .8) < .12, 'beta ' + p[3]); eq.notEqual(q[2], 2); eq.ok(p[4] / p[5] > .8);
  } finally { delete I.PASANG.X; Object.assign(I.PASANG, asli); }
});
test('komoditas: Jumat luar negeri dihitung ke minggu berikutnya, riwayat pendek tidak dinilai', () => { eq.equal(I.tingkat({ s: 'A', arah: 1, n: 40 }), null); eq.equal(I.tingkat({ arah: 1, r: .5, t: 5, r1: .5, r2: .02 }), 1); eq.equal(I.tingkat({ arah: 1, r: .5, t: 5, r1: .5, r2: -.1 }), 0); eq.equal(I.tingkat({ arah: -1, r: -.4, t: -4, r1: -.3, r2: -.3 }), 2); });
