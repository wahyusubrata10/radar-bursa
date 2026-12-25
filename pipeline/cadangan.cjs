/* Sumber harga cadangan. Yahoo tetap yang utama; berkas ini bekerja hanya bila Yahoo tidak menjawab atau datanya macet.
   Riwayatnya dari jawaban Yahoo terakhir yang disimpan (.cache/harian.json), harga harinya dari halaman saham CNBC Indonesia (BEI dan IHSG saja).
   CNBC tidak menulis volume, jadi harinya hanya dipakai untuk harga dan return. Skor dan plan tetap dari closing terakhir yang lengkap. */
const fs = require('fs'), path = require('path'), J = require('./jaga.cjs');
const HARI = 864e5, WIB = 25200, IX = '^JKSE', bei = (s) => s === IX || s.endsWith('.JK');
const tglWib = (t) => new Date((t + WIB) * 1000).toISOString().slice(0, 10);
exports.UMUR = { bei: 30, lain: 7 }; // hari: sesudah ini riwayat simpanan tidak dipakai lagi

/* ---------- membaca halaman ---------- */
const angka = (t) => { const x = /^\s*-?[\d,]+(\.\d+)?\s*$/.test(t || '') ? +t.replace(/,/g, '') : NaN; return Number.isFinite(x) ? x : null; };
// Hasil: { p, pc: closing sebelumnya, o, h, l, t: detik transaksi terakhir, hari }. null bila halamannya berubah bentuk, bukan saham yang diminta, atau angkanya tidak masuk akal
exports.urai = (html, kode, kini = Date.now()) => {
  if (typeof html !== 'string' || !new RegExp(`type="chart"[^>]*\\scode="${kode.replace(/[.^]/g, '\\$&')}"`).test(html)) return null;
  const isi = (k) => (html.match(new RegExp(`>\\s*${k}\\s*</span>\\s*<span[^>]*>([^<]*)</span>`)) || [])[1];
  const w = html.match(/Last updated:(?:&nbsp;|\s)*(\d\d):(\d\d):(\d\d) WIB \| (\d\d)\/(\d\d)\/(20\d\d)/); if (!w) return null;
  const sebelum = html.slice(0, w.index), p = angka((sebelum.match(/<h2[^>]*>\s*([\d.,]+)\s*<\/h2>/g) || []).map((x) => x.replace(/<[^>]+>/g, '')).at(-1));
  const pc = angka(isi('PRICE PREV\\. CLOSE')), o = angka(isi('PRICE OPEN')), [l, h] = (isi('PRICE DAY RANGE') || '').split(' - ').map(angka), hari = `${w[6]}-${w[5]}-${w[4]}`, t = Date.parse(`${hari}T${w[1]}:${w[2]}:${w[3]}+07:00`) / 1000;
  if (!(p > 0) || !(pc > 0) || !Number.isFinite(t) || t * 1000 > kini + 9e5) return null;
  if (!(o > 0 && l > 0 && h > 0)) return { p, pc, o: null, h: null, l: null, t, hari }; // belum ada transaksi di hari itu
  const e = p * 1e-6; return l <= Math.min(o, p) + e && h >= Math.max(o, p) - e && h / l < 2.5 ? { p, pc, o, h, l, t, hari } : null;
};

/* ---------- menyambung ---------- */
const K = ['open', 'high', 'low', 'close', 'volume'], kunci = (r) => r.indicators.quote[0];
exports.utuh = (j) => { const r = j && j.chart && j.chart.result && j.chart.result[0], q = r && r.indicators && r.indicators.quote && r.indicators.quote[0]; return r && r.meta && r.meta.symbol && Array.isArray(r.timestamp) && r.timestamp.length && q && K.every((k) => Array.isArray(q[k]) && q[k].length === r.timestamp.length) ? r : null; };
const potong = (r, sah) => { const q = kunci(r), ix = r.timestamp.map((t, i) => i).filter((i) => sah(r.timestamp[i], i)), s = (a) => ix.map((i) => a[i]); return { meta: { symbol: r.meta.symbol, longName: r.meta.longName, shortName: r.meta.shortName }, timestamp: s(r.timestamp), events: r.events, indicators: { quote: [Object.fromEntries(K.map((k) => [k, s(q[k])]))] } }; };
// Yang disimpan hanya hari yang sudah selesai dan lengkap, tanpa harga sesaat di meta. Tanpa ini harga siang bisa terbaca sebagai closing
exports.bekukan = (r, kini = Date.now()) => { const q = kunci(r), a = bei(r.meta.symbol) ? 'id' : 'us', t = new Set(J.potongHariIni({ t: r.timestamp }, a, kini).t); return potong(r, (x, i) => t.has(x) && K.slice(0, 4).every((k) => q[k][i] > 0)); };
/* r: hasil bekukan(). x: harga hari ini dari urai(). sela: [[hari, o, h, l, c, tutup]], hari-hari sebelumnya yang juga hanya diketahui dari cadangan.
   antara(akhir, hari): hari bursa di antara keduanya, supaya hari yang terlewat ketahuan walau closing-nya kebetulan sama. Kosong berarti tidak diketahui
   Hasil: { r, n: jumlah hari tempelan, cek: harga hari ini terbukti baru }. Kalau rantainya putus (aksi korporasi, atau ada hari yang terlewat), tidak ada yang ditempel */
