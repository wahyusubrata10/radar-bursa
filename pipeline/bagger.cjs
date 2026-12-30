/* Bagger: peluang tiap saham BEI naik 30%, 50%, atau 100% dalam 3 dan 6 bulan, beserta peluang turun 30%.
   node pipeline/bagger.cjs [--out site/data]
   Modelnya regresi logistik atas 13 ciri harga dan volume, dalam peringkat antar saham di hari yang sama. Dilatih sekali oleh bagger-latih.cjs dari riwayat sejak 2004 dan disimpan di bagger-model.json;
   berkas ini hanya menghitung ciri hari ini dari data/s dengan fungsi yang sama persis. Fundamental tidak dipakai karena riwayat gratisnya terlalu pendek untuk diuji.
   Keluaran: data/bagger.json { v, at, day, n, m: model, d: { KODE: [peluang x1000 urut TUJUAN, peringkat ciri 0-100 urut CIRI] }, h: { KODE: closing } }. Pembacanya site/bagger-hitung.js */
const fs = require('fs'), path = require('path'), { bersih, buka } = require('./waktu.cjs'), H = require('../site/bagger-hitung.js');
const { CIRI, TUJUAN } = H, MIN_NILAI = 5e8, MIN_HARGA = 50.5, LAMA = 251;
/* Kalender bersama: hari dengan sedikitnya 20 saham diperdagangkan. Hari tanpa transaksi memakai closing terakhir.
   S: { kode: { d: hari, c: closing, v: volume, raw?: harga asli sebelum split } } */
exports.panel = (S, min = 20) => {
  const n = new Map(); for (const k in S) { const x = S[k]; for (let i = 0; i < x.d.length; i++) if (x.v[i] > 0) n.set(x.d[i], (n.get(x.d[i]) || 0) + 1); }
  const kal = [...n].filter((x) => x[1] >= min).map((x) => x[0]).sort((a, b) => a - b), no = new Map(kal.map((d, i) => [d, i])), T = kal.length, P = {};
  for (const k in S) {
    const x = S[k], c = new Float64Array(T).fill(NaN), v = new Float64Array(T), raw = new Float64Array(T).fill(NaN); let akhir = -1;
    for (let i = 0; i < x.d.length; i++) { const j = no.get(x.d[i]); if (j === undefined || !(x.c[i] > 0)) continue; c[j] = x.c[i]; v[j] = x.v[i] || 0; raw[j] = x.raw ? x.raw[i] : x.c[i]; akhir = j; }
    if (akhir < 0) continue; const z = akhir < T - 15 ? akhir : T - 1; let a = -1; for (let j = 0; j <= z; j++) { if (c[j] > 0) { if (a < 0) a = j; } else if (a >= 0) { c[j] = c[j - 1]; raw[j] = raw[j - 1]; } } P[k] = { a, z, akhir, c, v, raw };
  }
  return { kal, P };
};
// Ciri satu saham di hari i; null bila tidak layak: riwayat kurang dari setahun, nilai transaksi di bawah Rp500 juta sehari, jarang diperdagangkan, atau harga di batas bawah
exports.ciri = (x, i) => {
  if (i > x.z || i - x.a < LAMA - 1) return null; const { c, v, raw } = x; if (!(raw[i] > MIN_HARGA)) return null;
  let n20 = 0, n120 = 0, hidup = 0; for (let j = i - 119; j <= i; j++) { const y = c[j] * v[j]; n120 += y; if (j > i - 20) n20 += y; if (j > i - 60 && v[j] > 0) hidup++; } if (n20 / 20 < MIN_NILAI || hidup < 48) return null;
  const ln = Math.log, L = ln(c[i]), r = (n) => L - ln(c[i - n]); let s20 = 0, s60 = 0, maks = -9, diam = 0, hi = -Infinity, m200 = 0;
  for (let j = i - 59; j <= i; j++) { const y = ln(c[j] / c[j - 1]); s60 += y * y; if (y === 0) diam++; if (j > i - 20) { s20 += y * y; if (y > maks) maks = y; } }
  for (let j = i - 249; j <= i; j++) { const y = ln(c[j]); if (y > hi) hi = y; if (j > i - 200) m200 += y; }
  const sd = (s, n) => .5 * ln(Math.max(s / n, 1e-8)); return [r(20), r(60), r(120), r(250), sd(s20, 20), sd(s60, 60), maks, L - hi, L - m200 / 200, ln((n20 / 20 + 1e6) / (n120 / 120 + 1e6)), ln(n20 / 20 + 1e6), ln(raw[i]), diam / 60];
};
// Peringkat antar saham per ciri, -0,5 sampai 0,5; yang nilainya sama mendapat peringkat rata-rata
exports.peringkat = (B) => { const n = B.length, O = B.map(() => new Array(CIRI.length)); for (let j = 0; j < CIRI.length; j++) { const u = B.map((_, i) => i).sort((a, b) => B[a][j] - B[b][j]); for (let a = 0; a < n;) { let b = a; while (b + 1 < n && B[u[b + 1]][j] === B[u[a]][j]) b++; const p = ((a + b) / 2 + .5) / n - .5; for (; a <= b; a++) O[u[a]][j] = p; } } return O; };
// Seri dari data/s: bersih dari harga palsu, dan dipotong di aksi korporasi yang belum disesuaikan sumber
exports.seri = (d, c0, v, raw) => { const c = bersih(d, c0), o = { d: [], c: [], v: [], raw: [] }; let a = 0, p = -1; for (let i = 0; i < c.length; i++) { if (!(c[i] > 0)) continue; if (p >= 0) { const r = c[i] / c[p], b = d[i] - d[p] > 10 ? 5 : 2.2; if (r > b || r < 1 / b) a = i; } p = i; } for (let i = a; i < c.length; i++) if (c[i] > 0) { o.d.push(d[i]); o.c.push(c[i]); o.v.push(v[i] || 0); o.raw.push(raw ? raw[i] : c[i]); } return o; };
/* Pilihan yang masih berjalan dan yang dicatat langsung tiap bulan, dinilai ulang dengan harga sekarang. Bentuknya sama dengan bagger-lalu.json
   l: [{ t: tanggal, p: [20 kode], r: [20 kode], h?: hasil yang sudah dibekukan }]; ihsg: [[tanggal, closing]]. Saham yang hilang dari sumber tetap ditulis dengan hasil kosong, supaya catatannya tidak menjadi lebih indah dari kenyataan */
