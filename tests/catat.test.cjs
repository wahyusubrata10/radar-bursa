// Tempel transaksi: yang tertulis harus terbaca tepat, yang meragukan harus ditandai
const test = require('node:test'), eq = require('node:assert/strict'), C = require('../site/catat-hitung.js');
const O = { kode: new Set(['BBCA', 'TLKM', 'BELI', 'GOTO', 'ANTM']), hari: '2026-12-26', bawaan: '2026-12-23', satuan: 'lot', harga: (s) => ({ BBCA: 9000, GOTO: 60 })[s] || 0 }, b = (t, o = {}) => { const x = C.baca(t, { ...O, ...o }).l[0]; return x.salah || [x.a, x.s, x.t, x.q, x.h / 100]; };
test('angka Indonesia dan Inggris', () => { for (const [t, n] of [['9.275', 9275], ['9,275', 9275], ['9275', 9275], ['9275.50', 9275.5], ['9,275.00', 9275], ['1.234.567,5', 1234567.5], ['1.250', 1250], ['12,5', 12.5], ['1.2.3', null], ['12,34,567', null], ['abc', null]]) eq.equal(C.angka(t), n, t); });
test('kalimat bebas, urutan bebas', () => {
  const X = ['beli', 'BBCA', '2026-12-12', 1000, 9275];
  for (const t of ['beli BBCA 10 lot 9275 12 Des 2026', '12/12/2026 Buy BBCA 10 lot @9.275', 'BBCA beli 1.000 lembar harga Rp9.275 tgl 12-12-2026', '2026-12-12,BBCA,Buy,10,9275', '12 Dec 2026;BBCA.JK;B;10;9275;9275000', 'bbca\tbeli\t10\t9,275\t12/12/26', '2026-12-12 10:31:22 BUY BBCA 1000 9275 9,275,000', '"2026-12-12","BBCA","Buy","10","9,275"', 'beli bbca 10 lot di harga 9275 tanggal 12 desember', 'Pembelian BBCA, 10 lot, 9.275,00, 12.12.2026']) eq.deepEqual(b(t), X, t);
  eq.deepEqual(b('jual TLKM 5 2700 kemarin'), ['jual', 'TLKM', '2026-12-25', 500, 2700]); eq.deepEqual(b('beli BELI 1 lot 450'), ['beli', 'BELI', '2026-12-23', 100, 450]); eq.deepEqual(b('beli goto 100 lot 62 31 des'), ['beli', 'GOTO', '2025-12-31', 10000, 62], 'tanpa tahun: yang terakhir lewat');
});
test('jumlah tanpa satuan ditandai, dan mengikuti judul atau nilai totalnya', () => {
  const r = C.baca('beli BBCA 10 9275', O); eq.equal(r.kira, true); eq.equal(C.baca('beli BBCA 10 lot 9275', O).kira, false); eq.equal(C.baca('beli BBCA 1000 9275 9275000', O).kira, false); eq.equal(C.baca('beli BBCA 1000 9275 9275000', O).l[0].q, 1000);
  eq.equal(C.baca('Tanggal,Kode,Side,Shares,Price\n2026-12-12,BBCA,Buy,1000,9275', O).l[0].q, 1000); eq.equal(C.baca('Tanggal,Kode,Side,Lot,Price\n2026-12-12,BBCA,Buy,10,9275', { ...O, satuan: 'lembar' }).l[0].q, 1000); eq.equal(C.baca('Tanggal,Kode,Side,Shares,Price\n2026-12-12,BBCA,Buy,10,9275', { ...O, paksa: true }).l[0].q, 1000);
});
test('yang tidak lengkap ditolak dengan alasannya', () => {
  for (const [t, a] of [['beli ZZZZ 10 lot 100', /Kode/], ['BBCA 10 lot 9275', /beli atau jual/], ['beli BBCA 9275', /Harga|Jumlah/], ['beli BBCA 10 lot', /Harga/], ['beli BBCA 10 lot 9275 31/02/2026', /Tanggal/], ['beli BBCA 10 lot 9275 01/01/2027', /Tanggal/], ['beli BBCA 0 lot 9275', /Jumlah/]]) eq.match(String(b(t)), a, t);
  eq.equal(C.baca('beli BBCA 9275 lot 10', O).l[0].jauh, true, 'jumlah dan harga tertukar'); eq.equal(C.baca('beli BBCA 10 lot 9275', O).l[0].jauh, false); eq.equal(C.baca('', O).l.length, 0); eq.equal(C.baca('x1\n'.repeat(900), O).l.length, 500);
});
