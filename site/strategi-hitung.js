/* Strategi investor: kriteria dari buku aslinya, disesuaikan dengan data yang tersedia. Dipakai pipeline/strategi.cjs (menilai) dan strategi.js (menulis). Tanpa layar, supaya bisa diuji.
   Kriteria: [ukuran, nama, op, batas, satuan, 'w']. w: kriteria inti, tanpa datanya strategi itu tidak dinilai. op: '>' minimal, '<' maksimal, 'r' di antara dua angka. batas boleh { id, us }. Batas 'sektor' ikut di hasilnya */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.STRATEGIH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite;
  const S = {
    graham: { n: 'Graham', j: 'Defensive value', b: 'Benjamin Graham, The Intelligent Investor', d: 'Perusahaan besar, neraca kuat, laba stabil, valuasi rendah.', tk: 1, k: [
      ['mc', 'Market cap', '>', { id: 1e13, us: 2e9 }, 'mc'], ['cr', 'Current ratio', '>', 2, 'x'], ['nwc', 'Utang terhadap modal kerja bersih', '<', 100, '%'], ['rugiN', 'Tahun rugi', '<', 0, 'thn'], ['rutin', 'Dividen berturut-turut', '>', 3, 'thn'], ['laba3', 'CAGR laba 3 tahun', '>', 3, '%'], ['pe3', 'PER, rata-rata laba 3 tahun', '<', 15, 'x', 'w'], ['graham', 'PER × PBV', '<', 22.5, '']],
      c: 'Versi aslinya meminta laba 10 tahun dan dividen 20 tahun. Data yang tersedia 4 tahun dan 3 tahun. Utang memakai total utang, lebih ketat dari utang jangka panjang di bukunya.' },
    buffett: { n: 'Buffett', j: 'Quality', b: 'Mary Buffett dan David Clark, Warren Buffett and the Interpretation of Financial Statements', d: 'Bisnis dengan margin tebal, utang kecil, dan kebutuhan modal rendah.', tk: 1, k: [
      ['roeMin', 'ROE terendah 3–4 tahun', '>', 15, '%', 'w'], ['gm', 'Gross margin', '>', 40, '%'], ['nm', 'Net margin', '>', 20, '%'], ['naik', 'Laba naik, 3 tahun terakhir', '>', 2, 'kali'], ['utangLaba', 'Utang terhadap laba setahun', '<', 4, 'x'], ['der', 'DER', '<', 80, '%'], ['capex', 'Capex terhadap laba', '<', 50, '%'], ['fcfN', 'Tahun FCF negatif', '<', 0, 'thn']],
      c: 'Tafsir penulis buku, bukan kriteria resmi Warren Buffett. Tidak menilai harga: bandingkan dengan Fair value.' },
    lynch: { n: 'Lynch', j: 'Growth at a reasonable price', b: 'Peter Lynch, One Up on Wall Street', d: 'Laba tumbuh cepat, tetapi PER belum melebihi pertumbuhannya.', k: [
      ['peg', 'PEG', '<', 1, 'x', 'w'], ['laba3', 'CAGR laba 3 tahun', 'r', [15, 50], '%'], ['rev3', 'CAGR revenue 3 tahun', '>', 10, '%'], ['naik', 'Laba naik, 3 tahun terakhir', '>', 2, 'kali'], ['perS', 'PER terhadap median sektor', '<', 'sektor', 'x'], ['der', 'DER', '<', 33, '%'], ['fcf', 'Free cash flow 12 bulan', '>+', 0, 'uang']],
      c: 'CAGR revenue dan median sektor adalah tambahan. Untuk saham siklikal, PEG rendah sering muncul di puncak laba.' },
    canslim: { n: 'CANSLIM', j: 'Growth dan momentum', b: 'William O\'Neil, How to Make Money in Stocks', d: 'Laba kuartalan melonjak, harga dekat 52W high, pasar uptrend.', k: [
      ['epsQ', 'Laba kuartal, YoY', '>', 25, '%', 'w'], ['revQ', 'Revenue kuartal, YoY', '>', 25, '%'], ['laba3', 'CAGR laba 3 tahun', '>', 25, '%'], ['roe', 'ROE', '>', 17, '%'], ['tinggi', 'Jarak dari 52W high', '>', -15, '%'], ['ud', 'Rasio volume naik/turun, 50 hari', '>', 1, 'x'], ['rs', 'Relative strength', '>', 80, ''], ['pasar', 'Indeks terhadap MA50', '>+', 0, '%']],
      c: 'Kepemilikan institusi (huruf I) tidak dinilai karena datanya tidak tersedia.' },
    minervini: { n: 'Minervini', j: 'Trend template', b: 'Mark Minervini, Trade Like a Stock Market Wizard', d: 'Saham di uptrend jangka panjang (stage 2). Harga saja, tanpa fundamental.', uji: 'Backtest BEI 2023–2026: saham yang lolos rata-rata lebih baik dari saham lain, tetapi belum terbukti secara statistik.', k: [
      ['h150', 'Harga terhadap MA150', '>+', 0, '%'], ['h200', 'Harga terhadap MA200', '>+', 0, '%'], ['m150', 'MA150 terhadap MA200', '>+', 0, '%'], ['naik200', 'MA200, perubahan 1 bulan', '>+', 0, '%'], ['m50', 'MA50 terhadap MA150 dan MA200', '>+', 0, '%'], ['h50', 'Harga terhadap MA50', '>+', 0, '%'], ['rendah', 'Jarak dari 52W low', '>', 30, '%'], ['tinggi', 'Jarak dari 52W high', '>', -25, '%'], ['rs', 'Relative strength', '>', 70, '', 'w']],
      c: 'Hanya menyaring tren. Entry dan stop loss tetap ditentukan sendiri.' },
    dividen: { n: 'Dividend', j: 'Income', b: 'Kriteria Fin Sabana', d: 'Dividen tinggi yang dibayar rutin dan tertutup oleh arus kas.', k: [
      ['yld', 'Dividend yield, 12 bulan', '>', { id: 5, us: 3 }, '%', 'w'], ['rutin', 'Dividen berturut-turut', '>', 3, 'thn'], ['dps', 'DPS dari tahun sebelumnya', '>', 0, '%'], ['pay', 'Payout ratio, 12 bulan', '<', 80, '%', 'w'], ['tutup', 'FCF terhadap dividen, 12 bulan', '>', 1, 'x'], ['der', 'DER', '<', 100, '%'], ['rugiN', 'Tahun rugi', '<', 0, 'thn']],
      c: 'Yield tinggi juga bisa berasal dari harga yang turun atau dividen spesial.' } };
  const KUNCI = Object.keys(S), batas = (b, mk) => (b && typeof b === 'object' && !Array.isArray(b) ? b[mk === 'us' ? 'us' : 'id'] : b), lulus = (v, op, b) => (op === '>' ? v >= b : op === '>+' ? v > b : op === '<' ? v <= b : v >= b[0] && v <= b[1]);
  /* M: { ukuran: nilai }. Tidak ada: undefined atau null, tidak ikut dihitung. false: gagal tanpa angka yang berarti (rugi, ekuitas negatif). sektor: batas perS */
  function nilai(M, mk) { const o = {}; for (const s of KUNCI) o[s] = S[s].k.map(([u, , op, b]) => { const v = M[u], z = b === 'sektor' ? M.sektor : batas(b, mk); if (v === false) return [0, null]; if (!ada(v) || (b === 'sektor' && !ada(z))) return [null, null]; return [lulus(v, op, z) ? 1 : 0, +v.toPrecision(4), ...(b === 'sektor' ? [+z.toPrecision(4)] : [])]; }); return o; }
  // Tidak berlaku untuk sektor keuangan: modal kerja, arus kas bebas, dan utang bank bukan ukuran yang sama
  const NK = new Set(['cr', 'nwc', 'gm', 'utangLaba', 'der', 'capex', 'fcfN', 'fcf', 'tutup']), berlaku = (s, i, keu) => !(keu && NK.has(S[s].k[i][0]));
  /* [lulus, ada datanya, berlaku] per strategi, berurutan. Tidak dinilai (0, 0, 0): kriteria intinya kosong, kurang dari 70% ada datanya, atau sektor keuangan di strategi yang menilai modal kerja (tk).
     Yang tanpa data tidak dianggap lulus: "lolos semua" berarti semua kriteria yang berlaku ada datanya dan lulus */
  const ringkas = (o, keu) => KUNCI.flatMap((s) => { const l = o[s].map((x, i) => [x[0], S[s].k[i][5]]).filter((x, i) => berlaku(s, i, keu)), n = l.filter((x) => x[0] != null).length; return !(keu && S[s].tk) && l.every((x) => !x[1] || x[0] != null) && n >= l.length * .7 ? [l.filter((x) => x[0] === 1).length, n, l.length] : [0, 0, 0]; });
  const utuh = (x) => Array.isArray(x) && x.length === KUNCI.length * 3 && x.every((v) => Number.isInteger(v) && v >= 0 && v < 20), utuhRinci = (g) => !!g && KUNCI.every((s) => Array.isArray(g[s]) && g[s].length === S[s].k.length && g[s].every((x) => Array.isArray(x) && (x[0] === 0 || x[0] === 1 || x[0] === null) && (x[1] == null || ada(x[1]))));
  // Terurut: porsi yang lulus dari yang berlaku, lalu nilai transaksi. l: [{ s, r: ringkas }]
  const urut = (l, i) => l.filter((x) => x.r[i * 3 + 2] > 0).map((x) => ({ s: x.s, a: x.r[i * 3], d: x.r[i * 3 + 1], n: x.r[i * 3 + 2] })).sort((x, y) => y.a / y.n - x.a / x.n || y.n - x.n || y.s.val - x.s.val);
  return { S, KUNCI, berlaku, batas, lulus, nilai, ringkas, utuh, utuhRinci, urut };
});
