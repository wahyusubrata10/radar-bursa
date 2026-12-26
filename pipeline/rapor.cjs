/* Report Card: 30 kriteria per emiten, dari laporan keuangan, harga, dan median sektornya. node pipeline/rapor.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Keluaran: data/rapor.json { v, at, d: { KODE: '10-1…' } } untuk daftar dan screener, dan data/r/<KODE>.json { v, s, sek, n, c: [[hasil, nilai, batas, harga lulus, alasan]], l: nilai setahun lalu } saat dibuka.
   Median sektor dari 147 saham acuan (AS: 35 saham AS), sama dengan pembanding valuasi di skor. Kurang dari 5 saham di sektornya: median seluruh saham acuan */
const { jk: JK } = require('./emiten.cjs');
const fs = require('fs'), path = require('path'), F = require('./fund.cjs'), H = require('../site/rapor-hitung.js'), { tanpaDobel } = require('../site/dividen-hitung.js'), B = H.BATAS, ok = Number.isFinite, HARI = 864e5;
const gap = (a, b) => (Date.parse(a) - Date.parse(b)) / HARI, sig = (x) => (ok(x) ? +x.toPrecision(5) : null), rupa = (x) => +x.toPrecision(9), OCF = ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'], NI = ['NetIncomeCommonStockholders', 'NetIncome'], REV = ['OperatingRevenue', 'TotalRevenue'], DIV = ['CommonStockDividendPaid', 'CashDividendsPaid'];
exports.median = (l) => { const a = l.filter(ok).sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : NaN; };
const bagi = (a, b) => (ok(a) && ok(b) && b > 0 ? a / b : NaN);

