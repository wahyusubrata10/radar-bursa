// Hasil periksa.cjs diringkas untuk layar: tanpa angka mentah, awas lebih dulu. Hanya hal yang perlu dilihat, tidak masuk nilai saham.
const P = require('./periksa.cjs'), ok = Number.isFinite, sig = (x) => (ok(x) ? +(x / 1e9).toPrecision(4) : null);
exports.ringkas = (h) => {
  if (!h || !h.tgl) return null; const b = h.butir.filter((x) => x.hasil !== 'kosong').map((x) => [x.k, x.hasil === 'awas' ? 1 : 0, x.judul, x.kalimat]).sort((p, q) => q[1] - p[1]); if (!b.length) return null;
  const d = h.deret && h.deret.tahun.length > 1 ? [h.deret.tahun, h.deret.laba.map(sig), h.deret.kas.map(sig)] : null; return { t: h.tgl, b, ...(d ? { d } : {}) };
};
// daftar: [{s, sec, n, raw, fx}] ; fx: mata uang laporan ke mata uang harga
exports.semua = (daftar, kini) => { const o = {}; for (const x of daftar) { let r = null; try { r = exports.ringkas(P.periksa(x.raw, { sektor: x.sec, nama: x.n, fx: x.fx, kini })); } catch (e) { console.error('lapor', x.s, e.message); } if (r) o[x.s] = r; } return o; };
