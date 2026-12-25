// Kenapa sebuah saham bergerak hari ini: ikut pasar, ikut kembarannya, atau sendiri. node pipeline/gerak.cjs [--out site/data]
// Pasar = rata-rata gerak semua saham Indonesia hari itu. Kembaran = paling banyak 5 saham yang sisa geraknya paling seirama selama 250 hari SEBELUM hari yang dijelaskan.
// Ini menjelaskan yang sudah lewat, bukan menebak besok. "Ikut" berarti bergerak bersama, bukan disebabkan.
const fs = require('fs'), path = require('path');
const LIHAT = 250, ERAT = 0.25, MAKS = 5, ok = Number.isFinite;
const rata = (a) => a.reduce((x, y) => x + y, 0) / a.length, r1 = (x) => Math.round(x * 10) / 10;
const jepit = (x) => Math.max(-0.25, Math.min(0.25, x)); // hari ekstrem tidak boleh menentukan segalanya
exports.LIHAT = LIHAT;

// L: [{s, t:[hari], c:[harga], vol, dv:[[tgl, rp]]}] -> matriks gerak harian per tanggal yang sama
exports.susun = (L) => {
  const kal = [...new Set(L.flatMap((x) => x.t))].sort((a, b) => a - b), ke = new Map(kal.map((t, i) => [t, i])), R = L.map((x) => {
    const r = new Float64Array(kal.length).fill(NaN), dv = new Map((x.dv || []).map(([d, a]) => [Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5), a])); for (let i = 1; i < x.c.length; i++) if (x.c[i - 1] > 0 && x.c[i] > 0) r[ke.get(x.t[i])] = (x.c[i] + (dv.get(x.t[i]) || 0)) / x.c[i - 1] - 1; return r; });
  // Gerak pasar: rata-rata saham acuan. Emiten tambahan diukur terhadapnya, tidak ikut membentuknya
  const A = R.filter((_, i) => !L[i].tb), acuan = A.length ? A : R, pasar = kal.map((_, i) => { const a = acuan.map((r) => r[i]).filter(ok).map(jepit); return a.length > acuan.length / 3 ? rata(a) : NaN; });
  return { kal, R, pasar };
};
const peka = (y, x, a, z) => { let n = 0, sx = 0, sy = 0; for (let i = a; i < z; i++) if (ok(x[i]) && ok(y[i])) { n++; sx += x[i]; sy += jepit(y[i]); } if (n < 100) return NaN; const mx = sx / n, my = sy / n; let xy = 0, xx = 0; for (let i = a; i < z; i++) if (ok(x[i]) && ok(y[i])) { xy += (x[i] - mx) * (jepit(y[i]) - my); xx += (x[i] - mx) ** 2; } return xx > 0 ? xy / xx : NaN; };
const seirama = (x, y, a, z) => { let n = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0; for (let i = a; i < z; i++) if (ok(x[i]) && ok(y[i])) { n++; sx += x[i]; sy += y[i]; xx += x[i] * x[i]; yy += y[i] * y[i]; xy += x[i] * y[i]; } if (n < 100) return 0; const v = (xx - (sx * sx) / n) * (yy - (sy * sy) / n); return v > 0 ? (xy - (sx * sy) / n) / Math.sqrt(v) : 0; };
// Kebiasaan tiap saham, hanya dari hari a..z-1
exports.belajar = ({ R, pasar }, z) => {
  const a = Math.max(1, z - LIHAT), b = R.map((r) => peka(r, pasar, a, z)), S = R.map((r, i) => { const o = new Float64Array(r.length).fill(NaN); if (ok(b[i])) for (let k = a; k < r.length; k++) if (ok(r[k]) && ok(pasar[k])) o[k] = jepit(r[k]) - b[i] * pasar[k]; return o; });
  return R.map((_, i) => { if (!ok(b[i])) return null; const k = R.map((__, j) => [j, i === j || !ok(b[j]) ? 0 : seirama(S[i], S[j], a, z)]).filter((x) => x[1] >= ERAT).sort((x, y) => y[1] - x[1]).slice(0, MAKS).map((x) => x[0]); let g = null, bk = 0; if (k.length) { g = new Float64Array(S[i].length).fill(NaN); for (let q = a; q < g.length; q++) { const v = k.map((j) => S[j][q]).filter(ok); if (v.length) g[q] = rata(v); } bk = Math.max(0, Math.min(1.5, peka(S[i], g, a, z) || 0)); } return { b: b[i], k, bk, g, S: S[i] }; });
};
// Gerak satu hari: [semua, ikut pasar, ikut kembaran, sendiri]
exports.pecah = (m, r, pasar, i) => { if (!m || !ok(r[i]) || !ok(pasar[i])) return null; const p = m.b * pasar[i], k = m.g && ok(m.g[i]) ? m.bk * m.g[i] : 0; return [r[i], p, k, r[i] - p - k]; };
// Putusan satu kata: yang terbesar searah dengan geraknya. Kalau tidak ada yang sampai separuh, "campur"
exports.sebab = (x) => { const [t, p, k, s] = x, a = Math.abs(t); if (a < 0.01) return 'kecil'; const w = [['pasar', p], ['kembar', k], ['sendiri', s]].map(([n, v]) => [n, (v * Math.sign(t)) / a]).sort((u, v) => v[1] - u[1])[0]; return w[1] >= 0.5 ? w[0] : 'campur'; };

