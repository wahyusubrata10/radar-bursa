// Menulis hasil mesin sebagai kalimat pendek dengan istilah pasar yang lazim.
const ok = Number.isFinite;
const n1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const clamp = (x) => Math.max(0, Math.min(100, x));

const WHY = {
  'Breakout + Volume': (s) => s.f.rvol >= 1.2 ? `Breakout resistance dengan RVOL ${n1(s.f.rvol)}x.` : 'Breakout resistance.',
  'Breakout Retest': () => 'Breakout retest: bertahan di atas resistance yang ditembus.',
  'Liquidity Sweep Reversal': () => 'Liquidity sweep: menembus swing low, lalu berbalik naik.',
  'FVG Setup': (s) => (s.f.close > s.plan.entry[1] * 1.02 ? 'Fair value gap di bawah harga menjadi area entry.' : 'Harga di area fair value gap.'),
  'Order Block Retest': (s) => (s.f.close > s.plan.entry[1] * 1.02 ? 'Demand zone di bawah harga menjadi area entry.' : 'Harga di demand zone (order block).'),
  'Pullback ke EMA 20': () => 'Pullback ke EMA20 dalam uptrend.',
  'Early Breakout (base/kompresi)': (s) => `Konsolidasi, ${n1(s.f.distResist)}% di bawah resistance. Breakout belum terkonfirmasi.`,
  'Oversold Reversal': () => 'Oversold dengan sinyal reversal.',
  Akumulasi: () => 'Pola akumulasi: volume tinggi, harga relatif datar.',
  'Momentum Leader': (s) => `Momentum leader, relative strength ${Math.round(s.f.rsRating)}.`,
  'Trend Following': () => 'Uptrend masih berlanjut.',
};

// Rapor lima nilai (0-100). null berarti datanya tidak ada, bukan jelek.
exports.WEIGHT = { arah: 35, minat: 20, usaha: 20, wajar: 15, cair: 10 };
exports.report = (s) => {
  const c = Object.fromEntries(s.scoreObj.comp.map((x) => [x.key, x])); const f = s.f;
  const mix = (keys) => { let a = 0, w = 0; for (const k of keys) if (c[k] && ok(c[k].score)) { a += c[k].score * c[k].w; w += c[k].w; } return w ? a / w : null; };
  const acc = 50 + ((f.accumScore || 0) - (f.distScore || 0)) / 2;
  const val = [];
  if (f.pe > 0 && ok(f.peVsSector)) val.push(clamp(100 - (f.peVsSector - 0.5) * 60)); else if (ok(f.pe) && f.pe <= 0) val.push(5); else if (f.pe > 0) val.push(clamp(110 - f.pe * 3));
  if (f.pb > 0 && ok(f.pbVsSector)) val.push(clamp(100 - (f.pbVsSector - 0.5) * 60));
  // Yahoo mengosongkan P/E saat perusahaan rugi
  if (!ok(f.pe) && ok(f.netMargin) && f.netMargin < 0) val.push(5);
  const r = (x) => (x == null || !ok(x) ? null : Math.round(clamp(x)));
  return { arah: r(mix(['trend', 'rs', 'mom', 'struct', 'pa'])), minat: r(c.vol && ok(c.vol.score) ? 0.5 * c.vol.score + 0.5 * acc : acc), usaha: r(f.qualityScore), wajar: r(val.length ? val.reduce((a, b) => a + b, 0) / val.length : null), cair: r(c.liq ? c.liq.score : null) };
};
// Tanpa skor fundamental dan valuasi, 35% bobotnya kosong dan arah harga mendominasi: skornya dibatasi 50 supaya tidak mengalahkan emiten yang datanya lengkap
exports.KOSONG = 50;
exports.total = (rep) => { let a = 0, w = 0; for (const k in exports.WEIGHT) if (rep[k] != null) { a += rep[k] * exports.WEIGHT[k]; w += exports.WEIGHT[k]; } const n = w ? Math.round(a / w) : 0; return rep.usaha == null && rep.wajar == null ? Math.min(n, exports.KOSONG) : n; };

