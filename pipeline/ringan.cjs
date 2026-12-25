/* Emiten BEI yang tidak dianalisis penuh: data/lain.json (harga, likuiditas, rasio) dan data/s/<KODE>.json (chart).
   Jalan sesudah build.cjs dan boleh gagal; saham utama tidak pernah menunggunya. Harga terbaru semua emiten datang dari satu permintaan daftar,
   sedangkan riwayat lilinnya diambil sekali sehari sesudah bursa tutup, dicicil bila waktunya habis.
   Di sini juga diputuskan emiten mana yang likuid dan dianalisis penuh pada pembaruan berikutnya (.cache/semesta.json) */
const { jk: JK } = require('./emiten.cjs');
const fs = require('fs'), path = require('path');
const RB = require('./load.cjs'), SM = require('./emiten.cjs'), J = require('./jaga.cjs'), F = require('./fund.cjs'), MV = require('./movers.cjs'), TK = require('../site/teknikal.js'), { lilin, trim, dayOf } = require('./lilin.cjs'), { tanpaDobel } = require('../site/dividen-hitung.js');
const RS = require('../site/kenapa.js'), { A, D, I } = RB, ok = Number.isFinite, r2 = (x) => (ok(x) ? Math.round(x * 100) / 100 : null), HARI = 864e5, WIB = 25200;
const tengah = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
const sig = (p) => (p >= 1000 ? Math.round(p) : Math.round(p * 100) / 100);
exports.tengah = tengah;

// Jawaban chart Yahoo -> simpanan. Hari berjalan dibuang: volumenya belum lengkap
exports.simpan = (r, kini) => { J.betulkan(r); const q = r.indicators.quote[0], o = { t: [], o: [], h: [], l: [], c: [], v: [] }; (r.timestamp || []).forEach((t, i) => { const c = q.close[i]; if (!(c > 0) || !(q.high[i] > 0) || !(q.low[i] > 0)) return; const b = q.open[i] > 0 ? q.open[i] : c; o.t.push(t); o.o.push(b); o.h.push(Math.max(q.high[i], b, c)); o.l.push(Math.min(q.low[i], b, c)); o.c.push(c); o.v.push(q.volume[i] || 0); });
  const cd = J.potongHariIni(o, 'id', kini), ev = r.events || {}, tgl = (t) => dayOf(t, WIB);
  return { at: kini, cd: trim(cd), dv: Object.values(ev.dividends || {}).filter((x) => x.amount > 0).map((x) => [tgl(x.date), +(+x.amount).toPrecision(5)]).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 8), sp: Object.values(ev.splits || {}).filter((x) => x.numerator > 0 && x.denominator > 0 && x.numerator !== x.denominator).map((x) => [tgl(x.date), x.numerator / x.denominator]).sort() }; };
