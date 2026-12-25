const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const H = require('../site/pilih-hitung.js'), K = require('../site/kalimat.js'), P = require('../pipeline/plain.cjs');
const X = (id, sec, one, rugi1) => ({ id, sec, one, rugi1 });

test('lot mengikuti batas yang paling ketat dan tidak pernah melewatinya', () => {
  eq.equal(H.lot(100, 10, 1000, Infinity), 10); eq.equal(H.lot(100, 10, 1000, 55), 5); eq.equal(H.lot(100, 10, 250, 1000), 2); eq.equal(H.lot(100, 10, Infinity, 55), 5); eq.equal(H.lot(100, 10, 99, 1000), 0); eq.equal(H.lot(100, 10, 1000, 9), 0);
  eq.equal(H.lot(100, 0, 1000, 50), 0, 'plan tanpa rugi berarti tidak valid'); eq.equal(H.lot(0, 1, 10, 10), 0); eq.equal(H.lot(100, 10, 1000, 30), 3, 'pas di batas tetap boleh');
});
test('risiko per saham maks. 2% dan total maks. 5% modal', () => { for (const [n, r] of [[1, 2e5], [2, 2e5], [3, 166666]]) { const j = H.jatah(1e7, n); eq.equal(j.uang, Math.floor(1e7 / n)); eq.equal(j.risiko, r); eq.ok(j.risiko * n <= 5e5); } });
test('pembagian lot: beda sektor, total dan sisa kas cocok, risiko di bawah batas', () => {
  const r = H.susun([X('A', 'x', 1e6, 5e4), X('B', 'x', 1e6, 5e4), X('C', 'y', 5e5, 6e4), X('D', 'z', 2e5, 1e4), X('E', 'w', 1e5, 1e3)], 1e7);
  eq.deepEqual(r.l.map((x) => [x.id, x.n, x.ikat]), [['A', 3, 'risiko'], ['C', 2, 'risiko'], ['D', 16, 'risiko']]); eq.equal(r.total, 3e6 + 1e6 + 32e5); eq.equal(r.sisa, 1e7 - r.total); eq.ok(r.l.reduce((a, x) => a + x.n * x.rugi1, 0) <= 5e5);
  eq.equal(H.susun([X('A', 'x', 1e6, 1e3)], 3e6).l[0].ikat, 'uang');
});
test('yang tidak cukup 1 lot dilewati, lalu modal dibagi ulang', () => {
  eq.deepEqual(H.susun([X('A', 'x', 9e5, 1e4), X('B', 'y', 1e5, 1e3), X('C', 'z', 1e5, 1e3), X('D', 'w', 1e5, 1e3)], 1e6).l.map((x) => x.id), ['B', 'C', 'D']);
  const r = H.susun([X('A', 'x', 4e5, 1e4), X('B', 'y', 1e5, 1e3)], 1e6); eq.deepEqual(r.l.map((x) => [x.id, x.n]), [['A', 1], ['B', 5]]); eq.equal(r.jatah.uang, 5e5);
  eq.deepEqual(H.susun([X('A', 'x', 1e6, 1e5)], 5e5).l, []); eq.deepEqual(H.susun([], 1e6).l, []); eq.equal(H.susun([], 1e6).sisa, 1e6);
});
test('lot di stock picker sama dengan Plan bila batas yang mengikat dibawa ke Plan', () => {
  let s = 7; const acak = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2000; i++) { const modal = Math.round(5e5 + acak() * 5e7), c = ['a', 'b', 'c', 'd'].map((x) => { const one = 5e3 + acak() * 3e6; return X(x, x, one, one * (.02 + acak() * .2)); }), r = H.susun(c, modal); for (const x of r.l) eq.equal(x.ikat === 'risiko' ? H.lot(x.one, x.rugi1, Infinity, r.jatah.risiko) : Math.floor(r.jatah.uang / x.one + 1e-9), x.n); eq.ok(r.total <= modal + 1e-6); }
});

