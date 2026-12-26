/* Chart pattern: pola saat ini dari data/s/, dan rekam jejak tiap breakout dari simpanan harga lima tahun. Tidak mengambil apa pun. node pipeline/pola.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Keluaran: data/pola.json { v, at, d: { KODE: [jenis, arah, hari breakout, batas, target, batal, RVOL, titik, garis] }, rk: { id, us } }. Rumusnya site/pola-hitung.js */
const fs = require('fs'), path = require('path'), P = require('../site/pola-hitung.js'), ARUS = require('../site/arus-hitung.js'), { jk: JK } = require('./emiten.cjs');
const CAIR = ARUS.CAIR, tgl = (t, off) => new Date((t + off) * 1000).toISOString().slice(0, 10);
// Kelayakan per hari sama dengan rekam jejak money flow: ada transaksi, median 20 hari min. Rp1 miliar
exports.bahan = (x, us, kurs) => { const d = require('./panjang.cjs').bersih(x, us); if (d.c.length < 200) return null; const b = ARUS.deret(d, Object.values((x.ev && x.ev.dividends) || {}).map((q) => [tgl(q.date, us ? 0 : 25200), q.amount])), v = b.v; return { d, bagi: b.bagi, cair: (i) => { if (i < 20 || !(v[i] > 0)) return false; const m = v.slice(i - 19, i + 1).sort((p, q) => p - q); return ((m[9] + m[10]) / 2) * kurs >= CAIR; } }; };
exports.kini = (h) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); const d = { ...h, t }; if (h.vol.slice(-60).filter((x) => !(x > 0)).length > 10) return null; return P.kemas(d, P.kini(d)); };
// Pola di bawah 10 fraksi harga hanya gerak naik turun satu dua tick
const fraksi = (p) => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25); exports.cukup = (k, mk) => !k || mk === 'us' || Math.abs(k[4] - k[3]) >= 10 * fraksi(k[3]);
const utuhRk = (r) => !!r && Number.isFinite(r.n) && !!r.d && Object.values(r.d).every((x) => x && [x.n, x.beda, x.t, x.kena, x.acak, x.cap].every(Number.isFinite)); exports.utuhRk = utuhRk;
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('pola: data contoh atau tidak ada'); const d = {}, sudah = new Set(); let galat = 0, dibaca = 0;
  for (const s of [...L.stocks, ...((baca(path.join(OUT, 'lain.json')) || {}).d || [])]) { if (sudah.has(s.s) || s.old || (s.mk === 'id' && !(s.val >= CAIR))) continue; sudah.add(s.s); try { const h = baca(path.join(OUT, 's', `${s.s}.json`)); if (!h) continue; dibaca++; const k = exports.kini(h); if (k && P.utuh(k) && exports.cukup(k, s.mk)) d[s.s] = k; } catch (e) { if (!galat++) console.log('pola', s.s, e.message); } }
  if (dibaca < 100) return console.log(`pola gagal: hanya ${dibaca} emiten`);
  const lama = baca(path.join(SIMPAN, 'pola-rk.json')) || {}, rk = {}; try {
    const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {};
    for (const mk of ['id', 'us']) { const us = mk === 'us', r = P.rekam(L.stocks.filter((s) => s.mk === mk && !s.tb).map((s) => (us ? u[s.s] : h[JK(s.s)])).filter((x) => x && Array.isArray(x.t)).map((x) => exports.bahan(x, us, us ? L.usd : 1)).filter(Boolean)); if (r && r.saham >= 60 && utuhRk(r)) rk[mk] = r; }
  } catch (e) { console.log('pola, rekam jejak:', e.message); }
  for (const mk of ['id', 'us']) if (!rk[mk] && utuhRk(lama[mk])) rk[mk] = lama[mk];
  // Disimpan sesudah digabung: bila riwayat satu pasar rusak dua putaran berturut-turut, rekam jejaknya tetap ada
  if (rk.id || rk.us) try { fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'pola-rk.json'), JSON.stringify(rk)); } catch (e) { console.log('pola, simpanan:', e.message); }
  fs.writeFileSync(path.join(OUT, 'pola.json'), JSON.stringify({ v: 1, at: L.at, d, rk })); console.log(`pola: ${Object.keys(d).length} dari ${dibaca} emiten, rekam jejak ${rk.id ? rk.id.n : 0} dan ${rk.us ? rk.us.n : 0} breakout, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
