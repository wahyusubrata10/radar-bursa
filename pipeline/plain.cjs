// Menerjemahkan hasil mesin ke bahasa sehari-hari. Tidak boleh ada istilah teknis di sini.
const ok = Number.isFinite;
const n1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const clamp = (x) => Math.max(0, Math.min(100, x));

const WHY = {
  'Breakout + Volume': (s) => s.f.rvol >= 1.2 ? `Harganya baru naik melewati batas yang tadinya menahannya, dan yang membeli ramai (${n1(s.f.rvol)}x biasanya).` : 'Harganya baru naik melewati batas yang tadinya menahannya.',
  'Breakout Retest': () => 'Harganya sudah melewati batas yang tadinya menahannya, turun sebentar, lalu bertahan.',
  'Liquidity Sweep Reversal': () => 'Harga sempat jatuh di bawah titik terendahnya, lalu cepat berbalik naik.',
  'FVG Setup': (s) => (s.f.close > s.plan.entry[1] * 1.02 ? 'Tempat ia terakhir mulai naik ada di bawah harga sekarang. Di situ area belinya.' : 'Harganya sedang di sekitar tempat ia terakhir mulai naik.'),
  'Order Block Retest': (s) => (s.f.close > s.plan.entry[1] * 1.02 ? 'Tempat ia dulu mulai naik kencang ada di bawah harga sekarang. Di situ area belinya.' : 'Harganya sedang di sekitar tempat ia dulu mulai naik kencang.'),
  'Pullback ke EMA 20': () => 'Harga sedang naik, dan sekarang istirahat sebentar di harga rata-rata sebulan terakhir.',
  'Early Breakout (base/kompresi)': (s) => `Lama diam di tempat, sekarang ${n1(s.f.distResist)}% di bawah batas yang menahannya. Belum tentu tembus.`,
  'Oversold Reversal': () => 'Harga sudah turun dalam dan mulai ada tanda berbalik.',
  Akumulasi: () => 'Banyak yang membeli diam-diam: transaksi besar, tetapi harga belum bergerak jauh.',
  'Momentum Leader': (s) => `Termasuk yang terkuat: mengalahkan ${Math.round(s.f.rsRating)}% saham lain.`,
  'Trend Following': () => 'Harga naik bertahap dan arahnya belum berubah.',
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
exports.total = (rep) => { let a = 0, w = 0; for (const k in exports.WEIGHT) if (rep[k] != null) { a += rep[k] * exports.WEIGHT[k]; w += exports.WEIGHT[k]; } return w ? Math.round(a / w) : 0; };

exports.why = (s, rep) => {
  const f = s.f, o = [], rugi = f.netMargin < 0 || f.roe < 0; const add = (w, t) => o.push([w, t]);
  if (s.plan.bias > 0 && WHY[s.plan.type]) add(10, WHY[s.plan.type](s));
  if (s.ff && s.ff.streak >= 3) add(8, `Investor asing membeli ${s.ff.streak} hari berturut-turut.`);
  if (f.rsRating >= 80 && s.plan.type !== 'Momentum Leader') add(6, `Lebih kuat dari ${Math.round(f.rsRating)}% saham lain dalam beberapa bulan terakhir.`);
  if (f.rvol >= 1.8 && f.bullCandle && s.plan.type !== 'Breakout + Volume') add(5, `Hari terakhir ramai dibeli, ${n1(f.rvol)}x dari biasanya.`);
  const luar = s.fund && s.fund.luar && s.sector !== 'Keuangan'; // laba banyak dari luar usaha utama: jangan dipuji
  if (rep.usaha >= 70 && !rugi && !luar && !(s.fund && s.fund.minus)) add(7, `Usahanya sehat${f.roe > 0 && f.roe <= 60 ? `: tiap Rp100 modal menghasilkan laba Rp${Math.round(f.roe)} setahun` : ''}.`);
  if (f.epsGrowth >= 15 && !luar && !(f.netMargin < 0 || f.roe < 0)) add(5, f.epsGrowth > 300 ? 'Labanya melonjak dibanding tahun lalu.' : `Labanya tumbuh ${Math.round(f.epsGrowth)}% dibanding tahun lalu.`);
  if (f.peVsSector > 0 && f.peVsSector < 0.8 && !luar) add(5, 'Harganya lebih murah dari perusahaan sejenis.');
  if (f.divYield >= 4 && f.divYield < 25) add(4, rugi ? `Setahun terakhir masih membagi dividen sekitar ${n1(f.divYield)}%, walau usahanya sedang rugi.` : s.fund && s.fund.rutin === false ? `Setahun ini membagi dividen ${n1(f.divYield)}%, tetapi setahun sebelumnya tidak ada.` : `Rajin membagi untung: dividen sekitar ${n1(f.divYield)}% setahun.`);
  if ((f.accumScore || 0) >= 60 && s.plan.type !== 'Akumulasi') add(4, 'Pola transaksinya menunjukkan pembeli lebih kuat dari penjual.');
  if (f.emaStackBull && s.plan.type !== 'Trend Following') add(3, 'Arah harganya naik, baik jangka pendek maupun panjang.');
  return o.sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
};
exports.warn = (s, rep) => {
  const f = s.f, o = []; const add = (w, t) => o.push([w, t]);
  if (s.goreng && s.goreng.level === 'Tinggi') add(12, 'Berciri saham gorengan: harganya mudah dimainkan. Jauhi.');
  else if (s.goreng && s.goreng.level === 'Sedang') add(7, 'Ada sedikit ciri saham gorengan, jadi jangan pasang besar.');
  if (f.netMargin < 0 || f.roe < 0) add(9, 'Perusahaannya sedang merugi.');
  const L = s.fund || {}; if (L.rugiAkhir && !(f.netMargin < 0 || f.roe < 0)) add(8, 'Tiga bulan terakhir perusahaannya rugi.');
  if (L.luar && s.sector !== 'Keuangan') add(7, 'Labanya banyak datang dari luar usaha utamanya, jadi belum tentu terulang.');
  if (L.minus) add(8, 'Utangnya lebih besar dari semua hartanya.');
  if (f.der > 200 && s.sector !== 'Keuangan') add(8, `Utangnya besar: Rp${n1(f.der / 100)} untuk tiap Rp1 modal.`);
  if (s.plan.bias < 0) add(10, 'Arah harganya masih turun.');
  if (f.rsi > 75) add(7, 'Sudah naik cepat, rawan turun dulu.');
  if (f.avgValue20 < 1e9) add(8, 'Jarang diperdagangkan, jadi bisa susah dijual.');
  if (f.atrPct >= 6) add(6, `Harganya liar, biasa bergerak ${n1(f.atrPct)}% sehari.`);
  if ((f.distScore || 0) >= 50) add(7, 'Pola transaksinya menunjukkan penjual sedang dominan.');
  if (s.ff && s.ff.streak === 0 && s.ff.net5d < 0) add(4, 'Investor asing sedang mengurangi.');
  if (f.nearResist && !f.breakout) add(4, 'Sedikit di atas harga sekarang ada batas yang pernah menahannya.');
  if (f.epsGrowth <= -15) add(6, 'Labanya turun dibanding tahun lalu.');
  if (f.peVsSector > 1.6) add(5, 'Harganya jauh lebih mahal dari perusahaan sejenis.');
  if (s.plan.bias > 0 && s.plan.targets.length) { const j = (1 - s.plan.invalid / f.close) * 100; if (j > 15) add(8, `Batas ruginya jauh: kalau salah bisa rugi sekitar ${Math.round(j)}%.`); else if (j > 0 && j < f.atrPct) add(7, 'Batas ruginya dekat sekali, gampang kena hanya karena naik-turun biasa.'); }
  if (rep.usaha == null) add(3, 'Laporan keuangannya tidak lengkap, jadi nilai usahanya belum bisa dinilai.');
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
const bahaya = (s) => { const f = s.f; return f.atrPct >= 6 ? 'Harganya liar' : f.netMargin < 0 || f.roe < 0 ? 'Perusahaannya sedang merugi' : f.der > 200 && s.sector !== 'Keuangan' ? 'Utangnya besar' : null; };
// Masuk di nilai 62, baru keluar di bawah 56: tanpa jarak ini putusan mudah berganti hanya karena nilai bergeser satu angka
exports.verdict = (s, score, rr, rules, now = s.f.close, before = false) => {
  const f = s.f, p = s.plan;
  if (f.ppk || (s.goreng && s.goreng.level === 'Tinggi') || bahaya(s)) return { v: 'hindari' };
  const good = score >= Math.max(62, rules.minScore) - (before ? 6 : 0) && adaLaporan(s) && p.bias > 0 && p.targets.length && sepadan(p, now).rr >= rr && f.avgValue20 >= 1e9;
  if (!good) return { v: 'pantau' };
  return now > p.entry[1] ? { v: 'pantau', wait: 'turun' } : now < p.entry[0] ? { v: 'pantau', wait: 'naik' } : { v: 'menarik' };
};
// Satu sebab utama kenapa belum boleh beli, dengan angka. Urutannya dari yang paling menentukan.
const uang = (x) => (x >= 1e6 ? `Rp${n1(x / 1e6)} juta` : x < 1000 ? 'kurang dari Rp1 ribu' : `Rp${Math.round(x / 1000)} ribu`);
exports.whyNot = (s, score, rr, rules, rep, st, now = s.f.close) => {
  const f = s.f, p = s.plan; if (st.v === 'menarik') return null;
  if (st.old) return 'Sahamnya sedang tidak diperdagangkan.';
  if (f.ppk) return 'Jual belinya berciri papan pemantauan khusus: hanya cocok di beberapa waktu sehari.';
  if (s.goreng && s.goreng.level === 'Tinggi') return 'Berciri saham gorengan: harganya mudah dimainkan.';
  const b = bahaya(s); if (b) return `${b}. Saham seperti ini lebih sering jatuh dalam.`;
  if (st.wait === 'turun') return 'Sahamnya lolos, tetapi harganya sudah lewat dari area beli. Tunggu turun.';
  if (st.wait === 'naik') return 'Sahamnya lolos, tetapi harganya belum sampai area beli. Tunggu dulu.';
  if (p.bias < 0) return 'Arah harganya masih turun.';
  if (score < 40) return `Nilainya cuma ${score} dari 100, masih jauh dari cukup.`;
  if (!(p.bias > 0) || !p.targets.length) return 'Harganya belum jelas mau ke mana, jadi kami tidak bisa bilang beli di berapa.';
  if (f.avgValue20 < 1e9) return 'Terlalu jarang diperdagangkan, jadi bisa susah dijual lagi.';
  const h = hasil(p, now), win = h.win * 1e6, lose = h.lose * 1e6; // angka yang sama dengan timbangan di layar: memakai harga sekarang
  if (!(sepadan(p, now).rr >= rr)) return win <= 0 ? 'Targetnya terlalu dekat: untungnya habis untuk biaya beli dan jual.' : lose <= 0 ? 'Harganya sudah di bawah batas rugi, jadi rencananya batal.' : `Untungnya kurang besar. Tiap Rp1 juta: bisa rugi ${uang(lose)} demi untung ${uang(win)}. ${rr > 1.3 ? `Saat pasar begini, untungnya harus minimal ${n1(rr)} kali ruginya.` : `Syarat kami, untungnya minimal ${n1(rr)} kali ruginya.`}`;
  if (!adaLaporan(s)) return 'Laporan keuangannya tidak lengkap, jadi belum bisa dinilai utuh.';
  const min = Math.max(62, rules.minScore), nm = { arah: 'arah harga', minat: 'minat pembeli', usaha: 'kesehatan usaha', wajar: 'harganya yang mahal', cair: 'sepinya transaksi' };
  const low = Object.keys(nm).filter((k) => rep[k] != null).sort((a, b) => rep[a] - rep[b])[0];
  if (score < min) return `Nilainya ${score}, minimal ${min}${rules.minScore > 62 ? ' karena pasar sedang lesu' : ''}. Nilai terlemahnya: ${nm[low]}.`;
  return 'Belum lolos semua syarat hari ini.';
};
exports.stale = (day) => `Tidak ada transaksi sejak ${new Date(day + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' })}. Harganya bisa sudah basi.`;

const MEAN = {
  'Y:GC=F': ['Emas', 'Biasanya naik saat orang cemas.'], 'Y:SI=F': ['Perak', 'Dipakai perhiasan dan industri.'], 'Y:HG=F': ['Tembaga', 'Naik saat pabrik dunia sibuk.'],
  'Y:BZ=F': ['Minyak Brent', 'Patokan harga minyak dunia.'], 'Y:NG=F': ['Gas alam', 'Patokan harga gas Amerika.'], 'Y:MTF=F': ['Batu bara', 'Patokan Eropa, arahnya mirip batu bara Indonesia.'],
  'Y:ZL=F': ['Minyak nabati', 'Minyak kedelai, biasanya searah dengan sawit.'], 'Y:IDR=X': ['Dolar ke rupiah', 'Naik berarti rupiah melemah.'], 'Y:^GSPC': ['Bursa Amerika', 'Indeks 500 perusahaan besar (S&P 500).'],
  'Y:^HSI': ['Bursa Hong Kong', 'Indeks Hang Seng.'], 'Y:^VIX': ['Tingkat cemas', 'Di atas 25 berarti pasar Amerika sedang takut (VIX).'],
};
exports.MEAN = MEAN;
exports.mood = (score, count) => {
  const m = score >= 60 ? 'cerah' : score >= 40 ? 'ragu' : 'lesu';
  const head = { cerah: 'Pasar sedang bersemangat', ragu: 'Pasar masih ragu-ragu', lesu: 'Pasar sedang lesu' }[m];
  const act = m === 'lesu' ? (count ? `Lebih aman menunggu. Kalau tetap mau melirik, cuma ${count} saham yang lolos syarat ketat.` : 'Lebih aman menunggu. Belum ada saham yang lolos syarat hari ini.')
    : count ? `Ada ${count} saham yang layak dilirik.${m === 'ragu' ? ' Beli sedikit-sedikit saja.' : ''}` : 'Belum ada saham yang lolos syarat hari ini. Tidak apa-apa menunggu.';
  return { m, head, act };
};
