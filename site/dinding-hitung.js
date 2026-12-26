/* Chart Wall: hitungan tanpa layar. Closing mingguan dari data/minggu.json (BEI) atau data/mingguus.json (AS), satu berkas untuk semua emiten.
   Berkas: { t: [hari terakhir tiap minggu], d: { KODE: [minggu pertama, harga, selisih, ...] }, ix: deret indeks acuan dengan bentuk yang sama } */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.DINDINGH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, MASA = { q: ['3 bln', 13], h: ['6 bln', 26], y: ['1 thn', 52], yy: ['2 thn', 104] }, MIN = 5;
  const deretOk = (x, n) => Array.isArray(x) && x.length > 1 && x.length - 1 + x[0] <= n && x.every(ada) && x[0] >= 0;
  const utuh = (j) => !!j && Array.isArray(j.t) && j.t.length > 10 && j.t.every(ada) && !!j.d && typeof j.d === 'object';
  // Deret sejajar dengan t; null sebelum tercatat
  function urai(x, n) { if (!deretOk(x, n)) return null; const o = new Array(n).fill(null); let v = 0; for (let i = 1; i < x.length; i++) { v += x[i]; if (x[0] + i - 1 < n) o[x[0] + i - 1] = v > 0 ? v : null; } return o; }
  /* Satu kartu: harga dan indeks mulai dari titik yang sama (1), sepanjang masa yang dipilih. Harga terakhir memakai harga sekarang.
     Hasil: { v: [rasio saham], b: [rasio indeks] | null, r: return %, x: return indeks %, n: minggu yang benar-benar ada, penuh: riwayatnya mencakup seluruh masa } */
  function kartu(j, kode, masa, kini, kiniIx) {
    const n = j.t.length, a = urai(j.d[kode], n); if (!a) return null; const w = MASA[masa][1], m0 = Math.max(0, n - 1 - w); let i0 = m0; while (i0 < n && a[i0] == null) i0++; if (n - i0 < MIN) return null;
    if (kini > 0) a[n - 1] = kini; const v = a.slice(i0).map((p) => (p == null ? null : p / a[i0])); let g = 1; for (let i = 0; i < v.length; i++) { if (v[i] == null) v[i] = g; else g = v[i]; }
    let b = urai(j.ix, n); if (b) { if (kiniIx > 0) b[n - 1] = kiniIx; const d = b[i0]; b = d ? b.slice(i0).map((p) => (p == null ? null : p / d)) : null; if (b && b.some((p) => p == null)) b = null; }
    return { v, b, r: (v[v.length - 1] - 1) * 100, x: b ? (b[b.length - 1] - 1) * 100 : null, n: v.length - 1, penuh: i0 === m0 };
  }
  // Jalur SVG di kotak W x H. Saham dan indeks memakai skala yang sama, minimal 10% supaya gerak kecil tidak tampak besar
  function gambar(k, W, H, ruang = 3) {
    const l = [...k.v, ...(k.b || [])], lo0 = Math.min(...l), hi0 = Math.max(...l), t = (lo0 + hi0) / 2, h = Math.max((hi0 - lo0) / 2, t * .05), y = (v) => +(ruang + (1 - (v - t + h) / (2 * h)) * (H - 2 * ruang)).toFixed(1), x = (i) => +((i / (k.v.length - 1)) * W).toFixed(1), jalur = (a) => a.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
    return { v: jalur(k.v), b: k.b ? jalur(k.b) : '', nol: y(1) };
  }
  // Rekap semua kartu: berapa yang naik, berapa yang mengungguli indeks
  const rekap = (l) => ({ n: l.length, naik: l.filter((k) => k.r > 0).length, ix: l.filter((k) => k.x != null).length, unggul: l.filter((k) => k.x != null && k.r > k.x).length });
  return { MASA, MIN, utuh, urai, kartu, gambar, rekap };
});
