const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/laba-hitung.js'), K = require('../pipeline/keuangan.cjs');
const S = (s, sec = 'Energi', mk = 'id') => ({ s, sec, mk }), b = (n, n0, o = {}) => ['2026-09-30', o.r ?? 1e6, o.r0 ?? 8e5, n, n0, '2026-09-30', 4e6, 3e6, (n || 0) * 4, (n0 || 0) * 4, o.k ?? 0];
test('growth laba hanya dari dasar positif; rugi ke laba disebut turnaround', () => {
  const l = H.baris({ A: b(15e3, 1e4), B: b(5e3, -2e3), C: b(-3e3, 9e3), D: b(8e3, 1e4), E: b(null, 1e4), F: b(1, 1) }, [S('A'), S('B'), S('C'), S('D'), S('E'), S('F', 'Energi', 'us'), S('G')], 'id', 'q');
  eq.deepEqual(l.map((x) => [x.s.s, x.st, x.g == null ? null : Math.round(x.g)]), [['A', 'naik', 50], ['B', 'balik', null], ['C', 'rugi', -133], ['D', 'turun', -20]]); const r = H.ringkas(l); eq.deepEqual([r.n, r.naik, r.turun, r.rugi, r.total, r.lalu], [4, 2, 1, 1, 25e3, 27e3]); eq.ok(Math.abs(r.g + 7.407) < .01);
});
test('peringkat growth tidak memakai laba pembanding yang kecil', () => {
  const l = H.baris({ A: b(9e4, 100), B: b(2e4, 1e4), C: b(3e4, 1e4), D: b(1e3, 2e4) }, ['A', 'B', 'C', 'D'].map((s) => S(s)), 'id', 'q'), k = (j, m) => H.pilih(l, j, 'id', 'q', m).map((x) => x.s.s); eq.deepEqual(k('tumbuh'), ['C', 'B']); eq.deepEqual(k('susut'), ['D']); eq.deepEqual(k('besar'), ['A', 'C', 'B', 'D']); eq.deepEqual(k('milik', new Set(['D'])), ['D']); eq.deepEqual(k('rugi'), []);
});
test('per sektor: nama sektor, porsi naik, dan urutannya', () => { const l = H.baris({ A: b(2e4, 1e4), B: b(5e3, 1e4), C: b(3e4, 1e4) }, [S('A', 'Bank'), S('B', 'Bank'), S('C', 'Energi')], 'id', 'q'); eq.deepEqual(H.sektor(l).map((x) => [x.n, x.jml, x.pn]), [['Energi', 1, 100], ['Bank', 2, 50]]); });
test('periode terbanyak, baris rusak ditolak', () => { eq.equal(H.periode([{ t: '2026-06-30' }, { t: '2026-09-30' }, { t: '2026-09-30' }]), '2026-09-30'); eq.equal(H.periode([]), null); eq.ok(H.utuh(b(1, 1))); for (const x of [null, [], b(1, 1).slice(1), ['x', ...b(1, 1).slice(1)]]) eq.ok(!H.utuh(x)); });
test('baris dari laporan: kuartal sama tahun lalu, 12 bulan, kurs, dan rekor', () => {
  const k = { fx: 1, y: ['2023-12-31', '2024-12-31', '2025-12-31'], q: ['2025-09-30', '2025-12-31', '2026-03-31', '2026-06-30', '2026-09-30'], h: '2026-09-30', d: { rev: [[10, 20, 30], [5, 6, 7, 8, 9], 30], ni: [[1, 2, 3], [1, 1, 1, 1, 2], 5] } }; eq.deepEqual(K.baris(k), ['2026-09-30', 9, 5, 2, 1, '2026-09-30', 30, 30, 5, 3, 1]); eq.deepEqual(K.baris({ ...k, fx: 2 }).slice(1, 5), [18, 10, 4, 2]);
  eq.deepEqual(K.baris({ ...k, q: k.q.slice(1), d: { rev: [k.d.rev[0], k.d.rev[1].slice(1), 30], ni: [k.d.ni[0], k.d.ni[1].slice(1), 5] } }).slice(0, 5), [null, null, null, null, null]); eq.deepEqual(K.baris({ ...k, h: undefined, d: { ni: [[5, 2, 3], [null, null, null, null, null], null] } }), [null, null, null, null, null, '2025-12-31', null, null, 3, 2, 0]); eq.equal(K.baris({ ...k, fx: undefined }), null);
});
