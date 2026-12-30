/* Analyst Desk: enam analis menilai semua saham BEI, lalu komite menggabungkannya dengan suara sama besar.
   Dipakai sama persis oleh pipeline/meja.cjs (harian), pipeline/meja-uji.cjs (backtest), dan layarnya, supaya angka di layar adalah angka yang diuji. */
'use strict';
const MEJAH = (() => {
  const A = ['value', 'growth', 'momentum', 'bagger', 'dividen', 'risk'], NAMA = { value: 'Value', growth: 'Growth', momentum: 'Momentum', bagger: 'Bagger', dividen: 'Dividen', risk: 'Risk' }, ok = Number.isFinite, UKURAN = 10, TAHAN = 30, KANDIDAT = 20, STOP = .15, BUY = .1, AVOID = .2, MIN = 3, RUGI = .05;
  // Persentil 0-1; nilai yang sama mendapat persentil rata-rata. Yang kosong tetap kosong
  const rank = (l) => { const u = l.map((x, i) => i).filter((i) => l[i] != null && l[i] === l[i]).sort((a, b) => l[a] - l[b]), o = l.map(() => null), n = u.length; for (let a = 0; a < n;) { let b = a; while (b + 1 < n && l[u[b + 1]] === l[u[a]]) b++; const p = ((a + b) / 2 + .5) / n; for (; a <= b; a++) o[u[a]] = p; } return o; };
  const jum = (...r) => r[0].map((_, i) => (r.every((x) => x[i] != null) ? r.reduce((a, x) => a + x[i], 0) : null));
  /* Ukuran harga satu saham di hari i. c, v: closing dan volume tanpa celah, a: indeks pertama yang ada harganya */
  const harga = (c, i, a = 0) => {
    if (i - a < 250) return null; const L = Math.log(c[i]), r = (j) => Math.log(c[j]); let hi = -9e9, m50 = 0, m200 = 0, s60 = 0, s250 = 0; for (let j = i - 249; j <= i; j++) { const y = r(j), d = y - r(j - 1); if (y > hi) hi = y; if (j > i - 200) m200 += y; if (j > i - 50) m50 += y; s250 += d * d; if (j > i - 60) s60 += d * d; }
    return { m12: r(i - 20) - r(i - 250), m6: L - r(i - 120), hi: L - hi, a50: L - m50 / 50, a200: L - m200 / 200, v60: Math.sqrt(s60 / 60), v250: Math.sqrt(s250 / 250) };
  };
  /* Ukuran laporan. ni/rev: laba dan pendapatan terakhir, ni0/rev0: tahun buku sebelumnya, eq: ekuitas, mc: market cap, semuanya satuan yang sama. Rugi dibedakan dari data yang tidak ada */
  const laporan = ({ ni, ni0, rev, rev0, eq, mc }) => {
    if (!ok(ni) || !ok(eq)) return {}; if (!(ni > 0) || !(eq > 0)) return { rugi: 1 }; const o = {}; if (mc > 0) { o.ep = ni / mc; o.bp = eq / mc; } if (ni0 > 0 && rev0 > 0 && ok(rev)) o.g = Math.min(1.5, ni / ni0 - 1) * .5 + Math.min(1, rev / rev0 - 1) + Math.min(.4, ni / eq); return o;
  };
  /* Dividen: dibayar di tiap dari tiga periode 12 bulan terakhir, yield 12 bulan 2% sampai 20%. dv: [[hari, per lembar]] */
  const dividen = (dv, hari, p) => { const n = [0, 0, 0]; for (const [t, a] of dv || []) { const k = Math.floor((hari - t) / 365); if (hari >= t && k < 3) n[k] += a; } const y = n[0] / p; return { y, rutin: n.every((x) => x > 0) && y > .02 && y <= .2 }; };
  /* X: [{ h: harga(), l: laporan(), d: dividen(), p: peluang bagger | null }] -> { P: [[persentil per analis]], s: [skor komite], no: [peringkat, mulai 1] } */
  const nilai = (X) => {
    const g = (f) => rank(X.map(f)), tren = (x) => naik(x.h), m = jum(g((x) => x.h.m12), g((x) => x.h.hi), g((x) => x.h.m6)), vl = jum(g((x) => x.l.ep ?? null), g((x) => x.l.bp ?? null)), rk = jum(g((x) => -x.h.v250), g((x) => -x.h.v60), g((x) => x.h.hi)), lap = (l) => rank(l).map((p, i) => (X[i].l.rugi ? RUGI : p));
    const K = { value: lap(vl), growth: lap(X.map((x) => x.l.g ?? null)), momentum: rank(m.map((x, i) => (tren(X[i]) ? x : -1))), bagger: g((x) => x.p ?? null), dividen: rank(X.map((x) => (x.d.rutin ? x.d.y : -1))), risk: rank(rk) };
    const P = X.map((_, i) => A.map((a) => K[a][i])), s = P.map((p) => { const z = p.filter((x) => x != null); return z.length >= MIN ? z.reduce((a, x) => a + x, 0) / z.length : null; });
    return { P, s, no: urut(s) };
  };
  const naik = (h) => h.a50 > 1e-9 && h.a200 > 1e-9; // harga yang beku tidak lolos karena pembulatan
  const urut = (s) => { const u = s.map((x, i) => i).filter((i) => s[i] != null).sort((a, b) => s[b] - s[a] || a - b), o = s.map(() => null); u.forEach((i, n) => (o[i] = n + 1)); return o; };
  // Setuju, netral, menolak, atau tidak ada data
  const sikap = (p) => (p == null ? null : p >= .6 ? 1 : p < .4 ? -1 : 0);
  // no: peringkat, n: jumlah saham yang dinilai, awas: verdict teknikal Hindari
  const putusan = (no, n, awas) => (no == null ? null : no <= Math.round(n * BUY) ? (awas ? 'wait' : 'buy') : no > n - Math.round(n * AVOID) ? 'avoid' : 'wait');
  /* Portofolio virtual: 10 saham, dicek sebulan sekali. Saham lama ditahan selama peringkatnya masih 30 besar. Kandidat kurang dari 20: kosong. u: [kode terurut], lama: [kode] */
  const portofolio = (u, lama = []) => { if (u.length < KANDIDAT) return []; const r = new Map(u.map((k, i) => [k, i])), l = lama.filter((k) => r.has(k) && r.get(k) < TAHAN).sort((a, b) => r.get(a) - r.get(b)).slice(0, UKURAN); for (const k of u) { if (l.length >= UKURAN) break; if (!l.includes(k)) l.push(k); } return l; };
  // Urutan satu analis: hanya yang benar-benar ia nilai. Momentum tanpa uptrend dan Dividen tanpa pembayaran rutin tidak ikut
  const urutan = (X, N, k, a) => { const j = A.indexOf(a), boleh = (i) => (a === 'momentum' ? naik(X[i].h) : a === 'dividen' ? X[i].d.rutin : a === 'value' || a === 'growth' ? !X[i].l.rugi : true), v = (i) => (a === 'komite' ? N.s[i] : N.P[i][j]); return k.map((_, i) => i).filter((i) => v(i) != null && (a === 'komite' || boleh(i))).sort((x, y) => v(y) - v(x) || x - y).map((i) => k[i]); };
  const BELI = .004, JUAL = .005; // fee sekuritas dan slippage 0,25% per sisi
  /* Ukuran satu rangkaian return bulanan (0,01 = 1%). b: pembanding dengan panjang yang sama */
  const ukur = (r, b) => { let n = 1, p = 1, dd = 0, m = 0; r.forEach((x, i) => { n *= 1 + x; p = Math.max(p, n); dd = Math.min(dd, n / p - 1); if (x > b[i]) m++; }); return { thn: n ** (12 / r.length) - 1, tot: n - 1, dd, menang: m / r.length, n: r.length }; };
  /* Lot menurut risiko: rugi di stop, sudah termasuk fee, tidak lebih dari `risiko` persen modal, dan nilainya tidak lebih dari `batas` persen modal */
  const lot = (modal, p, stop, risiko = 1, batas = 20) => { if (!(modal > 0) || !(stop > 0) || !(p > stop)) return 0; const a = Math.floor((modal * batas) / 100 / (p * 100)), r = p * 1.0015 - stop * .9975; return Math.min(a, Math.floor((modal * risiko) / 100 / (r * 100))); };
  return { A, NAMA, UKURAN, TAHAN, KANDIDAT, STOP, naik, BUY, AVOID, BELI, JUAL, rank, harga, laporan, dividen, nilai, urut, sikap, putusan, portofolio, urutan, ukur, lot };
})();
if (typeof module !== 'undefined') module.exports = MEJAH;