const D = (dv, div = 6, o = {}) => ({ s: 'AAAA', n: 'Contoh', mk: 'id', sec: 'Energi', day: '2026-12-23', v: 'pantau', sc: 60, f: { div }, x: {}, rep: {}, dv, ...o });
test('dividen rutin: dibayar 12 bulan terakhir dan setahun sebelumnya', () => {
  eq.equal(H.dividen(D([['2026-05-08', 85], ['2025-04-28', 85]])).rutin, true); eq.equal(H.dividen(D([['2026-09-16', 30], ['2026-06-12', 40]])).rutin, false, 'dua kali dalam setahun bukan dua tahun'); eq.equal(H.dividen(D([['2025-05-08', 85]])).rutin, false); eq.equal(H.dividen(D([['2025-06-08', 85], ['2024-06-01', 80]])).rutin, false, 'setahun terakhir tidak membayar');
  eq.equal(H.dividen(D([['2026-01-02', 85], ['2025-01-05', 85]], 6, { day: '2027-01-10' })).rutin, true, 'jadwal yang mundur beberapa hari tetap rutin'); eq.deepEqual(H.dividen(D(undefined, null)), { rutin: false, spesial: false });
});
test('dividen spesial: yield di atas 15% atau satu pembayaran lebih dari 2x median', () => {
  eq.equal(H.dividen(D([['2026-04-16', 80], ['2025-04-17', 79]], 20)).spesial, true); eq.equal(H.dividen(D([['2026-04-16', 80], ['2025-04-17', 79]], 15)).spesial, false); eq.equal(H.dividen(D([['2026-11-13', 20], ['2026-05-20', 50], ['2025-11-06', 20], ['2025-05-27', 20]])).spesial, true);
  eq.equal(H.dividen(D([['2026-11-13', 20], ['2026-05-20', 20], ['2025-11-06', 20], ['2025-05-27', 50]])).spesial, false, 'pembayaran besar di luar 12 bulan tidak menaikkan yield sekarang');
});
test('urutan dividen: rutin, belum rutin, spesial, lalu Hindari', () => {
  const r2 = [['2026-05-08', 85], ['2025-04-28', 85]], l = [D(r2, 9, { s: 'HIND', v: 'hindari' }), D(r2, 30, { s: 'SPES' }), D([['2026-05-08', 85]], 12, { s: 'BARU' }), D(r2, 5, { s: 'RUT5' }), D(r2, 7, { s: 'RUT7' })];
  eq.deepEqual([...l].sort(H.urutDividen).map((x) => x.s), ['RUT7', 'RUT5', 'BARU', 'SPES', 'HIND']);
  const h = K.jalan('dividen di atas 4%', { stocks: l, mk: 'id' }); eq.deepEqual(h.l.map((x) => x.s), ['RUT7', 'RUT5', 'BARU', 'SPES', 'HIND']); eq.match(h.ket(l[1]), /termasuk dividen spesial/); eq.doesNotMatch(h.ket(l[3]), /spesial/);
});

test('kode alasan: data lama tanpa kd dibaca dari kalimatnya', () => {
  for (const [no, k, o] of [['Downtrend.', 'downtrend'], ['Skor 57, minimum 68 (pasar bearish). Komponen terlemah: tren.', 'skor'], ['Risk/reward 1 : 0,8, minimum 1 : 2.', 'rr'], ['Belum ada setup teknikal, level entry belum tersedia.', 'setup'], ['Volatilitas tinggi. Risiko drawdown besar.', 'atr', { v: 'hindari' }], ['Tidak diperdagangkan (suspensi).', 'suspensi', { old: true }], ['kalimat baru', 'lain'], [undefined, 'lain']]) eq.equal(H.kode({ v: 'pantau', no, ...o }), k);
  eq.equal(H.kode({ v: 'pantau', no: 'Downtrend.', kd: 'rr' }), 'rr', 'kd mengalahkan kalimat'); eq.equal(H.kode({ v: 'pantau', kd: 'asing', no: 'Downtrend.' }), 'downtrend', 'kode tidak dikenal memakai cadangan'); eq.equal(H.kode({ v: 'pantau', wait: 'turun' }), 'turun'); eq.equal(H.kode({ v: 'menarik' }), '');
});
test('angka risk/reward yang gagal tidak dibulatkan menjadi sama dengan minimumnya', () => { eq.equal(H.angkaRR(1.97, 2), 1.9); eq.equal(H.angkaRR(.84, 2), .8); eq.equal(H.angkaRR(1.29, 1.3), 1.2); eq.equal(H.angkaRR(2.04, 2), 2); });
test('pipeline menulis kode alasan yang sama dengan cadangannya, dan layar mengenal semuanya', () => {
  const kena = new Set(); for (const a of [['--seed', '7'], ['--seed', '2', '--tilt', '0.25']]) {
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'yh-')), 'data'); execFileSync('node', [path.join(__dirname, '../pipeline/build.cjs'), '--demo', '--kini', process.env.KINI || '2026-12-23T10:00:00Z', '--out', out, ...a]); const d = JSON.parse(fs.readFileSync(path.join(out, 'latest.json')));
    for (const s of d.stocks) { eq.equal(!!s.kd, s.v !== 'menarik', s.s); if (!s.kd) continue; kena.add(s.kd); if (s.wait) eq.equal(s.kd, s.wait); else { eq.ok(H.SEBAB[s.kd], s.kd); eq.equal(H.kode({ ...s, kd: undefined }), s.kd, s.no); } eq.equal(s.v === 'hindari', ['atr', 'rugi', 'utang', 'goreng', 'fca'].includes(s.kd) || (s.kd === 'suspensi' && s.v === 'hindari'), s.s); }
  } eq.ok(kena.size >= 6, [...kena].join());
});
test('kode alasan pipeline untuk tiap ciri berbahaya', () => { const S = (f, o) => ({ sector: 'Energi', plan: { bias: 1, invalid: 90, targets: [130], entry: [98, 101] }, f: { close: 100, atrPct: 3, medValue20: 5e9, qualityScore: 60, ...f }, ...o }), k = (s) => P.sebab(s, 70, 1.3, { minScore: 0 }, { arah: 50 }, { v: 'x' })[0]; eq.equal(k(S({ atrPct: 7 })), 'atr'); eq.equal(k(S({ roe: -1 })), 'rugi'); eq.equal(k(S({ der: 300 })), 'utang'); eq.equal(k(S({ ppk: 1 })), 'fca'); eq.equal(k(S({ medValue20: 1e8 })), 'likuid'); eq.equal(P.whyNot(S({}), 70, 1.3, { minScore: 0 }, {}, { v: 'menarik' }), null); });
