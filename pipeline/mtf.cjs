/* Rating teknikal 1D, 1W, dan 1M semua emiten likuid dari data/s/ dan data/l/, dan rekam jejak kondisinya dari simpanan harga lima tahun. Tidak mengambil apa pun. node pipeline/mtf.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Keluaran: data/mtf.json { v, at, d: { KODE: [rating 1D, 1W, 1M] }, rk: { id, us } }. Rumusnya site/mtf-hitung.js, kelayakannya sama dengan pola.cjs */
const fs = require('fs'), path = require('path'), H = require('../site/mtf-hitung.js'), J = require('./jejak.cjs'), { CAIR } = require('../site/arus-hitung.js'), { bahan } = require('./pola.cjs'), { jk: JK } = require('./emiten.cjs');
const urai = (h) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); return { ...h, t }; };
exports.kini = (h, l, sb) => { if (h.vol.slice(-60).filter((x) => !(x > 0)).length > 10) return null; const x = H.nilai(urai(h), l && urai(l), sb); return H.utuh(x) ? x : null; };
const utuhRk = (r) => J.utuh(r, H.JENIS); exports.utuhRk = utuhRk;
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('mtf: data contoh atau tidak ada'); const d = {}, sudah = new Set(); let galat = 0, dibaca = 0, panjang = 0;
  for (const s of [...L.stocks, ...((baca(path.join(OUT, 'lain.json')) || {}).d || [])]) { if (sudah.has(s.s) || s.old || (s.mk === 'id' && !(s.val >= CAIR))) continue; sudah.add(s.s); try { const h = baca(path.join(OUT, 's', `${s.s}.json`)); if (!h) continue; dibaca++; const l = baca(path.join(OUT, 'l', `${s.s}.json`)); if (l) panjang++; const k = exports.kini(h, l, s.sb); if (k) d[s.s] = k; } catch (e) { if (!galat++) console.log('mtf', s.s, e.message); } }
  if (dibaca < 100) return console.log(`mtf gagal: hanya ${dibaca} emiten`);
  const lama = baca(path.join(SIMPAN, 'mtf-rk.json')) || {}, rk = {}; try {
    const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {};
    for (const mk of ['id', 'us']) { const us = mk === 'us', r = J.rekam(L.stocks.filter((s) => s.mk === mk && !s.tb).map((s) => (us ? u[s.s] : h[JK(s.s)])).filter((x) => x && Array.isArray(x.t)).map((x) => bahan(x, us, us ? L.usd : 1)).filter(Boolean).map((b) => ({ ...b, k: H.kejadian(b.d) })), H.KUNCI, (k) => H.JENIS[k][1]); if (r && r.saham >= 60 && utuhRk(r)) rk[mk] = r; }
  } catch (e) { console.log('mtf, rekam jejak:', e.message); }
  for (const mk of ['id', 'us']) if (!rk[mk] && utuhRk(lama[mk])) rk[mk] = lama[mk];
  if (rk.id || rk.us) try { fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'mtf-rk.json'), JSON.stringify(rk)); } catch (e) { console.log('mtf, simpanan:', e.message); }
  fs.writeFileSync(path.join(OUT, 'mtf.json'), JSON.stringify({ v: 1, at: L.at, d, rk })); console.log(`mtf: ${Object.keys(d).length} dari ${dibaca} emiten, ${panjang} dengan riwayat 5 tahun, rekam jejak ${rk.id ? rk.id.n : 0} dan ${rk.us ? rk.us.n : 0} kejadian, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
