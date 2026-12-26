// Seasonality: return per bulan sampai 20 tahun untuk tiap saham, IHSG, dan S&P 500. Hasilnya data/m/<KODE>.json (sekitar 1 KB), diunduh HP hanya saat lembarnya dibuka.
// Harga bulanan diminta ke Yahoo paling sering sekali sebulan. Lima tahun terakhir dihitung ulang dari simpanan harga harian (uji.cjs, panjang.cjs), yang sudah diperiksa jaga.cjs
const { jk: JK } = require('./emiten.cjs');
const fs = require('fs'), path = require('path'), H = require('../site/musim-hitung.js'), J = require('./jaga.cjs');
const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); };
const TAHUN = 20, DIAM = 6, INDEKS = { id: ['IHSG', '^JKSE'], us: ['SPX', '^GSPC'] }, LOMPAT = 4;
const bulanT = (t, geser) => { const d = new Date((t + geser) * 1000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
exports.bulanT = bulanT;

// Closing terakhir tiap bulan. Bulan paling akhir selalu dibuang: baru dianggap selesai kalau sudah ada harga di bulan berikutnya
exports.closing = (t, c, geser) => { const o = new Map(); t.forEach((x, i) => { if (c[i] > 0) o.set(bulanT(x, geser), c[i]); }); if (o.size) o.delete(Math.max(...o.keys())); return o; };
// Return bulan ke bulan; butuh closing bulan sebelumnya, jadi bulan IPO dan bulan sesudah jeda kosong
exports.retur = (cl) => { const o = new Map(); for (const [b, c] of cl) { const a = cl.get(b - 1); if (a > 0) o.set(b, (c / a - 1) * 100); } return o; };
// Jawaban Yahoo menjadi {t0, c, sp}. Setengah hari ditambahkan karena awal bulan di New York bergeser sejam saat jam musim dingin
exports.ringkas = (r) => {
  const q = r.indicators.quote[0].close, geser = (r.meta.gmtoffset || 0) + 43200, cl = exports.closing(r.timestamp, q, geser), k = [...cl.keys()].sort((a, b) => a - b); if (!k.length) return null; const c = []; for (let b = k[0]; b <= k[k.length - 1]; b++) c.push(cl.has(b) ? +cl.get(b).toPrecision(7) : null);
  return { b0: k[0], c, sp: Object.values((r.events && r.events.splits) || {}).filter((x) => x.numerator > 0 && x.denominator > 0 && x.numerator !== x.denominator).map((x) => [bulanT(x.date, geser), x.numerator / x.denominator]) };
};
// Stock split yang belum disesuaikan: di bulan split harganya bergerak tepat sebesar pengalinya. Harga lama dibagi pengali itu.
// Lompatan lain di atas empat kali lipat (atau di bawah seperempat) dalam sebulan dianggap data rusak, begitu juga di atas 2,2 kali tepat sesudah
// harganya diam tiga bulan: riwayat sebelumnya dibuang. Harga yang sama persis enam bulan beruntun berarti tidak ada transaksi: bulan itu dikosongkan
exports.bersih = (x) => {
  const cl = new Map(); x.c.forEach((c, i) => { if (c > 0) cl.set(x.b0 + i, c); }); let betul = 0, potong = 0;
  for (const [b, k] of x.sp || []) for (const m of [b - 1, b, b + 1]) { const a = cl.get(m - 1), z = cl.get(m); if (!(a > 0 && z > 0) || Math.abs(Math.log(k)) < .4 || Math.abs(Math.log((z / a) * k)) > .3 || Math.abs(Math.log(z / a)) < .3) continue; for (const [q, c] of cl) if (q < m) cl.set(q, c / k); betul++; break; }
  const u = [...cl.keys()].sort((a, b) => a - b); for (let i = u.length - 1; i > 0; i--) { const k = cl.get(u[i]) / cl.get(u[i - 1]); const beku = [1, 2, 3].every((n) => i > n && cl.get(u[i - 1]) === cl.get(u[i - 1 - n])); if (Math.abs(Math.log(k)) > Math.log(beku ? 2.2 : LOMPAT)) { potong = i; for (let j = 0; j < i; j++) cl.delete(u[j]); break; } }
  return { cl, betul, potong };
};
const buangDiam = (cl, r) => { const k = [...cl.keys()].sort((a, b) => a - b); for (let i = 1, n = 0; i <= k.length; i++) { if (i < k.length && cl.get(k[i]) === cl.get(k[i - 1])) { n++; continue; } if (n >= DIAM) for (let j = i - n; j < i; j++) r.delete(k[j]); n = 0; } return r; };
// Harga harian lebih dipercaya daripada bulanan untuk bulan yang dimiliki keduanya. pc: closing bulan terakhir yang selesai, pada skala harga sekarang
exports.gabung = (bulanan, harian, geser) => {
  const lama = bulanan && exports.bersih(bulanan).cl, r = lama ? buangDiam(lama, exports.retur(lama)) : new Map(); let pc = null, akhir = -1; if (harian && harian.t.length > 30) { const cl = exports.closing(harian.t, harian.c, geser); if (harian.rusak != null) for (const b of r.keys()) if (b === harian.rusak) r.delete(b); for (const [b, x] of buangDiam(cl, exports.retur(cl))) r.set(b, x); if (cl.size) { akhir = Math.max(...cl.keys()); pc = cl.get(akhir); } }
  const batas = Math.max(-1, ...r.keys()); const awal = (Math.floor(batas / 12) - TAHUN + 1) * 12; for (const b of r.keys()) if (b < awal) r.delete(b); return { r, pc: akhir === batas ? pc : null };
};

async function ambil(simpan, L, tulis) {
  const { get } = require('./yahoo.cjs'), kini = new Date(), b = kini.getUTCFullYear() * 12 + kini.getUTCMonth(), lama = (x) => !x || new Date(x.at).getUTCFullYear() * 12 + new Date(x.at).getUTCMonth() < b, l = L.filter((x) => lama(simpan[x.y])), mulai = Date.now(), s = Math.floor(mulai / 1000); let baru = 0, tolak = 0, gagal = 0;
  await Promise.all([0, 1, 2].map(async (a) => { for (let i = a; i < l.length; i += 3) { if (tolak || gagal >= 6 || Date.now() - mulai > 100e3) return; try { const r = (await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(l[i].y)}?period1=${s - Math.floor((TAHUN + 1.1) * 365.25 * 86400)}&period2=${s}&interval=1mo&events=split`)).chart.result[0], x = exports.ringkas(r); if (x) { simpan[l[i].y] = { at: Date.now(), ...x }; baru++; } gagal = 0; } catch (e) { gagal++; if (e.status === 429 || e.status === 403) tolak = e.status; } } }));
  if (baru) tulis(); if (l.length) console.log(`musim: ${baru}/${l.length} riwayat bulanan diambil${tolak ? `, berhenti karena ditolak (${tolak})` : ''}`);
}

// Tiap deret berakhir di bulan e: bulan sesudahnya dibuang, bulan yang kurang dikosongkan. 13 tahun: 10 tahun backtest dan 3 tahun untuk bobot pertama
const PANJANG = 156;
exports.satu = (l, e) => { const o = {}; for (const { s, b0, r } of l) { let a = b0, x = r.slice(0, Math.max(0, e - b0 + 1)); while (x.length && a + x.length - 1 < e) x.push(null); if (x.length > PANJANG) { a += x.length - PANJANG; x = x.slice(-PANJANG); } while (x.length && x[0] == null) { x.shift(); a++; } if (x.length >= 36) o[s] = [a, x]; } return o; };

async function main() {
  const OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')); } catch (e) { return null; } };
  const S = JSON.parse(fs.readFileSync(path.join(OUT, 'latest.json'), 'utf8')); if (S.demo) return console.log('musim: data contoh, dilewati');
  const L = [...S.stocks.map((s) => ({ k: s.s, mk: s.mk, tb: s.tb, y: s.mk === 'us' ? s.s : JK(s.s) })), ...['id', ...(S.us ? ['us'] : [])].map((mk) => ({ k: INDEKS[mk][0], mk, y: INDEKS[mk][1], ix: true }))];
  const simpan = baca('musim.json') || {}, tulis = () => { fs.mkdirSync(CACHE, { recursive: true }); const f = path.join(CACHE, 'musim.json'); fs.writeFileSync(f + '.baru', JSON.stringify(simpan)); fs.renameSync(f + '.baru', f); };
  if (!process.argv.includes('--luring')) await ambil(simpan, L, tulis);
  const id = J.betulkanSimpanan(baca('harga5.json') || {}), us = baca('hargaus5.json') || {}, spx = baca('spx5.json'), ihsg = (baca('asli.json') || {}).ihsg || (() => { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'asli.json'), 'utf8')).ihsg; } catch (e) { return null; } })();
  const harian = (x) => (x.ix ? (x.mk === 'us' ? spx : ihsg && { t: ihsg.map((a) => Date.parse(a[0]) / 1000), c: ihsg.map((a) => a[1]) }) : x.mk === 'us' ? us[x.k] : id[x.y]), rapi = (h) => h && Array.isArray(h.t) && Array.isArray(h.c) && h.t.length === h.c.length ? h : null;
  const hasil = []; for (const x of L) { let h = rapi(harian(x)); if (h && x.mk === 'id' && !x.ix) { let a = 0, p = 0; h.c.forEach((c, i) => { if (!(c > 0)) return; if (p && (c / p > 1.65 || c / p < .55)) a = i; p = c; }); if (a) h = { t: h.t.slice(a), c: h.c.slice(a), rusak: bulanT(h.t[a], 25200) }; } const g = exports.gabung(simpan[x.y], h, x.mk === 'us' ? -14400 : x.ix ? 0 : 25200), k = H.kemas(g.r); if (k) hasil.push({ ...x, r: g.r, isi: { v: 1, s: x.k, ...k, ...(g.pc ? { pc: +g.pc.toPrecision(7) } : {}) } }); }
  const cukup = hasil.filter((x) => !x.ix && x.mk === 'id' && x.isi.r.length >= 60).length; if (cukup < 60) throw new Error(`riwayat bulanan tidak cukup (${cukup} saham)`);
  // Uji dengan bahan saham BEI saja; saham AS ikut pola pasar lain dan jumlahnya sedikit
  const u = H.uji(hasil.filter((x) => !x.ix && x.mk === 'id' && !x.tb).map((x) => x.r)), dir = path.join(OUT, 'm'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let B = 0;
  for (const x of hasil) { const j = JSON.stringify({ ...x.isi, ...(u ? { u } : {}) }); B += j.length; fs.writeFileSync(path.join(dir, x.k + '.json'), j); }
  // Portfolio Builder: return bulanan semua saham dalam satu berkas, jadi pilihan saham di HP tidak pernah terlihat dari permintaan jaringannya
  const E = Math.max(...hasil.filter((x) => x.ix).map((x) => x.isi.b0 + x.isi.r.length - 1)), d = exports.satu(hasil.map((x) => x.isi), E); fs.writeFileSync(path.join(OUT, 'bulan.json'), JSON.stringify({ v: 1, at: S.at, e: E, d }));
  console.log(`musim: ${hasil.length} berkas, rata-rata ${Math.round(B / hasil.length)} byte, uji ${JSON.stringify(u)}, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main().catch((e) => { console.error('musim gagal:', e.message); process.exitCode = 1; });
