/* Laporan keuangan dan fair value: hitungan tanpa layar, supaya bisa diuji. Berkasnya data/k/<KODE>.json dari pipeline/keuangan.cjs */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.KEUH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite, HARI = 864e5, gap = (a, b) => (Date.parse(a) - Date.parse(b)) / HARI;
  const deretSah = (l, n) => Array.isArray(l) && l.length === n && l.every((x) => x === null || ada(x));
  const utuh = (j) => !!j && j.v === 1 && typeof j.s === 'string' && Array.isArray(j.y) && Array.isArray(j.q) && j.y.length + j.q.length > 0 && !!j.d && typeof j.d === 'object' && Object.values(j.d).every((x) => Array.isArray(x) && x.length === 3 && deretSah(x[0], j.y.length) && deretSah(x[1], j.q.length) && (x[2] === null || ada(x[2])));
  const bagi = (a, b) => (ada(a) && ada(b) && b > 0 ? a / b : null);
  /* Baris per laporan. [kunci, nama, jenis]: 'uang' dalam mata uang laporan, '%' rasio. Baris bank berbeda: utang dan arus kas bebas tidak menilai bank */
  const ISI = {
    laba: { n: 'Laba rugi', b: [['rev', 'Revenue', 'uang'], ['gp', 'Laba kotor', 'uang'], ['op', 'Laba operasi', 'uang'], ['ni', 'Laba bersih', 'uang'], ['gm', 'Gross margin', '%'], ['om', 'Operating margin', '%'], ['nm', 'Net margin', '%']] },
    kas: { n: 'Arus kas', b: [['ocf', 'Arus kas operasi', 'uang'], ['cx', 'Capex', 'uang'], ['fcf', 'Free cash flow', 'uang'], ['dv', 'Dividen dibayar', 'uang'], ['kl', 'Arus kas / laba', '%']] },
    neraca: { n: 'Neraca', b: [['as', 'Total aset', 'uang'], ['dep', 'Simpanan nasabah', 'uang'], ['eq', 'Ekuitas', 'uang'], ['debt', 'Utang berbunga', 'uang'], ['cash', 'Kas', 'uang'], ['der', 'DER', '%'], ['ea', 'Ekuitas / aset', '%'], ['roe', 'ROE', '%']] },
  };
  const BUKAN_BANK = ['gp', 'gm', 'op', 'om', 'cx', 'fcf', 'kl', 'der', 'debt'], KHUSUS_BANK = ['dep', 'ea'];
  // Satu kolom: nilai mentah x: {rev, ni, ...} menjadi semua baris
  const lengkap = (x) => ({ ...x, cx: ada(x.ocf) && ada(x.fcf) ? x.ocf - x.fcf : null, gm: persen(x.gp, x.rev), om: persen(x.op, x.rev), nm: persen(x.ni, x.rev), kl: persen(x.ocf, x.ni), der: persen(x.debt, x.eq), ea: persen(x.eq, x.as) });
  const persen = (a, b) => { const v = bagi(a, b); return v == null ? null : v * 100; };
  /* j: berkas emiten; lap: 'laba' | 'kas' | 'neraca'; per: 'y' (tahunan + 12 bulan terakhir) | 'q' (kuartal).
     Hasil: { t: [tanggal], akhir: kolom terakhir 12 bulan, baris: [[kunci, nama, jenis, nilai per kolom]], unit: [pembagi dalam juta, nama] } */
  function tabel(j, lap, per) {
    const q = per === 'q', t = (q ? j.q : j.y).slice(q ? -5 : -4), n = (q ? j.q : j.y).length, dari = n - t.length, ttm = !q && !!j.h, kolom = t.map((_, i) => lengkap(Object.fromEntries(Object.entries(j.d).map(([k, v]) => [k, v[q ? 1 : 0][dari + i]]))));
    if (ttm) { t.push(j.h); kolom.push(lengkap(Object.fromEntries(Object.entries(j.d).map(([k, v]) => [k, v[2]])))); } if (!q) kolom.forEach((x) => { x.roe = persen(x.ni, x.eq); });
    const baris = ISI[lap].b.filter(([k]) => (j.bank ? !BUKAN_BANK.includes(k) : !KHUSUS_BANK.includes(k))).map(([k, nm, jn]) => [k, nm, jn, kolom.map((x) => (ada(x[k]) ? x[k] : null))]).filter((b) => b[3].some((v) => v != null));
    const m = Math.max(0, ...baris.filter((b) => b[2] === 'uang').flatMap((b) => b[3].map((v) => Math.abs(v ?? 0)))), unit = m >= 1e7 ? [1e6, 'triliun'] : m >= 1e4 ? [1e3, 'miliar'] : [1, 'juta'];
    return { t, ttm, baris, unit: j.cur === 'USD' && m < 1e7 && m >= 1e4 ? [1e3, 'miliar'] : unit };
  }
  // Perubahan tiap kolom terhadap periode yang sama setahun sebelumnya. Kolom 12 bulan terakhir tidak punya pembanding. Dari negatif ke positif bukan persen
  function yoy(j, k, per) {
    const q = per === 'q', T = q ? j.q : j.y, v = (j.d[k] || [[], []])[q ? 1 : 0]; return T.map((t, i) => { const p = T.findIndex((x) => Math.abs(gap(t, x) - 365) < 20); return p >= 0 && ada(v[i]) && ada(v[p]) && v[p] > 0 ? (v[i] / v[p] - 1) * 100 : null; }).slice(q ? -5 : -4);
  }
  // CAGR dari dua laporan tahunan berjarak 3 tahun; null bila salah satunya tidak positif
  function cagr(j, k) { const v = (j.d[k] || [[]])[0], z = j.y.length - 1, i = j.y.findIndex((x) => Math.abs(gap(j.y[z], x) - 1096) < 25); return i >= 0 && v[i] > 0 && v[z] > 0 ? ((v[z] / v[i]) ** (1 / 3) - 1) * 100 : null; }

  /* ---------- fair value ---------- */
  /* a: { eps, g: growth laba % per tahun, pe: exit PER, r: required return %, n: tahun, bagi: payout % }.
     Nilai sekarang dari dividen tiap tahun ditambah harga di akhir tahun ke-n. Dividen tahun ke-t memakai laba tahun itu */
  function wajar(a) { const g = 1 + a.g / 100, r = 1 + a.r / 100; let v = 0, e = a.eps; for (let t = 1; t <= a.n; t++) { e *= g; v += (e * a.bagi / 100) / r ** t; } return v + (e * a.pe) / r ** a.n; }
  const cari = (f, a, b) => { let x = a, y = b, fx = f(x), fy = f(y); if (!(fx * fy <= 0)) return null; for (let i = 0; i < 80; i++) { const m = (x + y) / 2, z = f(m); if (fx * z <= 0) y = m; else { x = m; fx = z; } } return (x + y) / 2; };
  // Return per tahun bila dibeli di harga p dan asumsi a terjadi; dan growth yang membuat harga p tepat wajar
  const hasil = (p, a) => cari((r) => wajar({ ...a, r }) - p, -95, 500), tersirat = (p, a) => cari((g) => wajar({ ...a, g }) - p, -60, 200);
  const jepit = (x, a, b) => Math.max(a, Math.min(b, x)), bulat = (x, k = 1) => Math.round(x / k) * k;
  /* Asumsi awal tiga skenario. x: { eps, p: harga sekarang, laba3: CAGR laba 3 tahun, rev3, per: {m, sd} | null, med: PER median sektor, payout, us }.
     Exit PER base: tengah geometris antara PER sekarang (dari EPS yang sama) dan rata-rata 3 tahunnya, paling tinggi 1,25x PER sekarang. PER tidak terbukti kembali ke rata-ratanya,
     jadi kembali penuh tidak dianggap wajar. Bear tidak pernah di atas PER sekarang, bull paling tinggi 1,5x-nya. Tanpa riwayat: median sektor. Growth: separuh dari growth 3 tahun */
  function skenario(x) {
    const h = ada(x.laba3) ? x.laba3 : ada(x.rev3) ? x.rev3 : 5, dasar = bulat(jepit(h / 2, 0, x.us ? 12 : 10)), kini = x.p / x.eps, [m, sd] = x.per && x.per.m > 0 ? [x.per.m, Math.min(x.per.sd, .5)] : [x.med, .29], atas = x.us ? 35 : 25, b = jepit(Math.min(Math.sqrt(kini * m), 1.25 * kini), 1, atas), P = [Math.min(b, jepit(Math.min(kini, m) * Math.exp(-sd / 2), 1, atas)), b, jepit(Math.min(1.5 * kini, Math.max(kini, m, 1.1 * b)), b, Math.min(50, Math.max(atas, kini)))].map((v) => bulat(v, .5)), n = 5, r = x.us ? 9 : 12, bagi = bulat(jepit(ada(x.payout) ? x.payout : 0, 0, 100), 5);
    return [['bear', Math.min(dasar - 6, 0), P[0]], ['base', dasar, P[1]], ['bull', jepit(dasar + 5, 5, 15), P[2]]].map(([k, g, p]) => ({ k, eps: x.eps, g, pe: p, r, n, bagi }));
  }
  // EPS rata-rata untuk sektor siklikal, paling tinggi 1,5x EPS sekarang: laba lama bisa berasal dari usaha yang sudah dilepas
  // Tidak dipakai bila harganya lebih dari 60x EPS rata-rata itu: usahanya sudah jauh berubah dari rata-ratanya
  const epsRata = (eps, rata, p) => (rata > 0 && !(p / Math.min(rata, 1.5 * eps) > 60) ? Math.min(rata, 1.5 * eps) : null);
  // Angka 12 bulan dari sumber yang selisihnya lebih dari 3% dengan jumlah empat kuartal terakhirnya
  const bedaTtm = (j) => ['rev', 'ni'].some((k) => { const v = j.d[k], q = v && v[1].slice(-4); return !!q && q.length === 4 && q.every(ada) && ada(v[2]) && j.q.at(-1) === j.h && Math.abs(q.reduce((a, x) => a + x, 0) - v[2]) > .03 * Math.abs(v[2]); });
  // Laba bersih yang tidak didukung laba operasi: 2 bila lebih dari separuhnya dari luar operasi. Bank dan sektor keuangan tidak punya angka laba operasi yang sebanding
  const semu = (o) => (!o.keuangan && ada(o.op) && o.ni > 0 && (o.op <= 0 || o.ni > 2 * o.op) ? 2 : 0);
  /* Kapan fair value tidak ditampilkan. o: { pe, old, keuangan: bank atau sektor keuangan, ni, op: laba bersih dan laba operasi 12 bulan, tahunan: [laba tahunan], luar: red flag laba non-operasional }. null: boleh tampil */
  function pagar(o) {
    if (o.old) return 'Fair value tidak ditampilkan: saham tidak diperdagangkan.'; if (o.pe > 60) return `PER ${Math.round(o.pe)}x terlalu tinggi untuk metode ini.`; const l = (o.tahunan || []).filter(ada);
    const besar = semu(o), N = 'Fair value tidak ditampilkan: '; if (besar === 2) return N + 'sebagian besar laba bukan dari operasi utama.'; if (besar || o.luar) return N + 'porsi laba non-operasional besar.'; return l.length >= 3 && l.reduce((a, x) => a + x, 0) <= 0 ? N + `rata-rata laba ${l.length} tahun masih negatif.` : null;
  }
  return { utuh, ISI, tabel, yoy, cagr, wajar, hasil, tersirat, skenario, epsRata, bedaTtm, pagar, semu };
});
