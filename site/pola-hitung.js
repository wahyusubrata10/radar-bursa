/* Chart pattern otomatis dari titik balik harga. Satu rumus untuk pipeline (daftar dan rekam jejak); HP hanya menggambar hasilnya. Tidak menyentuh layar.
   Titik balik baru dipakai setelah terkonfirmasi (harga berbalik min. 2,5 ATR), jadi rekam jejaknya tidak mengintip masa depan */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.POLAH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, BARU = 5;
  // arah: 1 bullish, -1 bearish, 0 menunggu arah breakout
  const JENIS = {
    cup: ['Cup and handle', 1, 'Dasar membulat, lalu pullback pendek di dekat high lama.'], ihs: ['Inverse head and shoulders', 1, 'Tiga low, yang tengah paling rendah.'], hs: ['Head and shoulders', -1, 'Tiga high, yang tengah paling tinggi.'],
    db: ['Double bottom', 1, 'Dua low di harga yang hampir sama.'], dt: ['Double top', -1, 'Dua high di harga yang hampir sama.'], asc: ['Ascending triangle', 1, 'High datar, low makin tinggi.'], desc: ['Descending triangle', -1, 'Low datar, high makin rendah.'],
    fw: ['Falling wedge', 1, 'High dan low turun, rentangnya menyempit.'], rw: ['Rising wedge', -1, 'High dan low naik, rentangnya menyempit.'], sym: ['Symmetrical triangle', 0, 'High makin rendah, low makin tinggi.'], rect: ['Rectangle', 0, 'High dan low datar, harga bergerak dalam range.'], flag: ['Bull flag', 1, 'Kenaikan tajam, lalu koreksi pendek.'] };
  const KUNCI = Object.keys(JENIS);

  function atr(d) { const n = d.c.length, a = new Array(n).fill(null); let s = 0; for (let i = 1; i < n; i++) { const r = Math.max(d.h[i] - d.l[i], Math.abs(d.h[i] - d.c[i - 1]), Math.abs(d.l[i] - d.c[i - 1])); if (i <= 14) { s += r; if (i === 14) a[i] = s / 14; } else a[i] = (a[i - 1] * 13 + r) / 14; } return a.map((x, i) => (x == null ? null : x / d.c[i])); }
  /* Titik balik: { i, v, t: 1 high atau -1 low, k: hari terkonfirmasi } */
  function balik(d, a = atr(d)) {
    const P = [], n = d.c.length; let hi = 14, lo = 14, arah = 0;
    for (let i = 15; i < n; i++) {
      const b = Math.max(.04, 2.5 * a[i]); if (arah >= 0 && d.h[i] >= d.h[hi]) hi = i; if (arah <= 0 && d.l[i] <= d.l[lo]) lo = i;
      if (arah >= 0 && i > hi && d.l[i] <= d.h[hi] * (1 - b)) { P.push({ i: hi, v: d.h[hi], t: 1, k: i }); arah = -1; lo = hi + 1; for (let j = hi + 1; j <= i; j++) if (d.l[j] <= d.l[lo]) lo = j; }
      else if (arah <= 0 && i > lo && d.h[i] >= d.l[lo] * (1 + b)) { P.push({ i: lo, v: d.l[lo], t: -1, k: i }); arah = 1; hi = lo + 1; for (let j = lo + 1; j <= i; j++) if (d.h[j] >= d.h[hi]) hi = j; }
    }
    return P;
  }
  const garis = (a, b) => { const m = (b.v - a.v) / (b.i - a.i); return (x) => a.v + m * (x - a.i); }, datar = (v) => () => v;
  const lonjong = (d, i0, i1, f) => { for (let i = i0; i <= i1; i++) if (!f(d.c[i], i)) return false; return true; };

  /* Bentuk yang berlaku di hari n. Q: titik balik yang sudah terkonfirmasi, terakhir di [0].
     Hasil: { j, arah, atas, bawah: garis batas (fungsi hari), tinggi, inv: harga yang membatalkan, titik: [[hari, harga]], mulai } */
  function bentuk(d, Q, n) {
    const o = [], [p0, p1, p2, p3, p4] = Q; if (!p2) return o; const tua = (m, a) => n - a > Math.max(10, a - m); // menunggu lebih lama dari panjang polanya: gugur
    // Pola pembalikan harus punya tren yang dibalik: titik pertama dekat ekstrem 60 hari sebelumnya, dan gerak ke sana minimal setinggi polanya
    const tren = (s, x, t) => { let e = x.v, l = x.v; for (let i = Math.max(0, x.i - 60); i < x.i; i++) { e = s > 0 ? Math.min(e, d.l[i]) : Math.max(e, d.h[i]); l = s > 0 ? Math.max(l, d.h[i]) : Math.min(l, d.l[i]); } return s * (x.v - e) <= .02 * x.v && s * (l - x.v) >= t; };
    const pasang = (s) => { // s 1: dasar (double bottom, inverse H&S); -1: puncak
      const m = (a, b) => (s > 0 ? Math.min(a, b) : Math.max(a, b));
      if (p0.t !== -s || tua(p2.i, p0.i)) return; const t = Math.abs(p1.v - m(p0.v, p2.v)), jr = p0.i - p2.i;
      if (p4 && p3) { // kepala dan bahu
        const L = garis(p3, p1), h = s * (L(p2.i) - p2.v), bahu = Math.min(s * (L(p4.i) - p4.v), s * (L(p0.i) - p0.v)), lwt = d.c.slice(p3.i, p1.i + 1).filter((c) => s * (m(p4.v, p0.v) - c) > 0).length, kiri = p2.i - p4.i, kanan = p0.i - p2.i;
        if (h / p2.v >= .08 && h / p2.v <= .8 && bahu >= .2 * h && s * (p0.v - p2.v) >= .25 * h && s * (p4.v - p2.v) >= .25 * h && Math.abs(p0.v - p4.v) <= .3 * h && Math.abs(p1.v - p3.v) <= .35 * h && p0.i - p4.i >= 25 && p0.i - p4.i <= 180 && kiri / kanan > .4 && kiri / kanan < 2.5 && lwt >= 3 && tren(s, p4, h)) { o.push({ j: s > 0 ? 'ihs' : 'hs', arah: s, atas: s > 0 ? L : null, bawah: s > 0 ? null : L, tinggi: h, inv: p0.v, titik: [p4, p3, p2, p1, p0], mulai: p4.i, akhir: p0.i }); return; }
      }
      if (p3 && t / p1.v >= .08 && Math.abs(p0.v - p2.v) <= Math.max(.03 * p0.v, .2 * t) && jr >= 10 && jr <= 130 && s * (p3.v - p1.v) >= -.1 * t && tren(s, p2, t)) o.push({ j: s > 0 ? 'db' : 'dt', arah: s, atas: s > 0 ? datar(p1.v) : null, bawah: s > 0 ? null : datar(p1.v), tinggi: t, inv: m(p0.v, p2.v), titik: [p3, p2, p1, p0], mulai: p2.i, akhir: p0.i });
    };
    // Cup and handle: high kanan p1 atau p0, high kiri dicari ke belakang
    const R = p0.t === 1 ? p0 : p1, hr = n - R.i; if (hr >= 4 && hr <= 40) for (const l of Q) {
      if (l.t !== 1 || l.i >= R.i) continue; const jr = R.i - l.i; if (jr > 260) break; if (jr < 30 || Math.abs(l.v - R.v) > .07 * l.v) continue;
      let b = l.i, mx = 0, dl = 0; for (let i = l.i + 1; i < R.i; i++) { if (d.l[i] < d.l[b]) b = i; mx = Math.max(mx, d.h[i]); } const rim = Math.min(l.v, R.v), dp = rim - d.l[b], ps = (b - l.i) / jr; if (dp / rim < .12 || dp / rim > .5 || mx > Math.max(l.v, R.v) * 1.01 || ps < .2 || ps > .8) continue;
      for (let i = l.i; i <= R.i; i++) if (d.c[i] < rim - dp * .5) dl++; let g = R.i + 1; for (let i = R.i + 1; i <= n; i++) if (d.l[i] < d.l[g]) g = i; if (dl / jr < .6 /* bentuk V murni 50%, parabola 71% */ || R.v - d.l[g] > dp * .5) continue;
      o.push({ j: 'cup', arah: 1, atas: datar(R.v), bawah: null, tinggi: dp, inv: d.l[g], titik: [l, { i: b, v: d.l[b] }, R, { i: g, v: d.l[g] }], mulai: l.i, akhir: R.i }); break;
    }
    pasang(1); pasang(-1);
    // Dua high dan dua low terakhir membentuk dua garis
    if (p3 && n - p0.i <= 45 && !tua(p3.i, p0.i) && p0.i - p3.i >= 15 && p0.i - p3.i <= 150) {
      const H = [p0, p1, p2, p3].filter((x) => x.t === 1).reverse(), L = [p0, p1, p2, p3].filter((x) => x.t === -1).reverse(), mA = garis(H[0], H[1]), mB = garis(L[0], L[1]), x0 = p3.i, wm = mA(x0) - mB(x0), rata = (a, b) => Math.abs(a.v - b.v) <= Math.max(.12 * wm, .012 * a.v), rA = rata(...H), rB = rata(...L), /* sisi datar: garis horizontal di titik terluar */ A = rA ? datar(Math.max(H[0].v, H[1].v)) : mA, B = rB ? datar(Math.min(L[0].v, L[1].v)) : mB, w0 = A(x0) - B(x0), wn = A(n) - B(n), jr = p0.i - p3.i, dA = (A(p0.i) - A(x0)) / w0, dB = (B(p0.i) - B(x0)) / w0;
      if (w0 / B(x0) >= .08 && wn >= .15 * w0 && lonjong(d, x0, p0.i, (c, i) => c <= A(i) + .08 * w0 && c >= B(i) - .08 * w0)) {
        const nk = (v) => v >= .3, tr = (v) => v <= -.3, lima = () => (p4 && p4.i >= p3.i - 60 && Math.abs(p4.v - (p4.t === 1 ? A : B)(p4.i)) <= .12 * w0) || d.c.some((_, i) => i > p0.i && i < n /* lilin breakout bukan sentuhan */ && (p0.t === 1 ? d.l[i] <= B(i) + .05 * w0 : d.h[i] >= A(i) - .05 * w0)), /* wedge: minimal lima sentuhan */ j = rA && rB ? 'rect' : rA && nk(dB) ? 'asc' : tr(dA) && rB ? 'desc' : rA || rB ? null : tr(dA) && nk(dB) ? 'sym' : tr(dA) && tr(dB) && wn <= .65 * w0 && lima() ? 'fw' : nk(dA) && nk(dB) && wn <= .65 * w0 && lima() ? 'rw' : null;
        if (j) { const s = JENIS[j][1]; o.push({ j, arah: s, atas: s >= 0 ? A : null, bawah: s <= 0 ? B : null, tinggi: w0, inv: s > 0 ? L[1].v : s < 0 ? H[1].v : null, titik: [p3, p2, p1, p0], garis: [H[0], H[1], L[0], L[1]], mulai: x0, akhir: p0.i }); }
      }
    }
    // Bull flag: kenaikan tajam lalu koreksi pendek
    if (p0.t === 1 && p1.t === -1) { const tg = p0.v - p1.v, hn = n - p0.i; if (tg / p1.v >= .2 && p0.i - p1.i <= 20 && hn >= 4 && hn <= 20) { let g = p0.i + 1; for (let i = g; i <= n; i++) if (d.l[i] < d.l[g]) g = i; if (p0.v - d.l[g] <= .5 * tg) o.push({ j: 'flag', arah: 1, atas: datar(p0.v), bawah: null, tinggi: tg - (p0.v - d.l[g]), inv: d.l[g], titik: [p1, p0, { i: g, v: d.l[g] }], mulai: p1.i, akhir: p0.i }); } }
    return o;
  }
  /* Status bentuk b di hari n: 1 breakout ke atas hari ini, -1 breakdown hari ini, 0 masih terbentuk, null sudah lewat atau batal */
  function status(d, b, n) {
    for (let i = b.akhir + 1; i < n; i++) { if ((b.atas && d.c[i] > b.atas(i)) || (b.bawah && d.c[i] < b.bawah(i))) return null; if (b.inv != null && (b.arah > 0 ? d.c[i] < b.inv : d.c[i] > b.inv)) return null; }
    const c = d.c[n]; if (b.atas && c > b.atas(n)) return 1; if (b.bawah && c < b.bawah(n)) return -1; return b.inv != null && (b.arah > 0 ? c < b.inv : c > b.inv) ? null : 0;
  }
  const saring = (P, n) => { const q = []; for (let i = P.length - 1; i >= 0 && q.length < 16; i--) if (P[i].k <= n) q.push(P[i]); return q; };
  // Measured move apa adanya. Null bila target turun lebih dari 50% atau naik lebih dari 100%: polanya terlalu lebar untuk dipakai
  const lebar = (b, s, n) => { const e = (s > 0 ? b.atas : b.bawah)(n); return b.tinggi > e * (s > 0 ? 1 : .5) ? null : { batas: e, target: e + s * b.tinggi }; };
  /* Kejadian breakout sepanjang riwayat: [{ n, j, s: arah, batas, target, inv }]. Satu bentuk hanya dihitung sekali */
  function kejadian(d, { dari = 60 } = {}) {
    const P = balik(d), o = [], lihat = new Set(); for (let n = dari; n < d.c.length; n++) { const Q = saring(P, n); for (const b of bentuk(d, Q, n)) { const s = status(d, b, n); if (!s) continue; const k = `${b.j}${b.akhir}`; if (lihat.has(k)) continue; lihat.add(k); const l = lebar(b, s, n); if (l) o.push({ n, j: b.j, s, ...l, inv: b.inv != null ? b.inv : s > 0 ? b.garis[3].v : b.garis[1].v, b }); } } return o;
  }
  /* Pola saat ini: breakout dalam 5 hari terakhir yang masih bertahan, lalu yang masih terbentuk dan breakout-nya paling jauh 15% dari harga.
     Hasil: { j, s: 1/-1/0, x: hari breakout atau null, batas, target, inv, titik, garis, mulai } dengan hari = indeks lilin */
  function kini(d) {
    const N = d.c.length - 1 - (d.open ? 1 : 0); if (N < 80) return null; const P = balik(d), c = d.c[N], calon = [];
    for (let n = N; n > N - BARU; n--) for (const b of bentuk(d, saring(P, n), n)) { const s = status(d, b, n); if (!s) continue; const l = lebar(b, s, n), inv = b.inv != null ? b.inv : s > 0 ? b.garis[3].v : b.garis[1].v, e = (s > 0 ? b.atas : b.bawah)(N); if (!l || s * (c - e) < -.01 * e) continue; let sampai = false; for (let i = n; i <= N; i++) sampai ||= s > 0 ? d.h[i] >= l.target : d.l[i] <= l.target; if (sampai) continue; // target sudah tercapai
      calon.push({ ...b, ...l, s, x: n, inv, u: 0 }); }
    if (!calon.length) for (const b of bentuk(d, saring(P, N), N)) { if (status(d, b, N) !== 0) continue; const j = [b.atas && (b.atas(N) / c - 1), b.bawah && (1 - b.bawah(N) / c)].filter((x) => x != null && x !== false && ada(x)), m = Math.min(...j); if (m > .15) continue; const s = b.arah || (b.atas(N) - c <= c - b.bawah(N) ? 1 : -1), l = lebar(b, s, N); if (l) calon.push({ ...b, ...l, s: b.arah, x: null, inv: b.inv, u: 1 }); }
    if (!calon.length) return null; calon.sort((a, b) => KUNCI.indexOf(a.j) - KUNCI.indexOf(b.j) || b.x - a.x); return calon[0];
  }
  const R3 = (v) => +v.toPrecision(5);
  /* Bentuk ringkas untuk dikirim: hari sebagai epoch day, harga sudah dibagi q. [jenis, arah, hari breakout atau 0, batas, target, batal, RVOL breakout, titik, garis batas] */
  function kemas(d, r) {
    if (!r) return null; const q = d.q || 1, N = d.c.length - 1 - (d.open ? 1 : 0), t = (i) => d.t[i], T = (x) => [t(x.i), R3(x.v / q)], uj = r.x ?? N, G = []; for (const f of [r.atas, r.bawah]) if (f) { const i0 = Math.max(r.mulai, 0); G.push([[t(i0), R3(f(i0) / q)], [t(uj), R3(f(uj) / q)]]); }
    let rv = null; if (r.x != null && r.x >= 20) { let s = 0; for (let i = r.x - 20; i < r.x; i++) s += d.vol[i] || 0; rv = s > 0 ? +((d.vol[r.x] * 20) / s).toFixed(1) : null; }
    return [r.j, r.s, r.x == null ? 0 : t(r.x), R3(r.batas / q), R3(r.target / q), r.inv == null ? null : R3(r.inv / q), rv, r.titik.map(T), G];
  }
  const titik = (p) => Array.isArray(p) && p.length === 2 && p.every(ada), utuh = (x) => Array.isArray(x) && x.length === 9 && !!JENIS[x[0]] && [-1, 0, 1].includes(x[1]) && x[3] > 0 && x[4] > 0 && ada(x[2]) && (x[6] == null || ada(x[6])) && Array.isArray(x[7]) && x[7].length > 1 && x[7].every(titik) && Array.isArray(x[8]) && x[8].length > 0 && x[8].every((g) => Array.isArray(g) && g.length === 2 && g.every(titik));

  /* ---------- rekam jejak: tiap breakout, return 20 hari sesudahnya dibanding rata-rata saham lain di hari yang sama ----------
     semua: [{ d, bagi: dividen per lembar per hari, cair(i): layak ditransaksikan di hari itu }]. t dari rata-rata per blok 20 hari bursa, batasnya sama dengan arus-hitung.js */
  const M = 20, HT = 60, tengah = (l) => { const b = [...l].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
  // Target atau invalid lebih dulu dalam HT hari sejak hari i: 1 kena, 0 tidak
  const hasil = (d, i, s, target, inv) => { for (let j = i + 1; j <= i + HT; j++) { if (s > 0 ? d.h[j] >= target : d.l[j] <= target) return 1; if (s > 0 ? d.c[j] < inv : d.c[j] > inv) return 0; } return 0; };
  function rekam(semua, { min = 40 } = {}) {
    let bn = 20261226; const acak = () => (bn = (bn * 48271) % 2147483647) / 2147483647; const hari = new Map(), E = []; for (const x of semua) { const { d, bagi, cair } = x, n = d.c.length, r = (i) => { let z = 0; for (let j = i + 1; j <= i + M; j++) z += bagi[j] || 0; return ((d.c[i + M] + z) / d.c[i] - 1) * 100; }; for (let i = 60; i + M < n; i++) if (cair(i)) { const h = hari.get(d.t[i]) || hari.set(d.t[i], [0, 0]).get(d.t[i]); h[0] += r(i); h[1]++; }
      const layak = []; for (let i = 60; i + HT < n; i++) if (cair(i)) layak.push(i);
      for (const e of kejadian(d)) if (e.n + M < n && cair(e.n)) { const c = d.c[e.n]; let kena = null, sb = null; // hanya kejadian yang sudah berumur HT hari; pembandingnya hari acak di saham yang sama dengan jarak target dan invalid yang sama
        if (e.n + HT < n && e.s * (e.target - c) > 0 && e.s * (c - e.inv) > 0) { kena = hasil(d, e.n, e.s, e.target, e.inv); let k = 0; for (let z = 0; z < 8; z++) { const i = layak[Math.floor(acak() * layak.length)]; k += hasil(d, i, e.s, (d.c[i] * e.target) / c, (d.c[i] * e.inv) / c); } sb = k / 8; }
        E.push({ j: e.j, s: e.s, t: d.t[e.n], r: r(e.n), kena, sb }); } }
    const T = [...hari.keys()].filter((h) => hari.get(h)[1] >= min).sort((a, b) => a - b), no = new Map(T.map((h, i) => [h, Math.floor(i / M)])); if (T.length < M * 12) return null; const o = {};
    for (const j of KUNCI) for (const s of JENIS[j][1] ? [JENIS[j][1]] : [1, -1]) { const l = E.filter((e) => e.j === j && e.s === s && no.has(e.t)).map((e) => { const [tot, n] = hari.get(e.t); return { ...e, b: e.r - (tot - e.r) / (n - 1) }; }); if (l.length < 30) continue;
      const B = new Map(); for (const e of l) (B.get(no.get(e.t)) || B.set(no.get(e.t), []).get(no.get(e.t))).push(e.b); const m = [...B.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1].reduce((a, y) => a + y, 0) / x[1].length), n = m.length; if (n < 12) continue; const mu = m.reduce((a, x) => a + x, 0) / n, sb = Math.sqrt(m.reduce((a, x) => a + (x - mu) ** 2, 0) / (n - 1) / n), t = sb > 0 ? mu / sb : 0, hf = n >> 1, dua = [m.slice(0, hf), m.slice(hf)].map((z) => z.reduce((a, x) => a + x, 0)), k = l.filter((e) => e.kena != null); if (k.length < 20) continue;
      o[j + (JENIS[j][1] ? '' : s > 0 ? '+' : '-')] = { n: l.length, blok: n, beda: +mu.toFixed(1), t: +t.toFixed(1), tengah: +tengah(l.map((e) => e.r)).toFixed(1), kena: Math.round((k.filter((e) => e.kena).length / k.length) * 100), acak: Math.round((k.reduce((a, e) => a + e.sb, 0) / k.length) * 100), cap: t > 3.5 && dua.every((x) => x > 0) ? 1 : t < -2.7 && dua.every((x) => x < 0) ? -1 : 0 }; }
    return { saham: semua.length, dari: T[0], sampai: T.at(-1), n: E.length, d: o };
  }
  return { JENIS, KUNCI, BARU, HT, M, atr, balik, bentuk, status, kejadian, kini, kemas, utuh, rekam };
});
