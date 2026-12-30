/* Cek sebelum beli untuk portofolio riil: hitungan murni, tanpa layar dan tanpa simpanan. Uang dan pemecahan saham seluruhnya memakai ASLI (asli-hitung.js):
   "sesudah" adalah portofolio yang sama ditambah satu pembelian, jadi angkanya sama dengan yang tampil di Portofolio bila pembelian itu dicatat. */
'use strict';
const CEKBH = (() => {
  const A = typeof module === 'object' ? require('./asli-hitung.js') : ASLI;
  // Uji stock-professor: portofolio acak bobot sama, saham likuid BEI 2006-2026, saham delisting tidak ikut. [jumlah saham, % kasus rugi lebih dari 30% dalam 1 tahun]
  const UJI = [[1, 22], [5, 9], [10, 7]], MAKS_BOBOT = 25, MIN_SAHAM = 5, MAKS = 1e15;

  // Harga saham AS dirupiahkan. Hanya saham yang tercatat dan yang sedang dicek yang disalin
  const kurs = (s, usd) => (s && s.mk === 'us' ? usd : 1);
  const saham = (B, kode) => Object.fromEntries(kode.filter((k) => B.saham[k]).map((k) => { const s = B.saham[k], u = kurs(s, B.usd); return [k, u === 1 ? s : { ...s, p: s.p * u, dv: (s.dv || []).map(([d, a]) => [d, a * u]) }]; }));

  // Pembelian yang dicek. q: lembar, h: harga perseratus (sen rupiah, atau sen dolar untuk saham AS). Hasilnya siap untuk ASLI, atau null bila belum bisa dihitung
  function beli(B, x) {
    const s = B.saham[x.s]; if (!s || !(s.p > 0) || !Number.isSafeInteger(x.q) || x.q <= 0 || x.q > 1e11 || !Number.isSafeInteger(x.h) || x.h <= 0) return null;
    const h = Math.round(x.h * kurs(s, B.usd)); return h > 0 && h <= 1e10 && (x.q * h) / 100 <= MAKS ? { id: 'cekbeli', s: x.s, a: 'beli', t: A.tglSah(x.t) ? x.t : B.hari, q: x.q, h } : null;
  }

  /* Keadaan portofolio dilihat dari saham s. stop: harga stop loss dalam sen rupiah, atau 0. Bobot terhadap nilai saham saja: kas riil tidak tercatat. */
  function keadaan(j, B, s, stop) {
    const l = A.hitung({ ...j, banding: null }, B).l.filter((x) => x.q > 0), tot = l.reduce((a, x) => a + x.nilai, 0), x = l.find((y) => y.s === s), sek = B.saham[s].sec, per = (v) => (tot > 0 ? (v / tot) * 100 : null);
    const hasil = x && stop > 0 ? A.hasilDi(x, stop) : null;
    return { l, x: x || null, n: l.length, nilai: tot, bobot: per(x ? x.nilai : 0), sektor: per(l.reduce((a, y) => a + (B.saham[y.s] && B.saham[y.s].sec === sek ? y.nilai : 0), 0)), hasil, hasilPct: hasil == null ? null : per(hasil) };
  }

  /* j: catatan ASLI, B: { hari, saham, riwayat, usd }, x: { s, q, h, t }, stop: sen rupiah atau 0. ssdh null bila lot atau harga belum terisi */
  function cek(j, B, x, stop) {
    const b = beli(B, x), C = { ...B, saham: saham(B, [...new Set([...j.tx.map((t) => t.s), x.s])]) }, sblm = keadaan(j, C, x.s, stop), ssdh = b && keadaan(A.pasang(j, b), C, x.s, stop), L = (ssdh || sblm).l;
    return { sblm, ssdh, bayar: b ? A.bayar(b.q, b.h) : 0, awas: ssdh ? { bobot: ssdh.bobot > MAKS_BOBOT, n: ssdh.n < MIN_SAHAM } : { bobot: false, n: false }, tanpa: L.filter((y) => !C.saham[y.s]).map((y) => y.s), lama: L.filter((y) => C.saham[y.s] && C.saham[y.s].old).map((y) => y.s), salah: L.some((y) => y.salah) };
  }

  /* Pilihan stop loss dalam harga asli saham itu (rupiah atau dolar). harga: harga beli yang direncanakan, 0 bila pembeliannya sudah lewat.
     Order di bawah harga sekarang baru terisi di harga itu, jadi persennya dihitung dari sana. pasang: stop loss yang sudah terpasang */
  function stop(s, harga, o = {}) {
    const p = harga > 0 ? Math.min(harga, s.p) : s.p, k = s.mk === 'us' ? 100 : 1, l = A.usulStop(p * k, { lantai: (o.lantai || 0) * k, plan: (o.plan || 0) * k, avg: (o.avg || 0) * k, dv: o.dv }).map((x) => ({ ...x, h: x.h / k }));
    return o.pasang > 0 ? [{ n: 'Terpasang', h: o.pasang, awal: true }, ...l.filter((x) => x.h !== o.pasang).map(({ awal, ...x }) => x)] : l;
  }

  /* Korelasi return harian dari data/kor.json (pipeline/korelasi.cjs): satu berkas untuk semua saham, jadi permintaannya tidak membuka isi portofolio.
     K: { v, id: { w: jendela hari, h: hari terakhir, k: [kode], r: segitiga atas dalam perseratus atau null }, us } */
  const blokUtuh = (x) => !!x && Number.isInteger(x.w) && x.w >= 60 && x.w <= 1500 && A.tglSah(x.h) && Array.isArray(x.k) && x.k.length > 1 && x.k.length <= 1500 && x.k.every((k) => typeof k === 'string' && /^[A-Z0-9.-]{1,8}$/.test(k)) && new Set(x.k).size === x.k.length && Array.isArray(x.r) && x.r.length === (x.k.length * (x.k.length - 1)) / 2 && x.r.every((v) => v === null || (Number.isInteger(v) && v >= -100 && v <= 100));
  const korUtuh = (j) => !!j && j.v === 1 && blokUtuh(j.id) && (j.us === undefined || blokUtuh(j.us));
  // null: beda bursa, saham yang jarang ditransaksikan, atau hari bersamanya kurang
  function korelasi(K, a, b) {
    for (const x of [K.id, K.us]) { if (!x) continue; let i = x.k.indexOf(a), j = x.k.indexOf(b); if (i < 0 || j < 0 || i === j) continue; if (i > j) [i, j] = [j, i]; const v = x.r[(i * (2 * x.k.length - i - 1)) / 2 + j - i - 1]; return v == null ? null : { r: v / 100, w: x.w }; } return null;
  }
  // Harga beli sudah di bawah stop loss yang terpasang (h, harga asli). Pembelian bertanggal lampau tidak dinilai: stop loss itu belum tentu ada, dan harganya sudah lewat
  const dibawah = (B, x, h) => { const s = B.saham[x.s]; return !!s && h > 0 && (!x.t || x.t >= B.hari) && Math.min(x.h > 0 ? x.h / 100 : s.p, s.p) < h; };
  // l: kode yang dipegang. nyata: di luar batas acak 95% untuk satu pasangan. tanpa: yang tidak bisa dibandingkan. null: tidak ada posisi lain, atau berkasnya tidak ada
  function tertinggi(K, s, l) {
    const lain = l.filter((k) => k !== s); if (!K || !lain.length) return null; const L = lain.map((k) => ({ s: k, ...korelasi(K, s, k) })), k = L.filter((y) => y.w).sort((a, b) => b.r - a.r || (a.s < b.s ? -1 : 1))[0];
    return { ...(k ? { ...k, nyata: Math.abs(k.r) >= 2 / Math.sqrt(k.w) } : { s: null }), tanpa: L.filter((y) => !y.w).map((y) => y.s) };
  }
  return { cek, beli, stop, dibawah, korelasi, tertinggi, korUtuh, kurs, UJI, MAKS_BOBOT, MIN_SAHAM };
})();
if (typeof module === 'object') module.exports = CEKBH;
