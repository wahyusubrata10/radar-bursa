const { test } = require('node:test'), eq = require('node:assert'), fs = require('fs'), path = require('path');
const SM = require('../pipeline/emiten.cjs'), R = require('../pipeline/ringan.cjs'), RB = require('../pipeline/load.cjs'), inti = RB.D.BASE_UNIVERSE.map((u) => u.sym);
const H0 = Date.parse('2026-01-05T02:00:00Z') / 1000, deret = (n, f = {}) => { const t = [], c = [], v = []; for (let i = 0, d = H0; t.length < n; d += 86400) { if (new Date(d * 1e3).getUTCDay() % 6 === 0) continue; t.push(d); c.push(f.c ? f.c(i) : 100 + (i % 7)); v.push(f.v ? f.v(i) : 1e6); i++; } return { timestamp: t, indicators: { quote: [{ open: [...c], high: c.map((x) => x + 1), low: c.map((x) => x - 1), close: c, volume: v }] }, events: f.ev || {}, meta: {} }; };
const KINI = Date.parse('2027-12-01T12:00:00Z');

test('daftar emiten lengkap, unik, dan tidak bertabrakan dengan daftar inti', () => {
  const l = fs.readFileSync(path.join(__dirname, '../pipeline/emiten.txt'), 'utf8').trim().split('\n'), k = l.map((x) => x.slice(0, 4)); eq.ok(k.length > 700); eq.equal(new Set(k).size, k.length); eq.deepEqual(k.filter((s) => inti.includes(s)), []);
  for (const x of l) { const p = x.split('|'); eq.equal(p.length, 5, x); eq.ok(p[1] && RB.D.SECTORS[p[3]], x); eq.ok(!/[<>"]/.test(x), x); }
  eq.ok(SM.DAFTAR.FUTR.p, 'FUTR likuid, jadi dianalisis penuh'); eq.ok(SM.awal(inti).includes('FUTR'));
});
test('jawaban pencarian Yahoo: hanya saham BEI, nama dirapikan, harga rusak tidak dipakai', () => {
  const j = { finance: { result: [{ documents: [{ symbol: 'FUTR.JK', quoteType: 'equity', shortName: 'PT Futura Energi Global Tbk.', industryName: 'Industrials', regularMarketPrice: { raw: 158 }, regularMarketPercentChange: { raw: -4.2 } }, { symbol: 'AAPL', shortName: 'Apple' }, { symbol: 'BBCA-W.JK', shortName: 'waran' }, { symbol: 'XXXX.JK', shortName: 'Uji <b> (Persero) Tbk', regularMarketPrice: { raw: 0 } }] }] } };
  const o = SM.cari(j); eq.deepEqual(Object.keys(o), ['FUTR', 'XXXX']); eq.deepEqual(o.FUTR, { n: 'Futura Energi Global', sek: 'I', p: 158, d: -4.2 }); eq.equal(o.XXXX.p, null); eq.equal(o.XXXX.n, 'Uji b'); eq.deepEqual(SM.cari(null), {}); eq.deepEqual(SM.cari({ finance: { result: [] } }), {});
});
test('masuk dan keluar analisis penuh memakai dua ambang', () => {
  const b = { v: 2e9, v60: 1e9, tx: 20, n: 300, diam: 0 }, p = (x, lama = []) => SM.pilih({ AAAA: { ...b, ...x } }, lama, ['BBCA']).length;
  eq.equal(p({}), 1); eq.equal(p({ v: 9e8 }), 0); eq.equal(p({ v: 9e8 }, ['AAAA']), 1); eq.equal(p({ v: 4e8 }, ['AAAA']), 0); eq.equal(p({ tx: 12 }), 0); eq.equal(p({ v60: 1e8 }), 0); eq.equal(p({ n: 119 }), 0); eq.equal(p({ diam: 5 }, ['AAAA']), 0); eq.deepEqual(SM.pilih({ BBCA: b }, [], ['BBCA']), []);
});
test('likuiditas: median, hari bertransaksi, dan hari diam di ujung', () => {
  const x = R.simpan(deret(60, { v: (i) => (i >= 56 ? 0 : i % 2 ? 1e6 : 0) }), KINI), l = R.likuid(x.cd); eq.equal(l.n, 60); eq.equal(l.tx, 8); eq.equal(l.sepi, 12); eq.equal(l.diam, 4); eq.equal(l.v, 0);
});
const E = { n: 'Uji', k: '', sek: 'I' };
test('baris: harga daftar dipakai hanya bila lebih baru dan bersambung dengan closing terakhir', () => {
  const x = R.simpan(deret(130, { c: () => 200 }), KINI), akhir = R.baris('AAAA', x, E, null, '2000-01-01', {}).day, besok = '2026-07-06'; eq.ok(akhir < besok, akhir);
  const a = R.baris('AAAA', x, E, { p: 210, d: 5 }, besok, {}); eq.equal(a.p, 210); eq.equal(a.day, besok); eq.equal(a.d, 5); eq.equal(a.sp.at(-1), 210);
  const b = R.baris('AAAA', x, E, { p: 420, d: 5 }, besok, {}); eq.equal(b.p, 200, 'tidak bersambung: pemecahan saham atau salah data'); eq.equal(b.day, akhir);
  const c = R.baris('AAAA', x, E, { p: 210, d: 5 }, akhir, {}); eq.equal(c.p, 200, 'daftar tidak lebih baru dari lilin');
});
test('saham tanpa transaksi memakai tanggal transaksi terakhirnya', () => {
  const x = R.simpan(deret(100, { c: () => 50, v: (i) => (i < 40 ? 1e6 : 0) }), KINI), b = R.baris('AAAA', x, E, null, '2026-05-22', {}); eq.equal(b.old, true); eq.equal(b.day, new Date((x.cd.t[39] + 25200) * 1e3).toISOString().slice(0, 10)); eq.equal(b.ar, undefined);
});
test('emiten yang baru satu hari tercatat tetap punya baris', () => { const x = R.simpan(deret(1), KINI), b = R.baris('BARU', x, E, null, '2026-01-05', {}); eq.equal(b.um, 1); eq.equal(b.d, 0); eq.equal(b.m, null); eq.ok(b.p > 0); });
test('riwayat pendek dari sumber digabung dengan simpanan, kecuali tidak bersambung', () => {
  const p = R.simpan(deret(10, { c: () => 100 }), KINI), q = { ...p, sp: [], cd: Object.fromEntries(Object.entries(p.cd).map(([k, a]) => [k, a.slice(-2)])) }; eq.equal(R.gabung(p, q).cd.c.length, 10); eq.deepEqual(R.gabung(p, q).cd.t, p.cd.t); eq.equal(R.gabung(null, q), q); eq.equal(R.gabung(q, p), p);
  const l = { ...q, cd: { ...q.cd, c: [20, 20] } }; eq.equal(R.gabung(p, l).cd.c.length, 2); const s = { ...q, sp: [['2026-01-15', 5]] }; eq.equal(R.gabung(p, s).cd.c.length, 2);
});
test('Papan Akselerasi memakai batas 10%', () => { const x = R.simpan(deret(30, { c: (i) => (i === 29 ? 220 : 200) }), KINI); eq.equal(R.baris('PACK', x, E, null, '2026-02-13', {}).ar, 1); eq.equal(R.baris('AAAA', x, E, null, '2026-02-13', {}).ar, 0); });
test('kode di luar bentuk yang sah tidak pernah menjadi alamat permintaan', () => { const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'sm-')); fs.writeFileSync(path.join(d, 'semesta.json'), JSON.stringify({ d: ['FUTR', '../x', 'BBCA', 'abcd'] })); eq.deepEqual(SM.tambahan(d, inti).map((x) => x.s), ['FUTR']); fs.rmSync(d, { recursive: true }); });
test('riwayat hanya diambil sekali per closing, bukan setiap jalan di jam bursa', () => {
  const W = (s) => Date.parse(s + '+07:00'), t = (s) => W(s) / 1000, h = (at, lilin) => ({ at: W(at), cd: { t: [t(lilin + 'T09:00:00')] } }), c = (hari, kini) => R.closing(hari, W(kini));
  eq.equal(c('2026-12-28', '2026-12-28T10:00:00').hari, '2026-12-25'); eq.equal(c('2026-12-28', '2026-12-28T16:26:00').hari, '2026-12-25'); eq.equal(c('2026-12-28', '2026-12-28T16:31:00').hari, '2026-12-28'); eq.equal(c('2026-12-23', '2026-12-25T23:00:00').hari, '2026-12-23');
  const b = (x, hari, kini) => R.basi(x, c(hari, kini), W(kini)); // simpanan sesudah closing Rabu 23, Senin pagi: diambil sekali karena Jumat libur, lalu tidak lagi
  eq.equal(b(undefined, '2026-12-28', '2026-12-28T10:00:00'), true); eq.equal(b(h('2026-12-28T10:00:00', '2026-12-23'), '2026-12-28', '2026-12-28T10:25:00'), false); eq.equal(b(h('2026-12-28T10:00:00', '2026-12-23'), '2026-12-28', '2026-12-28T16:26:00'), false);
  eq.equal(b(h('2026-12-28T10:00:00', '2026-12-23'), '2026-12-28', '2026-12-28T16:40:00'), true); // sesudah closing: ambil
  eq.equal(b(h('2026-12-28T16:35:00', '2026-12-23'), '2026-12-28', '2026-12-28T17:20:00'), true); eq.equal(b(h('2026-12-28T16:35:00', '2026-12-28'), '2026-12-28', '2026-12-28T17:20:00'), false); eq.equal(b(h('2026-12-28T20:40:00', '2026-12-23'), '2026-12-28', '2026-12-28T22:00:00'), false);
});
test('anggota lama yang datanya gagal diambil dipertahankan, dan jumlah tambahan dibatasi', () => {
  const b = { v: 2e9, v60: 1e9, tx: 20, n: 300, diam: 0 }; eq.deepEqual(SM.pilih({ AAAA: b }, ['ZZZZ', 'BBCA'], ['BBCA']), ['AAAA', 'ZZZZ']);
  const banyak = Object.fromEntries(Array.from({ length: 400 }, (_, i) => ['A' + String.fromCharCode(65 + (i % 26), 65 + ((i / 26) | 0), 65), { ...b, v: 2e9 + i }])); eq.equal(SM.pilih(banyak, [], []).length, SM.MAKS);
});
test('kode BEI yang sama dengan saham AS memakai akhiran .JK dan kembali ke simbol Yahoo yang benar', () => {
  eq.equal(SM.kode('COIN.JK'), 'COIN.JK'); eq.equal(SM.kode('BBCA.JK'), 'BBCA'); eq.equal(SM.jk('COIN.JK'), 'COIN.JK'); eq.equal(SM.jk('BBCA'), 'BBCA.JK'); eq.ok(SM.DAFTAR['COIN.JK'] && !SM.DAFTAR.COIN);
});
test('dividen dan stock split emiten ringan ikut ke portofolio riil', () => {
  const T = require('../pipeline/asli.cjs'), t = [], c = []; for (let i = 0; i < 300; i++) { t.push(Date.parse('2025-10-01T02:00:00Z') / 1000 + i * 86400); c.push(7000 + i); }
  const o = T.ringkas({ '^JKSE': { t, c } }, null, Date.parse('2026-07-27'), null, { MLPT: { dv: [['2026-05-11', 80], ['2026-07-24', 4]], sp: [['2026-07-21', 25, 25, 1]] } });
  require('node:assert/strict').deepEqual(o.d.MLPT, { p: [['2026-07-21', 25, 1]], v: [['2026-05-11', 2000], ['2026-07-24', 4]] });
});
test('kode BEI berakhiran .JK bisa dicatat di portofolio riil', () => { const A = require('../site/asli-hitung.js'); require('node:assert/strict').ok(A.bersih({ v: 1, tx: [{ id: 'abcd', s: 'COIN.JK', a: 'beli', t: '2026-12-01', q: 200, h: 30000 }] })); });
