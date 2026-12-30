/* Hitungan tab Bagger, dipakai HP dan pipeline. Urutan CIRI dan TUJUAN mengikat bagger-model.json dan data/bagger.json */
'use strict';
const BAGGERH = (() => {
  const CIRI = ['r20', 'r60', 'r120', 'r250', 'v20', 'v60', 'maks', 'high', 'ma200', 'arus', 'nilai', 'harga', 'diam'];
  // [bulan, naik berapa persen]; r = turun 30% kapan saja dalam jangka itu
  const TUJUAN = ['3_30', '3_50', '3_100', '6_30', '6_50', '6_100', '3_r', '6_r'], NT = TUJUAN.length, no = Object.fromEntries(TUJUAN.map((k, i) => [k, i]));
  const sig = (x) => 1 / (1 + Math.exp(-x)), skor = (b, r) => b[0] + r.reduce((a, x, j) => a + x * b[j + 1], 0);
  // Target lebih jauh tidak mungkin lebih mudah, dan jangka lebih panjang tidak mungkin lebih sulit
  const rapikan = (p) => { for (const h of [0, 3]) for (const j of [1, 2]) p[h + j] = Math.min(p[h + j], p[h + j - 1]); for (const [a, b] of [[0, 3], [1, 4], [2, 5], [6, 7]]) p[a] = Math.min(p[a], p[b]); return p; };
  const peluang = (M, r) => rapikan(M.b.map((b) => sig(skor(b, r))));
  const rasio = (p, r) => p / (r + .05); // 5% ditambahkan supaya saham yang nyaris tidak bergerak tidak naik ke atas hanya karena risikonya mendekati nol
  // Sumbangan tiap kelompok ciri terhadap skor, dibandingkan saham rata-rata (peringkat tengah = 0)
  const KELOMPOK = [['Volatilitas', ['v20', 'v60', 'maks'], 'v60'], ['Momentum', ['r20', 'r60', 'r120', 'r250', 'ma200'], 'ma200'], ['Jarak ke 52W high', ['high'], 'high'], ['Volume vs rata-rata', ['arus'], 'arus'], ['Likuiditas', ['nilai', 'diam'], 'nilai'], ['Harga nominal', ['harga'], 'harga']];
  const sebab = (M, k, r) => { const b = M.b[no[k]]; return KELOMPOK.map(([n, c, w]) => ({ n, w: r[CIRI.indexOf(w)], x: c.reduce((a, q) => { const j = CIRI.indexOf(q); return a + (r[j] / 100 - .5) * b[j + 1]; }, 0) })); };
  // Baris: { k: kode, p: peluang target, r: peluang turun 30%, q: rasio, c: peringkat ciri }
  const susun = (J, tj, urut) => { const [b] = tj.split('_'), a = no[tj], z = no[b + '_r'], l = Object.entries(J.d).map(([k, x]) => ({ k, p: x[a] / 1000, r: x[z] / 1000, q: rasio(x[a] / 1000, x[z] / 1000), c: x.slice(NT) })); return l.sort((x, y) => (urut === 'rasio' ? y.q - x.q : y.p - x.p) || y.q - x.q || (x.k < y.k ? -1 : 1)); };
  const angka = (l, n) => Array.isArray(l) && l.length === n && l.every(Number.isFinite);
  const utuhModel = (M) => !!M && M.v === 1 && Array.isArray(M.b) && M.b.length === NT && M.b.every((b) => angka(b, CIRI.length + 1)) && !!M.uji && TUJUAN.slice(0, 6).every((k) => ['peluang', 'rasio'].every((u) => M.uji[k] && M.uji[k][u] && angka(M.uji[k][u].top, 5) && angka(M.uji[k][u].semua, 5) && angka(M.uji[k][u].tanpa, 2) && angka(M.uji[k][u].likuid.top, 5) && M.uji[k][u].thn.length > 5 && M.uji[k][u].thn.every((x) => angka(x, 11))) && angka(M.uji[k].vol, 5)) && ['peluang', 'rasio'].every((u) => M.jalan?.[u]?.hari?.length === 3 && M.exit?.[u] && Object.values(M.exit[u]).every((x) => angka(x, 4))) && Array.isArray(M.sebar) && !!M.batas?.p && !!M.batas?.r && Array.isArray(M.rentang) && M.rentang.length === NT && Array.isArray(M.ihsg);
  const utuh = (j) => !!j && j.v === 1 && /^\d{4}-\d\d-\d\d$/.test(j.day) && utuhModel(j.m) && !!j.d && Object.keys(j.d).length >= 50 && Object.values(j.d).every((x) => angka(x, NT + CIRI.length)) && !!j.h && Object.keys(j.d).every((k) => j.h[k] > 0);
  // Berapa tahun 20 teratas lebih baik dari semua saham, untuk ukuran ke-i (0 menyentuh target, 1 turun 30%, 2 median, 3 rata-rata, 4 untung). Risiko: lebih rendah lebih baik
  const unggul = (thn, i) => thn.filter((x) => (i === 1 ? x[1 + i] < x[6 + i] : x[1 + i] > x[6 + i])).length;
  // Kelompok peluang tempat p berada: [batas bawah, kejadian, nyatanya %, tahun terendah %, tahun tertinggi %, batas atas]
  const kelompok = (M, k, p) => { const l = M.rentang[no[k]]; let i = l.length - 1; while (i > 0 && p < l[i][0]) i--; return l[i] ? [...l[i], l[i + 1]?.[0] ?? null] : null; };
  return { CIRI, TUJUAN, NT, no, sig, skor, peluang, rapikan, rasio, KELOMPOK, sebab, susun, utuh, utuhModel, unggul, kelompok };
})();
if (typeof module !== 'undefined') module.exports = BAGGERH;