/* Angka dari laporan yang sudah terbit pada tanggal o.date (atau hari ini). o sama dengan F.derive: {price, fx, date, noVal, splits} */
exports.angka = (raw, o) => {
  const f = raw && F.derive(raw, o); if (!f) return null; const hari = o.date || new Date().toISOString().slice(0, 10), d = raw.d;
  const deret = (p, ks) => { for (const k of ks) { let a = d[p + k] || []; if (o.date) a = a.filter((x) => gap(o.date, x[0]) >= F.LAG[p]); if (a.length) return a; } return []; }, segar = (x) => x && gap(hari, x[0]) < 560;
  const thn = (ks) => deret('annual', ks), akhir = (ks) => { const q = deret('quarterly', ks).at(-1), y = thn(ks).at(-1), x = !q ? y : !y ? q : q[0] >= y[0] ? q : y; return segar(x) ? x[1] : NaN; };
  const ttm = (ks) => { const q = deret('quarterly', ks).slice(-4), c = [deret('trailing', ks).at(-1), thn(ks).at(-1), q.length === 4 && gap(q[3][0], q[0][0]) < 290 ? [q[3][0], q.reduce((a, x) => a + x[1], 0)] : null].filter(segar).sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0)); return c[0] ? c[0][1] : NaN; };
  // CAGR dari dua laporan tahunan yang benar-benar berjarak 3 tahun
  const cagr = (ks) => { const a = thn(ks), z = a.at(-1), w = z && a.find((x) => Math.abs(gap(z[0], x[0]) - 1096) < 25); if (!segar(z) || !w) return [NaN, 'data']; if (!(z[1] > 0)) return [NaN, '!rugi']; if (!(w[1] > 0)) return [NaN, '+balik']; return [((z[1] / w[1]) ** (1 / 3) - 1) * 100]; };
  // Berapa kali laba setahun naik dalam tiga perbandingan terakhir. Kurang dari empat laporan tahunan berurutan: kosong
  const naik = () => { const a = thn(NI).slice(-4); if (a.length < 4 || !segar(a[3]) || a.some((x, i) => i && Math.abs(gap(x[0], a[i - 1][0]) - 365) > 25)) return NaN; return a.filter((x, i) => i && x[1] > a[i - 1][1]).length; };
  const laba = ttm(NI), ocf = ttm(OCF), eq = akhir(['StockholdersEquity']), aset = akhir(['TotalAssets']), utang = akhir(['TotalDebt']), op = ttm(['OperatingIncome']), bunga = Math.abs(ttm(['InterestExpense'])), q4 = deret('quarterly', NI).slice(-4);
  // Dividen dan laba dari tahun buku yang sama
  const dy = thn(DIV).at(-1), th = dy && segar(dy) ? dy[0] : null, pada = (ks) => { const x = th && thn(ks).find((y) => y[0] === th); return x ? x[1] : NaN; }, dv = th ? Math.abs(dy[1]) : NaN;
  // Tanpa baris utang di laporan berarti tanpa utang, kecuali beban bunganya ada: utangnya tidak diketahui
  const tanpaBaris = !(d.annualTotalDebt || d.quarterlyTotalDebt), bersih = tanpaBaris && !(bunga > 0);
  return { ...f, laba, kas: laba > 0 ? ocf / laba : NaN, eqAset: bagi(eq, aset) * 100, minus: eq <= 0, der: ok(f.der) ? f.der : ok(eq) && eq > 0 && ok(aset) && bersih ? 0 : NaN, utangKecil: ok(utang) ? ok(aset) && utang < .01 * aset : ok(aset) && bersih, icr: ok(op) && bunga > 0 ? op / bunga : NaN,
    labaQ: q4.length === 4 && segar(q4[3]) && gap(q4[3][0], q4[0][0]) < 290 ? q4.filter((x) => x[1] > 0).length : NaN, naik: naik(), rev3: cagr(REV), laba3: cagr(NI), payout: dv > 0 ? pada(NI) > 0 ? (dv / pada(NI)) * 100 : Infinity : NaN, tutup: dv > 0 && ok(pada(['FreeCashFlow'])) ? pada(['FreeCashFlow']) / dv : NaN };
};
/* Dividen per lembar tiap 12 bulan ke belakang dari hari: [12 bulan terakhir, sebelumnya, sebelumnya lagi]; null bila riwayatnya tidak sejauh itu. dv: [[tanggal, rupiah]] */
exports.dps = (dv, dari, hari) => [0, 1, 2].map((i) => { const b = Date.parse(hari) - i * 365 * HARI, a = b - 365 * HARI; if (a < Date.parse(dari) - 20 * HARI) return null; return tanpaDobel((dv || []).filter(([d, r]) => r > 0 && Date.parse(d) > a && Date.parse(d) <= b)).reduce((t, x) => t + x[1], 0); });

/* x: { p: harga, sec, bank, m: angka(), l: angka() setahun lalu, dps: [], pita: { pe, pb } rata-rata 3 tahun, t: { d5, d2, rs, ri, hi } }, M: { pe, pb, roe, nm, laba, yld } median
   Tiap kriteria: [lulus (1/0/null), nilai, batas, harga lulus, alasan]. Harga lulus: harga yang membuat kriteria ini lulus atau tepat di batasnya, hanya untuk yang bergantung pada harga */