/* Riwayat emiten yang baru listing kadang dijawab hanya hari terakhirnya. Hari yang sudah tersimpan digabung kembali, kecuali sahamnya dipecah sesudah itu atau harganya tidak bersambung */
exports.gabung = (lama, baru) => { const a = lama?.cd, b = baru.cd; if (!a?.c.length || !b.c.length || b.c.length >= a.c.length || b.t[0] <= a.t[0]) return baru; const T0 = dayOf(b.t[0], WIB), n = a.t.filter((t) => dayOf(t, WIB) < T0).length; if (!n || baru.sp.some(([t]) => t >= dayOf(a.t[n - 1], WIB))) return baru; const r = b.c[0] / a.c[n - 1]; if (r > 1.65 || r < .55) return baru; const cd = {}; for (const k in b) cd[k] = [...a[k].slice(0, n), ...b[k]]; return { ...baru, cd }; };
exports.likuid = (cd) => { const n = cd.c.length, V = cd.c.slice(-20).map((c, i) => c * cd.v[Math.max(0, n - 20) + i]); let diam = 0; while (diam < n && !(cd.v[n - 1 - diam] > 0)) diam++; const tx = V.filter((x) => x > 0).length; return { v: Math.round(tengah(V)), v60: Math.round(tengah(cd.c.slice(-60).map((c, i) => c * cd.v[Math.max(0, n - 60) + i]))), n, tx, sepi: V.length - tx, diam }; };
/* Satu baris untuk HP. x: simpanan, e: { n, k, sek }, h: { p, d } harga terbaru dari daftar, hari: hari bursa terakhir di latest.json, f: rasio */
exports.baris = (s, x, e, h, hari, f) => {
  const { cd } = x, n = cd.c.length, L = exports.likuid(cd), akhir = dayOf(cd.t[n - 1], WIB), c = [...cd.c]; let d = n > 1 ? (c[n - 1] / c[n - 2] - 1) * 100 : h && h.p === c[0] && h.d ? h.d : 0, day = akhir; // emiten baru listing: closing sebelumnya hanya ada di daftar
  // Harga daftar hanya dipakai kalau memang lebih baru dari lilin terakhir dan perubahannya masuk akal untuk satu hari dari closing itu
  if (h && h.p && hari > akhir && Math.abs(h.p / (c[n - 1] * (1 + (h.d || 0) / 100)) - 1) < .02) { c.push(h.p); d = h.d || 0; day = hari; }
  // Yahoo tetap mengirim batang datar tanpa volume untuk saham yang tidak diperdagangkan. Tanggalnya harus tanggal transaksi terakhir
  if (day === akhir && L.diam) day = L.diam < n ? dayOf(cd.t[n - 1 - L.diam], WIB) : dayOf(cd.t[0], WIB);
  const m = c.length, now = c[m - 1], bal = (k) => (m > k ? r2((now / c[m - 1 - k] - 1) * 100) : null), y = cd.c.slice(-250), o = { s, n: e.n, k: e.k || undefined, mk: 'id', tp: 1, sec: D.SECTORS[e.sek] || D.SECTORS.I, p: sig(now), d: r2(d), w: bal(5), m: bal(21), y: bal(250), val: L.v, sepi: L.sepi, um: n, day, sp: c.slice(-22).map(sig), hi: sig(Math.max(...cd.h.slice(-250), now)), lo: sig(Math.min(...cd.l.slice(-250), now)), f: f || {} };
  if (x.dv.length) o.dv = x.dv; const pc = x.sp.filter(([t]) => Date.now() - Date.parse(t) < 400 * HARI).map(([t, k]) => [t, r2(k * 100) / 100]); if (pc.length) o.pecah = pc;
  if (L.diam > 3 || (hari && Date.parse(hari) - Date.parse(akhir) > 6 * HARI)) o.old = true; if (m > 1 && !o.old) o.ar = MV.ar(A, c[m - 2], now, Date.parse(day), SM.AKSELERASI.has(s)); if (SM.AKSELERASI.has(s)) o.ak = 1;
  if (n > 15) { const td = { ...cd, vol: cd.v }, tr = TK.deret(td), i = n - 1, j = (a) => (a && ok(a[i]) ? r2((cd.c[i] / a[i] - 1) * 100) : null); o.x = { m3: bal(63), ri: r2(tr.rsi[i]), d5: j(tr.m50), d2: j(tr.m200) }; if (!tr.m50[i]) delete o.x.d5; if (!tr.m200[i]) delete o.x.d2; const at = I.atr(cd.h, cd.l, cd.c, 14)[i]; if (at > 0) o.x.at = r2((at / cd.c[i]) * 100); const vh = RS.volHarian(cd.c); if (vh != null) o.rk = [Math.round(vh * 1e5) / 1e5, null]; } else o.x = {};
  return o; };
