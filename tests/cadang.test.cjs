const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), C = require('../site/cadang.js');
const A = { tx: [{ s: 'BBRI', j: 'beli', t: '2026-12-01', q: 1000, h: 3240 }, { s: 'BBRI', j: 'beli', t: '2026-12-01', q: 1000, h: 3240 }] }, W = { tx: [{ t: 1, s: 'ASII', a: 'beli', q: 300, v: 1500000, g: 0 }] }, tgl = () => '12 Des';

test('belum pernah, lengkap, lalu bertambah', () => {
  eq.equal(C.kata(C.status(null, A, W), tgl), 'Belum pernah, 3 transaksi'); const c = { v: 1, at: 5, k: C.tanda(A, W) }; eq.equal(new Set(c.k).size, 3, 'transaksi kembar tidak melebur'); eq.equal(C.kata(C.status(c, A, W), tgl), 'Terakhir 12 Des, semua transaksi tersalin');
  eq.equal(C.kata(C.status(c, { tx: [...A.tx, { ...A.tx[0], h: 3300 }] }, W), tgl), 'Terakhir 12 Des, 1 transaksi belum tersalin'); eq.equal(C.status(c, { tx: [A.tx[0], { ...A.tx[1], q: 900 }] }, W).belum, 1, 'yang diubah dianggap belum tersalin');
});
test('catatan rusak dianggap belum pernah', () => { for (const c of [{}, { v: 1, at: 'x', k: [] }, { v: 1, at: 1, k: [1] }, 'x', { v: 2, at: 1, k: [] }]) eq.equal(C.status(c, A, W).at, 0); eq.deepEqual(C.status(null, undefined, undefined), { ada: 0, at: 0, belum: 0 }); });
test('dipulihkan di HP lain tetap dianggap tersalin', () => { const k = C.tanda(A, { tx: [{ t: 1, s: 'ASII', a: 'beli', q: 300 }] }); eq.deepEqual(k, C.tanda(JSON.parse(JSON.stringify(A)), { tx: [{ t: 1, s: 'ASII', a: 'beli', q: 300, v: 0, g: 0 }] })); });
test('riwayat nilai dari berkas: yang rusak dibuang', () => { eq.deepEqual(C.nilai([{ d: '2026-12-22', v: 2, i: 7 }, { d: '2026-12-21', v: 1, i: 7, x: '<b>' }, { d: '2026-99-99', v: 1, i: 1 }, { d: '2026-12-23', v: '3', i: 1 }, null]), [{ d: '2026-12-21', v: 1, i: 7 }, { d: '2026-12-22', v: 2, i: 7 }]); eq.deepEqual(C.nilai('x'), []); });
test('termuat di halaman dan simpanan offline', () => { const b = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'); eq.match(b('index.html'), /src="cadang\.js"/); eq.match(b('sw.js'), /'cadang\.js'/); });
