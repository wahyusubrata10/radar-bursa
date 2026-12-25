const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = require('../site/asli-hitung.js'), D = require('../site/dividen-hitung.js');
const hari = '2026-12-23', beli = (id, s, t, q, h) => ({ id, s, a: 'beli', t, q, h });
const B = (d, extra = {}) => ({ hari, saham: { AAAA: { s: 'AAAA', p: 1000 }, BBBB: { s: 'BBBB', p: 500 }, CCCC: { s: 'CCCC', p: 100 }, ...extra }, riwayat: { sampai: hari, ihsg: [], d }, ihsg: 1 });
const jalan = (tx, b, sp) => { const j = { v: 1, banding: null, tx }; return D.ringkas(A.hitung(j, b).l, (s) => A.faktaDari(b, s), hari, sp); };

test('tanggal setahun dan bulan', () => { assert.equal(D.setahun('2024-02-29'), '2025-02-28'); assert.equal(D.setahun('2024-02-29', -1), '2023-02-28'); assert.equal(D.setahun(hari, -1), '2025-12-23'); assert.equal(D.tambahBulan('2026-12', 1), '2027-01'); assert.equal(D.tambahBulan('2026-01', -1), '2025-12'); assert.equal(D.tambahBulan('2026-12', -11), '2026-01'); });
test('estimasi: ex-date 12 bulan terakhir diulang tahun depan, net pajak 10%', () => {
  const e = D.estimasi({ pecah: [], dv: [['2025-12-23', 9], ['2025-12-24', 10], ['2026-06-10', 50]] }, 1000, hari);
  assert.deepEqual(e.map((x) => [x.t, x.b, x.dari]), [['2026-12-24', 9000, '2025-12-24'], ['2027-06-10', 45000, '2026-06-10']]);
  // Batas akhir: ex-date hari ini ikut, dan menggantikan ex-date 24 Des tahun lalu yang maju sehari
  assert.deepEqual(D.estimasi({ pecah: [], dv: [['2025-12-24', 10], ['2026-06-10', 50], ['2026-12-23', 5]] }, 1000, hari).map((x) => [x.t, x.b, x.dari]), [['2027-06-10', 45000, '2026-06-10'], ['2027-12-23', 4500, '2026-12-23']]);
  assert.deepEqual(D.estimasi({ pecah: [], dv: [['2026-06-10', 50]] }, 0, hari), []);
});
test('estimasi: stock split sesudah ex-date membagi dividen per lembar', () => { const e = D.estimasi({ pecah: [['2026-08-01', 5, 1]], dv: [['2026-06-10', 50], ['2026-09-01', 4]] }, 500, hari); assert.deepEqual(e.map((x) => [x.rp, x.b]), [[10, 4500], [4, 1800]]); });
test('diterima sama dengan hitungan portofolio riil, perkiraan memakai lembar yang masih dipegang', () => {
  const b = B({ AAAA: { v: [['2025-06-10', 30], ['2026-06-10', 50]] }, BBBB: { v: [['2026-03-10', 20]] } }), tx = [beli('aaaa1', 'AAAA', '2025-01-10', 1000, 90000), { ...beli('aaaa2', 'AAAA', '2026-07-01', 400, 100000), a: 'jual' }, beli('bbbb1', 'BBBB', '2026-05-01', 200, 50000), beli('cccc1', 'CCCC', '2026-05-01', 100, 10000)], r = jalan(tx, b), h = A.hitung({ v: 1, banding: null, tx }, b);
  assert.equal(r.terima, h.t.dividen); assert.equal(r.terima, 27000 + 45000); assert.equal(r.setahun, 45000); assert.equal(r.kira, 600 * 50 * .9 + 200 * 20 * .9); assert.ok(Math.abs(r.yoc - (r.kira / h.t.modal) * 100) < 1e-9);
  assert.equal(r.bulan.length, 24); assert.equal(r.bulan[r.kini].b, '2026-12'); assert.equal(r.bulan.reduce((a, m) => a + m.nyata, 0), 45000); assert.equal(r.bulan.reduce((a, m) => a + m.kira, 0), r.kira); assert.equal(r.bulan.find((m) => m.b === '2027-03').kira, 3600);
  assert.deepEqual(r.saham.map((x) => [x.s, x.lanjut]), [['AAAA', '2027-06-10'], ['BBBB', '2027-03-10'], ['CCCC', null]]);
});
test('posisi yang sudah ditutup: dividen lamanya tetap dihitung, tanpa perkiraan', () => { const b = B({ AAAA: { v: [['2026-06-10', 50]] } }), r = jalan([beli('aaaa1', 'AAAA', '2026-01-10', 100, 90000), { ...beli('aaaa2', 'AAAA', '2026-07-01', 100, 90000), a: 'jual' }], b); assert.equal(r.terima, 4500); assert.equal(r.kira, 0); assert.equal(r.yoc, null); assert.equal(r.saham[0].yoc, null); });
test('dividen spesial hanya ditandai bila ikut diperkirakan', () => { const b = B({ AAAA: { v: [['2026-06-10', 50]] } }), r = jalan([beli('aaaa1', 'AAAA', '2026-01-10', 100, 90000), beli('cccc1', 'CCCC', '2026-01-10', 100, 9000)], b, () => true); assert.deepEqual(r.saham.map((x) => x.spesial), [true, false]); });

