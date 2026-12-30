/* Strategy Lab: portofolio dari bobot faktor, dihitung di HP dari panel bulanan (pipeline/lab.cjs). Tidak menyentuh layar.
   Panel: tiap bulan sejak 2010, persentil 10 faktor untuk semua saham BEI bertransaksi min. Rp1 miliar sehari, dan return sampai pengecekan berikutnya */
'use strict';
const LABH = (() => {
  // [kode, nama, keterangan]. Urutannya sama dengan kolom panel, jangan diubah
  const F = [['per', 'PER rendah', 'Laba tinggi terhadap harga.'], ['pbv', 'PBV rendah', 'Ekuitas tinggi terhadap harga.'], ['tumbuh', 'Growth', 'Pertumbuhan laba dan revenue.'], ['roe', 'ROE', 'Laba terhadap ekuitas.'], ['yield', 'Dividend yield', 'Dividen 12 bulan terakhir.'], ['m12', 'Momentum 12 bulan', 'Return 12 bulan, tanpa bulan terakhir.'], ['m6', 'Momentum 6 bulan', 'Return 6 bulan.'], ['high', 'Dekat high 52 minggu', 'Jarak ke harga tertinggi setahun.'], ['vol', 'Volatilitas rendah', 'Gerak harian paling tenang.'], ['pull', 'Pullback 1 bulan', 'Turun paling dalam bulan ini.']];
  const NF = F.length, LAPOR = 4, BELI = .004, JUAL = .005, KANDIDAT = 20, AWALAN = 30, KALI = 5000, MAKS = 5, PILIH = { n: [5, 10, 20], ulang: [1, 3], likuid: [0, 1, 2] };
  const AWAL = { w: [0, 0, 0, 0, 0, 5, 0, 0, 0, 0], n: 10, ulang: 1, likuid: 0, tren: 1, pasar: 0 };
  // Strategi dari simpanan tidak dipercaya begitu saja
  const bersih = (s) => { if (!s || !Array.isArray(s.w)) return null; const w = F.map((_, i) => { const x = Math.round(+s.w[i]); return x >= 0 && x <= MAKS ? x : 0; }); if (!w.some((x) => x)) return null; return { w, n: PILIH.n.includes(s.n) ? s.n : 10, ulang: PILIH.ulang.includes(s.ulang) ? s.ulang : 1, likuid: PILIH.likuid.includes(s.likuid) ? s.likuid : 0, tren: s.tren ? 1 : 0, pasar: s.pasar ? 1 : 0 }; };
  // Bobot 2,4 sama dengan 1,2: dianggap satu strategi yang sama
  const kunci = (s) => { const g = (a, b) => (b ? g(b, a % b) : a), d = s.w.reduce(g, 0) || 1; return [s.w.map((x) => x / d).join(','), s.n, s.ulang, s.likuid, s.tren, s.pasar].join('|'); };
  const nama = (s) => { const l = s.w.map((x, i) => [x, i]).filter((x) => x[0]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => F[x[1]][1].replace(' rendah', '').replace('Dekat high 52 minggu', 'High 52 minggu').replace(' bulan', 'B')); return l.length ? l.slice(0, 3).join(' + ') + (l.length > 3 ? ` +${l.length - 3}` : '') : 'Tanpa faktor'; };
  const b64 = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  // { kode, t, n, ihsg, semua, naik, k, f, r, g } -> panel siap hitung. Bulan terakhir = potret hari ini, belum punya return
  const buka = (j) => { const o = [0]; for (const x of j.n) o.push(o.at(-1) + x); const kb = b64(j.k), rb = b64(j.r); if (kb.length !== o.at(-1) * 2 || rb.length !== kb.length) throw new Error('panel'); const k = new Uint16Array(kb.length / 2), r = new Float64Array(rb.length / 2); for (let i = 0; i < k.length; i++) k[i] = kb[2 * i] | (kb[2 * i + 1] << 8); for (let i = 0; i < r.length; i++) { const x = rb[2 * i] | (rb[2 * i + 1] << 8); r[i] = Math.exp((x > 32767 ? x - 65536 : x) / KALI) - 1; } const f = b64(j.f), g = b64(j.g); if (f.length !== o.at(-1) * NF || g.length !== o.at(-1)) throw new Error('panel'); const M = j.t.length - 1, ada = []; for (let m = 0; m <= M; m++) { let n = 0; const a = new Array(NF).fill(0); for (let i = o[m]; i < o[m + 1]; i++) if (g[i] & 1) { n++; for (let q = 0; q < NF; q++) if (f[i * NF + q]) a[q]++; } ada.push(a.map((x) => x >= n * .5 && n >= KANDIDAT)); } return { ...j, o, k, r, f, g, M, ada, nk: j.kode.length }; };
  /* Urutan saham bulan m: hanya yang lolos filter dan punya semua faktor yang dipakai. -> [[indeks baris, skor 0-100]]. null: faktornya belum punya data bulan itu */
  const urutan = (P, S, m) => { const A = []; let W = 0; for (let q = 0; q < NF; q++) if (S.w[q]) { if (!P.ada[m][q]) return null; A.push(q); W += S.w[q]; } const l = [], { f, g } = P; baris: for (let i = P.o[m]; i < P.o[m + 1]; i++) { if (!(g[i] & 1) || (S.tren && !(g[i] & 2)) || (g[i] >> 2) < S.likuid) continue; let s = 0; for (const q of A) { const x = f[i * NF + q]; if (!x) continue baris; s += S.w[q] * (x - 1); } l.push([i, s / W]); } return l.sort((a, b) => b[1] - a[1] || P.k[a[0]] - P.k[b[0]]); };
  // Kurang dari ini, portofolionya cash. Dipakai backtest dan potret hari ini
  const butuh = (S) => Math.min(KANDIDAT, S.n * 2);
  /* Backtest. Dicek tiap `ulang` bulan: beli closing besoknya, bobot sama, saham lama ditahan selama peringkatnya masih 3x jumlah saham. pilih(m): urutan pengganti (portofolio acak). dari: mulai dari nol di bulan ini
     -> { r: [return per bulan | null], m0: bulan pertama yang bisa dihitung, isi: indeks saham portofolio terakhir, ganti: rata-rata porsi yang diganti per bulan, kas: jumlah bulan tanpa saham } */
  const jalan = (P, S, pilih, dari = 0) => {
    const r = new Array(P.M).fill(null), pos = new Int32Array(P.nk).fill(-1); let m0 = -1, W = new Map(), l = [], ganti = 0, nb = 0, kas = 0;
    for (let m = dari; m < P.M; m++) {
      const cek = m0 < 0 || (m - m0) % S.ulang === 0; let beli = 0, jual = 0;
      if (cek) { const u = pilih ? pilih(m) : urutan(P, S, m); if (m0 < 0 && (!u || u.length < (dari ? butuh(S) : KANDIDAT))) continue; if (m0 < 0) m0 = m;
        const baru = []; if (u && u.length >= butuh(S) && !(S.pasar && !P.naik[m])) { const no = new Map(); u.forEach((x, i) => no.set(P.k[x[0]], i)); for (const k of l.filter((k) => no.has(k) && no.get(k) < S.n * 3).sort((a, b) => no.get(a) - no.get(b))) if (baru.length < S.n) baru.push(k); const ada = new Set(baru); for (const [i] of u) { if (baru.length >= S.n) break; if (!ada.has(P.k[i])) baru.push(P.k[i]); } }
        const w = 1 / S.n, isi = new Set(baru); for (const k of baru) beli += Math.max(0, w - (W.get(k) || 0)); for (const [k, v] of W) jual += Math.max(0, v - (isi.has(k) ? w : 0)); W = new Map(baru.map((k) => [k, w])); l = baru; }
      for (let i = P.o[m]; i < P.o[m + 1]; i++) pos[P.k[i]] = i; let g = 0; const V = []; for (const [k, v] of W) { const i = pos[k], y = i >= P.o[m] && i < P.o[m + 1] ? P.r[i] : 0; g += v * y; V.push([k, v * (1 + y)]); } for (const x of V) x[1] /= 1 + g; W = new Map(V);
      r[m] = g - beli * BELI - jual * JUAL; ganti += jual; nb++; if (!l.length) kas++;
    }
    return { r, m0, isi: l, ganti: nb ? ganti / nb : 0, kas };
  };
  // Hasil sesungguhnya sejak disimpan: portofolio baru dibeli di pengecekan pertama sesudah tanggal t
  const live = (P, S, t) => { const a = P.t.findIndex((x, i) => i < P.M && x > t); if (a < 0) return null; const h = jalan(P, S, null, a); return h.m0 < 0 ? { kas: 1 } : { r: gabung(h.r, h.m0) - 1, i: gabung(P.ihsg, h.m0) - 1, t: P.t[h.m0] }; };
  const gabung = (r, a = 0, z = r.length) => { let n = 1; for (let i = a; i < z; i++) n *= 1 + (r[i] || 0); return n; }, perThn = (r, a, z = r.length) => (z > a ? gabung(r, a, z) ** (12 / (z - a)) - 1 : null);
  const turun = (r, a = 0) => { let n = 1, p = 1, d = 0; for (let i = a; i < r.length; i++) { n *= 1 + (r[i] || 0); p = Math.max(p, n); d = Math.min(d, n / p - 1); } return d; };
  // Selisih terhadap rata-rata semua saham tiap tahun kalender. Tahun yang kurang dari 6 bulan digabung ke tahun sebelumnya tidak dilakukan: dilewati
  const tahunan = (P, r, a) => { const o = new Map(); for (let m = a; m < P.M; m++) { const y = P.t[m].slice(0, 4); (o.get(y) || o.set(y, [1, 1, 0]).get(y)); const x = o.get(y); x[0] *= 1 + (r[m] || 0); x[1] *= 1 + P.semua[m]; x[2]++; } return [...o].filter(([, x]) => x[2] >= 6).map(([y, x]) => [+y, x[0] - 1, x[1] - 1]); };
  /* Portofolio acak dengan aturan yang sama (jumlah saham, jadwal, filter), sahamnya diundi ulang tiap 12 bulan supaya fee-nya setara. -> return per tahun, terurut */
  const acak = (P, S, a, N = 200, biji = 7) => { let x = biji; const ru = () => ((x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff), l = [], F0 = { ...S, w: S.w.map(() => 0) }, dasar = []; for (let m = a; m < P.M; m++) dasar[m] = urutan(P, F0, m).map((q) => q[0]); for (let s = 0; s < N; s++) { let u = new Float64Array(P.nk), th = -1; const h = jalan(P, S, (m) => { if (m < a) return null; const t = Math.floor((m - a) / 12); if (t !== th) { th = t; for (let i = 0; i < P.nk; i++) u[i] = ru(); } return dasar[m].map((i) => [i, u[P.k[i]]]).sort((p, q) => q[1] - p[1]); }); l.push(perThn(h.r, a)); } return l.sort((p, q) => p - q); };
  // Kuantil sebaran normal baku, dicari dengan membagi dua
  const cdf = (x) => { const t = 1 / (1 + .2316419 * Math.abs(x)), p = Math.exp((-x * x) / 2) * .3989422804 * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; }, invers = (q) => { let a = -8, b = 8; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (cdf(m) < q) a = m; else b = m; } return (a + b) / 2; };
  /* Batas keberuntungan: dari n strategi tanpa informasi, yang terbaik melewatinya hanya dengan peluang sekitar 5%. n = percobaan di HP ini ditambah AWALAN, karena template dan aturannya dipilih sesudah riset */
  const batas = (l, n) => { const m = l.reduce((a, x) => a + x, 0) / l.length, sd = Math.sqrt(l.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, l.length - 1)); return m + sd * invers(.95 ** (1 / (AWALAN + Math.max(0, n)))); };
  // Dua periode: sebelum dan sejak 2018. null kalau salah satunya kurang dari 2 tahun
  const belah = (P, r, m0) => { const c = P.t.findIndex((t) => t >= '2018'); return c - m0 < 24 || P.M - c < 24 ? null : [[m0, c], [c, P.M]].map(([a, z]) => [perThn(r, a, z), perThn(P.semua, a, z)]); };
  const kalahkan = (l, v) => l.filter((x) => x < v).length / l.length;
  // Potret hari ini: portofolio kalau disusun sekarang dari nol
  const kini = (P, S) => { const u = urutan(P, S, P.M); return !u ? null : { u: u.slice(0, S.n).map(([i, s]) => [P.kode[P.k[i]], s, i]), n: u.length, kas: u.length < butuh(S) ? 'sepi' : S.pasar && !P.naik[P.M] ? 'pasar' : '' }; };
  return { F, NF, LAPOR, BELI, JUAL, KANDIDAT, AWALAN, KALI, MAKS, PILIH, AWAL, bersih, kunci, nama, buka, urutan, jalan, gabung, perThn, turun, tahunan, acak, batas, belah, butuh, live, kalahkan, kini };
})();
if (typeof module !== 'undefined') module.exports = LABH;