// Ambang likuiditas memakai median 20 hari
const likuid = (f) => f.medValue20 ?? f.avgValue20;
// Berapa sesi ARB beruntun yang memisahkan harga sekarang dari stop loss. Di atas 1, order jual bisa tidak terisi pada hari stop loss kena
exports.sesiArb = (s, now = s.f.close) => { const p = s.plan; if (!s.idx || !(p && p.bias > 0 && p.invalid > 0 && p.invalid < now)) return 0; return Math.ceil(Math.log(p.invalid / now) / Math.log(1 - (s.f.ppk ? .1 : s.arb || .07)) - 1e-9); };
// Laporan yang seharusnya sudah terbit menurut tenggat BEI, dengan kelonggaran 21 hari untuk sumber data
exports.laporanTelat = (asOf, hari) => { if (!asOf) return ''; const d = new Date(Date.parse(hari) - 21 * 864e5), y = d.getUTCFullYear(), k = [[`${y}-10-31`, `${y}-09-30`, `Laporan Q3 ${y}`], [`${y}-07-31`, `${y}-06-30`, `Laporan Q2 ${y}`], [`${y}-04-30`, `${y}-03-31`, `Laporan Q1 ${y}`], [`${y}-03-31`, `${y - 1}-12-31`, `Laporan tahunan ${y - 1}`]].find((x) => x[0] <= d.toISOString().slice(0, 10)); return k && asOf < k[1] ? k[2] : ''; };
exports.why = (s, rep) => {
  const f = s.f, o = [], rugi = f.netMargin < 0 || f.roe < 0; const add = (w, t) => o.push([w, t]);
  if (s.plan.bias > 0 && WHY[s.plan.type]) add(10, WHY[s.plan.type](s));
  if (s.ff && s.ff.streak >= 3) add(8, `Net buy asing ${s.ff.streak} hari berturut-turut.`);
  if (f.rsRating >= 80 && s.plan.type !== 'Momentum Leader') add(6, `Relative strength ${Math.round(f.rsRating)}, outperform pasar.`);
  if (f.rvol >= 1.8 && f.bullCandle && s.plan.type !== 'Breakout + Volume') add(5, `Volume spike bullish, RVOL ${n1(f.rvol)}x.`);
  const luar = s.fund && s.fund.luar && s.sector !== 'Keuangan'; // laba banyak dari luar usaha utama: jangan dipuji
  if (!s.telat && rep.usaha >= 70 && !rugi && !luar && !(s.fund && s.fund.minus)) add(7, `Fundamental kuat${f.roe > 0 && f.roe <= 60 ? `, ROE ${Math.round(f.roe)}%` : ''}.`);
  if (!s.telat && f.epsGrowth >= 15 && !luar && !(f.netMargin < 0 || f.roe < 0)) add(5, f.epsGrowth > 300 ? 'EPS melonjak lebih dari 300% YoY.' : `EPS tumbuh ${Math.round(f.epsGrowth)}% YoY.`);
  if (f.peVsSector > 0 && f.peVsSector < 0.8 && !luar) add(5, 'PER di bawah rata-rata sektor.');
  if (f.divYield >= 4 && f.divYield < 25) add(4, rugi ? `Dividend yield ${n1(f.divYield)}%, dibayar saat perusahaan rugi.` : s.fund && s.fund.rutin === false ? `Dividend yield ${n1(f.divYield)}%, tahun sebelumnya tidak ada dividen.` : `Dividend yield ${n1(f.divYield)}%, dibagikan rutin.`);
  if ((f.accumScore || 0) >= 60 && s.plan.type !== 'Akumulasi') add(4, 'Pola volume menunjukkan akumulasi.');
  if (f.emaStackBull && s.plan.type !== 'Trend Following') add(3, 'EMA bullish alignment, uptrend jangka pendek dan panjang.');
  return o.sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
};
exports.warn = (s, rep) => {
  const f = s.f, o = []; const add = (w, t) => o.push([w, t]);
  if (s.goreng && s.goreng.level === 'Tinggi') add(12, 'Indikasi manipulasi harga (saham gorengan) tinggi.');
  else if (s.goreng && s.goreng.level === 'Sedang') add(7, 'Indikasi saham gorengan sedang, batasi ukuran posisi.');
  if (f.netMargin < 0 || f.roe < 0) add(9, 'Laba bersih negatif.');
  const L = s.fund || {}; if (L.rugiAkhir && !(f.netMargin < 0 || f.roe < 0)) add(8, 'Rugi bersih di kuartal terakhir.');
  if (L.luar && s.sector !== 'Keuangan') add(7, 'Laba didominasi pos non-operasional, kurang berkelanjutan.');
  if (L.minus) add(8, 'Ekuitas negatif.');
  if (f.der > 200 && s.sector !== 'Keuangan') add(8, `Leverage tinggi, DER ${n1(f.der / 100)}x.`);
  if (s.plan.bias < 0) add(10, 'Downtrend.');
  if (f.rsi > 75) add(7, 'Overbought (RSI di atas 75), rawan koreksi.');
  if (likuid(f) < 1e9) add(8, 'Likuiditas rendah, exit bisa sulit.');
  { const n = exports.sesiArb(s); if (n >= 3) add(8, `Stop loss sejauh ${n} sesi ARB, exit bisa tertahan.`); }
  { const t = f.close >= 5000 ? 25 : f.close >= 2000 ? 10 : f.close >= 500 ? 5 : f.close >= 200 ? 2 : 1; if (s.idx && t / f.close >= .01) add(5, `1 tick setara ${n1((t / f.close) * 100)}% harga, spread mahal.`); }
  if (s.telat) add(9, `${s.telat} belum tersedia di sumber data, rasio memakai laporan sebelumnya.`);
  if (f.atrPct >= 6) add(6, `Volatilitas tinggi, ATR ${n1(f.atrPct)}% per hari.`);
  if ((f.distScore || 0) >= 50) add(7, 'Pola volume menunjukkan distribusi.');
  if (s.ff && s.ff.streak === 0 && s.ff.net5d < 0) add(4, 'Net sell asing 5 hari terakhir.');
  if (f.nearResist && !f.breakout) add(4, 'Dekat resistance.');
  if (f.epsGrowth <= -15) add(6, 'EPS turun YoY.');
  if (f.peVsSector > 1.6) add(5, 'PER jauh di atas rata-rata sektor.');
  if (s.plan.bias > 0 && s.plan.targets.length) { const j = (1 - s.plan.invalid / f.close) * 100; if (j > 15) add(8, `Stop loss lebar, risiko sekitar ${Math.round(j)}%.`); else if (j > 0 && j < f.atrPct) add(7, 'Stop loss lebih sempit dari ATR, rawan whipsaw.'); }
  if (rep.usaha == null) add(3, 'Laporan keuangan tidak lengkap, skor fundamental tidak tersedia.');
  return o.sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
};

