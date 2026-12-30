/* Candlestick pattern: satu rumus untuk pipeline (daftar dan rekam jejak) dan HP (penanda di chart penuh). Tidak menyentuh layar.
   Ukuran badan dan bayangan dibandingkan dengan ATR 14 hari sebelumnya, dan pattern pembalikan harus punya tren yang dibalik. Hanya memakai candle sampai hari itu */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.CANDLEH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, M = 5, BARU = 3;
  // [nama, arah, singkatan di chart, jumlah candle, artinya]
  const JENIS = {
    ms: ['Morning star', 1, 'MS', 3, 'Candle merah panjang, candle kecil, lalu candle hijau menutup di atas tengah candle pertama.'],
    es: ['Evening star', -1, 'ES', 3, 'Candle hijau panjang, candle kecil, lalu candle merah menutup di bawah tengah candle pertama.'],
    ws: ['Three white soldiers', 1, '3W', 3, 'Tiga candle hijau berturut-turut, masing-masing menutup lebih tinggi.'],
    bc: ['Three black crows', -1, '3B', 3, 'Tiga candle merah berturut-turut, masing-masing menutup lebih rendah.'],
    be: ['Bullish engulfing', 1, 'BE', 2, 'Badan candle hijau menutup seluruh badan candle merah sebelumnya.'],
    se: ['Bearish engulfing', -1, 'SE', 2, 'Badan candle merah menutup seluruh badan candle hijau sebelumnya.'],
    pl: ['Piercing line', 1, 'PL', 2, 'Buka di close kemarin atau di bawahnya, lalu menutup di atas tengah badan candle merah kemarin.'],
    dc: ['Dark cloud cover', -1, 'DC', 2, 'Buka di close kemarin atau di atasnya, lalu menutup di bawah tengah badan candle hijau kemarin.'],
    hm: ['Hammer', 1, 'H', 1, 'Badan kecil di ujung atas, lower shadow minimal dua kali badan, setelah harga turun.'],
    ss: ['Shooting star', -1, 'SS', 1, 'Badan kecil di ujung bawah, upper shadow minimal dua kali badan, setelah harga naik.'],
  };
  const KUNCI = Object.keys(JENIS), tick = (p) => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25);
  // ATR 14 dalam satuan harga (Wilder)
  function atr(d) { const n = d.c.length, a = new Array(n).fill(NaN); let s = 0; for (let i = 1; i < n; i++) { const r = Math.max(d.h[i] - d.l[i], Math.abs(d.h[i] - d.c[i - 1]), Math.abs(d.l[i] - d.c[i - 1])); if (i <= 14) { s += r; if (i === 14) a[i] = s / 14; } else a[i] = (a[i - 1] * 13 + r) / 14; } return a; }
  /* Pattern yang selesai di candle n, atau null. id: harga BEI, jadi ATR harus minimal 4 fraksi supaya bukan gerak satu dua tick */
  function di(d, n, a, id) {
    if (n < 23) return null; const { o, h, l, c } = d, A = a[n - 3]; if (!(A > 0) || !(d.vol[n] > 0) || (id && A / (d.q || 1) < 4 * tick(c[n] / (d.q || 1)))) return null;
    // s 1: pola bullish apa adanya; -1: cerminannya. O dan C dikali s, H dan L ditukar
    const uji = (s) => {
      const O = (i) => s * o[i], C = (i) => s * c[i], H = (i) => (s > 0 ? h[i] : -l[i]), L = (i) => (s > 0 ? l[i] : -h[i]), bd = (i) => C(i) - O(i), rg = (i) => H(i) - L(i), dari = (i) => C(i) - C(i - 5), jatuh = (i) => dari(i) <= -A, sudah = (i) => dari(i) <= -.5 * A, /* trennya sudah ada sebelum candle pertama pattern */ tengah = (i) => (O(i) + C(i)) / 2;
      if (bd(n - 2) <= -.7 * A && jatuh(n - 2) && sudah(n - 3) && Math.abs(bd(n - 1)) <= .35 * -bd(n - 2) && Math.max(O(n - 1), C(n - 1)) <= tengah(n - 2) && bd(n) >= .5 * A && C(n) > tengah(n - 2)) return s > 0 ? 'ms' : 'es';
      if ([n - 2, n - 1, n].every((i) => bd(i) >= .5 * A && H(i) - C(i) <= .3 * rg(i)) && C(n - 1) > C(n - 2) && C(n) > C(n - 1) && [n - 1, n].every((i) => O(i) >= O(i - 1) && O(i) <= C(i - 1) + .1 * A) && dari(n - 3) <= A) return s > 0 ? 'ws' : 'bc';
      if (jatuh(n - 1) && sudah(n - 2)) { const k = -bd(n - 1); if (k >= .25 * A && bd(n) >= .8 * A && O(n) <= C(n - 1) && C(n) >= O(n - 1) && bd(n) > k) return s > 0 ? 'be' : 'se'; if (k >= .6 * A && O(n) <= C(n - 1) && C(n) > tengah(n - 1) && C(n) < O(n - 1)) return s > 0 ? 'pl' : 'dc'; }
      if (jatuh(n - 1) && rg(n) >= .8 * A) { const b = Math.abs(bd(n)), ba = Math.min(O(n), C(n)) - L(n), at = H(n) - Math.max(O(n), C(n)); if (ba >= 2 * b && ba >= .6 * rg(n) && at <= .15 * rg(n)) return s > 0 ? 'hm' : 'ss'; }
      return null;
    }, x = uji(1), y = uji(-1); return x && y ? KUNCI[Math.min(KUNCI.indexOf(x), KUNCI.indexOf(y))] : x || y;
  }
  // Semua kejadian: [[indeks, kunci]]
  function semua(d, id, { dari = 23, sampai = d.c.length } = {}) { const a = atr(d), o = []; for (let n = Math.max(23, dari); n < sampai; n++) { const k = di(d, n, a, id); if (k) o.push([n, k]); } return o; }

  /* ---------- rekam jejak: return M hari sesudahnya dikurangi rata-rata saham lain di hari yang sama ----------
     Masuknya di close hari pattern selesai. t dari rata-rata per blok 20 hari bursa. 20 uji sekaligus, jadi batasnya 3,5 di kedua arah dan tandanya harus sama di dua paruh waktu */
  function rekam(S, { min = 40, blok = 20 } = {}) {
    const hari = new Map(), E = []; for (const { d, bagi, cair, id } of S) {
      const n = d.c.length, r = (i) => { let z = 0; for (let j = i + 1; j <= i + M; j++) z += bagi[j] || 0; return ((d.c[i + M] + z) / d.c[i] - 1) * 100; };
      for (let i = 60; i + M < n; i++) if (cair(i)) { const h = hari.get(d.t[i]) || hari.set(d.t[i], [0, 0, 0, 0]).get(d.t[i]), v = r(i); h[0] += v; h[1]++; if (v > 0) h[2]++; if (v < 0) h[3]++; }
      for (const [i, j] of semua(d, id, { dari: 60, sampai: n - M })) if (cair(i)) E.push({ j, t: d.t[i], r: r(i) }); }
    const T = [...hari.keys()].filter((h) => hari.get(h)[1] >= min).sort((a, b) => a - b), no = new Map(T.map((h, i) => [h, Math.floor(i / blok)])); if (T.length < blok * 12) return null; const o = {};
    for (const j of KUNCI) {
      const s = JENIS[j][1], l = E.filter((e) => e.j === j && no.has(e.t)).map((e) => { const [tot, n, nk, tr] = hari.get(e.t), ya = s > 0 ? e.r > 0 : e.r < 0; return { b: e.r - (tot - e.r) / (n - 1), ya, ac: ((s > 0 ? nk : tr) - ya) / (n - 1), t: e.t }; }); if (l.length < 30) continue;
      const B = new Map(); for (const e of l) (B.get(no.get(e.t)) || B.set(no.get(e.t), []).get(no.get(e.t))).push(e.b); const m = [...B.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1].reduce((a, y) => a + y, 0) / x[1].length), n = m.length; if (n < 12) continue;
      const mu = m.reduce((a, x) => a + x, 0) / n, sb = Math.sqrt(m.reduce((a, x) => a + (x - mu) ** 2, 0) / (n - 1) / n), t = sb > 0 ? mu / sb : 0, hf = n >> 1, dua = [m.slice(0, hf), m.slice(hf)].map((z) => z.reduce((a, x) => a + x, 0));
      o[j] = { n: l.length, blok: n, beda: +mu.toFixed(1), t: +t.toFixed(1), kena: Math.round((l.filter((e) => e.ya).length / l.length) * 100), acak: Math.round((l.reduce((a, e) => a + e.ac, 0) / l.length) * 100), cap: Math.abs(t) > 3.5 && dua.every((x) => x * t > 0) ? Math.sign(t) : 0 }; }
    return { saham: S.length, dari: T[0], sampai: T.at(-1), n: E.length, d: o };
  }

  /* Bentuk ringkas untuk dikirim: [kunci, epoch day, RVOL, [[o, h, l, c] x 8]]; candle terakhir di deret adalah candle terbaru, u: berapa candle sesudah pattern */
  function kemas(d, id) {
    const N = d.c.length - 1 - (d.open ? d.open : 0); if (N < 60) return null; const e = semua(d, id, { dari: N - BARU + 1, sampai: N + 1 }).at(-1); if (!e) return null; const [n, k] = e, q = d.q || 1, b = (v) => +(v / q).toPrecision(5);
    let s = 0; for (let i = n - 20; i < n; i++) s += d.vol[i] || 0; const G = []; for (let i = Math.max(0, N - 9); i <= N; i++) G.push([b(d.o[i]), b(d.h[i]), b(d.l[i]), b(d.c[i])]);
    return [k, d.t[n], s > 0 ? +((d.vol[n] * 20) / s).toFixed(1) : null, N - n, G];
  }
  const utuh = (x) => Array.isArray(x) && x.length === 5 && Object.hasOwn(JENIS, x[0]) && ada(x[1]) && (x[2] == null || ada(x[2])) && Number.isInteger(x[3]) && x[3] >= 0 && x[3] < BARU && Array.isArray(x[4]) && x[4].length > 3 && x[4].every((g) => Array.isArray(g) && g.length === 4 && g.every((v) => v > 0));
  return { JENIS, KUNCI, M, BARU, tick, atr, di, semua, rekam, kemas, utuh };
});
