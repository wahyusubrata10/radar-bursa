/* Hitungan seasonality: return per bulan kalender, median, persen bulan naik, dan uji apakah bulan terbaik bertahan. Tanpa DOM, dipakai pipeline/musim.cjs, layar, dan uji.
   Bulan ditulis sebagai satu angka b = tahun x 12 + bulan (0-11). r: return dalam persen, null bila tidak ada */
'use strict';
const MUSIMH = (() => {
  const MIN = 5, ada = Number.isFinite, NAMA = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const bulanDari = (tgl) => +tgl.slice(0, 4) * 12 + +tgl.slice(5, 7) - 1;
  const tengah = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  // Berkas per saham: b0 bulan pertama, r return x 10 dibulatkan
  const kemas = (peta) => { const k = [...peta.keys()].sort((a, b) => a - b); if (!k.length) return null; const r = []; for (let b = k[0]; b <= k[k.length - 1]; b++) { const x = peta.get(b); r.push(ada(x) ? Math.round(x * 10) : null); } return { b0: k[0], r }; };
  const utuh = (j) => !!j && j.v === 1 && Number.isInteger(j.b0) && Array.isArray(j.r) && j.r.length > 0 && j.r.length < 400 && j.r.every((x) => x === null || ada(x)) && (!j.u || ['n', 'lebih', 'menang', 'p'].every((k) => ada(j.u[k])));
  // Bulan yang belum selesai dihitung dari harga terkini terhadap closing bulan lalu. Hanya bila bulannya tepat sesudah bulan terakhir di berkas,
  // dan tidak ada stock split di bulan itu (closing lama belum tentu sudah disesuaikan)
  const berjalan = (j, p, tgl, pecah) => { const b = bulanDari(tgl); return !(pecah || []).some(([d]) => bulanDari(d) >= b) && j.pc > 0 && p > 0 && b === j.b0 + j.r.length ? { b, r: (p / j.pc - 1) * 100 } : null; };
  // Tabel tahun x bulan, tahun terbaru di atas
  const tabel = (j, kini) => { const o = new Map(), taruh = (b, r, jalan) => { const t = Math.floor(b / 12); if (!o.has(t)) o.set(t, { t, m: Array(12).fill(null), jalan: -1 }); const x = o.get(t); x.m[b % 12] = r; if (jalan) x.jalan = b % 12; }; j.r.forEach((x, i) => { if (x != null) taruh(j.b0 + i, x / 10); }); if (kini) taruh(kini.b, kini.r, true); return [...o.values()].sort((a, b) => b.t - a.t); };
  // Statistik per bulan, hanya dari bulan yang sudah selesai. cukup: tiap bulan punya minimal lima tahun data
  const statistik = (j) => { const g = Array.from({ length: 12 }, () => []); j.r.forEach((x, i) => { if (x != null) g[(j.b0 + i) % 12].push(x / 10); }); const n = Math.min(...g.map((a) => a.length)); return { n, cukup: n >= MIN, bulan: g.map((a, m) => ({ m, n: a.length, med: tengah(a), naik: a.length ? (100 * a.filter((x) => x > 0).length) / a.length : null })) }; };

  /* Uji: bulan kalender dengan rata-rata tertinggi di paruh pertama, lalu dilihat lagi di paruh kedua. semua: daftar Map(b -> return).
     lebih: rata-rata return bulan itu di paruh kedua dikurangi rata-rata bulan lain di saham dan paruh yang sama.
     Peluang kebetulan (p) dari acak: label bulan di paruh kedua ditukar bersama untuk semua saham, supaya hubungan antar saham tidak hilang */
  const acak = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rata = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  function uji(semua, { min = 5, ulang = 2000, benih = 7 } = {}) {
    const L = []; for (const p of semua) {
      const th = new Map(); for (const [b, r] of p) { const t = Math.floor(b / 12); if (!th.has(t)) th.set(t, Array(12).fill(null)); th.get(t)[b % 12] = r; }
      const lengkap = [...th].filter(([, m]) => m.every((x) => x != null)).sort((a, b) => a[0] - b[0]); if (lengkap.length < 2 * min) continue;
      const h = Math.floor(lengkap.length / 2), A = lengkap.slice(0, h), a = Array.from({ length: 12 }, (_, m) => rata(A.map(([, x]) => x[m]))); L.push({ k: a.indexOf(Math.max(...a)), B: lengkap.slice(h) });
    }
    if (!L.length) return null; const thB = [...new Set(L.flatMap((x) => x.B.map(([t]) => t)))];
    const nilai = (tukar) => { let lebih = 0, menang = 0, puncak = 0; for (const { k, B } of L) { const b = Array(12).fill(0); for (const [t, m] of B) { const q = tukar && tukar.get(t); for (let i = 0; i < 12; i++) b[i] += m[q ? q[i] : i]; } for (let i = 0; i < 12; i++) b[i] /= B.length; const lain = (b.reduce((x, y) => x + y, 0) - b[k]) / 11; lebih += b[k] - lain; if (b[k] > lain) menang++; if (b.every((x, i) => i === k || x < b[k])) puncak++; } return { lebih: lebih / L.length, menang: (100 * menang) / L.length, puncak: (100 * puncak) / L.length }; };
    const z = nilai(null), rnd = acak(benih); let sama = 0; for (let u = 0; u < ulang; u++) { const m = new Map(thB.map((t) => { const q = [...Array(12).keys()]; for (let i = 11; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } return [t, q]; })); if (nilai(m).lebih >= z.lebih) sama++; }
    const b2 = (x) => Math.round(x * 100) / 100; return { n: L.length, lebih: b2(z.lebih), menang: Math.round(z.menang), puncak: Math.round(z.puncak), p: ulang ? b2((sama + 1) / (ulang + 1)) : null };
  }
  return { MIN, NAMA, bulanDari, tengah, kemas, utuh, berjalan, tabel, statistik, uji };
})();
if (typeof module !== 'undefined') module.exports = MUSIMH;
