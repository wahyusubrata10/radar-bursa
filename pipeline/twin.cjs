/* Chart Twin harian: untuk tiap saham BEI likuid dicari 40 potongan chart paling mirip di riwayat semua saham sejak 2005, beserta 60 hari bursa sesudahnya.
   node pipeline/twin.cjs [--out site/data]    Riwayatnya pipeline/twin-pustaka.bin (dibuat twin-uji.cjs --pustaka, sekali setahun), saham yang dicari dari data/s
   data/t/KODE.json { v, day, w: { 20|60|120: { q: [log harga x 1000 relatif hari ini, tiap 1/2/4 hari], t: [{ s, d: tanggal, r: korelasi %, g: skala, l: [sebelum], m: [sesudah, tiap 2 hari] }] } } }
   data/twin.json: { v, day, d: { KODE: [p10, p25, p50, p75, p90 dalam %, jumlah twin yang naik], jendela 60 hari dan 60 hari sesudahnya }, uji } dengan rekam jejak dari twin-model.json */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), G = require('./bagger.cjs'), H = require('../site/twin-hitung.js'), LANGKAH = 5, VOL = .15;
/* Pustaka: gzip dari [panjang kepala uint32][kepala JSON { kal, s: [[kode, awal, panjang]] }][int16 selisih log harga x 1000, menurut byte rendah lalu tinggi][bit layak per LANGKAH hari] */
exports.kemas = (kal, S) => {
  const kode = Object.keys(S), n = kode.reduce((a, k) => a + S[k].y.length, 0), lo = Buffer.alloc(n), hi = Buffer.alloc(n), nb = Math.ceil(kal.length / LANGKAH / 8), bit = Buffer.alloc(nb * kode.length); let p = 0;
  kode.forEach((k, i) => { let z = 0; for (const x of S[k].y) { const v = Math.round(x * 1000), d = (v - z) & 0xffff; lo[p] = d & 255; hi[p++] = d >> 8; z = v; } for (const t of S[k].ok) bit[i * nb + ((t / LANGKAH) >> 3)] |= 1 << ((t / LANGKAH) & 7); });
  const kp = Buffer.from(JSON.stringify({ kal: kal.map((x, i) => (i ? x - kal[i - 1] : x)), s: kode.map((k) => [k, S[k].a, S[k].y.length]) })), u = Buffer.alloc(4); u.writeUInt32LE(kp.length); return zlib.gzipSync(Buffer.concat([u, kp, lo, hi, bit]), { level: 9 });
};
exports.buka = (buf) => {
  const b = zlib.gunzipSync(buf), nk = b.readUInt32LE(0), { kal: dk, s } = JSON.parse(b.toString('utf8', 4, 4 + nk)); let z = 0; const kal = dk.map((x) => (z += x)), n = s.reduce((a, x) => a + x[2], 0), o = 4 + nk, nb = Math.ceil(kal.length / LANGKAH / 8); let p = 0;
  return { kal, s: s.map(([k, a, m], i) => { const y = new Float32Array(m); let v = 0; for (let j = 0; j < m; j++, p++) { const d = b[o + p] | (b[o + n + p] << 8); v += d > 32767 ? d - 65536 : d; y[j] = v / 1000; } const ok = []; for (let t = 0; t < kal.length; t += LANGKAH) if (b[o + 2 * n + i * nb + ((t / LANGKAH) >> 3)] & (1 << ((t / LANGKAH) & 7))) ok.push(t); return { k, a, y, ok }; }) };
};
/* Semua potongan sepanjang W hari yang layak. Potongan yang lebih dari 40% harinya tidak bergerak dilewati */
exports.rak = (P, W) => {
  const max = P.s.reduce((a, x) => a + x.ok.length, 0), B = new Float32Array(max * H.TITIK), si = new Int32Array(max), ti = new Int32Array(max), sd = new Float32Array(max); let n = 0;
  const l = []; P.s.forEach((x, i) => { for (const t of x.ok) l.push([t, i]); }); l.sort((a, b) => a[0] - b[0]);
  for (const [t, i] of l) { const x = P.s[i], e = t - x.a, a = e - W + 1; if (a < 0 || e >= x.y.length || !exports.hidup(x.y, a, W) || !H.bentuk(x.y, a, W, B, n * H.TITIK)) continue; si[n] = i; ti[n] = t; sd[n] = Math.log(H.gejolak(x.y, a, W)); n++; }
  return { W, n, B, si, ti, sd };
};
exports.hidup = (y, a, W) => { let g = 0; for (let j = a + 1; j < a + W; j++) if (Math.abs(y[j] - y[j - 1]) > 1e-4) g++; return g >= W * .6; };
/* 40 potongan termirip. sampai: hari terakhir yang boleh dipakai (potongan dan 60 hari sesudahnya harus selesai sebelum itu).
   Satu episode satu wakil: saham sama dalam jarak W hari dilewati. Satu kejadian pasar paling banyak 3 wakil dalam 20 hari bursa, supaya mis. dasar Maret 2020 tidak mengisi separuh daftar */
