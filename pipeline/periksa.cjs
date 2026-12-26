// Pemeriksaan laporan keuangan per saham. Tanda "awas" berarti ada angka yang perlu dilihat, bukan tuduhan.
// raw: {cur, d:{annualX|quarterlyX|trailingX:[[tanggal, angka], ...]}} (bentuk yang sama dengan keluaran fund.cjs)
// opsi: {sektor, nama, fx (mata uang laporan ke mata uang harga), kini 'YYYY-MM-DD', lampau: true bila menghitung tanggal lampau}
const ada = Number.isFinite, HARI = 864e5, jarak = (a, b) => (Date.parse(a) - Date.parse(b)) / HARI;
const JEDA = { annual: 100, quarterly: 60, trailing: 60 }; // sama dengan fund.LAG
const A = exports.AMBANG = {
  basi: 560, kasLaba: 0.6, kasLabaLambat: 0.3, naikHari: 1.3, hariPiutang: 15, hariStok: 20, kecil: 0.05, ubahUkuran: 2.5,
  tahunUtang: 5, der: 1, derBerat: 3, tahunBerat: 3, bunga: 1.5, saham: 0.1, luar: 0.33, lepas: 0.2, laba: 0.75, margin: 0.8, marginPoin: 3,
  dividen: 1.1, modal: 0.1, modalBank: 0.06, akumulasiRugi: 0.5, cadangan: 5, cadanganNaik: 1,
};
// Jenis yang harus ditambahkan ke daftar K di fund.cjs
exports.JENIS = ['OperatingRevenue', 'CostOfRevenue', 'GrossProfit', 'OperatingIncome', 'PretaxIncome', 'TaxProvision', 'InterestExpense', 'NetIncome', 'NetIncomeCommonStockholders', 'NetIncomeIncludingNoncontrollingInterests', 'StockholdersEquity', 'TotalEquityGrossMinorityInterest', 'NetIncomeDiscontinuousOperations', 'RetainedEarnings', 'TotalAssets', 'TotalDebt', 'CashAndCashEquivalents', 'CashCashEquivalentsAndShortTermInvestments', 'AccountsReceivable', 'Inventory', 'OrdinarySharesNumber', 'OperatingCashFlow', 'CashFlowsfromusedinOperatingActivitiesDirect', 'FreeCashFlow', 'CapitalExpenditure', 'NetIncomeDiscontinuousOperations', 'Receivables', 'CashDividendsPaid', 'CommonStockDividendPaid', 'RepurchaseOfCapitalStock', 'NetLoan', 'AllowanceForLoansAndLeaseLosses', 'TotalDeposits'];

const koma = (x, n = 1) => { const s = Math.abs(x).toFixed(n).replace(/\.0+$/, ''); return (x < 0 && Number(s) !== 0 ? '-' : '') + s.replace('.', ','); };
const persen = (x) => x > 0 && x < 0.0005 ? 'kurang dari 0,1%' : koma(x * 100, Math.abs(x) < 0.1 ? 1 : 0) + '%';
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const bulan = (t) => BLN[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4);
const jml = (a) => a.reduce((x, y) => x + y, 0), rata = (a) => jml(a) / a.length;
const tengah = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const kali = (x) => (x > 20 ? 'lebih dari 20' : koma(x, x < 10 ? 1 : 0)) + ' kali', lamaTahun = (x) => (x > 30 ? 'lebih dari 30' : koma(x)) + ' tahun';

exports.jenis = (raw, o) => {
  const d = (raw && raw.d) || {};
  if (/visa|mastercard/i.test(o.nama || '')) return 'biasa'; // jaringan pembayaran: laporannya seperti perusahaan biasa
  if (d.annualTotalDeposits) return 'bank';
  if (/keuangan/i.test(o.sektor || '')) return 'keuangan'; // pembiayaan, asuransi, induk investasi
  if (/properti/i.test(o.sektor || '')) return 'properti';
  return 'biasa';
};

