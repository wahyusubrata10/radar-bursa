/* Hitungan layar Earnings: pertumbuhan laba per emiten, sebaran, dan per sektor. Dari data/laba.json (pipeline/keuangan.cjs). Tanpa layar, supaya bisa diuji.
   Baris berkas: [akhir kuartal, revenue, revenue setahun lalu, laba, laba setahun lalu, akhir 12 bulan, revenue 12 bulan, revenue tahun buku sebelumnya, laba 12 bulan, laba tahun buku sebelumnya, rekor] dalam juta */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.LABAH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, utuh = (b) => Array.isArray(b) && b.length === 11 && [0, 5].every((i) => b[i] === null || /^\d{4}-\d\d-\d\d$/.test(b[i])), tengah = (l) => { const a = [...l].sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
  // Persentase hanya dari dasar positif. Dari rugi ke laba atau sebaliknya tidak punya persentase yang bermakna
  const ubah = (a, b) => (ada(a) && ada(b) && b > 0 ? (a / b - 1) * 100 : null);
  // Laba dasar minimum supaya pertumbuhan tidak hanya karena angkanya kecil: Rp10 miliar per kuartal, US$50 juta. 12 bulan: empat kalinya
  const DASAR = { id: 1e4, us: 50 };
  /* s: { s, mk, sec, ... }; dasar: 'q' kuartal terhadap kuartal sama tahun lalu, 't' 12 bulan terhadap tahun buku sebelumnya */
  function baris(d, saham, mk, dasar) {
    const o = dasar === 'q' ? 0 : 5, l = []; for (const s of saham) { const b = s.mk === mk && d[s.s]; if (!b || !b[o] || !ada(b[o + 3]) || !ada(b[o + 4])) continue; const [t, r, r0, n, n0] = b.slice(o, o + 5); l.push({ s, t, r, r0, n, n0, g: ubah(n, n0), gr: ubah(r, r0), nm: r > 0 ? (n / r) * 100 : null, nm0: r0 > 0 ? (n0 / r0) * 100 : null, st: n < 0 ? 'rugi' : n0 <= 0 ? 'balik' : n >= n0 ? 'naik' : 'turun', rekor: !!b[10] }); } return l;
  }
  // Periode yang paling banyak dilaporkan; emiten dengan periode lain ditandai di barisnya
  const periode = (l) => { const c = {}; for (const x of l) c[x.t] = (c[x.t] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a] || (a < b ? 1 : -1))[0] || null; };
  function ringkas(l) {
    const n = l.length, c = (k) => l.filter((x) => k.includes(x.st)).length, a = l.reduce((z, x) => z + x.n, 0), b = l.reduce((z, x) => z + x.n0, 0); return { n, naik: c(['naik', 'balik']), turun: c(['turun']), rugi: c(['rugi']), total: a, lalu: b, g: ubah(a, b), med: tengah(l.filter((x) => x.g != null).map((x) => x.g)) };
  }
  const sektor = (l) => { const g = {}; for (const x of l) (g[x.s.sec] ??= []).push(x); return Object.entries(g).map(([n, y]) => ({ ...ringkas(y), n, jml: y.length })).map((x) => ({ ...x, pn: (x.naik / x.jml) * 100 })).sort((a, b) => b.pn - a.pn || b.jml - a.jml); };
  const JENIS = { tumbuh: ['Growth tertinggi', 'Laba pembanding min. %'], susut: ['Penurunan terbesar', 'Laba pembanding min. %'], balik: ['Turnaround', 'Dari rugi menjadi laba'], rekor: ['Rekor laba', 'Laba 12 bulan di atas semua laba tahunan yang tersedia'], besar: ['Laba terbesar', ''], rugi: ['Rugi terbesar', ''], milik: ['Portofolio & watchlist', ''] };
  function pilih(l, jenis, mk, dasar, milik = new Set()) {
    const min = DASAR[mk] * (dasar === 'q' ? 1 : 4), g = (a, b) => b.g - a.g, n = (a, b) => b.n - a.n;
    return jenis === 'tumbuh' ? l.filter((x) => x.n0 >= min && x.g > 0).sort(g) : jenis === 'susut' ? l.filter((x) => x.n0 >= min && x.g < 0).sort((a, b) => a.g - b.g) : jenis === 'balik' ? l.filter((x) => x.st === 'balik').sort(n) : jenis === 'rekor' ? l.filter((x) => x.rekor).sort(n) : jenis === 'rugi' ? l.filter((x) => x.n < 0).sort((a, b) => a.n - b.n) : (jenis === 'milik' ? l.filter((x) => milik.has(x.s.s)) : [...l]).sort(n);
  }
  return { utuh, baris, periode, ringkas, sektor, pilih, JENIS, DASAR };
});
