// Membuat data siap tampil: node pipeline/build.cjs [--demo] [--out site/data]
const fs = require('fs'), path = require('path');
const { sinyal } = require('./sinyal.cjs'), { tanpaDobel } = require('../site/dividen-hitung.js');
const RS = require('../site/kenapa.js'), RB = require('./load.cjs'), yahoo = require('./yahoo.cjs'), P = require('./plain.cjs'), F = require('./fund.cjs'), { N, US } = require('./names.cjs'), { zones } = require('./zona.cjs'), PT = require('./peta.cjs'), MV = require('./movers.cjs'), TK = require('../site/teknikal.js'), J = require('./jaga.cjs'), CD = require('./cadangan.cjs');
const { D, E, A, M, I } = RB;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
// Data contoh ikut tanggal hari ini. --kini mengunci tanggalnya, supaya uji sebelum terbit tidak bisa berubah hasil karena berganti hari
if (process.argv.includes('--demo') && process.argv.includes('--kini')) { const D0 = Date, k = D0.parse(process.argv[process.argv.indexOf('--kini') + 1]); globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(k); } static now() { return k; } }; }
const DEMO = process.argv.includes('--demo'); const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'site/data')));
const CACHE = process.env.YH_CACHE || path.join(__dirname, '..', '.cache');
const ok = Number.isFinite; const r2 = (x) => (ok(x) ? Math.round(x * 100) / 100 : null); const log = (...a) => console.log(...a);
const dayOf = (t, off) => new Date((t + off) * 1000).toISOString().slice(0, 10);

