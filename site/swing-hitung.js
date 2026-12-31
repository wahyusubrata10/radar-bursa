/* Setup swing 1 sampai 4 minggu: Fair Value Gap, Order Block, Change of Character, VWAP 20, EMA, RSI, SuperTrend, dan volume spike. Satu rumus untuk pipeline (daftar dan rekam jejak) dan tes. Tidak menyentuh layar.
   Hanya memakai candle yang sudah selesai sampai hari itu. Swing high dan low baru dianggap ada 3 candle sesudahnya, sesudah terkonfirmasi. */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.SWINGH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, LALU = 5, SAYAP = 3, UMUR = 60, OBLAMA = 12, GAPMIN = .15, RVOL = 2, NAIK = 2;
  // Urutannya dipakai di berkas data: tambah di akhir. [kunci, nama, grup, keterangan]
  const DAFTAR = [
    ['fvg', 'Fair Value Gap', 'smc', 'Harga kembali ke gap bullish 3 candle dan bertahan'],
    ['ob', 'Order Block', 'smc', 'Harga kembali ke candle merah terakhir sebelum break of structure'],
    ['choch', 'CHoCH', 'smc', 'Struktur turun patah: close menembus swing high terakhir'],
    ['vwap', 'VWAP 20', 'tren', 'Close menembus VWAP 20 hari ke atas'],
    ['ema', 'EMA 20/50', 'tren', 'EMA20 di atas EMA50, close kembali ke atas EMA20'],
    ['rsi', 'RSI 50', 'tren', 'RSI 14 menembus 50 ke atas'],
    ['st', 'SuperTrend', 'tren', 'SuperTrend 10, 3 berbalik naik'],
    ['vol', 'Volume Spike', 'vol', 'Volume min. 2x rata-rata 20 hari, harga naik min. 2%'],
  ], KUNCI = DAFTAR.map((x) => x[0]), JENIS = Object.fromEntries(DAFTAR.map((x) => [x[0], x]));

  /* Semua kejadian: { k: { kunci: [indeks] }, z: { kunci: { indeks: [batas bawah, batas atas, indeks pembentuk] } }, r: deret pendukung } */
  function semua(d, T, I) {
    const { o, h, l, c, vol } = d, N = c.length, k = Object.fromEntries(KUNCI.map((x) => [x, []])), z = { fvg: {}, ob: {}, choch: {} }, at = T.atr(d), e20 = T.ema(c, 20), e50 = T.ema(c, 50), rs = T.rsi(c), vw = I.vwap(d), st = I.superTrend(d), v20 = T.sma(vol, 20);
    const naik = (a, b, i) => ada(a[i - 1]) && ada(b[i - 1]) && ada(a[i]) && ada(b[i]) && a[i - 1] <= b[i - 1] && a[i] > b[i]; let sh = null, sl = null, tren = 0, F = [], B = [];
    for (let i = 1; i < N; i++) {
      const hidup = vol[i] > 0;
      // Zona yang sudah ada diuji lebih dulu, baru zona yang terbentuk hari ini ditambahkan: zona tidak bisa disentuh oleh candle yang membentuknya
      const uji = (Z, n) => Z.filter((g) => { if (c[i] < g.lo || i - g.i > UMUR) return false; if (l[i] > g.hi) return true; if (hidup) { k[n].at(-1) !== i && k[n].push(i); const a = z[n][i]; if (!a || g.hi > a[1]) z[n][i] = [g.lo, g.hi, g.i]; } return false; }); // sentuhan pertama saja
      F = uji(F, 'fvg'); B = uji(B, 'ob');
      const p = i - SAYAP; if (p >= SAYAP) { let a = true, b = true; for (let j = p - SAYAP; j <= i; j++) { if (j === p) continue; if (j < p ? h[j] >= h[p] : h[j] > h[p]) a = false; if (j < p ? l[j] <= l[p] : l[j] < l[p]) b = false; } if (a) sh = { p: h[p], i: p }; if (b) sl = { p: l[p], i: p }; }
      if (sh && c[i] > sh.p) { if (tren < 0 && hidup) { k.choch.push(i); z.choch[i] = [sh.p, sh.p, sh.i]; } for (let j = i - 1; j >= Math.max(0, i - OBLAMA); j--) if (c[j] < o[j]) { if (!B.some((x) => x.i === j)) B.push({ i: j, lo: l[j], hi: o[j] }); break; } tren = 1; sh = null; }
      if (sl && c[i] < sl.p) { tren = -1; sl = null; }
      if (i > 1 && l[i] > h[i - 2] && l[i] - h[i - 2] >= GAPMIN * (at[i] || Infinity)) F.push({ i, lo: h[i - 2], hi: l[i] });
      if (!hidup) continue; if (naik(c, vw, i)) k.vwap.push(i); if (e20[i] > e50[i] && naik(c, e20, i)) k.ema.push(i); if (rs[i - 1] <= 50 && rs[i] > 50) k.rsi.push(i); if (st.s[i - 1] < 0 && st.s[i] > 0) k.st.push(i);
      if (vol[i] >= RVOL * v20[i - 1] && c[i] / c[i - 1] - 1 >= NAIK / 100) k.vol.push(i);
    }
    return { k, z, r: { e20, e50, rs, vw, st, v20, at } };
  }
  // Masih berlaku di candle ke-n: harga belum kembali melewati level yang membentuknya
  const sah = (x, S, d, i, n) => { const c = d.c[n], r = S.r; return x === 'fvg' || x === 'ob' ? c >= S.z[x][i][0] : x === 'choch' ? c >= S.z.choch[i][0] : x === 'vwap' ? c > r.vw[n] : x === 'ema' ? c > r.e20[n] : x === 'rsi' ? r.rs[n] > 50 : x === 'st' ? r.st.s[n] > 0 : c >= d.c[i]; };
  const bulat = (x) => (x >= 1000 ? Math.round(x) : +x.toPrecision(5));
  /* Untuk dikirim: { t: tanggal candle terakhir, l: [[nomor preset, umur dalam hari bursa, bawah, atas], ...] }. bagi: pembagi harga di d */
  function kini(d, T, I) {
    const N = d.c.length - (d.open ? 1 : 0), q = d.q || 1; if (N < 60) return null; const p = N === d.c.length ? d : Object.fromEntries(Object.entries(d).map(([a, v]) => [a, Array.isArray(v) ? v.slice(0, N) : v])), S = semua(p, T, I), n = N - 1, l = [];
    if (!(p.vol[n] > 0)) return null; KUNCI.forEach((x, no) => { const i = S.k[x].at(-1); if (i == null || n - i >= LALU || !sah(x, S, p, i, n)) return; const y = S.z[x]?.[i], u = x === 'vwap' ? S.r.vw[n] : x === 'ema' ? S.r.e20[n] : x === 'st' ? S.r.st.v[n] : null; l.push([no, n - i, ...(y ? [bulat(y[0] / q), bulat(y[1] / q)] : u ? [bulat(u / q)] : x === 'rsi' ? [Math.round(S.r.rs[n])] : [Math.round((p.vol[i] / S.r.v20[i - 1]) * 10) / 10, Math.round((p.c[i] / p.c[i - 1] - 1) * 1000) / 10])]); });
    return { t: p.t[n], l };
  }
  /* Untuk chart: zona yang masih berlaku di candle terakhir, dua arah, dan patahan struktur. { z: [[jenis, arah, indeks pembentuk, bawah, atas]], e: [[CHoCH atau BOS, arah, indeks swing, indeks tembus, level]] } */
  function struktur(d, T) {
    const { o, h, l, c } = d, N = c.length - (d.open ? 1 : 0), at = T.atr(d), e = [], B = [], F = []; let sh = null, sl = null, tren = 0;
    for (let i = 1; i < N; i++) {
      const p = i - SAYAP; if (p >= SAYAP) { let a = true, b = true; for (let j = p - SAYAP; j <= i; j++) { if (j === p) continue; if (j < p ? h[j] >= h[p] : h[j] > h[p]) a = false; if (j < p ? l[j] <= l[p] : l[j] < l[p]) b = false; } if (a) sh = p; if (b) sl = p; }
      for (const s of [1, -1]) { const q = s > 0 ? sh : sl; if (q == null || !(s > 0 ? c[i] > h[q] : c[i] < l[q])) continue; e.push([tren === -s ? 'CHoCH' : 'BOS', s, q, i, s > 0 ? h[q] : l[q]]); for (let j = i - 1; j >= Math.max(0, i - OBLAMA); j--) if (s > 0 ? c[j] < o[j] : c[j] > o[j]) { if (!B.some((x) => x[1] === s && x[2] === j)) B.push(['OB', s, j, s > 0 ? l[j] : o[j], s > 0 ? o[j] : h[j], i]); break; } tren = s; if (s > 0) sh = null; else sl = null; }
      if (i > 1 && ada(at[i])) { if (l[i] - h[i - 2] >= GAPMIN * at[i] && l[i] > h[i - 2]) F.push(['FVG', 1, i - 1, h[i - 2], l[i], i]); if (l[i - 2] - h[i] >= GAPMIN * at[i] && l[i - 2] > h[i]) F.push(['FVG', -1, i - 1, h[i], l[i - 2], i]); }
    }
    const hidup = (x) => { if (N - 1 - x[5] > UMUR) return false; for (let j = x[5] + 1; j < N; j++) if (x[1] > 0 ? c[j] < x[3] : c[j] > x[4]) return false; return true; }, kini = c[N - 1], jauh = (x) => Math.abs((x[3] + x[4]) / 2 - kini), pilih = (L, s, n) => L.filter((x) => x[1] === s && hidup(x)).sort((a, b) => jauh(a) - jauh(b)).slice(0, n);
    return { z: [1, -1].flatMap((s) => [...pilih(F, s, 2), ...pilih(B, s, 1)]).map((x) => x.slice(0, 5)), e };
  }
  const utuh = (x) => Array.isArray(x) && x.length > 0 && x.every((y) => Array.isArray(y) && y.length > 2 && y.every(ada) && !!DAFTAR[y[0]] && y[1] >= 0 && y[1] < LALU);
  return { DAFTAR, JENIS, KUNCI, LALU, UMUR, RVOL, NAIK, semua, struktur, kini, sah, utuh };
});