exports.nilai = (x, M) => {
  const { p, m, l, t = {}, pita = {} } = x, o = {}, keu = x.sec === 'Keuangan', def = Object.fromEntries(H.URUT.map((u, i) => [u[1], H.definisi(i, x.bank)]));
  const isi = (k, v, b, harga) => { o[k] = ok(v) && ok(b) ? [H.lulus(v, b, def[k].r) ? 1 : 0, sig(v), sig(b), ok(harga) && harga > 0 ? rupa(harga) : null] : [null, sig(v), sig(b), null, 'data']; }, alasan = (k, a, v, b) => { o[k] = [a[0] === '!' ? 0 : a[0] === '+' ? 1 : null, sig(v), sig(b), null, a]; };
  if (!m) for (const [a, k] of H.URUT) if (a !== 'teknikal' && a !== 'dividen') alasan(k, 'data');
  if (m) {
    const rugi = ok(m.laba) && m.laba <= 0, skala = !ok(m.marketCap) && !rugi;
    for (const [k, v, b] of [['perS', m.pe, M.pe], ['perR', m.pe, pita.pe]]) if (rugi) alasan(k, '!rugi', null, b); else if (skala) alasan(k, 'skala'); else { isi(k, v, b, (b / v) * p); if (k === 'perR' && !ok(b)) alasan(k, 'band', v); }
    for (const [k, v, b] of [['pbvS', m.pb, M.pb], ['pbvR', m.pb, pita.pb]]) if (m.minus) alasan(k, '!ekuitas', null, b); else if (!ok(m.marketCap)) alasan(k, 'skala'); else { isi(k, v, b, (b / v) * p); if (k === 'pbvR' && !ok(b)) alasan(k, 'band', v); }
    if (keu) alasan('fcfY', 'keu'); else isi('fcfY', m.fcfYield, B.fcfY, (p * m.fcfYield) / B.fcfY);
    if (m.minus) { alasan('roe', '!ekuitas', null, B.roe); alasan('roeS', '!ekuitas', null, M.roe); } else { isi('roe', m.roe, B.roe); isi('roeS', m.roe, M.roe); } isi('nmS', m.netMargin, M.nm); isi('nmL', m.netMargin, l ? l.netMargin : NaN);
    if (keu) alasan('kas', 'keu'); else if (rugi) alasan('kas', '!rugi', null, B.kas); else isi('kas', m.kas, B.kas);
    isi('revY', m.revGrowth, B.revY); if (rugi) alasan('labaY', '!rugi', null, B.labaY); else if (!ok(m.epsGrowth) && l && l.laba <= 0) alasan('labaY', '+balik', null, B.labaY); else isi('labaY', m.epsGrowth, B.labaY); isi('naik', m.naik, B.naik);
    for (const k of ['rev3', 'laba3']) if (m[k][1] && m[k][1] !== 'data') alasan(k, m[k][1], null, B[k]); else isi(k, m[k][0], B[k]);
    if (x.bank) { isi('der', m.eqAset, B.bankEk); isi('derL', m.eqAset, l ? l.eqAset : NaN); isi('cr', m.labaQ, B.bankQ); alasan('icr', 'bank'); alasan('fcf', 'bank'); }
    else {
      // Multifinance dan asuransi: utang adalah bahan usahanya, jadi DER tidak menilai kesehatannya
      if (keu) { alasan('der', 'keu'); alasan('derL', 'keu'); } else if (m.minus) { alasan('der', '!ekuitas', null, B.der); alasan('derL', '!ekuitas'); } else { isi('der', m.der, B.der); if (m.der < B.derAman) alasan('derL', '+rendah', m.der); else isi('derL', m.der, l && !l.minus ? l.der : NaN); }
      if (keu) alasan('cr', 'keu'); else isi('cr', m.currentRatio, B.cr); if (m.utangKecil) alasan('icr', '+tanpautang', null, B.icr); else if (keu) alasan('icr', 'keu'); else isi('icr', m.icr, B.icr); if (keu) alasan('fcf', 'keu'); else isi('fcf', m.fcf, B.fcf); if (o.fcf[0] && !(m.fcf > 0)) o.fcf[0] = 0;
    }
  }
  const [d0, d1, d2] = x.dps || [null, null, null], bayar = d0 > 0;
  if (d0 == null) for (const k of ['yld', 'rutin', 'dps', 'pay', 'tutup']) alasan(k, 'data');
  else if (!bayar) { for (const k of ['yld', 'rutin', 'dps']) alasan(k, '!tanpa', 0, k === 'yld' ? M.yld : B[k]); alasan('pay', 'nodiv'); alasan('tutup', 'nodiv'); }
  else {
    isi('yld', (d0 / p) * 100, M.yld, (d0 / M.yld) * 100); const n = d1 === 0 ? 1 : d1 == null ? NaN : d2 === 0 ? 2 : d2 == null ? NaN : 3; isi('rutin', n, B.rutin); isi('dps', d1 > 0 ? (d0 / d1 - 1) * 100 : NaN, B.dps); if (d1 === 0) alasan('dps', 'data');
    if (m && m.payout === Infinity) alasan('pay', '!rugi', null, B.pay); else isi('pay', m ? m.payout : NaN, B.pay); if (keu) alasan('tutup', 'keu'); else isi('tutup', m ? m.tutup : NaN, B.tutup);
  }
  isi('m50', t.d5, B.m50, p / (1 + t.d5 / 100)); isi('m200', t.d2, B.m200, p / (1 + t.d2 / 100)); isi('rs', t.rs, B.rs); isi('atr', t.at, B.atr); isi('puncak', t.hi > 0 ? (p / t.hi - 1) * 100 : NaN, B.puncak, t.hi * (1 + B.puncak / 100));
  if (x.beku) for (const k of ['m50', 'm200', 'rs', 'atr', 'puncak']) alasan(k, 'beku'); // tidak diperdagangkan: harganya diam, jadi semua angka teknikalnya basi
  return H.URUT.map(([, k]) => o[k] || [null, null, null, null, 'data']);
};
// Median pembanding per sektor dari saham acuan: { sektor: {pe, pb, roe, nm, laba, n}, _: seluruhnya }. yld: median yield emiten yang membayar dividen
exports.pembanding = (l) => {
  const susun = (a) => ({ pe: exports.median(a.map((x) => (x.m && x.m.pe > 0 ? x.m.pe : NaN))), pb: exports.median(a.map((x) => (x.m && x.m.pb > 0 ? x.m.pb : NaN))), roe: exports.median(a.map((x) => (x.m && !x.m.minus ? x.m.roe : NaN))), nm: exports.median(a.map((x) => (x.m ? x.m.netMargin : NaN))), laba: exports.median(a.map((x) => (x.m ? x.m.epsGrowth : NaN))), n: a.filter((x) => x.m).length });
  const semua = { ...susun(l), yld: exports.median(l.map((x) => (x.dps && x.dps[0] > 0 ? (x.dps[0] / x.p) * 100 : NaN))) }, o = { _: semua }, g = {}; for (const x of l) (g[x.sec] ??= []).push(x); for (const k in g) { const a = susun(g[k]); if (a.n >= 5) o[k] = { ...a, yld: semua.yld }; } return o;
};
// Bank: simpanan nasabah minimal seperlima aset. Multifinance bisa mencatat sedikit simpanan jaminan
exports.bank = (raw) => { if (!raw) return false; const z = (k) => ((raw.d['annual' + k] || raw.d['quarterly' + k] || []).at(-1) || [])[1]; return z('TotalDeposits') >= .2 * z('TotalAssets'); };