exports.periksa = (raw, o = {}) => {
  const kini = o.kini || new Date().toISOString().slice(0, 10), D = (raw && raw.d) || {};
  const deretKosong = { tahun: [], penjualan: [], laba: [], kas: [], utang: [] };
  const ambil = (p, k) => { const a = D[p + k] || []; return o.lampau ? a.filter((x) => jarak(kini, x[0]) >= JEDA[p]) : a.filter((x) => x[0] <= kini); };
  const akhir = (a) => a[a.length - 1];
  const fx = ada(o.fx) && o.fx > 0 ? o.fx : 1, rp = raw && (raw.cur === 'IDR' || fx > 1000);
  const uang = (x) => { const v = Math.abs(x * fx), t = v >= 1e12 ? [1e12, 'triliun'] : v >= 1e9 ? [1e9, 'miliar'] : [1e6, 'juta'], n = v / t[0]; const tanda = rp ? 'Rp' : raw.cur === 'USD' || fx !== 1 ? 'US$' : (raw.cur || '') + ' '; return tanda + koma(n, n < 100 ? 1 : 0) + ' ' + t[1]; };

  // --- Pembaca angka ---
  const labaT = ambil('annual', 'NetIncomeCommonStockholders').length ? 'NetIncomeCommonStockholders' : 'NetIncome';
  const TGL = ambil('annual', labaT).map((x) => x[0]).slice(-4);
  const at = (k, t) => { const x = ambil('annual', k).find((y) => y[0] === t); return x ? x[1] : NaN; };
  // Setahun terakhir: angka berjalan, atau empat kuartal berurutan, atau laporan tahunan; ambil yang terbaru
  const setahun = (k) => {
    const c = [], t = akhir(ambil('trailing', k)), y = akhir(ambil('annual', k)), q = ambil('quarterly', k).slice(-4);
    if (y) c.push(y); if (t) c.push(t); if (q.length === 4 && jarak(q[3][0], q[0][0]) < 290) c.push([q[3][0], jml(q.map((x) => x[1]))]);
    return c.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))[0];
  };
  const terbaru = (k) => { const q = akhir(ambil('quarterly', k)), y = akhir(ambil('annual', k)); return !q ? y : !y ? q : q[0] >= y[0] ? q : y; };
  const v = (x) => (x ? x[1] : NaN), isi = (...a) => a.find(ada) ?? NaN;
  const kasUsaha = (f) => isi(f('CashFlowsfromusedinOperatingActivitiesDirect'), f('OperatingCashFlow'), f('FreeCashFlow') - f('CapitalExpenditure'));
  // Laba seluruh grup dari usaha yang masih berjalan (tidak termasuk penjualan anak usaha)
  const labaGrup = (f) => isi(f('PretaxIncome') - f('TaxProvision'), f('NetIncomeIncludingNoncontrollingInterests'), f(labaT));
  const pada = (t) => (k) => at(k, t), th = (k) => v(setahun(k));
  // Laba dari usaha yang dilepas, hanya bila memang dicatat pada tanggal yang sama. Tidak ditebak dari selisih angka lain.
  const lepasKini = () => { const n = setahun(labaT), x = setahun('NetIncomeDiscontinuousOperations'); return n && x && n[0] === x[0] ? x[1] : 0; };
  const labaJalanKini = () => th(labaT) - lepasKini(), labaJalanTh = (t) => at(labaT, t) - (ada(at('NetIncomeDiscontinuousOperations', t)) ? at('NetIncomeDiscontinuousOperations', t) : 0);
  const selaras = (a, b) => { const x = setahun(a), y = setahun(b); return !!x && !!y && Math.abs(jarak(x[0], y[0])) < 10; };

  const tglNi = [setahun(labaT), terbaru('StockholdersEquity')].filter(Boolean).map((x) => x[0]).sort(), tgl = akhir(tglNi) || null;
  const jenis = exports.jenis(raw, o), bank = jenis === 'bank', uangan = bank || jenis === 'keuangan';
  const butir = [], lewati = [];
  const catat = (k, judul, hasil, kalimat, angka = {}) => butir.push({ k, hasil, judul, kalimat, angka });
  const kosong = (k, judul, kalimat) => catat(k, judul, 'kosong', kalimat || 'Data tidak tersedia.');
  const deret = !TGL.length ? deretKosong : { tahun: TGL.map((t) => +t.slice(0, 4)), penjualan: TGL.map((t) => bul(at('OperatingRevenue', t))), laba: TGL.map((t) => bul(at(labaT, t))), kas: TGL.map((t) => bul(kasUsaha(pada(t)))), utang: TGL.map((t) => bul(at('TotalDebt', t))) };
  function bul(x) { return ada(x) ? Math.round(x * fx) : null; }
  const keluar = () => ({ tgl, jenis, butir, lewati, deret });
  if (!tgl || jarak(kini, tgl) > A.basi) { kosong('umum', 'Laporan', tgl ? `Laporan terakhir per ${bulan(tgl)}, sudah kedaluwarsa.` : 'Laporan keuangan tidak tersedia.'); return keluar(); }

  // Induk investasi (pendapatan bisa minus karena mengikuti harga saham yang dimiliki)
  const induk = jenis === 'keuangan' && ambil('annual', 'OperatingRevenue').some((x) => x[1] < 0);
  const rentang = (T) => (T.length > 1 ? `${T[0].slice(0, 4)} sampai ${akhir(T).slice(0, 4)}` : T[0].slice(0, 4));
  const harta = v(terbaru('TotalAssets')), modal = v(terbaru('StockholdersEquity')), utang = v(terbaru('TotalDebt'));
  const tunai = isi(v(terbaru('CashCashEquivalentsAndShortTermInvestments')), v(terbaru('CashAndCashEquivalents'))), utangBersih = utang - tunai;

  // 1. Laba dibanding kas dari usaha
  { const k = 'kas', j = 'Kualitas laba (arus kas vs laba)';
    if (uangan) lewati.push({ k, alasan: 'Arus kas lembaga keuangan mengikuti simpanan dan pinjaman.' });
    else {
      const T = TGL.filter((t) => ada(kasUsaha(pada(t))) && ada(labaGrup(pada(t)))), L = jml(T.map((t) => labaGrup(pada(t)))), K = jml(T.map((t) => kasUsaha(pada(t)))), S = jml(T.map((t) => at('OperatingRevenue', t)));
      // Properti dan kontraktor dibayar belakangan atau membeli tanah lebih dulu, jadi batasnya lebih longgar
      const lambat = jenis === 'properti' || /karya|^pp$|wijaya|konstruksi|surya semesta/i.test(o.nama || ''), batas = lambat ? A.kasLabaLambat : A.kasLaba, g = { laba: L * fx, kas: K * fx, rasio: L > 0 ? K / L : null, tahun: T.length };
      // Yang terbaru ikut dilihat: laporan tahunan terakhir dan setahun berjalan, supaya kejadian lama tidak dibebankan ke keadaan sekarang
      const oT = ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'].map(setahun).find(Boolean), kT = oT ? oT[1] : NaN, tT = akhir(T), lT = labaGrup(th), kY = tT ? kasUsaha(pada(tT)) : NaN, lY = tT ? labaGrup(pada(tT)) : NaN, cukup = (a, b) => a > 0 && a >= batas * b;
      const parah = L <= 0 ? K <= 0 : K < batas * L && (!ada(S) || L - K > 0.01 * S), pulih = parah && oT && oT[0] > tT && cukup(kT, lT) && cukup(kY, lY), turun = !parah && oT && oT[0] > tT && kT < 0 && kY < 0;
      if (T.length < 2) kosong(k, j);
      else if (pulih) catat(k, j, 'baik', `Selama ${rentang(T)} ${K > 0 ? `arus kas operasi ${uang(K)} vs laba ${uang(L)}` : `arus kas operasi minus ${uang(K)}`}, tetapi 12 bulan terakhir positif ${uang(kT)}.`, g);
      else if (turun) catat(k, j, 'awas', `Arus kas operasi minus ${uang(kY)} pada ${tT.slice(0, 4)} dan minus ${uang(kT)} dalam 12 bulan sampai ${bulan(oT[0])}.`, g);
      else if (L <= 0) catat(k, j, K > 0 ? 'baik' : 'awas', K > 0 ? `Selama ${rentang(T)} rugi bersih ${uang(L)}, arus kas operasi tetap positif ${uang(K)}.` : `Selama ${rentang(T)} rugi bersih ${uang(L)} dan arus kas operasi minus ${uang(K)}.`, g);
      else if (K <= 0) catat(k, j, 'awas', `Selama ${rentang(T)} laba bersih ${uang(L)}, tetapi arus kas operasi minus ${uang(K)}${jenis === 'properti' ? ' (umum di properti karena akuisisi lahan)' : ''}.`, g);
      else { const r = K / L, buruk = r < batas && (!ada(S) || L - K > 0.01 * S); catat(k, j, buruk ? 'awas' : 'baik', `Selama ${rentang(T)}, arus kas operasi ${buruk ? 'hanya ' : ''}${koma(r * 100, 0)}% dari laba bersih.`, g); }
    } }

  // 2-3. Tagihan dan persediaan dibanding penjualan, dalam hari
  const hari = (k, j, pos, pembagi, tambah, kata) => {
    // Sumber kadang memakai arti berbeda untuk angka kuartalan dan tahunan; pakai jumlah seluruh piutang bila begitu
    if (pos === 'AccountsReceivable') { const a = akhir(ambil('quarterly', pos)), b = akhir(ambil('quarterly', 'Receivables')), c = akhir(ambil('annual', pos)), e = akhir(ambil('annual', 'Receivables')); if (a && b && c && e && a[0] === b[0] && c[0] === e[0] && a[1] === b[1] && c[1] !== e[1]) pos = 'Receivables'; }
    const n = terbaru(pos), p = setahun(pembagi); if (!n || !p) return kosong(k, j, kata.tiada);
    if (!(p[1] > 0)) return kosong(k, j); const bagian = n[1] / harta;
    if (bagian < A.kecil) return catat(k, j, 'baik', `${kata.nama} ${bagian < 0.0005 ? '' : 'hanya '}${persen(bagian)} dari total aset, tidak material.`, { bagian });
    const tua = TGL.filter((t) => jarak(n[0], t) > 200).slice(-3), H = tua.map((t) => (at(pos, t) / at(pembagi, t)) * 365).filter((x) => ada(x) && x >= 0);
    if (Math.abs(jarak(n[0], p[0])) > 100 || H.length < 2) return kosong(k, j);
    const hartaLama = rata(tua.map((t) => at('TotalAssets', t)).filter(ada)), ub = harta / hartaLama;
    if (ub > A.ubahUkuran) return kosong(k, j, `Total aset ${kali(ub)} rata-rata historis, tidak sebanding.`);
    const qr = ambil('quarterly', pembagi).find((x) => x[0] === n[0]), dasar = rata(H);
    // Penjualan yang sedang melonjak membuat hitungan setahun terlihat buruk, jadi dipakai yang lebih ringan dari setahun atau kuartal terakhir
    const h = Math.min((n[1] / p[1]) * 365, qr && qr[1] > 0 ? (n[1] / qr[1]) * 91.25 : Infinity); let buruk = h >= dasar * A.naikHari && h - dasar >= tambah;
    // Penguat: dibanding kuartal yang sama tahun lalu, supaya pola musiman tidak ikut dihitung
    const qp = ambil('quarterly', pos), l = qp.find((x) => Math.abs(jarak(n[0], x[0]) - 365) < 20), rq = ambil('quarterly', pembagi), r1 = rq.find((x) => x[0] === n[0]), r0 = l && rq.find((x) => x[0] === l[0]);
    if (buruk && l && r1 && r0 && l[1] > 0 && r0[1] > 0 && r1[1] > 0 && n[1] / l[1] < (r1[1] / r0[1]) * 1.05) buruk = false;
    const banding = h >= dasar * 1.05 ? 'naik dari' : h <= dasar * 0.95 ? 'turun dari' : 'hampir sama dengan';
    catat(k, j, buruk ? 'awas' : 'baik', `${kata.nama} per ${bulan(n[0])} setara ${koma(h, 0)} hari ${kata.per}, ${banding} rata-rata ${koma(dasar, 0)} hari pada ${rentang(tua)}.`, { hari: h, rata: dasar, nilai: n[1] * fx });
  };
  if (uangan) lewati.push({ k: 'piutang', alasan: 'Tidak relevan untuk lembaga keuangan.' }); else hari('piutang', 'Piutang usaha (DSO)', 'AccountsReceivable', 'OperatingRevenue', A.hariPiutang, { nama: 'Piutang usaha', per: 'penjualan', tiada: 'Data piutang usaha tidak tersedia terpisah.' });
  if (uangan) lewati.push({ k: 'persediaan', alasan: 'Tidak relevan untuk lembaga keuangan.' });
  else if (jenis === 'properti') lewati.push({ k: 'persediaan', alasan: 'Persediaan properti berupa lahan dan bangunan jangka panjang.' });
  else hari('persediaan', 'Persediaan (DIO)', 'Inventory', 'CostOfRevenue', A.hariStok, { nama: 'Persediaan', per: 'pemakaian', tiada: 'Tidak ada data persediaan, umum untuk perusahaan jasa.' });

  // 4. Beban utang
  { const k = 'utang', j = 'Leverage (net debt)';
    if (uangan) lewati.push({ k, alasan: 'Tidak relevan untuk lembaga keuangan.' });
    else if (!ada(utang) || !ada(modal) || !ada(tunai)) kosong(k, j);
    else {
      // Dua laporan tahunan terakhir ditambah setahun berjalan (bila lebih baru), kalau tidak tiga laporan tahunan
      const oT = ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'].map(setahun).find(Boolean), baru = oT && oT[0] > akhir(TGL), O = [...TGL.slice(baru ? -2 : -3).map((t) => kasUsaha(pada(t))), ...(baru ? [oT[1]] : [])].filter(ada), kas = O.length ? rata(O) : NaN, der = modal > 0 ? utang / modal : null, lama = kas > 0 ? utangBersih / kas : null, g = { utang: utang * fx, tunai: tunai * fx, der, tahun: lama };
      if (utangBersih <= 0) catat(k, j, 'baik', `Net cash: kas ${uang(tunai)}, ${utang > 0 ? `utang ${uang(utang)}` : 'tanpa utang berbunga'}.`, g);
      else if (!ada(kas)) kosong(k, j);
      else if (kas <= 0) { const b = der === null || der > 0.5; catat(k, j, b ? 'awas' : 'baik', b ? `Net debt ${uang(utangBersih)}, sedangkan arus kas operasi rata-rata minus ${uang(kas)} per tahun.` : `Utang ${uang(utang)}, kecil dibanding ekuitas ${uang(modal)}.`, g); }
      else { const b = (der === null && lama > A.tahunBerat) || (der > A.der && lama > A.tahunUtang) || (der > A.derBerat && lama > A.tahunBerat); catat(k, j, b ? 'awas' : 'baik', `Net debt ${uang(utangBersih)}, setara ${lamaTahun(lama)} arus kas operasi${b && der !== null ? `, DER ${kali(der)}` : ''}.`, g); }
    } }

  // 5. Kemampuan bayar bunga
  { const k = 'bunga', j = 'Interest coverage', sama = selaras('OperatingIncome', 'InterestExpense'), Y = sama ? null : [...TGL].reverse().find((t) => ada(at('OperatingIncome', t)) && at('InterestExpense', t) > 0 && jarak(kini, t) < A.basi), op = Y ? at('OperatingIncome', Y) : th('OperatingIncome'), b = Y ? at('InterestExpense', Y) : th('InterestExpense'), saat = Y ? `12 bulan sampai ${bulan(Y)}` : '12 bulan terakhir';
    if (uangan) lewati.push({ k, alasan: 'Tidak relevan untuk lembaga keuangan.' });
    else if (ada(utang) && ada(harta) && utang < 0.01 * harta) catat(k, j, 'baik', `Utang hanya ${persen(utang / harta)} dari total aset, beban bunga tidak material.`, { bagian: utang / harta });
    else if (!ada(op) || !(b > 0) || (!sama && !Y)) kosong(k, j, 'Data beban bunga tidak lengkap.');
    else { const r = op / b, aman = tunai > 10 * b && utangBersih < 0, g = { laba: op * fx, bunga: b * fx, kali: r };
      if (op <= 0) { catat(k, j, aman ? 'baik' : 'awas', aman ? `Laba usaha negatif, tetapi kas ${uang(tunai)} jauh di atas beban bunga tahunan ${uang(b)}.` : `Rugi usaha ${uang(op)} dalam ${saat}, beban bunga ${uang(b)}.`, g); }
      else if (r < A.bunga && aman) catat(k, j, 'baik', `Interest coverage ${kali(r)}, tetapi kas ${uang(tunai)} jauh di atas beban bunga tahunan ${uang(b)}.`, g);
      else catat(k, j, r < A.bunga ? 'awas' : 'baik', r > 50 ? `Interest coverage ${saat} di atas 50x.` : `Interest coverage ${saat} ${r < A.bunga ? 'hanya ' : ''}${koma(r, r < 10 ? 1 : 0)}x.`, g); }
  }

  // 6. Saham bertambah
  { const k = 'saham', j = 'Dilusi saham', n = terbaru('OrdinarySharesNumber'), T = n ? ambil('annual', 'OrdinarySharesNumber').filter((x) => jarak(n[0], x[0]) > 300 && jarak(n[0], x[0]) < 1200 && x[1] > 0) : [], w = T[0];
    if (!w || !(n[1] > 0)) kosong(k, j);
    else { const r = n[1] / w[1], g = { dulu: w[1], kini: n[1], naik: r - 1 };
      // Pemecahan saham yang belum disesuaikan sumber: jumlah berlipat bulat padahal modal hampir tidak berubah
      const urut = [...T, n], ek = (t) => { const x = [...ambil('annual', 'StockholdersEquity'), ...ambil('quarterly', 'StockholdersEquity')].find((y) => y[0] === t); return x ? x[1] : NaN; };
      const bulat = urut.some((x, i) => { if (!i) return false; const l = urut[i - 1], q = x[1] / l[1], m = ek(x[0]) / ek(l[0]); return q >= 1.8 && Math.abs(q - Math.round(q)) < 0.03 * q && m > 0 && Math.abs(m - 1) < 0.3; });
      if (bulat || r < 0.6) kosong(k, j, 'Jumlah saham berubah tajam, kemungkinan stock split atau reverse split, tidak dinilai.');
      else catat(k, j, r - 1 >= A.saham ? 'awas' : 'baik', r - 1 >= A.saham ? `Sejak ${bulan(w[0])} jumlah saham ${r >= 2 ? `menjadi ${kali(r)} lipat` : `bertambah ${persen(r - 1)}`}, EPS terdilusi.` : Math.abs(r - 1) < 0.005 ? `Jumlah saham hampir tidak berubah sejak ${bulan(w[0])}.` : `Jumlah saham ${r > 1 ? 'hanya bertambah' : 'berkurang'} ${persen(Math.abs(r - 1))} sejak ${bulan(w[0])}.`, g); }
  }

  // 7. Laba dari luar usaha utama
  { const k = 'luar', j = 'Laba non-operasional', P = th('PretaxIncome'), op = th('OperatingIncome'), semua = th(labaT), lepas = lepasKini();
    if (uangan) lewati.push({ k, alasan: 'Tidak relevan untuk lembaga keuangan.' });
    else if (semua > 0 && lepas > A.lepas * semua) catat(k, j, 'awas', `Dari laba 12 bulan ${uang(semua)}, ${uang(lepas)} dari operasi yang dihentikan, tidak berulang.`, { laba: semua * fx, lepas: lepas * fx });
    else if (!ada(P) || !ada(op) || !selaras('PretaxIncome', 'OperatingIncome')) kosong(k, j);
    else if (P <= 0) lewati.push({ k, alasan: 'Laba sebelum pajak 12 bulan terakhir negatif.' });
    else { const luar = 1 - op / P, g = { usaha: op * fx, sebelumPajak: P * fx, luar };
      catat(k, j, luar > A.luar ? 'awas' : 'baik', op <= 0 ? `Rugi usaha ${uang(op)}, laba sebelum pajak ${uang(P)} berasal dari pos non-operasional.` : luar > A.luar ? `${koma(luar * 100, 0)}% laba sebelum pajak dari pos non-operasional, misalnya selisih kurs, entitas asosiasi, atau penjualan aset.` : luar > 0.05 ? `${koma((1 - luar) * 100, 0)}% laba sebelum pajak dari operasional.` : 'Laba berasal dari operasional.', g); }
  }

  // 8. Arah laba dan margin
  { const k = 'laba', j = 'Tren laba dan margin', tk = setahun(labaT), n = labaJalanKini(), sisa = Math.abs(lepasKini()) > 0.05 * Math.abs(n) ? ' dari operasi yang dilanjutkan' : '', T = TGL.filter((t) => tk && jarak(tk[0], t) > 200).slice(-3), H = T.map(labaJalanTh).filter(ada);
    if (induk) lewati.push({ k, alasan: 'Laba perusahaan induk investasi mengikuti nilai portofolionya.' });
    else if (!ada(n) || H.length < 2) kosong(k, j);
    else { const m = tengah(H), rugi = H.filter((x) => x < 0).length, g = { kini: n * fx, biasa: m * fx };
      const mk = (f) => { const s = f('OperatingRevenue'), x = f('GrossProfit'); return s > 0 && ada(x) ? (x / s) * 100 : NaN; }, mn = mk(th), M = T.map((t) => mk(pada(t))).filter(ada), mr = M.length > 1 ? rata(M) : NaN, turun = !uangan && mr > 0 && mn < mr * A.margin && mr - mn >= A.marginPoin;
      if (n < 0) catat(k, j, 'awas', `Rugi bersih ${uang(n)} dalam 12 bulan sampai ${bulan(tk[0])}${rugi ? (rugi === H.length ? `, dan ${H.length} tahun sebelumnya juga rugi` : `, dan ${rugi} dari ${H.length} tahun sebelumnya juga rugi`) : ''}.`, g);
      else if (rugi >= 2) catat(k, j, 'awas', `Laba 12 bulan terakhir ${uang(n)}, tetapi ${rugi === H.length ? `${H.length} tahun sebelumnya selalu rugi` : `${rugi} dari ${H.length} tahun sebelumnya rugi`}.`, g);
      else if (n < A.laba * m) catat(k, j, 'awas', `Laba 12 bulan sampai ${bulan(tk[0])}${sisa} ${uang(n)}, ${persen(1 - n / m)} di bawah median (${uang(m)}).`, g);
      else if (turun) catat(k, j, 'awas', `Gross margin turun ke ${koma(mn, 0)}% dari rata-rata ${koma(mr, 0)}%.`, Object.assign(g, { margin: mn, marginBiasa: mr }));
      else catat(k, j, 'baik', m <= 0 ? `Turnaround: laba ${uang(n)} dalam 12 bulan sampai ${bulan(tk[0])}.` : `Laba 12 bulan sampai ${bulan(tk[0])}${sisa} ${uang(n)}, ${n >= m * 1.05 ? (n > 2 * m ? 'jauh di atas' : persen(n / m - 1) + ' di atas') : n <= m * 0.95 ? persen(1 - n / m) + ' di bawah' : 'setara'} median (${uang(m)}).`, g); }
  }

  // 9. Dividen dibanding laba dan kas. Dividen tahun ini biasanya dari laba tahun lalu, jadi dipakai pembanding yang lebih longgar dari keduanya.
  { const k = 'dividen', j = 'Dividend payout', kd = ambil('annual', 'CommonStockDividendPaid').length >= ambil('annual', 'CashDividendsPaid').length ? 'CommonStockDividendPaid' : 'CashDividendsPaid';
    const T = TGL.slice(-3).filter((t) => ada(at(kd, t))), d = jml(T.map((t) => Math.abs(at(kd, t))));
    if (induk) lewati.push({ k, alasan: 'Laba perusahaan induk investasi mengikuti nilai portofolionya.' });
    else if (T.length < 2 || d === 0) kosong(k, j, 'Data pembayaran dividen tidak cukup.');
    else {
      const geser = T.map((t) => TGL[TGL.indexOf(t) - 1]), G = geser.every(Boolean) ? geser : null;
      const besar = (f) => { const c = [T, G].filter((x) => x && x.every((t) => ada(f(t)))).map((x) => ({ x: jml(x.map(f)), T: x })); return c.sort((p, q) => q.x - p.x)[0]; };
      const L = besar((t) => at(labaT, t)), F = uangan ? undefined : besar((t) => at('FreeCashFlow', t)), O = uangan ? undefined : besar((t) => kasUsaha(pada(t))), g = { dividen: d * fx, laba: L ? L.x * fx : null, kasBebas: F ? F.x * fx : null };
      const jual = jml(T.map((t) => at('OperatingRevenue', t))), kecil = d < 0.005 * jual || (O && O.x > 0 && d < 0.05 * O.x);
      if (!L) kosong(k, j);
      else if (kecil) catat(k, j, 'baik', `Selama ${rentang(T)} dividen ${uang(d)}, tidak material.`, g);
      else if (L.x <= 0) catat(k, j, 'awas', `Selama ${rentang(T)} dividen ${uang(d)} dibayar saat akumulasi laba negatif ${uang(L.x)}.`, g);
      else if (d > A.dividen * L.x) catat(k, j, 'awas', `Dividen ${rentang(T)} ${uang(d)}, melebihi laba ${rentang(L.T)} ${uang(L.x)}.`, g);
      else if (F && utangBersih > 0 && F.x <= 0) catat(k, j, 'awas', `Selama ${rentang(T)} dividen ${uang(d)} dibayar saat free cash flow negatif.`, g);
      else if (F && utangBersih > 0 && d > A.dividen * F.x) catat(k, j, 'awas', `Dividen ${rentang(T)} ${uang(d)}, melebihi free cash flow ${rentang(F.T)} ${uang(F.x)}.`, g);
      else catat(k, j, 'baik', `Payout ratio ${rentang(T)} ${koma((d / L.x) * 100, 0)}%.`, g);
    } }

  // 10. Modal sendiri
  { const k = 'modal', j = 'Ekuitas', re = v(terbaru('RetainedEarnings')), T = TGL;
    if (!ada(modal) || !(harta > 0)) kosong(k, j);
    else { const r = modal / harta, beli = jml(T.map((t) => Math.abs(at('RepurchaseOfCapitalStock', t)) || 0)), bagi = jml(T.map((t) => Math.abs(isi(at('CommonStockDividendPaid', t), at('CashDividendsPaid', t))) || 0)), g = { modal: modal * fx, bagian: r, akumulasi: ada(re) ? re * fx : null };
      const untung = T.length > 2 && T.every((t) => at(labaT, t) > 0) && beli > 0, batas = bank ? A.modalBank : jenis === 'keuangan' ? 0.08 : A.modal, kurang = batas * harta - modal;
      if (r < batas && untung && beli + bagi > kurang && !uangan) catat(k, j, 'baik', `Ekuitas ${modal < 0 ? 'minus ' : 'hanya '}${uang(modal)}, tetapi konsisten laba dan mengembalikan ${uang(beli + bagi)} ke pemegang saham selama ${rentang(T)}.`, g);
      else if (modal <= 0) catat(k, j, 'awas', `Ekuitas negatif ${uang(modal)} per ${bulan(terbaru('StockholdersEquity')[0])}.`, g);
      else if (r < batas) catat(k, j, 'awas', `Ekuitas hanya ${koma(r * 100)}% dari total aset.`, g);
      else if (re < 0 && !untung && -re > A.akumulasiRugi * (modal - re)) catat(k, j, 'awas', `Akumulasi defisit ${uang(re)}, ekuitas ${uang(modal)}.`, g);
      else catat(k, j, 'baik', `Ekuitas ${koma(r * 100, r < 0.1 ? 1 : 0)}% dari total aset.`, g); }
  }

  // 11. Khusus bank: cadangan kredit bermasalah
  if (bank) { const k = 'cadangan', j = 'Cadangan kerugian kredit (CKPN)', a = terbaru('AllowanceForLoansAndLeaseLosses'), l = terbaru('NetLoan');
    const r = a && l && a[0] === l[0] ? (Math.abs(a[1]) / (l[1] + Math.abs(a[1]))) * 100 : NaN, H = TGL.filter((t) => a && jarak(a[0], t) > 200).slice(-3).map((t) => { const x = Math.abs(at('AllowanceForLoansAndLeaseLosses', t)); return (x / (at('NetLoan', t) + x)) * 100; }).filter(ada);
    if (!ada(r) || H.length < 2) kosong(k, j);
    else { const m = rata(H), b = (r >= A.cadangan && r > m * 0.95) || r - m >= A.cadanganNaik; catat(k, j, b ? 'awas' : 'baik', `CKPN ${koma(r)}% dari total kredit, rata-rata historis ${koma(m)}%.`, { kini: r, biasa: m }); } }
  return keluar();
};