exports.sambung = (r, x, sela = [], antara = () => []) => {
  const lama = { r, n: 0, cek: false }, akhir = r.timestamp.length ? tglWib(r.timestamp.at(-1)) : '', ix = r.meta.symbol === IX; if (!x || !akhir) return lama; if (x.hari <= akhir) return { ...lama, cek: true };
  const s = sela.filter((y) => y[0] > akhir && y[0] < x.hari).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((y) => [...y]), z = s.at(-1), cocok = (a) => Math.abs(a / x.pc - 1) <= (ix ? 1e-5 : 5e-4), hr = antara(akhir, x.hari);
  // IHSG tiga desimal: closing yang bertemu sudah cukup menjadi bukti. Selain itu urutan harinya harus lengkap
  const lengkap = !!hr && hr.length === s.length && hr.every((d, i) => d === s[i][0]), pasti = !z || z[5]; if (!lengkap && !(ix && pasti)) return lama;
  // Hari kemarin mungkin terakhir dilihat sebelum penutupan. Closing sebenarnya tertulis di halaman hari ini
  if (pasti) { if (!cocok(z ? z[4] : kunci(r).close.at(-1))) return lama; } else { if (Math.abs(z[4] / x.pc - 1) > .1) return lama; z[4] = x.pc; z[2] = Math.max(z[2], x.pc); z[3] = Math.min(z[3], x.pc); }
  if (!(x.o > 0)) return { ...lama, cek: !s.length }; // hari ini belum ada transaksi
  const g = x.p / x.pc; if (g > 1.36 || g < .84) return lama; // di luar batas ARA dan ARB: closing acuannya belum disesuaikan dengan aksi korporasi
  const o = potong(r, () => true), q = kunci(o); for (const [d, a, h, l, c] of [...s, [x.hari, x.o, x.h, x.l, x.p]]) { o.timestamp.push(Date.parse(d + 'T09:00:00+07:00') / 1000); [a, h, l, c, 0].forEach((v, i) => q[K[i]].push(v)); }
  return { r: o, n: s.length + 1, cek: true };
};
const sesi = (dari, ke, hari) => { const h = (j) => Date.parse(`${hari}T${j}:00+07:00`) / 1000, jumat = new Date(hari).getUTCDay() === 5; return [['09:00', jumat ? '11:30' : '12:00'], [jumat ? '14:00' : '13:30', '16:00']].reduce((a, [x, y]) => a + Math.max(0, Math.min(ke, h(y)) - Math.max(dari, h(x))), 0); };
exports.macet = (a, x, batas = 3600) => !!x && x.o > 0 && a > 0 && tglWib(a) <= x.hari && sesi(a, x.t, x.hari) > batas;

/* ---------- mengambil ---------- */
const kodeCnbc = (s) => (s === IX ? '.JKSE' : s), tidur = (ms) => new Promise((f) => setTimeout(f, ms));
exports.pengambil = ({ f = fetch, jeda = 150, kini = Date.now, sabar = 18e4 } = {}) => {
  let next = 0, gagal = 0, tunggu = 0; return async (s) => { // berhenti sesudah 8 kegagalan berturut-turut, atau sesudah terlalu lama menunggu halaman yang tidak datang
    if (gagal >= 8 || tunggu >= sabar) return null; const kode = kodeCnbc(s);
    for (let k = 0; k < 2; k++) {
      const at = Math.max(Date.now(), next); next = at + jeda; if (at > Date.now()) await tidur(at - Date.now()); const mulai = Date.now();
      try { const r = await f(`https://www.cnbcindonesia.com/market-data/quote/${kode}`, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) }); if (r.status === 404) return null; if (r.ok) { const x = exports.urai(await r.text(), kode, kini()); if (x) { gagal = 0; return x; } break; } if (r.status !== 429 && r.status < 500) break; } catch (e) {}
      tunggu += Date.now() - mulai; if (tunggu >= sabar) return null;
      if (!k) await tidur(jeda * 10);
    }
    gagal++; return null;
  };
};

