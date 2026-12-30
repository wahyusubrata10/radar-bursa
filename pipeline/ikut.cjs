// Kalau komoditas naik, saham mana yang benar-benar ikut? Dihitung dari harga lima tahun, per minggu, setelah gerak IHSG dikurangkan.
// Pasangannya ditentukan dari jenis usahanya sebelum melihat angka, dan yang tidak terbukti tetap ditampilkan sebagai tidak terbukti.
const fs = require('fs'), path = require('path');
const BB = 'AADI ADRO PTBA ITMG BUMI INDY BSSR HRUM GEMS BYAN DOID UNTR ADMR DEWA', AU = 'ANTM MDKA BRMS ARCI PSAB', SAWIT = 'AALI LSIP DSNG TAPG SIMP SSMS TBLA TLDN SMAR';
// id di latest.json -> [simbol Yahoo, saham penjual (+), saham pemakai (-)]
const PASANG = { MTFF: ['MTF=F', BB, 'INTP SMGR'], GCF: ['GC=F', AU, ''], SIF: ['SI=F', 'ANTM MDKA BRMS', ''], HGF: ['HG=F', 'AMMN MDKA ANTM INCO', ''], BZF: ['BZ=F', 'MEDC ENRG ELSA AKRA PGAS', 'GIAA TPIA BRPT'], ZLF: ['ZL=F', SAWIT, 'UNVR ICBP'], IDRX: ['IDR=X', 'ITMG AADI ADRO INCO INKP TKIM', 'KLBF ERAA MAPI ICBP INDF CTRA BSDE BBRI BBCA BMRI'] };
exports.PASANG = PASANG;
const { berhenti } = require('./jaga.cjs'), ok = Number.isFinite, HARI = 86400, r1 = (x) => Math.round(x * 10) / 10;
// Minggu ke berapa (Senin-Minggu) menurut jam setempat; geser: detik dari UTC
const minggu = (t, geser) => Math.floor(((t + geser) / HARI + 3) / 7);
// Harga terakhir tiap minggu. Untuk barang luar negeri, Jumat dibuang: pasarnya tutup sesudah BEI, jadi belum bisa memengaruhi minggu itu.
const akhir = (d, luar) => { const m = new Map(); d.t.forEach((t, i) => { const c = d.c[i]; if (!(c > 0)) return; const g = luar ? 0 : 25200; const w = minggu(t, g); m.set(luar && new Date(t * 1000).getUTCDay() === 5 ? w + 1 : w, [t, c]); }); return m; };
const gerak = (m) => { const o = new Map(); for (const [w, [, c]] of m) { const p = m.get(w - 1); if (p) o.set(w, Math.log(c / p[1])); } return o; };
const kait = (x, y) => { const n = x.length, a = x.reduce((s, v) => s + v, 0) / n, b = y.reduce((s, v) => s + v, 0) / n; let xy = 0, xx = 0, yy = 0; for (let i = 0; i < n; i++) { xy += (x[i] - a) * (y[i] - b); xx += (x[i] - a) ** 2; yy += (y[i] - b) ** 2; } const r = xy / Math.sqrt(xx * yy); return { r, beta: xy / xx, t: r * Math.sqrt((n - 2) / (1 - r * r)), n }; };
exports.kait = kait;
// Gerak luar biasa (pemecahan yang belum disesuaikan) tidak boleh menentukan hasil
const wajar = (v) => Math.abs(v) < .45;
exports.hitung = (h, ambang) => {
  const ix = gerak(akhir(h['^JKSE'])), hasil = {}; let uji = 0;
  for (const [id, [sym, plus, minus]] of Object.entries(PASANG)) {
    if (!h[sym] || berhenti(h[sym].t, h[sym].c, 1000 * h['^JKSE'].t.at(-1), 30)) continue; const k = gerak(akhir(require('./jaga.cjs').kurs(h[sym]), true)), l = [];
    for (const [daftar, arah] of [[plus, 1], [minus, -1]]) for (const s of daftar.split(' ').filter(Boolean)) {
      const d = h[s + '.JK']; if (!d) continue; const g = gerak(akhir(d)), w = [...g.keys()].filter((v) => k.has(v) && ix.has(v) && wajar(g.get(v)) && wajar(k.get(v))).sort((a, b) => a - b);
      if (w.length < 80) { l.push({ s, arah, n: w.length }); continue; } // baru melantai: riwayatnya belum cukup
      const x = w.map((v) => k.get(v)), y = w.map((v) => g.get(v) - ix.get(v)), a = kait(x, y), t = w.length >> 1, p1 = kait(x.slice(0, t), y.slice(0, t)), p2 = kait(x.slice(t), y.slice(t)); uji++;
      const bts = ambang(x), naik = w.map((v, i) => i).filter((i) => x[i] >= bts), menang = (il) => il.filter((i) => y[i] * arah > 0).length;
      const z = w.map((v, i) => i).filter((i) => k.has(w[i] - 1)), a1 = kait(z.map((i) => k.get(w[i] - 1)), z.map((i) => y[i]));
      l.push({ s, arah, ...a, t1: a1.t, r1: p1.r, r2: p2.r, bts, m: naik.length, ya: menang(naik), biasa: menang(w.map((v, i) => i)) / w.length });
    }
    hasil[id] = l;
  }
  return { hasil, uji };
};

