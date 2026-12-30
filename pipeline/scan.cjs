/* Technical scan: kejadian teknikal di 5 hari bursa terakhir dari data/s/, dan rekam jejaknya dari simpanan harga lima tahun. Tidak mengambil apa pun. node pipeline/scan.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Keluaran: data/scan.json { v, at, hari: { id: [hari terakhir, ...], us }, d: { KODE: [[nomor sinyal, urutan hari], ...] }, rk: { id, us } }. Rumusnya site/scan-hitung.js, kelayakannya sama dengan pola.cjs */
const fs = require('fs'), path = require('path'), C = require('../site/scan-hitung.js'), T = require('../site/teknikal.js'), I = require('../site/indikator-hitung.js'), J = require('./jejak.cjs'), { CAIR } = require('../site/arus-hitung.js'), { bahan } = require('./pola.cjs'), { jk: JK } = require('./emiten.cjs');
exports.kini = (h, o) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); if (h.vol.slice(-60).filter((x) => !(x > 0)).length > 10) return null; return C.kini({ ...h, t }, T, I, o); };
// Hari bursa satu pasar: tanggal candle selesai yang dimiliki paling sedikit separuh emiten, terbaru dulu
exports.kalender = (l) => { const m = new Map(); for (const h of l) for (const t of h) m.set(t, (m.get(t) || 0) + 1); return [...m].filter((x) => x[1] >= l.length / 2).map((x) => x[0]).sort((a, b) => b - a).slice(0, C.LALU); };
const utuhRk = (r) => J.utuh(r, C.JENIS); exports.utuhRk = utuhRk;
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('scan: data contoh atau tidak ada'); const kini = { id: [], us: [] }, tgl = { id: [], us: [] }, sudah = new Set(); let galat = 0, dibaca = 0;
  for (const s of [...L.stocks, ...((baca(path.join(OUT, 'lain.json')) || {}).d || [])]) { if (!kini[s.mk] || sudah.has(s.s) || s.old || (s.mk === 'id' && !(s.val >= CAIR))) continue; sudah.add(s.s); try { const h = baca(path.join(OUT, 's', `${s.s}.json`)); if (!h) continue; dibaca++; const k = exports.kini(h, { exd: (s.dv || []).map((x) => Math.floor(Date.parse(x[0]) / 864e5)), id: s.mk === 'id' }); if (!k) continue; tgl[s.mk].push(k.hari); if (k.l.length) kini[s.mk].push([s.s, k.l]); } catch (e) { if (!galat++) console.log('scan', s.s, e.message); } }
  if (dibaca < 100) return console.log(`scan gagal: hanya ${dibaca} emiten`);
  const d = {}, hari = {}; for (const mk of ['id', 'us']) { const K = (hari[mk] = exports.kalender(tgl[mk])); for (const [s, l] of kini[mk]) { const x = l.map(([n, t]) => [n, K.indexOf(t)]).filter((y) => y[1] >= 0); if (x.length) d[s] = x; } }
  const lama = baca(path.join(SIMPAN, 'scan-rk.json')) || {}, rk = {}; try {
    const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {};
    for (const mk of ['id', 'us']) { const us = mk === 'us', r = J.rekam(L.stocks.filter((s) => s.mk === mk && !s.tb).map((s) => (us ? u[s.s] : h[JK(s.s)])).filter((x) => x && Array.isArray(x.t)).map((x) => bahan(x, us, us ? L.usd : 1)).filter(Boolean).map((b) => ({ ...b, k: C.semua(b.d, T, I, { ex: (i) => b.bagi[i] > 0, id: !us }) })), C.KUNCI, (k) => C.JENIS[k][2]); if (r && r.saham >= 60 && utuhRk(r)) rk[mk] = r; }
  } catch (e) { console.log('scan, rekam jejak:', e.message); }
  for (const mk of ['id', 'us']) if (!rk[mk] && utuhRk(lama[mk])) rk[mk] = lama[mk];
  if (rk.id || rk.us) try { fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'scan-rk.json'), JSON.stringify(rk)); } catch (e) { console.log('scan, simpanan:', e.message); }
  fs.writeFileSync(path.join(OUT, 'scan.json'), JSON.stringify({ v: 1, at: L.at, hari, d, rk })); console.log(`scan: ${Object.keys(d).length} dari ${dibaca} emiten, rekam jejak ${rk.id ? rk.id.n : 0} dan ${rk.us ? rk.us.n : 0} kejadian, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
