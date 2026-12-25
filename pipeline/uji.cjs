// Menguji putusan layar pada harga asli 5 tahun: node pipeline/uji.cjs [--out site/data] [--batas detik] [--paksa]
// Tiap hari di masa lalu dinilai ulang hanya dengan data yang sudah diketahui hari itu, lalu dibandingkan dengan asal pilih saham lain di hari yang sama.
const { jk: JK } = require('./emiten.cjs');
const fs = require('fs'), path = require('path'), os = require('os'); const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const RB = require('./load.cjs'), P = require('./plain.cjs'), FU = require('./fund.cjs'), { zones } = require('./zona.cjs'), { nasib, BELI, JUAL, TAHAN, ANTRE } = require('./nasib.cjs'), { RESEP, ambil, lolos, urutkan } = require('./resep.cjs'), { SINYAL, sinyal } = require('./sinyal.cjs');
const { D, E, F, A, M, I } = RB; const ok = Number.isFinite, r2 = (x) => (ok(x) ? Math.round(x * 100) / 100 : null);
const JENDELA = 490, AWAL = 251, BABAK = 250, PANAS = 10; // riwayat dua tahun seperti di layar; dihitung per babak setahun, terbaru dulu
const hariKe = (t) => Math.floor((t + 25200) / 86400), tgl = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
D.settings.regimeFilter = true;

// ---------- Data ----------
const rapi = (x, saham) => { // buang baris kosong; lompatan yang mustahil di BEI berarti riwayat sebelumnya belum disesuaikan
  const o = { t: [], o: [], h: [], l: [], c: [], v: [] }; let p = null;
  for (let i = 0; i < x.t.length; i++) { if (['o', 'h', 'l', 'c'].some((q) => !ok(x[q][i]))) continue; const r = p ? x.c[i] / p : 1; if (saham && (r > 1.36 || r < 0.64)) for (const q in o) o[q] = []; p = x.c[i]; for (const q in o) o[q].push(q === 'v' ? x.v[i] || 0 : x[q][i]); }
  return o;
};
const muat = (m, fund) => {
  const ih = rapi(m['^JKSE']), fx = rapi(m['IDR=X']), kal = ih.t.map(hariKe); const rows = [];
  for (const u of D.BASE_UNIVERSE) { const x = m[JK(u.sym)]; if (!x) continue; const cd = rapi(x, true); if (cd.c.length < 300) continue; const pecah = Object.values((x.ev && x.ev.splits) || {}).filter((s) => s.numerator > 0 && s.denominator > 0).map((s) => [tgl(hariKe(s.date)), s.numerator / s.denominator]); const bagi = x.ev && Object.values(x.ev.dividends || {}).map((q) => [hariKe(q.date), q.amount]); if (bagi && bagi.length) { const ke = new Map(cd.t.map((t, i) => [hariKe(t), i])); cd.dv = {}; for (const [d, a] of bagi) if (a > 0 && ke.has(d)) cd.dv[ke.get(d)] = a; } rows.push({ sym: u.sym, sector: u.sector, cd, pecah, bagi, raw: fund[u.sym] ? fund[u.sym].v : null }); }
  return { ih, fx, kal, rows };
};
// Yang butuh semua saham sekaligus: suasana pasar, peringkat kekuatan, dan laporan keuangan yang sudah terbit di tiap tanggal
const siap = ({ ih, fx, kal, rows }) => {
  const ix = rows.map((r) => new Map(r.cd.t.map((t, i) => [hariKe(t), i]))); const reg = M.regimeSeries(ih, rows.map((r) => r.cd)); const rs = rows.map(() => ({})), lead = rows.map(() => ({})), lap = {};
  for (let i = AWAL; i < kal.length; i++) {
    const a = []; rows.forEach((r, ri) => { const k = ix[ri].get(kal[i]); if (k === undefined || k < 120) return; const c = r.cd.c, p = (q) => (k >= q ? c[k] / c[k - q] - 1 : 0); a.push([ri, 0.4 * p(63) + 0.2 * p(126) + 0.2 * p(189) + 0.2 * p(250)]); });
    a.sort((x, y) => x[1] - y[1]); const cnt = {}; a.forEach((x, j) => { rs[x[0]][i] = Math.max(1, Math.min(99, Math.round(((j + 1) / a.length) * 99))); });
    for (let j = a.length - 1; j >= 0; j--) { const s = rows[a[j][0]].sector; cnt[s] = (cnt[s] || 0) + 1; if (cnt[s] <= 3) lead[a[j][0]][i] = 1; }
  }
  const kurs = []; let z = 0, now = NaN; for (const d of kal) { while (z < fx.t.length && hariKe(fx.t[z]) <= d) now = fx.c[z++]; kurs.push(now); }
  // Jumlah saham dari Yahoo sudah disesuaikan ke pemecahan saham, termasuk laporan lama. Yang belum: pemecahan setelah laporan terbaru.
  const kali = rows.map((r) => { if (!r.raw) return 1; const t = ['annual', 'quarterly', 'trailing'].flatMap((q) => r.raw.d[q + 'OrdinarySharesNumber'] || []).map((x) => x[0]).sort().pop(); return r.pecah.reduce((a, [d, x]) => (t && d > t ? a * x : a), r.skala || 1); });
  for (let i = AWAL; i < kal.length; i += 5) { const o = (lap[i] = {}); rows.forEach((r, ri) => { if (!r.raw) return; const cur = r.raw.cur, v = FU.derive(r.raw, { price: kali[ri], fx: cur === 'IDR' ? 1 : cur === 'USD' ? kurs[i] : NaN, noVal: r.noVal, date: tgl(kal[i]) }); if (v) o[ri] = v; }); }
  return { reg, rs, lead, lap };
};

