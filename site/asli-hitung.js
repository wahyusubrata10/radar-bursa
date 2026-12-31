/* Dompet Asli: hitungan murni, tanpa layar dan tanpa simpanan, supaya bisa diuji.
   Aturan uang: rupiah bulat, harga disimpan dalam sen (bilangan bulat), pembulatan setengah ke atas, perkalian memakai BigInt.
   Catatan ditulis apa adanya seperti di hari jual beli. Pemecahan dan dividen tidak pernah mengubah catatan; keduanya dihitung ulang dari awal setiap kali,
   jadi tidak mungkin terhitung dua kali. */
const ASLI = (() => {
  const FEE = { b: 15, s: 25 }; let BELI = FEE.b, JUAL = FEE.s; // fee broker per 10.000, bisa diganti dari pengaturan portofolio. Fee jual sudah termasuk pajak final 0,1%, jadi tidak pernah di bawah 10
  const PAJAK = 1000, BUNGA = .03, HARI = 864e5, MAKS = 1e15; // biaya dan pajak per 10.000
  const TESIS = ['Stealth Absorption', 'Laggard Play', 'Breakout', 'Bagger Play', 'Lainnya'], feeSah = (f) => (f && Number.isSafeInteger(f.b) && Number.isSafeInteger(f.s) && f.b >= 0 && f.b <= 200 && f.s >= 10 && f.s <= 200 ? { b: f.b, s: f.s } : null);
  const aturFee = (f) => { const x = feeSah(f) || FEE; BELI = x.b; JUAL = x.s; }, fee = () => ({ b: BELI, s: JUAL });
  const kali = (a, b, c) => Number((BigInt(a) * BigInt(b) * 2n + BigInt(c)) / (BigInt(c) * 2n)); // a × b ÷ c, dibulatkan
  const tglSah = (t) => typeof t === 'string' && /^20\d\d-\d\d-\d\d$/.test(t) && !Number.isNaN(Date.parse(t)) && new Date(Date.parse(t)).toISOString().slice(0, 10) === t;
  const bulatPos = (x, m) => Number.isSafeInteger(x) && x > 0 && x <= m;
  const kotor = (q, h) => kali(q, h, 100), bayar = (q, h) => { const k = kotor(q, h); return k + kali(k, BELI, 10000); }, terima = (q, h) => { const k = kotor(q, h); return k - kali(k, JUAL, 10000); };

  /* Memeriksa simpanan atau cadangan. Satu saja yang rusak, semuanya ditolak: lebih baik gagal terang-terangan daripada uangnya salah diam-diam. */
  function bersih(j) {
    if (!j || typeof j !== 'object' || j.v !== 1 || !Array.isArray(j.tx) || j.tx.length > 5000 || !(j.banding == null || j.banding === 'ihsg' || j.banding === 'deposito')) return null;
    const id = new Set(), tx = [], awal = {};
    for (const x of j.tx) {
      if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[a-z0-9]{4,24}$/.test(x.id) || id.has(x.id) || typeof x.s !== 'string' || !/^[A-Z0-9]{2,8}(\.JK)?$/.test(x.s) || !(x.a === 'beli' || x.a === 'jual') || !tglSah(x.t) || !bulatPos(x.q, 1e11) || !bulatPos(x.h, 1e10) || (x.q * x.h) / 100 > MAKS) return null;
      id.add(x.id); tx.push({ id: x.id, s: x.s, a: x.a, t: x.t, q: x.q, h: x.h }); if (x.a === 'beli' && !(awal[x.s] <= x.t)) awal[x.s] = x.t;
    }
    if (tx.some((x) => x.a === 'jual' && !(awal[x.s] <= x.t))) return null; // menjual yang tidak pernah dibeli
    // Stop loss hanya pengingat: yang rusak dilewati saja, catatan transaksinya tetap dipakai. Simpanan lama tidak punya medan ini
    const sl = {}; if (j.sl && typeof j.sl === 'object' && !Array.isArray(j.sl)) for (const [s, x] of Object.entries(j.sl)) if (Object.hasOwn(awal, s) && x && typeof x === 'object' && bulatPos(x.h, 1e10) && tglSah(x.at)) sl[s] = { h: x.h, at: x.at };
    // Thesis tag dan fee broker: sama, yang rusak dilewati
    const ts = {}; if (j.ts && typeof j.ts === 'object' && !Array.isArray(j.ts)) for (const [s, x] of Object.entries(j.ts)) if (Object.hasOwn(awal, s) && TESIS.includes(x)) ts[s] = x; const fe = feeSah(j.fee);
    return { v: 1, banding: j.banding || null, tx, ...(Object.keys(sl).length ? { sl } : {}), ...(Object.keys(ts).length ? { ts } : {}), ...(fe && (fe.b !== FEE.b || fe.s !== FEE.s) ? { fee: fe } : {}) };
  }

  /* Pemecahan dan dividen satu saham sampai hari data. r: butir asli.json, sampai: hari terakhirnya, s: butir latest.json (dipakai untuk yang lebih baru saja). */
  function fakta(r, sampai, s, hari) {
    const baru = (d, l) => (!sampai || d > sampai || (d === sampai && !(l || []).some((x) => x[0] === d))) && d <= hari, p2 = ((s && s.pecah) || []).filter(([d, k]) => k > 0 && d <= hari).map(([d, k]) => [d, Math.round(k * 100), 100]);
    const pecah = [...((r && r.p) || []).filter(([d]) => d <= hari), ...p2.filter(([d]) => baru(d, r && r.p))].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const dv = [...((r && r.v) || []).filter(([d]) => d <= hari), ...((s && s.dv) || []).filter(([d, a]) => a > 0 && baru(d, r && r.v)).map(([d, a]) => [d, p2.reduce((x, [w, n, k]) => (w > d ? (x * n) / k : x), a)])].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return { pecah, dv };
  }

  /* Satu saham, dari catatan pertama sampai hari data. indeks(t): nilai pembanding pada tanggal t, atau null. */
  // Di hari yang sama urutannya mengikuti urutan mencatat. Kalau dengan begitu ada penjualan yang kelebihan, pembelian didahulukan
  const jalan = (...a) => { const x = jalankan(2, ...a); return x.salah ? jalankan(3, ...a) : x; };
  function jalankan(jual, tx, f, hari, sen, indeks) {
    const U = { split: 0, dividen: 1, beli: 2, jual }, akhir = tx.reduce((a, x) => (x.t > a ? x.t : a), hari);
    const l = [...f.pecah.map(([t, n, k]) => ({ t, a: 'split', n, k })), ...f.dv.map(([t, rp]) => ({ t, a: 'dividen', rp })), ...tx].filter((x) => x.t <= akhir).map((x, i) => [x, i]).sort(([x, i], [y, j]) => (x.t < y.t ? -1 : x.t > y.t ? 1 : U[x.a] - U[y.a] || i - j)).map((x) => x[0]);
    const o = { q: 0, modal: 0, beli: 0, jual: 0, dasar: 0, dividen: 0, dvSisa: 0, dvl: [], tutup: [], pecah: [], salah: null, buka: null, unit: 0, kas: 0, banding: !!indeks, fee: 0, arus: [] }; // arus: [tanggal, uang keluar masuk portofolio, uang yang sama di pembanding]
    for (const e of l) {
      if (e.a === 'split') { if (!o.q) continue; const q = Number((BigInt(o.q) * BigInt(e.n)) / BigInt(e.k)); o.pecah.push({ t: e.t, dari: o.q, jadi: q, n: e.n, k: e.k }); o.q = q; } // pecahan selembar tidak dibagikan
      else if (e.a === 'dividen') { if (!o.q) continue; const k = kali(o.q, Math.round(e.rp * 1e4), 1e4), b = k - kali(k, PAJAK, 10000); o.dividen += b; o.dvSisa += b; o.dvl.push({ t: e.t, q: o.q, rp: e.rp, b }); o.arus.push([e.t, b, 0]); }
      else { const ix = indeks ? indeks(e.t > hari ? hari : e.t) : null; if (!(ix > 0)) o.banding = false;
        if (e.a === 'beli') { const b = bayar(e.q, e.h); if (!o.q) o.buka = e.t; o.q += e.q; o.modal += b; o.beli += b; o.fee += b - kotor(e.q, e.h); o.arus.push([e.t, -b, -b]); if (ix > 0) o.unit += b / ix; }
        else if (e.q > o.q) o.salah ??= { id: e.id, t: e.t, punya: o.q, q: e.q }; // tidak dihitung, dan ditandai di layar
        else { const n = terima(e.q, e.h), m = e.q === o.q ? o.modal : kali(o.modal, e.q, o.q), b = e.q / o.q; o.jual += n; o.dasar += m; o.tutup.push({ t: e.t, buka: o.buka, q: e.q, h: e.h, u: n - m, dasar: m }); o.modal -= m; o.dvSisa -= e.q === o.q ? o.dvSisa : kali(o.dvSisa, e.q, o.q); o.fee += kotor(e.q, e.h) - n; o.arus.push([e.t, n, ix > 0 ? o.unit * b * ix : 0]); if (ix > 0) { o.kas += o.unit * b * ix; o.unit *= 1 - b; } o.q -= e.q; } } // pembanding dijual sebagian yang sama, di hari yang sama
    }
    o.adaHarga = sen > 0 || !o.q; o.nilai = !o.q ? 0 : sen > 0 ? terima(o.q, sen) : o.modal; // tanpa harga: sebesar modalnya, dan ditandai
    if (o.q && sen > 0) o.fee += kotor(o.q, sen) - o.nilai; else if (o.q) o.fee -= o.modal - kali(o.modal, 10000, 10000 + BELI); /* tanpa harga: nilainya sama dengan modal, jadi fee belinya belum menjadi rugi */ o.terjual = o.jual - o.dasar; o.untung = o.nilai - o.modal + o.terjual + o.dividen; const kini = indeks ? indeks(hari) : null;
    o.sisa = o.banding && kini > 0 ? o.unit * kini : null; o.kembar = o.sisa == null ? null : Math.round(o.kas + o.sisa); return o;
  }

  /* ---------- stop loss ---------- */
  // Harganya disimpan apa adanya beserta tanggalnya. Stock split membagi, ex-date mengurangi, dan keduanya dihitung ulang tiap dibaca.
  // Yang dipasang sebelum posisi terakhir dibuka sudah tidak berlaku. o: hasil jalan() saham itu. Hasilnya sen, atau null
  function stop(x, f, o) {
    if (!x || !o || !o.q || !o.buka || x.at < o.buka) return null; const l = [...f.pecah.map(([t, n, k]) => [t, 0, (h) => (h * k) / n]), ...f.dv.map(([t, rp]) => [t, 1, (h) => h - rp * 100])].filter(([t]) => t > x.at).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
    const h = Math.round(l.reduce((a, e) => e[2](a), x.h)); return h > 0 ? { h, at: x.at, ubah: l.length > 0 } : null;
  }
  const pasangStop = (j, s, x) => { const sl = { ...j.sl }; if (x) sl[s] = { h: x.h, at: x.at }; else delete sl[s]; const { sl: _, ...o } = j; return Object.keys(sl).length ? { ...o, sl } : o; };
  const pasangTesis = (j, s, x) => { const ts = { ...j.ts }; if (TESIS.includes(x)) ts[s] = x; else delete ts[s]; const { ts: _, ...o } = j; return Object.keys(ts).length ? { ...o, ts } : o; }, pasangFee = (j, f) => { const { fee: _, ...o } = j, x = feeSah(f); return x && (x.b !== FEE.b || x.s !== FEE.s) ? { ...o, fee: x } : o; };
  // P/L posisi terbuka bila dijual di harga sen, setelah fee. Laba transaksi lama dan dividen tidak ikut, supaya rugi yang sedang berjalan tidak tertutup
  const hasilDi = (o, sen) => terima(o.q, sen) - o.modal;
  const tik = (x) => (x < 200 ? 1 : x < 500 ? 2 : x < 2000 ? 5 : x < 5000 ? 10 : 25), bawah = (x) => { const t = tik(x); return Math.floor(x / t + 1e-9) * t; }, dekat = (x) => { const t = tik(x); return Math.round(x / t) * t; };
  /* Usulan dari harga sekarang p (rupiah). Yang pertama terpilih adalah yang bertanda awal. o: {lantai: batas bawah support, plan: stop loss trading plan, avg: average posisi yang sudah ada, dv: average itu sudah dikurangi dividen}
     Posisi yang sedang rugi dihitung dari average, bukan dari last: −15% dari last berarti rugi 28% dari modal kalau posisinya sudah minus 15%. Yang rugi totalnya melewati RUGI_MAKS tidak diusulkan.
     Batas 15% sudah lewat: tidak ada yang bertanda awal, jadi isiannya kosong dan pemakai memutuskan sendiri */
  const RUGI_MAKS = .2;
  // Level terendah yang rugi totalnya masih dalam RUGI_MAKS sesudah fee jual, dibulatkan ke atas ke fraksi
  const lantaiRugi = (avg) => { const x = (avg * (1 - RUGI_MAKS)) / (1 - JUAL / 10000), t = tik(x); return Math.ceil(x / t - 1e-9) * t; };
  function usulStop(p, o = {}) {
    const rugi = o.avg > p, d = rugi ? o.avg : p, k = rugi ? (o.dv ? ' setelah dividen' : ' dari average') : '', atas = (x) => { const t = tik(x); return Math.ceil(x / t - 1e-9) * t; };
    const l = []; for (const [n, h, awal] of [['−10%' + k, rugi ? atas(d * .9) : bawah(p * .9)], ['−15%' + k, rugi ? atas(d * .85) : bawah(p * .85), true], ['Support', o.lantai > 0 ? bawah(o.lantai) : 0], ['Trading plan', o.plan > 0 ? dekat(o.plan) : 0]]) if (h > 0 && h < p && !(o.avg > 0 && h < lantaiRugi(o.avg)) && !l.some((x) => x.h === h)) l.push({ n, h, ...(awal ? { awal } : {}) }); return l;
  }
  // Harga yang diketik (sen) terhadap harga sekarang p (rupiah)
  const cekStop = (h, p) => { if (!(h > 0)) return { salah: 'kosong' }; if (h >= p * 100) return { salah: 'atas' }; const t = dekat(h / 100); return Math.abs(t * 100 - h) > 1e-6 ? { salah: 'fraksi', dekat: t < p ? Math.max(1, t) : bawah(h / 100) } : { salah: null, jarak: (1 - h / 100 / p) * 100 }; };

  const indeksDeposito = (awal) => (t) => (1 + BUNGA) ** ((Date.parse(t) - Date.parse(awal)) / HARI / 365);
  // Hari bursa tutup memakai penutupan terakhir sebelumnya. Hari data memakai angka yang sama dengan beranda. Sebelum riwayat mulai: tidak ada
  const cari = (l, t) => { let a = 0, b = l.length - 1, k = -1; while (a <= b) { const m = (a + b) >> 1; if (l[m][0] <= t) { k = m; a = m + 1; } else b = m - 1; } return k < 0 ? null : l[k]; };
  const indeksIHSG = (l, hari, kini) => (t) => { if (t >= hari) return kini; const x = cari(l, t); return x ? x[1] : null; };

  /* B: { hari, saham: {KODE: butir latest}, riwayat: asli.json atau null, ihsg: nilai sekarang } */
  const faktaDari = (B, s) => fakta(B.riwayat && B.riwayat.d[s], B.riwayat && B.riwayat.sampai, B.saham[s], B.hari);
  function hitung(j, B) {
    const kode = [...new Set(j.tx.map((x) => x.s))], indeks = j.banding === 'deposito' ? indeksDeposito('2020-01-01') : j.banding === 'ihsg' && B.riwayat && B.ihsg > 0 ? indeksIHSG(B.riwayat.ihsg, B.hari, B.ihsg) : null;
    const l = kode.map((s) => { const x = B.saham[s], f = faktaDari(B, s), o = jalan(j.tx.filter((t) => t.s === s), f, B.hari, x && x.p > 0 ? Math.round(x.p * 100) : 0, indeks); return { s, ...o, sl: stop(j.sl && j.sl[s], f, o) }; });
    const t = {}; for (const k of ['modal', 'nilai', 'beli', 'jual', 'terjual', 'dividen', 'untung']) t[k] = l.reduce((a, x) => a + x[k], 0);
    t.kembar = l.length && l.every((x) => x.kembar != null) ? l.reduce((a, x) => a + x.kembar, 0) : null; t.jadi = t.beli + t.untung; t.pct = t.beli ? (t.untung / t.beli) * 100 : 0;
    t.salah = l.some((x) => x.salah); return { l: l.sort((a, b) => b.nilai - a.nilai || (a.s < b.s ? -1 : 1)), t };
  }
  // Berapa lembar yang dipegang pada tanggal t, sebelum catatan 'kecuali'
  const punya = (j, B, s, t, kecuali) => jalan(j.tx.filter((x) => x.s === s && x.id !== kecuali && x.t <= t), faktaDari(B, s), t < B.hari ? t : B.hari, 0, null, t).q;
  /* Sebelum disimpan: sesudah diubah, tidak boleh ada penjualan yang melebihi lembar yang dipegang hari itu */
  const periksa = (j, B, s) => { const x = jalan(j.tx.filter((t) => t.s === s), faktaDari(B, s), B.hari, 0, null); return x.salah; };
  const pasang = (j, x) => ({ ...j, tx: j.tx.some((t) => t.id === x.id) ? j.tx.map((t) => (t.id === x.id ? x : t)) : [...j.tx, x] }), buang = (j, id) => ({ ...j, tx: j.tx.filter((t) => t.id !== id) });

  /* Harga penutupan yang sungguh terjadi pada tanggal t. Riwayat harga sudah dibagi menurut pemecahan sesudahnya, jadi dikalikan kembali. h: berkas data/l atau data/s */
  function hargaHari(h, t, r) {
    if (!h || !Array.isArray(h.c) || !Array.isArray(h.dt)) return null; let d = h.t0, k = -1, n = 0; const tuju = Math.floor(Date.parse(t) / HARI); for (let i = 0; i < h.c.length; i++) { if (i) d += h.dt[i - 1]; if (d > tuju) break; k = i; n = d; } if (k < 0) return null;
    const hr = new Date(n * HARI).toISOString().slice(0, 10), F = [...((r && r.p) || []).map(([w, a, b]) => [w, a / b]), ...((r && r.r) || []).map(([w, a]) => [w, 1 / a])].reduce((a, [w, x]) => (w > hr ? a * x : a), 1), p = (h.c[k] / (h.q || 1)) * F;
    const tk = p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25, z = Math.round(p / tk) * tk, pas = Math.abs(p - z) <= Math.max(.02, .012 * F, r && r.r ? p * 1e-4 : 0); return { t: hr, p: pas ? z : Math.round(p), pas };
  }
  return { bersih, fakta, faktaDari, jalan, hitung, punya, periksa, pasang, buang, stop, pasangStop, TESIS, pasangTesis, pasangFee, feeSah, aturFee, fee, hasilDi, usulStop, RUGI_MAKS, lantaiRugi, cekStop, hargaHari, bayar, terima, kotor, kali, tik, tglSah, cari, BUNGA };
})();
if (typeof module === 'object') module.exports = ASLI;
