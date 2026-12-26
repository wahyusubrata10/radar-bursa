/* Report Card: 6 aspek x 5 kriteria. Tiap kriteria lulus, gagal, atau tanpa data, dan selalu membawa angka serta batasnya.
   Dipakai pipeline/rapor.cjs (menghitung) dan site/rapor.js (menampilkan), jadi definisinya cuma satu di sini. */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.RAPORH = m; })(this, () => {
  'use strict';
  const ada = Number.isFinite;
  // [kunci, nama, satuan, arah lulus (1: nilai >= batas, -1: nilai <= batas), jenis batas]
  const ASPEK = [
    ['valuasi', 'Valuasi', [['perS', 'PER vs sektor', 'x', -1, 'median'], ['pbvS', 'PBV vs sektor', 'x', -1, 'median'], ['perR', 'PER vs rata-rata 3 tahun', 'x', -1, 'rata'], ['pbvR', 'PBV vs rata-rata 3 tahun', 'x', -1, 'rata'], ['fcfY', 'FCF yield', '%', 1, 'tetap']]],
    ['laba', 'Profitabilitas', [['roe', 'ROE', '%', 1, 'tetap'], ['roeS', 'ROE vs sektor', '%', 1, 'median'], ['nmS', 'Net margin vs sektor', '%', 1, 'median'], ['nmL', 'Net margin YoY', '%', 1, 'lalu'], ['kas', 'Arus kas operasi / laba', 'x', 1, 'tetap']]],
    ['tumbuh', 'Growth', [['revY', 'Revenue YoY', '±', 1, 'tetap'], ['labaY', 'Laba bersih YoY', '±', 1, 'tetap'], ['naik', 'Laba tahunan naik', 'dari 3', 1, 'tetap'], ['rev3', 'Revenue CAGR 3 tahun', '±', 1, 'tetap'], ['laba3', 'Laba CAGR 3 tahun', '±', 1, 'tetap']]],
    ['sehat', 'Kesehatan', [['der', 'DER', '%', -1, 'tetap'], ['derL', 'DER YoY', '%', -1, 'lalu'], ['cr', 'Current ratio', 'x', 1, 'tetap'], ['icr', 'Interest coverage', 'x', 1, 'tetap'], ['fcf', 'Free cash flow 12 bulan', 'rp', 1, 'tetap']]],
    ['dividen', 'Dividen', [['yld', 'Dividend yield', '%', 1, 'pembayar'], ['rutin', 'Dibayar 3 tahun berturut', 'thn', 1, 'tetap'], ['dps', 'DPS YoY', '±', 1, 'tetap'], ['pay', 'Payout ratio', '%', -1, 'tetap'], ['tutup', 'FCF / dividen', 'x', 1, 'tetap']]],
    ['teknikal', 'Teknikal', [['m50', 'Harga vs MA50', '±', 1, 'tetap'], ['m200', 'Harga vs MA200', '±', 1, 'tetap'], ['rs', 'Relative strength', '', 1, 'tetap'], ['atr', 'ATR (14)', '%', -1, 'tetap'], ['puncak', 'Jarak dari 52W high', '±', 1, 'tetap']]],
  ];
  // Bank: tiga kriteria kesehatan diganti, karena DER dan current ratio tidak bermakna untuk penghimpun simpanan
  const BANK = { der: ['Ekuitas / aset', '%', 1, 'tetap'], derL: ['Ekuitas / aset YoY', '%', 1, 'lalu'], cr: ['Laba positif per kuartal', 'dari 4', 1, 'tetap'] };
  const URUT = ASPEK.flatMap(([a, , l]) => l.map((x) => [a, ...x])), N = URUT.length;
  const BATAS = { fcfY: 5, roe: 15, kas: 1, revY: 5, labaY: 5, rev3: 5, laba3: 5, der: 100, cr: 1, icr: 3, fcf: 0, rutin: 3, dps: 0, pay: 80, tutup: 1, m50: 0, m200: 0, rs: 70, atr: 5, naik: 2, derAman: 10, puncak: -25, bankEk: 10, bankQ: 4 };
  // Alasan tanpa nilai. Yang diawali '!' berarti gagal (bukan kosong)
  const ALASAN = { data: 'Data belum tersedia', bank: 'Tidak berlaku untuk bank', keu: 'Tidak berlaku untuk sektor keuangan', '!rugi': 'Laba negatif', '!ekuitas': 'Ekuitas negatif', '!tanpa': 'Tanpa dividen 12 bulan', nodiv: 'Tanpa dividen', '+balik': 'Berbalik laba', '+tanpautang': 'Tanpa utang berbunga', '+rendah': 'DER di bawah 10%', beku: 'Suspensi atau tidak ada transaksi', band: 'Riwayat 3 tahun belum cukup', skala: 'Jumlah saham tidak sebanding' };
  const lulus = (nilai, batas, arah) => (arah > 0 ? nilai >= batas : nilai <= batas);
  // kode: '1' lulus, '0' gagal, '-' tanpa data. Satu huruf per kriteria, urutannya URUT
  const kode = (l) => l.map((x) => (x[0] == null ? '-' : x[0] ? '1' : '0')).join('');
  // Ringkasan dari kode: { lulus, dari, aspek: { valuasi: [lulus, dari] } }
  const hitung = (k) => { const o = { lulus: 0, dari: 0, aspek: {} }; ASPEK.forEach(([a], i) => { const p = String(k).slice(i * 5, i * 5 + 5), y = p.split('1').length - 1, n = 5 - (p.split('-').length - 1); o.aspek[a] = [y, n]; o.lulus += y; o.dari += n; }); return o; };
  const utuh = (k) => typeof k === 'string' && k.length === N && /^[01-]+$/.test(k);
  // Persen lulus dari yang bisa dinilai. Kurang dari separuh kriteria terisi: tidak diperingkat, supaya data bolong tidak tampak unggul
  const persen = (k) => { if (!utuh(k)) return null; const h = hitung(k); return h.dari >= N / 2 ? Math.round((h.lulus / h.dari) * 100) : null; };
  const definisi = (i, bank) => { const [a, k, n, s, r, b] = URUT[i], z = bank && BANK[k]; return z ? { a, k, n: z[0], s: z[1], r: z[2], b: z[3] } : { a, k, n, s, r, b }; };
  // Harga batas ke fraksi harga BEI (AS: sen). Batas atas dibulatkan ke bawah, batas bawah ke atas, jadi di harga yang tertulis kriterianya benar-benar lulus
  const fraksi = (p, mk, naik) => { if (!(p > 0)) return 0; const t = mk === 'us' ? .01 : p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25, x = p / t; return Math.round((naik ? Math.ceil(x - 1e-7) : Math.floor(x + 1e-7)) * t * 100) / 100; };
  return { ASPEK, URUT, N, BATAS, ALASAN, BANK, ada, lulus, kode, hitung, utuh, persen, definisi, fraksi };
});