// ---------- Putusan per saham per hari ----------
// Mengikuti langkah pack() di build.cjs: rencana, area beli yang dipangkas, lalu putusan dengan kelonggaran bila kemarin menarik.
const penilai = (dt, pra, intip) => {
  const { ih, kal, rows } = dt; const ix = rows.map((r) => new Map(r.cd.t.map((t, i) => [hariKe(t), i]))); const sek = {}; rows.forEach((r, ri) => (sek[r.sector] ||= []).push(ri));
  const med = (a) => { a = a.filter((x) => ok(x) && x > 0).sort((x, y) => x - y); return a.length >= 3 ? a[Math.floor(a.length / 2)] : NaN; };
  const nilai = (ri, i) => { const v = (pra.lap[AWAL + Math.floor((i - AWAL) / 5) * 5] || {})[ri], k = ix[ri].get(kal[i]); if (!v || k === undefined) return null; const p = rows[ri].cd.c[k], g = rows[ri].bagi, lalu = kal[i] - 365; return { ...v, pe: v.pe * p, pb: v.pb * p, marketCap: v.marketCap * p, divYield: g ? (g.reduce((a, q) => a + (q[0] > lalu && q[0] <= kal[i] ? q[1] : 0), 0) / p) * 100 : v.divYield / p, fcfYield: v.fcfYield / p }; };
  const ingat = new Map(), sektor = (s, i) => { const q = s + '|' + i; if (!ingat.has(q)) { const a = sek[s].map((ri) => nilai(ri, i)).filter(Boolean); ingat.set(q, [med(a.map((x) => x.pe)), med(a.map((x) => x.pb))]); } return ingat.get(q); };
  return (ri, i, before) => {
    const r = rows[ri], k = ix[ri].get(kal[i]); if (k === undefined || k < 250) return null; const cd = {}; for (const q in r.cd) if (q !== 'dv') cd[q] = r.cd[q].slice(Math.max(0, k + 1 - JENDELA), k + 1); const n = cd.c.length; if (!cd.v[n - 1]) return null;
    const Fx = F.compute(cd, { daily: true }); if (!Fx) return null; const f = Fx.f, reg = pra.reg.get(kal[i]); f.rsIhsg3m = f.perf3m - (ih.c[i] / ih.c[i - 63] - 1) * 100; f.rsRating = pra.rs[ri][i]; f.sectorLeader = !!pra.lead[ri][i]; f.regimeScore = reg;
    const v = nilai(ri, i); if (v) { for (const q in v) if (typeof v[q] === 'number') f[q] = v[q]; f.qualityScore = A.qualityScore(v, r.sector); const [mp, mb] = sektor(r.sector, i); f.peVsSector = f.pe > 0 && mp ? f.pe / mp : NaN; f.pbVsSector = f.pb > 0 && mb ? f.pb / mb : NaN; }
    A.bandar(cd, f, null); const p = A.plan(cd, Fx), s = { sym: r.sym, sector: r.sector, cd, F: Fx, f, plan: p }; s.scoreObj = A.score(f, p); if (RB.RK) { s.goreng = RB.RK.goreng(s); f.gorengScore = s.goreng.score; }
    const rep = P.report(s), sc = P.total(rep); M.regime = { score: reg }; const rules = E.pickRules(), rr = Math.max(1.3, rules.minRR), now = cd.c[n - 1], asli = p.entry && p.entry.slice();
    if (p.bias > 0 && p.targets.length) { const e = p.entry, top = ((p.targets[0] + rr * p.invalid) * JUAL) / (1 + rr) / BELI, t = A.tick(top); if (top >= e[0]) e[1] = Math.max(e[0], Math.min(e[1], Math.floor(top / t + 1e-9) * t)); }
    const pt = P.verdict(s, sc, rr, rules, now, before); const o = { i, ri, k, v: pt.v, wait: pt.wait, sc, now, atr: f.atr, val: f.medValue20, plan: p.bias > 0 && p.targets.length ? { lo: p.entry[0], hi: p.entry[1], cut: p.invalid, t1: p.targets[0] } : null, sg: sinyal(f) };
    if ((i - AWAL) % 5 === 0 && f.medValue20 >= 1e9) { // resep diuji sekali seminggu, memakai isi kartu yang sama dengan latest.json
      const Z = zones(cd, Fx.st ? Fx.st.piv : [], I.atr(cd.h, cd.l, cd.c, 14), n - 1, { tick: A.tick }), at = [...Z.inside, ...Z.sup].find((q) => q.lo <= now), up = Z.res.find((q) => q.lo > now);
      const kartu = { s: r.sym, p: now, hi: f.hi52, sc, v: pt.v, rep, val: Math.round(f.medValue20), f: { pe: r2(f.pe), div: r2(f.divYield), nm: r2(f.netMargin) }, x: { rs: Math.round(f.rsRating) || 0, at: r2(f.atrPct), lt: at ? r2(Math.max(0, now / at.hi - 1) * 100) : null, ap: up ? r2((up.lo / now - 1) * 100) : null } };
      o.resep = Object.fromEntries(Object.entries(RESEP).filter(([, q]) => lolos(kartu, q)).map(([id, q]) => [id, ambil(kartu, q.urut[0])]));
    }
    if (intip) intip(o, s, rep, asli);
    return o;
  };
};
const babak = (kal) => { const o = []; for (let b = kal.length; b > AWAL; b -= BABAK) o.push([Math.max(AWAL, b - BABAK), b]); return o; };
const satuBabak = (nilai, ri, [a, b], simpan) => { let before = false; for (let i = Math.max(AWAL, a - PANAS); i < b; i++) { const o = nilai(ri, i, before); if (!o) continue; before = o.v === 'menarik' || !!o.wait; if (i >= a) simpan(o); } };

