/* Money flow dari harga dan volume. Satu rumus untuk pipeline (latest.json, rekam jejak) dan HP (lembar saham). Tidak menyentuh layar.
   Ini estimasi: tekanan dinilai dari letak closing di rentang harga hari itu, bukan dari broker summary.
   Angka dibulatkan sebelum dibandingkan dengan ambang, supaya fase selalu cocok dengan angka yang tertulis. */
'use strict';
const ARUS = (() => {
  const N = 20, MED = 60, AMBANG = .15, BEDA = .1, INTENS = 3, MIN_HARI = 10, CAIR = 1e9;
  const ada = Number.isFinite, bulat = (x, d) => { if (!ada(x)) return null; const k = 10 ** d, y = Math.round((Math.abs(x) + 1e-12) * k) / k; return y ? (x < 0 ? -y : y) : 0; };
  const tengah = (l) => { const b = [...l].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
  const hariKe = (d) => Math.round(Date.parse(d) / 864e5);
  // Berkas data/s/<KODE>.json menyimpan selisih tanggal; HP sudah menguraikannya
  const urai = (h) => { if (Array.isArray(h.t)) return h; const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); return { ...h, t }; };

  /* d: {t: [hari], h, l, c, vol, q: pembagi harga, open: 1 bila lilin terakhir belum selesai}, dv: [[tanggal ex-date, dividen per lembar]].
     Hasil per hari: v nilai transaksi, a tekanan x nilai, f money flow 20 hari, i intensity, p return 20 hari termasuk dividen (persen) */
  function deret(d, dv = []) {
    d = urai(d); const n = d.c.length - (d.open ? 1 : 0), q = d.q || 1, t = d.t.slice(0, n), c = [], v = [], a = [], f = [], it = [], p = [], bagi = new Array(n).fill(0);
    // Ex-date di hari tanpa transaksi berlaku di hari bursa berikutnya
    for (const [w, x] of dv || []) { const h = hariKe(w); if (!(x > 0) || h <= t[0] || h > t[n - 1]) continue; bagi[t.findIndex((y) => y >= h)] += x; }
    let sa = 0, sv = 0, sn = 0;
    for (let i = 0; i < n; i++) {
      c.push(d.c[i] / q); let H = d.h[i] / q, L = d.l[i] / q;
      // Closing kemarin dikurangi dividen, supaya harga ex-date tidak terbaca sebagai tekanan jual. Lompatan mustahil (stock split yang belum disesuaikan) diputus
      const k = i ? c[i - 1] - bagi[i] : 0, r = k > 0 ? c[i] / k : 0; if (r > .55 && r < 1.65) { H = Math.max(H, k); L = Math.min(L, k); }
      const w = d.vol[i] > 0 ? c[i] * d.vol[i] : 0; v.push(w); a.push(H > L ? ((2 * c[i] - H - L) / (H - L)) * w : 0);
      sa += a[i]; sv += w; sn += w > 0; if (i >= N) { sa -= a[i - N]; sv -= v[i - N]; sn -= v[i - N] > 0; }
      f.push(i >= N - 1 && sn >= MIN_HARI && sv > 0 ? bulat(Math.max(-1, Math.min(1, sa / sv)), 2) : null);
      const m = i >= MED ? tengah(v.slice(i - MED, i)) : 0; it.push(m > 0 ? bulat(w / m, 1) : null);
      let z = 0; if (i >= N) for (let j = i - N + 1; j <= i; j++) z += bagi[j]; p.push(i >= N ? bulat(((c[i] + z) / c[i - N] - 1) * 100, 1) : null);
    }
    return { n, t, c, v, a, f, i: it, p, bagi };
  }
  const fase = (f) => (f == null ? null : f >= AMBANG ? 'a' : f <= -AMBANG ? 'd' : 'n');
  // Divergensi: 'p' flow positif saat harga datar atau turun, 'm' flow negatif saat harga datar atau naik
  const beda = (f, p) => (f == null || p == null ? '' : f >= BEDA && p <= 0 ? 'p' : f <= -BEDA && p >= 0 ? 'm' : '');
  // Berapa hari berturut-turut fasenya sama
  const lama = (D, i) => { const k = fase(D.f[i]); let n = 0; while (k && i - n >= 0 && fase(D.f[i - n]) === k) n++; return n; };
  // Garis money flow kumulatif dari hari a, dalam satuan hari transaksi (median nilai transaksi 60 hari terakhir). null bila hampir tidak ada transaksi
  const satuan = (D) => { const m = tengah(D.v.slice(-MED)); return m > 0 ? m : null; };
  const kumulatif = (D, a = 0) => { const m = satuan(D); if (!m) return null; let s = 0; const o = []; for (let i = a; i < D.n; i++) { if (i > a) s += D.a[i]; o.push(s / m); } return o; };
  // Yang disisipkan ke latest.json: [money flow 20 hari, intensity, return 20 hari, lama fase dalam hari bursa]
  const ringkas = (D) => { const i = D.n - 1; return i < MED || D.f[i] == null ? null : [D.f[i], D.i[i], D.p[i], lama(D, i)]; };
  const sinyal = (r) => (r ? [...(fase(r[0]) === 'a' ? ['arus'] : []), ...(r[1] >= INTENS ? ['intens'] : [])] : []);

  /* ---------- rekam jejak: 20 hari sesudahnya dibanding rata-rata saham lain di hari yang sama ---------- */
  const JENIS = { a: (e) => fase(e.f) === 'a', n: (e) => fase(e.f) === 'n', d: (e) => fase(e.f) === 'd', p: (e) => beda(e.f, e.p) === 'p', m: (e) => beda(e.f, e.p) === 'm', i: (e) => e.i >= INTENS };
  // Kesalahan baku dari rata-rata per 20 hari bursa. cap memakai ambang yang sama dengan uji.cjs: memuji butuh t di atas 3,5, mengeluh di bawah -2,7, dan arahnya sama di kedua paruh
  // semua: [deret]; kurs: rupiah per satuan harga, untuk batas likuiditas
  function rekam(semua, { kurs = 1, min = 40 } = {}) {
    const hari = new Map(); let ns = 0;
    for (const D of semua) { let pakai = 0; for (let i = MED; i + N < D.n; i++) { if (D.f[i] == null || !(D.v[i] > 0) || !(tengah(D.v.slice(i - N + 1, i + 1)) * kurs >= CAIR)) continue; let z = 0; for (let j = i + 1; j <= i + N; j++) z += D.bagi[j]; const e = { f: D.f[i], p: D.p[i], i: D.i[i], r: ((D.c[i + N] + z) / D.c[i] - 1) * 100 }; (hari.get(D.t[i]) || hari.set(D.t[i], []).get(D.t[i])).push(e); pakai = 1; } ns += pakai; }
    const tgl = [...hari.keys()].filter((h) => hari.get(h).length >= min).sort((a, b) => a - b); if (tgl.length < N * 12) return null;
    const o = {}, B = Object.fromEntries(Object.keys(JENIS).map((k) => [k, { n: 0, w: 0, blok: new Map() }]));
    tgl.forEach((h, x) => {
      const l = hari.get(h), tot = l.reduce((s, e) => s + e.r, 0), md = tengah(l.map((e) => e.r)), no = Math.floor(x / N);
      for (const k in JENIS) { const g = l.filter(JENIS[k]); if (!g.length) continue; const b = B[k]; b.n += g.length; b.w += g.filter((e) => e.r > md).length; const y = g.reduce((s, e) => s + e.r - (tot - e.r) / (l.length - 1), 0) / g.length; (b.blok.get(no) || b.blok.set(no, []).get(no)).push(y); }
    });
    for (const k in B) { const m = [...B[k].blok.values()].map((l) => l.reduce((s, x) => s + x, 0) / l.length), n = m.length; if (n < 12) continue; const mu = m.reduce((s, x) => s + x, 0) / n, sb = Math.sqrt(m.reduce((s, x) => s + (x - mu) ** 2, 0) / (n - 1) / n); const t = sb > 0 ? mu / sb : 0, hf = n >> 1, dua = [m.slice(0, hf), m.slice(hf)].map((l) => l.reduce((s, x) => s + x, 0)); o[k] = { n: B[k].n, blok: n, beda: bulat(mu, 1), t: bulat(t, 1), menang: Math.round((B[k].w / B[k].n) * 100), cap: t > 3.5 && dua.every((x) => x > 0) ? 1 : t < -2.7 && dua.every((x) => x < 0) ? -1 : 0 }; }
    return { saham: ns, dari: tgl[0], sampai: tgl[tgl.length - 1], d: o };
  }
  const utuh = (j) => !!j && ['id', 'us'].every((m) => j[m] == null || (ada(j[m].saham) && j[m].d && Object.values(j[m].d).every((x) => x && [x.n, x.beda, x.t, x.menang, x.cap, x.blok ?? 0].every(ada))));
  return { N, MED, AMBANG, BEDA, INTENS, CAIR, urai, deret, fase, beda, lama, satuan, kumulatif, ringkas, sinyal, rekam, utuh, bulat };
})();
if (typeof module === 'object') module.exports = ARUS;
