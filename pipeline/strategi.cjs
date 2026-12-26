/* Strategi investor per emiten, dari berkas yang sudah dibuat langkah sebelumnya: latest, lain, laba, k/, r/, dan s/. node pipeline/strategi.cjs [--out site/data]
   Keluaran: data/strategi.json { v, at, ix: { id, us }: indeks terhadap MA50, d: { KODE: [lulus, ada datanya, berlaku, …] } }, dan rinciannya sebagai `g` di data/r/<KODE>.json. Kriterianya di site/strategi-hitung.js */
const fs = require('fs'), path = require('path'), H = require('../site/strategi-hitung.js'), { URUT } = require('../site/rapor-hitung.js'), AN = require('../site/analisis-hitung.js'), ok = Number.isFinite, HARI = 864e5;
const rata = (a) => a.reduce((x, y) => x + y, 0) / a.length;

/* Ukuran dari harga. h: { t: [hari], c, h, l, vol }, open: lilin terakhir belum selesai. Kurang dari 221 hari, atau lebih dari 10 dari 60 hari terakhir tanpa transaksi: kosong */
exports.harga = (h) => {
  const c = h.c, n = c.length, o = {}; if (n < 221 || h.vol.slice(-60).filter((x) => !(x > 0)).length > 10) return o; const ma = (k, i = n) => rata(c.slice(i - k, i)), p = c[n - 1], a = ma(50), b = ma(150), d = ma(200), pr = (x, y) => (x / y - 1) * 100;
  let i0 = 0; const T = h.t[n - 1] - 365; while (h.t[i0] < T) i0++; const hi = Math.max(...h.h.slice(i0)), lo = Math.min(...h.l.slice(i0)); let naik = 0, turun = 0; for (let i = n - 50; i < n; i++) if (c[i] > c[i - 1]) naik += h.vol[i]; else if (c[i] < c[i - 1]) turun += h.vol[i];
  return { h150: pr(p, b), h200: pr(p, d), m150: pr(b, d), naik200: pr(d, ma(200, n - 21)), m50: pr(a, Math.max(b, d)), h50: pr(p, a), rendah: pr(p, lo), tinggi: pr(p, hi), ud: turun > 0 ? naik / turun : naik > 0 ? 99 : NaN };
};