exports.rasio = (raw, p, usd, dv) => { const v = raw && F.derive(raw, { price: p, fx: raw.cur === 'IDR' ? 1 : raw.cur === 'USD' ? usd : NaN }); if (!v) return {}; const sejak = new Date(Date.now() - 365 * HARI).toISOString().slice(0, 10); v.divYield = dv ? (tanpaDobel(dv.filter((x) => x[0] >= sejak)).reduce((a, x) => a + x[1], 0) / p) * 100 : NaN; const G = {}; for (const [k, a] of [['pe', 'pe'], ['pb', 'pb'], ['roe', 'roe'], ['der', 'der'], ['div', 'divYield'], ['rev', 'revGrowth'], ['eps', 'epsGrowth'], ['nm', 'netMargin'], ['mc', 'marketCap']]) if (ok(v[a])) G[k] = k === 'mc' ? Math.round(v[a]) : r2(v[a]); return G; };
// Closing terakhir yang sudah lewat, supaya riwayat hanya diambil sekali per hari bursa. Selama jam bursa itu berarti hari kerja sebelumnya. 16.30 WIB, sama dengan jaga.potongHariIni; lebih awal dari itu lilin hari ini dibuang
exports.closing = (hari, kini) => { const t = (d) => Date.parse(d + 'T09:30:00Z'); let d = hari; while (t(d) > kini || [0, 6].includes(new Date(d + 'T00:00:00Z').getUTCDay())) d = new Date(Date.parse(d) - HARI).toISOString().slice(0, 10); return { hari: d, t: t(d) }; };
// Perlu diambil lagi: belum pernah sejak closing itu, atau sudah tetapi lilin hari itu belum ada di sumbernya (dicoba lagi paling cepat 40 menit, sampai 4 jam sesudah closing)
exports.basi = (h, C, kini) => !h || h.at < C.t || (h.at < C.t + 4 * 36e5 && kini - h.at > 24e5 && h.cd.t.length > 0 && dayOf(h.cd.t.at(-1), WIB) < C.hari);

