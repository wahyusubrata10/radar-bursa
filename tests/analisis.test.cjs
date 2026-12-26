'use strict';
const test = require('node:test'), eq = require('node:assert/strict'), H = require('../site/analisis-hitung.js');
const S = (o = {}) => ({ s: 'AAAA', mk: 'id', sec: 'Kesehatan', p: 1000, d: 1, val: 5e10, day: '2026-12-23', hi: 1100, f: { pe: 8, pb: 1.5, nm: 10, mc: 1e13 }, x: { d5: 2, d2: 5, rs: 80, at: 2, ri: 55, ak: 0, ds: 0 }, dv: [], ...o });
const A = (o = {}) => ({ perS: [1, 8, 12], roe: [1, 20, 15], roeS: [1, 20, 10], nmS: [1, 10, 8], nmL: [1, 10, 9.5], kas: [1, 1.3, 1], der: [1, 40, 100], derL: [1, 40, 45], cr: [1, 2, 1], icr: [1, 9, 3], fcf: [1, 100, 0], labaY: [1, 25, 5], revY: [1, 10, 5], laba3: [1, 12, 5], rev3: [1, 8, 5], yld: [1, 5, 4], rutin: [1, 3, 3], dps: [1, 10, 0], pay: [1, 45, 80], tutup: [1, 1.5, 1], ...o });
const K = (o = {}) => ({ v: 1, cur: 'IDR', y: ['2024-12-31', '2025-12-31'], q: ['2026-09-30'], h: '2026-09-30', d: { ni: [[80, 100], [30], 120], cash: [[1, 50000], [60000], 60000], debt: [[1, 20000], [20000], 20000], eq: [[1, 90000], [95000], 95000], ...o } });
const X = (o = {}) => ({ s: S(o.s), a: o.a === null ? null : A(o.a), k: o.k === null ? null : K(o.k), band: o.band === undefined ? { pe: { m: 12, sd: .3 }, pb: null } : o.band, lapor: o.lapor || null, berita: o.berita || null }), kk = (l) => l.map((x) => x.k);
test('saham sehat: semua pendukung muncul dengan angkanya, tanpa risiko', () => {
  const { bull, bear } = H.kasus(X()); eq.deepEqual(new Set(kk(bull)), new Set(['val', 'tumbuh', 'roe', 'net', 'div', 'tren', 'kas'])); eq.deepEqual(bear, []); eq.equal(bull.find((b) => b.k === 'val').d, 'PER 8x, 33% di bawah rata-rata 3 tahun (12x). Median sektor 12x.'); eq.equal(bull.find((b) => b.k === 'net').d, 'Kas Rp60 miliar, utang berbunga Rp20 miliar.'); eq.ok(bull.every((b, i) => !i || bull[i - 1].w >= b.w));
  eq.deepEqual(H.ringkas(X()), { t: 'Fundamental kuat, valuasi di bawah rata-rata 3 tahun, tren harga naik.', i: 'Profil value dan tren harga sudah naik.', m: 1, v: -1, tr: 1 });
});
test('rugi: tidak disebut murah, tidak disebut kuat, dan laba negatif paling atas', () => {
  const x = X({ s: { f: { pb: 1, nm: -5, mc: 1e13 } }, a: { labaY: [0, null, 5, null, '!rugi'], roe: [0, -5, 15], roeS: [0, -5, 10], perS: [0, null, 12, null, '!rugi'], pbvS: [1, 1, 3], pay: [0, null, 80, null, '!rugi'] }, k: { ni: [[80, -10], [-30], -120] } }), { bull, bear } = H.kasus(x); eq.equal(bear[0].k, 'laba'); eq.equal(bear[0].d, 'Rugi bersih Rp120 juta dalam 12 bulan terakhir.'); eq.ok(!kk(bull).includes('val')); eq.notEqual(H.ringkas(x).m, 1); eq.match(H.ringkas(x).i, /^Laba 12 bulan negatif/); eq.equal(H.jawab(x, 'tumbuh').j, 'Masih rugi'); eq.equal(H.jawab(x, 'dividen').j, 'Tidak tertutup laba');
});
test('red flag laporan masuk bear case sekali saja, tidak dobel dengan kriterianya', () => {
  const l = [['kas', 1, 'Kualitas laba', 'Arus kas 20% dari laba.'], ['laba', 1, 'Tren laba', 'Turun.'], ['saham', 0, 'Dilusi saham', 'Normal.']], x = X({ a: { kas: [0, .2, 1], labaY: [0, -30, 5] }, lapor: l }), b = kk(H.kasus(x).bear); eq.ok(b.includes('l-kas') && !b.includes('kas')); eq.ok(b.includes('laba') && !b.includes('l-laba') && !b.includes('l-saham')); eq.notEqual(H.ringkas(x).m, 1, 'dua red flag tidak disebut kuat');
});
test('laba dari luar usaha tidak menjadi bull case, laba pulih dan data tipis disebut apa adanya', () => {
  const l = [['luar', 1, 'Laba non-operasional', 'Rp4,7 triliun dari operasi yang dihentikan.']], b = H.kasus(X({ lapor: l, k: { ni: [[80, 100], [30], 120] } })); eq.ok(!['val', 'roe', 'margin', 'tumbuh'].some((k) => kk(b.bull).includes(k)), kk(b.bull).join()); eq.ok(kk(b.bear).includes('l-luar')); eq.notEqual(H.ringkas(X({ lapor: l })).m, 1); eq.match(H.jawab(X({ lapor: l }), 'valuasi').j, /terdistorsi/); eq.doesNotMatch(H.jawab(X({ lapor: l }), 'valuasi').l.join(' '), /di bawah rata-rata/);
  eq.equal(H.kasus(X({ a: { labaY: [1, 60, 5], laba3: [0, -43, 5] } })).bull.find((o) => o.k === 'tumbuh').t, 'Laba pulih dari basis rendah'); eq.equal(H.ringkas({ ...X({ a: null, k: null, band: null }), s: S({ f: {} }) }).i, 'Data belum cukup untuk disimpulkan.'); eq.ok(kk(H.kasus(X({ s: { f: { pe: 24, pb: 1, nm: 10 } }, band: { pe: { m: 30, sd: .3 }, pb: null } })).bear).includes('premi')); eq.equal(H.topik('kenapa laba turun'), 'tumbuh');
});
test('data bolong: tidak pernah memunculkan NaN atau undefined', () => {
  const kosong = { s: { s: 'B', mk: 'id', sec: 'Energi', p: 50, f: {}, x: {}, day: '2026-12-23' }, a: null, k: null, band: null, lapor: null, berita: null }; for (const x of [kosong, X({ a: null, k: null, band: null }), X({ s: { old: 1 } }), X({ s: { x: {} } })]) { const t = JSON.stringify([H.kasus(x), H.ringkas(x), H.pantau(x, '2026-12-26'), ...Object.keys(H.TOPIK).map((k) => H.jawab(x, k))]); eq.doesNotMatch(t, /NaN|undefined|Infinity/); } eq.equal(H.ringkas(kosong), null); eq.equal(H.jawab(kosong, 'valuasi'), null);
});
test('laporan berikutnya: batas BEI, tahunan 3 bulan, kuartal 1 bulan, tahun buku bukan Desember', () => {
  eq.deepEqual(H.laporanBerikut(K(), '2026-12-26'), { akhir: '2026-12-31', batas: '2027-03-31', tahunan: true, n: 'Laporan tahunan 2026' }); eq.equal(H.laporanBerikut({ ...K(), h: '2025-12-31' }, '2026-04-10').batas, '2026-04-30'); eq.equal(H.laporanBerikut({ ...K(), h: '2025-12-31' }, '2026-05-02').n, 'Laporan Q2 2026', 'yang batasnya lewat dilompati'); eq.equal(H.laporanBerikut({ ...K(), y: ['2026-03-31'], h: '2026-09-30' }, '2026-12-26').batas, '2027-01-31'); eq.equal(H.laporanBerikut(null, '2026-12-26'), null);
});
test('pertanyaan bebas dibaca ke topik yang tepat', () => {
  for (const [t, k] of [['apakah dividennya aman', 'dividen'], ['Dividen aman gak?', 'dividen'], ['utangnya besar?', 'utang'], ['hutang', 'utang'], ['mahal atau murah', 'valuasi'], ['harga wajar berapa', 'valuasi'], ['kenapa turun hari ini?', 'gerak'], ['laba tumbuh?', 'tumbuh'], ['labanya naik?', 'tumbuh'], ['kapan entry', 'tren'], ['apa risikonya', 'risiko'], ['valuasinya gimana', 'valuasi'], ['arus kas', 'kas'], ['cuaca besok', null]]) eq.equal(H.topik(t), k, t);
});
test('topik dengan ejaan sehari-hari', () => { for (const [t, k] of [['resikonya apa', 'risiko'], ['stoploss di mana', 'tren'], ['turunnya karena apa', 'gerak'], ['cum date kapan', 'dividen']]) eq.equal(H.topik(t), k, t); });
test('skor fundamental menjadi alasan hanya di ujungnya', () => {
  const u = (f, s = {}) => { const x = X({ s, a: { labaY: [1, 5, 5] } }); x.k.f = f; const { bull, bear } = H.kasus(x); return [kk(bull).includes('fscore'), kk(bear).includes('fscore'), kk(bear).includes('zscore')]; };
  eq.deepEqual(u({ F: 8, n: 9, z: 3 }), [true, false, false]); eq.deepEqual(u({ F: 8, n: 9, z: 3, rugi: 1 }), [false, false, false], 'membaik tetapi masih rugi'); eq.deepEqual(u({ F: 5, n: 9, z: 1.1 }), [false, false, false]); eq.deepEqual(u({ F: 3, n: 9, z: -1 }), [false, true, true]); eq.deepEqual(u({ F: 3, n: 9, z: -1 }, { mk: 'us' }), [false, true, false]); eq.deepEqual(u(undefined), [false, false, false]);
});
test('F-Score tidak bertentangan dengan laba 12 bulan terakhir', () => {
  const u = (F, ly) => { const x = X({ a: { labaY: [ly > 0 ? 1 : 0, ly, 5] } }); x.k.f = { t: '2025-12-31', F, n: 9, z: 3 }; const r = H.kasus(x); return [...r.bull, ...r.bear].find((b) => b.k === 'fscore')?.d; };
  eq.equal(u(8, 5), 'Piotroski F-Score 8 dari 9 tahun buku 2025.'); eq.equal(u(8, -10), undefined); eq.equal(u(3, -10), 'Piotroski F-Score 3 dari 9 tahun buku 2025.'); eq.equal(u(3, 10), undefined);
});
