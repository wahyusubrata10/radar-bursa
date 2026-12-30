/* Bahan Market Canvas: closing akhir bulan semua emiten BEI dan IHSG sejak 2005, tanpa dividen, dalam satu berkas. HP tidak pernah meminta saham tertentu.
   node pipeline/waktu.cjs [--out site/data] [--cache .cache]
   Dua tahun terakhir diambil dari data/s/<KODE>.json, bahan chart di aplikasi, jadi angkanya selalu sama dengan chart dan sudah disesuaikan stock split.
   Sebelum itu dari riwayat harian panjang yang cukup diambil sekali per emiten, lalu disimpan sebagai closing bulanan: .cache/bulan-panjang.json { kode: { m: bulan pertama, c: [closing], a: bulan diambil } }, diperbarui sesudah setahun.
   Keduanya disambung di bulan yang sama; bedanya (split atau rights sesudah riwayat panjang diambil) mengalikan seluruh bagian lama.
   Keluaran: data/waktu.json { v, at, m0, n, ix: butir, s: { kode: butir } }. butir: [bulan pertama dihitung dari m0, ln harga x 100, lalu selisihnya tiap bulan]. Bulan: tahun x 12 + bulan (0-11).
   Emiten yang berhenti diperdagangkan berakhir di bulan transaksi terakhirnya. Pembacanya site/bursa-hitung.js */
const fs = require('fs'), path = require('path'), H = require('../site/bursa-hitung.js'), { jk: JK } = require('./emiten.cjs'), M0 = 2005 * 12, CUKUP = .9, LENGKAP = .97, UMUR = 12;
// d: nomor hari (hari sejak 1970)
const bulan = (d) => { const x = new Date(d * 864e5); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }, ke = (t) => Math.round(Date.parse(t) / 864e5); exports.bulan = bulan;
/* Closing terakhir tiap bulan dari closing harian; bulan tanpa data memakai bulan sebelumnya. Batas gerak harian BEI 35%, jadi harga yang melompat jauh melewatinya dalam sehari
   adalah aksi korporasi yang belum disesuaikan sumber: riwayat sebelum itu tidak sebanding dan dibuang. Sesudah lama tidak diperdagangkan batasnya longgar */