/* Penjaga satu jalan pembuatan data. ambil: yahoo.get, lihat: pengambil() */
exports.buat = ({ cache, ambil, lihat = exports.pengambil(), kini = Date.now, libur = new Set() }) => {
  const F = path.join(cache, 'harian.json'); let g = null; try { g = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) {} if (!g || g.v !== 1 || typeof g.d !== 'object' || typeof g.sela !== 'object' || !g.d || !g.sela) g = { v: 1, d: {}, sela: {} };
  // Simpanan yang bentuknya rusak dibuang satu per satu, bukan menggagalkan semuanya
  for (const s in g.d) if (!g.d[s] || !(g.d[s].at > 0) || !exports.utuh({ chart: { result: [g.d[s].r] } })) delete g.d[s];
  for (const s in g.sela) if (!Array.isArray(g.sela[s]) || !g.sela[s].every((y) => Array.isArray(y) && /^20\d\d-\d\d-\d\d$/.test(y[0]) && y.slice(1, 5).every((v) => v > 0))) delete g.sela[s];
  const o = { tempel: {}, segar: new Set(), lama: new Set(), macet: false, patokan: null, basi: false, tutup: false }; let hariIX = null;
  const hariBursa = (a, b) => { const l = []; for (let t = Date.parse(a) + HARI; t < Date.parse(b); t += HARI) { const d = new Date(t).toISOString().slice(0, 10); if (new Date(t).getUTCDay() % 6 && !libur.has(d)) l.push(d); } return l; };
  const catatIX = (r, t = 0) => { hariIX = [...new Set([...r.timestamp, ...(t ? [t] : [])].map(tglWib))].sort(); };
  const simpanSela = (s, x) => { if (!x || !(x.o > 0)) return; const tutup = o.tutup && x.hari === o.patokan.hari ? 1 : 0; g.sela[s] = [...(g.sela[s] || []).filter((y) => y[0] !== x.hari), [x.hari, x.o, x.h, x.l, x.p, tutup]].slice(-30); };
  // IHSG cadangan berhenti di hari yang sudah lengkap di simpanan (bursa tutup atau libur): tidak ada yang perlu ditanyakan per saham
  const lengkap = (r) => o.patokan && r.timestamp.length && tglWib(r.timestamp.at(-1)) >= o.patokan.hari;
  const pakai = async (s, r) => { const x = !bei(s) || o.basi ? null : s === IX || lengkap(r) ? o.patokan : await lihat(s), z = exports.sambung(r, x, g.sela[s], s === IX ? hariBursa : (a, b) => (hariIX && hariIX.includes(b) ? hariIX.filter((d) => d > a && d < b) : null)); if (s === IX && z.cek) catatIX(z.r); if (z.n) { simpanSela(s, x); o.tempel[s] = z.n; } (z.cek ? o.segar : o.lama).add(s); return { chart: { result: [z.r] } }; };
  // Dipanggil sekali di awal. Satu permintaan, sekaligus memastikan cadangannya masih terbaca sebelum benar-benar dibutuhkan
  o.siap = async () => {
    const x = (o.patokan = await lihat(IX)); if (!x) return x; const k = kini() / 1000, hari = tglWib(k), buka = new Date(hari).getUTCDay() % 6 && !libur.has(hari);
    o.tutup = x.t >= Date.parse(x.hari + 'T16:00:00+07:00') / 1000; // jam milik IHSG, bukan jam sekarang: halaman yang berhenti pukul 14.00 bukan closing
    o.basi = !!buka && exports.macet(x.t, { o: 1, hari, t: k }); return x; // cadangannya sendiri yang tertinggal
  };
  // Riwayat harian satu simbol: Yahoo, atau simpanan ditambah harga cadangan
  o.harian = async (url, s) => {
    let r = null, sebab; try { const j = await ambil(url); r = exports.utuh(j); if (!r) throw new Error('jawaban kosong'); if (s === IX) o.macet = exports.macet(r.meta.regularMarketTime || r.timestamp.at(-1), o.patokan, o.tutup ? 900 : 3600); // sesudah closing batasnya lebih ketat, supaya harga pukul 15.05 tidak terbit sebagai closing
      if (!(o.macet && bei(s))) { g.d[s] = { at: kini(), r: exports.bekukan(r, kini()) }; const z = tglWib(r.timestamp.at(-1)); if (g.sela[s]) { g.sela[s] = g.sela[s].filter((y) => y[0] > z); if (!g.sela[s].length) delete g.sela[s]; } if (s === IX) catatIX(r, r.meta.regularMarketTime); o.segar.add(s); return j; } } catch (e) { sebab = e; }
    // Yahoo macet: hari yang ada di cadangan dibuang dari jawaban Yahoo, karena bisa berisi harga setengah hari
    if (r && o.macet && bei(s)) return pakai(s, exports.bekukan(potong(r, (t) => tglWib(t) < o.patokan.hari), kini()));
    const a = g.d[s]; if (!a || kini() - a.at > exports.UMUR[bei(s) ? 'bei' : 'lain'] * HARI) throw sebab; return pakai(s, potong(a.r, () => true));
  };
  o.simpan = () => { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(F + '.baru', JSON.stringify(g)); fs.renameSync(F + '.baru', F); };
  return o;
};