// wait: sahamnya lolos, tetapi harganya belum di area beli ('turun' atau 'naik' dulu)
// Tanpa laporan keuangan, arah harga mendominasi nilai. Saham seperti itu tidak boleh disebut menarik.
const adaLaporan = (s) => ok(s.f.qualityScore);
// Harga yang sungguh akan dibayar: harga sekarang bila ada di area beli, selain itu batas atas area beli. Biaya beli 0,15%, jual 0,25%.
const bayar = (p, now) => (now >= p.entry[0] && now <= p.entry[1] ? now : p.entry[1]);
const sepadan = (p, now) => hasil(p, bayar(p, now));
const hasil = (p, harga) => { const c = harga * 1.0015, lose = 1 - (p.invalid * 0.9975) / c, win = (p.targets[0] * 0.9975) / c - 1; return { win, lose, rr: lose > 0 ? win / lose : NaN }; };
exports.sepadan = sepadan;
// Tiga ciri yang di harga 2023-2026 terbukti lebih sering jatuh lebih dari 15% (lihat diskusi/3-saham.md). Arah turun dan nilai rendah tidak terbukti, jadi cukup 'pantau'.
const bahaya = (s) => { const f = s.f; return f.atrPct >= 6 ? ['atr', 'Volatilitas tinggi'] : f.netMargin < 0 || f.roe < 0 ? ['rugi', 'Laba bersih negatif'] : f.der > 200 && s.sector !== 'Keuangan' ? ['utang', 'Leverage tinggi'] : null; };
// Emiten di luar saham acuan: rugi 15% atau lebih terjadi 2,2-2,6 kali lebih sering, dan hampir seluruhnya datang dari yang ATR-nya 5% ke atas (diuji 2010-2021 dan 2022-2026). Batasnya lebih ketat daripada saham acuan (6%)
const ATR_TB = 5;
// Masuk di nilai 62, baru keluar di bawah 56: tanpa jarak ini putusan mudah berganti hanya karena nilai bergeser satu angka
exports.verdict = (s, score, rr, rules, now = s.f.close, before = false) => {
  const f = s.f, p = s.plan;
  if (f.ppk || (s.goreng && s.goreng.level === 'Tinggi') || bahaya(s)) return { v: 'hindari' };
  if (s.tb && (f.atrPct >= ATR_TB || s.papan === false)) return { v: 'pantau' };
  const good = score >= Math.max(62, rules.minScore) - (before ? 6 : 0) && adaLaporan(s) && p.bias > 0 && p.targets.length && sepadan(p, now).rr >= rr && likuid(f) >= 1e9;
  if (!good) return { v: 'pantau' };
  return now > p.entry[1] ? { v: 'pantau', wait: 'turun' } : now < p.entry[0] ? { v: 'pantau', wait: 'naik' } : { v: 'menarik' };
};
// Satu sebab utama kenapa belum boleh beli: [kode, kalimat]. Urutannya dari yang paling menentukan. Kodenya dipakai layar untuk judul status (site/pilih-hitung.js).
const uang = (x) => (x >= 1e6 ? `Rp${n1(x / 1e6)} juta` : x < 1000 ? 'kurang dari Rp1 ribu' : `Rp${Math.round(x / 1000)} ribu`);
exports.sebab = (s, score, rr, rules, rep, st, now = s.f.close) => {
  const f = s.f, p = s.plan; if (st.v === 'menarik') return null;
  if (st.old) return ['suspensi', 'Tidak diperdagangkan (suspensi).'];
  if (f.ppk) return ['fca', 'Indikasi papan pemantauan khusus (full call auction).'];
  if (s.goreng && s.goreng.level === 'Tinggi') return ['goreng', 'Indikasi manipulasi harga (saham gorengan).'];
  const b = bahaya(s); if (b) return [b[0], `${b[1]}. Risiko drawdown besar lebih tinggi secara historis.`];
  if (s.tb && f.atrPct >= ATR_TB) return ['atrtb', `ATR ${n1(f.atrPct)}% per hari, maks. ${ATR_TB}% untuk saham di luar saham acuan.`]; if (s.tb && s.papan === false) return ['lain', 'Papan pencatatan belum diperiksa.'];
  if (st.wait === 'turun') return ['turun', 'Kriteria lain lolos, harga di atas area entry. Tunggu pullback.'];
  if (st.wait === 'naik') return ['naik', 'Kriteria lain lolos, harga di bawah area entry.'];
  if (p.bias < 0) return ['downtrend', 'Downtrend.'];
  if (score < 40) return ['skor', `Skor ${score}, jauh di bawah minimum.`];
  if (!(p.bias > 0) || !p.targets.length) return ['setup', 'Belum ada setup teknikal, level entry belum tersedia.'];
  if (likuid(f) < 1e9) return ['likuid', 'Likuiditas di bawah minimum Rp1 miliar per hari.'];
  const h = hasil(p, now), win = h.win * 1e6, lose = h.lose * 1e6; // angka yang sama dengan timbangan di layar: memakai harga sekarang
  if (!(sepadan(p, now).rr >= rr)) return win <= 0 ? ['target', 'Target terlalu dekat, profit habis untuk biaya transaksi.'] : lose <= 0 ? ['sl', 'Harga di bawah stop loss, plan tidak valid.'] : ['rr', `Risk/reward 1 : ${n1(win / lose)}, minimum 1 : ${n1(rr)}${rr > 1.3 ? ' pada kondisi pasar ini' : ''}. Per Rp1 juta: risiko ${uang(lose)}, potensi ${uang(win)}.`];
  if (!adaLaporan(s)) return ['laporan', 'Laporan keuangan tidak lengkap.'];
  const min = Math.max(62, rules.minScore), nm = { arah: 'tren', minat: 'akumulasi', usaha: 'fundamental', wajar: 'valuasi', cair: 'likuiditas' };
  const low = Object.keys(nm).filter((k) => rep[k] != null).sort((a, b) => rep[a] - rep[b])[0];
  if (score < min) return ['skor', `Skor ${score}, minimum ${min}${rules.minScore > 62 ? ' (pasar bearish)' : ''}. Komponen terlemah: ${nm[low]}.`];
  return ['lain', 'Belum memenuhi semua kriteria.'];
};
exports.whyNot = (...a) => exports.sebab(...a)?.[1] ?? null;
exports.tahan = (day) => `Volume belum lengkap. Skor dan plan memakai closing ${new Date(day + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' })}.`;
exports.stale = (day) => `Tidak ada transaksi sejak ${new Date(day + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' })}. Harga bisa tidak aktual.`;