// 2 = terbukti ikut (lolos syarat ketat karena puluhan pasangan diuji sekaligus), 1 = ada tanda, 0 = tidak terbukti
exports.tingkat = (x) => (x.r === undefined ? null : x.t * x.arah >= 3.5 && x.r1 * x.arah >= .1 && x.r2 * x.arah >= .1 ? 2 : x.t * x.arah >= 2 && x.r1 * x.arah > 0 && x.r2 * x.arah > 0 ? 1 : 0);
const q80 = (x) => [...x].sort((a, b) => a - b)[Math.floor(x.length * .8)];
exports.ringkas = (h, at) => {
  const { hasil, uji } = exports.hitung(h, q80), semua = Object.values(hasil).flat().filter((x) => x.r !== undefined), d = {};
  for (const id in hasil) d[id] = hasil[id].map((x) => { const g = exports.tingkat(x); return g === null ? [x.s, x.arah, null] : [x.s, x.arah, g, Math.round(x.beta * 100) / 100, x.ya, x.m, Math.round(x.biasa * 100), r1(100 * (Math.exp(x.bts) - 1))]; }).sort((a, b) => (b[2] ?? -1) - (a[2] ?? -1) || Math.abs(b[3] || 0) - Math.abs(a[3] || 0));
  return { v: 1, at, uji, dulu: semua.filter((x) => x.t1 * x.arah >= 3.5).length, d }; // dulu: pasangan yang komoditasnya mendahului saham
};
async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), { get } = require('./yahoo.cjs');
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')); } catch (e) { return null; } }, kirim = (o) => { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'ikut.json'), JSON.stringify(o)); };
  const lama = baca('ikut.json'); if (lama && lama.v === 1 && Date.now() - lama.at < 20 * 36e5) { kirim(lama); return console.log('ikut: memakai hitungan hari ini'); }
  try {
    const h = require('./jaga.cjs').betulkanSimpanan(baca('harga5.json') || {}), perlu = [...Object.values(PASANG).map((x) => x[0]), '^JKSE', ...Object.values(PASANG).flatMap((x) => `${x[1]} ${x[2]}`.split(' ')).filter(Boolean).map((s) => s + '.JK')];
    let gagal = 0; for (const y of new Set(perlu)) { if (h[y] && !/[=]/.test(y)) continue; try { const r = (await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?range=5y&interval=1d&events=div%2Csplit`)).chart.result[0]; h[y] = { t: r.timestamp, c: r.indicators.quote[0].close }; } catch (e) { if (++gagal > 8) throw new Error('sumber menolak'); } }
    if (!h['^JKSE'] || !h['GC=F']) throw new Error('harga pokok tidak lengkap');
    const o = exports.ringkas(h, Date.now()); kirim(o); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(path.join(CACHE, 'ikut.json'), JSON.stringify(o));
    console.log(`ikut: ${o.uji} pasangan, ${Object.values(o.d).flat().filter((x) => x[2] === 2).length} terbukti, ${Object.values(o.d).flat().filter((x) => x[2] === 1).length} ada tanda, ${o.dulu} mendahului, gagal ambil ${gagal}`);
  } catch (e) { if (lama) kirim(lama); console.log('ikut gagal:', e.message, lama ? '(memakai hitungan sebelumnya)' : ''); }
}
if (require.main === module) main();
