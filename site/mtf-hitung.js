/* Rating teknikal di tiga timeframe. Dipakai bersama oleh halaman saham, pipeline, dan tes, jadi angkanya sama. Rating -2 sampai 2 dari TK.rating; null bila riwayatnya belum cukup */
'use strict';
const MTFH = (() => {
  const T = typeof TK !== 'undefined' ? TK : require('./teknikal.js'), TF = ['D', 'W', 'M'];
  // [nama, arah, keterangan]
  const JENIS = {
    mtn: ['Aligned bullish', 1, 'Rating bullish di 1D, 1W, dan 1M'],
    mtt: ['Aligned bearish', -1, 'Rating bearish di 1D, 1W, dan 1M'],
    mtp: ['Pullback', 1, '1D bearish, 1W dan 1M masih bullish'],
    mtr: ['Rebound', -1, '1D bullish, 1W dan 1M masih bearish'],
  }, KUNCI = Object.keys(JENIS);
  const kunci = (x) => { if (!x || x.some((v) => v == null || !v)) return ''; const [d, w, m] = x.map(Math.sign); return w !== m ? '' : d === w ? (d > 0 ? 'mtn' : 'mtt') : w > 0 ? 'mtp' : 'mtr'; };
  // Riwayat lima tahun disambung di depan riwayat dua tahun, yang lebih segar. Harga yang tidak bertemu di sambungannya tidak dipaksakan
  function sambung(h, l) {
    const k = h.q / l.q, n = l.t.findIndex((t) => t >= h.t[0]), pas = n < 0 ? 0 : n, o = { ...h }; if (n >= 0 && Math.abs((l.c[n] * k) / h.c[l.t[n] === h.t[0] ? 0 : 1] - 1) > .1) return o;
    for (const f of ['t', 'o', 'h', 'l', 'c', 'vol']) o[f] = [...l[f].slice(0, pas).map((x) => ('ohlc'.includes(f) ? x * k : x)), ...h[f]]; return o;
  }
  // Riwayat dua tahun yang terisi penuh, jadi riwayat lima tahunnya mestinya ada. Diukur dengan tanggal: dua tahun di BEI hanya sekitar 476 candle, di Amerika 501
  const penuh = (h) => h.t.at(-1) - h.t[0] >= 700;
  // Bacaan semua indikator per timeframe. h: riwayat dua tahun; p: riwayat yang sudah disambung; sb: candle terakhir belum bervolume penuh
  const tiga = (h, p, sb) => Object.fromEntries(TF.map((k) => [k, T.baca(k === 'D' ? h : T.lipat(p, k), undefined, undefined, sb ? (k === 'D' ? +h.open || 0 : 1) : 0)]));
  const nilai = (h, l, sb) => { const b = tiga(h, l ? sambung(h, l) : h, sb); return TF.map((k) => T.rating(b[k])); };
  /* Untuk rekam jejak: dinilai di hari bursa terakhir tiap minggu, hanya dengan candle yang sudah selesai (bulan yang belum tutup memakai bulan sebelumnya).
     Yang dicatat minggu pertama kondisinya terpenuhi */
  function kejadian(d) {
    const o = Object.fromEntries(KUNCI.map((k) => [k, []])), akhir = (p) => { const i = []; let j = 0; for (const t of p.t) { while (j < d.t.length && d.t[j] < t) j++; i.push(j); } return i; };
    const W = T.lipat(d, 'W'), M = T.lipat(d, 'M'), rd = T.deret(d), rw = T.deret(W), rm = T.deret(M), iw = akhir(W), im = akhir(M), R = (x, i, r) => T.rating(T.baca(x, i, r)); let m = -1, lalu = null;
    for (let w = 0; w < iw.length - 1; w++) { const i = iw[w]; while (m + 1 < im.length - 1 && im[m + 1] <= i) m++; if (m < 0) continue; const k = kunci([R(d, i, rd), R(W, w, rw), R(M, m, rm)]); if (k && lalu !== null && k !== lalu) o[k].push(i); lalu = k; }
    return o;
  }
  const utuh = (x) => Array.isArray(x) && x.length === 3 && x.every((v) => v === null || (Number.isInteger(v) && Math.abs(v) <= 2)) && x.some((v) => v !== null);
  return { JENIS, KUNCI, TF, kunci, penuh, sambung, tiga, nilai, kejadian, utuh };
})();
if (typeof module !== 'undefined') module.exports = MTFH;
