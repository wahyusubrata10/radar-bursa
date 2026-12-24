/* Hitungan mesin waktu pasar: return mingguan, RRG, dan penempatan label. Tanpa DOM, dipakai pipeline/putar.cjs, layar, dan uji. */
'use strict';
const PUTARH = (() => {
  const N = 14, EKOR = 8, SKALA = 1e4; // jendela z-score dan panjang ekor, dalam minggu
  // Harga dikirim sebagai selisih ln x 10.000 tiap minggu. Yang dibulatkan harga kumulatifnya, jadi galatnya tidak menumpuk
  const kemas = (l) => { const a = l.findIndex((x) => x != null); if (a < 0) return null; const o = [a]; let p = Math.round(l[a] * SKALA); for (let i = a + 1; i < l.length; i++) { const q = l[i] == null ? p : Math.round(l[i] * SKALA); o.push(q - p); p = q; } return o; };
  const urai = (k, n) => { const o = new Array(n).fill(null); if (!Array.isArray(k) || !k.length) return o; let p = 0; o[k[0]] = 0; for (let i = 1; i < k.length && k[0] + i < n; i++) { p += k[i]; o[k[0] + i] = p / SKALA; } return o; };
  const tanggal = (t0, dt) => { const o = [t0]; for (const x of dt) o.push(o[o.length - 1] + x); return o; };
  // Return n minggu sampai minggu ke-i, dalam persen. Kosong bila sahamnya belum tercatat
  const ubah = (l, i, n) => { const a = l && l[i - n], b = l && l[i]; return a == null || b == null ? null : (Math.exp(b - a) - 1) * 100; };
  // Skor-z titik terakhir terhadap w titik terakhir (simpangan baku sampel)
  const skorZ = (l, i, w) => { if (i < w - 1) return null; let m = 0; for (let j = i - w + 1; j <= i; j++) { if (l[j] == null) return null; m += l[j]; } m /= w; let s = 0; for (let j = i - w + 1; j <= i; j++) s += (l[j] - m) ** 2; return (l[i] - m) / Math.max(Math.sqrt(s / (w - 1)), 1e-4); };
  // RS = ln(harga / acuan). RS-Ratio = 100 + z(RS), RS-Momentum = 100 + z(RS-Ratio)
  const rrg = (l, acuan, w = N) => { const rs = l.map((x, i) => (x == null || acuan[i] == null ? null : x - acuan[i])), z = rs.map((_, i) => skorZ(rs, i, w)), m = z.map((_, i) => skorZ(z, i, w)); return { x: z.map((v) => (v == null ? null : 100 + v)), y: m.map((v) => (v == null ? null : 100 + v)) }; };
  const kuadran = (x, y) => (x == null || y == null ? '' : x >= 100 ? (y >= 100 ? 'leading' : 'weakening') : y >= 100 ? 'improving' : 'lagging');
  // Letak di antara dua minggu, supaya titik meluncur lurus di sepanjang garis ekornya
  const letak = (r, p) => { const i = Math.min(r.x.length - 1, Math.floor(p)), f = p - i, a = r.x[i], b = r.y[i]; if (a == null || b == null) return null; if (!f || r.x[i + 1] == null || r.y[i + 1] == null) return [a, b]; return [a + (r.x[i + 1] - a) * f, b + (r.y[i + 1] - b) * f]; };
  // Ekor: simpul tiap minggu dari p - n sampai p, yang tertua dulu
  const ekor = (r, p, n = EKOR) => { const o = [], a = Math.max(0, p - n), t = letak(r, a); if (t) o.push([...t, a]); for (let i = Math.floor(a) + 1; i < p; i++) if (r.x[i] != null && r.y[i] != null) o.push([r.x[i], r.y[i], i]); const z = letak(r, p); if (z) o.push([...z, p]); return o; };
  /* Label tanpa tabrakan. T: [{ x, y, w, h, j: jari-jari titik, k: calon terakhir }] urut yang terpenting dulu, B: batas [kiri, atas, kanan, bawah].
     Tiap label mencoba 8 arah pada 3 jarak; yang lama dipertahankan selama masih muat, supaya label tidak melompat saat waktu digeser.
     Yang tidak muat di mana pun dikembalikan tanpa tempat (k: -1), bukan ditumpuk */
  const ARAH = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]], JAUH = [5, 15, 28];
  const label = (T, B, larang = []) => {
    const kotak = larang.slice(), titik = T.map((t) => [t.x - t.j - 1, t.y - t.j - 1, t.x + t.j + 1, t.y + t.j + 1]), kena = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    return T.map((t, i) => {
      const di = (k) => { const [ax, ay] = ARAH[k % 8], d = JAUH[k >> 3] + t.j, x = ax ? t.x + ax * d + (ax < 0 ? -t.w : 0) : t.x - t.w / 2, y = ay ? t.y + ay * (d + (ax ? 0 : 1)) + (ay < 0 ? -t.h : 0) : t.y - t.h / 2; return [x, y, x + t.w, y + t.h]; };
      const muat = (q) => q[0] >= B[0] && q[1] >= B[1] && q[2] <= B[2] && q[3] <= B[3] && !kotak.some((z) => kena(q, z)) && !titik.some((z, j) => j !== i && kena(q, z));
      let k = -1; if (t.k >= 0 && muat(di(t.k))) k = t.k; else for (let c = 0; c < ARAH.length * JAUH.length; c++) if (muat(di(c))) { k = c; break; }
      if (k < 0) return { k, x: t.x, y: t.y }; const q = di(k); kotak.push([q[0] - 2, q[1], q[2] + 2, q[3]]); return { k, x: q[0], y: q[1] };
    });
  };
  return { N, EKOR, kemas, urai, tanggal, ubah, skorZ, rrg, kuadran, letak, ekor, label };
})();
if (typeof module !== 'undefined') module.exports = PUTARH;