function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now();
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }, tulis = (o) => { fs.mkdirSync(path.join(OUT, 'r'), { recursive: true }); for (const s in o.r) fs.writeFileSync(path.join(OUT, 'r', s + '.json'), JSON.stringify(o.r[s])); fs.writeFileSync(path.join(OUT, 'rapor.json'), JSON.stringify(o.k)); };
  try {
    const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) throw new Error(L ? 'data contoh' : 'latest.json tidak ada'); const J = require('./jaga.cjs');
    const FU = (baca(path.join(CACHE, 'fund.json')) || {}).v || {}, FR = baca(path.join(CACHE, 'fund-ringan.json')) || {}, hid = J.betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), hus = baca(path.join(CACHE, 'hargaus5.json')) || {}, R = baca(path.join(CACHE, 'ringan.json')) || {}, lain = (baca(path.join(OUT, 'lain.json')) || { d: [] }).d, usd = L.usd || NaN, kini = L.id.day, lalu = new Date(Date.parse(kini) - 365 * HARI).toISOString().slice(0, 10), { belumPecah } = require('./band.cjs'), lihat = (baca(path.join(CACHE, 'jumlah-saham.json')) || {}).v || {};
    const tgl = (t, g) => new Date((t + g) * 1000).toISOString().slice(0, 10), siap = [];
    for (const s of [...L.stocks, ...lain]) {
      const us = s.mk === 'us', tp = !!s.tp, raw = ((tp ? FR[s.s] : FU[s.s]) || {}).v, h = tp ? null : us ? hus[s.s] : hid[JK(s.s)], cur = raw && raw.cur, fx = us ? (cur === 'USD' ? 1 : NaN) : cur === 'IDR' ? 1 : cur === 'USD' ? usd : NaN;
      const g = us ? 0 : 25200, dv = tp ? (R[s.s] ? R[s.s].dv : s.dv) || [] : h && h.ev ? Object.values(h.ev.dividends || {}).map((x) => [tgl(x.date, g), x.amount]) : s.dv || [], potong = !tp && !(h && h.ev) && dv.length >= 8, dari = potong ? dv.at(-1)[0] : tp ? (!R[s.s] || !R[s.s].cd.t.length ? kini : R[s.s].cd.t.length >= 500 ? new Date(Date.parse(kini) - 4 * 365 * HARI).toISOString().slice(0, 10) : tgl(R[s.s].cd.t[0], g)) : h && h.t && h.t.length ? tgl(h.t[0], g) : kini;
      // Pemecahan saham yang belum masuk ke jumlah saham di laporan
      const pc = tp || us ? s.pecah || [] : Object.values((h && h.ev && h.ev.splits) || {}).filter((q) => q.numerator > 0 && q.denominator > 0).map((q) => [tgl(q.date, g), q.numerator / q.denominator]), kali = raw && pc.length ? belumPecah(s.s, raw.d, pc, lihat) : 1;
      const o = { price: s.p, fx, noVal: s.s === 'BRK-B' || s.s === 'TSM' }, m = exports.angka(raw, o); if (m && kali !== 1) { m.marketCap *= kali; m.pe *= kali; m.pb *= kali; m.fcfYield /= kali; }
      const n = baca(path.join(OUT, 'n', s.s + '.json')) || {};
      siap.push({ s: s.s, tb: s.tb || tp, us, sec: s.sec, p: s.p, bank: exports.bank(raw), m, l: exports.angka(raw, { ...o, date: lalu }), dps: exports.dps(dv, dari, kini), pita: { pe: n.pe && n.pe.m, pb: n.pb && n.pb.m }, beku: !!s.old, t: { d5: s.x.d5, d2: s.x.d2, rs: s.x.rs, at: s.x.at, hi: s.hi } });
    }
    const M = { id: exports.pembanding(siap.filter((x) => !x.us && !x.tb)), us: exports.pembanding(siap.filter((x) => x.us)) }, k = { v: 1, at: Date.now(), d: {} }, r = {}; let penuh = 0;
    for (const x of siap) { const g = M[x.us ? 'us' : 'id'], a = g[x.sec] || g._, c = exports.nilai(x, a), kd = H.kode(c); if (kd.replace(/-/g, '').length < 3) continue; if (H.persen(kd) != null) penuh++; k.d[x.s] = kd; const l = x.l; r[x.s] = { v: 1, s: x.s, h: kini, ...(x.m ? { t: x.m.asOf } : {}), ...(x.bank ? { bank: 1 } : {}), n: a.n, ...(g[x.sec] ? {} : { luas: 1 }), c, ...(l ? { l: [l.pe, l.pb, l.roe, l.netMargin, l.revGrowth, l.epsGrowth, l.der, l.currentRatio].map(sig) } : {}) }; }
    if (Object.keys(k.d).length < 100) throw new Error('terlalu sedikit emiten yang bisa dinilai'); const o = { k, r }; tulis(o); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'rapor.json'), JSON.stringify(o));
    console.log(`rapor: ${Object.keys(k.d).length} emiten, ${penuh} cukup data untuk diperingkat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`); if (process.argv.includes('--rinci')) console.log(JSON.stringify(M));
  } catch (e) { const l = e.message !== 'data contoh' && baca(path.join(SIMPAN, 'rapor.json')); if (l && l.k && l.r) tulis(l); console.log('rapor gagal:', e.message, l ? '(memakai hasil sebelumnya)' : ''); }
}
if (require.main === module) main();
