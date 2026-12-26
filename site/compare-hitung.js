/* Hitungan Compare: metrik, siapa yang unggul, dan return dari titik awal yang sama. Tanpa layar, supaya bisa diuji */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.COMPAREH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, MAKS = 4;
  /* [nama, nilai dari saham, cara tulis, arah: 1 besar lebih baik, -1 kecil lebih baik, 0 tidak dinilai, sah: nilai yang boleh dibandingkan, semua: dinilai hanya bila berlaku untuk semua saham]. rc: persen lulus per aspek Report Card */
  const keu = (s) => s.sec === 'Keuangan', plus = (v) => v > 0, KELOMPOK = [
    ['Momentum', [['Dari 52W high', (s) => (s.hi > 0 ? (s.p / s.hi - 1) * 100 : null), 'pct', 1], ['Relative strength', (s) => s.x.rs, 'n', 1]]],
    ['Valuasi', [['PER', (s) => s.f.pe, 'x', -1, plus], ['PBV', (s) => s.f.pb, 'x', -1, plus], ['Dividend yield', (s) => s.f.div, 'p', 1]]],
    ['Kinerja', [['ROE', (s) => s.f.roe, 'p', 1], ['Net margin', (s) => s.f.nm, 'p', 1], ['Growth EPS', (s) => s.f.eps, 'pct', 1], ['Growth revenue', (s) => s.f.rev, 'pct', 1], ['DER', (s) => (keu(s) ? null : s.f.der), 'p', -1, (v) => v >= 0, true]]],
    ['Skor fundamental', [['F-Score', (s) => s.sk && s.sk[0], 'n', 1, undefined, true], ['Z-Score', (s) => s.sk && s.sk[2], 'd', 0], ['EV/EBIT', (s) => s.sk && s.sk[3], 'x', -1, plus, true], ['ROIC', (s) => s.sk && s.sk[4], 'p', 1, undefined, true]]],
    ['Risiko dan likuiditas', [['ATR harian', (s) => s.x.at, 'p', -1], ['Transaksi per hari', (s) => s.val, 'uang', 1], ['Market cap', (s) => s.f.mc, 'uang', 0]]]];
  // Return dari data saham, angka yang sama dengan halaman saham dan watchlist. Tidak dihitung ke jumlah unggul
  const RETURN = ['Return', [['1 hari', (s) => s.d, 'pct', 1], ['1 mgg', (s) => s.w, 'pct', 1], ['1 bln', (s) => s.m, 'pct', 1], ['3 bln', (s) => s.x && s.x.m3, 'pct', 1], ['1 thn', (s) => s.y, 'pct', 1]]];
  // Indeks yang terbaik. Kosong bila arahnya tidak dinilai, kurang dari dua nilai, atau semuanya tertulis sama
  function unggul(v, arah, sah = () => true, tulis = (x) => x, semua) { if (semua && !v.every(ada)) return []; const l = v.map((x, i) => [x, i]).filter(([x]) => ada(x) && sah(x)); if (!arah || l.length < 2 || new Set(l.map(([x]) => String(tulis(x)))).size < 2) return []; const b = l.reduce((a, x) => (arah * (x[0] - a[0]) > 0 ? x : a)), t = String(tulis(b[0])); return l.filter(([x]) => String(tulis(x)) === t).map((x) => x[1]); }
  // Return persen dari hari bersama pertama. l: [{ t: [hari], c: [harga] }], n: jumlah hari kalender ke belakang. Bursa berbeda: hari yang bolong memakai harga terakhir
  function deret(l, n, titik = 180) {
    if (!l.length || l.some((d) => !d || !d.t || d.t.length < 5)) return null; const akhir = Math.min(...l.map((d) => d.t.at(-1))), awal = Math.max(akhir - n, ...l.map((d) => d.t[0])); if (akhir - awal < 7) return null;
    let hari = [...new Set(l.flatMap((d) => d.t.filter((t) => t >= awal && t <= akhir)))].sort((a, b) => a - b); const k = Math.max(1, Math.ceil(hari.length / titik)); hari = hari.filter((_, i) => i % k === 0 || i === hari.length - 1);
    const v = l.map((d) => { let i = 0; const o = hari.map((t) => { while (i + 1 < d.t.length && d.t[i + 1] <= t) i++; return d.t[i] <= t ? d.c[i] : null; }), a = o.find((x) => x > 0); return o.map((x) => (x > 0 ? (x / a - 1) * 100 : null)); }); return { t: hari, v };
  }
  // Garis bantu yang bulat di antara dua nilai, paling banyak lima
  function kisi(lo, hi) { const L = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000], s = L.find((x) => (hi - lo) / x <= 4) || (hi - lo) / 4, o = []; for (let i = Math.ceil(lo / s); i * s <= hi; i++) o.push(i * s + 0); return o; }
  const kode = (l) => [...new Set(l)].slice(0, MAKS);
  return { KELOMPOK, RETURN, MAKS, unggul, deret, kisi, kode };
});
