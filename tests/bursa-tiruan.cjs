/* Bursa tiruan untuk menguji pembuatan data dari ujung ke ujung tanpa jaringan. Dipasang dengan node -r.
   KINI: jam palsu (ISO). YAHOO: ok | mati | HH:MM (berhenti di jam itu). CNBC: ok | mati. Harga tiap saham tetap sama di setiap jalan */
const { libur } = require('../pipeline/jadwal.cjs'), LB = libur(), D0 = Date, geser = D0.parse(process.env.KINI) - D0.now(), T0 = setTimeout, kini = () => D0.now() + geser;
globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(kini()); } static now() { return kini(); } };
globalThis.setTimeout = (f, ms, ...a) => T0(f, 0, ...a);
const tgl = (t) => new D0(t).toISOString().slice(0, 10), HARI = [], detik = (d, j) => D0.parse(`${d}T${j}:00+07:00`) / 1000; for (let t = D0.parse('2024-06-03'); t < D0.parse('2027-03-01'); t += 864e5) if (new D0(t).getUTCDay() % 6 && !LB.has(tgl(t))) HARI.push(tgl(t));
const jalur = {}, buat = (s) => (jalur[s] ??= (() => { let x = [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), p = s.startsWith('^') ? 5000 : 1000 + (x % 5000); const bulat = s.startsWith('^') ? (v) => Math.round(v * 1000) / 1000 : (v) => Math.round(v / 5) * 5, acak = () => (x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32; return HARI.map(() => { const o = p, c = Math.max(200, bulat(p * (1 + (acak() - .49) * .03))); p = c; return { o, c, s: bulat((o + c) / 2), h: bulat(Math.max(o, c) * 1.01), l: bulat(Math.min(o, c) * .99), v: 5e6 + Math.floor(acak() * 5e6) }; }); })());
// Keadaan satu simbol di jam tertentu: [indeks hari terakhir, harga, sudah closing, jam transaksi]
const lihat = (s, jam) => { const w = new D0(jam + 7 * 36e5), d = tgl(+w), m = w.getUTCHours() * 60 + w.getUTCMinutes(); let i = HARI.length - 1; while (HARI[i] > d || (HARI[i] === d && m < 540)) i--; const x = buat(s)[i], usai = HARI[i] < d || m >= 960; return [i, usai ? x.c : x.s, usai, usai ? detik(HARI[i], '16:00') : Math.floor(jam / 1000)]; };
const uang = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 3 }), W = (t) => new D0((t + 25200) * 1000).toISOString();
globalThis.fetch = async (u) => {
  u = String(u); const Y = process.env.YAHOO || 'ok', kode = decodeURIComponent((u.match(/\/chart\/([^?]+)/) || [])[1] || '');
  if (/finance\.yahoo\.com/.test(u)) {
    if (Y === 'mati') throw new TypeError('fetch failed'); if (!kode) return new Response('', { status: 404 });
    const bei = /JK/.test(kode), [i, p, , t] = lihat(kode, bei && Y !== 'ok' ? Math.min(kini(), 1000 * detik(tgl(kini() + 7 * 36e5), Y)) : kini()), l = buat(kode).slice(0, i + 1), a = Math.max(0, l.length - (/range=5y/.test(u) ? 1300 : 480)), q = (k) => l.map((x, j) => (j === i && k === 'c' ? p : x[k])).slice(a);
    return new Response(JSON.stringify({ chart: { result: [{ meta: { symbol: kode, longName: kode, regularMarketPrice: p, regularMarketTime: t }, timestamp: HARI.slice(a, i + 1).map((d) => detik(d, '09:00')), events: {}, indicators: { quote: [{ open: q('o'), high: q('h'), low: q('l'), close: q('c'), volume: q('v') }] } }] } }));
  }
  const m = u.match(/cnbcindonesia\.com\/market-data\/quote\/(.+)$/); if (!m) return new Response('', { status: 403 }); if (process.env.CNBC === 'mati') throw new TypeError('fetch failed');
  const s = m[1] === '.JKSE' ? '^JKSE' : m[1], [i, p, , t] = lihat(s, kini()), x = buat(s)[i], w = W(t), b = (k, v) => `<span>${k}</span><span>${v}</span>`;
  return new Response(`<h2>${uang(p)}</h2>Last updated:&nbsp;${w.slice(11, 19)} WIB | ${w.slice(8, 10)}/${w.slice(5, 7)}/${w.slice(0, 4)}<div type="chart" code="${m[1]}">${b('PRICE PREV. CLOSE', uang(buat(s)[i - 1].c))}${b('PRICE OPEN', uang(x.o))}${b('PRICE DAY RANGE', `${uang(x.l)} - ${uang(x.h)}`)}`);
};
