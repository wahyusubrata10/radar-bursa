// Berita saham gratis: judul dari RSS media Indonesia dan Google News, berita Amerika dari Yahoo. node pipeline/berita.cjs [--out site/data] [--cache .cache]
// Hanya judul, nama media, tanggal, dan tautan yang disimpan. Arahnya dinilai nilai-berita.cjs, lalu dibandingkan dengan gerak harga sesudahnya.
const fs = require('fs'), path = require('path'); const { get } = require('./yahoo.cjs'), { N, US, UTAMA } = require('./names.cjs'), { nilai } = require('./nilai-berita.cjs');
const HARI = 864e5, SIMPAN = 14 * HARI, usSet = new Set(Object.values(US).join(' ').split(' ')), ID = Object.keys(N).filter((s) => !usSet.has(s));
const RSS = [['CNBC Indonesia', 'https://www.cnbcindonesia.com/market/rss'], ['Detik Finance', 'https://finance.detik.com/bursa-dan-valas/rss'], ['Antara', 'https://www.antaranews.com/rss/ekonomi-bursa.xml']];
const google = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:7d')}&hl=id&gl=ID&ceid=ID:id`;

// ---------- Membaca RSS ----------
const lepas = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : ' '; }).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
exports.urai = (xml, media, sekarang = Date.now()) => {
  const o = []; for (const m of String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) { const f = (k) => { const x = m[1].match(new RegExp(`<${k}\\b[^>]*>([\\s\\S]*?)</${k}>`, 'i')); return x ? lepas(x[1]) : ''; };
    let t = f('title'), u = f('link') || f('guid'), md = f('source') || media; const d = Date.parse(f('pubDate') || f('dc:date')); if (md && t.endsWith(' - ' + md)) t = t.slice(0, -md.length - 3).trim();
    if (!t || t.length < 15 || !/^https?:\/\//.test(u) || !Number.isFinite(d) || d > sekarang + 36e5 || d < sekarang - SIMPAN) continue; o.push({ t: t.slice(0, 220), u, m: md || 'Media', d, mk: 'id' }); }
  return o;
};

// ---------- Berita kembar dari banyak media dijadikan satu ----------
const kata = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));
const mirip = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)); };
// Situs kecil sering menyalin ulang atau menulis asal. Kabar tampil hanya bila ada media yang dikenal, dan judulnya diambil dari media itu.
const KENAL = /^(?:cnbc|cnn|detik ?finance|antara|kontan|bisnis\.com|bisnis indonesia|investor\.id|investortrust|emitennews|bloomberg|katadata|idnfinancials|stockwatch|kompas|tempo|liputan6|fortune|idx channel|kabarbursa|suara\.com|pasardana|infobank|beritasatu|bareksa|data indonesia|dataindonesia|warta ekonomi|topbusiness|jawa pos|idn times|viva|tribunnews|kumparan|medcom|metro|okezone|sindonews|republika|tirto|the jakarta post|reuters|investing\.com|tradingview|contoh$)/i;
const kenal = (x) => x.mk === 'us' || KENAL.test(x.m.trim()); exports.kenal = kenal;
exports.satukan = (l) => {
  const o = [], biasa = (j) => ['lain', 'harga', 'pendapat', 'laporan'].includes(j), isi = (g, x) => { for (const k of ['t', 'u', 'm', 'j', 'k', 's', 'arti', 'cek', 'alasan', 'tema']) g[k] = x[k]; g.arah = x.s[0][1]; };
  for (const x of l.slice().sort((a, b) => a.d - b.d)) { const k = kata(x.t), kunci = x.s.map((q) => q[0]).sort().join(), arah = x.s[0][1];
    const g = o.find((y) => y.mk === x.mk && x.d - y.akhir < 3 * HARI && y.kunci === kunci && ((y.j === x.j && !biasa(x.j) && y.arah === arah) || (mirip(k, y.kata) >= 0.6 && (y.j === x.j ? y.arah === arah : biasa(y.j) || biasa(x.j)))));
    if (!g) { o.push({ ...x, media: new Set([x.m]), akhir: x.d, kata: k, kunci, arah }); continue; }
    g.media.add(x.m); g.akhir = x.d; if (biasa(g.j) && !biasa(x.j)) isi(g, x); else if (g.j === x.j && ((kenal(x) && !kenal(g)) || (kenal(x) === kenal(g) && x.t.length > 40 && x.t.length < g.t.length))) isi(g, x);
    if (!x.rencana) delete g.rencana; if (!x.kabur) delete g.kabur; }
  return o.filter(kenal).map(({ media, kata: _, kunci, arah, akhir, ...x }) => ({ ...x, n: media.size }));
};

// ---------- Harga sejak berita keluar ----------
// Dibandingkan dengan penutupan terakhir SEBELUM hari berita; pembandingnya gerak tengah semua saham sepasar pada rentang yang sama.
const zona = { id: 7 * 36e5, us: -5 * 36e5 }, nomor = (ms, mk) => Math.floor((ms + zona[mk]) / HARI);
exports.sejak = (riwayat, d, mk) => { const h = nomor(d, mk); let i = riwayat.t.length - 1; if (i < 1 || riwayat.t[i] < h) return null; while (i >= 0 && riwayat.t[i] >= h) i--; return i < 0 ? null : (riwayat.c[riwayat.c.length - 1] / riwayat.c[i] - 1) * 100; };