// ---------- Hitungan ----------
const rata = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), per = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * q))] : NaN; };
// Transaksi dalam 20 hari bursa yang sama saling mirip, jadi dihitung sebagai satu pengamatan
const ujiT = (a) => { const g = new Map(); for (const x of a) if (ok(x.d)) { const b = Math.floor(x.i / 20); (g.get(b) || g.set(b, []).get(b)).push(x.d); } const m = [...g.values()].map(rata), n = m.length, r = rata(m), sd = Math.sqrt(m.reduce((s, x) => s + (x - r) ** 2, 0) / (n - 1)); return { r, t: n > 2 && sd > 0 ? r / (sd / Math.sqrt(n)) : 0, n }; };
const sepuluh = (a) => { const s = a.reduce((x, y) => x + y, 0); if (!s) return a.map(() => null); const w = a.map((x) => (x / s) * 10), o = w.map(Math.floor); let sisa = 10 - o.reduce((x, y) => x + y, 0); w.map((x, i) => [x - o[i], i]).sort((x, y) => y[0] - x[0]).slice(0, sisa).forEach(([, i]) => o[i]++); return o; };
exports.CAP = { sedikit: 'contoh terlalu sedikit', lebih: 'ada tanda baik', sama: 'belum lebih baik dari asal pilih', buruk: 'lebih buruk dari asal pilih' };
// Memuji butuh bukti lebih kuat (3,5) daripada mengeluh (2,7): sudah puluhan ragam dicoba di harga yang sama, dan saham yang tumbang tidak ada di daftar
const cap = (a, n) => { const u = ujiT(a); if (n < 30 || u.n < 8) return exports.CAP.sedikit; const i = a.map((x) => x.i).sort((x, y) => x - y), tengah = i[i.length >> 1], b = [a.filter((x) => x.i < tengah), a.filter((x) => x.i >= tengah)].map((x) => ujiT(x).r); return u.t > 3.5 && b.every((x) => x > 0) ? exports.CAP.lebih : u.t < -2.7 && b.every((x) => x < 0) ? exports.CAP.buruk : exports.CAP.sama; };
const d1 = (x) => (ok(x) ? Math.round(x * 10) / 10 : null);

