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
exports.JENIS = ['OperatingRevenue', 'CostOfRevenue', 'GrossProfit', 'OperatingIncome', 'PretaxIncome', 'TaxProvision', 'InterestExpense', 'NetIncome', 'NetIncomeCommonStockholders', 'NetIncomeIncludingNoncontrollingInterests', 'StockholdersEquity', 'RetainedEarnings', 'TotalAssets', 'TotalDebt', 'CashAndCashEquivalents', 'CashCashEquivalentsAndShortTermInvestments', 'AccountsReceivable', 'Inventory', 'OrdinarySharesNumber', 'OperatingCashFlow', 'CashFlowsfromusedinOperatingActivitiesDirect', 'FreeCashFlow', 'CapitalExpenditure', 'NetIncomeDiscontinuousOperations', 'Receivables', 'CashDividendsPaid', 'CommonStockDividendPaid', 'RepurchaseOfCapitalStock', 'NetLoan', 'AllowanceForLoansAndLeaseLosses', 'TotalDeposits'];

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
  const seratus = rp ? 'Rp100' : 'US$100', satuan = rp ? 'Rp' : 'US$';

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
  const kosong = (k, judul, kalimat) => catat(k, judul, 'kosong', kalimat || 'Datanya tidak tersedia, jadi belum bisa diperiksa.');
  const deret = !TGL.length ? deretKosong : { tahun: TGL.map((t) => +t.slice(0, 4)), penjualan: TGL.map((t) => bul(at('OperatingRevenue', t))), laba: TGL.map((t) => bul(at(labaT, t))), kas: TGL.map((t) => bul(kasUsaha(pada(t)))), utang: TGL.map((t) => bul(at('TotalDebt', t))) };
  function bul(x) { return ada(x) ? Math.round(x * fx) : null; }
  const keluar = () => ({ tgl, jenis, butir, lewati, deret });
  if (!tgl || jarak(kini, tgl) > A.basi) { kosong('umum', 'Laporan', tgl ? `Laporan terakhir yang tersedia sampai ${bulan(tgl)}, sudah terlalu lama untuk dinilai.` : 'Laporan keuangannya tidak tersedia.'); return keluar(); }

  // Induk investasi (pendapatan bisa minus karena mengikuti harga saham yang dimiliki)
  const induk = jenis === 'keuangan' && ambil('annual', 'OperatingRevenue').some((x) => x[1] < 0);
  const rentang = (T) => (T.length > 1 ? `${T[0].slice(0, 4)} sampai ${akhir(T).slice(0, 4)}` : T[0].slice(0, 4));
  const harta = v(terbaru('TotalAssets')), modal = v(terbaru('StockholdersEquity')), utang = v(terbaru('TotalDebt'));
  const tunai = isi(v(terbaru('CashCashEquivalentsAndShortTermInvestments')), v(terbaru('CashAndCashEquivalents'))), utangBersih = utang - tunai;

  // 1. Laba dibanding kas dari usaha
  { const k = 'kas', j = 'Laba menjadi uang kas';
    if (uangan) lewati.push({ k, alasan: 'Kas perusahaan keuangan naik turun mengikuti simpanan dan pinjaman.' });
    else {
      const T = TGL.filter((t) => ada(kasUsaha(pada(t))) && ada(labaGrup(pada(t)))), L = jml(T.map((t) => labaGrup(pada(t)))), K = jml(T.map((t) => kasUsaha(pada(t)))), S = jml(T.map((t) => at('OperatingRevenue', t)));
      // Properti dan kontraktor dibayar belakangan atau membeli tanah lebih dulu, jadi batasnya lebih longgar
      const lambat = jenis === 'properti' || /karya|^pp$|wijaya|konstruksi|surya semesta/i.test(o.nama || ''), batas = lambat ? A.kasLabaLambat : A.kasLaba, g = { laba: L * fx, kas: K * fx, rasio: L > 0 ? K / L : null, tahun: T.length };
      // Yang terbaru ikut dilihat: laporan tahunan terakhir dan setahun berjalan, supaya kejadian lama tidak dibebankan ke keadaan sekarang
      const oT = ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'].map(setahun).find(Boolean), kT = oT ? oT[1] : NaN, tT = akhir(T), lT = labaGrup(th), kY = tT ? kasUsaha(pada(tT)) : NaN, lY = tT ? labaGrup(pada(tT)) : NaN, cukup = (a, b) => a > 0 && a >= batas * b;
      const parah = L <= 0 ? K <= 0 : K < batas * L && (!ada(S) || L - K > 0.01 * S), pulih = parah && oT && oT[0] > tT && cukup(kT, lT) && cukup(kY, lY), turun = !parah && oT && oT[0] > tT && kT < 0 && kY < 0;
      if (T.length < 2) kosong(k, j);
      else if (pulih) catat(k, j, 'baik', `Selama ${rentang(T)} ${K > 0 ? `kas dari usaha ${uang(K)} dibanding laba ${uang(L)}` : `usahanya menghabiskan kas ${uang(K)}`}, tetapi setahun terakhir sudah menghasilkan kas ${uang(kT)}.`, g);
      else if (turun) catat(k, j, 'awas', `Usahanya menghabiskan kas ${uang(kY)} pada ${tT.slice(0, 4)} dan ${uang(kT)} dalam setahun sampai ${bulan(oT[0])}.`, g);
      else if (L <= 0) catat(k, j, K > 0 ? 'baik' : 'awas', K > 0 ? `Selama ${rentang(T)} perusahaan rugi ${uang(L)}, tetapi usahanya tetap menghasilkan kas ${uang(K)}.` : `Selama ${rentang(T)} perusahaan rugi ${uang(L)} dan usahanya menghabiskan kas ${uang(K)}.`, g);
      else if (K <= 0) catat(k, j, 'awas', `Selama ${rentang(T)} tercatat laba ${uang(L)}, tetapi usahanya menghabiskan kas ${uang(K)}${jenis === 'properti' ? '; perusahaan properti sering membeli tanah lebih dulu' : ''}.`, g);
      else { const r = K / L, buruk = r < batas && (!ada(S) || L - K > 0.01 * S); catat(k, j, buruk ? 'awas' : 'baik', `Selama ${rentang(T)}, dari tiap ${seratus} laba ${buruk ? 'baru' : 'masuk'} ${satuan}${koma(r * 100, 0)} ${buruk ? 'yang masuk sebagai kas' : 'kas'} dari usaha.`, g); }
    } }

  // 2-3. Tagihan dan persediaan dibanding penjualan, dalam hari
  const hari = (k, j, pos, pembagi, tambah, kata) => {
    // Sumber kadang memakai arti berbeda untuk angka kuartalan dan tahunan; pakai jumlah seluruh piutang bila begitu
    if (pos === 'AccountsReceivable') { const a = akhir(ambil('quarterly', pos)), b = akhir(ambil('quarterly', 'Receivables')), c = akhir(ambil('annual', pos)), e = akhir(ambil('annual', 'Receivables')); if (a && b && c && e && a[0] === b[0] && c[0] === e[0] && a[1] === b[1] && c[1] !== e[1]) pos = 'Receivables'; }
    const n = terbaru(pos), p = setahun(pembagi); if (!n || !p) return kosong(k, j, kata.tiada);
    if (!(p[1] > 0)) return kosong(k, j); const bagian = n[1] / harta;
    if (bagian < A.kecil) return catat(k, j, 'baik', `${kata.nama} ${bagian < 0.0005 ? '' : 'hanya '}${persen(bagian)} dari seluruh harta perusahaan, jadi pengaruhnya kecil.`, { bagian });
    const tua = TGL.filter((t) => jarak(n[0], t) > 200).slice(-3), H = tua.map((t) => (at(pos, t) / at(pembagi, t)) * 365).filter((x) => ada(x) && x >= 0);
    if (Math.abs(jarak(n[0], p[0])) > 100 || H.length < 2) return kosong(k, j);
    const hartaLama = rata(tua.map((t) => at('TotalAssets', t)).filter(ada)), ub = harta / hartaLama;
    if (ub > A.ubahUkuran) return kosong(k, j, `Ukuran perusahaan sudah ${kali(ub)} rata-rata beberapa tahun lalu, jadi belum adil dibandingkan.`);
    const qr = ambil('quarterly', pembagi).find((x) => x[0] === n[0]), dasar = rata(H);
    // Penjualan yang sedang melonjak membuat hitungan setahun terlihat buruk, jadi dipakai yang lebih ringan dari setahun atau kuartal terakhir
    const h = Math.min((n[1] / p[1]) * 365, qr && qr[1] > 0 ? (n[1] / qr[1]) * 91.25 : Infinity); let buruk = h >= dasar * A.naikHari && h - dasar >= tambah;
    // Penguat: dibanding kuartal yang sama tahun lalu, supaya pola musiman tidak ikut dihitung
    const qp = ambil('quarterly', pos), l = qp.find((x) => Math.abs(jarak(n[0], x[0]) - 365) < 20), rq = ambil('quarterly', pembagi), r1 = rq.find((x) => x[0] === n[0]), r0 = l && rq.find((x) => x[0] === l[0]);
    if (buruk && l && r1 && r0 && l[1] > 0 && r0[1] > 0 && r1[1] > 0 && n[1] / l[1] < (r1[1] / r0[1]) * 1.05) buruk = false;
    const banding = h >= dasar * 1.05 ? 'naik dari' : h <= dasar * 0.95 ? 'turun dari' : 'hampir sama dengan';
    catat(k, j, buruk ? 'awas' : 'baik', `${kata.nama} per ${bulan(n[0])} setara ${koma(h, 0)} hari ${kata.per}, ${banding} rata-rata ${koma(dasar, 0)} hari pada ${rentang(tua)}.`, { hari: h, rata: dasar, nilai: n[1] * fx });
  };
  if (uangan) lewati.push({ k: 'piutang', alasan: 'Pinjaman ke nasabah memang usaha utamanya.' }); else hari('piutang', 'Tagihan ke pembeli', 'AccountsReceivable', 'OperatingRevenue', A.hariPiutang, { nama: 'Tagihan yang belum dibayar pembeli', per: 'penjualan', tiada: 'Data tidak mencatat tagihan ke pembeli secara terpisah.' });
  if (uangan) lewati.push({ k: 'persediaan', alasan: 'Perusahaan keuangan tidak punya persediaan barang.' });
  else if (jenis === 'properti') lewati.push({ k: 'persediaan', alasan: 'Persediaan perusahaan properti berupa tanah dan bangunan yang memang disimpan lama.' });
  else hari('persediaan', 'Persediaan barang', 'Inventory', 'CostOfRevenue', A.hariStok, { nama: 'Persediaan barang', per: 'pemakaian', tiada: 'Data tidak mencatat persediaan barang; biasa untuk usaha jasa.' });

  // 4. Beban utang
  { const k = 'utang', j = 'Beban utang';
    if (uangan) lewati.push({ k, alasan: 'Meminjam lalu menyalurkan uang memang usaha utamanya.' });
    else if (!ada(utang) || !ada(modal) || !ada(tunai)) kosong(k, j);
    else {
      // Dua laporan tahunan terakhir ditambah setahun berjalan (bila lebih baru), kalau tidak tiga laporan tahunan
      const oT = ['CashFlowsfromusedinOperatingActivitiesDirect', 'OperatingCashFlow'].map(setahun).find(Boolean), baru = oT && oT[0] > akhir(TGL), O = [...TGL.slice(baru ? -2 : -3).map((t) => kasUsaha(pada(t))), ...(baru ? [oT[1]] : [])].filter(ada), kas = O.length ? rata(O) : NaN, der = modal > 0 ? utang / modal : null, lama = kas > 0 ? utangBersih / kas : null, g = { utang: utang * fx, tunai: tunai * fx, der, tahun: lama };
      if (utangBersih <= 0) catat(k, j, 'baik', `Simpanan kasnya ${uang(tunai)}, ${utang > 0 ? `lebih besar daripada utang ${uang(utang)}` : 'dan tidak ada utang berbunga'}.`, g);
      else if (!ada(kas)) kosong(k, j);
      else if (kas <= 0) { const b = der === null || der > 0.5; catat(k, j, b ? 'awas' : 'baik', b ? `Utang dikurangi kas ${uang(utangBersih)}, sedangkan kas dari usahanya rata-rata minus ${uang(kas)} setahun.` : `Utangnya ${uang(utang)}, masih kecil dibanding modal sendiri ${uang(modal)}.`, g); }
      else { const b = (der === null && lama > A.tahunBerat) || (der > A.der && lama > A.tahunUtang) || (der > A.derBerat && lama > A.tahunBerat); catat(k, j, b ? 'awas' : 'baik', `Utang dikurangi kas ${uang(utangBersih)}, setara ${lamaTahun(lama)} kas dari usaha${b && der !== null ? `, dan utangnya ${kali(der)} modal sendiri` : ''}.`, g); }
    } }

  // 5. Kemampuan bayar bunga
  { const k = 'bunga', j = 'Kemampuan bayar bunga', sama = selaras('OperatingIncome', 'InterestExpense'), Y = sama ? null : [...TGL].reverse().find((t) => ada(at('OperatingIncome', t)) && at('InterestExpense', t) > 0 && jarak(kini, t) < A.basi), op = Y ? at('OperatingIncome', Y) : th('OperatingIncome'), b = Y ? at('InterestExpense', Y) : th('InterestExpense'), saat = Y ? `setahun sampai ${bulan(Y)}` : 'setahun terakhir';
    if (uangan) lewati.push({ k, alasan: 'Bunga adalah biaya bahan baku bagi perusahaan keuangan.' });
    else if (ada(utang) && ada(harta) && utang < 0.01 * harta) catat(k, j, 'baik', `Utangnya hanya ${persen(utang / harta)} dari seluruh harta, jadi beban bunganya sangat kecil.`, { bagian: utang / harta });
    else if (!ada(op) || !(b > 0) || (!sama && !Y)) kosong(k, j, 'Data tidak mencatat bunga utang secara lengkap.');
    else { const r = op / b, aman = tunai > 10 * b && utangBersih < 0, g = { laba: op * fx, bunga: b * fx, kali: r };
      if (op <= 0) { catat(k, j, aman ? 'baik' : 'awas', aman ? `Usahanya belum untung, tetapi simpanan kas ${uang(tunai)} jauh di atas bunga setahun ${uang(b)}.` : `Usahanya rugi ${uang(op)} dalam ${saat}, sedangkan bunga utangnya ${uang(b)}.`, g); }
      else if (r < A.bunga && aman) catat(k, j, 'baik', `Laba usahanya ${kali(r)} bunga utang, tetapi simpanan kas ${uang(tunai)} jauh di atas bunga setahun ${uang(b)}.`, g);
      else catat(k, j, r < A.bunga ? 'awas' : 'baik', r > 50 ? `Laba usaha ${saat} lebih dari 50 kali bunga utangnya.` : `Laba usaha ${saat} ${r < A.bunga ? 'hanya ' : ''}${koma(r, r < 10 ? 1 : 0)} kali bunga utangnya.`, g); }
  }

  // 6. Saham bertambah
  { const k = 'saham', j = 'Jumlah saham', n = terbaru('OrdinarySharesNumber'), T = n ? ambil('annual', 'OrdinarySharesNumber').filter((x) => jarak(n[0], x[0]) > 300 && jarak(n[0], x[0]) < 1200 && x[1] > 0) : [], w = T[0];
    if (!w || !(n[1] > 0)) kosong(k, j);
    else { const r = n[1] / w[1], g = { dulu: w[1], kini: n[1], naik: r - 1 };
      // Pemecahan saham yang belum disesuaikan sumber: jumlah berlipat bulat padahal modal hampir tidak berubah
      const urut = [...T, n], ek = (t) => { const x = [...ambil('annual', 'StockholdersEquity'), ...ambil('quarterly', 'StockholdersEquity')].find((y) => y[0] === t); return x ? x[1] : NaN; };
      const bulat = urut.some((x, i) => { if (!i) return false; const l = urut[i - 1], q = x[1] / l[1], m = ek(x[0]) / ek(l[0]); return q >= 1.8 && Math.abs(q - Math.round(q)) < 0.03 * q && m > 0 && Math.abs(m - 1) < 0.3; });
      if (bulat || r < 0.6) kosong(k, j, 'Jumlah sahamnya berubah tajam di data, kemungkinan karena pemecahan atau penggabungan saham, jadi tidak dinilai.');
      else catat(k, j, r - 1 >= A.saham ? 'awas' : 'baik', r - 1 >= A.saham ? `Sejak ${bulan(w[0])} jumlah saham ${r >= 2 ? `menjadi ${kali(r)} lipat` : `bertambah ${persen(r - 1)}`}, jadi bagian tiap saham atas laba mengecil.` : Math.abs(r - 1) < 0.005 ? `Jumlah saham hampir tidak berubah sejak ${bulan(w[0])}.` : `Jumlah saham ${r > 1 ? 'hanya bertambah' : 'berkurang'} ${persen(Math.abs(r - 1))} sejak ${bulan(w[0])}.`, g); }
  }

  // 7. Laba dari luar usaha utama
  { const k = 'luar', j = 'Sumber laba', P = th('PretaxIncome'), op = th('OperatingIncome'), semua = th(labaT), lepas = lepasKini();
    if (uangan) lewati.push({ k, alasan: 'Hasil investasi dan bunga termasuk usaha utamanya.' });
    else if (semua > 0 && lepas > A.lepas * semua) catat(k, j, 'awas', `Dari laba setahun terakhir ${uang(semua)}, ${uang(lepas)} berasal dari usaha yang dilepas, jadi tidak berulang tiap tahun.`, { laba: semua * fx, lepas: lepas * fx });
    else if (!ada(P) || !ada(op) || !selaras('PretaxIncome', 'OperatingIncome')) kosong(k, j);
    else if (P <= 0) lewati.push({ k, alasan: 'Setahun terakhir belum ada laba yang bisa dirinci.' });
    else { const luar = 1 - op / P, g = { usaha: op * fx, sebelumPajak: P * fx, luar };
      catat(k, j, luar > A.luar ? 'awas' : 'baik', op <= 0 ? `Usaha utamanya rugi ${uang(op)}; laba sebelum pajak ${uang(P)} datang dari luar usaha utama.` : luar > A.luar ? `Dari tiap ${seratus} laba sebelum pajak, ${satuan}${koma(luar * 100, 0)} datang dari luar usaha utama, misalnya selisih kurs, bagian laba perusahaan lain, atau penjualan aset.` : luar > 0.05 ? `Dari tiap ${seratus} laba sebelum pajak, ${satuan}${koma((1 - luar) * 100, 0)} datang dari usaha utama.` : 'Labanya datang dari usaha utama.', g); }
  }

  // 8. Arah laba dan margin
  { const k = 'laba', j = 'Arah laba', tk = setahun(labaT), n = labaJalanKini(), sisa = Math.abs(lepasKini()) > 0.05 * Math.abs(n) ? ' dari usaha yang masih berjalan' : '', T = TGL.filter((t) => tk && jarak(tk[0], t) > 200).slice(-3), H = T.map(labaJalanTh).filter(ada);
    if (induk) lewati.push({ k, alasan: 'Labanya mengikuti naik turun harga saham yang dimiliki.' });
    else if (!ada(n) || H.length < 2) kosong(k, j);
    else { const m = tengah(H), rugi = H.filter((x) => x < 0).length, g = { kini: n * fx, biasa: m * fx };
      const mk = (f) => { const s = f('OperatingRevenue'), x = f('GrossProfit'); return s > 0 && ada(x) ? (x / s) * 100 : NaN; }, mn = mk(th), M = T.map((t) => mk(pada(t))).filter(ada), mr = M.length > 1 ? rata(M) : NaN, turun = !uangan && mr > 0 && mn < mr * A.margin && mr - mn >= A.marginPoin;
      if (n < 0) catat(k, j, 'awas', `Setahun sampai ${bulan(tk[0])} perusahaan rugi ${uang(n)}${rugi ? (rugi === H.length ? `, dan ${H.length} tahun sebelumnya juga rugi` : `, dan ${rugi} dari ${H.length} tahun sebelumnya juga rugi`) : ''}.`, g);
      else if (rugi >= 2) catat(k, j, 'awas', `Setahun terakhir untung ${uang(n)}, tetapi ${rugi === H.length ? `${H.length} tahun sebelumnya selalu rugi` : `${rugi} dari ${H.length} tahun sebelumnya rugi`}.`, g);
      else if (n < A.laba * m) catat(k, j, 'awas', `Laba setahun sampai ${bulan(tk[0])}${sisa} ${uang(n)}, ${persen(1 - n / m)} di bawah biasanya (${uang(m)}).`, g);
      else if (turun) catat(k, j, 'awas', `Sisa penjualan setelah biaya barang turun menjadi ${satuan}${koma(mn, 0)} per ${seratus}, dari rata-rata ${satuan}${koma(mr, 0)}.`, Object.assign(g, { margin: mn, marginBiasa: mr }));
      else catat(k, j, 'baik', m <= 0 ? `Setahun sampai ${bulan(tk[0])} sudah untung ${uang(n)}, setelah sebelumnya merugi.` : `Laba setahun sampai ${bulan(tk[0])}${sisa} ${uang(n)}, ${n >= m * 1.05 ? (n > 2 * m ? 'jauh di atas' : persen(n / m - 1) + ' di atas') : n <= m * 0.95 ? persen(1 - n / m) + ' di bawah' : 'setara'} biasanya (${uang(m)}).`, g); }
  }

  // 9. Dividen dibanding laba dan kas. Dividen tahun ini biasanya dari laba tahun lalu, jadi dipakai pembanding yang lebih longgar dari keduanya.
  { const k = 'dividen', j = 'Dividen', kd = ambil('annual', 'CommonStockDividendPaid').length >= ambil('annual', 'CashDividendsPaid').length ? 'CommonStockDividendPaid' : 'CashDividendsPaid';
    const T = TGL.slice(-3).filter((t) => ada(at(kd, t))), d = jml(T.map((t) => Math.abs(at(kd, t))));
    if (induk) lewati.push({ k, alasan: 'Labanya mengikuti naik turun harga saham yang dimiliki.' });
    else if (T.length < 2 || d === 0) kosong(k, j, 'Tidak ada catatan pembayaran dividen yang cukup di data.');
    else {
      const geser = T.map((t) => TGL[TGL.indexOf(t) - 1]), G = geser.every(Boolean) ? geser : null;
      const besar = (f) => { const c = [T, G].filter((x) => x && x.every((t) => ada(f(t)))).map((x) => ({ x: jml(x.map(f)), T: x })); return c.sort((p, q) => q.x - p.x)[0]; };
      const L = besar((t) => at(labaT, t)), F = uangan ? undefined : besar((t) => at('FreeCashFlow', t)), O = uangan ? undefined : besar((t) => kasUsaha(pada(t))), g = { dividen: d * fx, laba: L ? L.x * fx : null, kasBebas: F ? F.x * fx : null };
      const jual = jml(T.map((t) => at('OperatingRevenue', t))), kecil = d < 0.005 * jual || (O && O.x > 0 && d < 0.05 * O.x);
      if (!L) kosong(k, j);
      else if (kecil) catat(k, j, 'baik', `Selama ${rentang(T)} dividen yang dibayar ${uang(d)}, sangat kecil dibanding ukuran usahanya.`, g);
      else if (L.x <= 0) catat(k, j, 'awas', `Selama ${rentang(T)} dibayar dividen ${uang(d)}, padahal total hasil usahanya rugi ${uang(L.x)}.`, g);
      else if (d > A.dividen * L.x) catat(k, j, 'awas', `Dividen yang dibayar ${rentang(T)} ${uang(d)}, lebih besar daripada laba ${rentang(L.T)} ${uang(L.x)}.`, g);
      else if (F && utangBersih > 0 && F.x <= 0) catat(k, j, 'awas', `Selama ${rentang(T)} dibayar dividen ${uang(d)}, padahal belanja asetnya lebih besar daripada kas dari usaha.`, g);
      else if (F && utangBersih > 0 && d > A.dividen * F.x) catat(k, j, 'awas', `Dividen yang dibayar ${rentang(T)} ${uang(d)}, lebih besar daripada sisa kas usaha setelah belanja aset ${rentang(F.T)} ${uang(F.x)}.`, g);
      else catat(k, j, 'baik', `Dividen yang dibayar ${rentang(T)} setara ${satuan}${koma((d / L.x) * 100, 0)} dari tiap ${seratus} laba.`, g);
    } }

  // 10. Modal sendiri
  { const k = 'modal', j = 'Modal sendiri', re = v(terbaru('RetainedEarnings')), T = TGL;
    if (!ada(modal) || !(harta > 0)) kosong(k, j);
    else { const r = modal / harta, beli = jml(T.map((t) => Math.abs(at('RepurchaseOfCapitalStock', t)) || 0)), bagi = jml(T.map((t) => Math.abs(isi(at('CommonStockDividendPaid', t), at('CashDividendsPaid', t))) || 0)), g = { modal: modal * fx, bagian: r, akumulasi: ada(re) ? re * fx : null };
      const untung = T.length > 2 && T.every((t) => at(labaT, t) > 0) && beli > 0, batas = bank ? A.modalBank : jenis === 'keuangan' ? 0.08 : A.modal, kurang = batas * harta - modal;
      if (r < batas && untung && beli + bagi > kurang && !uangan) catat(k, j, 'baik', `Modal sendirinya ${modal < 0 ? 'minus ' : 'tinggal '}${uang(modal)}, tetapi tiap tahun untung dan selama ${rentang(T)} mengembalikan ${uang(beli + bagi)} ke pemegang saham.`, g);
      else if (modal <= 0) catat(k, j, 'awas', `Utang dan kewajibannya lebih besar daripada seluruh hartanya; modal sendiri minus ${uang(modal)} per ${bulan(terbaru('StockholdersEquity')[0])}.`, g);
      else if (r < batas) catat(k, j, 'awas', `Dari tiap ${seratus} harta, hanya ${satuan}${koma(r * 100)} yang modal sendiri; sisanya kewajiban ke pihak lain.`, g);
      else if (re < 0 && !untung && -re > A.akumulasiRugi * (modal - re)) catat(k, j, 'awas', `Total rugi yang menumpuk sejak berdiri ${uang(re)}, dibanding sisa modal ${uang(modal)}.`, g);
      else catat(k, j, 'baik', `Dari tiap ${seratus} harta, ${satuan}${koma(r * 100, r < 0.1 ? 1 : 0)} adalah modal sendiri.`, g); }
  }

  // 11. Khusus bank: cadangan kredit bermasalah
  if (bank) { const k = 'cadangan', j = 'Cadangan kredit macet', a = terbaru('AllowanceForLoansAndLeaseLosses'), l = terbaru('NetLoan');
    const r = a && l && a[0] === l[0] ? (Math.abs(a[1]) / (l[1] + Math.abs(a[1]))) * 100 : NaN, H = TGL.filter((t) => a && jarak(a[0], t) > 200).slice(-3).map((t) => { const x = Math.abs(at('AllowanceForLoansAndLeaseLosses', t)); return (x / (at('NetLoan', t) + x)) * 100; }).filter(ada);
    if (!ada(r) || H.length < 2) kosong(k, j);
    else { const m = rata(H), b = (r >= A.cadangan && r > m * 0.95) || r - m >= A.cadanganNaik; catat(k, j, b ? 'awas' : 'baik', `Dari tiap ${seratus} pinjaman, ${satuan}${koma(r)} dicadangkan untuk kredit macet; rata-rata sebelumnya ${satuan}${koma(m)}.`, { kini: r, biasa: m }); } }
  return keluar();
};
