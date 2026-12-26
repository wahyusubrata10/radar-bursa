/* Jurnal trading: hitungan murni. Satu butir = satu penjualan: { s, t, buka, q, u: P/L setelah fee (rupiah bulat), dasar: cost basis, kini: % harga sekarang terhadap harga jual atau null } */
const JURNALH = (() => {
  const HARI = 864e5, tgl = (t) => (typeof t === 'number' ? new Date(t + 7 * 36e5).toISOString().slice(0, 10) : t), hari = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / HARI));
  const tengah = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, jumlah = (l) => l.reduce((a, x) => a + x, 0);
  const terbaru = (l) => l.sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0));
  // Portofolio riil. l: ASLI.hitung().l, pecah(s): [[tanggal, n, k]], harga(s): harga sekarang per lembar atau null. Harga jual disesuaikan stock split sesudahnya
  const riil = (l, pecah, harga) => terbaru(l.flatMap((x) => x.tutup.map((e) => { const p = harga(x.s), h = pecah(x.s).reduce((a, [d, n, k]) => (d > e.t ? (a * k) / n : a), e.h / 100); return { s: x.s, t: e.t, buka: e.buka, q: e.q, u: e.u, dasar: e.dasar, kini: p > 0 && h > 0 ? (p / h - 1) * 100 : null }; })));
  // Simulasi. tx terbaru dulu, waktunya milidetik, dan penjualan selalu seluruh posisi. Pembelian yang sudah terhapus dari catatan lama: lama pegang tidak diketahui
  const simulasi = (tx, pecah, harga) => { const buka = {}, o = []; for (const x of [...tx].reverse()) { if (x.a === 'beli') buka[x.s] ??= tgl(x.t); else if (x.a === 'jual') { const t = tgl(x.t), p = harga(x.s), h = pecah(x.s).reduce((a, [d, n, k]) => (d > t ? (a * k) / n : a), x.p || 0); o.push({ s: x.s, t, buka: buka[x.s] || null, q: x.q, u: Math.round(x.g), dasar: Math.round(x.v - x.g), kini: p > 0 && h > 0 ? (p / h - 1) * 100 : null }); delete buka[x.s]; } } return terbaru(o); };
  const mundur = (t, n) => { const [y, m] = t.split('-').map(Number), i = y * 12 + m - 1 - n; return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`; };
  // n bulan kalender terakhir termasuk bulan ini. 0: semua
  const saring = (l, hariIni, n) => (n ? l.filter((x) => x.t.slice(0, 7) >= mundur(hariIni, n - 1)) : l);
  function ringkas(l) {
    const w = l.filter((x) => x.u > 0), r = l.filter((x) => x.u < 0), W = jumlah(w.map((x) => x.u)), R = -jumlah(r.map((x) => x.u)), n = l.length, rata = (k, f) => (k.length ? jumlah(k.map(f)) / k.length : null), persen = (x) => (x.dasar > 0 ? (x.u / x.dasar) * 100 : 0), lama = (k) => tengah(k.filter((x) => x.buka).map((x) => hari(x.buka, x.t))), sejak = (k) => { const a = k.filter((x) => x.kini != null); return a.length ? { n: a.length, v: tengah(a.map((x) => x.kini)) } : null; };
    const aw = rata(w, (x) => x.u), ar = r.length ? R / r.length : null, dasar = jumlah(l.map((x) => x.dasar));
    return { n, w: w.length, r: r.length, u: W - R, pct: dasar > 0 ? ((W - R) / dasar) * 100 : 0, win: n ? (w.length / n) * 100 : null, pf: R > 0 ? W / R : null, aw, ar, awp: rata(w, persen), arp: rata(r, persen), payoff: aw && ar ? aw / ar : null, impas: aw && ar ? (ar / (aw + ar)) * 100 : null, harap: n ? (W - R) / n : null, lw: lama(w), lr: lama(r), sw: sejak(w), sr: sejak(r) };
  }
  // P/L per bulan, kuartal, atau tahun; periode tanpa penjualan tetap ada supaya jarak waktunya benar
  function batang(l, hariIni, n) {
    const awal = l.length ? l.at(-1).t : hariIni, idx = (t) => { const [y, m] = t.split('-').map(Number); return y * 12 + m - 1; }, akhir = idx(hariIni), mulai = n ? akhir - n + 1 : Math.min(idx(awal), akhir - 5), span = akhir - mulai + 1, langkah = span <= 12 ? 1 : span <= 48 ? 3 : 12, o = new Map();
    for (let i = Math.floor(mulai / langkah); i <= Math.floor(akhir / langkah); i++) o.set(i, { k: i, y: Math.floor((i * langkah) / 12), m: (i * langkah) % 12, langkah, u: 0, n: 0 });
    for (const x of l) { const b = o.get(Math.floor(idx(x.t) / langkah)); if (b) { b.u += x.u; b.n++; } } return [...o.values()];
  }
  const dalam = (b, t) => { const [y, m] = t.split('-').map(Number); return Math.floor((y * 12 + m - 1) / b.langkah) === b.k; };
  // Satu temuan yang paling berguna, atau kosong bila datanya belum cukup
  function temuan(r) {
    if (r.w < 3 || r.r < 3) return null; const H = (x) => Math.round(x);
    if (r.lw != null && r.lr != null && r.lr >= 1.5 * Math.max(r.lw, 1) && r.lr - r.lw >= 5) return ['Posisi rugi ditahan lebih lama', `Median ${H(r.lr)} hari, posisi untung ${H(r.lw)} hari.`];
    if (r.win < r.impas) return ['Win rate di bawah break-even', `Dengan rata-rata untung dan rugi sekarang, dibutuhkan win rate ${H(r.impas)}%.`];
    if (r.payoff < 1) return ['Rata-rata rugi lebih besar dari rata-rata untung', `Masih profit karena win rate di atas break-even ${H(r.impas)}%.`];
    return ['Rata-rata untung lebih besar dari rata-rata rugi', `Break-even win rate ${H(r.impas)}%.`];
  }
  return { riil, simulasi, saring, ringkas, batang, dalam, temuan, hari, tengah, tgl };
})();
if (typeof module === 'object') module.exports = JURNALH;
