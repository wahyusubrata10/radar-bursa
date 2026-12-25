// Mesin waktu pasar (data/putar.json): return mingguan tiap saham, market breadth harian, dan indeks sektor untuk RRG, tiga tahun terakhir.
// Dari simpanan harga5.json dan hargaus5.json. Untuk saham AS diperlukan S&P 500 lima tahun: satu permintaan sehari, disimpan di .cache/spx5.json.
const fs = require('fs'), path = require('path'), H = require('../site/putar-hitung.js'), J = require('./jaga.cjs');
const LIHAT = 157, AWAL = 2 * H.N - 2 + H.EKOR; // minggu yang bisa dipilih, dan minggu pemanasan untuk z-score serta ekor
const hariKe = (t, us) => Math.floor((t + (us ? 0 : 25200)) / 86400), minggu = (h) => Math.floor((h + 3) / 7); // Senin sampai Minggu
// Penutupan harian yang sah. Lompatan yang mustahil dalam sehari (split yang belum disesuaikan sumber) dianggap diam
const bersih = (r, us) => { const o = new Map(); r.t.forEach((t, i) => { if (r.c[i] > 0) o.set(hariKe(t, us), r.c[i]); }); const k = [...o].sort((a, b) => a[0] - b[0]), d = { t: [], c: [], r: [] }; let kali = 1; k.forEach(([t, c], i) => { if (i) { const x = c / k[i - 1][1]; if (x > 1.65 || x < .55) kali /= x; } const v = c * kali; d.r.push(i ? v / d.c[i - 1] - 1 : 0); d.t.push(t); d.c.push(v); }); return d; };
exports.bersih = bersih;

/* Market breadth harian dari penutupan. l: [{ t, c, r }], kal: hari bursa. Pembagi tiap MA: saham yang MA-nya sudah terisi hari itu.
   New high/low: penutupan tertinggi atau terendah dalam 250 hari bursa, hari itu termasuk */
exports.breadth = (l, kal, H1 = 50, H2 = 200, HL = 250) => {
  const no = new Map(kal.map((t, i) => [t, i])), nol = () => new Array(kal.length).fill(0), o = { a: nol(), an: nol(), b: nol(), bn: nol(), naik: nol(), turun: nol(), nh: nol(), nl: nol(), hn: nol() };
  for (const { t, c, r } of l) { let s1 = 0, s2 = 0; const mx = [], mn = []; // antrean monoton untuk tertinggi dan terendah
    for (let i = 0; i < c.length; i++) { s1 += c[i] - (i >= H1 ? c[i - H1] : 0); s2 += c[i] - (i >= H2 ? c[i - H2] : 0); const k = no.get(t[i]); while (mx.length && mx[0] <= i - HL) mx.shift(); while (mn.length && mn[0] <= i - HL) mn.shift();
      if (k != null) { if (i >= H1 - 1) { o.an[k]++; if (c[i] > s1 / H1 + 1e-9) o.a[k]++; } if (i >= H2 - 1) { o.bn[k]++; if (c[i] > s2 / H2 + 1e-9) o.b[k]++; } if (i) { if (r[i] > 1e-9) o.naik[k]++; else if (r[i] < -1e-9) o.turun[k]++; } if (i >= HL - 1) { o.hn[k]++; if (c[i] > c[mx[0]]) o.nh[k]++; if (c[i] < c[mn[0]]) o.nl[k]++; } }
      while (mx.length && c[mx[mx.length - 1]] <= c[i]) mx.pop(); mx.push(i); while (mn.length && c[mn[mn.length - 1]] >= c[i]) mn.pop(); mn.push(i); } }
  let ad = 0; const p = (x, n) => x.map((v, i) => (n[i] ? Math.round((v / n[i]) * 100) : null)); return { a50: p(o.a, o.an), a200: p(o.b, o.bn), ad: o.naik.map((x, i) => (ad += x - o.turun[i])), nh: o.nh.map((x, i) => (o.hn[i] ? x : null)), nl: o.nl.map((x, i) => (o.hn[i] ? x : null)), n: o.bn };
};
// Indeks sektor bobot sama: rata-rata return harian anggotanya yang diperdagangkan hari itu
const indeks = (l, kal) => { const no = new Map(kal.map((t, i) => [t, i])), a = new Array(kal.length).fill(0), n = a.slice(); for (const { t, r } of l) t.forEach((x, i) => { const k = no.get(x); if (i && k != null) { a[k] += r[i]; n[k]++; } }); let p = 0; return a.map((x, i) => (p += n[i] ? Math.log(1 + x / n[i]) : 0)); };
exports.indeks = indeks;

