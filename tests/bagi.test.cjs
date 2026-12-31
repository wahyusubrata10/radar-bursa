const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const B = (f) => fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'), baris = (f, awal) => B(f).split('\n').find((x) => x.startsWith(awal));
// Rumus aslinya dipakai, hanya data dan layarnya yang diganti
const C = vm.createContext({ console });
vm.runInContext(['teknikal.js', 'indikator-hitung.js', 'mtf-hitung.js', 'pola-hitung.js', 'scan-hitung.js'].map(B).join('\n') + '\n' + [baris('app.js', 'const nf ='), baris('app.js', 'const num ='), baris('app.js', 'const pct ='), baris('app.js', 'const fraksi ='), baris('app.js', 'const money =')].join('\n') + `
const RATING = { 2: 'Strong bullish', 1: 'Bullish', 0: 'Netral', '-1': 'Bearish', '-2': 'Strong bearish' }, SINYAL = {}, DATA = { usd: 16000 }; let tutup = true;
const final = () => tutup, SCAN = { punya: (s) => s.sc || null }, POLA = { punya: () => null }, MEJA = { uji: { putusan: () => null, J: () => null } }, JUDUL = (s) => s.j || ['x', s.v === 'hindari' ? 'Hindari' : 'Belum ada setup teknikal', 'Volatilitas tinggi.'];
` + B('bagi-hitung.js') + '\nthis.H = BAGIH; this.tutup = (v) => { tutup = v; };', C);
const H = C.H, lilin = (n, v = 1e6) => { const o = { t: [], o: [], h: [], l: [], c: [], vol: [], q: 1, z: [{ j: 'a', lo: 1290, hi: 1310, n: 3 }, { j: 'b', lo: 990, hi: 1010, n: 2 }] }; for (let i = 0; i < n; i++) { const c = 1000 + i + Math.round(Math.sin(i / 4) * 30); o.t.push(20000 + i); o.o.push(c - 5); o.h.push(c + 12); o.l.push(c - 14); o.c.push(c); o.vol.push(v); } return o; };
const S = (h, x = {}) => ({ s: 'ABCD', n: 'Abadi Citra', sec: 'Energi', mk: 'id', p: h.c.at(-1), d: 1.25, w: 2, m: 3, y: null, v: 'pantau', day: '2026-12-30', hi: 1400, lo: 900, val: 5e9, f: { pe: 10, roe: -4 }, x: { rs: 70, m3: 5 }, plan: { lo: 1180, hi: 1200, cut: 1140, t1: 1300, t2: 1400, rr: 1.67 }, ...x });
const bersih = (t) => eq.ok(!/NaN|undefined|null|Infinity/.test(t), t);

test('caption memuat rating, MA, level, dan trading plan; angkanya sama dengan plan', () => {
  const h = lilin(260), D = H.potret(S(h), h, null), t = H.caption(D); bersih(t);
  for (const x of ['*ABCD* ', 'closing 30 Des 2026', 'Rating: 1D ', 'MA200 ', 'Resistance: 1.300', 'Support: 1.000', 'Entry 1.180–1.200', 'Stop loss 1.140 (−5,0%)', 'Target 1.300, 1.400', 'Risk/reward 1 : 1,7']) eq.ok(t.includes(x), x + '\n' + t); eq.ok(!/Fin Sabana|rekomendasi/i.test(t) && !/Fin Sabana|rekomendasi/i.test(B('bagi.js')), 'tanpa nama aplikasi dan disclaimer, sesuai permintaan');
  eq.equal(D.ind.length, 10); eq.equal(D.gerak.length, 3, 'return 1 tahun kosong tidak ditulis');
});
test('saham Hindari dan saham di luar daftar utama tanpa trading plan', () => {
  const h = lilin(260); for (const x of [{ v: 'hindari' }, { tp: 1 }, { plan: null }]) { const D = H.potret(S(h, x), h, null), t = H.caption(D); eq.equal(D.plan, null); eq.ok(!t.includes('Entry') && !t.includes('Stop loss'), t); eq.ok(!D.lv.some((l) => /Target|Stop/.test(l.nm))); bersih(t); }
});
test('riwayat pendek dan volume yang belum ada ditulis n/a, bukan angka karangan', () => {
  const h = lilin(4), D = H.potret(S(h, { plan: null, f: {}, x: {} }), h, null), t = H.caption(D); bersih(t); eq.ok(t.includes('MA20 n/a')); eq.ok(t.includes('RSI n/a, MACD n/a, Stochastic n/a'), t);
  const a = lilin(120); a.vol[119] = 0; const E = H.potret(S(a, { sb: 1 }), a, null); eq.ok(H.caption(E).includes('RVOL n/a'));
});
test('harga berjalan tidak disebut closing', () => { C.tutup(false); const h = lilin(120), t = H.caption(H.potret(S(h), h, null)); C.tutup(true); eq.ok(t.includes(', harga 30 Des 2026')); eq.ok(!t.includes('closing')); });
test('trading plan tidak pernah tampil tanpa status', () => {
  const h = lilin(260), t = (x) => H.caption(H.potret(S(h, x), h, null));
  eq.ok(t({ j: ['netral', 'Risk/reward 1 : 0,8', 'Minimum 1 : 2 setelah fee.'] }).includes('Status: Belum layak entry\nRisk/reward 1 : 0,8 dari last price, minimum 1 : 2 setelah fee.\n\nTrading plan'));
  eq.ok(t({ wait: 'turun', j: ['pantau', 'Tunggu pullback ke 1.200', '1,0% di atas area entry.'] }).includes('Status: Tunggu pullback\n1,0% di atas area entry.')); eq.ok(t({ v: 'menarik', j: ['menarik', 'Lolos kriteria, entry 1.180–1.200', 'Harga di area entry.'] }).includes('Status: Lolos kriteria\n'));
  eq.ok(t({}).includes('Status: Belum ada setup teknikal'));
});
test('harga saham US di caption memakai dolar', () => { const h = lilin(260), t = H.caption(H.potret(S(h, { s: 'BRK-B', mk: 'us', p: 587.84 }), h, null)); eq.ok(t.startsWith('*BRK-B* US$587,84 ('), t); });
test('uang: rupiah dan dolar', () => { eq.equal(H.uang(577.6e9, 'id'), 'Rp578 M'); eq.equal(H.uang(3.1e12, 'id'), 'Rp3,1 T'); eq.equal(H.uang(16e12, 'us'), '$1,0 B'); eq.equal(H.uang(undefined, 'id'), 'n/a'); });
test('posisi dan simulasi pengguna tidak pernah dibaca', () => { for (const f of ['bagi-hitung.js', 'bagi.js']) eq.ok(!/posisiRiil|statusRiil|\bposisi\(|simulasi\(|rencana\(|isiPutus|ambilGaris|\bASLI\b|dompet/.test(B(f).replace(/\/\*[\s\S]*?\*\//g, '')), f); });
test('tombolnya ada di setiap halaman saham dan berkasnya ikut disimpan offline', () => { eq.ok(B('app.js').includes('data-bagi="${s.s}"')); for (const f of ['bagi-hitung.js', 'bagi.js']) { eq.ok(B('index.html').includes(`src="${f}"`)); eq.ok(B('sw.js').includes(`'${f}'`)); } });