D.settings.provider = DEMO ? 'demo' : 'yahoo'; D.settings.concurrency = 3;
let BEFORE = new Set(); // saham yang kemarin menarik diberi kelonggaran supaya putusan tidak berganti tiap hari
const BUY = 0.0015, SELL = 0.0025; // biaya yang sama dengan dompet mainan
const load = (f, days) => { try { const x = JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')); return Date.now() - x.at < days * 864e5 ? x.v : null; } catch (e) { return null; } };
const save = (f, v) => { if (DEMO) return; fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(path.join(CACHE, f), JSON.stringify({ at: Date.now(), v })); };
const SPLIT = {}, DIV = {}, BETUL = {}, SUMBER = DEMO ? null : CD.buat({ cache: CACHE, ambil: yahoo.get, libur: require('./jadwal.cjs').libur() }); let LIHAT_SAHAM = null; let kurs = null; // null berarti kurs tidak diketahui
if (!DEMO) {
  // Riwayat harga diminta bersama daftar pemecahan saham, supaya jumlah saham di laporan lama bisa disesuaikan
  D.get = async (url, as) => { const day = url.includes('/v8/finance/chart/') && url.includes('interval=1d'); const j = day ? await SUMBER.harian(url + '&events=div%2Csplit', decodeURIComponent(url.split('/chart/')[1].split('?')[0])) : await yahoo.get(url, as); if (day) { const r = j.chart && j.chart.result && j.chart.result[0]; if (r && r.timestamp && !/JK/.test(r.meta.symbol) && J.berhenti(r.timestamp, r.indicators.quote[0].close)) { log(`${r.meta.symbol}: harga berhenti, tidak ditampilkan`); throw new Error('harga berhenti'); } if (r && /\.JK$/.test(r.meta.symbol)) { const b = J.betulkan(r); if (b.kali.length) BETUL[r.meta.symbol] = b.kali; } if (r) DIV[r.meta.symbol] = Object.values((r.events && r.events.dividends) || {}).map((x) => [x.date, x.amount]); const e = r && r.events && r.events.splits; if (e) SPLIT[r.meta.symbol] = Object.values(e).filter((x) => x.numerator > 0 && x.denominator > 0).map((x) => [new Date((x.date + 25200) * 1000).toISOString().slice(0, 10), x.numerator / x.denominator]); } return j; };
  const Y = D.providers.yahoo, raw = Y.candles.bind(Y);
  // Mesin membandingkan hari dalam WIB, sehingga sesi Amerika (tutup 04.00 WIB esoknya) ditambahkan dua kali. Buang salinannya.
  Y.candles = async (sym, tf) => {
    const r = await raw(sym, tf), cd = r.cd, n = cd.t.length;
    if (r.meta.patched && n > 1 && r.meta.asOf - cd.t[n - 2] < 86400) { for (const k in cd) cd[k].pop(); const i = n - 2, p = r.meta.price; cd.c[i] = p; cd.h[i] = Math.max(cd.h[i], p); cd.l[i] = Math.min(cd.l[i], p); }
    return r;
  };
}
if (DEMO) { // data contoh: acak tetapi tetap, dengan tingkat harga dunia yang masuk akal
  const seed = arg('--seed', '7'), tilt = +arg('--tilt', '0'), raw = D.providers.demo.candles.bind(D.providers.demo);
  const LV = { '^JKSE': 7000, 'Y:GC=F': 2600, 'Y:SI=F': 30, 'Y:HG=F': 4.2, 'Y:BZ=F': 75, 'Y:NG=F': 3, 'Y:MTF=F': 110, 'Y:ZL=F': 45, 'Y:IDR=X': 16000, 'Y:^GSPC': 6000, 'Y:^HSI': 20000, 'Y:^VIX': 18 };
  D.providers.demo.candles = async (sym, tf) => { const r = await raw((sym === '^JKSE' ? 'Y:IHSG' : sym) + '#' + seed, tf); const c = r.cd; const n = c.c.length;
    if (LV[sym] || sym.startsWith('Y:')) { const k = LV[sym] ? 0.45 : 1; const base = c.c[n - 1]; const lv = LV[sym] || 40 + (base % 400); for (const q of 'ohlc') c[q] = c[q].map((x, i) => lv * Math.pow(x / base, k) * Math.exp(((sym === '^JKSE' ? tilt : 0) * (i - n)) / 250)); }
    else for (const q of 'ohlc') c[q] = c[q].map((x, i) => A.rt(x * Math.exp((tilt * (i - n)) / 100))); // harga BEI selalu mengikuti fraksi
    return r; };
}
const sig = (p) => (p >= 1000 ? Math.round(p) : p >= 10 ? Math.round(p * 100) / 100 : Math.round(p * 10000) / 10000);

// AS: jumlah saham induk tidak sebanding dengan harga yang diperdagangkan (kelas B dan sertifikat luar negeri)
const NOVAL = new Set(['BRK-B', 'TSM']);
const MENTAH = []; // laporan mentah, untuk diperiksa sesudah semua saham selesai
async function fundamentals(rows, us) {
  const syms = rows.map((r) => r.sym), px = Object.fromEntries(rows.map((r) => [r.sym, r.cd.c[r.cd.c.length - 1]]));
  if (DEMO) { const m = {}; for (const s of syms) m[s] = await D.providers.demo.fundamentals(us ? 'Y:' + s : s); return (s) => m[s]; }
  const c = load('fund.json', 400) || {}; const stale = syms.filter((s) => !c[s] || c[s].ver !== F.VERSI || Date.now() - c[s].at > 4 * 864e5); let bad = 0, run = 0;
  await D.pool(stale, async (s) => {
    if (run >= 8) return; // sumber sedang menolak: pakai simpanan lama
    try { c[s] = { at: Date.now(), ver: F.VERSI, v: await F.fetch(yahoo.get, us ? s : s + '.JK') }; run = 0; } catch (e) { bad++; if (e.status === 429 || !e.status) run++; }
  }, 3);
  // Yahoo menyesuaikan jumlah saham di laporan lama beberapa minggu setelah pemecahan. Angka pertama yang terlihat dicatat;
  // begitu angka untuk tanggal laporan yang sama berubah, berarti sudah disesuaikan dan tidak boleh dikalikan lagi.
  const lihat = (LIHAT_SAHAM ??= load('jumlah-saham.json', 400) || {}), belum = (s, r, sp) => (sp || []).filter(([tgl, kali]) => { if (Date.now() - Date.parse(tgl) > 60 * 864e5) return false; const q = (r.v.d.quarterlyOrdinarySharesNumber || []).filter((x) => x[0] < tgl).at(-1); if (!q) return false; const k = `${s} ${tgl}`, a = (lihat[k] ??= q); return !(a[0] === q[0] && Math.abs(q[1] / a[1] / kali - 1) < .2); });
  save('fund.json', c); log(`laporan keuangan: ${syms.filter((s) => c[s]).length}/${syms.length} (gagal ${bad})`);
  MENTAH.push(...syms.filter((s) => c[s]).map((s) => ({ s, us, raw: c[s].v, fx: us ? ({ USD: 1, TWD: 1 / 32 })[c[s].v.cur] || NaN : c[s].v.cur === 'IDR' ? 1 : c[s].v.cur === 'USD' ? kurs || NaN : NaN })));
  return (s) => { const r = c[s]; if (!r) return null; const cur = r.v.cur; const v = F.derive(r.v, { price: us ? px[s] / 100 : px[s], fx: us ? (cur === 'USD' ? 1 : NaN) : cur === 'IDR' ? 1 : cur === 'USD' ? kurs || NaN : NaN, noVal: NOVAL.has(s), splits: belum(s, r, SPLIT[us ? s : s + '.JK']) });
    const dv = DIV[us ? s : s + '.JK'], sejak = Date.now() / 1000 - 365 * 86400; if (v && dv) { v.divYield = (tanpaDobel(dv.filter((x) => x[0] >= sejak).map((x) => [new Date(x[0] * 1000).toISOString().slice(0, 10), x[1]])).reduce((a, x) => a + x[1], 0) / (us ? px[s] / 100 : px[s])) * 100; v.rutin = dv.some((x) => x[0] < sejak); }
    if (v && us) for (const k of ['marketCap', 'fcf', 'ocf']) v[k] *= kurs; return v; };
}

// Pemecahan saham setahun terakhir, supaya dompet di HP ikut menyesuaikan jumlah lembarnya
const pecahan = (sym, mk, day) => { const l = (SPLIT[mk === 'us' ? sym : sym + '.JK'] || []).filter(([d, k]) => k > 0 && k !== 1 && d <= day && Date.now() - Date.parse(d) < 400 * 864e5).sort(); return l.length ? l.map(([d, k]) => [d, r2(k * 100) / 100]) : undefined; };
// Hari berturut-turut tanpa transaksi di ujung riwayat
const diam = (s) => { if (s.live && (s.live.v || s.sb)) return 0; let n = 0; while (n < s.cd.v.length - 1 && !s.cd.v[s.cd.v.length - 1 - n]) n++; return n; };
function pack(s, mk, rules, behind) {
  const f = s.f, rep = P.report(s), sc = P.total(rep), c = [...s.cd.c, ...s.sela.map((x) => x.c), ...(s.live ? [s.live.c] : [])], n = c.length, now = c[n - 1]; const beku = diam(s), day = dayOf(s.live && !beku ? s.live.t : s.cd.t[s.cd.t.length - 1 - beku], mk === 'us' ? 0 : 25200); const rr = Math.max(1.3, rules.minRR);
  if (mk === 'id') { s.idx = true; s.arb = A.arPct(now).arb; s.telat = s.fund ? P.laporanTelat(s.fund.asOf, day) : ''; }
  // Area beli berhenti di harga yang untungnya masih sepadan dengan risikonya, setelah biaya
  if (s.plan.bias > 0 && s.plan.targets.length) { const e = s.plan.entry, top = ((s.plan.targets[0] + rr * s.plan.invalid) * (1 - SELL)) / (1 + rr) / (1 + BUY), t = A.tick(top); if (top >= e[0]) e[1] = Math.max(e[0], Math.min(e[1], Math.floor(top / t + 1e-9) * t)); }
  const old = behind > 3 || beku > 3; let { v, wait } = P.verdict(s, sc, rr, rules, now, BEFORE.has(s.sym)); const tahan = s.sela.length > 0; if (old || tahan) { if (v === 'menarik') v = 'pantau'; wait = undefined; } const nm = N[s.sym] || { n: s.meta.name, k: '' };
  const p = s.plan; const q = mk === 'us' ? (x) => sig(x / 100) : (x) => x; // harga AS dihitung dalam sen
  const sp = []; for (let i = Math.max(0, n - 22); i < n; i++) sp.push(sig(q(c[i])));
  const [kd, no] = P.sebab(s, sc, rr, rules, rep, { old, wait, v }, now) || []; // kd: kode alasan. Medan k sudah dipakai untuk keterangan emiten
  const o = { s: s.sym, n: nm.n, k: nm.k || undefined, mk, sec: s.sector, p: sig(q(now)), d: r2((now / c[n - 2] - 1) * 100), w: r2((now / c[n - 6] - 1) * 100), m: r2((now / c[n - 22] - 1) * 100), y: r2(n > 250 ? (c[n - 1] / c[n - 251] - 1) * 100 : NaN), sc, v, rep, why: P.why(s, rep), warn: P.warn(s, rep), wait, old: old || undefined, pecah: pecahan(s.sym, mk, day), no: no || undefined, kd, sp, val: Math.round(f.medValue20 ?? f.avgValue20), day };
  if (old) o.warn = [P.stale(day), ...o.warn].slice(0, 3);
  if (s.sb) o.sb = 1; if (tahan) o.warn = [P.tahan(dayOf(s.cd.t[s.cd.t.length - 1], mk === 'us' ? 0 : 25200)), ...o.warn].slice(0, 3);
  if (!old && p.bias > 0 && p.targets.length) o.plan = { lo: sig(q(p.entry[0])), hi: sig(q(p.entry[1])), cut: sig(q(p.invalid)), t1: sig(q(p.targets[0])), t2: p.targets[1] ? sig(q(p.targets[1])) : null, rr: r2(P.sepadan(p, now).rr) };
  if (o.plan && P.sesiArb(s, now) > 1) o.plan.sa = P.sesiArb(s, now);
  if (s.telat) o.telat = s.telat;
  if (mk === 'id' && !old) { if (!s.sb) o.nt = MV.nilai(c, s.live ? [...s.cd.v, s.live.v] : s.cd.v); const a = MV.ar(A, c[n - 2], now, Date.parse(day), LELANG[s.sym] >= J.AMBANG); o.ar = a; }
  const G = {}; for (const [k, a] of [['pe', 'pe'], ['pb', 'pb'], ['roe', 'roe'], ['der', 'der'], ['div', 'divYield'], ['rev', 'revGrowth'], ['eps', 'epsGrowth'], ['nm', 'netMargin'], ['mc', 'marketCap']]) if (ok(f[a])) G[k] = k === 'mc' ? Math.round(f[a]) : r2(f[a]);
  const jk = mk === 'id' && { ...(BETUL[s.sym + '.JK'] ? { k: BETUL[s.sym + '.JK'] } : {}), ...(LELANG[s.sym] >= J.AMBANG ? { l: LELANG[s.sym] } : {}) }; if (jk && Object.keys(jk).length) o.jg = jk;
  o.f = G; o.hi = sig(q(f.hi52)); o.lo = sig(q(f.lo52));
  const piv = s.F && s.F.st ? s.F.st.piv : [], Z = zones(s.cd, piv, I.atr(s.cd.h, s.cd.l, s.cd.c, 14), s.cd.c.length - 1, { tick: A.tick }), at = [...Z.inside, ...Z.sup].find((z) => z.lo <= now), up = Z.res.find((z) => z.lo > now);
  // Riwayat dividen dua tahun (tanggal bursa tanpa hak dividen, jumlah per lembar), terbaru di depan
  const dv = (DIV[mk === 'us' ? s.sym : s.sym + '.JK'] || []).filter((x) => x[1] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([t, a]) => [dayOf(t, mk === 'us' ? 0 : 25200), +a.toPrecision(5)]); if (dv.length) o.dv = dv;
  // Return total 1 hari, 1 minggu, 1 bulan: hanya ditulis bila ada ex-date di rentangnya. Tanpa ini, dividen terbaca sebagai kerugian
  { const tt = [...s.cd.t, ...s.sela.map((x) => x.t), ...(s.live ? [s.live.t] : [])], geser = mk === 'us' ? 0 : 25200, tr = [1, 5, 21].map((k) => { const dari = dayOf(tt[n - 1 - k], geser), z = dv.reduce((a, [d, x]) => (d > dari && d <= day ? a + x : a), 0); return r2(((now + z * (mk === 'us' ? 100 : 1)) / c[n - 1 - k] - 1) * 100); }); if (tr[2] !== o.m) o.tr = tr; }
  o.x = { rs: Math.round(f.rsRating) || 0, at: r2(f.atrPct), m3: r2(f.perf3m), lt: at ? r2(Math.max(0, now / at.hi - 1) * 100) : null, ap: up ? r2((up.lo / now - 1) * 100) : null, rv: r2(f.rvol), ak: f.accumScore, ds: f.distScore }; if (ok(f.distResist)) o.x.dr = r2(f.distResist); o.sg = sinyal(f);
  // Bacaan teknikal dari penutupan terakhir, dengan rumus yang sama seperti di layar: RSI, jarak ke rata-rata 50 dan 200 hari, dan jumlah [naik, netral, turun]
  const td = { ...s.cd, vol: s.cd.v }, tr = TK.deret(td), e = td.c.length - 1, jarak = (m) => r2((td.c[e] / m[e] - 1) * 100); Object.assign(o.x, { ri: r2(tr.rsi[e]), d5: jarak(tr.m50), d2: jarak(tr.m200), tk: TK.jumlah(TK.baca(td, e, tr)) });
  return o;
}
// Berkas per saham: lilin harian dua tahun, lantai dan atap, serta batas naik-turun harian. Harga berupa bilangan bulat (harga asli = angka / q).
function history(s, mk) {
  const Z0 = s.cd, cd = s.live ? Object.fromEntries(Object.entries(s.cd).map(([k, v]) => [k, [...v, ...s.sela.map((x) => x[k]), s.live[k]]])) : s.cd, n = cd.c.length, a = Math.max(0, n - 510), us = mk === 'us', off = us ? 0 : 25200, last = n - 1;
  const q = us ? 1 : cd.c.slice(a).every(Number.isInteger) ? 1 : 100, I0 = (k) => cd[k].slice(a).map((x) => Math.round(x * q)); // harga AS sudah dalam sen
  const t = cd.t.slice(a).map((x) => Math.floor((x + off) / 86400)); const piv = s.F && s.F.st ? s.F.st.piv : RB.S.pivots(cd.h, cd.l, 3, 3);
  const Z = zones(Z0, piv, I.atr(Z0.h, Z0.l, Z0.c, 14), Z0.c.length - 1, { tick: A.tick }); /* harga puluhan rupiah: pembulatan tidak boleh membuat zona setebal nol, dan pelebarannya menjauhi harga */ const tebal = (j, lo, hi) => (hi > lo ? { lo, hi } : j === 'b' ? { lo: lo - 1, hi } : { lo, hi: lo + 1 }), zp = (z, j) => ({ j, ...tebal(j, Math.round(z.lo * q), Math.round(z.hi * q)), n: z.n, x: z.cross, a: Math.max(0, z.first - a), b: z.last - a });
  const z = [...Z.inside.map((x) => zp(x, 'd')), ...Z.sup.slice(0, 3).map((x) => zp(x, 'b')), ...Z.res.slice(0, 3).map((x) => zp(x, 'a'))];
  const day = dayOf(cd.t[last], off); const p3 = (x) => (x ? +x.toPrecision(3) : 0);
  return { v: 2, s: s.sym, day, open: s.live ? 1 + s.sela.length : 0, q: us ? 100 : q, t0: t[0], dt: t.slice(1).map((x, i) => x - t[i]), o: I0('o'), h: I0('h'), l: I0('l'), c: I0('c'), vol: us ? cd.v.slice(a).map((x) => p3((x * 100) / kurs)) : cd.v.slice(a).map(p3), z };
}
// Selama bursa buka, lilin hari ini belum selesai: penilaian memakai penutupan terakhir, sedangkan harga yang tampil tetap harga terbaru.
const closeAt = (day, us) => Date.parse(day + (us ? 'T21:05:00Z' : 'T09:20:00Z'));
// Hari dari sumber cadangan (tempel: jumlahnya) tidak punya volume, jadi tidak pernah masuk penilaian, juga sesudah bursa tutup. Yang terakhir menjadi live, sebelumnya menjadi sela
const ambilAkhir = (cd) => { const b = {}; for (const k in cd) b[k] = cd[k].pop(); return b; };
const pisah = (cd, us, tempel = 0) => { if (!tempel) return { live: splitLive(cd, us), sela: [] }; const l = []; while (l.length < tempel) l.unshift(ambilAkhir(cd)); return { live: l.pop(), sela: l, sb: true }; };
const splitLive = (cd, us) => { const n = cd.t.length; if (DEMO || n < 2 || Date.now() >= closeAt(dayOf(cd.t[n - 1], us ? 0 : 25200), us)) return null; return ambilAkhir(cd); };
// Lompatan harga yang mustahil dalam sehari berarti riwayat lamanya belum disesuaikan: buang bagian sebelum lompatan.
const trim = (cd) => { let a = 0; for (let i = 1; i < cd.c.length; i++) { const r = cd.c[i] / cd.c[i - 1]; if (r > 1.65 || r < 0.55) a = i; } if (a) for (const k in cd) cd[k] = cd[k].slice(a); return cd; };
// Saham yang jual belinya lelang berkala dikenali dari jam transaksi sebulan, sekali sehari. Kalau gagal, daftar terakhir dipakai
let LELANG = {};
async function lelang() {
  LELANG = load('lelang.json', 0.8) || {}; if (Object.keys(LELANG).length) { D.settings.ppkList = Object.keys(LELANG).filter((s) => LELANG[s] >= J.AMBANG).join(' '); return; }
  const lama = load('lelang.json', 14) || {}, baru = {}, mulai = Date.now(); let gagal = 0;
  await D.pool(D.BASE_UNIVERSE, async (u) => { if (gagal >= 8 || Date.now() - mulai > 60e3) return; try { const p = J.lelang((await yahoo.get(`https://query1.finance.yahoo.com/v8/finance/chart/${u.sym}.JK?range=1mo&interval=5m`)).chart.result[0]); baru[u.sym] = p == null ? -1 : p; } catch (e) { gagal++; } }, 3);
  LELANG = { ...lama, ...baru }; if (Object.keys(baru).length > 100) save('lelang.json', LELANG); D.settings.ppkList = Object.keys(LELANG).filter((s) => LELANG[s] >= J.AMBANG).join(' ');
  log(`lelang berkala: ${D.settings.ppkList || 'tidak ada'} (${Object.keys(baru).length} diperiksa, gagal ${gagal})`);
}
async function market(mk) {
  const us = mk === 'us'; const uni = []; if (us) for (const k in US) for (const s of US[k].split(' ')) uni.push({ sym: s, sector: k }); else uni.push(...D.BASE_UNIVERSE);
  const y = us ? (s) => 'Y:' + s : (s) => s; const fx = us ? kurs : 1; if (!fx) throw new Error('kurs dolar tidak diketahui');
  const ix = await D.candles(us ? 'Y:^GSPC' : '^JKSE', 'D'); const tempel = (s) => (SUMBER && SUMBER.tempel[s]) || 0, { live: ixLive, sela: ixSela } = pisah(ix.cd, us, us ? 0 : tempel('^JKSE')); const ff = us ? null : await D.foreignFlow().catch(() => null);
  const rows = await D.pool(uni, async (u) => {
    const r = await D.candles(y(u.sym), 'D'); let cd = r.cd;
    if (us) cd = { t: cd.t, o: cd.o.map((x) => x * 100), h: cd.h.map((x) => x * 100), l: cd.l.map((x) => x * 100), c: cd.c.map((x) => x * 100), v: cd.v.map((x) => (x * fx) / 100) }; // sen, dan nilai transaksi dalam rupiah
    if (!us && !DEMO) cd = trim(cd); return { sym: u.sym, sector: u.sector, meta: r.meta, cd, ...pisah(cd, us, us ? 0 : tempel(u.sym + '.JK')) };
  }, D.settings.concurrency);
  const good = rows.filter((x) => x && !x.error && x.cd.c.length > 120); const failed = uni.filter((u) => !good.some((g) => g.sym === u.sym)).map((u) => u.sym);
  log(`${mk}: ${good.length}/${uni.length} saham${failed.length ? ', gagal ' + failed.join(' ') : ''}`);
  if (good.length < uni.length * 0.7) throw new Error(`Data ${mk} terlalu sedikit (${good.length}/${uni.length})`);
  // Harga lama tidak boleh terbit dengan jam baru. Kalau dua sumber sama-sama tidak menjawab, situs yang sekarang dibiarkan tayang dan HP menulis "Telat"
  if (!us && !DEMO) { const g = good.filter((x) => SUMBER.segar.has(x.sym + '.JK')).length, n = good.filter((x) => x.sb).length; log(`sumber harga: ${n} memakai harga cadangan, ${g - n} lengkap, ${good.length - g} tidak terbaru${SUMBER.macet ? '; Yahoo macet' : ''}`); if (!SUMBER.segar.has('^JKSE') || g < uni.length * 0.7) throw new Error('harga BEI terbaru tidak didapat dari dua sumber'); }
  const fund = await fundamentals(good, us); for (const g of good) g.fund = fund(g.sym);
  const keep = { tick: A.tick, limits: A.limits, RK: RB.RK, Mdata: M.data };
  if (us) { A.tick = () => 1; A.limits = () => null; RB.RK = null; M.data = null; } else { M.data = null; }
  E.raw = { ihsgR: ix, ff, uni, rows: good, failedSyms: failed }; E.build();
  if (!us) { await M.load(); E.recompute(); }
  const reg = M.regime.score, rules = E.pickRules(); const all = [...E.snap.stocks.values()]; for (const s of all) Object.assign(s, { live: s.raw && s.raw.live, sela: (s.raw && s.raw.sela) || [], sb: !!(s.raw && s.raw.sb) });
  const off = us ? 0 : 25200, ixDays = [...ix.cd.t, ...[...ixSela, ...(ixLive ? [ixLive] : [])].map((x) => x.t)].map((t) => dayOf(t, off)); const behind = (s) => { const d = dayOf(s.live ? s.live.t : s.cd.t[s.cd.t.length - 1], off); return ixDays.filter((x) => x > d).length; };
  const out = all.map((s) => pack(s, mk, rules, behind(s))).sort((a, b) => b.sc - a.sc); const hist = all.map((s) => history(s, mk));
  let th; try { th = require('./alert.cjs').pasang(out, hist); } catch (e) { log('status alert gagal:', e.message); } // tanpa ini situs tetap terbit, alert teknikal menunggu
  try { require('./arus.cjs').pasang(out, hist); } catch (e) { log('money flow gagal:', e.message); } // tanpa ini money flow tidak tampil
  for (const x of [...ixSela, ...(ixLive ? [ixLive] : [])]) for (const k in x) ix.cd[k].push(x[k]); const c = ix.cd.c, n = c.length; const up = all.filter((s) => s.f.aboveEma50).length;
  const hariIni = dayOf(ix.cd.t[n - 1], off), ikut = out.filter((s) => !s.old && s.day >= hariIni); // yang harganya berhenti di hari sebelumnya tidak ikut dihitung naik atau turun
  const res = { th, reg, rr: Math.max(1.3, rules.minRR), comp: M.regime.comp.map((x) => ({ k: x.k, s: x.s })), up, n: all.length, w0: dayOf(ix.cd.t[n - 6], us ? 0 : 25200), ix: { p: sig(c[n - 1]), d: r2((c[n - 1] / c[n - 2] - 1) * 100), m: r2((c[n - 1] / c[n - 22] - 1) * 100), sp: c.slice(-66).map(sig) }, adv: ikut.filter((s) => s.d > 0).length, dec: ikut.filter((s) => s.d < 0).length, day: dayOf(ix.cd.t[n - 1], us ? 0 : 25200), stocks: out, hist, ixr: us ? null : { t: ix.cd.t.map((t) => Math.floor((t + 25200) / 86400)), c: [...c] }, ff: !!ff, macro: us ? null : M.data };
  Object.assign(A, { tick: keep.tick, limits: keep.limits }); RB.RK = keep.RK;
  return res;
}
(async () => {
  BEFORE = new Set((!DEMO && load('putusan.json', 6)) || []);
  try { const r = await D.candles(DEMO ? 'Y:IDR=X' : 'IDR=X', 'D'); kurs = r.meta.price || r.cd.c[r.cd.c.length - 1]; if (DEMO) kurs = r.cd.c[r.cd.c.length - 1]; save('kurs.json', kurs); } catch (e) { kurs = load('kurs.json', 14); log('kurs gagal, memakai simpanan:', kurs); }
  if (!DEMO) { const x = await SUMBER.siap(); log(x ? `cadangan terbaca: IHSG ${x.p}, ${x.hari}${SUMBER.basi ? ', tertinggal' : ''}` : '::warning::Sumber harga cadangan tidak terbaca'); await lelang(); }
  const id = await market('id');
  let us = null; try { us = await market('us'); save('us.json', us); } catch (e) { us = load('us.json', 7); log('AS gagal:', e.message, us ? '(memakai data AS sebelumnya)' : '(AS tidak ditampilkan)'); }
  if (!DEMO && LIHAT_SAHAM) save('jumlah-saham.json', LIHAT_SAHAM);
  if (!DEMO) SUMBER.simpan();
  save('putusan.json', [...id.stocks, ...(us ? us.stocks : [])].filter((s) => s.v === 'menarik' || s.wait).map((s) => s.s));
  const cnt = id.stocks.filter((s) => s.v === 'menarik').length; const mood = P.mood(id.reg, cnt);
  const nm = Object.fromEntries(id.stocks.map((s) => [s.s, s])); const world = [];
  for (const it of id.macro.items) { const t = P.MEAN[it.sym]; if (!t || it.err) continue; const c = it.cd.c;
    world.push({ day: SUMBER && SUMBER.lama.has(it.sym.slice(2)) ? [J.setempat(it.cd.t[c.length - 1] * 1000, 'us').tgl, J.setempat(Date.now(), 'us').tgl].sort()[0] : undefined, id: it.sym.slice(2).replace(/[^A-Z0-9]/gi, ''), n: t[0], t: t[1], u: it.unit, g: it.g === 'Komoditas' ? 'k' : 'm', p: sig(it.last), d: r2(it.p1d), m: r2(it.p1m), sp: c.slice(-66).map(sig), l: (it.linked || []).filter((x) => x.r >= 0.25 && nm[x.sym] && it.g === 'Komoditas').slice(0, 4).map((x) => x.sym) }); }
  const usd = kurs || 16000;
  const strip = (m) => m && { th: m.th, reg: m.reg, rr: m.rr, comp: m.comp, up: m.up, n: m.n, ix: m.ix, adv: m.adv, dec: m.dec, day: m.day, w0: m.w0, ff: m.ff };
  // Risiko semua saham dihitung di sini, supaya HP tidak perlu meminta riwayat satu per satu (daftar permintaannya akan membuka isi portofolio)
  for (const m of [id, us]) if (m) for (const h of m.hist) { const s = m.stocks.find((x) => x.s === h.s), t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); const v = RS.volHarian(h.c), b = m === id ? RS.betaSusut({ t, c: h.c }, id.ixr) : null; if (s && v != null) s.rk = [Math.round(v * 1e5) / 1e5, b == null ? null : Math.round(b * 1000) / 1000]; }
  // Nilai transaksi hari ini tidak diketahui untuk saham dari cadangan. Kalau hanya sebagian kecil, mereka tidak ikut Most active; kalau sebagian besar, layarnya memakai median 20 hari untuk semua
  const sb = id.stocks.filter((s) => s.sb).length; for (const s of id.stocks) if (sb > id.stocks.length / 2) delete s.nt; else if (s.sb) s.nt = [0, 0];
  const latest = { v: 2, demo: DEMO, at: Date.now(), sb: sb || undefined, jalan: SUMBER && Object.keys(SUMBER.tempel).length && !SUMBER.tutup ? (SUMBER.patokan ? SUMBER.patokan.t * 1000 : Date.now()) : undefined, usd, mood, cnt, id: strip(id), us: strip(us), stocks: [...id.stocks, ...(us ? us.stocks : [])], world, peta: { id: PT.map(id.stocks), us: us ? PT.map(us.stocks) : null } };
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 's'), { recursive: true });
  const js = JSON.stringify(latest, (k, v) => (typeof v === 'number' && !ok(v) ? null : v)); fs.writeFileSync(path.join(OUT, 'latest.json'), js);
  for (const h of [...id.hist, ...(us ? us.hist : [])]) fs.writeFileSync(path.join(OUT, 's', h.s + '.json'), JSON.stringify(h));
  const lp = require('./lapor.cjs').semua(MENTAH.map((x) => ({ ...x, ...(({ sec, n }) => ({ sec, n }))(latest.stocks.find((s) => s.s === x.s) || {}) })).filter((x) => x.n), new Date().toISOString().slice(0, 10)); if (Object.keys(lp).length) fs.writeFileSync(path.join(OUT, 'lapor.json'), JSON.stringify({ v: 1, d: lp })); log(`laporan diperiksa: ${Object.keys(lp).length}`);
  log(`selesai: ${latest.stocks.length} saham, pasar ${mood.m} (${id.reg}), menarik ${cnt}, ${(js.length / 1024).toFixed(0)} KB`);
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
