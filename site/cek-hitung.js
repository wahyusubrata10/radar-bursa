/* Hitungan analisis posisi, verifikasi klaim, kalender, dan ringkasan mingguan. Tanpa layar dan tanpa jaringan, supaya bisa diuji. */
'use strict';
const CEK = (() => {
  const HR = 864e5, ada = Number.isFinite, tgl = (t) => new Date(t).toISOString().slice(0, 10), ubah = (a, n) => (a && a.length > n && a.at(-1 - n) > 0 ? (a.at(-1) / a.at(-1 - n) - 1) * 100 : null);

  /* ---------- Analisis posisi ---------- */
  // Penurunan dianggap mengikuti pasar atau sektor bila keduanya menjelaskan sedikitnya 60% dari penurunannya
  const faktor = (a, pasar, sektor) => (a == null || a > -1 ? '' : pasar != null && pasar <= a * .6 ? 'pasar' : sektor != null && sektor <= a * .6 ? 'sektor' : pasar != null || sektor != null ? 'emiten' : '');
  function posisi(s, ihsg, sektor) {
    const baris = [['1 hari', s.d, sektor.d, ihsg.d], ['1 minggu', s.w, sektor.w, ihsg.w], ['1 bulan', s.m, sektor.m, ihsg.m]].map(([n, a, k, p]) => ({ n, a, k, p, f: faktor(a, p, k) }));
    const turun = baris.filter((x) => x.f).sort((x, y) => x.a - y.a)[0] || null; return { baris, turun };
  }

  /* ---------- Verifikasi klaim ---------- */
  const TANDA = [
    ['jamin', 2, /\b(pasti|dijamin|terjamin|jaminan|garansi|100 ?% (?:cuan|naik|profit|akurat|aman)|tanpa risiko|no risk|risk ?free|anti (?:rugi|boncos)|auto (?:cuan|profit)|nggak mungkin rugi|tidak mungkin rugi)\b/i, 'Menjanjikan hasil', 'Return saham tidak bisa dijamin.'],
    ['ajak', 2, /\b(?:join|gabung|masuk|member|vip|premium|berlangganan)\b.{0,30}\b(?:grup|group|channel|kanal|komunitas|member|kelas|vip|premium)\b|\b(?:titip dana|kelola dana|profit sharing|bagi hasil|transfer ke|deposit (?:ke|min)|biaya (?:member|admin|join)|rekening pribadi)\b|t\.me\/|wa\.me\/|chat\.whatsapp|\b(?:dm|japri|pm) (?:saya|aku|admin|untuk|utk)\b/i, 'Ajakan bergabung atau menyetor dana', 'Periksa izin penasihat atau manajer investasi di OJK.'],
    ['dalam', 2, /\b(?:info (?:a1|valid|dalam|orang dalam|akurat)|orang dalam|insider|bocoran|a1\b|titipan|sudah dikondisikan|sumber terpercaya)/i, 'Mengaku punya informasi orang dalam', 'Tidak bisa diverifikasi. Transaksi memakai informasi orang dalam dilarang UU Pasar Modal.'],
    ['bandar', 1, /\b(?:bandar\w*|market maker|digoreng|dikerek|big money|whale|paus)\b/i, 'Mengatasnamakan bandar', 'Pelaku transaksi tidak terlihat dari data publik.'],
    ['buru', 1, /\b(?:buruan|segera|sekarang juga|hari ini juga|sebelum (?:telat|terlambat|terbang|meledak)|jangan (?:sampai )?(?:ketinggalan|telat|terlambat|kelewatan)|last call|kesempatan terakhir|terbatas|haka|gas ?(?:pol|keun)|serok sekarang|siap(?:-| )siap)\b/i, 'Mendesak untuk segera membeli', 'Tekanan waktu mengurangi kesempatan verifikasi.'],
    ['bukti', 1, /\b(?:sudah (?:banyak|terbukti)|terbukti|kemarin (?:cuan|profit|naik)|member (?:kami|kita) (?:sudah )?(?:cuan|profit)|akurasi|win ?rate|testimoni|call (?:kami|kita) (?:kemarin|sebelumnya))\b/i, 'Memamerkan hasil sebelumnya', 'Rekam jejak yang dipilih sendiri tidak bisa jadi acuan.'],
    ['terbang', 1, /\b(?:terbang|to the moon|meledak|ngacir|multi ?bagger|\d+ ?bagger|meroket|ara berjilid|berjilid|ngegas|roket)\b|🚀/iu, 'Bahasa promosi', 'Tidak memuat analisis yang bisa diperiksa.'],
  ];
  const angka = (t) => { t = String(t).replace(/[.,]$/, ''); const m = t.match(/[.,](\d+)$/); if (m && m[1].length !== 3) return parseFloat(t.slice(0, m.index).replace(/[.,]/g, '') + '.' + m[1]); return parseFloat(t.replace(/[.,]/g, '')); };
  const SATU = { se: 1, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, sepuluh: 10 }, bil = (t) => (t in SATU ? SATU[t] : +t);
  function waktu(t) {
    let m; if (/\b(?:hari ini|besok|bsk|esok)\b/.test(t)) return 1; if (/\blusa\b/.test(t)) return 2;
    if ((m = t.match(/\b(\d{1,3}|satu|dua|tiga|empat|lima|enam|tujuh|sepuluh)(?:\s*(?:-|–|sampai)\s*(\d{1,3}))?\s*(hari|minggu|pekan|bulan|bln|tahun|thn)\b/)) || (m = t.match(/\b(se)()(hari|minggu|pekan|bulan|tahun)\b/))) { const n = Math.max(bil(m[1]), m[2] ? +m[2] : 0), k = /hari/.test(m[3]) ? 1 : /minggu|pekan/.test(m[3]) ? 5 : /bulan|bln/.test(m[3]) ? 21 : 250; return Math.max(1, Math.min(250, n * k)); }
    if (/\b(?:minggu|pekan) (?:ini|depan)\b/.test(t)) return 5; if (/\bbulan (?:ini|depan)\b/.test(t)) return 21; return 0;
  }
  function urai(teks, stocks) {
    const T = String(teks).slice(0, 4000), t = T.toLowerCase(), BY = new Map(stocks.map((s) => [s.s, s])), kode = [], asing = [], tambah = (c) => { if (!kode.includes(c)) kode.push(c); };
    for (const m of T.matchAll(/(^|[^A-Za-z0-9])([$#]?)([A-Za-z]{1,4}(?:[.-][A-Za-z])?)(?![A-Za-z0-9])/g)) { const c = m[3].toUpperCase(), s = BY.get(c), besar = m[3] === c, awal = m[2] || /\b(?:saham|emiten|kode|beli|serok|koleksi|akumulasi)\s*:?\s*$/i.test(T.slice(Math.max(0, m.index - 14), m.index + m[1].length)); if (s ? (besar && (c.length === 4 || awal)) || (m[2] && c.length > 1) || (awal && c.length === 4 && c !== 'BELI') : false) tambah(c); else if (!s && c.length === 4 && (m[2] || (besar && awal && T !== T.toUpperCase())) && !asing.includes(c)) asing.push(c); }
    if (!kode.length) for (const s of stocks) { const n = s.n.toLowerCase().replace(/\b(?:tbk|pt|inc|corp)\b\.?/g, '').trim(); if (n.length >= 6 && t.includes(n)) tambah(s.s); }
    // Target harga: angka sesudah kata target. Persentase dan jangka waktu bukan harga
    const target = [], naik = []; for (const m of t.matchAll(/\b(?:target(?: harga)?|tp ?\d?|tujuan|menuju|ke harga|bisa ke|tembus|sampai|otw|ke)\s*[:=]?\s*(?:rp\.?|idr|\$|us\$)?\s*(\d[\d.,]*)\s*(rb|ribu|k)?\b(?!\s*(?:%|persen|x\b|kali|hari|minggu|pekan|bulan|tahun|jam|lot|orang|\d))/g)) { const v = angka(m[1]) * (m[2] ? 1000 : 1); if (v > 0) target.push(v); }
    for (const m of t.matchAll(/(?:naik|cuan|profit|untung|terbang|potensi|gain|return|upside|target|tp\d?|\+)[^\d\n%]{0,18}(\d[\d.,]*)\s*(?:(?:-|–|sampai|s\/d)\s*(\d[\d.,]*))?\s*(?:%|persen)/g)) naik.push(Math.max(angka(m[1]), m[2] ? angka(m[2]) : 0));
    for (const m of t.matchAll(/\b(\d{1,2})\s*(?:x lipat|kali lipat|bagger)/g)) naik.push((+m[1] - 1) * 100);
    const sebut = (re) => re.test(t), klaim = [];
    if (sebut(/\b(?:akumulasi|dikumpulkan|diakumulasi|bandar(?: \w+)? masuk|asing(?: \w+)? masuk|net buy)\b/)) klaim.push('akumulasi'); if (sebut(/\b(?:breakout|break out|jebol resisten\w*|tembus resisten\w*)\b/)) klaim.push('breakout'); if (sebut(/\b(?:murah|undervalue\w*|salah harga|diskon)\b/)) klaim.push('valuasi'); if (sebut(/\b(?:fundamental\w*|usahanya bagus|perusahaan bagus)\b/)) klaim.push('fundamental'); if (sebut(/\b(?:laba|profit perusahaan|kinerja)\b.{0,20}\b(?:naik|tumbuh|melonjak|meroket|meningkat)\b/)) klaim.push('laba'); if (sebut(/\bdividen\b/)) klaim.push('dividen'); if (sebut(/\buptrend|tren naik|bullish\b/)) klaim.push('tren');
    return { teks: T.trim(), kode: kode.slice(0, 5), asing: asing.slice(0, 5), target, naik: naik.filter((x) => x > 0 && x < 1e4), waktu: waktu(t), tanda: TANDA.filter((x) => x[2].test(T)).map(([k, w, , n, q]) => ({ k, w, n, q })), klaim };
  }
  // Seberapa sering harga tertinggi N hari ke depan mencapai kenaikan x%. h: {h,c}. Rentang yang tumpang tindih dihitung semua
  function riwayatNaik(h, x, n) { const N = h.c.length; let k = 0, m = 0; for (let i = 0; i + n < N; i++) { if (!(h.c[i] > 0)) continue; m++; let z = 0; for (let j = i + 1; j <= i + n; j++) if (h.h[j] > z) z = h.h[j]; if (z >= h.c[i] * (1 + x / 100)) k++; } return m >= 60 ? { n: m, kena: k, pct: (k / m) * 100 } : null; }
  const batasAra = (p) => (p <= 200 ? 35 : p <= 5000 ? 25 : 20);
  // Pemeriksaan sahamnya. o: {hist, berat: [kata berita berat], rp: usd}
  function periksa(u, s, o = {}) {
    const b = [], F = (x, d = 1) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }).format(x), tambah = (h, n, d, w = 1) => b.push({ h, n, d, w: h === 'awas' ? w : 0 }), harga = (x) => (s.mk === 'us' ? `US$${F(x, 2)}` : F(x, 0));
    const tg = u.target.filter((x) => x > s.p * 1.005 && x < s.p * 30), dariTarget = tg.length ? (Math.max(...tg) / s.p - 1) * 100 : 0, x = Math.max(dariTarget, ...u.naik, 0), n = u.waktu || 20;
    if (x > 0) {
      const r = o.hist && riwayatNaik(o.hist, x, n), hrg = dariTarget >= x ? `Target ${harga(Math.max(...tg))}, +${F(x)}%` : `Klaim naik ${F(x)}%`, w = u.waktu ? `${n} hari bursa` : '20 hari bursa (jangka waktu tidak disebut)';
      if (s.mk === 'id' && n === 1 && x > batasAra(s.p) + .5) tambah('awas', `${hrg} dalam 1 hari`, `Melebihi auto rejection atas (ARA) ${batasAra(s.p)}% untuk harga ini.`, 2);
      else if (r) tambah(r.pct < 10 ? 'awas' : 'netral', hrg, `Pernah tercapai di ${r.kena ? (r.pct < 1 ? 'kurang dari 1' : F(r.pct, 0)) : '0'}% periode ${w}, data 2 tahun.`, r.pct < 2 ? 2 : 1);
      else tambah('netral', hrg, `Setara ${F(x / Math.max(.1, s.x.at))}x ATR harian. Data historis belum cukup.`);
    }
    const g = s.warn.find((w) => /goreng/i.test(w)); if (g) tambah('awas', /tinggi/.test(g) ? 'Indikasi saham gorengan tinggi' : 'Indikasi saham gorengan', 'Pola harga dan volume tidak wajar.', /tinggi/.test(g) ? 3 : 2);
    if (o.berat && o.berat.length) tambah('awas', 'Berita negatif', o.berat[0], 2); if (s.old) tambah('awas', 'Tidak diperdagangkan', 'Suspensi atau tanpa transaksi.', 3); if (s.jg && s.jg.l) tambah('awas', 'Indikasi full call auction (FCA)', 'Ciri papan pemantauan khusus.', 2);
    if (s.mk === 'id' && s.f.mc > 0 && s.f.mc < 1e12) tambah('awas', 'Market cap kecil', `Rp${F(s.f.mc / 1e9, 0)} miliar, harga lebih mudah digerakkan.`);
    if (s.mk === 'id' && s.val < 2e9) tambah('awas', 'Likuiditas rendah', `Nilai transaksi Rp${F(s.val / 1e9)} miliar per hari, exit bisa sulit.`); else if (s.mk === 'id') tambah('baik', 'Likuiditas', `Nilai transaksi Rp${F(s.val / 1e9, s.val < 1e11 ? 1 : 0)} miliar per hari.`);
    if (s.w >= 20 || s.m >= 40) tambah('awas', 'Harga sudah naik tajam', `${s.w >= 20 ? `+${F(s.w)}% dalam 1 minggu` : `+${F(s.m)}% dalam 1 bulan`}, rawan jadi exit liquidity.`, 2); if (s.x.at >= 6) tambah('awas', 'Volatilitas tinggi', `ATR ${F(s.x.at)}% per hari.`); if (s.x.rv >= 3) tambah('awas', 'Volume tidak biasa', `RVOL ${F(s.x.rv)}x.`);
    if (s.f.nm < 0 || s.f.roe < 0) tambah('awas', 'Laba bersih negatif', 'Perusahaan masih rugi.');
    const K = { akumulasi: () => (s.x.ak >= 60 ? ['baik', `Skor akumulasi ${s.x.ak}, sesuai.`] : ['tolak', `Skor akumulasi ${s.x.ak ?? 0} dari 100, tidak terlihat di pola volume.`]), breakout: () => ((s.sg || []).some((k) => k === 'tembus' || k === 'bertahan') ? ['baik', 'Sinyal breakout terkonfirmasi.'] : ['tolak', 'Belum ada breakout pada harga terakhir.']), valuasi: () => (s.rep.wajar == null ? ['netral', 'Data valuasi tidak tersedia.'] : s.rep.wajar >= 65 ? ['baik', `Skor valuasi ${s.rep.wajar}${s.f.pe > 0 ? `, PER ${F(s.f.pe)}x` : ''}.`] : ['tolak', `Skor valuasi ${s.rep.wajar} dari 100${s.f.pe > 0 ? `, PER ${F(s.f.pe)}x` : s.f.pe == null || s.f.pe <= 0 ? ', PER tidak tersedia karena rugi' : ''}.`]), fundamental: () => (s.rep.usaha == null ? ['netral', 'Laporan keuangan tidak tersedia.'] : s.rep.usaha >= 65 ? ['baik', `Skor fundamental ${s.rep.usaha}${s.f.roe > 0 ? `, ROE ${F(s.f.roe)}%` : ''}.`] : ['tolak', `Skor fundamental ${s.rep.usaha} dari 100${ada(s.f.roe) ? `, ROE ${F(s.f.roe)}%` : ''}.`]), laba: () => (s.f.eps == null ? ['netral', 'Data pertumbuhan laba tidak tersedia.'] : s.f.eps > 0 ? ['baik', `EPS tumbuh ${F(s.f.eps)}% YoY.`] : ['tolak', `EPS turun ${F(-s.f.eps)}% YoY.`]), dividen: () => (s.f.div > 0 ? ['baik', `Dividend yield ${F(s.f.div)}% 12 bulan terakhir.`] : ['tolak', 'Tidak ada dividen 12 bulan terakhir.']), tren: () => (s.rep.arah == null ? ['netral', 'Data tren tidak tersedia.'] : s.rep.arah >= 60 ? ['baik', `Skor tren ${s.rep.arah}.`] : ['tolak', `Skor tren ${s.rep.arah} dari 100.`]) }, NK = { akumulasi: 'Akumulasi', breakout: 'Breakout', valuasi: 'Undervalued', fundamental: 'Fundamental kuat', laba: 'Laba tumbuh', dividen: 'Dividen', tren: 'Uptrend' };
    return { butir: b, klaim: u.klaim.map((k) => { const [h, d] = K[k](); return { n: NK[k], h, d }; }) };
  }
  // Tingkat risiko dari bahasa ajakan, kondisi saham, dan klaim yang tidak cocok dengan data
  const tingkat = (u, p) => { const n = u.tanda.reduce((a, x) => a + x.w, 0) + (p ? p.butir.reduce((a, x) => a + x.w, 0) + p.klaim.filter((x) => x.h === 'tolak').length : 0) + (u.asing.length && !u.kode.length ? 1 : 0); return { n, k: n >= 5 ? 'tinggi' : n >= 2 ? 'sedang' : 'rendah' }; };

  /* ---------- Kalender ---------- */
  // Tanggal pengumuman The Fed dalam WIB (dini hari, sehari sesudah rapat): siaran pers Federal Reserve 12 November 2026
  const FED = ['2027-01-28', '2027-03-18', '2027-04-29', '2027-06-10', '2027-07-29', '2027-09-16', '2027-11-18'], LAPOR_BEI = [['03-31', 'tahunan'], ['04-30', 'kuartal I'], ['07-31', 'kuartal II'], ['10-31', 'kuartal III']];
  // Ex-date tahun lalu dipakai sebagai perkiraan. Dianggap pola bila tahun sebelumnya juga ada di waktu yang mirip
  function dividenNanti(dv, hari, sampai) {
    const o = []; for (const [d, a] of dv || []) { const t = Date.parse(d), e = t + 364 * HR; if (e < Date.parse(hari) || e > Date.parse(sampai) || (dv || []).some(([x]) => { const y = Date.parse(x); return y > t && Math.abs(y - e) < 45 * HR; })) continue; o.push({ t: tgl(e), a, pola: dv.some(([x]) => Math.abs(t - Date.parse(x) - 364 * HR) < 30 * HR) }); }
    return o.sort((x, y) => (x.t < y.t ? -1 : 1));
  }
  function kalender({ hari, hariKe = 120, libur, saham = [] }) {
    const awal = Date.parse(hari), akhir = awal + hariKe * HR, sampai = tgl(akhir), o = []; let r = null; const buka = (t) => new Date(t).getUTCDay() % 6 > 0 && !libur.has(tgl(t));
    for (let t = awal; t <= akhir; t += HR) { if (buka(t)) { r = null; continue; } if (libur.has(tgl(t))) { if (r) { r.akhir = tgl(t); r.n++; } else { r = { t: tgl(t), akhir: tgl(t), j: 'libur', n: 1 }; o.push(r); } } }
    for (const t of FED) if (t >= hari && t <= sampai) o.push({ t, j: 'fed' });
    for (let y = +hari.slice(0, 4); y <= +sampai.slice(0, 4); y++) for (const [d, n] of LAPOR_BEI) { const t = `${y}-${d}`; if (t >= hari && t <= sampai) o.push({ t, j: 'lapor', n, th: n === 'tahunan' ? y - 1 : y }); }
    for (const x of saham) for (const d of dividenNanti(x.dv, hari, sampai)) o.push({ ...d, j: 'dividen', s: x.s, q: x.q || 0, mk: x.mk });
    return o.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  }

  /* ---------- Ringkasan mingguan ---------- */
  // pos: [{s, q, cost, at, v: nilai sekarang, w: perubahan harga 5 hari bursa}]. Yang baru dibeli dihitung dari harga belinya
  function minggu(pos, kini) { const baris = pos.map((x) => { const baru = kini - x.at < 7 * HR, dulu = baru ? x.cost : x.v / (1 + (x.w || 0) / 100); return { s: x.s, u: x.v - dulu, p: dulu > 0 ? (x.v / dulu - 1) * 100 : 0, dulu, baru }; }).sort((a, b) => b.u - a.u), dulu = baris.reduce((a, x) => a + x.dulu, 0), u = baris.reduce((a, x) => a + x.u, 0); return { baris, u, pct: dulu > 0 ? (u / dulu) * 100 : null }; }
  return { ubah, faktor, posisi, urai, riwayatNaik, batasAra, periksa, tingkat, dividenNanti, kalender, minggu, FED };
})();
if (typeof module === 'object') module.exports = CEK;
