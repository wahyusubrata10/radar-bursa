/* Edge metrics untuk semua saham BEI: Stealth Absorption, Trap Risk, Anchored Accumulation Cost, rotasi free float, dan bahan radar laggard. Tidak mengambil apa pun: harga dari data/s/, rekam jejak dari simpanan harga lima tahun.
   node pipeline/edge.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Keluaran: data/edge.json { v, at, hari, d: { KODE: {...} }, ff: [[tanggal, sumber]], hsc: { per, u, d: { KODE: % } }, rk }. Rumus dan bentuk isinya di site/edge-hitung.js, daftar grup di site/groups.js, free float di free-float.json */
const fs = require('fs'), path = require('path'), E = require('../site/edge-hitung.js'), T = require('../site/tema-hitung.js'), J = require('./jejak.cjs'), { bahan } = require('./pola.cjs'), { jk: JK } = require('./emiten.cjs');
const KUNCI = ['stealth', 'stealth100', 'prime', 'rusak', 'jauh', 'trapM', 'trapH', 'laggard', 'leader', 'kill'], ARAH = { rusak: -1, trapM: -1, trapH: -1, kill: -1 }, HARI = [5, 10, 20]; exports.KUNCI = KUNCI;
const GRUP = T.SEMUA.filter((t) => t.mk === 'id').map((t) => ({ id: t.id, a: t.a }));