const tengah = (a) => { const b = a.filter(ok).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
exports.hitung = (L) => {
  const M = exports.susun(L), z = M.kal.length - 1, m = exports.belajar(M, z), o = {};
  L.forEach((x, i) => {
    const q = exports.pecah(m[i], M.R[i], M.pasar, z); if (!q) return; const minggu = [0, 0, 0, 0]; for (let k = z - 4; k <= z; k++) { const y = exports.pecah(m[i], M.R[i], M.pasar, k); if (y) y.forEach((v, j) => (minggu[j] += v)); }
    const lalu = [...M.R[i].slice(Math.max(1, z - LIHAT), z)].filter(ok), sisa = []; for (let k = z - 120; k < z; k++) { const y = exports.pecah(m[i], M.R[i], M.pasar, k); if (y) sisa.push(y[3] ** 2); }
    const n = x.vol ? x.vol.length - 1 : 0, v = x.vol && x.vol[n] / tengah(x.vol.slice(Math.max(0, n - 60), n)), aneh = sisa.length > 60 && Math.abs(q[3]) >= 3 * Math.sqrt(rata(sisa)) && v >= 2;
    o[x.s] = { h: q.map((y) => r1(y * 100)), m: minggu.map((y) => r1(y * 100)), w: exports.sebab(q), n: lalu.filter((y) => Math.abs(y) >= Math.abs(q[0])).length, dari: lalu.length, k: m[i].k.map((j) => L[j].s), ...(ok(v) ? { v: r1(v) } : {}), ...(aneh ? { x: 1 } : {}) };
  });
  return { hari: M.kal[z], pasar: r1(M.pasar[z] * 100), d: o };
};
exports.baca = (OUT) => { const L = JSON.parse(fs.readFileSync(path.join(OUT, 'latest.json'), 'utf8')), a = []; for (const s of L.stocks) { if (s.mk !== 'id' || s.old) continue; try { const j = JSON.parse(fs.readFileSync(path.join(OUT, 's', s.s + '.json'), 'utf8')); let t = j.t0; a.push({ s: s.s, tb: s.tb, t: [t, ...j.dt.map((x) => (t += x))], c: j.c.map((x) => x / j.q), vol: j.vol, dv: s.dv }); } catch (e) { /* tanpa riwayat */ } } return a; };
if (require.main === module) {
  const i = process.argv.indexOf('--out'), OUT = path.resolve(i < 0 ? path.join(__dirname, '..', 'site/data') : process.argv[i + 1]), h = exports.hitung(exports.baca(OUT)); if (Object.keys(h.d).length < 50) throw new Error('terlalu sedikit saham');
  const f = path.join(OUT, 'gerak.json'); fs.writeFileSync(f + '.baru', JSON.stringify({ v: 1, ...h })); fs.renameSync(f + '.baru', f); const w = {}; for (const x of Object.values(h.d)) w[x.w] = (w[x.w] || 0) + 1; console.log(`gerak: ${Object.keys(h.d).length} saham`, JSON.stringify(w), `tidak wajar: ${Object.entries(h.d).filter((x) => x[1].x).map((x) => x[0]).join(' ') || 'tidak ada'}`);
}