const ringkas = (dt, semua, { tukar = false, benih = 7 } = {}) => {
  const { kal, rows } = dt; const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647; const hari = new Map(); for (const x of semua) (hari.get(x.i) || hari.set(x.i, []).get(x.i)).push(x);
  const cukup = (x) => x.k + 1 + ANTRE + TAHAN + 1 < rows[x.ri].cd.c.length; // hanya saran yang waktunya sudah habis, apa pun hasilnya
  const tr = [], bebas = {}; let lewat = 0;
  for (const i of [...hari.keys()].sort((a, b) => a - b)) { const cair = hari.get(i).filter((y) => y.val >= 1e9 && y.atr > 0 && cukup(y));
    for (const x of hari.get(i)) {
      if (x.v !== 'menarik' || !cukup(x) || x.k < (bebas[x.ri] || 0)) continue; const lain = cair.filter((y) => y !== x); if (!lain.length) continue;
      const tiru = () => { const y = lain[Math.floor(acak() * lain.length)], q = (v) => A.rt(y.now + ((v - x.now) / x.atr) * y.atr); return nasib(rows[y.ri].cd, y.k + 1, { lo: q(x.plan.lo), hi: q(x.plan.hi), cut: q(x.plan.cut), t1: q(x.plan.t1) }); };
      const z = tukar ? tiru() : nasib(rows[x.ri].cd, x.k + 1, x.plan); if (z.hasil === 'lewat') { lewat++; continue; } bebas[x.ri] = z.k + 1;
      const w = []; for (let q = 0; q < 15; q++) { const y = tiru(); if (y.hasil !== 'lewat') w.push(y); } const bag = (h) => (w.length ? w.filter((y) => y.hasil === h).length / w.length : NaN);
      tr.push({ i, h: z.hasil, y: z.pct, d: w.length ? z.pct - rata(w.map((y) => y.pct)) : NaN, at: bag('target'), ar: bag('rugi'), ah: bag('habis'), au: w.length ? w.filter((y) => y.pct > 0).length / w.length : NaN });
    } }
  const jml2 = (l) => l.filter((x) => x.y > 0).length; const n = tr.length, jml = (h) => tr.filter((x) => x.h === h).length, [target, rugi, habis] = sepuluh(['target', 'rugi', 'habis'].map(jml)), ac = tr.filter((x) => ok(x.at)), [acakTarget, acakRugi, acakHabis] = sepuluh([rata(ac.map((x) => x.at)) || 0, rata(ac.map((x) => x.ar)) || 0, rata(ac.map((x) => x.ah)) || 0]), y = tr.map((x) => x.y), u = ujiT(tr);
  const rencana = { n, lewat, target, rugi, habis, acakTarget, acakRugi, acakHabis, tengah: d1(per(y, 0.5)), apes: d1(per(y, 0.1)), mujur: d1(per(y, 0.9)), rata: d1(rata(y)), vsAcak: d1(u.r), t: d1(u.t), cap: cap(tr, n), pct: [jml('target'), jml('rugi'), jml('habis')].map((x) => (n ? d1((100 * x) / n) : null)), acakPct: ['at', 'ar', 'ah'].map((q) => d1(100 * rata(ac.map((x) => x[q])))), untung: n ? d1((100 * jml2(tr)) / n) : null, acakUntung: d1(100 * rata(ac.map((x) => x.au))), rataUntung: d1(rata(y.filter((x) => x > 0))), rataRugi: d1(rata(y.filter((x) => x <= 0))) };

  // Resep: tiap lima hari bursa beli sampai 10 teratas di harga buka besok, jual di penutupan hari ke-20. Pembanding: semua saham ramai di hari yang sama.
  const tahan = (x) => { const c = rows[x.ri].cd, j = x.k + 1, m = c.c.length; if (c.h[j] === c.l[j] && c.o[j] / c.c[x.k] > 1.09) return NaN; let e = j + TAHAN - 1; while (e < m - 1 && c.h[e] === c.l[e] && c.c[e] < c.c[e - 1] * 0.94) e++; return ((c.c[e] * JUAL) / (c.o[j] * BELI) - 1) * 100; };
  const R = Object.fromEntries(Object.keys(RESEP).map((id) => [id, { a: [], y: [], b: [] }]));
  for (const [i, l] of hari) { const a = l.filter((x) => x.resep && cukup(x)).map((x) => ({ x, y: tahan(x) })).filter((q) => ok(q.y)); if (a.length < 30) continue; const b = rata(a.map((q) => q.y)), bm = rata(a.map((q) => +(q.y > 0)));
    for (const id in RESEP) { const [j, arah] = RESEP[id].urut, g = a.filter((q) => id in q.x.resep).sort((p, q) => arah * (p.x.resep[id] - q.x.resep[id]) || p.x.ri - q.x.ri).slice(0, 10); if (!g.length) continue; R[id].a.push({ i, d: rata(g.map((q) => q.y)) - b }); R[id].y.push(...g.map((q) => q.y)); R[id].b.push(...g.map(() => bm)); } }
  const resep = {}; for (const id in R) { const { a, y: q, b } = R[id], w = ujiT(a), m = q.length; resep[id] = { nama: RESEP[id].n, n: m, minggu: a.length, untung: m ? Math.round(10 * rata(q.map((x) => +(x > 0)))) : null, acakUntung: m ? Math.round(10 * rata(b)) : null, untungPct: d1(100 * rata(q.map((x) => +(x > 0)))), acakPct: d1(100 * rata(b)), tengah: d1(per(q, 0.5)), apes: d1(per(q, 0.1)), mujur: d1(per(q, 0.9)), vsAcak: d1(w.r), t: d1(w.t), cap: cap(a, m) }; }
  // Sinyal teknikal: dihitung sekali saat baru muncul, beli di harga buka besok, jual di penutupan hari ke-20. Pembanding: semua saham ramai di hari yang sama.
  const sg = Object.fromEntries(Object.keys(SINYAL).map((id) => [id, { a: [], y: [], b: [] }])), dulu = new Map();
  for (const i of [...hari.keys()].sort((a, b) => a - b)) { const l = hari.get(i), baru = new Map(l.map((x) => { const q = dulu.get(x.ri); dulu.set(x.ri, x.sg); return [x, q ? x.sg.filter((id) => !q.includes(id)) : []]; }));
    const a = l.filter((x) => x.val >= 1e9 && cukup(x)).map((x) => ({ x, y: tahan(x) })).filter((q) => ok(q.y)); if (a.length < 30) continue; const b = rata(a.map((q) => q.y)), bm = rata(a.map((q) => +(q.y > 0)));
    for (const id in SINYAL) { const g = a.filter((q) => baru.get(q.x).includes(id)); if (!g.length) continue; sg[id].a.push({ i, d: rata(g.map((q) => q.y)) - b }); sg[id].y.push(...g.map((q) => q.y)); sg[id].b.push(...g.map(() => bm)); } }
  const sinyalUji = {}; for (const id in sg) { const { a, y: q, b } = sg[id], w = ujiT(a), m = q.length; sinyalUji[id] = { n: m, untungPct: m ? d1(100 * rata(q.map((x) => +(x > 0)))) : null, acakPct: m ? d1(100 * rata(b)) : null, vsAcak: d1(w.r), t: d1(w.t), cap: cap(a, m) }; }
  const is = semua.filter(cukup).map((x) => x.i).sort((a, b) => a - b); return { dari: is.length ? tgl(kal[is[0]]) : null, sampai: is.length ? tgl(kal[is[is.length - 1]]) : null, rencana, resep, sinyal: sinyalUji };
};
// Semua hari dalam satu proses (dipakai tes)
const jalankan = (dt) => { const nilai = penilai(dt, siap(dt)), o = []; for (const b of babak(dt.kal)) dt.rows.forEach((r, ri) => satuBabak(nilai, ri, b, (x) => o.push(x))); return o; };
Object.assign(exports, { muat, siap, penilai, babak, satuBabak, ringkas, jalankan, ujiT, sepuluh, cap, AWAL });

