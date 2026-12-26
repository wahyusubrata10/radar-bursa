/* Portfolio Builder: hitungan tanpa layar. Bobot (equal weight, risk parity, minimum variance, manual), backtest walk-forward dengan rebalancing tahunan, kontribusi risiko, portofolio acak, dan pembagian modal ke lot.
   Bobot di tiap rebalancing hanya memakai return 36 bulan SEBELUM tanggal itu, jadi backtest tidak mengintip masa depan. Return bulanan tanpa dividen, sama dengan IHSG dan S&P 500 */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.RAKITH = m; })(this, () => {
  'use strict';
  const MAKS = 12, LIHAT = 36, MINL = 24, MINU = 12, FEE = { b: .0015, s: .0025 }, BEBAS = { id: .05, us: .03 }, SUSUT = .3, ada = Number.isFinite, jml = (l) => l.reduce((a, x) => a + x, 0);
  const CARA = { rata: ['Equal weight', 'Bobot sama untuk semua saham.', 'Equal'], risiko: ['Risk parity', 'Tiap saham menyumbang risiko yang sama.'], minvar: ['Min variance', 'Kombinasi dengan volatilitas terendah.', 'Min var'], manual: ['Manual', 'Bobot diatur sendiri.'] };

  /* Berkas data/bulan.json: { v, at, e: bulan terakhir, d: { KODE: [bulan pertama, [return 0,1%, null bila kosong]] } }, bulan = tahun x 12 + bulan. Semua deret berakhir di e */
  const deretOk = (x, e) => Array.isArray(x) && ada(x[0]) && Array.isArray(x[1]) && x[0] + x[1].length - 1 === e && x[1].every((r) => r === null || ada(r)), utuh = (j) => !!j && ada(j.e) && !!j.d && typeof j.d === 'object' && deretOk(j.d.IHSG, j.e);
  /* Return semua saham di jendela yang dimiliki bersama. Bulan tanpa transaksi dihitung 0. Hasil: { R: [[return]], ix: [return], b0, pendek: kode yang membatasi awalnya, hilang: [kode tanpa data] } */
  function siapkan(J, kode, ix) {
    const x = J.d[ix]; if (!deretOk(x, J.e)) return null; const hilang = kode.filter((k) => !deretOk(J.d[k], J.e) || J.d[k][1].slice(-6).every((r) => r == null)), l = kode.filter((k) => !hilang.includes(k)); if (!l.length) return { R: [], kode: [], hilang };
    const b0 = Math.max(x[0], ...l.map((k) => J.d[k][0])), ambil = (d) => d[1].slice(b0 - d[0]).map((r) => (r == null ? 0 : r / 1000)), pendek = l.reduce((a, k) => (J.d[k][0] > J.d[a][0] ? k : a)); return { R: l.map((k) => ambil(J.d[k])), ix: ambil(x), b0, kode: l, pendek: J.d[pendek][0] > x[0] ? pendek : null, hilang };
  }
  // Kovarians bulanan dari bulan i0 sampai sebelum i1, disusutkan 30% ke korelasi rata-rata supaya bobotnya tidak liar
  function kovarian(R, i0, i1) {
    const n = R.length, T = i1 - i0, mu = R.map((r) => { let s = 0; for (let i = i0; i < i1; i++) s += r[i]; return s / T; }), C = R.map(() => new Array(n).fill(0)); for (let a = 0; a < n; a++) for (let b = a; b < n; b++) { let s = 0; for (let i = i0; i < i1; i++) s += (R[a][i] - mu[a]) * (R[b][i] - mu[b]); C[a][b] = C[b][a] = s / (T - 1); }
    const sd = C.map((r, i) => Math.sqrt(Math.max(r[i], 1e-8))); let k = 0; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) k += C[a][b] / sd[a] / sd[b]; const rata = n > 1 ? k / (n * (n - 1) / 2) : 0;
    return C.map((r, a) => r.map((v, b) => (a === b ? sd[a] ** 2 : (1 - SUSUT) * v + SUSUT * rata * sd[a] * sd[b])));
  }
  const kali = (C, w) => C.map((r) => jml(r.map((v, i) => v * w[i]))), ragam = (C, w) => jml(kali(C, w).map((v, i) => v * w[i]));
  // Risk parity: w_i x (Cw)_i sama untuk semua, dicari per koordinat
  function setara(C) { const n = C.length; let w = C.map((r, i) => 1 / Math.sqrt(r[i])); for (let z = 0; z < 200; z++) { let ubah = 0; for (let i = 0; i < n; i++) { let b = 0; for (let j = 0; j < n; j++) if (j !== i) b += C[i][j] * w[j]; const a = (-b + Math.sqrt(b * b + 4 * C[i][i] * 1e-3)) / (2 * C[i][i]); ubah = Math.max(ubah, Math.abs(a - w[i]) / w[i]); w[i] = a; } if (ubah < 1e-8) break; } const s = jml(w); return w.map((x) => x / s); }
  // Proyeksi ke bobot yang berjumlah 1, tidak negatif, dan tidak melewati batas
  function proyeksi(v, batas) { let lo = Math.min(...v) - batas - 1, hi = Math.max(...v); for (let z = 0; z < 60; z++) { const m = (lo + hi) / 2; jml(v.map((x) => Math.min(batas, Math.max(0, x - m)))) > 1 ? (lo = m) : (hi = m); } const w = v.map((x) => Math.min(batas, Math.max(0, x - (lo + hi) / 2))), s = jml(w); return w.map((x) => x / s); }
  const batasBobot = (n) => (n <= 2 ? .8 : n === 3 ? .6 : .4);
  function minimum(C) { const n = C.length, batas = batasBobot(n), L = Math.max(...C.map((r) => jml(r.map(Math.abs)))); let w = new Array(n).fill(1 / n); for (let z = 0; z < 600; z++) { const g = kali(C, w), b = proyeksi(w.map((x, i) => x - g[i] / L), batas), d = Math.max(...b.map((x, i) => Math.abs(x - w[i]))); w = b; if (d < 1e-7) break; } return w; }
  const rapikan = (w, n) => { const l = Array.from({ length: n }, (_, i) => (w && w[i] > 0 ? w[i] : 0)), s = jml(l); return s > 0 ? l.map((x) => x / s) : l.map(() => 1 / n); };
  /* Bobot menurut cara, dari return sebelum bulan i */
  function bobot(cara, R, i, manual) { const n = R.length; if (n === 1) return [1]; if (cara === 'manual') return rapikan(manual, n); if (cara === 'rata' || i < 2) return new Array(n).fill(1 / n); const C = kovarian(R, Math.max(0, i - LIHAT), i); return cara === 'risiko' ? setara(C) : minimum(C); }
  /* Nilai portofolio tiap akhir bulan sejak bulan a (indeks), awalnya 1 sebelum fee. Rebalancing tiap 12 bulan */
  function jalankan(R, cara, a, manual) {
    const N = R[0].length, V = [1]; let h = null; for (let i = a; i < N; i++) { if ((i - a) % 12 === 0) { const w = bobot(cara, R, i, manual), v = h ? jml(h) : 1; let f = 0; w.forEach((x, j) => { const d = x * v - (h ? h[j] : 0); f += d > 0 ? d * FEE.b : -d * FEE.s; }); h = w.map((x) => x * (v - f)); } h = h.map((x, j) => x * (1 + R[j][i])); V.push(jml(h)); } return V;
  }
  const indeks = (ix, a) => { const V = [1]; for (let i = a; i < ix.length; i++) V.push(V.at(-1) * (1 + ix[i])); return V; };
  function metrik(V, bebas = BEBAS.id) {
    const n = V.length - 1, r = V.slice(1).map((v, i) => v / V[i] - 1), mu = jml(r) / n, vol = Math.sqrt(jml(r.map((x) => (x - mu) ** 2)) / Math.max(1, n - 1)) * Math.sqrt(12), cagr = V[n] ** (12 / n) - 1; let puncak = 1, dd = 0, b12 = Infinity, a12 = -Infinity; const D = V.map((v) => { puncak = Math.max(puncak, v); dd = Math.min(dd, v / puncak - 1); return v / puncak - 1; }); for (let i = 12; i <= n; i++) { const x = V[i] / V[i - 12] - 1; b12 = Math.min(b12, x); a12 = Math.max(a12, x); }
    return { cagr, vol, dd, sharpe: vol > 0 ? (cagr - bebas) / vol : null, total: V[n] - 1, b12: ada(b12) ? b12 : null, a12: ada(a12) ? a12 : null, naik: r.filter((x) => x > 0).length / n, D };
  }
  // Selisih return bulanan terhadap pembanding: t di atas 2 baru disebut signifikan
  function selisih(V, B) { const d = V.slice(1).map((v, i) => v / V[i] - B[i + 1] / B[i]), n = d.length, mu = jml(d) / n, s = Math.sqrt(jml(d.map((x) => (x - mu) ** 2)) / Math.max(1, n - 1) / n); return s > 0 ? mu / s : 0; }
  /* Awal backtest: minimal 24 bulan untuk menghitung bobot pertama, dan minimal 12 bulan untuk diuji */
  const awal = (N, tahun) => { const a = Math.max(MINL, tahun ? N - tahun * 12 : 0); return N - a >= MINU ? a : null; };
  function uji(P, cara, { tahun = 0, manual, bebas } = {}) {
    const N = P.ix.length, a = awal(N, tahun); if (a == null || !P.R.length) return null; const V = jalankan(P.R, cara, a, manual), B = indeks(P.ix, a); return { a, b: P.b0 + a, V, B, m: metrik(V, bebas), mb: metrik(B, bebas) };
  }
  // Kontribusi risiko tiap saham dari 36 bulan terakhir, volatilitas portofolio, dan rata-rata volatilitas sahamnya
  function risiko(R, w) { const N = R[0].length, C = kovarian(R, Math.max(0, N - LIHAT), N), g = kali(C, w), v = jml(g.map((x, i) => x * w[i])), sd = C.map((r, i) => Math.sqrt(r[i] * 12)); let k = null; if (R.length > 1) { let mx = -2, s = 0, c = 0; for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) { const r = korelasi(R[a], R[b], Math.max(0, N - LIHAT), N); s += r; c++; if (r > mx) { mx = r; k = { a, b, r }; } } k.rata = s / c; } return { porsi: g.map((x, i) => (x * w[i]) / v), vol: Math.sqrt(v * 12), sd, rata: jml(sd.map((x, i) => x * w[i])), kor: k }; }
  function korelasi(x, y, i0, i1) { const n = i1 - i0; let a = 0, b = 0; for (let i = i0; i < i1; i++) { a += x[i]; b += y[i]; } a /= n; b /= n; let p = 0, q = 0, r = 0; for (let i = i0; i < i1; i++) { p += (x[i] - a) * (y[i] - b); q += (x[i] - a) ** 2; r += (y[i] - b) ** 2; } return q > 0 && r > 0 ? p / Math.sqrt(q * r) : 0; }
  /* Pembanding yang setara: saham dari pool dengan syarat riwayat yang sama dengan backtest (jendela ditambah 24 bulan untuk bobot pertama). Tanpa syarat itu saham yang baru IPO dan bertahan membuat pembandingnya terlalu tinggi.
     Hasil: { c: CAGR 500 portofolio acak equal weight terurut naik, v: volatilitasnya terurut naik, B: nilai rata-rata semua saham di pool, n: isi pool }. B dipakai untuk uji t: indeks berbobot market cap dan memuat saham yang sudah hilang, jadi hampir semua susunan equal weight tampak mengalahkannya */
  function acak(J, pool, n, bulan, kali_ = 500, benih = 7) {
    const S = pool.filter((k) => deretOk(J.d[k], J.e) && J.d[k][1].length >= bulan + MINL).map((k) => J.d[k][1].slice(-bulan).map((r) => (r == null ? 0 : r / 1000))); if (S.length < Math.max(30, n * 3)) return null; const B = [1]; for (let i = 0; i < bulan; i++) B.push(B[i] * (1 + jml(S.map((r) => r[i])) / S.length)); let x = benih; const r = () => (x = (x * 48271) % 2147483647) / 2147483647, o = [], vol = [];
    for (let z = 0; z < kali_; z++) { const p = new Set(); while (p.size < n) p.add(Math.floor(r() * S.length)); const V = jalankan([...p].map((i) => S[i]), 'rata', 0); const m = metrik(V); o.push(m.cagr); vol.push(m.vol); } const urut = (l) => l.sort((a, b) => a - b); return { c: urut(o), v: urut(vol), B, n: S.length };
  }
  const persentil = (l, v) => (l ? Math.round((l.filter((x) => x < v).length / l.length) * 100) : null);
  // Saham yang jarang bergerak: seperempat dari 36 bulan terakhir return-nya 0, jadi volatilitasnya tampak terlalu rendah
  const beku = (r) => { const l = r.slice(-LIHAT); return l.filter((x) => x === 0).length >= l.length / 4; };
  /* Modal ke lot: dibulatkan ke bawah, lalu sisa uang dipakai untuk saham yang paling jauh di bawah bobotnya. L: [{ w, p: harga per lembar dalam rupiah, lot: isi satu lot }] */
  function bagi(L, modal, fee = FEE.b) {
    const h = L.map((x) => x.p * x.lot * (1 + fee)), q = L.map((x, i) => (x.w > 0 ? Math.floor((x.w * modal) / h[i] + 1e-9) : 0)); let kas = modal - jml(q.map((n, i) => n * h[i]));
    for (let z = 0; z < 5000; z++) { let j = -1, m = 0; L.forEach((x, i) => { const kurang = x.w * modal - q[i] * h[i]; if (x.w > 0 && h[i] <= kas + 1e-6 && kurang >= h[i] * .5 && kurang / h[i] > m) { m = kurang / h[i]; j = i; } }); if (j < 0) break; q[j]++; kas -= h[j]; }
    const nilai = q.map((n, i) => n * L[i].p * L[i].lot), tot = jml(nilai); return { q, nilai, kas, bobot: nilai.map((x) => (tot ? x / tot : 0)), nol: L.filter((x, i) => x.w > 0 && !q[i]).length, min: Math.max(0, ...L.map((x, i) => (x.w > 0 ? h[i] / x.w : 0))) };
  }
  return { MAKS, LIHAT, MINL, MINU, FEE, BEBAS, CARA, utuh, siapkan, kovarian, ragam, setara, minimum, proyeksi, batasBobot, bobot, jalankan, indeks, metrik, selisih, uji, risiko, korelasi, acak, persentil, beku, bagi };
});