const MEAN = {
  'Y:GC=F': ['Emas', 'Aset safe haven.'], 'Y:SI=F': ['Perak', 'Logam mulia dan industri.'], 'Y:HG=F': ['Tembaga', 'Indikator aktivitas industri global.'],
  'Y:BZ=F': ['Minyak Brent', 'Acuan minyak dunia.'], 'Y:NG=F': ['Gas alam', 'Henry Hub, acuan AS.'], 'Y:MTF=F': ['Batu bara', 'API2 Eropa, proxy batu bara Indonesia.'],
  'Y:ZL=F': ['Minyak nabati', 'Minyak kedelai, proxy CPO.'], 'Y:IDR=X': ['USD/IDR', 'Naik berarti rupiah melemah.'], 'Y:^GSPC': ['S&P 500', 'Indeks 500 saham big cap AS.'],
  'Y:^HSI': ['Hang Seng', 'Indeks bursa Hong Kong.'], 'Y:^VIX': ['VIX', 'Volatilitas S&P 500. Di atas 25 risk-off.'],
};
exports.MEAN = MEAN;
exports.mood = (score, count) => {
  const m = score >= 60 ? 'cerah' : score >= 40 ? 'ragu' : 'lesu';
  const head = { cerah: 'Pasar bullish', ragu: 'Pasar netral', lesu: 'Pasar bearish' }[m];
  const act = m === 'lesu' ? (count ? `Kriteria diperketat, ${count} saham lolos.` : 'Kriteria diperketat, belum ada saham yang lolos.')
    : count ? `${count} saham lolos kriteria.${m === 'ragu' ? ' Batasi ukuran posisi.' : ''}` : 'Belum ada saham yang lolos kriteria.';
  return { m, head, act };
};
