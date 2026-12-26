/* Candlestick pattern: yang selesai dalam 3 hari bursa terakhir, dan rekam jejaknya dari simpanan harga lima tahun. Tidak mengambil apa pun. node pipeline/candle.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Keluaran: data/candle.json { v, at, d: { KODE: [kunci, hari, RVOL, candle sesudahnya, candle] }, rk: { id, us } }. Rumusnya site/candle-hitung.js, kelayakannya sama dengan pola.cjs */
const fs = require('fs'), path = require('path'), C = require('../site/candle-hitung.js'), { CAIR } = require('../site/arus-hitung.js'), { bahan } = require('./pola.cjs'), { jk: JK } = require('./emiten.cjs');
exports.kini = (h, id) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); if (h.vol.slice(-60).filter((x) => !(x > 0)).length > 10) return null; return C.kemas({ ...h, t }, id); };
const utuhRk = (r) => !!r && [r.n, r.dari].every(Number.isFinite) && !!r.d && Object.entries(r.d).every(([k, x]) => C.JENIS[k] && x && [x.n, x.beda, x.t, x.kena, x.acak, x.cap].every(Number.isFinite)); exports.utuhRk = utuhRk;
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('candle: data contoh atau tidak ada'); const d = {}, sudah = new Set(); let galat = 0, dibaca = 0;
  for (const s of [...L.stocks, ...((baca(path.join(OUT, 'lain.json')) || {}).d || [])]) { if (sudah.has(s.s) || s.old || (s.mk === 'id' && !(s.val >= CAIR))) continue; sudah.add(s.s); try { const h = baca(path.join(OUT, 's', `${s.s}.json`)); if (!h) continue; dibaca++; const k = exports.kini(h, s.mk === 'id'); if (k && C.utuh(k)) d[s.s] = k; } catch (e) { if (!galat++) console.log('candle', s.s, e.message); } }
  if (dibaca < 100) return console.log(`candle gagal: hanya ${dibaca} emiten`);
  const lama = baca(path.join(SIMPAN, 'candle-rk.json')) || {}, rk = {}; try {
    const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {};
    for (const mk of ['id', 'us']) { const us = mk === 'us', r = C.rekam(L.stocks.filter((s) => s.mk === mk && !s.tb).map((s) => (us ? u[s.s] : h[JK(s.s)])).filter((x) => x && Array.isArray(x.t)).map((x) => bahan(x, us, us ? L.usd : 1)).filter(Boolean).map((b) => ({ ...b, id: !us }))); if (r && r.saham >= 60 && utuhRk(r)) rk[mk] = r; }
  } catch (e) { console.log('candle, rekam jejak:', e.message); }
  for (const mk of ['id', 'us']) if (!rk[mk] && utuhRk(lama[mk])) rk[mk] = lama[mk];
  if (rk.id || rk.us) try { fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'candle-rk.json'), JSON.stringify(rk)); } catch (e) { console.log('candle, simpanan:', e.message); }
  fs.writeFileSync(path.join(OUT, 'candle.json'), JSON.stringify({ v: 1, at: L.at, d, rk })); console.log(`candle: ${Object.keys(d).length} dari ${dibaca} emiten, rekam jejak ${rk.id ? rk.id.n : 0} dan ${rk.us ? rk.us.n : 0} kejadian, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