async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'site/data'))), CACHE = process.env.YH_CACHE || path.join(__dirname, '..', '.cache'), mulai = Date.now(), BATAS = mulai + +arg('--batas', 110) * 1000;
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')); } catch (e) { return null; } }, tulis = (f, v) => { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(path.join(CACHE, f + '.baru'), JSON.stringify(v)); fs.renameSync(path.join(CACHE, f + '.baru'), path.join(CACHE, f)); };
  const L = JSON.parse(fs.readFileSync(path.join(OUT, 'latest.json'), 'utf8')); if (L.demo) return console.log('ringan: data contoh, dilewati');
  const { get } = require('./yahoo.cjs'), hari = L.id.day, penuh = new Set(L.stocks.filter((s) => s.mk === 'id').map((s) => s.s)), inti = D.BASE_UNIVERSE.map((u) => u.sym);
  // Daftar emiten dan harga terbarunya: satu permintaan. Kata kedua hanya untuk emiten yang namanya tanpa Tbk, sekali sehari
  const simpanan = baca('daftar.json'), dulu = { at: +simpanan?.at || 0, d: simpanan?.d || {} }; let kini = {}, segar = false;
  try { kini = SM.cari(await get('https://query1.finance.yahoo.com/v1/finance/lookup?query=Tbk&type=equity&count=1000&start=0')); segar = Object.keys(kini).length > 500; if (segar && !(mulai - dulu.at < 20 * 36e5)) { try { kini = { ...SM.cari(await get('https://query1.finance.yahoo.com/v1/finance/lookup?query=PT&type=equity&count=1000&start=0')), ...kini }; dulu.at = mulai; } catch (e) {} } } catch (e) { console.log('ringan: daftar emiten gagal:', e.message); }
  if (segar) for (const s in kini) dulu.d[s] = { n: kini[s].n, sek: kini[s].sek, lihat: mulai }; tulis('daftar.json', dulu);
  const E = {}; for (const s of new Set([...Object.keys(SM.DAFTAR), ...Object.keys(dulu.d)])) if (!penuh.has(s)) { const a = SM.DAFTAR[s], b = dulu.d[s]; E[s] = a ? { n: a.n, k: a.k, sek: a.sek } : { n: b.n, k: '', sek: b.sek }; }
  // Riwayat: yang belum punya didahulukan, lalu yang belum memuat closing terakhir, dari yang simpanannya paling tua
  const H = baca('ringan.json') || {}, C = exports.closing(hari, mulai), ambil = Object.keys(E).filter((s) => exports.basi(H[s], C, mulai)).sort((a, b) => (H[a]?.at || 0) - (H[b]?.at || 0)); let dapat = 0, gagal = 0, run = 0;
  await D.pool(ambil, async (s) => { if (run >= 6 || Date.now() > BATAS) return; try { const r = (await get(`https://query1.finance.yahoo.com/v8/finance/chart/${JK(s)}?range=2y&interval=1d&events=div%2Csplit`)).chart.result[0]; H[s] = exports.gabung(H[s], exports.simpan(r, Date.now())); dapat++; run = 0; } catch (e) { gagal++; if (e.status === 404) { if (!H[s]) H[s] = { at: Date.now(), cd: { t: [], o: [], h: [], l: [], c: [], v: [] }, dv: [], sp: [] }; } else run++; } }, 4);
  tulis('ringan.json', H);
  // Laporan keuangan dicicil: paling banyak 60 emiten sekali jalan, diulang tiap dua minggu
  const FU = baca('fund-ringan.json') || {}, tua = Object.keys(E).filter((s) => H[s]?.cd.c.length && !(FU[s] && FU[s].ver === F.VERSI && mulai - FU[s].at < 14 * HARI)).sort((a, b) => (FU[a]?.at || 0) - (FU[b]?.at || 0) || exports.likuid(H[b].cd).v - exports.likuid(H[a].cd).v).slice(0, +arg('--laporan', 60)); let lp = 0; run = 0;
  await D.pool(tua, async (s) => { if (run >= 6 || Date.now() > BATAS) return; try { FU[s] = { at: Date.now(), ver: F.VERSI, v: await F.fetch(get, JK(s)) }; lp++; run = 0; } catch (e) { if (/kosong/.test(e.message)) FU[s] = { at: Date.now(), ver: F.VERSI, v: null }; else run++; } }, 3);
  tulis('fund-ringan.json', FU);
  const l = [], stat = {}; fs.mkdirSync(path.join(OUT, 's'), { recursive: true });
  for (const s in E) { const x = H[s]; if (!x || !x.cd.c.length) continue; try { const b = exports.baris(s, x, E[s], kini[s], hari, FU[s] && exports.rasio(FU[s].v, x.cd.c.at(-1), L.usd, x.dv)); const h = lilin({ sym: s, cd: x.cd }, 'id'); fs.writeFileSync(path.join(OUT, 's', s + '.json'), JSON.stringify(h)); l.push(b); stat[s] = exports.likuid(x.cd); } catch (e) { console.log('ringan:', s, e.message); } }
  for (const s of L.stocks) if (s.mk === 'id') stat[s.s] = { v: s.val, v60: s.val, tx: 20, n: 999, diam: s.old ? 9 : 0 };
  const sm = baca('semesta.json'), lama = { d: Array.isArray(sm?.d) ? sm.d : SM.awal(inti) }, calon = SM.pilih(stat, [...lama.d, ...penuh], inti), baru = l.length > 300 && calon.length >= lama.d.length / 2 ? calon : lama.d; // daftar yang mendadak susut separuh berarti datanya yang bermasalah tulis('semesta.json', { at: mulai, d: baru });
  l.sort((a, b) => b.val - a.val); fs.writeFileSync(path.join(OUT, 'lain.json'), JSON.stringify({ v: 1, at: mulai, d: l }));
  const A0 = new Set(lama.d), B0 = new Set(baru); console.log(`ringan: ${l.length}/${Object.keys(E).length} emiten, riwayat ${dapat} diambil ${gagal} gagal sisa ${Math.max(0, ambil.length - dapat - gagal)}, laporan ${lp}, dianalisis penuh berikutnya ${inti.length}+${baru.length} (masuk: ${baru.filter((s) => !A0.has(s)).join(' ') || '-'}; keluar: ${lama.d.filter((s) => !B0.has(s)).join(' ') || '-'}), ${((Date.now() - mulai) / 1000).toFixed(0)} detik`);
}
if (require.main === module) main().catch((e) => { console.error('ringan gagal:', e.message); process.exitCode = 1; });
