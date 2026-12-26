// Laporan keuangan dari Yahoo (deret bertanggal, tanpa kunci). Angka turunan dihitung di sini supaya bisa dihitung untuk tanggal lampau.
const K = ['OperatingRevenue', 'TotalRevenue', 'NetIncomeCommonStockholders', 'NetIncome', 'StockholdersEquity', 'TotalDebt', 'OrdinarySharesNumber', 'OperatingIncome', 'GrossProfit', 'FreeCashFlow', 'OperatingCashFlow', 'CashDividendsPaid', 'CurrentAssets', 'CurrentLiabilities'];
const JENIS = [...new Set([...K, ...require('./periksa.cjs').JENIS])];
exports.VERSI = 2; // naikkan bila daftar jenis berubah, supaya simpanan lama diambil ulang
const TYPES = JENIS.flatMap((k) => ['annual' + k, 'quarterly' + k, 'trailing' + k]);
exports.fetch = async (get, y) => {
  const now = Math.floor(Date.now() / 1000);
  const hasil = []; for (let i = 0; i < TYPES.length; i += 48) { const j = await get(`https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(y)}?symbol=${encodeURIComponent(y)}&type=${TYPES.slice(i, i + 48).join(',')}&period1=${now - 6 * 31557600}&period2=${now}`); hasil.push(...((j.timeseries && j.timeseries.result) || [])); }
  const out = { cur: null, d: {} };
  for (const r of hasil) { const k = r.meta.type[0]; const a = (r[k] || []).filter((x) => x && x.reportedValue && Number.isFinite(x.reportedValue.raw)); if (!a.length) continue; out.cur = out.cur || a[a.length - 1].currencyCode || null; out.d[k] = a.map((x) => [x.asOfDate, x.reportedValue.raw]).sort((p, q) => (p[0] < q[0] ? -1 : 1)); }
  if (!Object.keys(out.d).length) throw new Error('laporan kosong');
  return out;
};
const DAY = 864e5, ok = Number.isFinite, gap = (a, b) => (Date.parse(a) - Date.parse(b)) / DAY;
// Laporan dianggap baru diketahui publik sekian hari setelah tanggalnya (dipakai saat menghitung tanggal lampau)
exports.LAG = { quarterly: 60, trailing: 60, annual: 100 };
/* Jumlah saham yang turun lebih dari 30% antara dua laporan berurutan hampir pasti salah catat di sumber: buyback sebesar itu tidak terjadi dalam setahun (LPPF, GIAA, AGRO, BBRM).
   Market cap, PER, dan PBV-nya tidak ditampilkan. Reverse split yang tercatat dikecualikan */
