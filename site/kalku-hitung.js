/* Hitungan kalkulator saham: ARA/ARB, average, P/L net, position size, recovery, dan rights issue. Tanpa layar dan tanpa jaringan, supaya bisa diuji.
   Aturan uang sama dengan portofolio riil: harga dalam sen, jumlah dalam lembar, uang dalam rupiah bulat, perkalian memakai BigInt.
   Fee, pajak, dan fraksi harga dari asli-hitung.js, batas ARA dari cek-hitung.js, jumlah lot dari pilih-hitung.js. Tidak ada rumus kedua. */
'use strict';
const KALKU = (() => {
  const N = typeof module === 'object', A = N ? require('./asli-hitung.js') : ASLI, P = N ? require('./pilih-hitung.js') : PILIH, araPersen = N ? require('./cek-hitung.js').batasAra : (p) => CEK.batasAra(p);
  const LOT = 100, MAKS_H = 1e10, MAKS_Q = 1e11, sah = (q, h) => Number.isSafeInteger(q) && Number.isSafeInteger(h) && q > 0 && h > 0 && q <= MAKS_Q && h <= MAKS_H && (q * h) / 100 <= 1e15;
  const bagi = (a, b) => Number((a * 2n + b) / (b * 2n)), naik = (a, b) => Number((a + b - 1n) / b), B = BigInt; // bagi: setengah ke atas. naik: selalu ke atas

  /* ---------- fraksi harga (rupiah) ---------- */
  const tik = A.tik, bawah = (x) => Math.floor(x / tik(x) + 1e-9) * tik(x), dekat = (x) => Math.max(1, Math.round(x / tik(x)) * tik(x));
  // null bila harga (sen) sudah sesuai fraksi, selain itu harga sah terdekat (rupiah)
  const fraksi = (h) => { const x = dekat(h / 100); return !(h > 0) || x * 100 === h ? null : x; };

  /* ---------- ARA dan ARB ---------- */
  // ARB 7% sejak 19 Oktober 2026: sampai 31 Desember 2026 menurut Kep-00158/BEI/10-2026, lalu 1 Januari sampai 30 Juni 2027 menurut Kep-00186/BEI/12-2026. Sama dengan A.arPct di engine/analysis.js, dan ujinya membandingkan keduanya.
  // Papan pemantauan khusus (FCA) dan akselerasi: 10% dua arah. Harga sampai Rp10: Rp1 di semua papan. Harga minimum Rp1
  const ARB = 7, KHUSUS = 10, SAMPAI = '2027-06-30';
  function batas(p, khusus) {
    if (!Number.isSafeInteger(p) || p < 1 || p > 1e8) return null; if (p <= 10) return { ara: p + 1, arb: Math.max(1, p - 1) };
    const a = p * (100 + (khusus ? KHUSUS : araPersen(p))), b = p * (100 - (khusus ? KHUSUS : ARB)), ta = tik(a / 100) * 100, tb = tik(b / 100) * 100; // kali 100, supaya tetap bilangan bulat
    return { ara: (Math.floor(a / ta) * ta) / 100, arb: Math.max(1, Math.min(p - 1, (Math.ceil(b / tb) * tb) / 100)) };
  }
  // Beruntun: batas tiap hari dihitung dari harga hari sebelumnya. Persennya terhadap harga awal
  function beruntun(p, khusus, n = 5) {
    const l = []; let a = p, b = p; for (let i = 1; i <= n; i++) { const x = batas(a, khusus), y = batas(b, khusus); if (!x || !y) return l; a = x.ara; b = y.arb; l.push({ n: i, ara: a, naik: (a / p - 1) * 100, arb: b, turun: (b / p - 1) * 100 }); } return l;
  }

  // Masa berlaku ARB terhadap n hari bursa sesudah hari ini: 'habis' bila batas berikutnya sudah di luar masa berlaku, 'lewat' bila baru sebagian. buka(ms): hari bursa atau bukan
  function masa(hari, buka, n = 5) { let t = Date.parse(hari), awal = ''; for (let i = 0, j = 0; i < n && j < 60; j++) { t += 864e5; if (buka(t)) { i++; awal ||= new Date(t).toISOString().slice(0, 10); } } return awal > SAMPAI ? 'habis' : new Date(t).toISOString().slice(0, 10) > SAMPAI ? 'lewat' : ''; }

  /* ---------- BEP ---------- */
  // Harga jual terendah yang sah dan hasil bersihnya menutup modal (rupiah). Hasilnya rupiah
  function bep(modal, q) {
    if (!(modal > 0) || !(q > 0)) return null; let h = Math.max(1, bawah(modal / q)); while (h > 1 && A.terima(q, h * 100) >= modal) h = Math.max(1, bawah(h - 1)); for (let i = 0; A.terima(q, h * 100) < modal; i++) { if (i > 5000 || h * 100 > MAKS_H) return null; h += tik(h); } return h;
  }

  /* ---------- average ---------- */
  // q, a: posisi sekarang (lembar, average dalam sen, tanpa fee). n, h: pembelian berikutnya
  const rata = (q, a, n, h) => bagi(B(q) * B(a) + B(n) * B(h), B(q + n));
  function average(q, a, n, h) { if (!sah(q, a) || !sah(n, h) || !sah(q + n, Math.max(a, h))) return null; const r = rata(q, a, n, h), tambah = A.bayar(n, h), modal = A.bayar(q, a) + tambah; return { q: q + n, a: r, tambah, modal, bep: bep(modal, q + n) }; }
  // Lot minimum supaya average mencapai target t. Target harus di antara harga beli dan average sekarang
  function target(q, a, h, t) {
    if (!sah(q, a) || !(h > 0) || !(t > 0)) return null; if (t === a) return { salah: 'sama' }; if (h === a || (t - h) * (a - t) <= 0) return { salah: 'mustahil', turun: t < a };
    const lot = naik(B(q) * B(Math.abs(a - t)), B(Math.abs(t - h)) * B(LOT)), x = average(q, a, lot * LOT, h); return x ? { lot, ...x } : { salah: 'besar' };
  }

  /* ---------- P/L net ---------- */
  // Fee jual 0,25% sudah termasuk pajak final 0,1%; di sini dirinci
  function hasil(q, beli, jual) {
    if (!sah(q, beli) || !sah(q, jual)) return null; const kb = A.kotor(q, beli), kj = A.kotor(q, jual), modal = A.bayar(q, beli), terima = A.terima(q, jual), pajak = A.kali(kj, 10, 10000);
    return { modal, terima, untung: terima - modal, pct: ((terima - modal) / modal) * 100, feeBeli: modal - kb, feeJual: kj - terima - pajak, pajak, bep: bep(modal, q) };
  }

  /* ---------- position size ---------- */
  // modal rupiah, risiko per seratus persen (2% = 200), entry dan sl dalam sen
  function ukuran(modal, risiko, entry, sl) {
    if (!(modal > 0) || !(risiko > 0) || risiko > 1e4 || !sah(LOT, entry) || !sah(LOT, sl)) return null; if (sl >= entry) return { salah: 'sl' };
    const maks = Math.floor((modal * risiko) / 1e4), one = A.bayar(LOT, entry), rugi1 = one - A.terima(LOT, sl), rugi = (n) => A.bayar(n * LOT, entry) - A.terima(n * LOT, sl); let lot = P.lot(one, rugi1, modal, maks); if (lot && !sah(lot * LOT, entry)) return { salah: 'besar' };
    // PILIH.lot memakai rupiah bulat per lot, jadi di jumlah besar bisa meleset sedikit ke dua arah. Di sini dicocokkan dengan hitungan seluruh posisi
    const muat = (n) => sah(n * LOT, entry) && rugi(n) <= maks && A.bayar(n * LOT, entry) <= modal; while (lot && !muat(lot)) lot--;
    if (lot) { let d = 1; while (muat(lot + d)) { lot += d; d *= 2; } for (; d >= 1; d = Math.floor(d / 2)) if (muat(lot + d)) lot += d; }
    if (!lot) return { salah: 'kecil', perlu: Math.max(one, Math.ceil((rugi1 * 1e4) / risiko)) };
    const bayar = A.bayar(lot * LOT, entry), r = rugi(lot); return { lot, q: lot * LOT, bayar, rugi: r, maks, porsi: (bayar / modal) * 100, rugiPct: (r / modal) * 100, jarak: (1 - sl / entry) * 100, ikat: rugi(lot + 1) <= maks ? 'modal' : 'risiko' };
  }

  /* ---------- recovery ---------- */
  // x: rugi per seratus persen (25% = 2500). Hasilnya kenaikan dalam persen
  const pulih = (x) => (x > 0 && x < 1e4 ? (x * 100) / (1e4 - x) : null);

  /* ---------- rights issue ---------- */
  // Setiap `lama` lembar mendapat `baru` HMETD. cum, tebus, a dalam sen; q lembar yang dimiliki (boleh kosong)
  function rights(lama, baru, cum, tebus, q, a) {
    if (![lama, baru].every((x) => Number.isSafeInteger(x) && x > 0 && x <= 1e12) || ![cum, tebus].every((x) => Number.isSafeInteger(x) && x > 0 && x <= MAKS_H)) return null;
    const bobot = B(lama) * B(cum) + B(baru) * B(tebus), m = B(lama) + B(baru), teori = bagi(bobot, m), o = { teori, bulat: dekat(teori / 100), hmetd: Math.max(0, teori - tebus), kali: teori / cum, dilusi: Number((B(baru) * 1000000n) / m) / 1e4, untung: tebus < cum };
    if (!(q > 0) || q > MAKS_Q) return o; const n = Number((B(q) * B(baru)) / B(lama)); // pecahan HMETD tidak dihitung
    if (n && !sah(q + n, Math.max(tebus, a || 1))) return o; return { ...o, n, dana: n ? A.kotor(n, tebus) : 0, nilai: n ? A.kotor(n, o.hmetd) : 0, ...(a > 0 && a <= MAKS_H ? { a: n ? rata(q, a, n, tebus) : a } : {}) };
  }

  /* ---------- isian ---------- */
  const kelompok = (d) => d.replace(/\B(?=(\d{3})+$)/g, '.');
  const INGGRIS = /^\d{1,3}(,\d{3})+(\.\d*)?$/;
  // Tempelan "1,500" bisa berarti 1.500 atau 1,5. Tidak ditebak; layar memberi tahu
  const kabur = (t) => /^[1-9]\d{0,2},\d{3}$/.test(String(t).replace(/[^\d.,]/g, ''));
  /* Merapikan angka saat diketik. dulu: isi sebelumnya, bulat: tanpa desimal, titik: yang baru masuk memuat titik (atau tempelan).
     Titik yang diketik sendiri bisa berarti desimal (papan ketik Inggris) atau ribuan. Dibiarkan dulu: dengan tiga angka di belakangnya menjadi ribuan, selain itu desimal.
     Isian bulat: angka di belakang koma dibuang, komanya tetap tampak sampai isian ditinggalkan supaya angka berikutnya tidak menyambung ke ribuan */
  function rapikan(t, dulu = '', bulat = false, titik = true) {
    t = String(t).replace(/[^\d.,]/g, ''); if (dulu.startsWith(t)) titik = false; if (INGGRIS.test(t) && !kabur(t)) t = t.replace(/,/g, '').replace('.', ','); // 1,532.50 dan 1,500,000
    const maks = bulat ? 13 : 11, utuh = (x) => kelompok(x.replace(/\D/g, '').slice(0, maks).replace(/^0+(?=\d)/, '')), k = t.indexOf(','); if (k >= 0) return `${utuh(t.slice(0, k)) || '0'},${bulat ? '' : t.slice(k + 1).replace(/\D/g, '').slice(0, 2)}`;
    const i = t.lastIndexOf('.'), ekor = i < 0 ? '' : t.slice(i + 1), bebas = dulu.includes('.') && dulu !== kelompok(dulu.replace(/\./g, '')); if (i > 0 && ekor.length < 3 && (bebas || titik)) return `${utuh(t.slice(0, i))}.${ekor}`; return utuh(t);
  }
  // Isian menjadi per seratus (sen, atau lembar bila isiannya lot). bulat: desimalnya dibuang. Kosong atau keliru: 0
  const baca = (t, bulat = false) => { const s = String(t ?? '').trim(), i = s.lastIndexOf('.'), x = !s.includes(',') && i > 0 && s.length - i <= 3 ? `${s.slice(0, i)},${s.slice(i + 1)}` : s; if (!/^\d[\d.]*(,\d{0,2})?$/.test(x)) return 0; const [a, b = ''] = x.replace(/\./g, '').split(','), v = +(a + (bulat ? '00' : b.padEnd(2, '0'))); return Number.isSafeInteger(v) ? v : 0; };
  const tulis = (h) => { const [a, b = ''] = (h / 100).toFixed(2).replace(/\.?0+$/, '').split('.'); return h > 0 ? kelompok(a) + (b ? `,${b}` : '') : ''; };

  /* ---------- simpanan ---------- */
  const PILIHAN = ['ara', 'average', 'pl', 'ukuran', 'pulih', 'rights'], MEDAN = ['tutup', 'q', 'a', 'h', 'n', 't', 'beli', 'jual', 'pq', 'modal', 'risiko', 'entry', 'sl', 'rugi', 'lama', 'baru', 'cum', 'tebus', 'rq', 'ra'];
  function bersih(j) {
    const o = { v: 1, k: 'ara', papan: 'reguler', cara: 'lot', s: '', i: {} }; if (!j || typeof j !== 'object' || j.v !== 1) return o; if (PILIHAN.includes(j.k)) o.k = j.k; if (j.papan === 'khusus') o.papan = 'khusus'; if (j.cara === 'target') o.cara = 'target'; if (typeof j.s === 'string' && /^[A-Z0-9]{2,8}(?:\.JK)?$/.test(j.s)) o.s = j.s;
    if (o.s && Number.isFinite(j.p) && j.p > 0) o.p = j.p; if (o.s && typeof j.d === 'string' && /^20\d\d-\d\d-\d\d$/.test(j.d) && Date.parse(j.d) > 0) o.d = j.d; if (o.s && Number.isFinite(j.c) && j.c > 0) o.c = j.c; if (o.s && typeof j.pos === 'string' && /^[1-9]\d{0,11}\/[1-9]\d{0,15}$/.test(j.pos)) o.pos = j.pos; if (j.i && typeof j.i === 'object') for (const k of MEDAN) if (typeof j.i[k] === 'string' && j.i[k].length <= 20 && baca(j.i[k]) > 0) o.i[k] = j.i[k]; return o;
  }

  /* ---------- isian dari halaman saham ---------- */
  // x: { s, p: harga, d: tanggal harga, cut: stop loss trading plan atau 0, khusus, pos: { q, modal } | null | undefined }. pos undefined: riwayat belum termuat, posisi belum diketahui.
  // Yang diperbarui hanya isian otomatis yang belum diubah tangan. Posisi riil yang berubah mengisi ulang, dan posisi yang habis dihapus. kosong: isian kosong ikut diisi
  const averagePos = (x) => A.kali(x.modal, 1e6, 10015 * x.q); // average di portofolio memuat fee beli 0,15%, di sini tanpa fee
  function isiDari(j, x, kosong = true) {
    const o = { ...j, i: { ...j.i } }, i = o.i, lain = o.s !== x.s, h = tulis(Math.round(x.p * 100)), lama = o.p > 0 ? tulis(Math.round(o.p * 100)) : '', ganti = (k, baru, dulu) => { if (lain || (i[k] ? i[k] === dulu : kosong)) { if (baru) i[k] = baru; else delete i[k]; } };
    if (lain) { for (const k of ['q', 'a', 'n', 't', 'jual', 'pq', 'lama', 'baru', 'tebus', 'rq', 'ra']) delete i[k]; delete o.pos; o.papan = x.khusus ? 'khusus' : 'reguler'; }
    for (const k of ['tutup', 'h', 'entry', 'cum', ...(o.pos ? [] : ['beli'])]) ganti(k, h, lama); // harga beli posisi riil bukan isian harga pasar, walau kebetulan sama
    if (i.jual && i.jual === lama) i.jual = h; ganti('sl', x.cut > 0 && x.cut < x.p ? tulis(Math.round(x.cut * 100)) : '', o.c > 0 ? tulis(Math.round(o.c * 100)) : '');
    o.s = x.s; o.p = x.p; o.d = x.d; if (x.cut > 0 && x.cut < x.p) o.c = x.cut; else delete o.c;
    if (x.pos !== undefined) { const kunci = x.pos ? `${x.pos.q}/${x.pos.modal}` : ''; if (kunci !== (o.pos || '')) { if (kunci) { i.q = i.rq = i.pq = tulis(x.pos.q); i.a = i.ra = i.beli = tulis(averagePos(x.pos)); i.jual ??= h; o.pos = kunci; } else { for (const k of ['q', 'a', 'pq', 'rq', 'ra']) delete i[k]; if (i.jual === h) delete i.jual; i.beli = h; delete o.pos; } } }
    return o;
  }
  // Posisi riil yang mengisi: { q, modal, a: average tanpa fee dalam sen }
  const posisi = (j) => { if (!j.pos) return null; const [q, modal] = j.pos.split('/').map(Number); return { q, modal, a: averagePos({ q, modal }) }; };
  return { isiDari, posisi, kabur, masa, batas, beruntun, bep, average, target, hasil, ukuran, pulih, rights, fraksi, rapikan, baca, tulis, bersih, PILIHAN, ARB, KHUSUS, SAMPAI };
})();
if (typeof module === 'object') module.exports = KALKU;