exports.tutup = (j) => j.c;
const argOut = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); };
if (require.main === module) (async () => {
  const OUT = argOut('--out', 'site/data'), CACHE = argOut('--cache', '.cache'), kini = Date.now(), batas = kini + 100e3; const L = JSON.parse(fs.readFileSync(path.join(OUT, 'latest.json'), 'utf8'));
  let lama = []; try { lama = JSON.parse(fs.readFileSync(path.join(CACHE, 'berita.json'), 'utf8')).filter((x) => x.d > kini - SIMPAN); } catch (e) { /* pertama kali */ }
  const mentah = [], sumber = {}; const ambil = async (nama, f) => { if (Date.now() > batas) return; try { const a = await f(); mentah.push(...a); (sumber[nama] ||= [0, 0])[0] += a.length; } catch (e) { (sumber[nama] ||= [0, 0])[1]++; } };
  const q = []; for (let i = 0; i < ID.length; i += 7) q.push(`(${ID.slice(i, i + 7).join(' OR ')}) saham`); q.push('harga batu bara OR nikel OR CPO OR emas dunia emiten', 'BI rate OR rupiah OR suku bunga saham', 'BEI suspensi OR UMA saham');
  await Promise.all([
    (async () => { for (const [n, u] of RSS) await ambil(n, async () => exports.urai(await get(u, 'text'), n)); })(),
    (async () => { for (const x of q) { if (sumber['Google News'] && sumber['Google News'][1] >= 3) break; await ambil('Google News', async () => exports.urai(await get(google(x), 'text'))); } })(),
    (async () => { const sisa = [...usSet].filter((s) => !UTAMA.includes(s)), g = Math.floor(kini / 36e5) % 5; for (const s of [...UTAMA, ...sisa.filter((_, i) => i % 5 === g)]) await ambil('Yahoo Finance', async () => ((await get(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(s)}&quotesCount=0&newsCount=10`)).news || []).filter((x) => x.title && /^https?:/.test(x.link)).map((x) => ({ t: x.title.slice(0, 220), u: x.link, m: x.publisher, d: x.providerPublishTime * 1e3, mk: 'us' })).filter((x) => x.d > kini - SIMPAN)); })(),
  ]);
  const semua = new Map(); for (const x of [...lama, ...mentah]) semua.set(x.mk + x.m + x.t.toLowerCase(), x); const simpan = [...semua.values()];
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(path.join(CACHE, 'berita.json'), JSON.stringify(simpan)); if (!mentah.length && !lama.length) throw new Error('semua sumber berita gagal: ' + JSON.stringify(sumber));
  const ada = new Set(L.stocks.map((s) => s.s)); let hasil = []; for (const x of simpan) { const r = nilai(x.t, x.mk); if (!r) continue; r.s = r.s.filter(([s]) => ada.has(s)); if (r.s.length) hasil.push({ ...x, ...r }); }
  hasil = exports.satukan(hasil).sort((a, b) => b.d - a.d); const hitung = {}; hasil = hasil.filter((x) => !['harga', 'pendapat', 'lain'].includes(x.j) || x.s.every(([s]) => (hitung[s] = (hitung[s] || 0) + 1) <= 3)); const muat = { id: 260, us: 160 }; hasil = hasil.filter((x) => muat[x.mk === 'us' ? 'us' : 'id']-- > 0); // berita AS tidak menggeser berita BEI
  const H = {}; for (const s of L.stocks) { try { const j = JSON.parse(fs.readFileSync(path.join(OUT, 's', s.s + '.json'), 'utf8')); let t = j.t0; H[s.s] = { mk: s.mk, old: s.old, t: [t, ...j.dt.map((x) => (t += x))].slice(-25), c: exports.tutup(j).slice(-25) }; } catch (e) { /* tanpa riwayat */ } }
  const tengah = {}; const pasar = (d, mk) => (tengah[mk + nomor(d, mk)] ??= (() => { const a = Object.values(H).filter((h) => h.mk === mk && !h.old).map((h) => exports.sejak(h, d, mk)).filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; })());
  const r1 = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : null);
  const items = hasil.map((x) => ({ t: x.t, u: x.u, m: x.m, d: x.d, n: x.n, mk: x.mk, j: x.j, k: x.k, a: x.arti, c: x.cek, ...(x.rencana ? { r: 1 } : {}), ...(x.kabur ? { q: 1 } : {}), ...(x.tema ? { z: 1 } : {}), p: r1(pasar(x.d, x.mk)), s: x.s.map(([s, n]) => [s, n, H[s] && !H[s].old ? r1(exports.sejak(H[s], x.d, x.mk)) : null, ...(x.alasan && x.alasan[s] ? [x.alasan[s]] : [])]) }));
  const f = path.join(OUT, 'berita.json'); fs.writeFileSync(f + '.baru', JSON.stringify({ v: 1, at: kini, sumber, items })); fs.renameSync(f + '.baru', f);
  console.log(`berita: ${mentah.length} judul diambil, ${items.length} kabar, ${items.filter((x) => x.s.some((s) => s[1])).length} berarah;`, JSON.stringify(sumber), `${((Date.now() - kini) / 1000).toFixed(0)} detik`);
})().catch((e) => { console.error('BERITA GAGAL:', e.message); process.exitCode = 1; });