if (!isMainThread && workerData && workerData.uji) {
  const { dt, pra, no, dari, batas } = workerData, nilai = penilai(dt, pra);
  luar: for (const [nb, b] of babak(dt.kal).entries()) { const o = []; for (let ri = no; ri < dt.rows.length; ri += dari) { if (Date.now() > batas) break luar; satuBabak(nilai, ri, b, (x) => o.push(x)); } parentPort.postMessage([nb, o]); }
}

const argOut = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); };
if (require.main === module && isMainThread) (async () => {
  const mulai = Date.now(), arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }; const OUT = argOut('--out', 'site/data'), CACHE = argOut('--cache', '.cache'), BATAS = mulai + +arg('--batas', 170) * 1000;
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')); } catch (e) { return null; } }, umur = (f) => { try { return Date.now() - fs.statSync(path.join(CACHE, f)).mtimeMs; } catch (e) { return Infinity; } }; const tulis = (d, f, v) => { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, f + '.baru'), JSON.stringify(v)); fs.renameSync(path.join(d, f + '.baru'), path.join(d, f)); };
  const J = require('./jaga.cjs'), segar = J.segar, sidik = require('crypto').createHash('sha1').update(['uji', 'nasib', 'resep', 'sinyal', 'plain', 'fund', 'zona', 'jaga'].map((f) => fs.readFileSync(path.join(__dirname, f + '.cjs'))).join() + ['analysis', 'features', 'structure', 'indicators', 'risk'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'engine', f + '.js'))).join()).digest('hex').slice(0, 12);
  const lama = baca('uji.json'); if (lama && lama.v === 1 && lama.sidik === sidik && segar(lama.at) && !process.argv.includes('--paksa')) { tulis(OUT, 'uji.json', lama); console.log('uji: hasil terakhir masih baru, dipakai lagi'); return; }
  let m = baca('harga5.json');
  if (!m || !segar(Date.now() - umur('harga5.json'))) { // ambil ulang; saham yang gagal memakai simpanan lama
    const { get } = require('./yahoo.cjs'), baru = {}; let gagal = 0, run = 0;
    const inti = D.BASE_UNIVERSE.map((u) => u.sym); // yang diuji tetap daftar inti; emiten tambahan hanya disimpan riwayatnya untuk chart 5 tahun, dividen, dan korelasi
    await D.pool(['^JKSE', 'IDR=X', ...inti.map((s) => JK(s)), ...require('./emiten.cjs').tambahan(CACHE, inti).map((x) => JK(x.s))], async (y) => { if (run >= 8 || Date.now() > mulai + 75e3) { gagal++; return; } try { const r = (await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?range=5y&interval=1d&events=div%2Csplit`)).chart.result[0], q = r.indicators.quote[0]; baru[y] = J.potongHariIni({ tz: r.meta.exchangeTimezoneName, t: r.timestamp, o: q.open, h: q.high, l: q.low, c: q.close, v: q.volume, ev: r.events || {} }); run = 0; } catch (e) { gagal++; run++; } }, 3);
    const dapat = Object.keys(baru).length; m = { ...(m || {}), ...baru }; if (dapat > 100 && baru['^JKSE']) tulis(CACHE, 'harga5.json', m); console.log(`uji: harga 5 tahun ${dapat} diambil, ${gagal} gagal`);
  }
  J.betulkanSimpanan(m);
  if (!m['^JKSE'] || !m['IDR=X'] || Object.keys(m).length < 100) throw new Error('harga 5 tahun tidak cukup');
  const fj = baca('fund.json'), dt = muat(m, (fj && fj.v) || {}), pra = siap(dt), NP = Math.max(1, Math.min(4, os.availableParallelism())), bb = babak(dt.kal), hasil = bb.map(() => []);
  await Promise.all(Array.from({ length: NP }, (_, no) => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { uji: true, dt, pra, no, dari: NP, batas: BATAS - 12e3 } }); w.on('message', ([nb, o]) => hasil[nb].push(o)); w.on('error', rej); w.on('exit', res); })));
  let jadi = 0; while (jadi < bb.length && hasil[jadi].length === NP) jadi++; if (!jadi) throw new Error('waktu habis sebelum satu tahun selesai diuji'); // babak yang tidak lengkap dibuang utuh supaya tidak berat sebelah
  const semua = hasil.slice(0, jadi).flat(2).sort((a, b) => a.i - b.i || a.ri - b.ri); const o = { v: 1, at: Date.now(), sidik, ...ringkas(dt, semua), tahan: TAHAN, saham: dt.rows.length, syarat: RESEP };
  tulis(OUT, 'uji.json', o); tulis(CACHE, 'uji.json', o); if (process.argv.includes('--kendali')) for (let q = 1; q <= 8; q++) { const x = ringkas(dt, semua, { tukar: true, benih: q * 7919 }).rencana; console.log(`kendali ${q} (harus sekitar nol): selisih ${x.vsAcak} t ${x.t}`); }
  console.log(`uji: ${semua.length} penilaian ${o.dari} s.d. ${o.sampai}, ${jadi}/${bb.length} babak, ${((Date.now() - mulai) / 1000).toFixed(0)} detik; putusan menarik ${o.rencana.n}x, ${o.rencana.cap}`);
})().catch((e) => { // hasil lama lebih baik daripada kosong, asal tanggalnya tetap tertulis apa adanya
  console.error('UJI GAGAL:', e.message); process.exitCode = 1;
  try { const l = fs.readFileSync(path.join(argOut('--cache', '.cache'), 'uji.json')); fs.mkdirSync(argOut('--out', 'site/data'), { recursive: true }); fs.writeFileSync(path.join(argOut('--out', 'site/data'), 'uji.json'), l); console.error('memakai hasil uji sebelumnya'); } catch (x) { /* belum pernah ada hasil */ }
});