// Hari bursa buatan: tiap hari satu lilin, ex-date di indeks tertentu
const deret = (n, ex, turun, balik) => { const t = Array.from({ length: n }, (_, i) => 20000 + i), c = Array(n).fill(1000); for (const i of ex) for (let j = i; j < i + balik && j < n; j++) c[j] = 1000 - turun; return { t, c }; }, tg = (i) => D.iso((20000 + i) * 864e5);
test('ex-date: rasio penurunan dan hari pulih', () => {
  const ex = [50, 150, 250, 350], { t, c } = deret(500, ex, 30, 12), r = D.exdate(t, c, ex.map((i) => [tg(i), 40]));
  assert.ok(r.cukup); assert.equal(r.n, 4); assert.equal(r.yield, 4); assert.ok(Math.abs(r.turun - 3) < 1e-9); assert.ok(Math.abs(r.rasio - .75) < 1e-9); assert.equal(r.pulih, 13); assert.equal(r.belum, 0); assert.equal(r.jejak.length, D.AWAL + 1 + D.LAMA); assert.equal(r.jejak[D.AWAL], 0); assert.ok(Math.abs(r.jejak[D.AWAL + 1] + 3) < 1e-9);
});
test('ex-date: yang belum kembali tetap dihitung, mediannya boleh lebih dari 60 hari', () => { const ex = [50, 150, 250, 350], { t, c } = deret(500, ex, 30, 80), r = D.exdate(t, c, ex.map((i) => [tg(i), 40])); assert.equal(r.belum, 4); assert.equal(r.pulih, null); });
test('ex-date: sampel kurang, dividen kecil, dan ex-date yang terlalu baru', () => {
  const ex = [50, 150, 250, 480], { t, c } = deret(500, ex, 30, 5), r = D.exdate(t, c, [...ex.map((i) => [tg(i), 40]), [tg(300), 5], ['2010-01-01', 50]]); assert.equal(r.cukup, false); assert.equal(r.n, 3); assert.deepEqual(r.lewat, { kecil: 1, baru: 1, luar: 1 });
});
test('ex-date: dividen disesuaikan dengan stock split dan saham baru sesudahnya', () => { const { t, c } = deret(200, [50], 30, 5), r = D.exdate(t, c, [[tg(50), 400]], [[tg(100), 5, 1]], [[tg(120), .5]]); assert.equal(r.l[0].yield, 4); const z = D.exdate(t, c, [[tg(50), 40]], [[tg(50), 5, 1]]); assert.equal(z.l[0].yield, 4); });
test('ex-date jatuh di hari tanpa transaksi: memakai hari bursa berikutnya', () => { const { t, c } = deret(200, [50], 30, 5); t.splice(50, 1); c.splice(50, 1); const r = D.exdate(t, c, [[tg(50), 40]]); assert.equal(r.n, 1); assert.ok(Math.abs(r.l[0].turun - 3) < 1e-9); });
const f = path.join(__dirname, '../site/data');
test('data sungguhan: yield dan rasio masuk akal di semua saham', { skip: !fs.existsSync(path.join(f, 'asli.json')) || !fs.existsSync(path.join(f, 'l')) }, () => {
  const J = JSON.parse(fs.readFileSync(path.join(f, 'asli.json'))), ras = []; let cukup = 0; for (const s of Object.keys(J.d)) { let h; try { h = JSON.parse(fs.readFileSync(path.join(f, 'l', s + '.json'))); } catch (e) { continue; } let d = h.t0; const t = [d, ...h.dt.map((x) => (d += x))], r = D.exdate(t, h.c.map((x) => x / (h.q || 1)), A.fakta(J.d[s], J.sampai, null, J.sampai).dv, J.d[s].p, J.d[s].r); if (r.cukup) { cukup++; ras.push(r.rasio); } }
  assert.ok(cukup > 50, String(cukup)); const m = D.tengah(ras); assert.ok(m > .3 && m < 1.5, String(m)); console.log('saham cukup sampel', cukup, 'rasio tengah', m.toFixed(2));
});
test('ex-date yang maju tidak dihitung dua kali, pembayar kuartalan dan bulanan tetap utuh', () => {
  const D = require('../site/dividen-hitung.js'), t = (l) => D.tanpaDobel(l.map((d) => [d, 1])).map((x) => x[0]);
  assert.deepEqual(t(['2025-12-30', '2026-04-20', '2026-12-09']), ['2026-04-20', '2026-12-09']);
  assert.deepEqual(t(['2026-02-10', '2026-05-10', '2026-08-10', '2026-11-10']).length, 4);
  assert.deepEqual(t(['2026-04-20', '2026-12-09']).length, 2); assert.equal(D.tanpaDobel([]).length, 0);
  const bulanan = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, i, 15)).toISOString().slice(0, 10)); assert.equal(t(bulanan).length, 12);
});
