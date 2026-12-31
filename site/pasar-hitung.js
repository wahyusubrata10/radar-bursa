/* Hitungan layar Overview di menu Pasar: indeks sektoral, foreign flow, advancer/decliner, dan money flow antar sektor. Dipakai HP dan pipeline/pasar.cjs */
'use strict';
const PASARH = (() => {
  // [kode Yahoo, nama, sektor di aplikasi]; sebelas pertama indeks sektoral BEI
  const INDEKS = [['IDXENERGY.JK', 'IDX Energy', 'Energi'], ['IDXBASIC.JK', 'IDX Basic Materials', 'Barang Baku'], ['IDXINDUST.JK', 'IDX Industrials', 'Perindustrian'], ['IDXNONCYC.JK', 'IDX Consumer Non-Cyclicals', 'Konsumen Primer'], ['IDXCYCLIC.JK', 'IDX Consumer Cyclicals', 'Konsumen Non-Primer'], ['IDXHEALTH.JK', 'IDX Healthcare', 'Kesehatan'], ['IDXFINANCE.JK', 'IDX Financials', 'Keuangan'], ['IDXPROPERT.JK', 'IDX Properties & Real Estate', 'Properti'], ['IDXTECHNO.JK', 'IDX Technology', 'Teknologi'], ['IDXINFRA.JK', 'IDX Infrastructures', 'Infrastruktur'], ['IDXTRANS.JK', 'IDX Transportation & Logistic', 'Transportasi'], ['^JKLQ45', 'LQ45', ''], ['IDX30.JK', 'IDX30', ''], ['IDXSMC-LIQ.JK', 'IDX SMC Liquid', '']];
  const senin = (t) => { const d = new Date(t), g = (d.getUTCDay() + 6) % 7; return new Date(d - g * 864e5).toISOString().slice(0, 10); };
  // Return dari catatan closing sendiri: n hari bursa ke belakang. L: [[tanggal, closing]] urut
  const mundur = (L, n) => (L.length > n && L[L.length - 1 - n][1] > 0 ? (L[L.length - 1][1] / L[L.length - 1 - n][1] - 1) * 100 : null);
  // Rata-rata return tertimbang market cap awal; saham tanpa market cap atau return tidak ikut
  function tertimbang(l, k) { let a = 0, b = 0; for (const s of l) { const c = s.f && s.f.mc, r = s[k]; if (!(c > 0) || !Number.isFinite(r) || r <= -100) continue; const w = c / (1 + r / 100); a += w * (r / 100); b += w; } return b ? (a / b) * 100 : null; }
  /* Foreign flow per minggu, terbaru di belakang: [senin, net, jenis]. jenis 2 total sepekan dari sumber, 1 jumlah harian lengkap, 0 harian belum lengkap; lalu hari yang tercatat dan hari bursa pekan itu. bursa: daftar hari bursa.
     Sumber menghitung sepekan sebagai lima hari bursa, jadi totalnya tidak dipakai untuk pekan yang terpotong libur */
  function pekan(hari, minggu, bursa) {
    const M = new Map(), H = new Set(bursa); for (const [t, x] of Object.entries(hari)) if (x.n) { const k = senin(t), a = M.get(k) || M.set(k, { n: 0, h: 0 }).get(k); a.n += x.n; a.h++; } const jml = new Map(); for (const t of H) jml.set(senin(t), (jml.get(senin(t)) || 0) + 1);
    const o = [...M].map(([k, a]) => [k, a.n, +(jml.get(k) > 0 && a.h >= jml.get(k)), a.h, jml.get(k) || 0]); for (const [t, x] of Object.entries(minggu)) if (x.n) { const k = senin(t); if (jml.get(k) < 5 && t <= bursa[bursa.length - 1] && k >= bursa[0]) continue; const i = o.findIndex((y) => y[0] === k); if (i >= 0) o[i] = [k, x.n, 2, 5, 5]; else o.push([k, x.n, 2, 5, 5]); } return o.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }
  /* Slot berurutan untuk chart: 20 hari bursa atau 12 minggu terakhir, null bila tidak ada laporan */
  function slot(j, r) {
    if (r === 'h') { const m = new Map(j.hari.map((x) => [x[0], x])), l = [...new Set([...(j.bursa || []), ...j.hari.map((x) => x[0]).filter((t, i, a) => i === a.length - 1 || t > ((j.bursa || []).at(-1) || ''))])].sort().slice(-20); while (l.length > 1 && !m.has(l[0])) l.shift(); return l.map((t) => (m.has(t) ? [t, m.get(t)[1], m.get(t)[3] || 0] : [t, null, 0])); }
    const m = new Map(j.minggu.map((x) => [x[0], x])), z = j.minggu.at(-1); if (!z) return []; const l = []; for (let i = 11; i >= 0; i--) l.push(new Date(Date.parse(z[0]) - i * 6048e5).toISOString().slice(0, 10)); while (l.length > 1 && !m.has(l[0])) l.shift(); return l.map((t) => (m.has(t) ? m.get(t) : [t, null, 0]));
  }
  const sebaran = (l) => l.reduce((a, s) => { if (s.d > 0) a[0]++; else if (s.d < 0) a[1]++; else a[2]++; return a; }, [0, 0, 0]);
  /* Money flow antar sektor, rata-rata per hari dari 20 hari. l: [{ s, sec, n: tekanan x nilai, v: nilai transaksi }], keduanya rata-rata rupiah per hari. Perkiraan dari harga dan volume, bukan data broker */
  function alir(l) { const M = {}; for (const s of l) { if (!s.sec || !(s.v > 0) || !Number.isFinite(s.n)) continue; const a = (M[s.sec] ||= { sec: s.sec, n: 0, v: 0, j: 0, l: [] }), x = s.n; a.n += x; a.v += s.v; a.j++; a.l.push([s.s, x]); } return Object.values(M).filter((a) => a.j >= 3).map((a) => ({ sec: a.sec, n: Math.round(a.n), l: a.l.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).filter((x) => x[1] * a.n > 0).slice(0, 3).map((x) => x[0]) })).sort((a, b) => b.n - a.n); }
  const daftar = (l) => Array.isArray(l) && l.every((x) => Array.isArray(x) && /^[A-Z]{4}$/.test(x[0]) && x[1] > 0), tgl = (t) => /^\d{4}-\d\d-\d\d$/.test(t);
  const utuh = (j) => !!j && j.v === 1 && Array.isArray(j.ix) && j.ix.every((x) => Array.isArray(x) && x.length === 6 && typeof x[0] === 'string' && x[1] > 0 && [2, 3, 4].every((i) => x[i] === null || Number.isFinite(x[i])) && tgl(x[5])) && Array.isArray(j.bursa) && j.bursa.every(tgl) && Array.isArray(j.hari) && j.hari.every((x) => tgl(x[0]) && Number.isFinite(x[1])) && Array.isArray(j.minggu) && j.minggu.every((x) => tgl(x[0]) && Number.isFinite(x[1])) && Array.isArray(j.sek) && j.sek.every((x) => typeof x.sec === 'string' && Number.isFinite(x.n) && Array.isArray(x.l) && x.l.every((y) => /^[A-Z]{4}$/.test(y))) && Array.isArray(j.saham) && j.saham.every((x) => tgl(x.t) && daftar(x.b) && daftar(x.j) && Array.isArray(x.u) && x.u.every((u) => /^https:\/\/www\.cnbcindonesia\.com\//.test(u)));
  return { INDEKS, senin, mundur, tertimbang, pekan, slot, sebaran, alir, utuh };
})();
if (typeof module !== 'undefined') module.exports = PASARH;
