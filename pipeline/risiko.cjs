/* Fase harga dan metrik risiko semua saham BEI: jarak dari 52W high dan low, volatilitas, ARA/ARB 20 hari, hari tanpa transaksi, dan free float.
   node pipeline/risiko.cjs [--out site/data]
   Rekam jejaknya dari risiko-latih.cjs, disimpan di risiko-uji.json. Free float di bawah 15% dari daftar CNBC Indonesia Research (free-float.json), karena BEI tidak menyediakan berkas terbuka.
   Keluaran: data/risiko.json { v, at, day, d, ff, ffT, ffU, u }. Pembacanya site/risiko-hitung.js */
const fs = require('fs'), path = require('path'), G = require('./bagger.cjs'), R = require('../site/risiko-hitung.js'), { batas } = require('../site/kalku-hitung.js');
exports.susun = (S, khusus = () => false) => { const { kal, P } = G.panel(S), i = kal.length - 1, d = {}, b = (x) => Math.round(x * 10) / 10; for (const k in P) { const x = P[k]; if (i > x.z || i - x.a < 249) continue; const c = x.c.slice(x.a), v = x.v.slice(x.a), j = i - x.a, u = R.ukur(c, v, j); if (!u) continue; const [a, r] = R.kunci(S[k].c, S[k].v, (p) => batas(p, khusus(k))); d[k] = [R.fase(c, v, j, u), b(u.high), b(u.low), u.lama, b(u.vol), b(u.r20), u.nol, a, r]; } return { day: new Date(kal[i] * 864e5).toISOString().slice(0, 10), d }; };
function main() {
  const a = process.argv.indexOf('--out'), OUT = path.resolve(a < 0 ? path.join(__dirname, '../site/data') : process.argv[a + 1]), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }, L = baca(path.join(OUT, 'latest.json')), F = baca(path.join(__dirname, 'free-float.json')), u = baca(path.join(__dirname, 'risiko-uji.json')); if (!L || L.demo || !u || !F) return console.log('risiko: data contoh atau hasil uji tidak ada');
  const I = new Map([...((baca(path.join(OUT, 'lain.json')) || {}).d || []), ...L.stocks].filter((s) => s.mk !== 'us' && !s.old).map((s) => [s.s, s])), S = {}; for (const k of I.keys()) { const h = baca(path.join(OUT, 's', k + '.json')); if (!h || !Array.isArray(h.c) || !h.c.length) continue; const x = G.tutup(h); S[k] = G.seri(x.d, x.c, x.v); }
  const o = { v: 1, at: L.at, ...exports.susun(S, (k) => I.get(k).kd === 'fca'), ff: F.d, ffT: F.per, ffU: F.u, u }; if (!R.utuh(o)) { process.exitCode = 1; return console.log('risiko gagal: hasil tidak utuh'); } fs.writeFileSync(path.join(OUT, 'risiko.json'), JSON.stringify(o));
  console.log(`risiko: ${Object.keys(o.d).length} saham, ${o.day}. ${R.FASE.map((f, i) => `${f[1]} ${Object.values(o.d).filter((x) => x[0] === i).length}`).join(', ')}`);
}
if (require.main === module) main();
