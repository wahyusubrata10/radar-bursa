/* Skor fundamental dari laporan tahunan: Piotroski F-Score (2000), Altman Z''-Score untuk perusahaan non-manufaktur (1995), dan dua angka peringkat Greenblatt (EV/EBIT dan ROIC).
   Laba, EBIT, dan utang dihitung 100% milik grup, jadi ekuitas, modal, dan EV-nya juga memuat kepentingan non-pengendali (NCI). Laba operasi yang dihentikan tidak dihitung.
   Dipakai pipeline/keuangan.cjs (menghitung) dan site/skor.js (menampilkan), jadi definisinya satu di sini. */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.SKORH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, HARI = 864e5, gap = (a, b) => (Date.parse(a) - Date.parse(b)) / HARI;
  // [kunci, nama, satuan, syarat]
  const F = [['roa', 'ROA', '%', 'Positif'], ['cfo', 'Arus kas operasi / aset', '%', 'Positif'], ['droa', 'Perubahan ROA', '%', 'Naik dari tahun sebelumnya'], ['akrual', 'Arus kas operasi vs laba', 'x', 'Arus kas di atas laba bersih'], ['utang', 'Utang / aset', '%', 'Turun atau tanpa utang'], ['cr', 'Current ratio', 'x', 'Naik'], ['saham', 'Saham beredar', 'jt', 'Tidak bertambah'], ['gm', 'Gross margin', '%', 'Naik'], ['at', 'Asset turnover', 'x', 'Naik']];
  const GRUP = [['Profitabilitas', 0, 4], ['Leverage dan likuiditas', 4, 7], ['Efisiensi', 7, 9]], ZONA = [2.6, 1.1];
  const zona = (z) => (z == null ? null : z > ZONA[0] ? 'aman' : z >= ZONA[1] ? 'abu' : 'bahaya');
  const bulat = (x, n = 5) => (ada(x) ? +x.toPrecision(n) : null);
  const selesai = (r) => (r.F == null && r.z == null && r.ev == null ? null : r);
  // raw: {cur, d} dari pipeline/fund.cjs. o: { hari, bank, keu: sektor keuangan, mc: market cap dalam mata uang laporan atau NaN, splits: [[tanggal, kali]] }
  function nilai(raw, o) {
    if (!raw || !raw.d) return null; const d = raw.d, ambil = (p, ks) => { for (const k of ks) if ((d[p + k] || []).length) return d[p + k]; return []; };
    const JNS = { ni: ['NetIncomeCommonStockholders', 'NetIncome'], ta: ['TotalAssets'], ocf: ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'], debt: ['TotalDebt'], ca: ['CurrentAssets'], cl: ['CurrentLiabilities'], sh: ['OrdinarySharesNumber'], gp: ['GrossProfit'], rev: ['OperatingRevenue', 'TotalRevenue'], eq: ['StockholdersEquity'], eg: ['TotalEquityGrossMinorityInterest'], nt: ['NetIncomeIncludingNoncontrollingInterests'], dis: ['NetIncomeDiscontinuousOperations'], re: ['RetainedEarnings'], op: ['OperatingIncome'] };
    const pada = (k, t) => { const x = t && ambil('annual', JNS[k]).find((z) => z[0] === t); return x ? x[1] : NaN; }, tgl = ambil('annual', JNS.ta).map((x) => x[0]).filter((t) => ada(pada('ni', t))), lalu = (t) => t && [...tgl].reverse().find((x) => { const g = gap(t, x); return g > 330 && g < 400; });
    const t = tgl.at(-1); if (!t || gap(o.hari, t) > 560) return null; const u = lalu(t), v = lalu(u), r = { t };
    if (u && !o.bank && !o.keu) {
      const V0 = (k, i) => pada(k, [t, u, v][i]), henti = (i) => V0('dis', i) || 0, V = (k, i) => (k === 'ni' ? V0('ni', i) - henti(i) : k === 'nt' ? (ada(V0('nt', i)) ? V0('nt', i) : V0('ni', i)) - henti(i) : V0(k, i)), bagi = (a, b) => (ada(a) && ada(b) && b > 0 ? a / b : NaN), roa = [bagi(V('ni', 0), V('ta', 1)), bagi(V('ni', 1), V('ta', 2))], cfo = [bagi(V('ocf', 0), V('ta', 1)), bagi(V('ocf', 1), V('ta', 2))], lev = [0, 1].map((i) => bagi(V('debt', i), V('ta', i))), cr = [0, 1].map((i) => bagi(V('ca', i), V('cl', i))), gm = [0, 1].map((i) => bagi(V('gp', i), V('rev', i))), at = [bagi(V('rev', 0), V('ta', 1)), bagi(V('rev', 1), V('ta', 2))];
      // Pemecahan saham di antara dua laporan bukan penerbitan saham. Sebagian deret sudah disesuaikan sumber, jadi dipakai yang paling dekat ke 1. Toleransi 0,5% untuk program saham karyawan
      const k = (o.splits || []).filter(([w]) => w > u && gap(w, t) <= 120).reduce((a, x) => a * x[1], 1), x0 = V('sh', 0) / V('sh', 1), sh = Math.abs(Math.log(x0 / k)) < Math.abs(Math.log(x0)) ? [V('sh', 0) / k, V('sh', 1)] : [V('sh', 0), V('sh', 1)];
      const cek = (ok, l) => (l.every(ada) ? (ok ? 1 : 0) : null), naik = (l) => [cek(l[0] > l[1], l), ...l], P = (l) => l.map((x) => x * 100);
      const L = [[cek(roa[0] > 0, [roa[0]]), ...P(roa)], [cek(cfo[0] > 0, [cfo[0]]), ...P(cfo)], naik(P(roa)), [cek(V('ocf', 0) > V('nt', 0), [V('ocf', 0), V('nt', 0)]), V('nt', 0) > 0 ? V('ocf', 0) / V('nt', 0) : NaN, NaN], [cek(lev[0] < lev[1] || (lev[0] === 0 && lev[1] === 0), lev), ...P(lev)], naik(cr), [cek(sh[0] <= sh[1] * 1.005, sh), sh[0] / 1e6, sh[1] / 1e6], naik(P(gm)), naik(at)];
      const n = L.filter((x) => x[0] != null).length; if (n >= 8) { r.f = L.map((x) => [x[0], bulat(x[1]), bulat(x[2])]); r.F = L.filter((x) => x[0] === 1).length; r.n = n; if (L[0][0] === 0) r.rugi = 1; }
    }
    if (!o.bank && !o.keu) {
      const eg = pada('eg', t), ta = pada('ta', t), eq = ada(eg) ? eg : pada('eq', t), kw = ta - eq, x = [(pada('ca', t) - pada('cl', t)) / ta, pada('re', t) / ta, pada('op', t) / ta, eq / kw]; if (ta > 0 && kw > 0 && x.every(ada)) { r.z = bulat(6.56 * x[0] + 3.26 * x[1] + 6.72 * x[2] + 1.05 * x[3], 4); r.x = x.map((y) => bulat(y, 4)); }
      // Dua belas bulan terakhir dan neraca terbaru, sama seperti rasio lain di aplikasi
      const baru = (k) => { const a = ambil('annual', JNS[k]).at(-1), q = ambil('quarterly', JNS[k]).at(-1); return !q ? a : !a || q[0] >= a[0] ? q : a; }, tt = ambil('trailing', JNS.op).at(-1), ya = ambil('annual', JNS.op).at(-1), qs = ambil('quarterly', JNS.op).slice(-4), op = [tt, qs.length === 4 && gap(qs[3][0], qs[0][0]) < 290 ? [qs[3][0], qs.reduce((a, z) => a + z[1], 0)] : null, ya].filter(Boolean).sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))[0];
      const N = (k) => { const z = baru(k); return z && gap(o.hari, z[0]) < 560 ? z[1] : NaN; }, utang = ada(N('debt')) ? N('debt') : 0, kas = (baruKas() || [])[1], sama = baru('eq') && baru('eg') && baru('eq')[0] === baru('eg')[0], nci = sama ? Math.max(0, N('eg') - N('eq')) : NaN, ev = o.mc + (nci || 0) + utang - kas, ic = N('eq') + (nci || 0) + utang - kas, ebit = op && gap(o.hari, op[0]) < 560 ? op[1] : NaN;
      function baruKas() { const f = (p) => ambil(p, ['CashCashEquivalentsAndShortTermInvestments', 'CashAndCashEquivalents']).at(-1), a = f('annual'), q = f('quarterly'); return !q ? a : !a || q[0] >= a[0] ? q : a; }
      // Neraca NCI tidak tersedia dan porsi labanya besar: kedua rasio akan terlalu bagus, jadi dikosongkan
      const pi = pada('ni', t), pt = pada('nt', t); if (!ada(nci) && ada(pi) && ada(pt) && Math.abs(pt - pi) > .1 * Math.abs(pt)) { r.nci = 1; return selesai(r); }
      // Kas melebihi utang dan ekuitas: penyebutnya negatif, rasionya tidak bermakna
      if (ebit > 0 && ev <= 0) r.en = 1; if (ebit > 0 && ev > 0) r.ev = bulat(ev / ebit, 4); if (ada(ebit) && ic > 0 && N('ta') > 0 && ic > .05 * N('ta')) r.ic = bulat((ebit / ic) * 100, 4);
    }
    return selesai(r);
  }
  // Butir ringkas untuk daftar: [F, n, Z, EV/EBIT, ROIC, 1 bila tahun buku terakhir rugi]
  const ringkas = (r) => [r.F ?? null, r.n ?? null, r.z ?? null, r.ev ?? null, r.ic ?? null, r.rugi || 0], utuh = (b) => Array.isArray(b) && b.length === 6 && b.every((x) => x === null || ada(x)) && [b[0], b[1]].every((x) => x === null || (x >= 0 && x <= 9));
  // Greenblatt: jumlah dua peringkat, yang termurah dan yang paling menguntungkan. l: [{ s, ev, ic }]
  function greenblatt(l) {
    const a = l.filter((x) => x.ev > 0 && x.ic != null), urut = (k, arah) => { const m = new Map(); [...a].sort((x, y) => arah * (x[k] - y[k])).forEach((x, i, z) => m.set(x, i && z[i - 1][k] === x[k] ? m.get(z[i - 1]) : i + 1)); return m; }, E = urut('ev', 1), R = urut('ic', -1);
    return a.map((x) => ({ ...x, re: E.get(x), rr: R.get(x), r: E.get(x) + R.get(x) })).sort((x, y) => x.r - y.r || x.ev - y.ev);
  }
  return { F, GRUP, ZONA, zona, nilai, ringkas, utuh, greenblatt };
});
