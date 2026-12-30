/* Bahan Dividend screener: dividen per tahun setiap emiten, perkiraan ex-date berikutnya, dan rekam jejak harga di sekitar ex-date BEI. Tidak mengambil apa pun. node pipeline/yield.cjs [--out site/data] [--cache .cache]
   Keluaran: data/yield.json { v, at, th: tahun berjalan, d: { kode: [[per tahun], ex-date perkiraan | null, per lembar] }, rk }. Rumusnya site/yield-hitung.js
   rk: { n, dari, turun: penurunan di ex-date dibagi dividen %, pulih: % kembali ke harga cum-date dalam 60 hari, naik/capn: return vs IHSG 20 hari sampai cum-date, kira/capk/nk: sama tetapi tanggalnya dari ex-date tahun lalu, meleset: median selisih hari perkiraan } */
const fs = require('fs'), path = require('path'), H = require('../site/yield-hitung.js'), P = require('./putar.cjs'), { uji } = require('./jejak.cjs'), { jk: JK } = require('./emiten.cjs'), hariKe = (t, us) => Math.floor((t + (us ? 0 : 25200)) / 86400), iso = (h) => new Date(h * 864e5).toISOString().slice(0, 10), tengah = (l) => { const a = [...l].sort((x, y) => x - y); return a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
const M = 20, PULIH = 60, MIN = 3, peristiwa = (x, us) => Object.values((x.ev && x.ev.dividends) || {}).filter((v) => v.amount > 0).map((v) => [hariKe(v.date, us), +v.amount]).sort((a, b) => a[0] - b[0]); exports.peristiwa = peristiwa;
/* X: [{ t: [hari], c: closing bersih, k: closing bersih dibagi closing asli, dv: [[hari, per lembar]] }], ix: { t, c }. Hanya dividen dengan yield minimal MIN persen */
exports.rekam = (X, ix) => {
  const I = new Map(ix.t.map((t, i) => [t, i])), pasar = (a, b) => (I.has(a) && I.has(b) ? ix.c[I.get(b)] / ix.c[I.get(a)] - 1 : null), A = new Map(), B = new Map(), tambah = (Q, t, v) => { const b = Math.floor(I.get(t) / M); (Q.get(b) || Q.set(b, []).get(b)).push(v); }, turun = [], jarak = []; let n = 0, pulih = 0, siap = 0, nk = 0, dari = Infinity;
  for (const d of X) for (const [t, a] of d.dv) {
    const i = d.t.findIndex((q) => q >= t); if (i < M + 2 || d.t[i] - t > 7) continue; const p = d.c[i - 1], y = ((a * d.k[i - 1]) / p) * 100; if (!(y >= MIN && y < 40)) continue; const g = pasar(d.t[i - 1], d.t[i]), v = pasar(d.t[i - 1 - M], d.t[i - 1]); if (g === null || v === null) continue; n++; dari = Math.min(dari, d.t[i]);
    turun.push((-(d.c[i] / p - 1 - g) * 1e4) / y); tambah(A, d.t[i - 1 - M], (p / d.c[i - 1 - M] - 1 - v) * 100); if (i + PULIH < d.c.length) { siap++; for (let q = 0; q <= PULIH; q++) if (d.c[i + q] >= p) { pulih++; break; } }
    // Tahun berikutnya: beli M hari bursa sebelum tanggal perkiraan, jual sehari sebelum tanggal itu. Semuanya sudah diketahui di muka
    const e = t + 364, j = d.t.findIndex((q) => q >= e); if (j > M + 1) { const w = pasar(d.t[j - 1 - M], d.t[j - 1]); if (w !== null) { nk++; tambah(B, d.t[j - 1 - M], (d.c[j - 1] / d.c[j - 1 - M] - 1 - w) * 100); } const l = d.dv.map((q) => Math.abs(q[0] - e)); jarak.push(Math.min(...l)); }
  }
  const u = uji(A), k = uji(B); if (n < 100 || !u || !k) return null; const r1 = (x) => Math.round(x * 10) / 10; return { n, dari, turun: Math.round(tengah(turun)), pulih: Math.round((pulih / siap) * 100), naik: r1(u.mu), capn: u.arah, kira: r1(k.mu), capk: k.arah, nk, meleset: Math.round(tengah(jarak)) };
};
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('yield: data contoh atau tidak ada'); const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {}, d = {}, X = []; let galat = 0;
  for (const s of [...L.stocks, ...((baca(path.join(OUT, 'lain.json')) || {}).d || [])]) { if (d[s.s] || !s.day) continue; try {
    const us = s.mk === 'us', x = us ? u[s.s] : h[JK(s.s)], punya = x && Array.isArray(x.t) && x.t.length, dv = punya && x.ev ? peristiwa(x, us).map(([t, a]) => [iso(t), a]) : (s.dv || []).filter((q) => q[1] > 0); if (!dv.length) continue;
    // Tanpa riwayat lima tahun hanya delapan pembayaran terakhir yang tersimpan: tahun sebelum yang tertua di antaranya tidak diketahui
    const awal = punya ? iso(hariKe(x.t[0], us)) : (s.dv || []).length >= 8 ? s.dv.at(-1)[0] : null, th = H.tahunan(dv, s.day, awal), b = H.berikut(dv, s.day); if (th.some((q) => q > 0)) d[s.s] = b ? [th, b[0], b[1]] : [th, null, 0];
    if (!us && !s.tb && punya) { const c = P.bersih(x, false), asli = new Map(x.t.map((t, i) => [hariKe(t, false), x.c[i]])); X.push({ t: c.t, c: c.c, k: c.t.map((t, i) => c.c[i] / asli.get(t)), dv: peristiwa(x, false) }); }
  } catch (e) { if (!galat++) console.log('yield', s.s, e.message); } }
  if (Object.keys(d).length < 50) return console.log('yield gagal: terlalu sedikit emiten'); let rk = null; try { rk = exports.rekam(X, P.bersih(h['^JKSE'], false)); } catch (e) { console.log('yield, rekam jejak:', e.message); }
  fs.writeFileSync(path.join(OUT, 'yield.json'), JSON.stringify({ v: 1, at: L.at, th: +L.stocks.map((s) => s.day).sort().at(-1).slice(0, 4), d, rk })); console.log(`yield: ${Object.keys(d).length} emiten, rekam jejak ${rk ? `${rk.n} ex-date, turun ${rk.turun}% dari dividen, sebelum cum-date ${rk.naik}%, dari perkiraan tanggal ${rk.kira}%, meleset ${rk.meleset} hari` : 'tidak ada'}, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
