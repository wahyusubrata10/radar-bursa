/* Dividend screener: dividen per tahun kalender, konsistensi, pertumbuhan, dan perkiraan ex-date. Tanpa layar, dipakai pipeline/yield.cjs dan yield.js */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.YIELDH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, HARI = 864e5, PENUH = 4, iso = (t) => new Date(t).toISOString().slice(0, 10);
  // dv: [[ex-date, per lembar]]. Jumlah per tahun kalender, PENUH tahun yang sudah selesai lalu tahun berjalan. awal: tanggal data pertama; tahun yang datanya tidak utuh null
  function tahunan(dv, hari, awal) { const y = +hari.slice(0, 4), o = []; for (let k = y - PENUH; k <= y; k++) o.push(awal && awal > `${k}-01-15` ? null : +dv.filter(([d]) => +d.slice(0, 4) === k && d <= hari).reduce((a, x) => a + x[1], 0).toPrecision(5)); return o; }
  // Berapa dari tahun yang sudah selesai dan datanya ada yang membagikan dividen: [dibayar, jumlah tahun]
  const rutin = (th) => { const l = th.slice(0, PENUH).filter((x) => x !== null); return [l.filter((x) => x > 0).length, l.length]; };
  // DPS yang pernah turun lebih dari separuh atau naik lebih dari tiga kali dalam setahun: growth dari dua ujungnya tidak berarti
  const goyah = (th) => { const l = th.slice(0, PENUH).filter((x) => x !== null); return l.some((x, i) => i && l[i - 1] > 0 && (x < l[i - 1] / 2 || x > l[i - 1] * 3)); };
  // Pertumbuhan per tahun dari tahun penuh pertama ke tahun penuh terakhir, persen. Butuh minimal tiga tahun berturut-turut yang dibayar
  function tumbuh(th) { const l = th.slice(0, PENUH), i = l.findIndex((x) => x !== null), a = l.slice(i); if (i < 0 || a.length < 3 || a.some((x) => !(x > 0)) || goyah(th)) return null; return ((a.at(-1) / a[0]) ** (1 / (a.length - 1)) - 1) * 100; }
  // DPS lebih tinggi dari tahun sebelumnya di setiap tahun yang sudah selesai, dan keempatnya ada datanya
  const naik = (th) => th.slice(0, PENUH).every((x, i) => x > 0 && (!i || x > th[i - 1]));
  // Perkiraan ex-date berikutnya: pembayaran 12 bulan terakhir ditambah 52 minggu, yang paling dekat. [tanggal, per lembar] atau null
  function berikut(dv, hari) { const t = Date.parse(hari), l = dv.filter(([d]) => t - Date.parse(d) <= 364 * HARI && d <= hari).map(([d, a]) => [iso(Date.parse(d) + 364 * HARI), a]).filter(([d]) => d >= hari).sort((a, b) => (a[0] < b[0] ? -1 : 1)); return l[0] || null; }
  const utuh = (x) => Array.isArray(x) && Array.isArray(x[0]) && x[0].length === PENUH + 1 && x[0].every((v) => v === null || (ada(v) && v >= 0)) && (x[1] === null || (typeof x[1] === 'string' && /^\d{4}-\d\d-\d\d$/.test(x[1]) && x[2] > 0));
  return { PENUH, tahunan, rutin, goyah, tumbuh, naik, berikut, utuh };
});
