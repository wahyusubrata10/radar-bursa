'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), H = require('../site/risiko-hitung.js'), baca = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const jalur = (...b) => { const c = [1000]; for (const [n, r] of b) for (let i = 0; i < n; i++) c.push(c.at(-1) * (1 + r) * (i % 2 ? 1.004 : .996)); return c; }, vol = (c, f = () => 1e6) => c.map((_, i) => f(i)), nm = (c, v = vol(c)) => H.FASE[H.fase(c, v, c.length - 1)]?.[0];
test('fase: tren naik, lari terlalu jauh, turun, mendatar di bawah, dan akumulasi', () => {
  eq.equal(nm(jalur([400, .0015])), 'uptrend'); eq.equal(nm(jalur([280, 0], [120, .009])), 'extended'); eq.equal(nm(jalur([250, 0], [150, -.005])), 'down'); eq.equal(nm(jalur([200, 0], [120, -.006], [60, .0001])), 'bottom'); eq.equal(nm(jalur([400, 0])), 'netral');
  const c = jalur([220, 0], [100, -.007], [70, .0002], [20, .003]); eq.equal(nm(c, vol(c, (i) => (i > c.length - 21 ? (c[i] > c[i - 1] ? 4e6 : 5e5) : 1e6))), 'akum');
});
test('riwayat kurang dari 250 hari tidak dinilai', () => { const c = jalur([200, 0]); eq.equal(H.ukur(c, vol(c), c.length - 1), null); eq.equal(H.fase(c, vol(c), c.length - 1), -1); });
test('jarak dari high dan low 52 minggu', () => { const c = Array(300).fill(100); c[100] = 200; c[200] = 50; const u = H.ukur(c, vol(c), 299); eq.equal(u.high, -50); eq.equal(u.low, 100); eq.equal(u.lama, 99); eq.equal(u.nol, 0); });
test('hitungan ARA dan ARB memakai closing kemarin dan melewati hari tanpa transaksi', () => { const b = (p) => ({ ara: p * 1.25, arb: p * .93 }), c = [100, 125, 130, 120.9, 115, 90]; eq.deepEqual(H.kunci(c, [1, 1, 1, 1, 1, 0], b), [1, 1]); });
test('kelompok suspensi menurut return 20 hari', () => { const T = [[-100, 10, 5], [0, 10, 3], [50, 10, 12]]; eq.equal(H.suspensi(T, -20)[2], 5); eq.equal(H.suspensi(T, 0)[2], 3); eq.equal(H.suspensi(T, 80)[2], 12); });
test('hasil uji dan daftar free float yang ikut terbit utuh', () => { const u = baca('pipeline/risiko-uji.json'); eq.ok(H.utuhUji(u)); eq.equal(H.utuhUji({ ...u, fase: u.fase.slice(1) }), false); const f = baca('pipeline/free-float.json'), s = JSON.stringify(f); eq.match(s, /cnbcindonesia\.com/); });
