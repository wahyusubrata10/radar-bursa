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
const P = { ...O, kode: new Set(['BBCA', 'BBRI', 'TLKM', 'BELI', 'GOTO', 'BUMI', 'BANK', 'BSDE', 'MARK', 'MAYA']), harga: (s) => ({ BBCA: 5950, BBRI: 2990, GOTO: 25, BUMI: 128, BANK: 190, BSDE: 700, MARK: 1000, MAYA: 200 })[s] || 0 };
test('order yang tidak jadi tidak pernah tercatat', () => {
  for (const x of ['Rejected', 'CANCELLED', 'canceled', 'Open', 'batal', 'Ditolak', 'pending', 'expired']) eq.match(String(b(`15/12/2026 BBRI BUY 100 lot 2.950 ${x}`, P)), /bukan transaksi/, x); for (const x of ['gak jadi beli', 'tidak jadi beli', 'belum jadi beli', 'rencana beli', 'target jual']) eq.match(String(b(`${x} BBCA 10 lot 5950`, P)), /bukan transaksi/, x);
  eq.deepEqual(b('15/12/2026 BBRI BUY 10 lot 2.990 Matched', P), ['beli', 'BBRI', '2026-12-15', 1000, 2990]); eq.match(String(C.baca('Tanggal,Kode,Aksi,Harga,Lot,Status\n15/12/2026,BBRI,Buy,2990,10,Open', P).l[0].salah), /open/);
});
test('dua transaksi dalam satu baris ditolak, bukan dibuang separuh', () => { for (const x of ['beli BBCA 10 lot 5950, BBRI 5 lot 2990', 'beli BBCA 10 lot 5950 jual 5 lot 6000', 'beli BBCA dan BBRI 10 lot 5950', 'BUY BBCA Order 10 lot Done 4 lot 5950']) eq.match(String(b(x, P)), /Lebih dari satu/, x); });
test('kolom dibaca dari judulnya; tanpa judul, urutan yang meragukan ditolak', () => {
  const k = (t, o) => C.baca(t, { ...P, ...o }).l.map((r) => r.salah || [r.a, r.s, r.t, r.q, r.h / 100]); eq.deepEqual(k('Tanggal,Kode,Aksi,Harga,Lot\n15/12/2026,GOTO,Buy,25,60\n15/12/2026,BUMI,Buy,128,150'), [['beli', 'GOTO', '2026-12-15', 6000, 25], ['beli', 'BUMI', '2026-12-15', 15000, 128]]);
  eq.deepEqual(k('Date;Stock Code;B/S;Net Amount;Price;Shares\n15/12/2026;BBCA;S;5950000;5950;-1000'), [['jual', 'BBCA', '2026-12-15', 1000, 5950]]); eq.deepEqual(k('Tanggal,Kode Saham,Aksi,Jumlah,Harga\n15/12/2026,BBCA,Beli,10,"5,950"'), [['beli', 'BBCA', '2026-12-15', 1000, 5950]], '"Kode Saham" bukan satuan lembar');
  for (const x of ['15/12/2026,GOTO,Buy,25,60', 'beli BBCA 5950 10', '15/12/2026,BUMI,Buy,128,150']) eq.match(String(b(x, P)), /Urutan/, x); eq.deepEqual(b('beli GOTO 60 25', P).slice(3), [6000, 25]);
});
test('nama emiten, kode BELI, dan angka lain di baris', () => {
  eq.equal(b('Beli Bank Rakyat Indonesia BBRI 10 lot 2990', P)[1], 'BBRI'); eq.equal(b('Beli Bumi Serpong Damai BSDE 10 lot 700', P)[1], 'BSDE'); eq.deepEqual(b('BELI BBCA 10 lot 5950', P).slice(0, 2), ['beli', 'BBCA']); eq.deepEqual(b('BELI jual 5 lot 400', P).slice(0, 2), ['jual', 'BELI']); eq.deepEqual(b('beli BELI 1 lot 450', P).slice(0, 2), ['beli', 'BELI']);
  const l = (t) => C.baca(t, P).l[0].lain; for (const x of ['Fee 8925 beli BBCA 10 lot 5950', '8123 BBCA Buy 5 lot 5950', 'avg BBCA 5950 beli 10 lot 6000']) eq.ok(l(x), x); eq.equal(l('Buy BBCA 1000 5950 5950000'), null); eq.equal(l('beli BBCA 10 lot 5950'), null);
});
test('tanggal: nama bulan utuh dan urutan Inggris', () => { const t = (x) => C.baca(x, P).l[0].t; eq.equal(t('beli 10 MARK 1000'), '2026-12-23'); eq.equal(t('beli 5 MAYA 200'), '2026-12-23'); eq.equal(t('Dec 15, 2026 BBCA Buy 5 lot 5950'), '2026-12-15'); eq.equal(t('20261215 BBCA Buy 5 lot 5950'), '2026-12-15'); eq.deepEqual(b('beli 15 Des 25 lot BBCA 5950', P), ['beli', 'BBCA', '2026-12-15', 2500, 5950]); eq.equal(t('beli BBCA 10 lot 5950 3 September 2026'), '2026-09-03'); });
