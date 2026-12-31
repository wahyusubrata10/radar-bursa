/* Edge metrics: Stealth Absorption, Trap Risk, Anchored Accumulation Cost, rotasi free float, radar laggard, dan Kill Switch.
   Hitungan murni, tidak menyentuh layar dan tidak meminta data. Satu rumus untuk pipeline/edge.cjs (daftar dan rekam jejak), HP, dan tes.
   Deret harga d: { o, h, l, c, vol } dari yang terlama, volume dalam lembar, hanya candle yang sudah selesai. i: indeks hari yang dinilai.
   Yang tidak bisa dihitung hasilnya null, tidak pernah NaN atau Infinity. */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.EDGEH = m; })(this, () => {
  'use strict';
  const MIN = 20, LOT = 100, ada = Number.isFinite;
  const BATAS = { atr: .75, turun: -2.5, naik: 1.5, tenang: 3, vol5: 1.3, volBawah: 1.2, posisi: .4, bawah: .4, nBawah: 2, atas: .45, dekatHigh: .05, gagal: 2, volTrap: 2, naikTrap: 1, anchorPos: .5, anchorVol: 1.5, jendela: 60, umur: 5, prime: 4, rusak: -3, jauh: 18, rot1: 3, rot3: 8, paruh: 50, leader: 4, volLeader: 1.5, laggard: 2, stealth: 65 };
  const jumlah = (v, a, b) => { let s = 0; for (let i = Math.max(0, a); i < b; i++) s += ada(v[i]) ? v[i] : 0; return s; }, rata = (v, a, b) => { a = Math.max(0, a); return b > a ? jumlah(v, a, b) / (b - a) : null; };
  const maks = (v, a, b) => { let m = -Infinity; for (let i = Math.max(0, a); i < b; i++) if (v[i] > m) m = v[i]; return m; }, min = (v, a, b) => { let m = Infinity; for (let i = Math.max(0, a); i < b; i++) if (v[i] < m) m = v[i]; return m; };
  const persen = (a, b) => (b > 0 && ada(a) ? (a / b - 1) * 100 : null), bulat = (x, n = 2) => (ada(x) ? Math.round(x * 10 ** n) / 10 ** n : null);
  // Fraksi harga BEI: Rp1, 2, 5, 10, 25
  const tik = (p) => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25), keTik = (p) => (p > 0 ? Math.max(1, Math.round(p / tik(p)) * tik(p)) : null);
  const layak = (d, i) => !!d && Array.isArray(d.c) && i >= MIN - 1 && i < d.c.length && d.c[i] > 0;
  // Rata-rata volume 20 sesi SEBELUM hari i, pembanding untuk volume satu hari. Emiten yang baru punya 20 candle memakai 19 sesi
  const vol20 = (d, i) => { const r = rata(d.vol, i - 20, i); return i >= MIN - 1 && r > 0 ? r : null; };
  /* Bayangan candle terhadap rentangnya. Rentang di bawah dua fraksi harga dianggap nol: satu fraksi saja sudah membuat rasionya 100%. q: pembagi harga di d */
  const bayang = (d, i) => { const r = d.h[i] - d.l[i], q = d.q || 1; if (!(r > 0) || r / q < 2 * tik(d.c[i] / q) - 1e-6) return { bawah: 0, atas: 0 }; return { bawah: (Math.min(d.o[i], d.c[i]) - d.l[i]) / r, atas: (d.h[i] - Math.max(d.o[i], d.c[i])) / r }; };
  const tr = (d, i) => (i > 0 ? Math.max(d.h[i] - d.l[i], Math.abs(d.h[i] - d.c[i - 1]), Math.abs(d.l[i] - d.c[i - 1])) : d.h[i] - d.l[i]), atr = (d, i, n) => { let s = 0; for (let j = i - n + 1; j <= i; j++) s += tr(d, j); return s / n; };

  /* ---------- 1. Stealth Absorption ---------- */
  // Urutan syarat mengikat angka mask di data/edge.json
  const STEALTH = [['atr', 'ATR 5 < 0,75x ATR 20', 'komp', 'ATR compression'], ['tenang', 'Sideways min. 3 dari 5 sesi', 'komp', 'Sideways'], ['vol5', 'Volume 5 hari ≥ 1,3x rata-rata 20 hari', 'vol', 'Volume 5 hari naik'], ['volBawah', 'Volume ≥ 1,2x di area low 20 hari', 'vol', 'Volume di area low'], ['wick', 'Lower wick ≥ 40% min. 2 dari 5 sesi', 'wick', 'Lower wick']], KOMPONEN = { komp: ['Price compression', 30], vol: ['Volume anomaly', 35], wick: ['Wick absorption', 35] };
  function stealth(d, i = d && d.c ? d.c.length - 1 : -1) {
    if (!layak(d, i) || !(d.vol[i] > 0)) return null; const v20 = rata(d.vol, i - 19, i + 1); if (!(v20 > 0)) return null;
    const a20 = atr(d, i, 20), a5 = atr(d, i, 5), v5 = rata(d.vol, i - 4, i + 1) / v20, hi = maks(d.h, i - 19, i + 1), lo = min(d.l, i - 19, i + 1), pv = vol20(d, i); let tenang = 0, wick = 0;
    for (let j = i - 4; j <= i; j++) { const g = persen(d.c[j], d.c[j - 1]); if (d.vol[j] > 0 && g != null && g >= BATAS.turun && g <= BATAS.naik) tenang++; if (d.vol[j] > 0 && bayang(d, j).bawah >= BATAS.bawah) wick++; }
    const y = [a20 > 0 && a5 < BATAS.atr * a20, tenang >= BATAS.tenang, v5 >= BATAS.vol5, hi > lo && pv != null && d.vol[i] >= BATAS.volBawah * pv && (d.c[i] - lo) / (hi - lo) <= BATAS.posisi, wick >= BATAS.nBawah];
    return { skor: skorStealth(y), mask: ke(y), rv5: bulat(v5) };
  }
  const ke = (y) => y.reduce((a, x, k) => a | (x ? 1 << k : 0), 0), dari = (m, D) => D.filter((_, k) => m & (1 << k)), skorStealth = (y) => Object.entries(KOMPONEN).reduce((a, [k, [, w]]) => a + (STEALTH.some((x, j) => x[2] === k && y[j]) ? w : 0), 0);

  // Lolos preset: skor minimal 65 dan volumenya ikut. Tanpa volume, sideways dan lower wick saja belum menunjukkan penyerapan
  const lolosStealth = (x) => !!x && x.skor >= BATAS.stealth && (x.syarat ? x.syarat.some((k) => k === 'vol5' || k === 'volBawah') : !!(x.mask & 12));

  /* ---------- 2. Trap Risk ---------- */
  const TRAP = [['wick', 'Upper wick rejection dekat high 20 hari', 35], ['gagal', 'Gagal close di atas high 20 hari', 35], ['vol', 'Volume ≥ 2x, candle lemah', 30], ['ritel', 'Nilai per transaksi turun saat harga naik', 15]], LEVEL = ['Low', 'Medium', 'High'];
  const tingkat = (s) => (s >= 60 ? 2 : s >= 30 ? 1 : 0);
  // Dinilai di tiga sesi terakhir. frek: jumlah transaksi per hari, hanya dipakai bila sumber datanya punya
  function trap(d, i = d && d.c ? d.c.length - 1 : -1) {
    if (!layak(d, i) || !(rata(d.vol, i - 19, i + 1) > 0)) return null; let wick = false, gagal = 0, vol = false;
    for (let j = Math.max(1, i - 2); j <= i; j++) {
      if (!(d.vol[j] > 0)) continue; const h20 = maks(d.h, j - 19, j + 1), lalu = maks(d.h, j - 20, j), v = vol20(d, j) ?? rata(d.vol, 0, j);
      if (bayang(d, j).atas >= BATAS.atas && d.c[j] >= h20 * (1 - BATAS.dekatHigh)) wick = true; if (d.h[j] > lalu && d.c[j] < lalu) gagal++;
      if (v > 0 && d.vol[j] >= BATAS.volTrap * v && (d.c[j] <= d.o[j] || persen(d.c[j], d.c[j - 1]) < BATAS.naikTrap)) vol = true;
    }
    const y = [wick, gagal >= BATAS.gagal, vol, ritel(d, i) === true], skor = Math.min(100, TRAP.reduce((a, x, k) => a + (y[k] ? x[2] : 0), 0)); return { skor, level: tingkat(skor), mask: ke(y) };
  }
  // Order size proxy: null bila frekuensi transaksi tidak tersedia. Turun 25% dari rata-rata lima hari sebelumnya, sementara harganya naik
  function ritel(d, i) { const f = d.frek; if (!Array.isArray(f) || !(f[i] > 0) || i < 5) return null; const x = (j) => (f[j] > 0 ? (d.c[j] * d.vol[j]) / f[j] : null), L = [1, 2, 3, 4, 5].map((k) => x(i - k)).filter((z) => z > 0); if (L.length < 5 || !(x(i) > 0)) return null; return d.c[i] > d.c[i - 1] && x(i) < .75 * (L.reduce((a, z) => a + z, 0) / 5); }

  /* ---------- 4. Anchored Accumulation Cost ---------- */
  const ZONA = [['normal', 'Normal Trend'], ['prime', 'Prime Pullback Zone'], ['rusak', 'Broken Cost / Caution'], ['jauh', 'Extended / Jangan Kejar']];
  // Hari dengan volume terbesar dalam 60 sesi yang closing-nya di paruh atas rentang hariannya, minimal 1,5x rata-rata jendela. Kalau tidak ada: swing low terakhir. Lima sesi terakhir belum dipakai karena harga rata-ratanya masih menempel di harga sekarang
  function anchor(d, i) {
    const a = Math.max(0, i - BATAS.jendela + 1), b = i - BATAS.umur; if (b < a) return null; const vr = rata(d.vol, a, i + 1); let k = -1;
    for (let j = a; j <= b; j++) { const r = d.h[j] - d.l[j], pos = r > 0 ? (d.c[j] - d.l[j]) / r : j > 0 && d.c[j] > d.c[j - 1] ? 1 : 0; if (pos >= BATAS.anchorPos && d.vol[j] >= BATAS.anchorVol * vr && d.vol[j] > 0 && (k < 0 || d.vol[j] > d.vol[k])) k = j; } if (k >= 0) return { i: k, jenis: 0 };
    for (let j = b; j >= a + 5; j--) { let ok = d.l[j] > 0; for (let z = j - 5; ok && z <= Math.min(i, j + 5); z++) if (z !== j && (z < j ? d.l[z] <= d.l[j] : d.l[z] < d.l[j])) ok = false; if (ok) return { i: j, jenis: 1 }; }
    let m = a; for (let j = a; j <= b; j++) if (d.l[j] <= d.l[m]) m = j; return { i: m, jenis: 1 };
  }
  // Typical price (H+L+C)/3 ditimbang volume, dari anchor sampai hari i
  const avwap = (d, a, i) => { let p = 0, v = 0; for (let j = a; j <= i; j++) if (d.vol[j] > 0) { p += ((d.h[j] + d.l[j] + d.c[j]) / 3) * d.vol[j]; v += d.vol[j]; } return v > 0 && p > 0 ? p / v : null; };
  // sepi: volume 3 hari di bawah rata-rata 20 hari. jual: volume hari turun dalam 5 sesi di atas rata-rata 20 hari
  const zona = (j, sepi, jual) => (!ada(j) ? null : j > BATAS.jauh ? 3 : j < BATAS.rusak && jual ? 2 : j >= 0 && j <= BATAS.prime && sepi ? 1 : 0);
  function cost(d, i = d && d.c ? d.c.length - 1 : -1) {
    if (!layak(d, i)) return null; const v20 = rata(d.vol, i - 19, i + 1), a = anchor(d, i); if (!a || !(v20 > 0)) return null; const p = avwap(d, a.i, i), j = persen(d.c[i], p); if (j == null) return null;
    let n = 0, s = 0; for (let k = i - 4; k <= i; k++) if (d.c[k] < d.c[k - 1] && d.vol[k] > 0) { n++; s += d.vol[k]; } const sepi = rata(d.vol, i - 2, i + 1) < v20, jual = n > 0 && s / n > v20; return { harga: p / (d.q || 1), jarak: bulat(j, 1), zona: zona(j, sepi, jual), a: a.i, jenis: a.jenis, sepi, jual };
  }

  /* ---------- 5. Rotasi free float ---------- */
  const lembar = (n, lot) => (ada(n) ? (lot ? n * LOT : n) : null);
  /* v: volume harian dalam lembar (tiga terakhir dijumlah), saham: jumlah saham beredar, ff: free float persen atau null.
     Tanpa ff, pembaginya seluruh saham beredar: hasilnya batas bawah (est: true), karena free float tidak mungkin lebih banyak dari itu. Tanpa jumlah saham: null */
  function rotasi(v, saham, ff) { const n = Array.isArray(v) ? v.length : 0; if (!n || !(saham > 0) || !ada(v[n - 1])) return null; const est = !(ff > 0 && ff <= 100), F = est ? saham : (saham * ff) / 100, r1 = (v[n - 1] / F) * 100, r3 = (jumlah(v, n - 3, n) / F) * 100; return ada(r1) && ada(r3) && r1 >= 0 ? { r1: bulat(r1), r3: bulat(r3), est, abnormal: r1 > BATAS.rot1 || r3 > BATAS.rot3 } : null; }
  // Posisi harga di rentang 52 minggu, 0 sampai 100
  const pos52 = (p, lo, hi) => (p > 0 && lo > 0 && hi > lo ? Math.max(0, Math.min(100, ((p - lo) / (hi - lo)) * 100)) : null);

  /* ---------- 3. Leader dan laggard ---------- */
  // Gerak satu saham untuk radar: { d, rv, brk, r3, r5, utuh }. utuh: closing belum di bawah low 20 sesi sebelumnya
  function gerak(d, i = d && d.c ? d.c.length - 1 : -1) { if (!layak(d, i) || !(d.vol[i] > 0)) return null; const v = vol20(d, i); return { d: bulat(persen(d.c[i], d.c[i - 1])), rv: v ? bulat(d.vol[i] / v, 1) : null, brk: d.c[i] > maks(d.h, i - 20, i), r3: bulat(persen(d.c[i], d.c[i - 3])), r5: bulat(persen(d.c[i], d.c[i - 5])), utuh: d.c[i] >= min(d.l, i - 20, i) }; }
  const leader = (x) => !!x && ((x.d >= BATAS.leader && x.rv >= BATAS.volLeader) || x.brk === true), laggard = (x) => !!x && !leader(x) && ada(x.r3) && ada(x.r5) && x.r3 < BATAS.laggard && x.r5 < BATAS.laggard && x.utuh === true && x.trap !== 2;
  /* grup: [{ id, n, a: [kode] }], cari(kode): { ...gerak, trap: 0..2, val: transaksi harian rupiah } atau null, min: batas transaksi harian */
  function radar(grup, cari, min = 0) {
    return grup.map((g) => { const L = g.a.map((k) => ({ k, x: cari(k) })).filter((y) => y.x && y.x.val >= min), le = L.filter((y) => leader(y.x)).sort((a, b) => b.x.d - a.x.d), la = L.filter((y) => laggard(y.x)).sort((a, b) => b.x.val - a.x.val); return { g, n: L.length, leader: le.map((y) => y.k), laggard: la.map((y) => y.k), kuat: le.length ? le[0].x.d : null }; })
      .filter((x) => x.leader.length && x.n >= 2).sort((a, b) => b.leader.length / b.n - a.leader.length / a.n || b.kuat - a.kuat);
  }

  /* ---------- 6. Kill Switch ---------- */
  // p: closing terakhir, batal: invalidation price, e: { zona, jarak, trap, alasan }. Hasil: alasan yang aktif, kosong bila tidak ada
  function kill(p, batal, e) { const l = []; if (p > 0 && batal > 0 && p < batal) l.push('invalidation'); if (e && e.zona === 2 && e.jarak < BATAS.rusak) l.push('cost'); if (e && e.trap === 2) l.push('trap'); return l; }

  // Berkas data/edge.json. d: { KODE: { s: [skor, mask] | 0, t: [skor, mask] | 0, a: [avwap, jarak %, zona, tanggal anchor, jenis] | 0, r: [rot1, rot3, ff % atau 0, sumber] | 0, g: [d, rv, brk, r3, r5, utuh] | 0, w: posisi 52 minggu | null } }
  const larik = (x, n) => x === 0 || (Array.isArray(x) && x.length === n && x.every(ada)), utuhSatu = (x) => !!x && larik(x.s, 2) && larik(x.t, 2) && larik(x.a, 5) && (x.a === 0 || (x.a[0] > 0 && !!ZONA[x.a[2]])) && larik(x.r, 4) && larik(x.g, 6) && (x.w === null || ada(x.w));
  const utuh = (j) => !!j && j.v === 1 && /^\d{4}-\d\d-\d\d$/.test(j.hari) && !!j.d && typeof j.d === 'object' && Object.keys(j.d).length >= 50 && Object.values(j.d).every(utuhSatu) && Array.isArray(j.ff) && !!j.hsc;
  // Bentuk ringkas di berkas menjadi bentuk yang dibaca layar
  const urai = (x) => { if (!utuhSatu(x)) return null; const T = x.t ? { skor: x.t[0], level: tingkat(x.t[0]), alasan: dari(x.t[1], TRAP).map((y) => y[1]) } : null; return { stealth: x.s ? { skor: x.s[0], syarat: dari(x.s[1], STEALTH).map((y) => y[0]) } : null, trap: T, cost: x.a ? { harga: x.a[0], jarak: x.a[1], zona: x.a[2], t: x.a[3], jenis: x.a[4] } : null, rot: x.r ? { r1: x.r[0], r3: x.r[1], ff: x.r[2] || null, sumber: x.r[3], est: !x.r[2], abnormal: x.r[0] > BATAS.rot1 || x.r[1] > BATAS.rot3 } : null, gerak: x.g ? { d: x.g[0], rv: x.g[1], brk: !!x.g[2], r3: x.g[3], r5: x.g[4], utuh: !!x.g[5], trap: T ? T.level : null } : null, w: x.w }; };
  return { MIN, LOT, BATAS, STEALTH, KOMPONEN, TRAP, LEVEL, ZONA, tik, keTik, bayang, stealth, lolosStealth, trap, ritel, tingkat, anchor, avwap, zona, cost, lembar, rotasi, pos52, gerak, leader, laggard, radar, kill, utuh, utuhSatu, urai };
});
