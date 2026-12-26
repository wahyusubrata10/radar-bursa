/* Kejadian di grafik: dividen, stock split, berita, dan transaksi sendiri dipasang ke lilinnya. Tanpa layar, supaya bisa diuji */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.ACARAH = m; })(this, () => {
  'use strict';
  const HARI = 864e5, hariKe = (tgl) => Math.round(Date.parse(tgl) / HARI), WIB = 7 * 36e5, URUT = 'BJDSN';
  /* o: { dv: [[tgl, nilai]], pecah: [[tgl, kali]], kabar: [{ d: ms, t }], tx: [{ a, t: tgl atau ms, q, h }] }. Hasil: [{ j, t: hari, ... }] terurut. j: D dividen, S split, N berita, B beli, J jual */
  function susun(o) {
    const l = []; for (const [t, v] of o.dv || []) if (v > 0) l.push({ j: 'D', t: hariKe(t), v }); for (const [t, v] of o.pecah || []) if (v > 0 && v !== 1) l.push({ j: 'S', t: hariKe(t), v });
    for (const x of o.kabar || []) l.push({ j: 'N', t: Math.floor((x.d + WIB) / HARI), k: x }); for (const x of o.tx || []) l.push({ j: x.a === 'beli' ? 'B' : 'J', t: typeof x.t === 'number' ? Math.floor((x.t + WIB) / HARI) : hariKe(x.t), q: x.q, h: x.h });
    return l.filter((x) => Number.isFinite(x.t)).sort((a, b) => a.t - b.t || URUT.indexOf(a.j) - URUT.indexOf(b.j));
  }
  /* Lilin tempat kejadian itu: hari bursa pertama sesudahnya, sama untuk 1D, 1W, dan 1M karena tanggal lilin adalah hari terakhirnya. Sebelum data pertama atau sesudah data terakhir tidak dipasang, kecuali berita dan transaksi akhir pekan */
  function pasang(T, l, lebar = 1) {
    const o = new Map(), n = T.length - 1; if (n < 0) return o;
    for (const x of l) { if (x.t < T[0] - lebar + 1) continue; let i = 0, j = n; if (x.t > T[n]) { if ('DS'.includes(x.j) || x.t > T[n] + 4) continue; i = n; } else while (i < j) { const m = (i + j) >> 1; if (T[m] >= x.t) j = m; else i = m + 1; } o.has(i) ? o.get(i).push(x) : o.set(i, [x]); }
    return o;
  }
  // Tanda yang akan bertumpuk di layar digabung. l: [[indeks, [kejadian]]] terurut, X: letak indeks, jarak: lebar satu tanda
  function gabung(l, X, jarak) { const o = []; for (const [i, a] of l) { const x = X(i), k = o.at(-1); if (k && x - k.x1 < jarak) { k.isi.push(...a); k.x1 = x; k.x = (k.x0 + x) / 2; } else o.push({ x0: x, x1: x, x, isi: [...a] }); } return o; }
  const huruf = (isi) => (new Set(isi.map((x) => x.j)).size === 1 && (isi.length === 1 || isi[0].j !== 'N') ? isi[0].j : String(isi.length));
  return { susun, pasang, gabung, huruf, hariKe };
});
