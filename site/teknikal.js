/* Hitungan teknikal. Dipakai bersama oleh layar, pipeline, dan tes, jadi angkanya pasti sama. Tidak menyentuh layar.
   d: {t:[hari sejak 1970], o,h,l,c,vol}. Semua deret sejajar dengan d.c; NaN berarti riwayatnya belum cukup. */
'use strict';
const TK = (() => {
  const ada = Number.isFinite, kosong = (n) => new Array(n).fill(NaN);
  const sma = (a, n) => { const o = kosong(a.length); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
  const ema = (a, n, k = 2 / (n + 1)) => { const o = kosong(a.length); let e = NaN, s = 0, m = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (!ada(v)) { o[i] = e; continue; } if (!ada(e)) { s += v; if (++m === n) o[i] = e = s / n; continue; } o[i] = e = v * k + e * (1 - k); } return o; };
  const rma = (a, n) => ema(a, n, 1 / n);
  const rsi = (c, n = 14) => { const g = [NaN], l = [NaN]; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g.push(Math.max(d, 0)); l.push(Math.max(-d, 0)); } const a = rma(g, n), b = rma(l, n); return a.map((x, i) => (!ada(x) ? NaN : b[i] === 0 ? (x === 0 ? 50 : 100) : 100 - 100 / (1 + x / b[i]))); };
  const macd = (c) => { const a = ema(c, 12), b = ema(c, 26), m = a.map((x, i) => x - b[i]), s = ema(m, 9); return { m, s, h: m.map((x, i) => x - s[i]) }; };
  const bb = (c, n = 20, k = 2) => { const m = sma(c, n), a = kosong(c.length), b = kosong(c.length); for (let i = n - 1; i < c.length; i++) { let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - m[i]) ** 2; const d = Math.sqrt(s / n); a[i] = m[i] + k * d; b[i] = m[i] - k * d; } return { m, a, b }; };
  const atr = (d, n = 14) => rma(d.c.map((_, i) => (i ? Math.max(d.h[i] - d.l[i], Math.abs(d.h[i] - d.c[i - 1]), Math.abs(d.l[i] - d.c[i - 1])) : d.h[i] - d.l[i])), n);
  const adx = (d, n = 14) => { const p = [0], m = [0]; for (let i = 1; i < d.c.length; i++) { const u = d.h[i] - d.h[i - 1], w = d.l[i - 1] - d.l[i]; p.push(u > w && u > 0 ? u : 0); m.push(w > u && w > 0 ? w : 0); } const a = atr(d, n), P = rma(p, n).map((x, i) => (100 * x) / a[i]), M = rma(m, n).map((x, i) => (100 * x) / a[i]); return { x: rma(P.map((x, i) => (x + M[i] === 0 ? 0 : (100 * Math.abs(x - M[i])) / (x + M[i]))), n), p: P, m: M }; };
  const stoch = (d, n = 14) => { const r = kosong(d.c.length); for (let i = n - 1; i < r.length; i++) { let a = -Infinity, b = Infinity; for (let j = i - n + 1; j <= i; j++) { a = Math.max(a, d.h[j]); b = Math.min(b, d.l[j]); } r[i] = a === b ? 50 : (100 * (d.c[i] - b)) / (a - b); } const f = (x) => x.map((_, i) => (i < 2 ? NaN : (x[i] + x[i - 1] + x[i - 2]) / 3)), k = f(r); return { k, d: f(k) }; };
  const mfi = (d, n = 14) => { const p = d.c.map((x, i) => (d.h[i] + d.l[i] + x) / 3), o = kosong(d.c.length); for (let i = n; i < o.length; i++) { let a = 0, b = 0; for (let j = i - n + 1; j <= i; j++) { const f = p[j] * d.vol[j]; if (p[j] > p[j - 1]) a += f; else if (p[j] < p[j - 1]) b += f; } o[i] = a + b === 0 ? 50 : (100 * a) / (a + b); } return o; };
  const obv = (d) => { const o = [0]; for (let i = 1; i < d.c.length; i++) o.push(o[i - 1] + Math.sign(d.c[i] - d.c[i - 1]) * d.vol[i]); return o; };

  // Harian menjadi mingguan (Senin-Minggu) atau bulanan
  const lipat = (d, tf) => { if (tf === 'D') return d; const kunci = tf === 'W' ? (t) => Math.floor((t + 3) / 7) : (t) => { const x = new Date(t * 864e5); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }; const o = { ...d, t: [], o: [], h: [], l: [], c: [], vol: [] }; let k0 = null; d.t.forEach((t, i) => { const k = kunci(t), n = o.t.length - 1; if (k !== k0) { k0 = k; o.t.push(t); o.o.push(d.o[i]); o.h.push(d.h[i]); o.l.push(d.l[i]); o.c.push(d.c[i]); o.vol.push(d.vol[i]); } else { o.t[n] = t; o.h[n] = Math.max(o.h[n], d.h[i]); o.l[n] = Math.min(o.l[n], d.l[i]); o.c[n] = d.c[i]; o.vol[n] += d.vol[i]; } }); return o; };

  // Di harga mana transaksi paling banyak terjadi. Transaksi sehari dibagi rata di sepanjang gerak hari itu.
  const profil = (d, a, b, n = 24) => { let lo = Infinity, hi = -Infinity; for (let i = a; i <= b; i++) { lo = Math.min(lo, d.l[i]); hi = Math.max(hi, d.h[i]); } const w = (hi - lo) / n || 1, v = new Array(n).fill(0); for (let i = a; i <= b; i++) { const x = Math.max(0, Math.floor((d.l[i] - lo) / w)), y = Math.min(n - 1, Math.floor((d.h[i] - lo) / w)); for (let j = Math.min(x, y); j <= y; j++) v[j] += d.vol[i] / (y - Math.min(x, y) + 1); } const m = Math.max(...v), p = v.indexOf(m); return { lo, w, v, m, ramai: [lo + p * w, lo + (p + 1) * w] }; };

  const deret = (d) => { const r = { m20: sma(d.c, 20), m50: sma(d.c, 50), m200: sma(d.c, 200), rsi: rsi(d.c), macd: macd(d.c), bb: bb(d.c), stoch: stoch(d), adx: adx(d), mfi: mfi(d), obv: obv(d) }; r.obvM = sma(r.obv, 20); return r; };
  // Tiap pembacaan: [kunci, arah -1/0/1, angka]. Kosong kalau riwayatnya belum cukup.
  // tanpa: jumlah lilin terakhir yang volumenya belum diketahui. MFI dan OBV berhenti di lilin sebelum itu, supaya volume nol tidak terbaca sebagai sepi
  const baca = (d, i = d.c.length - 1, r = deret(d), tanpa = 0) => {
    const iv = i - tanpa, c = d.c[i], o = [], f = (k, x, a) => { if (ada(a)) o.push([k, x, a]); }, garis = (m) => ((c / m[i]) - 1) * 100, sisi = (x, t) => (x > t ? 1 : x < -t ? -1 : 0);
    for (const k of ['m20', 'm50', 'm200']) { const g = garis(r[k]); f(k, sisi(g, .5), g); }
    const s = (r.m50[i] / r.m200[i] - 1) * 100; f('silang', sisi(s, .5), s);
    const h = (r.macd.h[i] / c) * 100; f('macd', sisi(h, .02), h);
    const x = r.adx.x[i]; f('adx', x < 20 ? 0 : r.adx.p[i] > r.adx.m[i] ? 1 : -1, x);
    const q = r.rsi[i]; f('rsi', q >= 70 || q <= 30 ? 0 : q >= 55 ? 1 : q <= 45 ? -1 : 0, q);
    const k = r.stoch.k[i], kd = r.stoch.d[i]; if (ada(kd)) f('stoch', k > 80 || k < 20 ? 0 : k > kd + 2 ? 1 : k < kd - 2 ? -1 : 0, k);
    const u = ((c - r.bb.b[i]) / (r.bb.a[i] - r.bb.b[i])) * 100; f('bb', u > 100 || u < 0 ? 0 : u > 60 ? 1 : u < 40 ? -1 : 0, u);
    const m = r.mfi[iv]; f('mfi', m >= 80 || m <= 20 ? 0 : m >= 55 ? 1 : m <= 45 ? -1 : 0, m);
    if (ada(r.obvM[iv])) f('obv', Math.sign(r.obv[iv] - r.obvM[iv]), Math.sign(r.obv[iv] - r.obvM[iv]));
    return o;
  };
  const jumlah = (b) => [b.filter((x) => x[1] > 0).length, b.filter((x) => !x[1]).length, b.filter((x) => x[1] < 0).length];

  // Rating dari jumlah bacaan: 2 strong bullish, 1 bullish, 0 netral, -1 bearish, -2 strong bearish; null bila riwayatnya belum cukup
  const rating = (b) => { if (b.length < 6) return null; const [n, , t] = jumlah(b), x = (n - t) / b.length; return x >= .45 ? 2 : x >= .18 ? 1 : x <= -.45 ? -2 : x <= -.18 ? -1 : 0; };

  // Kejadian penting untuk ditandai di grafik: [indeks, 1 naik / -1 turun, kunci]
  const tanda = (d, r = deret(d)) => { const o = [], c = d.c, potong = (a, b, i) => (ada(a[i - 1]) && ada(b[i - 1]) ? (a[i - 1] <= b[i - 1] && a[i] > b[i] ? 1 : a[i - 1] >= b[i - 1] && a[i] < b[i] ? -1 : 0) : 0), v = sma(d.vol, 20); for (let i = 51; i < c.length; i++) { const a = potong(r.m20, r.m50, i), b = potong(r.m50, r.m200, i); if (b) o.push([i, b, 'emas']); else if (a) o.push([i, a, 'silang']); let hi = -Infinity, lo = Infinity; for (let j = i - 50; j < i; j++) { hi = Math.max(hi, d.h[j]); lo = Math.min(lo, d.l[j]); } if (d.vol[i] > 1.5 * v[i - 1]) { if (c[i] > hi && c[i - 1] <= hi) o.push([i, 1, 'tembus']); else if (c[i] < lo && c[i - 1] >= lo) o.push([i, -1, 'jebol']); } } return o; };

  // Aturan jual beli sederhana: apakah pada penutupan hari i ingin memegang sahamnya
  const ATURAN = {
    silang: (d, r) => d.c.map((_, i) => r.m20[i] > r.m50[i]),
    m200: (d, r) => d.c.map((c, i) => c > r.m200[i]),
    tembus: (d) => { let p = false; return d.c.map((c, i) => { if (i < 20) return false; let a = -Infinity, b = Infinity; for (let j = i - 20; j < i; j++) a = Math.max(a, d.h[j]); for (let j = i - 10; j < i; j++) b = Math.min(b, d.l[j]); return (p = p ? c >= b : c > a); }); },
    macd: (d, r) => d.c.map((_, i) => r.macd.h[i] > 0),
    rsi: (d, r) => { let p = false; return d.c.map((_, i) => (p = p ? r.rsi[i] < 55 : r.rsi[i - 1] < 30 && r.rsi[i] >= 30)); },
    bb: (d, r) => { let p = false; return d.c.map((c, i) => (p = p ? c < r.bb.m[i] : c < r.bb.b[i])); },
  };
  // Sinyal dibaca saat penutupan, transaksinya di harga pembukaan hari berikutnya, dan biaya dihitung. Mulai dari hari ke-200 supaya semua aturan setara.
  const uji = (d, k, { beli = .0015, jual = .0025, mulai = 200, r = deret(d) } = {}) => {
    const n = d.c.length; if (n < mulai + 60) return null; const mau = ATURAN[k](d, r), buka = (i) => (d.o[i] > 0 ? d.o[i] : d.c[i - 1]); let kas = 1, lbr = 0, masuk = null, top = 1, turun = 0, hari = 0; const tx = [], kurva = [], p0 = buka(mulai), diam = []; let tp = 1, dp = 0;
    for (let i = mulai; i < n; i++) {
      const w = mau[i - 1]; if (w && !lbr) { const h = buka(i); lbr = (kas * (1 - beli)) / h; masuk = [i, h, kas]; kas = 0; } else if (!w && lbr) { const h = buka(i); kas = lbr * h * (1 - jual); tx.push([masuk[0], i, masuk[1], h, kas / masuk[2] - 1]); lbr = 0; }
      const v = kas + lbr * d.c[i]; if (lbr) hari++; top = Math.max(top, v); turun = Math.min(turun, v / top - 1); kurva.push(v); const q = ((1 - beli) * d.c[i]) / p0; tp = Math.max(tp, q); dp = Math.min(dp, q / tp - 1); diam.push(q);
    }
    if (lbr) tx.push([masuk[0], null, masuk[1], d.c[n - 1], (lbr * d.c[n - 1] * (1 - jual)) / masuk[2] - 1]); const m = n - mulai, sls = tx.filter((x) => x[1] != null);
    return { mulai, n: sls.length, untung: sls.filter((x) => x[4] > 0).length, akhir: kurva[m - 1], diam: diam[m - 1], turun, turunDiam: dp, pegang: hari / m, tx, kurva, kurvaDiam: diam };
  };
  return { sma, ema, rsi, macd, bb, atr, adx, stoch, mfi, obv, lipat, profil, deret, baca, jumlah, rating, tanda, ATURAN, uji };
})();
if (typeof module !== 'undefined') module.exports = TK;