// Candle yang masih berjalan dibuang; h: isi data/s/KODE.json
exports.deret = (h) => { const n = h.c.length - (h.open ? 1 : 0), o = { q: h.q || 1, t: [] }; let t = h.t0; o.t.push(t); for (const x of h.dt) o.t.push((t += x)); for (const k of ['o', 'h', 'l', 'c', 'vol']) o[k] = h[k].slice(0, n); o.t = o.t.slice(0, n); return o; };
/* Satu saham. s: butir latest.json atau lain.json, F: isi free-float.json. Jumlah saham beredar dari market cap dibagi harga */
exports.satu = (d, s, F) => {
  const n = d.c.length - 1; if (n + 1 < E.MIN) return null; const a = E.stealth(d), t = E.trap(d), c = E.cost(d), g = E.gerak(d), f = F.t[s.s], sh = s.f && s.f.mc > 0 && s.p > 0 ? s.f.mc / s.p : 0, r = d.vol[n] > 0 ? E.rotasi(d.vol, sh, f ? f[0] : null) : null, w = E.pos52(d.c[n] / d.q, s.lo, s.hi);
  return { s: a ? [a.skor, a.mask] : 0, t: t ? [t.skor, t.mask] : 0, a: c ? [+c.harga.toPrecision(6), c.jarak, c.zona, d.t[c.a], c.jenis] : 0, r: r ? [r.r1, r.r3, r.est ? 0 : f[0], r.est ? 0 : f[1]] : 0, g: g && g.rv != null ? [g.d, g.rv, +g.brk, g.r3, g.r5, +g.utuh] : 0, w: w == null ? null : Math.round(w) };
};
/* Rekam jejak. Kejadian: hari pertama syaratnya terpenuhi sesudah lima sesi tidak. Leader dan laggard dinilai bersama semua anggota grup di tanggal yang sama */
exports.peristiwa = (B, kode) => {
  const H = new Map(), K = B.map(() => Object.fromEntries(KUNCI.map((k) => [k, []]))), akhir = B.map(() => ({})), catat = (no, k, i) => { const l = akhir[no][k]; if (l == null || i - l > 5) K[no][k].push(i); akhir[no][k] = i; };
  B.forEach((b, no) => { const d = b.d; for (let i = 60; i < d.c.length; i++) {
    const a = E.stealth(d, i), t = E.trap(d, i), c = E.cost(d, i), g = E.gerak(d, i); if (E.lolosStealth(a)) catat(no, 'stealth', i); if (a && a.skor === 100) catat(no, 'stealth100', i); if (t && t.level === 1) catat(no, 'trapM', i); if (t && t.level === 2) catat(no, 'trapH', i); if (c && c.zona) catat(no, ['', 'prime', 'rusak', 'jauh'][c.zona], i); if ((c && c.zona === 2) || (t && t.level === 2)) catat(no, 'kill', i);
    if (g && b.cair(i)) (H.get(d.t[i]) || H.set(d.t[i], new Map()).get(d.t[i])).set(kode[no], { ...g, trap: t ? t.level : null, val: 1, no, i });
  } });
  for (const [, m] of [...H].sort((a, b) => a[0] - b[0])) { const L = new Set(), A = new Set(); for (const x of E.radar(GRUP, (k) => m.get(k) || null, 0)) { x.leader.forEach((k) => L.add(k)); x.laggard.forEach((k) => A.add(k)); } for (const k of L) catat(m.get(k).no, 'leader', m.get(k).i); for (const k of A) catat(m.get(k).no, 'laggard', m.get(k).i); }
  return K;
};
// { dari, saham, d: { kunci: [kejadian, [beda, sesuai arah %, saham lain %, cap] per 5, 10, 20 hari] } }, bentuknya sama dengan swing.json
exports.rekam = (S) => { const r = HARI.map((M) => J.rekam(S, KUNCI, (k) => ARAH[k] || 1, { M })); if (r.some((x) => !x || x.saham < 60)) return null; const d = {}; for (const k of KUNCI) if (r.every((x) => x.d[k] && x.d[k].n >= 100)) d[k] = [r[1].d[k].n, ...r.map((x) => { const y = x.d[k]; return [y.beda, y.kena, y.acak, y.cap]; })]; return { dari: r[1].dari, saham: r[1].saham, d }; };
/* Porsi yang sempat turun 10% dari closing dalam 20 hari berikutnya, dibanding semua saham di tanggal yang sama: { kunci: [sinyal %, saham lain %] } */
exports.turun = (B, K, N = 20, batas = .9) => {
  const F = B.map(({ d }) => { const f = new Array(d.c.length).fill(null); for (let i = 60; i + N < d.c.length; i++) { let m = Infinity; for (let j = i + 1; j <= i + N; j++) if (d.l[j] < m) m = d.l[j]; f[i] = m <= d.c[i] * batas ? 1 : 0; } return f; }), H = new Map(), r = {};
  B.forEach(({ d }, no) => F[no].forEach((x, i) => { if (x == null) return; const y = H.get(d.t[i]) || H.set(d.t[i], [0, 0]).get(d.t[i]); y[0] += x; y[1]++; }));
  for (const k of KUNCI) { let n = 0, a = 0, b = 0; K.forEach((x, no) => { for (const i of x[k]) { const f = F[no][i], y = f == null ? null : H.get(B[no].d.t[i]); if (!y || y[1] < 40) continue; n++; a += f; b += (y[0] - f) / (y[1] - 1); } }); if (n >= 100) r[k] = [Math.round((a / n) * 100), Math.round((b / n) * 100)]; }
  return r;
};
const utuhRk = (r) => !!r && r.dari > 0 && !!r.d && Object.entries(r.d).every(([k, x]) => KUNCI.includes(k) && Array.isArray(x) && x.length === 4 && x.slice(1).every((y) => y.length === 4 && y.every(Number.isFinite))); exports.utuhRk = utuhRk;
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')), F = baca(path.join(__dirname, 'free-float.json')); if (!L || L.demo || !F) return console.log('edge: data contoh atau tidak ada'); const d = {}, tgl = new Map(); let galat = 0;
  for (const s of new Map([...((baca(path.join(OUT, 'lain.json')) || {}).d || []), ...L.stocks].filter((x) => x.mk !== 'us' && !x.old).map((x) => [x.s, x])).values()) { try { const h = baca(path.join(OUT, 's', `${s.s}.json`)); if (!h) continue; const x = exports.deret(h), y = exports.satu(x, s, F); if (!y || !E.utuhSatu(y)) continue; const t = x.t.at(-1); d[s.s] = [t, y]; tgl.set(t, (tgl.get(t) || 0) + 1); } catch (e) { galat++; } }
  if (Object.keys(d).length < 100) return console.log(`edge gagal: hanya ${Object.keys(d).length} emiten`);
  // Candle terakhirnya harus dari hari bursa yang sama dengan kebanyakan emiten
  const akhir = [...tgl].sort((a, b) => b[1] - a[1])[0][0]; for (const k in d) if (d[k][0] !== akhir) delete d[k]; else d[k] = d[k][1];
  let rk = null; try { const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), l = L.stocks.filter((s) => s.mk === 'id' && !s.tb && h[JK(s.s)] && Array.isArray(h[JK(s.s)].t)).map((s) => [s.s, bahan(h[JK(s.s)], false, 1)]).filter((x) => x[1]), P = exports.peristiwa(l.map((x) => x[1]), l.map((x) => x[0])); rk = exports.rekam(l.map((x, i) => ({ ...x[1], k: P[i] }))); if (rk) rk.turun = exports.turun(l.map((x) => x[1]), P); } catch (e) { console.log('edge, rekam jejak:', e.message); }
  const f = path.join(SIMPAN, 'edge-rk.json'); if (utuhRk(rk)) try { fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(f, JSON.stringify(rk)); } catch (e) { console.log('edge, simpanan:', e.message); } else { rk = baca(f); if (!utuhRk(rk)) rk = null; }
  const o = { v: 1, at: L.at, hari: new Date(akhir * 864e5).toISOString().slice(0, 10), d, ff: F.s, hsc: F.hsc, rk }; if (!E.utuh(o)) { process.exitCode = 1; return console.log('edge gagal: hasil tidak utuh'); } fs.writeFileSync(path.join(OUT, 'edge.json'), JSON.stringify(o));
  const n = (f2) => Object.values(d).filter(f2).length; console.log(`edge: ${Object.keys(d).length} emiten, ${o.hari}. Stealth ${n((x) => x.s && E.lolosStealth({ skor: x.s[0], mask: x.s[1] }))}, Trap High ${n((x) => x.t && E.tingkat(x.t[0]) === 2)}, Prime Pullback ${n((x) => x.a && x.a[2] === 1)}, rotasi n/a ${n((x) => !x.r)}, rekam jejak ${rk ? Object.keys(rk.d).length : 0}, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
