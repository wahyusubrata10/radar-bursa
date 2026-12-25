/* Portfolio X-ray: hitungan tanpa layar, supaya bisa diuji. Rumus uang satu saham tetap milik asli-hitung.js. */
'use strict';
const XRAYH = (() => {
  const A = typeof ASLI === 'object' ? ASLI : require('./asli-hitung.js'), HARI = 864e5, hr = (t) => Date.parse(t) / HARI, ada = Number.isFinite;
  // Dividen IHSG: asumsi 3,5% per tahun, net setelah pajak 10%, dibelikan ulang. Sama dengan simulasi DCA
  const DIV_IHSG = .035, NET = DIV_IHSG * .9;

  /* Return tahunan dari arus uang bertanggal. l: [[tanggal, rupiah]], keluar negatif, masuk positif, nilai akhir ikut sebagai uang masuk di hari terakhir. null: tidak ada satu jawaban yang jelas */
  function xirr(l) {
    const a = l.filter((x) => x[1]); if (!a.some((x) => x[1] < 0) || !a.some((x) => x[1] > 0)) return null; const z = Math.max(...a.map((x) => hr(x[0]))), f = (r) => a.reduce((t, [w, v]) => t + v * (1 + r) ** ((z - hr(w)) / 365), 0);
    let lo = -.9999, hi = 10; if (!(f(lo) > 0 && f(hi) < 0)) return null; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return lo * 100;
  }

  /* Portofolio terhadap dua pembanding sekaligus, dengan tanggal dan nominal yang sama. B: bahan() di asli.js.
     Hasil: { beli, awal, hari, porto: {u, pct, xirr}, ihsg: {...}|null, deposito: {...} }. xirr hanya bila catatan pertama sudah setahun */
  function kinerja(j, B) {
    if (!j.tx.length) return null; const awal = j.tx.reduce((a, x) => (x.t < a ? x.t : a), '9'), umur = hr(B.hari) - hr(awal), R = B.riwayat;
    const harga = R && B.ihsg > 0 ? (t) => { if (t >= B.hari) return B.ihsg; const x = A.cari(R.ihsg, t); return x ? x[1] : null; } : null, total = harga && ((t) => { const x = harga(t); return x > 0 ? x * (1 + NET) ** ((hr(t) - hr(awal)) / 365) : null; }), dep = (t) => (1 + A.BUNGA) ** ((hr(t) - hr(awal)) / 365);
    const jalan = (ix) => [...new Set(j.tx.map((x) => x.s))].map((s) => { const b = B.saham[s]; return A.jalan(j.tx.filter((t) => t.s === s), A.faktaDari(B, s), B.hari, b && b.p > 0 ? Math.round(b.p * 100) : 0, ix); });
    const D = jalan(dep), beli = D.reduce((a, x) => a + x.beli, 0), buat = (akhir, u, k, l) => ({ u, pct: (u / beli) * 100, xirr: umur >= 365 ? xirr([...l.flatMap((x) => x.arus.map((e) => [e[0], e[k]])), [B.hari, akhir]]) : null });
    const lawan = (l) => (l.some((x) => x.kembar == null) ? null : buat(l.reduce((a, x) => a + x.sisa, 0), l.reduce((a, x) => a + x.kembar, 0) - beli, 2, l));
    return { beli, awal, hari: umur, porto: buat(D.reduce((a, x) => a + x.nilai, 0), D.reduce((a, x) => a + x.untung, 0), 1, D), ihsg: total ? lawan(jalan(total)) : null, deposito: lawan(D) };
  }

  /* Dari mana untungnya. l: hasil ASLI.hitung().l. Harga + dividen - fee = total P/L, tepat sampai rupiah. saham: urut dari penyumbang terbesar ke pengurang terbesar */
  function sumber(l) {
    const t = (k) => l.reduce((a, x) => a + x[k], 0), beli = t('beli'), untung = t('untung'), dividen = t('dividen'), fee = t('fee');
    return { beli, untung, dividen, fee, harga: untung - dividen + fee, saham: l.map((x) => ({ s: x.s, u: x.untung, pct: beli ? (x.untung / beli) * 100 : 0 })).sort((a, b) => b.u - a.u || (a.s < b.s ? -1 : 1)) };
  }

  const median = (l) => { const a = l.filter(ada).sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
  /* Portofolio dilihat sebagai satu perusahaan. L: [{v, pe, pb, div, rs, rc}], rc: persen lulus Report Card. PER dan PBV: rata-rata harmonik, karena nilai dibagi laba gabungan.
     Tiap angka: [nilai, porsi nilai portofolio yang datanya ada (0-1)] */
  function gabung(L) {
    const tot = L.reduce((a, x) => a + x.v, 0), balik = (k) => { const l = L.filter((x) => x[k] > 0 && x.v > 0), v = l.reduce((a, x) => a + x.v, 0); return l.length ? [v / l.reduce((a, x) => a + x.v / x[k], 0), v / tot] : [null, 0]; }, rata = (k) => { const l = L.filter((x) => ada(x[k]) && x.v > 0), v = l.reduce((a, x) => a + x.v, 0); return l.length ? [l.reduce((a, x) => a + x.v * x[k], 0) / v, v / tot] : [null, 0]; };
    return { pe: balik('pe'), pb: balik('pb'), div: rata('div'), rs: rata('rs'), rc: rata('rc') };
  }
  const tengah = (L) => ({ pe: median(L.map((x) => (x.pe > 0 ? x.pe : NaN))), pb: median(L.map((x) => (x.pb > 0 ? x.pb : NaN))), div: median(L.map((x) => x.div)), rs: median(L.map((x) => x.rs)), rc: median(L.map((x) => x.rc)) });
  // Porsi per kelompok, terbesar lebih dulu. L: [{v, g}]
  const porsi = (L) => { const t = L.reduce((a, x) => a + x.v, 0), o = new Map(); for (const x of L) o.set(x.g, (o.get(x.g) || 0) + x.v); return [...o].map(([g, v]) => ({ g, v, w: t ? (v / t) * 100 : 0 })).sort((a, b) => b.v - a.v || (a.g < b.g ? -1 : 1)); };

  /* Rebalancing dalam lot. L: [{s, q: lembar, p: harga rupiah per lembar, lot, beku: tidak bisa ditransaksikan, tolak: tidak disarankan ditambah}], kas: rupiah, dana: tambahan dana.
     cara 'batas': saham di atas w% dijual sampai tidak lagi di atasnya, hasilnya menjadi kas. 'rata': jual dan beli menuju bobot sama. 'dana': hanya membeli dengan dana baru, menuju bobot sama.
     Bobot dihitung terhadap saham + kas. Hasil: { aksi: [{s, a, lot, lembar, uang, p}], l: [{s, dari, jadi}], kas, fee, awal, akhir } */
  function rebalance(L, { cara = 'batas', w = 25, kas = 0, dana = 0, beli = .0015, jual = .0025 } = {}) {
    const X = L.filter((x) => x.q > 0 && x.p > 0).map((x) => ({ ...x, n: x.q })), V = (x) => x.n * x.p, saham = () => X.reduce((a, x) => a + V(x), 0), awal = saham() + kas + dana, dari = X.map((x) => (awal ? (V(x) / awal) * 100 : 0)); let k = kas + dana, fee = 0;
    if (cara === 'batas') { for (let ulang = 0; ulang < 3; ulang++) for (const x of X) if (!x.beku) while (x.n >= x.lot && V(x) > (w / 100) * (saham() + k) + 1e-6) pangkas(x); }
    else {
      const A1 = X.filter((x) => !x.beku), T = A1.reduce((a, x) => a + V(x), 0) + (cara === 'dana' ? dana : k), t = A1.length ? T / A1.length : 0; let uang = cara === 'dana' ? dana : k; const mula = k;
      if (cara === 'rata') for (const x of A1) { const m = Math.min(Math.floor(x.n / x.lot), Math.max(0, Math.round((V(x) - t) / (x.lot * x.p)))); borong(x, m); }
      uang += k - mula; const minat = A1.filter((x) => !x.tolak && !x.jl);
      for (;;) { const x = minat.filter((y) => y.lot * y.p * (1 + beli) <= uang && V(y) + (y.lot * y.p) / 2 <= t).sort((a, b) => (t - V(b)) - (t - V(a)))[0]; if (!x) break; const u = x.lot * x.p, m = Math.max(1, Math.min(Math.floor(uang / (u * (1 + beli))), Math.floor((t - V(x)) / u / 2))); x.n += m * x.lot; k -= m * u * (1 + beli); uang -= m * u * (1 + beli); fee += m * u * beli; }
    }
    function borong(x, m) { if (!m) return; const u = m * x.lot * x.p; x.jl = true; x.n -= m * x.lot; k += u * (1 - jual); fee += u * jual; }
    function pangkas(x) { const lebih = V(x) - (w / 100) * (saham() + k); borong(x, Math.min(Math.floor(x.n / x.lot), Math.max(1, Math.ceil(lebih / (x.lot * x.p) - 1e-9)))); }
    const akhir = saham() + k, aksi = X.map((x) => ({ s: x.s, a: x.n < x.q ? 'jual' : 'beli', lembar: Math.abs(x.n - x.q), lot: Math.abs(x.n - x.q) / x.lot, uang: Math.abs(x.n - x.q) * x.p, p: x.p })).filter((x) => x.lembar).sort((a, b) => (a.a < b.a ? 1 : a.a > b.a ? -1 : b.uang - a.uang));
    return { aksi, l: X.map((x, i) => ({ s: x.s, dari: dari[i], jadi: akhir ? (V(x) / akhir) * 100 : 0 })), kas: k, fee, awal, akhir };
  }
  return { xirr, kinerja, sumber, gabung, tengah, porsi, rebalance, median, DIV_IHSG, NET };
})();
if (typeof module === 'object') module.exports = XRAYH;
