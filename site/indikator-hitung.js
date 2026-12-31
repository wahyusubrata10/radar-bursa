/* Indikator tambahan untuk grafik penuh: SuperTrend, Ichimoku, VWAP 20, dan lilin Heikin Ashi. Tidak menyentuh layar.
   d: {t, o, h, l, c, vol}. Setiap angka hanya memakai lilin sampai hari itu; NaN berarti riwayatnya belum cukup. */
'use strict';
const INDH = (() => {
  const T = typeof TK !== 'undefined' ? TK : require('./teknikal.js'), ada = Number.isFinite, kosong = (n) => new Array(n).fill(NaN);

  // SuperTrend: garis berjarak k x ATR dari harga tengah. Garisnya hanya bergerak searah tren, dan berpindah sisi saat closing menembusnya
  function superTrend(d, n = 10, k = 3) {
    const N = d.c.length, a = T.atr(d, n), v = kosong(N), s = new Array(N).fill(0); let U = NaN, B = NaN, sisi = 0;
    for (let i = 0; i < N; i++) {
      if (!ada(a[i])) continue; const m = (d.h[i] + d.l[i]) / 2, u = m + k * a[i], b = m - k * a[i], c0 = i ? d.c[i - 1] : NaN;
      U = !ada(U) || u < U || c0 > U ? u : U; B = !ada(B) || b > B || c0 < B ? b : B;
      sisi = !sisi ? (d.c[i] >= m ? 1 : -1) : sisi > 0 ? (d.c[i] < B ? -1 : 1) : d.c[i] > U ? 1 : -1;
      s[i] = sisi; v[i] = sisi > 0 ? B : U;
    }
    return { v, s };
  }

  // Ichimoku 9, 26, 52. Senkou A dan B digeser 26 lilin ke depan dengan lilin berjalan ikut dihitung (25 posisi, sama dengan TradingView), jadi deretnya lebih panjang daripada harganya
  function ichimoku(d, a = 9, b = 26, c = 52) {
    const N = d.c.length, e = b - 1, tengah = (n) => { const o = kosong(N); for (let i = n - 1; i < N; i++) { let x = -Infinity, y = Infinity; for (let j = i - n + 1; j <= i; j++) { if (d.h[j] > x) x = d.h[j]; if (d.l[j] < y) y = d.l[j]; } o[i] = (x + y) / 2; } return o; };
    const te = tengah(a), ki = tengah(b), p = tengah(c), A = kosong(N + e), B = kosong(N + e); for (let i = 0; i < N; i++) { A[i + e] = (te[i] + ki[i]) / 2; B[i + e] = p[i]; }
    return { te, ki, A, B, ch: d.c.map((_, i) => (i + e < N ? d.c[i + e] : NaN)) };
  }

  // Harga rata-rata tertimbang volume, bergulir n lilin
  function vwap(d, n = 20) {
    const N = d.c.length, o = kosong(N); let s = 0, v = 0; const h = (i) => (d.h[i] + d.l[i] + d.c[i]) / 3;
    for (let i = 0; i < N; i++) { s += h(i) * d.vol[i]; v += d.vol[i]; if (i >= n) { s -= h(i - n) * d.vol[i - n]; v -= d.vol[i - n]; } if (i >= n - 1 && v > 1e-6) o[i] = s / v; }
    return o;
  }

  // Titik awal Anchored VWAP: bar dengan low atau high ekstrem dalam setahun terakhir, atau bar pertama tahun ini. d.t: hari sejak 1970
  // k bilangan: hari titik awal yang sudah ditentukan (Anchored Accumulation Cost); dipakai bar terakhir yang mulai di hari itu atau sebelumnya
  function jangkar(d, k) {
    if (typeof k === 'number') { let i = 0; while (i + 1 < d.t.length && d.t[i + 1] <= k) i++; return i; }
    const N = d.c.length - 1, akhir = d.t[N]; let a = 0; if (k === 'ytd') { const y = Date.UTC(new Date(akhir * 864e5).getUTCFullYear(), 0, 1) / 864e5; while (d.t[a] < y) a++; return a; }
    while (d.t[a] < akhir - 365) a++; let z = a; for (let i = a; i <= N; i++) if (k === 'high' ? d.h[i] >= d.h[z] : d.l[i] <= d.l[z]) z = i; return z;
  }
  // Harga rata-rata tertimbang volume sejak bar i0
  function avwap(d, i0) { const N = d.c.length, o = kosong(N); let s = 0, v = 0; for (let i = i0; i < N; i++) { s += ((d.h[i] + d.l[i] + d.c[i]) / 3) * d.vol[i]; v += d.vol[i]; if (v > 1e-6) o[i] = s / v; } return o; }

  // Heikin Ashi: rata-rata lilin, arahnya lebih mudah dibaca. Harganya bukan harga transaksi
  function heikin(d) {
    const N = d.c.length, o = new Array(N), h = new Array(N), l = new Array(N), c = new Array(N);
    for (let i = 0; i < N; i++) { c[i] = (d.o[i] + d.h[i] + d.l[i] + d.c[i]) / 4; o[i] = i ? (o[i - 1] + c[i - 1]) / 2 : (d.o[0] + d.c[0]) / 2; h[i] = Math.max(d.h[i], o[i], c[i]); l[i] = Math.min(d.l[i], o[i], c[i]); }
    return { o, h, l, c };
  }

  const deret = (d) => { let st, ic, vw, ha, av; return { get st() { return (st ||= superTrend(d)); }, get ic() { return (ic ||= ichimoku(d)); }, get vw() { return (vw ||= vwap(d)); }, get ha() { return (ha ||= heikin(d)); }, av(k) { if (av?.k !== k) { const i = jangkar(d, k); av = { k, i, v: avwap(d, i) }; } return av; } }; };

  // Bacaan satu lilin: [arah -1/0/1, angka, lilin mulai]. null: riwayat belum cukup
  function baca(k, d, r, i = d.c.length - 1) {
    const c = d.c[i], sejak = (f) => { let j = i; const x = f(i); while (j > 0 && f(j - 1) === x) j--; return j; };
    if (k === 'strend') { const s = r.st.s[i]; return s ? [s, r.st.v[i], sejak((j) => r.st.s[j])] : null; }
    if (k === 'ichi') { const a = r.ic.A[i], b = r.ic.B[i]; if (!ada(a) || !ada(b)) return null; const atas = Math.max(a, b), bawah = Math.min(a, b); return [c > atas ? 1 : c < bawah ? -1 : 0, c > atas ? atas : bawah]; }
    if (k === 'vwap') { const v = r.vw[i]; return ada(v) ? [c > v ? 1 : c < v ? -1 : 0, v] : null; }
    if (k === 'heikin') { const f = (j) => Math.sign(r.ha.c[j] - r.ha.o[j]); return [f(i), i - sejak(f) + 1]; }
    return null;
  }

  // Luas awan dipecah di titik silangnya. Hasil: [[arah, [[x, a, b], ...]], ...]
  function awan(A, B, i0, i1) {
    const o = []; let k = null; const tutup = () => { if (k && k[1].length > 1) o.push(k); k = null; };
    for (let i = Math.max(0, i0); i <= Math.min(A.length - 1, i1); i++) {
      if (!ada(A[i]) || !ada(B[i])) { tutup(); continue; } const s = A[i] >= B[i] ? 1 : -1;
      if (k && k[0] !== s) { const [x, a, b] = k[1][k[1].length - 1], e = a - b, f = e / (e - (A[i] - B[i])), z = a + (A[i] - a) * f, t = [x + (i - x) * f, z, z]; k[1].push(t); tutup(); k = [s, [t]]; }
      k ||= [s, []]; k[1].push([i, A[i], B[i]]);
    }
    tutup(); return o;
  }
  return { superTrend, ichimoku, vwap, jangkar, avwap, heikin, deret, baca, awan };
})();
if (typeof module !== 'undefined') module.exports = INDH;
