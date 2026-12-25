const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), P = require('../pipeline/korelasi.cjs'), C = require('../site/cekbeli-hitung.js');
const acak = (z) => () => (z = (z * 48271) % 2147483647) / 2147483647 - .5, T0 = Date.parse('2025-01-06T02:00:00Z') / 1000, dekat = (a, b, e = 1e-9) => eq.ok(Math.abs(a - b) <= e, `${a} harus ${b}`);
// Deret harga dari return; v: volume per hari
const seri = (r, v = () => 1000) => { const c = [1000]; for (const x of r) c.push(c.at(-1) * (1 + x)); return { t: c.map((_, i) => T0 + i * 86400), c, v: c.map((_, i) => v(i)) }; };
const deret = (z, n = 260) => { const f = acak(z); return Array.from({ length: n }, () => f() * .04); };

test('korelasi cocok dengan hitungan tangan, hari yang kosong di salah satu tidak ikut', () => {
  dekat(P.kor([1, 2, 3, 4], [2, 1, 4, 3], 4), .6); dekat(P.kor([1, 2, 3], [-2, -4, -6], 3), -1); dekat(P.kor([1, 2, null, 3, 4], [2, 1, 99, 4, 3], 4), .6); eq.equal(P.kor([1, 2, null], [1, 2, 3], 3), null); eq.equal(P.kor([1, 1, 1], [1, 2, 3], 3), null);
});
test('susun: urut kode, segitiga atas, dan terbaca sama di HP', () => {
  const a = deret(7), b = deret(11), h = { ZZ: seri(a), AA: seri(b), MM: seri(a.map((x, i) => x * .5 + b[i] * .5)), NN: seri(a.map((x) => -x)) }, o = P.susun(h, ['ZZ', 'AA', 'MM', 'NN']); eq.deepEqual(o.k, ['AA', 'MM', 'NN', 'ZZ']); eq.equal(o.r.length, 6); eq.equal(o.w, 250); eq.equal(o.h, new Date((T0 + 260 * 86400) * 1000).toISOString().slice(0, 10));
  const K = { v: 1, id: o }; eq.ok(C.korUtuh(K)); eq.equal(C.korelasi(K, 'ZZ', 'NN').r, -1); const r = P.panel(h, ['ZZ', 'MM']).r; dekat(C.korelasi(K, 'MM', 'ZZ').r, P.kor(r.ZZ, r.MM, 200), .005); eq.ok(C.korelasi(K, 'MM', 'ZZ').r > .5); eq.ok(Math.abs(C.korelasi(K, 'AA', 'ZZ').r) < .2);
});
test('hari tanpa transaksi bukan return nol: hari itu dan hari sesudahnya kosong', () => { const a = deret(3), r = P.panel({ A: seri(a), B: seri(a, (i) => (i === 200 ? 0 : 1000)) }, ['A', 'B']).r; eq.equal(r.B.filter((x) => x == null).length, 2); eq.ok(r.A.every((x) => x != null)); });
test('saham yang jarang ditransaksikan, macet di satu harga, atau baru tercatat dilewati', () => {
  const a = deret(5), baru = seri(deret(6)); for (const k of ['t', 'c', 'v']) baru[k] = baru[k].slice(150); const h = { A: seri(a), B: seri(deret(9)), JARANG: seri(deret(4), (i) => (i % 4 ? 1000 : 0)), MACET: seri(a.map((x, i) => (i % 3 ? 0 : x))), BARU: baru, RUSAK: { t: 1 } }; eq.deepEqual(P.susun(h, [...Object.keys(h), 'TIDAKADA']).k, ['A', 'B']);
});
test('hari bersamanya kurang: pasangan itu null, pasangan lain tetap ada', () => { const h = { A: seri(deret(5), (i) => (i > 20 && i < 60 ? 0 : 1)), B: seri(deret(6), (i) => (i > 100 && i < 140 ? 0 : 1)), D: seri(deret(8)) }, o = P.susun(h, ['A', 'B', 'D']); eq.deepEqual(o.k, ['A', 'B', 'D']); eq.equal(o.r[0], null); eq.ok(o.r[1] != null && o.r[2] != null); });
test('riwayat terlalu pendek: gagal, bukan angka dari sampel kecil', () => eq.throws(() => P.susun({ A: seri(deret(5, 100)), B: seri(deret(6, 100)) }, ['A', 'B']), /kurang/));
test('langkah pipeline: menulis satu berkas, gagal memakai yang lama, tanpa yang lama tidak menulis apa pun', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kor-')), f = (...x) => path.join(d, ...x), jalan = (c, s, o = 'out') => { const r = spawnSync(process.execPath, [path.join(__dirname, '../pipeline/korelasi.cjs'), '--out', f(o), '--cache', f(c), '--simpan', f(s)], { encoding: 'utf8' }); eq.equal(r.status, 0, r.stderr); return r.stdout; };
  try {
    for (const x of ['out', 'out2', 'cache', 'kosong', 'simpan']) fs.mkdirSync(f(x)); const kode = Array.from({ length: 70 }, (_, i) => 'S' + String(i).padStart(3, '0')), L = JSON.stringify({ stocks: kode.map((s) => ({ s, mk: 'id' })) }); fs.writeFileSync(f('out', 'latest.json'), L); fs.writeFileSync(f('out2', 'latest.json'), L);
    fs.writeFileSync(f('cache', 'harga5.json'), JSON.stringify(Object.fromEntries(kode.map((s, i) => { const x = seri(deret(i + 2)); return [s + '.JK', { ...x, o: x.c, h: x.c, l: x.c }]; })))); jalan('cache', 'simpan'); const j = fs.readFileSync(f('out', 'kor.json'), 'utf8'); eq.ok(C.korUtuh(JSON.parse(j))); eq.equal(JSON.parse(j).id.k.length, 70);
    fs.rmSync(f('out', 'kor.json')); eq.match(jalan('kosong', 'simpan'), /berkas sebelumnya/); eq.equal(fs.readFileSync(f('out', 'kor.json'), 'utf8'), j); jalan('kosong', 'kosong', 'out2'); eq.ok(!fs.existsSync(f('out2', 'kor.json')));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
test('langkahnya ada di jadwal sesudah putar.cjs, boleh gagal, dan dibatasi satu menit', () => { const y = fs.readFileSync(path.join(__dirname, '../.github/workflows/update.yml'), 'utf8'), i = y.indexOf('node pipeline/korelasi.cjs'); eq.ok(i > y.indexOf('node pipeline/putar.cjs')); eq.match(y.slice(i), /^node pipeline\/korelasi\.cjs\n\s+continue-on-error: true\n\s+timeout-minutes: 1\n/); });
