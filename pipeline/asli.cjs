// Bahan Dompet Asli: riwayat IHSG, dividen, dan pemecahan saham lima tahun. Hasilnya data/asli.json, dari simpanan harga5.json (tanpa mengambil apa pun).
// latest.json hanya memuat 8 dividen dan pemecahan 400 hari terakhir; itu kurang untuk saham yang dibeli bertahun-tahun lalu.
// Harga dan dividen dari sumber sudah dibagi menurut pemecahan sesudahnya. Di sini dividen dikembalikan ke rupiah yang sungguh dibagikan per lembar hari itu,
// sehingga angkanya tidak pernah berubah lagi dan yang sudah lewat lima tahun tetap bisa disimpan.
const fs = require('fs'), path = require('path');
const { betulkan } = require('./jaga.cjs');
const tgl = (t) => new Date((t + 25200) * 1000).toISOString().slice(0, 10), bulat = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
const salin = (x) => ({ timestamp: x.t, events: {}, indicators: { quote: [{ open: [...x.o], high: [...x.h], low: [...x.l], close: [...x.c], volume: [...x.v] }] } });

// h: simpanan harga5.json yang belum dibetulkan -> { v, at, sampai, ihsg: [[tgl, nilai]], d: { KODE: { p: [[tgl, a, b]], v: [[tgl, rp]], r: [[tgl, kali]] } } }
// p: b lembar menjadi a lembar. r: harga di berkas riwayat sebelum tanggal itu sudah dikalikan sekian (penerbitan saham baru)
// Lima saham yang sudah dikecilkan sumbernya sendiri karena menerbitkan saham baru: harga dan dividen sebelum tanggal itu dikalikan sekian.
// Pengalinya dicari dari harga: sesudah dibagi, semua harga lama jatuh tepat di kelipatan harga bursa
const BARU = exports.BARU = { BBTN: ['2022-12-23', .8884], BRIS: ['2022-12-14', .9753], TBLA: ['2023-04-05', .98694], SMGR: ['2022-12-13', .99722], MIDI: ['2023-07-06', .94788] };
/* Hari IHSG yang kosong di riwayat panjang diisi dari angka beranda (sp: penutupan terakhir, tanpa tanggal). Tanggalnya dari hari bursa saham;
   hanya dipakai kalau hampir semua hari lain cocok, supaya tidak pernah bergeser sehari diam-diam */
const isiKosong = (m, hari, sp) => { if (!Array.isArray(sp) || sp.length < 20 || hari.length < sp.length) return; const t = hari.slice(-sp.length), ada = t.map((d, i) => [m.get(d), sp[i]]).filter((x) => x[0]), pas = ada.filter(([a, b]) => Math.abs(a - b) <= .51).length; if (ada.length < sp.length * .8 || pas < ada.length * .97) return; t.forEach((d, i) => { if (!m.has(d) && sp[i] > 0) m.set(d, sp[i]); }); };
// ringan: simpanan ringan.cjs. Emiten di luar analisis penuh tetap bisa dipegang, jadi dividen dan stock split-nya ikut
exports.ringkas = (h, lama, at, sp, ringan) => {
  const ix = h && h['^JKSE'], m = new Map(); if (!ix || !Array.isArray(ix.t)) throw new Error('IHSG tidak ada');
  ix.t.forEach((t, i) => { if (ix.c[i] > 0) m.set(tgl(t), bulat(ix.c[i], 2)); }); if (m.size < 200) throw new Error('riwayat IHSG terlalu pendek');
  const awal = [...m.keys()].sort()[0], d = {}, dulu = lama && lama.v === 1 ? lama : { ihsg: [], d: {} }; for (const [t, c] of dulu.ihsg) if (!m.has(t)) m.set(t, c);
  const bb = h['BBCA.JK']; if (bb && Array.isArray(bb.t)) isiKosong(m, bb.t.filter((_, i) => bb.c[i] > 0).map(tgl), sp);
  for (const y in h) { if (!y.endsWith('.JK')) continue; const x = h[y], s = require('./emiten.cjs').kode(y), ev = x.ev || {}, o = {};
    const p = Object.values(ev.splits || {}).filter((q) => q.numerator > 0 && q.denominator > 0 && q.numerator !== q.denominator).map((q) => { const k = Number.isInteger(q.numerator) && Number.isInteger(q.denominator) ? 1 : 1e6; return [tgl(q.date), Math.round(q.numerator * k), Math.round(q.denominator * k)]; }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const v = Object.values(ev.dividends || {}).filter((q) => q.amount > 0).map((q) => { const t = tgl(q.date); return [t, bulat(p.reduce((a, [w, n, k]) => (w > t ? (a * n) / k : a), q.amount) / (BARU[s] && t < BARU[s][0] ? BARU[s][1] : 1), 4)]; }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const r = [...(BARU[s] && x.t && tgl(x.t[0]) < BARU[s][0] ? [BARU[s]] : []), ...betulkan(salin(x)).kali], l = dulu.d[s] || {}, mulai = x.t && x.t.length ? tgl(x.t[0]) : awal, tua = (k) => (l[k] || []).filter((q) => q[0] < mulai);
    for (const [k, w] of [['p', p], ['v', v], ['r', r]]) { const z = [...tua(k), ...w]; if (z.length) o[k] = z; } if (Object.keys(o).length) d[s] = o; }
  for (const s in ringan || {}) { if (h[require('./emiten.cjs').jk(s)]) continue; const x = ringan[s], o = {}, p = (x.sp || []).filter((q) => q[2] > 0 && q[3] > 0).map(([t, , n, k]) => { const f = Number.isInteger(n) && Number.isInteger(k) ? 1 : 1e6; return [t, Math.round(n * f), Math.round(k * f)]; });
    const v = (x.dv || []).map(([t, a]) => [t, bulat(p.reduce((z, [w, n, k]) => (w > t ? (z * n) / k : z), a), 4)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), l = dulu.d[s] || {}, batas = new Date((at || Date.now()) - 5 * 365 * 864e5).toISOString().slice(0, 10);
    for (const [k, w] of [['p', p], ['v', v]]) { const z = [...(l[k] || []).filter((q) => q[0] < batas), ...w]; if (z.length) o[k] = z; } if (l.r) o.r = l.r; if (Object.keys(o).length) d[s] = o; }
  for (const s in dulu.d) d[s] ??= dulu.d[s];
  const ihsg = [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)); return { v: 1, at, sampai: ihsg.at(-1)[0], ihsg, d };
};
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache');
  const baca = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } }, lama = baca(path.join(SIMPAN, 'asli.json')); let o = lama;
  try { o = exports.ringkas(baca(path.join(CACHE, 'harga5.json')), lama, Date.now(), baca(path.join(OUT, 'latest.json'))?.id?.ix?.sp, baca(path.join(CACHE, 'ringan.json'))); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'asli.json'), JSON.stringify(o)); console.log(`asli: IHSG ${o.ihsg.length} hari sampai ${o.sampai}, ${Object.keys(o.d).length} saham`); } catch (e) { console.log('asli gagal:', e.message, lama ? '(memakai berkas sebelumnya)' : ''); }
  if (o) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'asli.json'), JSON.stringify(o)); }
}
if (require.main === module) main();
