// Hari ini: grafik P/L, status bursa, dan urutan tindakan. Angka rupiah dihitung tangan
const test = require('node:test'), assert = require('node:assert'), R = require('../site/rumah-hitung.js'), A = require('../site/asli-hitung.js');
const T = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'], IH = T.map((t) => [t, 7000]), beli = (id, t, q, h, a = 'beli', s = 'AAAA') => ({ id, s, a, t, q, h: h * 100 }), j = (...tx) => ({ v: 1, banding: null, tx });
const B = (x, r = {}, sampai = '2026-12-18') => ({ hari: '2026-12-18', saham: { AAAA: { p: x.sp.at(-1), day: '2026-12-18', ...x } }, riwayat: { sampai, ihsg: IH, d: { AAAA: r } } });

test('P/L harian setelah fee, dengan satu titik nol sebelum pembelian pertama', () => {
  // 15 Des beli 1.000 x 1.000: bayar 1.001.500. Closing 1.010: 1.010.000 - 2.525 = 1.007.475, P/L 5.975. 990: 987.525, -13.975. 1.050: 1.047.375, 45.875. 1.100: 1.097.250, 95.750
  assert.deepEqual(R.garis(j(beli('a1aa', '2026-12-15', 1000, 1000)), B({ sp: [980, 1010, 990, 1050, 1100] }), T), [['2026-12-14', 0], ['2026-12-15', 5975], ['2026-12-16', -13975], ['2026-12-17', 45875], ['2026-12-18', 95750]]);
});
test('pembelian tambahan dan penjualan tidak membuat garis melompat selain feenya', () => {
  const b = B({ sp: [1000, 1000, 1000, 1000, 1000] }), g = R.garis(j(beli('a1aa', '2026-12-14', 1000, 1000), beli('a2aa', '2026-12-16', 9000, 1000), beli('a3aa', '2026-12-17', 5000, 1000, 'jual')), b, T);
  // 1.000 lembar: fee beli 1.500 + taksiran fee jual 2.500 = 4.000. Tambah 9.000 lembar: 40.000. Menjual 5.000 di harga yang sama tidak mengubah apa pun
  assert.deepEqual(g.map((x) => x[1]), [-4000, -4000, -40000, -40000, -40000]);
});
test('stock split dan ex-date tidak terbaca sebagai rugi', () => {
  // Split 1:2 pada 17 Des; sp sudah dibagi dua. 1.000 lembar x 1.000 menjadi 2.000 x 500, nilainya tetap
  const s = R.garis(j(beli('a1aa', '2026-12-14', 1000, 1000)), B({ sp: [500, 500, 500, 500, 500] }, { p: [['2026-12-17', 2, 1]] }), T); assert.deepEqual(s.map((x) => x[1]), [-4000, -4000, -4000, -4000, -4000]);
  // Ex-date 17 Des Rp50, harga turun 50. Dividen net 45.000; fee jual turun 125. -4.000 - 50.000 + 125 + 45.000 = -8.875
  const d = R.garis(j(beli('a1aa', '2026-12-14', 1000, 1000)), B({ sp: [1000, 1000, 1000, 950, 950] }, { v: [['2026-12-17', 50]] }), T); assert.deepEqual(d.map((x) => x[1]), [-4000, -4000, -4000, -8875, -8875]);
});
test('titik terakhir selalu sama dengan P/L di layar, juga untuk transaksi sesudah hari data', () => {
  const c = j(beli('a1aa', '2026-12-15', 1000, 1000), beli('a2aa', '2026-12-21', 500, 1080)), b = B({ sp: [980, 1010, 990, 1050, 1100] }); assert.equal(R.garis(c, b, T).at(-1)[1], A.hitung(c, b).t.untung);
});
test('harga yang tidak diketahui: saham di luar daftar sebesar modal, riwayat pendek memotong garis', () => {
  const b = B({ sp: [980, 1010, 990, 1050, 1100] }); assert.deepEqual(R.garis(j(beli('a1aa', '2026-12-14', 1000, 500, 'beli', 'ZZZZ')), b, T).map((x) => x[1]), [0, 0, 0, 0, 0]);
  assert.equal(R.garis(j(beli('a1aa', '2026-12-14', 1000, 1000)), B({ sp: [1050, 1100] }), T).length, 2); assert.equal(R.garis(j(beli('a1aa', '2026-12-14', 1000, 1000)), B({ sp: [980, 1010, 990, 1050, 1300], p: 1100 }), T).length, 1, 'sp tidak cocok dengan harga terakhir'); assert.deepEqual(R.garis(j(), b, T), []);
});
test('saham yang berhenti diperdagangkan memakai harga terakhirnya', () => {
  const g = R.garis(j(beli('a1aa', '2026-12-14', 1000, 1000)), B({ sp: [1000, 1000, 900], p: 900, day: '2026-12-16' }), T); assert.equal(g.length, 5); assert.equal(g[2][1], g[4][1]);
});
test('tanggal bursa: IHSG disambung hari terbaru, dan celah tidak pernah ditutup diam-diam', () => {
  assert.deepEqual(R.tanggal(IH.slice(0, 3), T.slice(1), '2026-12-18'), T); assert.deepEqual(R.tanggal([['2026-12-01', 1]], T, '2026-12-18'), T); assert.deepEqual(R.tanggal(null, T, '2026-12-17'), T.slice(0, 4));
});
test('status bursa', () => {
  const s = (t, o = {}) => R.status(new Date(t + 'Z'), { data: '23 Des', final: true, ...o })[0]; // jamnya WIB
  assert.equal(s('2026-12-23T08:59'), 'Tutup, closing 23 Des'); assert.equal(s('2026-12-23T09:06', { jam: '09.05', menit: 545, final: false }), 'Buka, data 09.05'); assert.equal(s('2026-12-23T12:10', { jam: '12.05', menit: 725, final: false }), 'Istirahat, data 12.05'); assert.equal(s('2026-12-24T09:30'), 'Buka, data 23 Des', 'data kemarin masih wajar di awal sesi'); assert.equal(s('2026-12-23T16:30', { menit: 985 }), 'Tutup, closing 23 Des'); assert.equal(s('2026-12-23T16:10', { final: false, menit: 950 }), 'Tutup, data 23 Des');
  assert.equal(s('2026-12-18T11:45', { menit: 690 }), 'Istirahat, data 23 Des', 'Jumat istirahat 11.30 sampai 14.00'); assert.equal(s('2026-12-18T13:45', { menit: 690 }), 'Istirahat, data 23 Des'); assert.equal(s('2026-12-25T10:00', { buka: '28 Des' }), 'Libur, buka 28 Des');
  assert.deepEqual(R.status(new Date(0), { luring: true, buka: '28 Des', data: '23 Des' }), ['Offline, data 23 Des', true]); assert.deepEqual(R.status(new Date(0), { telat: true, data: '18 Des' }), ['Data 18 Des', true]);
});
test('urutan tindakan: stop loss, alert, tanpa stop loss, menunggu entry', () => {
  const x = (s, j, d = '') => ({ s, j, d }), n = (r) => [r.utama && r.utama.s, r.sisa.map((y) => y.s + y.j)];
  assert.deepEqual(n(R.urut([x('W', 'tunggu'), x('T', 'tanpa', 'riil'), x('A', 'alert'), x('S', 'stop', 'riil')])), ['S', ['Aalert', 'Ttanpa']]); assert.deepEqual(n(R.urut([x('W', 'tunggu'), x('A', 'alert')])), ['A', []]); assert.deepEqual(n(R.urut([x('W', 'tunggu')])), ['W', []]);
  assert.deepEqual(n(R.urut([x('S', 'alert'), x('S', 'stop', 'riil'), x('S', 'stop', 'sim'), x('S', 'tunggu')])), ['S', ['Sstop']], 'saham yang sama tidak diulang, dompet yang berbeda tetap disebut'); assert.deepEqual(n(R.urut([x('L', 'lain', 'riil')])), [null, ['Llain']], 'keterangan tidak pernah menjadi kartu'); assert.deepEqual(n(R.urut([])), [null, []]);
  assert.deepEqual(n(R.urut([x('S', 'stop', 'sim'), x('T', 'tanpa', 'riil'), x('R', 'stop', 'riil')])), ['R', ['Ttanpa', 'Sstop']], 'uang riil di depan simulasi');
});
test('data tertunda dihitung dari menit sesi, istirahat siang tidak ikut', () => {
  const u = (t, o = {}) => R.tunda(new Date(t + 'Z'), { data: '23 Des', final: false, ...o });
  assert.equal(u('2026-12-23T09:59', { menit: 545 }), 0); assert.equal(u('2026-12-23T11:17', { menit: 557 }), 120); assert.equal(u('2026-12-23T13:40', { menit: 715 }), 0, 'istirahat 12.00 sampai 13.30'); assert.equal(u('2026-12-18T14:10', { menit: 680 }), 0, 'Jumat');
  assert.equal(u('2026-12-23T09:40'), 0, 'data kemarin, baru 40 menit buka'); assert.equal(u('2026-12-23T10:00'), 60); assert.equal(u('2026-12-23T08:30'), 0);
  assert.equal(u('2026-12-23T16:30', { menit: 950 }), 0, 'closing belum masuk, masih wajar'); assert.equal(u('2026-12-23T17:20', { menit: 950 }), 60); assert.equal(u('2026-12-23T20:00', { menit: 985, final: true }), 0); assert.equal(u('2026-12-23T20:00', { final: true }), 330, 'closing kemarin sesudah bursa hari ini tutup');
  for (const o of [{ luring: true }, { buka: '28 Des' }, { telat: true }, { contoh: true }]) assert.equal(u('2026-12-23T15:00', o), 0); assert.equal(R.lama(60), '1 jam'); assert.equal(R.lama(170), '2 jam');
  assert.deepEqual(R.status(new Date('2026-12-23T15:00Z'), { data: '23 Des', jam: '09.17', menit: 557, final: false }), ['Telat, data 09.17', true]);
});
test('P/L mingguan: harga dari minggu.json, split dikembalikan, titik terakhir sama dengan layar, berhenti di awal riwayat', () => {
  const H = (d) => Date.parse(d) / 864e5, T0 = ['2026-11-27', '2026-12-04', '2026-12-11', '2026-12-18'], M = { t: T0.map(H), d: { AAAA: [1, 490, 10, 50] } };
  const J = { v: 1, banding: null, tx: [{ id: 'a1aa', s: 'AAAA', a: 'beli', t: '2026-12-03', q: 1000, h: 100000 }] }, b = { hari: '2026-12-18', saham: { AAAA: { s: 'AAAA', mk: 'id', p: 550, day: '2026-12-18', sp: [550] } }, riwayat: { sampai: '2026-12-18', ihsg: [['2026-12-18', 5000]], d: { AAAA: { p: [['2026-12-15', 2, 1]] } } }, ihsg: 5000 };
  const g = R.mingguan(J, b, M, 53); assert.deepEqual(g.map((x) => x[0]), T0.slice(1).length === g.length ? T0.slice(1) : T0); assert.equal(g.at(-1)[1], A.hitung(J, b).t.untung); const w = g.find((x) => x[0] === '2026-12-04'); assert.ok(Math.abs(w[1] - (1000 * 980 * .9975 - 1000 * 1000 * 1.0015)) < 2, w[1]);
  assert.deepEqual(R.mingguan(J, b, null, 5), []); assert.equal(R.mingguan(J, b, { t: M.t, d: {} }, 53).length, 1, 'tanpa riwayat: hanya hari ini');
});

test('P/L mingguan: pemecahan saham sesudah berkas mingguan dibuat tidak dikalikan ke harga yang belum disesuaikan', () => {
  const h = (d) => Math.floor(Date.parse(d) / 864e5), M = { h: '2026-12-11', t: ['2026-11-27', '2026-12-04', '2026-12-11'].map(h), d: { A: [0, 1000, 0, 0] } }, B = { hari: '2026-12-23', ihsg: 0, riwayat: null, saham: { A: { s: 'A', p: 200, day: '2026-12-23', pecah: [['2026-12-18', 5]] } } }, j = { v: 1, banding: null, tx: [{ id: 'a', s: 'A', a: 'beli', t: '2026-12-01', q: 200, h: 100000 }] };
  const l = R.mingguan(j, B, M, 27), m = Object.fromEntries(l); assert.equal(m['2026-12-04'], m['2026-12-11']); assert.ok(Math.abs(m['2026-12-11'] - m['2026-12-23']) < 200, JSON.stringify(l)); // 200 lembar x 1.000 = 1.000 lembar x 200
});
