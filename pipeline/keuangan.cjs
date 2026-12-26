/* Laporan keuangan per emiten untuk tab Keuangan: 4 tahun, 5 kuartal, dan 12 bulan terakhir. node pipeline/keuangan.cjs [--out site/data] [--cache .cache] [--simpan .cache]
   Dari simpanan laporan Yahoo yang sudah diambil build.cjs dan ringan.cjs, tanpa permintaan baru.
   Keluaran: data/k/<KODE>.json { v, s, cur, fx, sh, bank, y: [akhir tahun buku], q: [akhir kuartal], h: akhir 12 bulan terakhir, d: { rev: [[tahunan], [kuartal], 12 bulan], ... } }, angka dalam juta mata uang laporan.
   fx: pengali ke mata uang harga. sh: jumlah saham sekarang, sudah termasuk pemecahan yang belum masuk laporan */
const fs = require('fs'), path = require('path'), F = require('./fund.cjs'), SKOR = require('../site/skor-hitung.js'), { bank } = require('./rapor.cjs'), HARI = 864e5, ok = Number.isFinite, gap = (a, b) => (Date.parse(a) - Date.parse(b)) / HARI;
// Aliran dijumlah per periode; saldo adalah posisi di tanggal laporan. Nama pertama yang ada yang dipakai, sama seperti rasio di halaman lain
const ALIR = { rev: ['OperatingRevenue', 'TotalRevenue'], gp: ['GrossProfit'], op: ['OperatingIncome'], ni: ['NetIncomeCommonStockholders', 'NetIncome'], ocf: ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'], fcf: ['FreeCashFlow'], dv: ['CommonStockDividendPaid', 'CashDividendsPaid'] };
const SALDO = { as: ['TotalAssets'], eq: ['StockholdersEquity'], debt: ['TotalDebt'], cash: ['CashAndCashEquivalents'], dep: ['TotalDeposits'], sh: ['OrdinarySharesNumber'] };
const sig = (x) => (ok(x) ? +(x / 1e6).toPrecision(6) : null), hari = (l) => [...new Set(l)].sort();
exports.JENIS = [...Object.keys(ALIR), ...Object.keys(SALDO)];

// raw: {cur, d}; o: { hari: tanggal data, fx, sh }
exports.susun = (raw, o) => {
  if (!raw || !raw.d) return null; const d = raw.d, ambil = (p, ks) => { for (const k of ks) if ((d[p + k] || []).length) return d[p + k]; return []; }, semua = { ...ALIR, ...SALDO };
  // Sumbu waktunya dari pendapatan, laba, dan aset, supaya satu baris yang bolong tidak menggeser kolom
  const inti = ['rev', 'ni', 'as'], sumbu = (p, n, maks) => { const l = hari(inti.flatMap((k) => ambil(p, semua[k]).map((x) => x[0]))).slice(-n); return l.length && gap(o.hari, l.at(-1)) < maks ? l : []; };
  // Tahun buku yang tercatat dua kali dengan angka laba rugi yang sama persis: yang lebih awal adalah salinan dari sumber
  const isi = (k, t) => { const x = ambil('annual', semua[k]).find((z) => z[0] === t); return x ? x[1] : null; }, y = sumbu('annual', 6, 560).filter((t, i, l) => !(l[i + 1] && gap(l[i + 1], t) < 300 && isi('rev', t) != null && isi('rev', t) === isi('rev', l[i + 1]) && isi('ni', t) === isi('ni', l[i + 1]))).slice(-5), q = sumbu('quarterly', 5, 300); if (!y.length && !q.length) return null;
  const pada = (l, t) => { const x = l.find((z) => z[0] === t); return x ? x[1] : NaN; };
  // 12 bulan terakhir: angka 'trailing', atau empat kuartal berurutan. Hanya bila lebih baru dari laporan tahunan
  const akhir = hari([...q.slice(-1), ...['rev', 'ni'].flatMap((k) => ambil('trailing', semua[k]).slice(-1).map((x) => x[0]))]).at(-1), h = akhir && gap(o.hari, akhir) < 300 && (!y.length || akhir > y.at(-1)) ? akhir : null;
  const ttm = (ks) => { if (!h) return NaN; const t = pada(ambil('trailing', ks), h); if (ok(t)) return t; const l = ambil('quarterly', ks).filter((x) => x[0] <= h).slice(-4); return l.length === 4 && l[3][0] === h && gap(h, l[0][0]) < 290 ? l.reduce((a, x) => a + x[1], 0) : NaN; };
  // Saldo di kolom 12 bulan: posisi terbaru yang ada
  const posisi = (ks) => { const x = ambil('quarterly', ks).filter((z) => h && z[0] <= h).at(-1); return x && (!y.length || x[0] > y.at(-1)) ? x[1] : NaN; };
  const r = {}; for (const k in semua) {
    const A = ambil('annual', semua[k]), Q = ambil('quarterly', semua[k]), m = k === 'dv' ? Math.abs : (x) => x, a = [y.map((t) => sig(m(pada(A, t)))), q.map((t) => sig(m(pada(Q, t)))), sig(m(k in ALIR ? ttm(ALIR[k]) : posisi(SALDO[k])))];
    if (a.flat().some((x) => x != null)) r[k] = a;
  }
  if (!r.ni && !r.rev) return null;
  return { v: 1, cur: raw.cur, ...(ok(o.fx) ? { fx: +o.fx.toPrecision(7) } : {}), ...(ok(o.sh) ? { sh: +(o.sh / 1e6).toPrecision(8) } : {}), ...(bank(raw) ? { bank: 1 } : {}), y, q, ...(h ? { h } : {}), d: r };
};

/* Satu baris per emiten untuk layar Earnings, dari hasil susun(): [akhir kuartal, revenue, revenue setahun lalu, laba, laba setahun lalu, akhir 12 bulan, revenue 12 bulan, revenue tahun buku sebelumnya, laba 12 bulan, laba tahun buku sebelumnya, rekor: 1 bila laba 12 bulan di atas semua laba tahunan].
   Dalam juta, rupiah untuk BEI dan mata uang laporan untuk US. Yang tidak ada: null */
exports.baris = (k) => {
  const N = k.d.ni; if (!N || !ok(k.fx)) return null; const R = k.d.rev || [[], [], null], u = (x) => (ok(x) ? +(x * k.fx).toPrecision(5) : null), i = k.q.length - 1, a = i < 0 ? -1 : k.q.findIndex((t) => Math.abs(gap(k.q[i], t) - 365) < 12), q = a >= 0 && ok(N[1][i]) && ok(N[1][a]);
  const ttm = !!k.h && ok(N[2]), y = k.y.length, n = ttm ? N[2] : N[0][y - 1], z = ttm ? y - 1 : y - 2, r = ttm ? R[2] : R[0][y - 1], lama = N[0].slice(0, z + 1).filter(ok), th = z >= 0 && ok(n) && ok(N[0][z]) && gap(ttm ? k.h : k.y[y - 1], k.y[z]) < 400; if (!q && !th) return null;
  return [...(q ? [k.q[i], u(R[1][i]), u(R[1][a]), u(N[1][i]), u(N[1][a])] : [null, null, null, null, null]), ...(th ? [ttm ? k.h : k.y[y - 1], u(r), u(R[0][z]), u(n), u(N[0][z]), +(n > 0 && lama.length >= 3 && n > Math.max(...lama))] : [null, null, null, null, null, 0])];
};

function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now();
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }, tulis = (o) => { fs.mkdirSync(path.join(OUT, 'k'), { recursive: true }); for (const s in o) fs.writeFileSync(path.join(OUT, 'k', s + '.json'), JSON.stringify(o[s])); const d = {}; for (const s in o) if (o[s].f) d[s] = SKOR.ringkas(o[s].f); if (Object.keys(d).length) fs.writeFileSync(path.join(OUT, 'skor.json'), JSON.stringify({ v: 1, d })); };
  try {
    const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) throw new Error(L ? 'data contoh' : 'latest.json tidak ada');
    const FU = (baca(path.join(CACHE, 'fund.json')) || {}).v || {}, FR = baca(path.join(CACHE, 'fund-ringan.json')) || {}, lain = (baca(path.join(OUT, 'lain.json')) || { d: [] }).d, o = {};
    for (const s of [...L.stocks, ...lain]) {
      const raw = ((s.tp ? FR[s.s] : FU[s.s]) || {}).v; if (!raw) continue; const us = s.mk === 'us', fx = us ? (raw.cur === 'USD' ? 1 : NaN) : raw.cur === 'IDR' ? 1 : raw.cur === 'USD' ? L.usd : NaN;
      // Market cap di latest.json selalu rupiah. Jumlah saham mengikuti market cap yang tampil di layar, jadi EPS di tab ini cocok dengan PER di tempat lain
      const k = exports.susun(raw, { hari: s.day, fx, sh: s.f && s.f.mc > 0 && s.p > 0 ? s.f.mc / (us ? L.usd : 1) / s.p : NaN }); if (!k) continue; let f = null; try { f = SKOR.nilai(raw, { hari: s.day, bank: bank(raw), keu: s.sec === 'Keuangan', mc: s.f && s.f.mc > 0 && fx > 0 ? s.f.mc / (us ? L.usd : 1) / fx : NaN, splits: s.pecah || [] }); } catch (e) { console.log('skor', s.s, e.message); } /* F-Score, Z-Score, EV/EBIT, ROIC */ o[s.s] = { s: s.s, ...k, ...(f ? { f } : {}) };
    }
    const B = {}; for (const s in o) { const b = exports.baris(o[s]); if (b) B[s] = b; }
    const n = Object.keys(o).length; if (n < 100) throw new Error(`hanya ${n} emiten`); tulis(o); fs.writeFileSync(path.join(OUT, 'laba.json'), JSON.stringify({ v: 1, at: L.at, d: B })); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'keuangan.json'), JSON.stringify(o)); fs.writeFileSync(path.join(SIMPAN, 'laba.json'), JSON.stringify({ v: 1, at: L.at, d: B }));
    console.log(`keuangan: ${n} emiten, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
  } catch (e) { const l = e.message !== 'data contoh' && baca(path.join(SIMPAN, 'keuangan.json')); if (l) { tulis(l); const b = baca(path.join(SIMPAN, 'laba.json')); if (b) fs.writeFileSync(path.join(OUT, 'laba.json'), JSON.stringify(b)); } console.log('keuangan gagal:', e.message, l ? '(memakai hasil sebelumnya)' : ''); }
}
if (require.main === module) main();