exports.ringkas = (d, c0) => {
  const c = exports.bersih(d, c0); let a = 0, p = -1; for (let i = 0; i < c.length; i++) { if (!(c[i] > 0)) continue; if (p >= 0) { const r = c[i] / c[p], b = d[i] - d[p] > 10 ? 5 : 2.2; if (r > b || r < 1 / b) a = i; } p = i; }
  const m = new Map(); for (let i = a; i < c.length; i++) if (c[i] > 0) m.set(bulan(d[i]), c[i]); const k = [...m.keys()]; if (!k.length) return null; const o = []; for (let i = k[0]; i <= k.at(-1); i++) o.push(m.get(i) || o.at(-1)); return { m: k[0], c: o };
};
/* Harga palsu sesaat: melompat lebih dari 1,6 kali dalam sehari, lalu dalam lima baris melompat balik ke tingkat semula. Baliknya juga harus sekali lompat; rights yang harganya lalu naik bertahap bukan harga palsu. Harga sampai Rp10 dilewati: satu fraksi saja sudah lompatan besar. Baris di antaranya dikosongkan, bukan dianggap aksi korporasi */
exports.bersih = (d, c0) => {
  const c = c0.slice(), jauh = (r, b) => r > b || r < 1 / b; let p = -1; for (let i = 0; i < c.length; i++) { if (!(c[i] > 0)) continue; if (p >= 0 && c[p] > 10 && d[i] - d[p] <= 10 && jauh(c[i] / c[p], 1.6)) { let j = i + 1; while (j < c.length && j <= i + 5 && !(c[j] > 0 && !jauh(c[j] / c[p], 1.35))) j++; if (j < c.length && j <= i + 5 && jauh(c[j] / c.slice(i, j).findLast((x) => x > 0), 1.6)) { for (let k = i; k < j; k++) c[k] = null; i = j; } } p = i; } return c;
};
// l: riwayat panjang atau null, b: dua tahun terakhir. Bagian lama dikalikan supaya bertemu di bulan pertama b
exports.sambung = (l, b) => { const i = l ? b.m - l.m : 0; if (!l || i <= 0 || !(l.c[i] > 0)) return b; const k = b.c[0] / l.c[i]; return { m: l.m, c: [...l.c.slice(0, i).map((x) => x * k), ...b.c] }; };
// Sampai bulan `akhir`: yang masih diperdagangkan diisi harga terakhirnya, yang berhenti dipotong
exports.sampai = (d, akhir) => { const c = d.c.slice(0, Math.max(0, akhir - d.m + 1)); while (c.length && d.m + c.length - 1 < akhir) c.push(c.at(-1)); return { m: d.m, c }; };
exports.kemas = (d) => { const a = Math.max(0, M0 - d.m), l = d.c.slice(a).map((x) => Math.round(Math.log(x) * 100)); return l.length ? [Math.max(0, d.m - M0), ...l.map((x, i) => (i ? x - l[i - 1] : x))] : null; };
// Isi data/s/<KODE>.json menjadi hari dan closing
exports.buka = (h) => { let t = h.t0; return { d: [t, ...h.dt.map((x) => (t += x))], c: h.c.map((x) => x / h.q) }; };
async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('waktu: data contoh atau tidak ada'); const F = path.join(CACHE, 'bulan-panjang.json'), S = baca(F) || {}, Y = require('./yahoo.cjs'), IX = '^JKSE', sah = (x) => !!x && Number.isInteger(x.m) && Array.isArray(x.c) && x.c.length > 0;
  const P = new Map([...((baca(path.join(OUT, 'lain.json')) || {}).d || []), ...L.stocks].filter((s) => s.mk !== 'us').map((s) => [s.s, s])), B = new Map();
  for (const k of P.keys()) { const h = baca(path.join(OUT, 's', k + '.json')); if (!h || !Array.isArray(h.c) || !h.c.length) continue; const x = exports.buka(h), r = exports.ringkas(x.d, x.c); if (r) B.set(k, r); }
  // Bulan baru dimulai saat bursa sudah buka di bulan itu, bukan menurut kalender
  const kini = Math.max(...[...P.values()].map((s) => bulan(ke(s.day)))), perlu = [IX, ...[...B.keys()].filter((k) => !sah(S[k]) || !(kini - S[k].a < UMUR)).sort((a, b) => sah(S[a]) - sah(S[b]))]; let i = 0, ok = 0, gagal = 0;
  const kerja = async () => { while (i < perlu.length && Date.now() - mulai < 2e5) { const k = perlu[i++]; try { const j = await Y.get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(k === IX ? k : JK(k))}?period1=1072915200&period2=${Math.floor(mulai / 1000)}&interval=1d`), r = j.chart.result[0]; if (r.meta.dataGranularity !== '1d') throw new Error('bukan harian'); const d = exports.ringkas((r.timestamp || []).map((t) => Math.floor((t + 25200) / 86400)), r.indicators.quote[0].close || []); if (d) { S[k] = { a: kini, m: d.m, c: d.c.map((x) => +x.toPrecision(6)) }; ok++; } } catch (e) { gagal++; } } };
  await Promise.all(Array.from({ length: 5 }, kerja)); if (ok) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(F, JSON.stringify(S)); }
  const o = { v: 1, at: L.at, m0: M0, n: kini - M0 + 1, ix: null, s: {} }, pendek = [...B.keys()].filter((k) => !sah(S[k])).length; if (sah(S[IX])) o.ix = exports.kemas(exports.sampai(S[IX], kini));
  for (const [k, b] of B) { const s = P.get(k), d = exports.sampai(exports.sambung(sah(S[k]) ? S[k] : null, b), s.old ? bulan(ke(s.day)) : kini); if (!s.old && s.p > 0 && d.c.length) d.c[d.c.length - 1] = s.p; const x = d.c.length > 1 && exports.kemas(d); if (x && x.length > 2) o.s[k] = x; }
  const n = Object.keys(o.s).length, info = `${n} dari ${P.size} emiten, ${pendek} tanpa riwayat panjang, ${ok} diambil, ${gagal} gagal, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`; // yang belum lengkap tidak terbit: layarnya menyebut semua emiten
  if (!H.utuh(o) || n < P.size * CUKUP || pendek > P.size * (1 - LENGKAP)) { process.exitCode = 1; return console.log(`waktu belum lengkap: ${info}`); }
  fs.writeFileSync(path.join(OUT, 'waktu.json'), JSON.stringify(o)); console.log(`waktu: ${o.n} bulan, ${info}`);
}
if (require.main === module) main();