exports.sahamJanggal = (raw, splits = [], hari) => { const l = ['annual', 'quarterly'].flatMap((p) => ((raw && raw.d[p + 'OrdinarySharesNumber']) || []).filter((x) => x[1] > 0 && (!hari || gap(hari, x[0]) >= exports.LAG[p]))).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); return l.some((x, i) => i > 0 && x[1] / l[i - 1][1] < .7 && !splits.some(([w, k]) => k < 1 && w > l[i - 1][0])); };
// o: {price, fx (mata uang laporan ke mata uang harga), date 'YYYY-MM-DD' untuk masa lalu, noVal: harga tidak sebanding dengan jumlah saham, splits: [[tanggal, kali]] pemecahan saham}
exports.derive = (raw, o) => {
  if (!raw) return null;
  const cut = (p, k) => { let a = raw.d[p + k] || []; if (o.date) a = a.filter((x) => gap(o.date, x[0]) >= exports.LAG[p]); return a; };
  const last = (a) => a[a.length - 1];
  const newest = (k) => { const q = last(cut('quarterly', k)), y = last(cut('annual', k)); return !q ? y : !y ? q : q[0] >= y[0] ? q : y; };
  // Setahun terakhir: angka 'trailing' bila ada, kalau tidak empat kuartal berurutan, kalau tidak laporan tahunan
  const ttm = (k) => {
    const t = last(cut('trailing', k)), q = cut('quarterly', k), y = last(cut('annual', k)); const cand = [];
    if (t) cand.push(t); if (y) cand.push(y); const f = q.slice(-4); if (f.length === 4 && gap(f[3][0], f[0][0]) < 290) cand.push([f[3][0], f.reduce((a, x) => a + x[1], 0)]);
    return cand.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))[0];
  };
  // Dibanding kuartal yang sama tahun lalu; kalau tidak ada, dua laporan tahunan terakhir
  const yoy = (k) => {
    const q = cut('quarterly', k), n = last(q), ya = cut('annual', k), th = last(ya);
    // Sejak awal tahun buku dibanding bulan yang sama tahun lalu. Tahun lalu = laporan setahun dikurangi kuartal sesudahnya
    if (n && th && n[0] > th[0]) { const kini = q.filter((x) => x[0] > th[0]), m = Math.round(gap(n[0], th[0]) / 91.3), ekor = q.filter((x) => x[0] <= th[0] && gap(n[0], x[0]) < 350); const st = last(cut('trailing', k)), jml = [...kini, ...ekor].reduce((a, x) => a + x[1], 0), cocok = !st || st[0] !== n[0] || Math.abs(jml - st[1]) <= 0.1 * Math.abs(st[1]); /* kuartal Yahoo kadang tidak utuh */ if (cocok && m < 4 && kini.length === m && ekor.length === 4 - m) { const p = th[1] - ekor.reduce((a, x) => a + x[1], 0); return p > 0 ? (kini.reduce((a, x) => a + x[1], 0) / p - 1) * 100 : NaN; } }
    if (n) { const x = ya.find((y) => y[0] === n[0]), l = ya.find((y) => Math.abs(gap(n[0], y[0]) - 365) < 20); if (x && l) return l[1] > 0 ? (x[1] / l[1] - 1) * 100 : NaN; } if (n) { const p = q.find((x) => Math.abs(gap(n[0], x[0]) - 365) < 20); if (p) return p[1] > 0 ? (n[1] / p[1] - 1) * 100 : NaN; }
    const y = cut('annual', k); if (y.length < 2) return NaN; const [p, c] = y.slice(-2); return p[1] > 0 ? (c[1] / p[1] - 1) * 100 : NaN;
  };
  const pick = (f, ...ks) => { for (const k of ks) { const r = f(k); if (Array.isArray(r) ? r : ok(r)) return r; } return undefined; };
  const v = (x) => (x ? x[1] : NaN); const today = o.date || new Date().toISOString().slice(0, 10);
  const niR = pick(ttm, 'NetIncomeCommonStockholders', 'NetIncome'), ni = v(niR), rev = v(pick(ttm, 'OperatingRevenue', 'TotalRevenue')), eq = v(newest('StockholdersEquity')), debt = v(newest('TotalDebt'));
  const fresh = niR && gap(today, niR[0]) < 560; if (!fresh) return null; // laporan terlalu tua untuk dinilai
  const fcf = v(ttm('FreeCashFlow')), ocf = v(ttm('OperatingCashFlow')), shR = newest('OrdinarySharesNumber'), sh = v(shR) * (o.splits || []).reduce((a, x) => (shR && x[0] > shR[0] && x[0] <= today ? a * x[1] : a), 1), ca = v(newest('CurrentAssets')), cl = v(newest('CurrentLiabilities')); const fx = o.fx;
  const mc = o.noVal || !ok(fx) || exports.sahamJanggal(raw, o.splits, o.date) ? NaN : sh * o.price; const div = last(cut('annual', 'CashDividendsPaid')), dv = div && gap(today, div[0]) < 560 ? Math.abs(div[1]) : NaN;
  const g = (a, b) => (ok(a) && ok(b) && b > 0 ? a / b : NaN);
  const usaha = v(ttm('OperatingIncome')), kuartal = last(cut('quarterly', 'NetIncomeCommonStockholders')) || last(cut('quarterly', 'NetIncome'));
  return { luar: ni > 0 && ok(usaha) && ni > 1.5 * usaha, rugiAkhir: !!kuartal && kuartal[1] < 0, minus: eq < 0, asOf: niR[0], revGrowth: pick(yoy, 'OperatingRevenue', 'TotalRevenue') ?? NaN, epsGrowth: pick(yoy, 'NetIncomeCommonStockholders', 'NetIncome') ?? NaN, epsQGrowth: NaN,
    roe: g(ni, eq) * 100, roa: NaN, netMargin: g(ni, rev) * 100, opMargin: g(v(ttm('OperatingIncome')), rev) * 100, grossMargin: g(v(ttm('GrossProfit')), rev) * 100, der: g(debt, eq) * 100, currentRatio: g(ca, cl),
    ocf: ocf * (fx || 1), fcf: fcf * (fx || 1), cash: NaN, sharesOut: sh, floatShares: NaN, marketCap: mc, pe: ni > 0 ? g(mc, ni * fx) : NaN, pb: g(mc, eq * fx), evEbitda: NaN, divYield: g(dv * fx, mc) * 100, beta: NaN, fcfYield: g(fcf * fx, mc) * 100, currency: raw.cur, source: 'Yahoo Finance', status: 'eod' };
};