exports.jalan = (kal, P, l, ihsg = [], lama = 126) => {
  const T = kal.length, tg = (i) => new Date(kal[i] * 864e5).toISOString().slice(0, 10), K = [], no = new Map(), id = (k) => no.get(k) ?? (no.set(k, K.length), K.push(k) - 1), b = [], ix = (t) => { let c = NaN, a = ''; for (const [d, x] of ihsg) { if (d > t) break; c = x; a = d; } return Date.parse(t) - Date.parse(a) <= 7 * 864e5 ? c : NaN; } /* closing IHSG yang basi tidak dipakai */, bulat = (x) => Math.round((x - 1) * 100), rata = (z) => z.reduce((a, x) => a + x, 0) / (z.length || 1);
  for (const h of l) {
    if (h.h) { const m = (q) => q.map(([k, ...x]) => [id(k), ...x]); b.push({ ...h.h, t: h.t, z: 1, p: m(h.h.p), r: m(h.h.r), ...(h.l ? { l: 1 } : {}) }); continue; }
    const i = kal.indexOf(Date.parse(h.t) / 864e5); if (i < 0) continue; const z = Math.min(T - 1, i + lama), hasil = (k) => { const x = P[k]; if (!x || !(x.c[i] > 0)) return null; let mx = 1, mn = 1, ak = 1; for (let j = i + 1; j <= z && j <= x.z; j++) { ak = x.c[j] / x.c[i]; if (ak > mx) mx = ak; if (ak < mn) mn = ak; } return [ak, mx, mn]; };
    const s = Object.keys(P).filter((k) => exports.ciri(P[k], i)).map(hasil), e = s.map((x) => x[0]).sort((x, y) => x - y), m = e.length, isi = (q) => q.map((k) => [id(k), ...(hasil(k)?.map(bulat) || [null, null, null])]), p = isi(h.p), r = isi(h.r); if (m < 50) continue;
    b.push({ t: h.t, z: i + lama < T ? 1 : 0, n: m, a: [Math.round(rata(s.map((x) => +(x[1] >= 1.5))) * 100), Math.round(rata(s.map((x) => +(x[2] <= .7))) * 100), bulat((e[(m - 1) >> 1] + e[m >> 1]) / 2), bulat(rata(e))], i: Number.isFinite(ix(tg(z)) / ix(h.t)) ? bulat(ix(tg(z)) / ix(h.t)) : null, p, r, ...(h.l ? { l: 1 } : {}) });
  }
  return { v: 1, sampai: tg(T - 1), b, k: K };
};
// Bulan yang jangkanya sudah selesai dibekukan di catatan, karena riwayat di data/s hanya sekitar dua tahun. Kalau ada saham yang datanya kosong ditunggu 10 hari bursa dulu, dan kalau IHSG yang kosong 100 hari bursa
exports.beku = (kal, l, y, lama = 126) => { let n = 0; for (const b of y.b) { if (!b.z || l.some((x) => x.t === b.t && x.h)) continue; const m = (q) => q.map(([k, ...x]) => [y.k[k], ...x]), i = kal.indexOf(Date.parse(b.t) / 864e5); const lewat = kal.length - 1 - i - lama; if (([...b.p, ...b.r].some((x) => x[1] == null) && lewat < 10) || (b.i == null && lewat < 100)) continue; const h = { n: b.n, a: b.a, i: b.i, p: m(b.p), r: m(b.r) }, x = l.find((q) => q.t === b.t); if (x) x.h = h; else l.push({ t: b.t, p: b.p.map((q) => y.k[q[0]]), r: b.r.map((q) => y.k[q[0]]), h }); n++; } return n; };
// Satu baris per bulan bursa, ditulis di hari pertama yang sudah closing dan tidak pernah diubah. akhir: bulan terakhir di riwayat backtest
exports.catat = (l, o, akhir) => { const m = o.day.slice(0, 7); if (m <= akhir || l.some((x) => x.t.slice(0, 7) === m)) return null; const f = (u) => H.susun(o, '6_50', u).slice(0, 20).map((x) => x.k); return { t: o.day, p: f('peluang'), r: f('rasio'), l: 1 }; };
// Lilin yang masih berjalan dibuang: harganya belum closing dan volumenya baru sebagian
exports.tutup = (h) => { const x = buka(h), n = x.c.length - (h.open ? 1 : 0); return { d: x.d.slice(0, n), c: x.c.slice(0, n), v: (h.vol || []).slice(0, n) }; };
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')), M = baca(path.join(__dirname, 'bagger-model.json')); if (!L || L.demo || !M) return console.log('bagger: data contoh atau model tidak ada'); fs.copyFileSync(path.join(__dirname, 'bagger-lalu.json'), path.join(OUT, 'bagger-lalu.json')); // disajikan dari data/ supaya tersimpan untuk luring setelah dibuka sekali
  const P = new Map([...((baca(path.join(OUT, 'lain.json')) || {}).d || []), ...L.stocks].filter((s) => s.mk !== 'us').map((s) => [s.s, s])), S = {}; for (const k of P.keys()) { const h = baca(path.join(OUT, 's', k + '.json')); if (!h || !Array.isArray(h.c) || !h.c.length) continue; const x = exports.tutup(h); S[k] = exports.seri(x.d, x.c, x.v); }
  const { kal, P: X } = exports.panel(S), i = kal.length - 1, K = [], B = []; for (const k in X) { if (P.get(k).old || X[k].akhir < i - 5) continue; const c = exports.ciri(X[k], i); if (c) { K.push(k); B.push(c); } }
  if (K.length < 200) { process.exitCode = 1; return console.log(`bagger gagal: hanya ${K.length} saham layak`); }
  const R = exports.peringkat(B), o = { v: 1, at: L.at, day: new Date(kal[i] * 864e5).toISOString().slice(0, 10), n: P.size, m: M, d: {}, h: {} }; K.forEach((k, n) => { o.h[k] = +X[k].c[i].toFixed(2); o.d[k] = [...H.peluang(M, R[n]).map((p) => Math.round(p * 1000)), ...R[n].map((x) => Math.round((x + .5) * 100))]; });
  if (!H.utuh(o)) { process.exitCode = 1; return console.log('bagger gagal: hasil tidak utuh'); } fs.writeFileSync(path.join(OUT, 'bagger.json'), JSON.stringify(o));
  const F = process.argv.includes('--catatan') ? arg('--catatan') : null, V = baca(path.join(__dirname, 'bagger-lalu.json')), l = F && fs.existsSync(F) ? fs.readFileSync(F, 'utf8').split('\n').filter((x) => x.trim()).map((x) => JSON.parse(x)) : [], n = F && V ? exports.catat(l, o, V.b.at(-1).t.slice(0, 7)) : null; if (n) { l.push(n); console.log(`bagger: pilihan ${n.t} dicatat`); }
  if (V && (F || !fs.existsSync(path.join(OUT, 'bagger-jalan.json')))) { const y = exports.jalan(kal, X, [...V.b.filter((b) => !b.z && !l.some((x) => x.t.slice(0, 7) === b.t.slice(0, 7))).map((b) => ({ t: b.t, p: b.p.map((x) => V.k[x[0]]), r: b.r.map((x) => V.k[x[0]]) })), ...l], (baca(path.join(OUT, 'asli.json')) || {}).ihsg); if (F && (exports.beku(kal, l, y) || n)) { fs.writeFileSync(F + '.baru', l.sort((a, b) => (a.t < b.t ? -1 : 1)).map((x) => JSON.stringify(x)).join('\n') + '\n'); fs.renameSync(F + '.baru', F); } fs.writeFileSync(path.join(OUT, 'bagger-jalan.json'), JSON.stringify(y)); console.log(`bagger-jalan: ${y.b.length} bulan, ${l.filter((x) => x.l).length} dicatat langsung`); }
  console.log(`bagger: ${K.length} dari ${P.size} saham layak, ${o.day}, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
