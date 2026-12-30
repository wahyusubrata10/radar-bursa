/* Technical scan: kejadian teknikal per hari dari indikator yang sama dengan chart. Dipakai pipeline (daftar dan rekam jejak) dan HP (nama dan gabungan). Tidak menyentuh layar.
   Yang dihitung hari pertama kondisinya terpenuhi, bukan setiap hari kondisinya bertahan; kecuali NR7, inside bar, gap, dan volume spike, yang memang kejadian satu hari. Hanya memakai candle sampai hari itu */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.SCANH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, LALU = 5;
  // Urutannya dipakai di berkas data: tambah di akhir, jangan disisipkan. [kunci, nama, arah 1/-1/0, grup, keterangan]
  const DAFTAR = [
    ['gold', 'Golden cross', 1, 'Tren', 'MA50 menembus MA200 ke atas'],
    ['death', 'Death cross', -1, 'Tren', 'MA50 menembus MA200 ke bawah'],
    ['up50', 'Cross up MA50', 1, 'Tren', 'Close menembus MA50 ke atas'],
    ['dn50', 'Cross down MA50', -1, 'Tren', 'Close menembus MA50 ke bawah'],
    ['stu', 'SuperTrend uptrend', 1, 'Tren', 'SuperTrend 10, 3 berbalik naik'],
    ['std', 'SuperTrend downtrend', -1, 'Tren', 'SuperTrend 10, 3 berbalik turun'],
    ['icu', 'Ichimoku breakout', 1, 'Tren', 'Close keluar ke atas cloud'],
    ['icd', 'Ichimoku breakdown', -1, 'Tren', 'Close keluar ke bawah cloud'],
    ['adx', 'ADX uptrend', 1, 'Tren', 'ADX menembus 25 dengan DI+ di atas DI−'],
    ['mcu', 'MACD bullish cross', 1, 'Momentum', 'MACD menembus signal ke atas'],
    ['mcd', 'MACD bearish cross', -1, 'Momentum', 'MACD menembus signal ke bawah'],
    ['rsu', 'RSI keluar oversold', 1, 'Momentum', 'RSI 14 naik melewati 30'],
    ['rsd', 'RSI keluar overbought', -1, 'Momentum', 'RSI 14 turun melewati 70'],
    ['sto', 'Stochastic bullish cross', 1, 'Momentum', '%K menembus %D di bawah 20'],
    ['sqz', 'Bollinger squeeze', 0, 'Volatilitas', 'Bandwidth tersempit dalam 6 bulan'],
    ['bbu', 'Breakout upper band', 1, 'Volatilitas', 'Close menembus upper Bollinger band'],
    ['nr7', 'NR7', 0, 'Volatilitas', 'Range harian tersempit dalam 7 hari'],
    ['ins', 'Inside bar', 0, 'Volatilitas', 'High dan low di dalam candle kemarin'],
    ['vsu', 'Volume spike naik', 1, 'Volume dan harga', 'RVOL min. 3x, harga naik'],
    ['vsd', 'Volume spike turun', -1, 'Volume dan harga', 'RVOL min. 3x, harga turun'],
    ['pkt', 'Pocket pivot', 1, 'Volume dan harga', 'Volume naik di atas volume turun terbesar 10 hari, harga di atas MA50, pertama dalam 10 hari'],
    ['gpu', 'Gap up', 1, 'Volume dan harga', 'Low di atas high kemarin'],
    ['gpd', 'Gap down', -1, 'Volume dan harga', 'High di bawah low kemarin'],
    ['hi1', '52W high', 1, 'Volume dan harga', 'Close tertinggi 52 minggu'],
    ['lo1', '52W low', -1, 'Volume dan harga', 'Close terendah 52 minggu'],
  ];
  const JENIS = Object.fromEntries(DAFTAR.map((x) => [x[0], x])), KUNCI = DAFTAR.map((x) => x[0]);

  /* Semua kejadian di deret d: { kunci: [indeks, ...] }. T: teknikal.js, I: indikator-hitung.js. Hari tanpa transaksi dilewati.
     ex(i): ex-date, harga turun karena dividen, jadi sinyal bearish hari itu dilewati. id: harga BEI, jadi range sempit hanya dihitung bila ATR minimal 4 fraksi */
  function semua(d, T, I, { dari = 1, ex = () => false, id = false } = {}) {
    const { o, h, l, c, vol } = d, N = c.length, r = T.deret(d), x = I.deret(d), out = Object.fromEntries(KUNCI.map((k) => [k, []])), v20 = T.sma(vol, 20), lb = r.bb.a.map((a, i) => (a - r.bb.b[i]) / r.bb.m[i]);
    const silang = (a, b, i) => (ada(a[i - 1]) && ada(b[i - 1]) && ada(a[i]) && ada(b[i]) ? (a[i - 1] <= b[i - 1] && a[i] > b[i] ? 1 : a[i - 1] >= b[i - 1] && a[i] < b[i] ? -1 : 0) : 0), batas = (a, v, i) => (ada(a[i - 1]) && ada(a[i]) ? (a[i - 1] <= v && a[i] > v ? 1 : a[i - 1] >= v && a[i] < v ? -1 : 0) : 0);
    const st = x.st.s, ic = x.ic, awan = (i) => { const a = ic.A[i], b = ic.B[i]; return ada(a) && ada(b) ? (c[i] > Math.max(a, b) ? 1 : c[i] < Math.min(a, b) ? -1 : 0) : null; };
    const eks = (a, i, n, s) => { for (let j = i - n; j < i; j++) if (!(s * a[i] > s * a[j])) return false; return true; }; // a[i] lebih besar (s 1) atau lebih kecil (s -1) dari n nilai sebelumnya
    const kondisi = { sqz: (i) => i >= 145 && ada(lb[i - 125]) && eks(lb, i, 125, -1), nr7: (i) => i >= 7 && h[i] > l[i] && eks(rg, i, 6, -1), ins: (i) => h[i] < h[i - 1] && l[i] > l[i - 1], hi1: (i) => i >= 250 && eks(c, i, 250, 1), lo1: (i) => i >= 250 && eks(c, i, 250, -1) }, rg = h.map((a, i) => a - l[i]);
    const at = T.atr(d), q = d.q || 1, tick = (p) => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25), kasar = (i) => id && !(at[i - 1] / q >= 4 * tick(c[i] / q)), sempit = new Set(['sqz', 'nr7', 'ins']);
    const pivot = (i) => { if (!(i > 10 && vol[i] > 0 && c[i] > c[i - 1] && c[i] > r.m50[i])) return false; let mx = 0; for (let j = i - 10; j < i; j++) if (c[j] < c[j - 1]) mx = Math.max(mx, vol[j]); return mx > 0 && vol[i] > mx; };
    for (let i = Math.max(1, dari); i < N; i++) {
      if (!(vol[i] > 0)) continue; const on = (k) => { if (!(JENIS[k][2] < 0 && ex(i)) && !(sempit.has(k) && kasar(i))) out[k].push(i); }, s = silang(r.m50, r.m200, i), a = silang(c, r.m50, i), m = silang(r.macd.m, r.macd.s, i), w0 = awan(i - 1), w = awan(i), rv = vol[i] / v20[i - 1], g = c[i] - c[i - 1];
      if (s) on(s > 0 ? 'gold' : 'death'); if (a) on(a > 0 ? 'up50' : 'dn50'); if (st[i - 1] && st[i] !== st[i - 1]) on(st[i] > 0 ? 'stu' : 'std'); if (w0 != null && w && w !== w0) on(w > 0 ? 'icu' : 'icd');
      if (batas(r.adx.x, 25, i) > 0 && r.adx.p[i] > r.adx.m[i]) on('adx'); if (m) on(m > 0 ? 'mcu' : 'mcd'); if (batas(r.rsi, 30, i) > 0) on('rsu'); if (batas(r.rsi, 70, i) < 0) on('rsd'); if (silang(r.stoch.k, r.stoch.d, i) > 0 && r.stoch.k[i - 1] < 20) on('sto');
      if (silang(c, r.bb.a, i) > 0) on('bbu'); if (rv >= 3 && g) on(g > 0 ? 'vsu' : 'vsd'); if (pivot(i)) { let j = i - 1; while (j >= i - 10 && !pivot(j)) j--; if (j < i - 10) on('pkt'); }
      if (l[i] > h[i - 1]) on('gpu'); if (h[i] < l[i - 1]) on('gpd');
      for (const k in kondisi) if (kondisi[k](i) && (k === 'nr7' || k === 'ins' || !kondisi[k](i - 1))) on(k);
    }
    return out;
  }
  // Untuk dikirim: { hari: LALU tanggal candle selesai terakhir, l: [[nomor, tanggal], ...] }, kejadian terbaru tiap sinyal. exd: tanggal ex-date
  function kini(d, T, I, { exd = [], id = false } = {}) { const N = d.c.length - (d.open ? 1 : 0); if (N < 60) return null; const p = d.open ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Array.isArray(v) ? v.slice(0, N) : v])) : d, e = semua(p, T, I, { dari: N - LALU, ex: (i) => exd.includes(p.t[i]), id }), l = []; KUNCI.forEach((k, n) => { const i = e[k].at(-1); if (i != null) l.push([n, p.t[i]]); }); return { hari: p.t.slice(N - LALU, N), l }; }
  const utuh = (x) => Array.isArray(x) && x.length > 0 && x.every((y) => Array.isArray(y) && y.length === 2 && Number.isInteger(y[0]) && !!DAFTAR[y[0]] && Number.isInteger(y[1]) && y[1] >= 0 && y[1] < LALU);
  const peta = (x) => Object.fromEntries(x.map(([n, a]) => [KUNCI[n], a])); // { kunci: urutan hari, 0 terbaru }
  const jumlah = (l) => { const n = l.filter((k) => JENIS[k][2] > 0).length, t = l.filter((k) => JENIS[k][2] < 0).length; return { naik: n, turun: t, bersih: n - t }; };
  return { DAFTAR, JENIS, KUNCI, LALU, semua, kini, utuh, peta, jumlah };
});
