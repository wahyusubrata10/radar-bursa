// Simulasi DCA: semua angka rupiah di sini dihitung tangan
const assert = require('assert'), test = require('node:test'), D = require('../site/dca-hitung.js');
const hari = (l) => { const t = l.map((x) => D.ke(x)); return { t0: t[0], dt: t.slice(1).map((x, i) => x - t[i]) }; };
const T = ['2024-01-02', '2024-01-31', '2024-02-01', '2024-02-15', '2024-02-29', '2024-03-01', '2024-03-28'], IH = T.map((t) => [t, 7000]);
const berkas = (c, vol) => ({ v: 2, s: 'AAAA', q: 1, ...hari(T), c, vol: vol || c.map(() => 1e6) }), HARGA = [1000, 1000, 1250, 1250, 1250, 800, 900];

test('beli lot 100 di hari bursa pertama tiap bulan, sisa kas dibawa, fee 0,15% dan 0,25%', () => {
  /* Rp500.000 per bulan. Jan: 1 lot 100.150, dapat 4 lot = 400.600, sisa 99.400. Feb: kas 599.400, 1 lot 125.188, 4 lot = 500.750, sisa 98.650.
     Mar: kas 598.650, 1 lot 80.120, 7 lot = 560.840, sisa 37.810. Akhir: 1.500 lembar x 900 = 1.350.000, fee jual 3.375, jadi 1.346.625 + 37.810 */
  const x = D.saham(D.siap(berkas(HARGA), null, IH), 0, 3, 5e5, false, true); assert.equal(x.q, 1500); assert.equal(x.kas, 37810); assert.equal(x.jual, 1346625); assert.equal(x.nilai, 1384435); assert.equal(x.setor, 15e5);
  assert.equal(x.fee, 600 + 750 + 840 + 3375); assert.equal(x.bayar, 400600 + 500750 + 560840); assert.equal(x.beli, 3); assert.equal(x.rata, 1462190 / 1500); assert.deepEqual(x.langkah.map((l) => l.slice(1)), [[400, 99400], [800, 98650], [1500, 37810]]);
});
test('lump sum: seluruh setoran dibelikan di bulan pertama, sisa kas tetap dibelikan bila cukup satu lot', () => {
  // 1.500.000: 14 lot = 1.402.100, sisa 97.900. Feb 1 lot 125.188 tidak cukup. Mar 1 lot 80.120, sisa 17.780. Akhir 1.500 lembar
  const x = D.saham(D.siap(berkas(HARGA), null, IH), 0, 3, 5e5, true); assert.equal(x.q, 1500); assert.equal(x.kas, 17780); assert.equal(x.nilai, 1364405);
});
test('uang masuk selalu setimbang: setoran + dividen + hak = pembelian + sisa kas', () => {
  const d = D.siap(berkas(HARGA), { v: [['2024-02-15', 50]], r: [['2024-02-29', .9]] }, IH); for (const s of [false, true]) { const x = D.saham(d, 0, 3, 777777, s); assert.equal(x.setor + x.dividen + x.hak, x.bayar + x.kas); assert.equal(x.nilai, x.jual + x.kas); for (const k of ['kas', 'nilai', 'fee', 'dividen', 'bayar']) assert.ok(Number.isSafeInteger(x[k]), k); }
});
test('dividen: hanya lembar yang dipegang sebelum ex-date, net pajak 10%, dibelikan di pembelian berikutnya', () => {
  // Ex-date 15 Feb, 800 lembar x 50 = 40.000, pajak 4.000. Mar: kas 98.650 + 36.000 + 500.000 = 634.650, 7 lot = 560.840, sisa 73.810
  const x = D.saham(D.siap(berkas(HARGA), { v: [['2024-02-15', 50]] }, IH), 0, 3, 5e5); assert.equal(x.dividen, 36000); assert.equal(x.kas, 73810); assert.equal(x.nilai, 1346625 + 73810);
  // Ex-date di hari pembelian: yang dibeli hari itu belum berhak. 400 lembar x 50 = 20.000, pajak 2.000
  assert.equal(D.saham(D.siap(berkas(HARGA), { v: [['2024-02-01', 50]] }, IH), 0, 3, 5e5).dividen, 18000);
});
test('stock split: dibeli di harga hari itu, lalu lembarnya bertambah', () => {
  // Split 1:2 pada 29 Feb. Harga sesungguhnya sama dengan contoh pertama sampai Februari; berkasnya sudah dibagi 2. Mar 400: 1 lot 40.060, kas 598.650, 14 lot = 560.840
  const d = D.siap(berkas([500, 500, 625, 625, 625, 400, 450]), { p: [['2024-02-29', 2, 1]], v: [['2024-02-15', 50]] }, IH); assert.deepEqual(d.sen.slice(0, 6), [100000, 100000, 125000, 125000, 62500, 40000]);
  const x = D.saham(d, 0, 3, 5e5); assert.equal(x.dividen, 36000, 'dividen per lembar lama'); assert.equal(x.q, 1600 + 1400 + 100); assert.equal(x.kas, 634650 - 600900); assert.equal(x.rata, x.bayar / 3100);
  assert.equal(D.saham(D.siap(berkas(HARGA), { p: [['2024-02-15', 1005, 1000]] }, IH), 0, 1, 5e5).q, 400, 'split sesudah jangkanya tidak ikut');
});
test('saham baru terbit: haknya dianggap dijual di harga teoretis, jadi penurunan harganya tidak terbaca rugi', () => {
  // Harga berkas sebelum 15 Feb sudah dikali 0,8. Sesungguhnya 1.250 pada 1 Feb; 800 lembar x 1.250 x 20% = 200.000
  const d = D.siap(berkas([800, 800, 1000, 1000, 1000, 1000, 1000]), { r: [['2024-02-15', .8]] }, IH); assert.equal(d.sen[2], 125000); assert.equal(D.saham(d, 0, 2, 5e5).hak, 200000);
});
test('dividen yang tercatat dua kali atau mustahil besarnya dibuang', () => {
  const f = (v) => D.siap(berkas(HARGA), { v }, IH).ac.filter((e) => e[1] === 2).length; assert.equal(f([['2024-02-15', 50], ['2024-02-19', 50]]), 1); assert.equal(f([['2024-02-15', 50], ['2024-02-19', 30]]), 2); assert.equal(f([['2024-02-15', 600]]), 0, '48% dari harga tanpa penurunan');
  assert.equal(D.siap(berkas([1000, 1000, 1250, 700, 700, 800, 900]), { v: [['2024-02-15', 600]] }, IH).ac.filter((e) => e[1] === 2).length, 1, 'dividen besar yang harganya ikut turun tetap dihitung');
});
test('suspensi: setoran tetap masuk kas, dibelikan saat sahamnya diperdagangkan lagi', () => {
  const x = D.saham(D.siap(berkas(HARGA, [1, 1, 0, 0, 0, 1, 1]), null, IH), 0, 3, 5e5); assert.equal(x.beli, 2); assert.equal(x.bayar, 400600 + 13 * 80120); assert.equal(x.kas, 15e5 - x.bayar);
  assert.equal(D.saham(D.siap(berkas(HARGA, [1, 1, 0, 1, 1, 1, 1]), null, IH), 0, 2, 5e5).beli, 2, 'hari pertama tanpa transaksi: beli di hari berikutnya');
});
test('setoran di bawah harga 1 lot menunggu sampai cukup', () => { const x = D.saham(D.siap(berkas(HARGA), null, IH), 0, 3, 6e4); assert.equal(x.beli, 1); assert.equal(x.q, 200); assert.equal(x.kas, 180000 - 160240); });
test('IHSG memakai asumsi dividen 3,5% dipotong pajak 10%, deposito 3% net per tahun', () => {
  const t = ['2024-01-02', '2024-01-31', '2024-12-31', '2025-01-01'], ih = [[t[0], 1000], [t[1], 1000], [t[2], 1100], [t[3], 1100]], d = D.siap(null, null, ih); assert.ok(Math.abs(D.NET_IHSG - .0315) < 1e-12); const x = D.hitung(d, 0, 13, 1e6);
  // 366 hari dari 2 Jan 2024 sampai 1 Jan 2025 = 365 hari sesudah hari pertama
  assert.equal(D.ke(t[3]) - D.ke(t[0]), 365); assert.equal(D.hitung(d, 0, 1, 1e6).deposito, Math.round(1e6 * 1.03 ** (29 / 365))); assert.equal(x.sekali, Math.round(13e6 * 1.1 * 1.0315)); assert.equal(D.hitung(d, 0, 1, 1e6).ihsg, null, 'IHSG tidak dibandingkan dengan dirinya sendiri');
});
test('bulan mulai: bulan yang riwayatnya tidak utuh dilewati, dan jumlah periodenya benar', () => {
  assert.equal(D.bulanSah([D.ke('2024-01-15'), D.ke('2024-05-02')]).length, 4); assert.equal(D.bulanSah([D.ke('2024-01-03'), D.ke('2024-05-02')]).length, 5);
  const d = D.siap(berkas(HARGA), null, IH), s = D.sebar(d, 2, 5e5); assert.equal(s.n, 2); assert.equal(D.sebar(d, 4, 5e5), null); assert.equal(s.min <= s.tengah && s.tengah <= s.maks, true); assert.equal(s.tengah, (s.l[0].r + s.l[1].r) / 2); assert.equal(D.tgl(D.hariAkhir(d, 0, 2)), '2024-02-29');
});
test('grafik berakhir tepat di angka hasil, dan total setoran naik sesuai jumlah bulan', () => {
  const d = D.siap(berkas(HARGA), { v: [['2024-02-15', 50]] }, IH), h = D.hitung(d, 0, 3, 5e5), g = D.deret(d, 0, 3, 5e5); for (const k of ['dca', 'sekali', 'ihsg', 'deposito']) assert.equal(g[k].at(-1), h[k], k); assert.equal(g.setor[0], 5e5); assert.equal(g.setor.at(-1), 15e5); assert.equal(g.dca.length, 241);
  assert.ok(Math.abs(g.dca[0] - (400000 * .9975 + 99400)) < 1e-6, 'hari pertama: 4 lot sesudah fee jual, ditambah kas');
});
test('XIRR: satu setoran setahun, dua setoran, dan rugi', () => {
  assert.ok(Math.abs(D.irr([0], 1e6, 365, 11e5) - 10) < 1e-6); assert.ok(Math.abs(D.irr([0, 365], 100, 730, 121 + 110) - 10) < 1e-6); assert.ok(Math.abs(D.irr([0], 100, 730, 81) + 10) < 1e-6); assert.equal(D.irr([0], 100, 365, 0), null);
});
test('simpanan hitungan: hasil bahan yang dipakai berulang sama dengan bahan baru, dan garisnya berakhir di angka yang sama', () => {
  const baru = () => D.siap(berkas(HARGA), { v: [['2024-02-15', 50]] }, T.map((t, i) => [t, 7000 + i * 100])), d = baru();
  for (const M of [5e5, 2e6, 5e5]) for (const H of [1, 3, 2]) for (let i = 0; i + H <= d.bln.length; i++) { const x = D.hitung(d, i, H, M); assert.deepEqual(x, D.hitung(baru(), i, H, M)); const g = D.deret(d, i, H, M, 41); for (const k of ['dca', 'sekali', 'ihsg', 'deposito']) assert.ok(Math.abs(g[k].at(-1) - x[k]) <= 1, `${k} ${i} ${H} ${M}: ${g[k].at(-1)} ${x[k]}`); }
});
