// Nasib satu saran beli, dihitung dengan aturan yang sama di uji masa lalu (uji.cjs) dan catatan harian (catat.cjs).
// Beli mulai hari bursa berikutnya, hanya di dalam area beli, paling lama menunggu 5 hari. Jual saat harga menyentuh target,
// setelah harga PENUTUPAN di bawah batas rugi (dijual di harga buka hari berikutnya, karena penutupan baru diketahui sesudah bursa tutup),
// atau setelah 20 hari bursa. Hasil sudah dipotong biaya beli dan jual.
const BELI = 1.0015, JUAL = 0.9975, ok = Number.isFinite;
exports.BELI = BELI; exports.JUAL = JUAL; exports.TAHAN = 20; exports.ANTRE = 5;
// b: {o,h,l,c,[v]}; mulai: indeks hari pertama SESUDAH saran; p: {lo,hi,cut,t1}
// hasil: 'target' | 'rugi' | 'habis' | 'jalan' (sudah terbeli, belum selesai) | 'tunggu' (belum terbeli) | 'lewat' (tidak pernah terbeli)
// tunda: true berarti sudah kena batas rugi tetapi harga jualnya (buka besok) belum ada
exports.nasib = (b, mulai, p, { tahan = exports.TAHAN, antre = exports.ANTRE } = {}) => {
  const n = b.c.length, ada = (q) => ok(b.o[q]) && ok(b.h[q]) && ok(b.l[q]) && ok(b.c[q]) && !(b.v && b.v[q] === 0); // hari bolong atau tanpa transaksi dilewati
  let beli = NaN, j = -1, turun = false, lihat = 0;
  for (let q = Math.max(0, mulai); q < n && lihat < antre; q++) {
    if (!ada(q)) continue; lihat++; const o = b.o[q];
    if (o < p.cut) return { hasil: 'lewat' }; // dibuka di bawah batas rugi: rencananya sudah batal
    if (o >= p.lo && o <= p.hi) beli = o; else if (o > p.hi && b.l[q] <= p.hi) { beli = p.hi; turun = true; } else if (o < p.lo && b.h[q] >= p.lo) beli = p.lo;
    if (ok(beli)) { j = q; break; }
  }
  if (j < 0) return lihat < antre ? { hasil: 'tunggu' } : { hasil: 'lewat' };
  const jadi = (hasil, k, x, hari) => ({ hasil, j, k, beli, akhir: x, hari, pct: ((x * JUAL) / (beli * BELI) - 1) * 100 });
  let hari = 0, k = j, akhir = j;
  for (; k < n; k++) {
    if (!ada(k)) continue; hari++; akhir = k;
    // Kalau belinya saat harga turun ke area, puncak hari itu mungkin terjadi sebelum beli, jadi tidak dihitung
    if (b.h[k] >= p.t1 && !(k === j && turun)) return jadi('target', k, k > j ? Math.max(b.o[k], p.t1) : p.t1, hari);
    if (b.c[k] < p.cut) { for (let q = k + 1; q < n; q++) if (ada(q)) return jadi('rugi', q, b.o[q], hari); return Object.assign(jadi('rugi', k, b.c[k], hari), { tunda: true }); }
    if (hari >= tahan) return jadi('habis', k, b.c[k], hari);
  }
  return jadi('jalan', akhir, b.c[akhir], hari);
};
