/* Bahan Market Canvas: closing bulanan semua emiten BEI dan IHSG sejak 2005, tanpa dividen, dalam satu berkas. HP tidak pernah meminta saham tertentu.
   node pipeline/waktu.cjs [--out site/data] [--cache .cache]
   Simpanan: .cache/bulan.json { kode: { at: bulan saat diambil, m: bulan pertama, c: [closing] } }. Diambil ulang sebulan sekali, atau bila harga terkini tidak nyambung (stock split).
   Keluaran: data/waktu.json { v, at, m0, n, ix: butir, s: { kode: butir } }. butir: [bulan pertama dihitung dari m0, ln harga x 100, lalu selisihnya tiap bulan]. Bulan: tahun x 12 + bulan (0-11). Pembacanya site/bursa-hitung.js */
const fs = require('fs'), path = require('path'), H = require('../site/bursa-hitung.js'), { jk: JK } = require('./emiten.cjs'), M0 = 2005 * 12;
const bulan = (t) => { const d = new Date((t + 25200) * 1000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }; exports.bulan = bulan;
/* Harga terakhir tiap bulan. Bulan tanpa data memakai bulan sebelumnya. Lompatan di atas 5 kali atau di bawah seperlima dalam sebulan hampir selalu aksi korporasi yang belum disesuaikan sumber,
   jadi riwayat sebelum itu dibuang. r: { timestamp, close } */
exports.ringkas = (t, c, batas = 5) => {
  const m = new Map(); t.forEach((x, i) => { if (c[i] > 0) m.set(bulan(x), c[i]); }); const k = [...m.keys()].sort((a, b) => a - b); if (!k.length) return null; const o = []; let a = k[0];
  for (let i = k[0]; i <= k.at(-1); i++) { const v = m.get(i) || o.at(-1); if (o.length && (v / o.at(-1) > batas || v / o.at(-1) < 1 / batas)) { o.length = 0; a = i; } o.push(v); } return { m: a, c: o };
};
// Bulan berjalan memakai harga terkini; bulan yang belum ada diisi harga terakhir. null: tidak nyambung dengan simpanan
exports.sambung = (d, p, kini) => { const c = d.c.slice(); if (d.m + c.length - 1 > kini) c.length = kini - d.m + 1; if (!c.length) return null; const dulu = c[Math.max(0, kini - 1 - d.m)] ?? c.at(-1); while (d.m + c.length - 1 < kini) c.push(c.at(-1)); if (p > 0) { if (p / dulu > 3 || p / dulu < 1 / 3) return null; c[c.length - 1] = p; } return { m: d.m, c }; };
exports.kemas = (d) => { const a = Math.max(0, M0 - d.m), l = d.c.slice(a).map((x) => Math.round(Math.log(x) * 100)); return [Math.max(0, d.m - M0), ...l.map((x, i) => (i ? x - l[i - 1] : x))]; };
async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('waktu: data contoh atau tidak ada'); const F = path.join(CACHE, 'bulan.json'), S = baca(F) || {}, Y = require('./yahoo.cjs'), kini = bulan(L.at / 1000);
  const P = new Map([...((baca(path.join(OUT, 'lain.json')) || {}).d || []), ...L.stocks].filter((s) => s.mk !== 'us').map((s) => [s.s, s])), ix = L.id.ix && L.id.ix.p, harga = (k) => (k === '^JKSE' ? ix : P.get(k).old ? 0 : P.get(k).p);
  const perlu = ['^JKSE', ...P.keys()].filter((k) => !S[k] || S[k].at !== kini || !exports.sambung(S[k], harga(k), kini)); let i = 0, ok = 0, gagal = 0;
  const kerja = async () => { while (i < perlu.length && Date.now() - mulai < 18e4) { const k = perlu[i++]; try { const j = await Y.get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(k[0] === '^' ? k : JK(k))}?range=max&interval=1mo`), r = j.chart.result[0], d = exports.ringkas(r.timestamp || [], r.indicators.quote[0].close || []); if (d) { S[k] = { at: kini, m: d.m, c: d.c.map((x) => +x.toPrecision(6)) }; ok++; } } catch (e) { gagal++; } } };
  await Promise.all(Array.from({ length: 5 }, kerja)); if (ok) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(F, JSON.stringify(S)); }
  const o = { v: 1, at: L.at, m0: M0, n: kini - M0 + 1, ix: null, s: {} }; for (const k of ['^JKSE', ...P.keys()]) { const d = S[k] && exports.sambung(S[k], harga(k), kini); if (!d || d.c.length < 2) continue; const b = exports.kemas(d); if (k === '^JKSE') o.ix = b; else o.s[k] = b; }
  if (!H.utuh(o)) return console.log(`waktu gagal: ${Object.keys(o.s).length} emiten, ${gagal} permintaan gagal`);
  fs.writeFileSync(path.join(OUT, 'waktu.json'), JSON.stringify(o)); console.log(`waktu: ${Object.keys(o.s).length} emiten, ${o.n} bulan, ${ok} diambil, ${gagal} gagal, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
