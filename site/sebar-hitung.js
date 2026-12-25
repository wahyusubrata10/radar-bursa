/* Scatter screener: medan, rentang sumbu, median, dan letak label. Tanpa layar, supaya bisa diuji. */
const SEBARH = (() => {
  const ada = (v) => (v == null || !Number.isFinite(v) ? null : v);
  // Medan yang sama dengan Filter dan tabel Screener. s: butir latest.json. DER sektor keuangan tidak sebanding, jadi tidak digambar (sama seperti Filter yang mengecualikannya)
  const MEDAN = {
    pe: { n: 'PER', v: (s) => s.f.pe, u: 'x' }, pb: { n: 'PBV', v: (s) => s.f.pb, u: 'x' }, roe: { n: 'ROE', v: (s) => s.f.roe, u: '%' }, der: { n: 'DER', v: (s) => (s.sec === 'Keuangan' ? null : s.f.der), u: '%' },
    div: { n: 'Dividend yield', v: (s) => s.f.div, u: '%' }, eps: { n: 'EPS growth', v: (s) => s.f.eps, u: '%', t: 1 }, rev: { n: 'Revenue growth', v: (s) => s.f.rev, u: '%', t: 1 }, nm: { n: 'Net margin', v: (s) => s.f.nm, u: '%' },
    y: { n: 'Return 1 tahun', v: (s) => s.y, u: '%', t: 1 }, m: { n: 'Return 1 bulan', v: (s) => s.m, u: '%', t: 1 }, vol: { n: 'Volatilitas', v: (s) => (s.rk && s.rk[0] > 0 ? s.rk[0] * Math.sqrt(252) * 100 : null), u: '%' },
    rs: { n: 'RS', v: (s) => s.x.rs, u: '' }, rsi: { n: 'RSI', v: (s) => s.x.ri, u: '' },
  };
  const SIAP = [['pe', 'roe'], ['pb', 'roe'], ['der', 'div'], ['vol', 'y']]; // x, y
  const nilai = (k, s) => ada(MEDAN[k].v(s));
  const kuantil = (a, p) => { const i = (a.length - 1) * p, j = Math.floor(i); return a[j] + (a[Math.min(a.length - 1, j + 1)] - a[j]) * (i - j); };
  // Kelipatan rapi 1, 2, 2,5, 5 sehingga ada paling banyak n garis
  const langkah = (lebar, n) => { if (!(lebar > 0)) return 1; const k = lebar / Math.max(1, n), d = 10 ** Math.floor(Math.log10(k)), r = k / d; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * d; };
  const garisAngka = (lo, hi, n) => { const s = langkah(hi - lo, n), o = []; for (let i = Math.ceil(lo / s - 1e-9); i * s <= hi + s * 1e-9; i++) o.push(+(i * s).toPrecision(12)); return o; };
  /* Rentang satu sumbu. Nilai di luar 2x jarak antarkuartil adalah pencilan: digambar di tepi dengan tanda, supaya satu angka aneh tidak memampatkan semua titik lain */
  function rentang(v) {
    const a = v.filter((x) => x != null).sort((p, q) => p - q); if (!a.length) return null; const q1 = kuantil(a, .25), q3 = kuantil(a, .75), d = q3 - q1, lo0 = a[0], hi0 = a.at(-1); let lo = d > 0 ? Math.max(lo0, q1 - 2 * d) : lo0, hi = d > 0 ? Math.min(hi0, q3 + 2 * d) : hi0;
    // batasnya nilai yang sungguh ada, jadi titik terjauh yang bukan pencilan tepat di dekat tepi
    lo = a.find((x) => x >= lo); hi = a.findLast ? a.findLast((x) => x <= hi) : a.filter((x) => x <= hi).at(-1); const p = (hi - lo) * .04 || Math.abs(hi) * .1 || 1; return { lo: lo >= 0 && lo - p < 0 ? 0 : lo - p, hi: hi + p, med: kuantil(a, .5), min: lo, maks: hi, n: a.length };
  }
  /* Titik di bidang 0..1 (y ke atas). tepi: [-1|0|1, -1|0|1] sisi tempat pencilan dijepit */
  function susun(l, kx, ky) {
    const P = l.map((s) => ({ s, x: nilai(kx, s), y: nilai(ky, s) })), isi = P.filter((p) => p.x != null && p.y != null), rx = rentang(isi.map((p) => p.x)), ry = rentang(isi.map((p) => p.y)); if (!rx || !ry) return { t: [], kosong: l.length, rx: null, ry: null, tepi: 0 };
    const letak = (v, r) => (v < r.lo ? [0, -1] : v > r.hi ? [1, 1] : [(v - r.lo) / (r.hi - r.lo), 0]), t = isi.map((p) => { const [u, a] = letak(p.x, rx), [w, b] = letak(p.y, ry); return { s: p.s, x: p.x, y: p.y, u, w, tx: a, ty: b }; });
    return { t, kosong: l.length - t.length, rx, ry, tepi: t.filter((p) => p.tx || p.ty).length };
  }
  /* Label yang tidak bertabrakan. T: [{ x, y, w (lebar teks), r (jari-jari titik), dulu (sisi terakhir), wajib }] urut dari yang terpenting; h: tinggi huruf; B: { x0, y0, x1, y1 }; halang: kotak [x0, y0, x1, y1] yang tidak boleh ditimpa.
     Yang wajib boleh menutupi titik lain bila semua sisinya penuh, tetapi tidak pernah menutupi label lain.
     Sisi: 0 kanan, 1 kiri, 2 atas, 3 bawah; -1 tidak dapat tempat. Sisi yang terakhir dipakai dicoba lebih dulu supaya label tidak melompat saat digeser */
  function label(T, h, B, maks = 40, halang = []) {
    const G = 24, kisi = new Map(), kunci = (i, j) => i * 4096 + j, catat = (k) => { for (let i = Math.floor(k[0] / G); i <= Math.floor(k[2] / G); i++) for (let j = Math.floor(k[1] / G); j <= Math.floor(k[3] / G); j++) { const q = kunci(i, j), a = kisi.get(q); if (a) a.push(k); else kisi.set(q, [k]); } };
    const bentur = (k, milik, teksSaja) => { for (let i = Math.floor(k[0] / G); i <= Math.floor(k[2] / G); i++) for (let j = Math.floor(k[1] / G); j <= Math.floor(k[3] / G); j++) for (const b of kisi.get(kunci(i, j)) || []) if (b[4] !== milik && !(teksSaja && b[4] >= 0) && k[0] < b[2] && k[2] > b[0] && k[1] < b[3] && k[3] > b[1]) return true; return false; };
    halang.forEach((k) => catat([...k, -1])); T.forEach((p, i) => catat([p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r, i])); let n = 0;
    return T.map((p, i) => { if (n >= maks && !p.wajib) return -1; const j = p.r + 3, K = [[p.x + j, p.y - h / 2], [p.x - j - p.w, p.y - h / 2], [p.x - p.w / 2, p.y - j - h], [p.x - p.w / 2, p.y + j]], urut = p.dulu > 0 ? [p.dulu, ...[0, 1, 2, 3].filter((q) => q !== p.dulu)] : [0, 1, 2, 3];
      for (const longgar of p.wajib ? [false, true] : [false]) for (const q of urut) { const [x, y] = K[q], k = [x, y, x + p.w, y + h, i]; if (x < B.x0 || y < B.y0 || k[2] > B.x1 || k[3] > B.y1 || bentur(k, i, longgar)) continue; k[4] = -1; catat(k); n++; return q; } return -1; });
  }
  // Kamera: titik di bawah jari tetap di bawah jari, dan bidangnya tidak pernah lepas dari layar. K: { z, x, y } dalam piksel bidang W x H
  const jepitKamera = (K, W, H, zM = 14) => { const z = Math.max(1, Math.min(zM, K.z)); return { z, x: Math.min(0, Math.max(W - W * z, K.x)), y: Math.min(0, Math.max(H - H * z, K.y)) }; };
  const zoomDi = (K, z, px, py, W, H) => { const z2 = Math.max(1, Math.min(14, z)), k = z2 / K.z; return jepitKamera({ z: z2, x: px - (px - K.x) * k, y: py - (py - K.y) * k }, W, H); };
  // Titik terdekat dalam jarak jari; yang tidak lolos (redup) tidak bisa diketuk
  const dekat = (T, x, y, jauh = 26) => { let b = null, m = jauh * jauh; for (const p of T) { if (p.redup) continue; const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d <= m) { m = d; b = p; } } return b; };
  return { MEDAN, SIAP, nilai, kuantil, langkah, garisAngka, rentang, susun, label, jepitKamera, zoomDi, dekat };
})();
if (typeof module === 'object') module.exports = SEBARH;