// h: { KODE: { t, c } }, acuan: { t, c }, sek: { KODE: sektor }
exports.susun = (h, acuan, sek, { us = false, lihat = LIHAT } = {}) => {
  const d = {}; for (const s in sek) if (h[s] && Array.isArray(h[s].t)) { const x = bersih(h[s], us); if (x.t.length > 1) d[s] = x; } const kode = Object.keys(d); if (kode.length < (us ? 10 : 60)) throw new Error('harga tidak cukup');
  const isi = new Map(); for (const s of kode) for (const t of d[s].t) isi.set(t, (isi.get(t) || 0) + 1); const batas = Math.max(...isi.values()) * .4, kal = [...isi].filter((x) => x[1] >= batas).map((x) => x[0]).sort((a, b) => a - b), ujung = []; kal.forEach((t, i) => { if (i === kal.length - 1 || minggu(kal[i + 1]) !== minggu(t)) ujung.push(t); });
  const T = ujung.slice(-(lihat + AWAL)), awal = Math.min(AWAL, Math.max(0, T.length - 2)), pada = (x, v) => { let j = -1; return T.map((t) => { while (j + 1 < x.length && x[j + 1] <= t) j++; return j < 0 ? null : v[j]; }); };
  const ac = bersih(acuan, us), ix = pada(ac.t, ac.c); if (ix.some((x) => x == null)) throw new Error('acuan bolong'); const S = {}, K = {}; for (const s of kode) { const k = H.kemas(pada(d[s].t, d[s].c.map(Math.log))); if (k) S[s] = k; }
  for (const n of new Set(kode.map((s) => sek[s]))) K[n] = H.kemas(pada(kal, indeks(kode.filter((s) => sek[s] === n).map((s) => d[s]), kal)));
  const o = { t0: T[0], dt: T.slice(1).map((x, i) => x - T[i]), awal, ix: ix.map((x) => Math.round(x * 10) / 10), s: S, k: K }; if (us) return o;
  const b = exports.breadth(kode.map((s) => d[s]), kal), a = Math.max(0, kal.findIndex((t) => t >= T[awal])), z = (l) => l.slice(a), q = z(kal); return { ...o, b: { t0: q[0], dt: q.slice(1).map((x, i) => x - q[i]), a50: z(b.a50), a200: z(b.a200), ad: z(b.ad).map((x) => x - b.ad[a]), nh: z(b.nh), nl: z(b.nl), n: kode.length } };
};
async function spx(CACHE, baca) {
  const f = path.join(CACHE, 'spx5.json'), lama = baca('spx5.json'); let umur = 0; try { umur = fs.statSync(f).mtimeMs; } catch (e) {} if (lama && J.segar(umur, 'us')) return lama;
  try { const r = (await require('./yahoo.cjs').get('https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=5y&interval=1d')).chart.result[0], q = r.indicators.quote[0], o = J.potongHariIni({ t: r.timestamp, o: [], h: [], l: [], c: q.close, v: [] }, 'us'); if (o.t.length < 900) throw new Error('terlalu pendek'); fs.writeFileSync(f, JSON.stringify({ t: o.t, c: o.c })); return o; } catch (e) { console.log('S&P 500 tidak terambil:', e.message); return lama; }
}
async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), baca = (f, dir = CACHE) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { return null; } };
  let o = null; const lama = baca('putar.json', SIMPAN); fs.mkdirSync(SIMPAN, { recursive: true });
  try {
    const L = JSON.parse(fs.readFileSync(path.join(OUT, 'latest.json'), 'utf8')), m = J.betulkanSimpanan(baca('harga5.json') || {}), sek = (mk) => Object.fromEntries(L.stocks.filter((s) => s.mk === mk && !s.tb).map((s) => [s.s, s.sec])), id = {}; for (const y in m) if (y.endsWith('.JK')) id[require('./emiten.cjs').kode(y)] = m[y];
    o = { v: 1, at: Date.now(), id: exports.susun(id, m['^JKSE'], sek('id')) }; const us = baca('hargaus5.json'), sp = us && (await spx(SIMPAN, (f) => baca(f, SIMPAN))); if (us && sp) try { o.us = exports.susun(us, sp, sek('us'), { us: true }); } catch (e) { console.log('AS dilewati:', e.message); }
    fs.writeFileSync(path.join(SIMPAN, 'putar.json'), JSON.stringify(o));
  } catch (e) { console.log('putar gagal:', e.message, lama ? '(memakai berkas sebelumnya)' : ''); o = lama; process.exitCode = lama ? 0 : 1; }
  if (!o) return; const j = JSON.stringify(o); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'putar.json'), j);
  const b = o.id.b, z = b.a50.length - 1; console.log(`putar: ${o.id.dt.length + 1} minggu, ${Object.keys(o.id.s).length} saham BEI${o.us ? `, ${Object.keys(o.us.s).length} saham AS` : ''}; ${b.a50[z]}% di atas MA50, ${b.a200[z]}% di atas MA200; ${(j.length / 1024).toFixed(0)} KB, gzip ${(require('zlib').gzipSync(j).length / 1024).toFixed(0)} KB`);
}
if (require.main === module) main();