const KOLAM = 4000, BIN = 1024;
exports.cari = (R, q, sd, sampai, n = H.N) => {
  const D = H.TITIK, lsd = Math.log(sd), B = R.B, V = (R.v ||= new Float32Array(R.n)), hg = new Int32Array(BIN + 1); let m = 0;
  for (let i = 0, p = 0; i < R.n && R.ti[i] <= sampai; i++, p += D, m++) { let c = 0; for (let j = 0; j < D; j += 4) c += q[j] * B[p + j] + q[j + 1] * B[p + j + 1] + q[j + 2] * B[p + j + 2] + q[j + 3] * B[p + j + 3]; c -= VOL * Math.abs(lsd - R.sd[i]); V[i] = c; if (c > 0) hg[Math.min(BIN, Math.floor(c * BIN))]++; }
  let b = BIN, a = 0; while (b >= 0 && a < KOLAM) a += hg[b--]; const bt = (b + 1) / BIN, u = []; for (let i = 0; i < m; i++) if (V[i] >= bt && V[i] > 0) u.push(i); u.sort((x, y) => V[y] - V[x]);
  const o = []; for (const i of u) { let dekat = 0, sama = false; for (const x of o) { const d = Math.abs(R.ti[x] - R.ti[i]); if (R.si[x] === R.si[i] && d < R.W) { sama = true; break; } if (d < 20) dekat++; } if (sama || dekat >= 3) continue; o.push(i); if (o.length === n) break; } return o;
};
const iso = (h) => new Date(h * 864e5).toISOString().slice(0, 10), mili = (x) => Math.round(x * 1000);
exports.satu = (P, R, y, sampai) => { const W = R.W, a = y.length - W, st = W / 20 < 2 ? 1 : W / 60 < 2 ? 2 : 4; if (a < 0 || !exports.hidup(y, a, W)) return null; const b = H.bentuk(y, a, W); if (!b) return null; const sd = H.gejolak(y, a, W), lalu = (z, e, g = 1) => { const o = []; for (let j = W - st; j > 0; j -= st) o.push(mili((z[e - j] - z[e]) * g)); return [...o, 0]; };
  const l = exports.cari(R, b, sd, sampai); if (l.length < H.N) return null; const t = l.map((i) => { const x = P.s[R.si[i]], e = R.ti[i] - x.a, g = sd / Math.exp(R.sd[i]), m = []; for (let j = 2; j <= H.MAJU; j += 2) m.push(mili(x.y[Math.min(x.y.length - 1, e + j)] - x.y[e])); let r = 0; for (let j = 0; j < H.TITIK; j++) r += b[j] * R.B[i * H.TITIK + j]; return { s: x.k, d: iso(P.kal[R.ti[i]]), r: Math.round(r * 100), g: +g.toFixed(2), l: lalu(x.y, e, g), m }; }); return { q: lalu(y, y.length - 1), t: t.sort((a, z) => z.r - a.r) }; };
function main() {
  const i = process.argv.indexOf('--out'), OUT = path.resolve(i < 0 ? path.join(__dirname, '..', 'site/data') : process.argv[i + 1]), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch (e) { return null; } };
  const L = baca('latest.json'); if (!L || L.demo) return console.log('twin: data contoh atau tidak ada'); const P = exports.buka(fs.readFileSync(path.join(__dirname, 'twin-pustaka.bin'))), R = H.JENDELA.map((W) => exports.rak(P, W)), sampai = P.kal.length - 1 - H.MAJU, k = [], d6 = {}; let day = ''; fs.mkdirSync(path.join(OUT, 't'), { recursive: true });
  for (const s of [...L.stocks, ...((baca('lain.json') || {}).d || [])]) { if (s.mk === 'us' || s.old || k.includes(s.s) || !(s.val >= 5e8) || !(s.p > 50)) continue; const h = baca(`s/${s.s}.json`); if (!h || !Array.isArray(h.c)) continue; const x = G.tutup(h), g = G.seri(x.d, x.c, x.v), y = g.c.map(Math.log), w = {}; if (y.length < H.JENDELA[0] + 1) continue; for (const r of R) { const o = exports.satu(P, r, y, sampai); if (o) { w[r.W] = o; if (r.W === 60) { const q = H.ringkas(o.t, 60); d6[s.s] = [...[q.p10, q.p25, q.p50, q.p75, q.p90].map((z) => +(z * 100).toFixed(1)), q.naik]; } } } if (!w[60]) continue; const d = iso(x.d.at(-1)); if (d > day) day = d; fs.writeFileSync(path.join(OUT, 't', s.s + '.json'), JSON.stringify({ v: 1, day: d, p: s.p, w })); k.push(s.s); }
  if (k.length < 50) { process.exitCode = 1; return console.log(`twin gagal: hanya ${k.length} saham`); } fs.writeFileSync(path.join(OUT, 'twin.json'), JSON.stringify({ v: 1, day, d: d6, uji: JSON.parse(fs.readFileSync(path.join(__dirname, 'twin-model.json'), 'utf8')) })); console.log(`twin: ${k.length} saham, ${R.map((r) => r.n).join('/')} potongan, ${day}, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
exports.LANGKAH = LANGKAH; if (require.main === module) main();
