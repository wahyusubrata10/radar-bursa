/* Lembar posisi riil: hitungan tanpa layar. Rumus uangnya tetap milik asli-hitung.js; di sini hanya persen, urutan, dan pembanding IHSG. */
const POSISI = (() => {
  const A = typeof ASLI === 'object' ? ASLI : require('./asli-hitung.js');
  // o: hasil ASLI.hitung untuk satu saham. sen: harga jual. Hasil terhadap modal posisi yang masih terbuka, setelah fee
  const hasil = (o, sen) => { if (!o || !(o.q > 0) || !(o.modal > 0) || !(sen > 0)) return null; const u = A.hasilDi(o, sen); return { u, pct: (u / o.modal) * 100 }; };
  // P/L yang ditampilkan untuk satu saham, sama di daftar, lembar, dan halaman saham. Posisi terbuka: hanya yang masih dipegang, terhadap modalnya; untung lama dan dividen
  // ada di Total P/L. Posisi ditutup: totalnya. null: tanpa harga, jadi tidak bisa dihitung
  const PL = (o) => { if (!o.q) return { u: o.untung, pct: (o.untung / (o.beli || 1)) * 100 }; if (!o.adaHarga || !(o.modal > 0)) return null; const u = o.nilai - o.modal; return { u, pct: (u / o.modal) * 100 }; };
  const rugiBesar = (o) => { const r = o.q > 0 && PL(o); return !!r && r.pct <= -10; }; // "sesuai plan" tidak dipakai untuk kerugian sebesar ini
  // Average dikurangi dividen net yang sudah diterima sejak posisi ini dibuka, per lembar. Dasar semua batas rugi: harga turun karena dividen bukan rugi. Lembar yang sudah dijual membawa dividennya sendiri
  const impas = (o) => (o.q > 0 ? (o.modal - (o.dvl || []).filter((d) => o.buka && d.t >= o.buka).reduce((a, d) => a + d.b * Math.min(1, o.q / d.q), 0)) / o.q : 0);
  // Harga p (rupiah) sudah di batas rugi 15% atau lebih rendah
  const lewatBatas = (o, p) => { const d = impas(o); return d > 0 && p <= d * .85; };
  // Berapa persen harga p (rupiah) masih boleh turun sampai stop loss (sen). Negatif: sudah lewat
  const jarak = (sen, p) => (sen > 0 && p > 0 ? (1 - sen / 100 / p) * 100 : null);

  /* Terdekat ke stop loss lebih dulu, yang sudah lewat paling atas. Sesudahnya yang tanpa stop loss, lalu yang harganya tidak bisa dipakai.
     Di dalam kelompok yang sama urutan semula (nilai terbesar) dipertahankan. saham: { KODE: butir latest } */
  function urutan(l, saham) {
    const k = (x) => { const b = saham[x.s]; if (!b || b.old || !(b.p > 0)) return [2, 0]; return x.sl ? [0, jarak(x.sl.h, b.p)] : [1, 0]; };
    return l.map((x, i) => [x, k(x), i]).sort(([, a, i], [, b, j]) => a[0] - b[0] || a[1] - b[1] || i - j).map((x) => x[0]);
  }

  /* Return saham dan IHSG sejak posisi yang sekarang dibuka. IHSG dibeli dan dijual di tanggal, nominal, dan bagian yang sama (ASLI.hitung), jadi pembelian bertahap ikut benar.
     Dividen tidak ikut di kedua sisi, karena IHSG yang tersedia hanya indeks harga. null: tidak sebanding, jadi tidak ditampilkan */
  function sejakBeli(j, B, s) {
    const R = B.riwayat, b = B.saham[s]; if (!R || !(B.ihsg > 0) || !b || b.old || !(b.p > 0) || (b.day && b.day !== B.hari)) return null; // harga saham dan IHSG harus dari hari yang sama
    const semua = j.tx.filter((t) => t.s === s); if (!semua.length) return null;
    const ukur = (tx) => A.hitung({ v: 1, banding: 'ihsg', tx }, B).l[0], awal = ukur(semua); if (!awal.q || awal.salah || !(awal.buka < B.hari)) return null;
    const tx = semua.filter((t) => t.t >= awal.buka), x = tx.length === semua.length ? awal : ukur(tx); // putaran yang sudah ditutup tidak ikut
    if (x.salah || x.kembar == null || x.q !== awal.q || x.buka !== awal.buka) return null;
    if (tx.some((t) => t.t > R.sampai && t.t < B.hari)) return null; // IHSG tanggal itu belum ada di riwayat
    if (((R.d[s] && R.d[s].r) || []).some(([d]) => d > x.buka && d <= B.hari)) return null; // rights issue: nilai haknya tidak diketahui
    return { t: x.buka, jual: x.jual > 0, saham: ((x.untung - x.dividen) / x.beli) * 100, ihsg: ((x.kembar - x.beli) / x.beli) * 100, tahap: tx.length > 1, dividen: x.dividen > 0 };
  }
  return { hasil, PL, rugiBesar, impas, lewatBatas, jarak, urutan, sejakBeli };
})();
if (typeof module === 'object') module.exports = POSISI;
