/* Fase harga dan metrik risiko untuk tab Bagger dan halaman saham. Dipakai HP dan pipeline. Hanya closing dan volume, jadi rumusnya sama di backtest dan di layar */
'use strict';
const RISIKOH = (() => {
  // Urutan mengikat data/risiko.json
  const FASE = [['netral', 'Netral', 'Belum ada tren yang jelas'], ['uptrend', 'Confirmed Uptrend', 'Harga > MA50 > MA200, MA200 naik, maks. 25% di bawah 52W high'], ['extended', 'Extended', 'Uptrend yang sudah naik 100% dalam 6 bulan atau 60% di atas MA200'], ['akum', 'Early Accumulation', 'Turun min. 30% dari 52W high, tanpa low baru 20 hari, kembali di atas MA50 dengan volume beli dominan'], ['bottom', 'Bottoming', 'Turun min. 30% dari 52W high, tanpa low baru 20 hari, belum ada konfirmasi volume'], ['down', 'Downtrend', 'Turun min. 30% dari 52W high dan masih membuat low baru']];
  const NO = Object.fromEntries(FASE.map((x, i) => [x[0], i])), rata = (c, i, n) => { let s = 0; for (let j = i - n + 1; j <= i; j++) s += c[j]; return s / n; };
  /* Ukuran satu saham di hari i: { high, low: jarak % dari 52W high dan low, lama: hari sejak low terakhir, vol: volatilitas 60 hari disetahunkan %, r20 %, nol: hari tanpa transaksi dalam 60 hari } */
  function ukur(c, v, i) {
    if (i < 249) return null; let hi = -Infinity, lo = Infinity, il = i; for (let j = i - 249; j <= i; j++) { if (c[j] > hi) hi = c[j]; if (c[j] <= lo) { lo = c[j]; il = j; } } let s = 0, nol = 0; for (let j = i - 59; j <= i; j++) { s += (c[j] / c[j - 1] - 1) ** 2; if (!(v[j] > 0)) nol++; }
    return { high: (c[i] / hi - 1) * 100, low: (c[i] / lo - 1) * 100, lama: i - il, vol: Math.sqrt((s / 60) * 245) * 100, r20: (c[i] / c[i - 20] - 1) * 100, nol };
  }
  function fase(c, v, i, u = ukur(c, v, i)) {
    if (!u) return -1; const m50 = rata(c, i, 50), m200 = rata(c, i, 200), lalu = rata(c, i - 20, 200);
    if (c[i] > m50 && m50 > m200 && m200 > lalu && u.high >= -25) return c[i] > 1.6 * m200 || c[i] / c[i - 120] > 2 ? NO.extended : NO.uptrend;
    if (u.high > -30) return NO.netral; if (u.lama < 20) return NO.down;
    let beli = 0, total = 0, n20 = 0, n120 = 0; for (let j = i - 119; j <= i; j++) { const x = c[j] * v[j] || 0; n120 += x; if (j > i - 20) n20 += x; if (j > i - 40 && c[j] !== c[j - 1]) { total += x; if (c[j] > c[j - 1]) beli += x; } }
    return c[i] > m50 && beli > .55 * total && n20 / 20 > 1.2 * (n120 / 120) ? NO.akum : NO.bottom;
  }
  // Frekuensi berhenti diperdagangkan sedikitnya sehari dalam 20 hari bursa berikutnya, menurut return 20 hari. T: [[batas bawah %, kejadian, %]]
  const suspensi = (T, r20) => { let i = T.length - 1; while (i > 0 && r20 < T[i][0]) i--; return T[i] || null; };
  // Closing di batas auto rejection dalam n hari terakhir. batas(p) memberi { ara, arb }
  function kunci(c, v, batas, n = 20) { let a = 0, b = 0; for (let i = Math.max(1, c.length - n); i < c.length; i++) { if (!(v[i] > 0)) continue; const x = batas(Math.round(c[i - 1])); if (!x) continue; if (c[i] >= x.ara) a++; else if (c[i] <= x.arb) b++; } return [a, b]; }
  const angka = (l, n) => Array.isArray(l) && l.length === n && l.every(Number.isFinite), ISI = 9;
  const utuhUji = (u) => !!u && angka(u.semua, 5) && Array.isArray(u.fase) && u.fase.length === FASE.length && u.fase.every((x) => Number.isFinite(x.n) && angka(x.a, 5) && angka(x.s, 4) && angka(x.t, 4)) && Array.isArray(u.sus) && u.sus.length > 3 && u.sus.every((x) => angka(x, 3)) && u.dasar > 0;
  // d: { KODE: [fase, high, low, lama, vol, r20, nol, ARA, ARB] }; ff: { KODE: free float % } hanya untuk yang di bawah 15%
  const utuh = (j) => !!j && j.v === 1 && !!j.d && Object.keys(j.d).length >= 50 && Object.values(j.d).every((x) => angka(x, ISI) && FASE[x[0]]) && !!j.ff && /^\d{4}-\d\d-\d\d$/.test(j.ffT) && utuhUji(j.u);
  return { FASE, NO, ukur, fase, suspensi, kunci, utuh, utuhUji };
})();
if (typeof module !== 'undefined') module.exports = RISIKOH;