/* Ukuran dari laporan. s: baris saham; k: data/k; r: data/r; b: baris laba.json; usd: kurs; lapor: red flag laporan (lapor.json) */
exports.laporan = (s, k, r, b, usd, lapor) => {
  const o = {}, us = s.mk === 'us', mc = s.f && s.f.mc > 0 ? s.f.mc / (us ? usd : 1) : NaN; o.mc = mc; const R = {}; if (r) URUT.forEach(([, n], i) => { const x = r.c[i] || []; R[n] = { v: x[0] == null ? undefined : x[1], b: x[2], a: x[4], st: x[0] }; });
  const dari = (n) => { const x = R[n]; if (!x || x.st == null) return undefined; return x.v == null ? (x.st === 0 ? false : undefined) : x.v; }; for (const n of ['cr', 'der', 'roe', 'laba3', 'rev3', 'naik', 'fcf', 'yld', 'rutin', 'dps', 'pay', 'tutup']) o[n] = dari(n); if (R.rutin && R.rutin.st === 0 && R.rutin.v == null) o.rutin = 0; if ((k && k.bank) || s.sec === 'Keuangan') o.cr = o.der = undefined; /* di Report Card, bank memakai baris ini untuk ukuran lain */ if (R.yld && R.yld.v === 0) o.dps = false; o.perS = dari('perS'); o.sektor = R.perS ? R.perS.b : NaN;
  if (k && k.d) {
    const D = k.d, th = (n) => (D[n] ? D[n][0] : []), nw = (n) => (D[n] ? D[n][2] : null), ni = th('ni'), ada = ni.filter(ok), laba = nw('ni') ?? ni.at(-1), eq = th('eq'), fx = ok(k.fx) ? k.fx : NaN;
    if (ada.length >= 3) { o.rugiN = [...ada, ...(ok(nw('ni')) ? [nw('ni')] : [])].filter((x) => x <= 0).length; const roe = ni.map((x, i) => (ok(x) && ok(eq[i]) ? (eq[i] > 0 ? (x / eq[i]) * 100 : null) : undefined)).filter((x) => x !== undefined); if (roe.length >= 3) o.roeMin = roe.includes(null) ? false : Math.min(...roe); }
    const l3 = ni.slice(-3); if (l3.length === 3 && l3.every(ok) && ok(mc) && ok(fx)) { const m = rata(l3) * 1e6 * fx; o.pe3 = m > 0 ? mc / m : false; const pb = s.f.pb; o.graham = m > 0 && pb > 0 ? o.pe3 * pb : (ok(eq.at(-1)) && eq.at(-1) <= 0) || !(m > 0) ? false : undefined; }
    const rev = nw('rev') ?? th('rev').at(-1), gp = nw('gp') ?? th('gp').at(-1); if (!k.bank && s.sec !== 'Keuangan') {
      if (rev > 0 && ok(gp)) o.gm = (gp / rev) * 100; const ut = nw('debt') ?? th('debt').at(-1); if (ok(ut) && ok(laba)) o.utangLaba = laba > 0 ? ut / laba : ut > 0 ? false : 0;
      const p = ni.map((x, i) => [x, th('ocf')[i], th('fcf')[i]]).filter((x) => x.every(ok)), J = p.reduce((a, x) => a + x[0], 0); if (p.length >= 3) { o.capex = J > 0 ? Math.max(0, (p.reduce((a, x) => a + x[1] - x[2], 0) / J) * 100) : false; o.fcfN = [...p.map((x) => x[2]), ...(ok(nw('fcf')) ? [nw('fcf')] : [])].filter((x) => x <= 0).length; }
      const f = k.f, i = f && f.x ? k.y.indexOf(f.t) : -1; if (i >= 0 && ok(th('as')[i]) && ok(th('debt')[i])) { const w = f.x[0] * th('as')[i], u = th('debt')[i]; o.nwc = w > 0 ? (u / w) * 100 : false; }
    }
    if (rev > 0 && ok(laba)) o.nm = (laba / rev) * 100;
  }
  // Dividen 12 bulan (dari yield) dibanding laba dan FCF 12 bulan: periodenya sama dengan yield yang ditampilkan
  if (R.yld && R.yld.st != null) { const dv = ok(R.yld.v) && ok(mc) ? (R.yld.v / 100) * mc : 0, fx = k && ok(k.fx) ? k.fx * 1e6 : NaN, T = (n) => { const x = k && k.d && k.d[n]; return x ? (x[2] ?? x[0].at(-1)) * fx : NaN; }; if (!(R.yld.v > 0)) o.pay = o.tutup = false; else if (dv > 0) { const L = T('ni'), F = T('fcf'); o.pay = ok(L) ? (L > 0 ? (dv / L) * 100 : false) : undefined; o.tutup = ok(F) && !(k && k.bank) && s.sec !== 'Keuangan' ? F / dv : undefined; } }
  const pe = s.f && s.f.pe; o.peg = pe > 0 && ok(o.laba3) ? (o.laba3 > 0 ? pe / o.laba3 : false) : R.laba3 && R.laba3.st === 0 ? false : undefined;
  if (b) { const g = (x, y) => (ok(x) && ok(y) && y > 0 ? (x / y - 1) * 100 : undefined); o.revQ = g(b[1], b[2]); o.epsQ = g(b[3], b[4]); if (b[3] != null && b[3] <= 0) o.epsQ = false; }
  // Laba dari pos non-operasional: aturan yang sama dengan Analisis dan Fair Value. Kriteria berbasis laba tidak diluluskan
  o.luar = AN.luar({ s, k, lapor }); if (o.luar) for (const n of ['pe3', 'graham', 'peg', 'perS', 'nm', 'epsQ']) if (o[n] !== undefined) o[n] = false;
  return o;
};
exports.indeks = (sp) => (Array.isArray(sp) && sp.length >= 50 ? (sp.at(-1) / rata(sp.slice(-50)) - 1) * 100 : NaN);

function main() {
  const i = process.argv.indexOf('--out'), OUT = path.resolve(i < 0 ? path.join(__dirname, '..', 'site/data') : process.argv[i + 1]), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch (e) { return null; } };
  const L = baca('latest.json'); if (!L || L.demo) return console.log('strategi: data contoh atau tidak ada'); const lain = (baca('lain.json') || { d: [] }).d, B = (baca('laba.json') || { d: {} }).d, LP = (baca('lapor.json') || { d: {} }).d, P = { id: exports.indeks(L.id && L.id.ix && L.id.ix.sp), us: exports.indeks(L.us && L.us.ix && L.us.ix.sp) }, d = {}, sudah = new Set(); let galat = 0;
  for (const s of [...L.stocks, ...lain]) {
    if (sudah.has(s.s)) continue; sudah.add(s.s); try {
      const f = `r/${s.s}.json`, r = baca(f); if (!r) continue; const h = baca(`s/${s.s}.json`), M = { ...exports.laporan(s, baca(`k/${s.s}.json`), r, B[s.s], L.usd, (LP[s.s] || {}).b), pasar: P[s.mk] };
      if (h && !s.old) { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); const z = exports.harga({ ...h, t }); Object.assign(M, z); if (ok(z.h50)) M.rs = s.x && s.x.rs; }
      const g = H.nilai(M, s.mk); d[s.s] = H.ringkas(g, s.sec === 'Keuangan'); r.g = g; if (M.luar) g.luar = 1; fs.writeFileSync(path.join(OUT, f), JSON.stringify(r));
    } catch (e) { if (!galat++) console.log('strategi', s.s, e.message); }
  }
  const n = Object.keys(d).length; if (n < 100) return console.log(`strategi gagal: hanya ${n} emiten`); fs.writeFileSync(path.join(OUT, 'strategi.json'), JSON.stringify({ v: 1, at: L.at, ix: Object.fromEntries(Object.entries(P).filter((x) => ok(x[1])).map(([a, b]) => [a, +b.toFixed(1)])), d })); console.log(`strategi: ${n} emiten, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
