/* Hitungan analisis posisi, verifikasi klaim, kalender, dan ringkasan mingguan. Tanpa layar dan tanpa jaringan, supaya bisa diuji. */
'use strict';
const CEK = (() => {
  const HR = 864e5, ada = Number.isFinite, tgl = (t) => new Date(t).toISOString().slice(0, 10), ubah = (a, n) => (a && a.length > n && a.at(-1 - n) > 0 ? (a.at(-1) / a.at(-1 - n) - 1) * 100 : null);

  /* ---------- Analisis posisi ---------- */
  // Penurunan dianggap mengikuti pasar atau sektor bila keduanya menjelaskan sedikitnya 60% dari penurunannya
  const faktor = (a, pasar, sektor) => (a == null || a > -1 ? '' : pasar != null && pasar <= a * .6 ? 'pasar' : sektor != null && sektor <= a * .6 ? 'sektor' : pasar != null || sektor != null ? 'emiten' : '');
  // s.tr: return termasuk dividen, ada bila sahamnya melewati ex-date
  function posisi(s, ihsg, sektor) {
    const r = s.tr || [s.d, s.w, s.m], baris = [['1 hari', r[0], sektor.d, ihsg.d], ['1 minggu', r[1], sektor.w, ihsg.w], ['1 bulan', r[2], sektor.m, ihsg.m]].map(([n, a, k, p]) => ({ n, a, k, p, f: faktor(a, p, k) }));
    const turun = baris.filter((x) => x.f).sort((x, y) => x.a - y.a)[0] || null; return { baris, turun };
  }

  /* ---------- Verifikasi klaim ---------- */
  const TANDA = [
    ['jamin', 2, /\b(pasti(?! (?:rugi|turun|jatuh))|dijamin(?!\s+lps)|terjamin|jaminan|garansi|100 ?% (?:cuan|naik|profit|akurat|aman)|tanpa risiko|no risk|risk ?free|anti (?:rugi|boncos)|auto (?:cuan|profit)|nggak mungkin rugi|tidak mungkin rugi)\b/i, 'Menjanjikan hasil', 'Return saham tidak bisa dijamin.', /\b(?:(?:tidak|tdk|nggak|gak|ga|tak|bukan|belum)(?: ada| bisa| dapat| akan)?|tanpa) $/i],
    ['ajak', 2, /\b(?:join|gabung|masuk|member|vip|premium|berlangganan)\b.{0,30}\b(?:grup|group|channel|kanal|komunitas|member|kelas|vip|premium)\b|\b(?:titip dana|kelola dana|profit sharing|bagi hasil|transfer ke|deposit (?:ke|min)|biaya (?:member|admin|join)|rekening pribadi)\b|t\.me\/|wa\.me\/|chat\.whatsapp|\b(?:dm|japri|pm) (?:saya|aku|admin|untuk|utk)\b/i, 'Ajakan bergabung atau menyetor dana', 'Periksa izin penasihat atau manajer investasi di OJK.'],
    ['dalam', 2, /\b(?:info (?:a1|valid|dalam|orang dalam|akurat)|orang dalam|insider|bocoran|a1\b|titipan|sudah dikondisikan|sumber terpercaya)/i, 'Mengaku punya informasi orang dalam', 'Tidak bisa diverifikasi. Transaksi memakai informasi orang dalam dilarang UU Pasar Modal.'],
    ['bandar', 1, /\b(?:bandar\w*|market maker|digoreng|dikerek|big money|whale|paus)\b/i, 'Mengatasnamakan bandar', 'Pelaku transaksi tidak terlihat dari data publik.'],
    ['buru', 1, /\b(?:buruan|segera (?:beli|masuk|serok|koleksi|ambil|join|amankan|order)|sekarang juga|hari ini juga|sebelum (?:telat|terlambat|terbang|meledak)|jangan (?:sampai )?(?:ketinggalan|telat|terlambat|kelewatan)|last call|kesempatan terakhir|(?:slot|kuota|waktu|kesempatan|tempat)\w* terbatas|haka|gas ?(?:pol|keun)|serok sekarang|siap(?:-| )siap)\b/i, 'Mendesak untuk segera membeli', 'Tekanan waktu mengurangi kesempatan verifikasi.'],
    ['bukti', 1, /\b(?:sudah (?:banyak|terbukti)|terbukti|kemarin (?:cuan|profit|naik)|member (?:kami|kita) (?:sudah )?(?:cuan|profit)|akurasi|win ?rate|testimoni|call (?:kami|kita) (?:kemarin|sebelumnya))\b/i, 'Memamerkan hasil sebelumnya', 'Rekam jejak yang dipilih sendiri tidak bisa jadi acuan.'],
    ['terbang', 1, /\b(?:terbang|to the moon|meledak|ngacir|multi ?bagger|\d+ ?bagger|meroket|ara berjilid|berjilid|ngegas|roket)\b|🚀/iu, 'Bahasa promosi', 'Tidak memuat analisis yang bisa diperiksa.'],
  ];
  // Cocok, kecuali bila kata tepat di depannya menyangkal. Lookbehind tidak dipakai: iPhone di bawah iOS 16.4 gagal memuat seluruh berkas karenanya
  const sebutan = (re, t, bukan) => { if (!bukan) return re.test(t); for (const m of t.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))) if (!bukan.test(t.slice(Math.max(0, m.index - 16), m.index).replace(/\s+/g, ' '))) return true; return false; };
  const angka = (t) => { t = String(t).replace(/[.,]$/, ''); const m = t.match(/[.,](\d+)$/); if (m && m[1].length !== 3) return parseFloat(t.slice(0, m.index).replace(/[.,]/g, '') + '.' + m[1]); return parseFloat(t.replace(/[.,]/g, '')); };
  const SATU = { se: 1, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, sepuluh: 10 }, bil = (t) => (t in SATU ? SATU[t] : +t);
  function waktu(t) {
    let m; if ((m = t.match(/\b(?:dalam|selama|tempo)\s+(\d{1,3})\s*(hari|minggu|pekan|bulan|bln|tahun|thn)\b/))) return Math.max(1, Math.min(250, +m[1] * (/hari/.test(m[2]) ? 1 : /minggu|pekan/.test(m[2]) ? 5 : /bulan|bln/.test(m[2]) ? 21 : 250)));
    if (/\b(?:hari ini|besok|bsk|esok)\b/.test(t)) return 1; if (/\blusa\b/.test(t)) return 2;
    if ((m = t.match(/\b(\d{1,3}|satu|dua|tiga|empat|lima|enam|tujuh|sepuluh)(?:\s*(?:-|–|sampai)\s*(\d{1,3}))?\s*(hari|minggu|pekan|bulan|bln|tahun|thn)\b(?! +(?:ini|depan))/)) || (m = t.match(/\b(se)()(hari|minggu|pekan|bulan|tahun)\b/))) { const n = Math.max(bil(m[1]), m[2] ? +m[2] : 0), k = /hari/.test(m[3]) ? 1 : /minggu|pekan/.test(m[3]) ? 5 : /bulan|bln/.test(m[3]) ? 21 : 250; return Math.max(1, Math.min(250, n * k)); }
    if (/\b(?:minggu|pekan) (?:ini|depan)\b/.test(t)) return 5; if (/\bbulan (?:ini|depan)\b/.test(t)) return 21; return 0;
  }
  // Kode yang sekaligus kata sehari-hari: hanya dianggap saham bila konteksnya jelas
  const UMUM = new Set('BELI BUKA CUAN GOOD WIFI RAJA HEAL AUTO MARK MAIN FILM TOBA HERO MAPA MIKA SMAR ROTI COAL LAND CARE HOPE BANK EMAS BABY PURE CASH LUCK HAIS META COST UBER COIN SHOP SNOW DELL SPOT SOFI HOOD NOW NET APP ARM LOW SE SO'.split(' '));
  const ANGKA = '(\\d[\\d.,]*)\\s*(rb|ribu|k)?', BATAS = '(?![.,]?\\d|\\s*(?:%|persen|x\\b|kali|(?:hari|minggu|pekan|bulan|bln|tahun|thn)\\b(?! +(?:ini|depan))|jam|lot|orang|juta|jt|miliar|triliun))';
  const RE_TARGET = new RegExp('\\b(target(?: (?:harga|price))?|tp(?:\\s?[1-4](?=\\s*[:=]|\\s+(?:rp\\.?\\s*)?\\d))?|tujuan|menuju|ke harga|bisa ke|siap ke|tembus|sampai|otw|ke|to)(?:\\s+([a-z]{4})(?=\\s+(?:rp\\.?\\s*)?\\d))?\\s*(?:di|:|=)?\\s*(?:(?:sekitar|kisaran|area|level|harga|terdekat|pertama|kedua|berikutnya|jangka (?:pendek|menengah|panjang))\\s*:?\\s*)?(?:rp\\.?|idr|us\\$|\\$)?\\s*' + ANGKA + BATAS + '(?:,-)?(?:\\s*(?:-|–|/|sampai|s/d)\\s*(?:rp\\.?|\\$)?\\s*' + ANGKA + BATAS + ')?(?:\\s*[-–/]\\s*' + ANGKA + BATAS + ')?', 'g');
  const RE_NAIK = /(?:naik|cuan|profit|untung|terbang|potensi|gain|return|upside|target|tp\d?|\+)[^\d\n%.;]{0,18}(\d[\d.,]*)\s*(?:(?:-|–|sampai|s\/d)\s*(\d[\d.,]*))?\s*(?:%|persen)/g, KINERJA = /\b(?:laba|pendapatan|penjualan|revenue|omzet|eps|kinerja|kredit|dividen|dividend|yield|aset|produksi|turun|rugi|koreksi)\b(?:[^.,;\n]|[.,](?=\d)){0,28}$/;
  const KATA = { ' sepuluh': 10, ' dua puluh': 20, ' lima puluh': 50, ' seratus': 100 };
  function urai(teks, stocks) {
    const T = String(teks).slice(0, 4000).replace(/[^\S\n]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n'), t = T.toLowerCase(), BY = new Map(stocks.map((s) => [s.s, s])), asing = [], titik = [], ramai = T === T.toUpperCase();
    // titik: [posisi awal, akhir, pemilik]. Indeks dan saham luar daftar ikut dicatat supaya targetnya tidak jatuh ke saham lain
    for (const m of T.matchAll(/(^|[^A-Za-z0-9])([$#]?)([A-Za-z]{1,4}(?:[.-][A-Za-z])?)(?![A-Za-z0-9])/g)) {
      const c = m[3].toUpperCase(), s = BY.get(c), i = m.index + m[1].length, besar = m[3] === c, sblm = c.length < 3 && !besar && !m[2] ? '' : T.slice(Math.max(0, i - 14), i), ssdh = t.slice(m.index + m[0].length, m.index + m[0].length + 16);
      const awal = !!m[2] || /\b(?:saham|emiten|kode|serok|koleksi|akumulasi)\s*:?\s*$/i.test(sblm) || (!UMUM.has(c) && /\b(?:beli|buy|jual)\s*:?\s*$/i.test(sblm)), aksi = /^\s*(?:\.jk\b\s*)?(?::|target|tp\b|tp\d|entry|buy\b|naik\b|turun\b|bisa\b|mau\b|akan\b|bakal\b|to\b)/.test(ssdh);
      const kenal = s && (UMUM.has(c) || c.length < 4 ? awal || (besar && !ramai && aksi) || (c.length < 4 && s.mk === 'us' && besar && !ramai && aksi) : besar || awal || aksi || /^\s*(?:,|dan\b|&|\/)/.test(ssdh) || /(?:,|\bdan|&|\/)\s*$/i.test(sblm) || /^\s*[.!?]?\s*$/.test(t.slice(m.index + m[0].length)) || i === 0);
      if (kenal) titik.push([i, m.index + m[0].length, c]); else if (!s && c.length === 4 && (m[2] || (besar && !ramai && (awal || /^\s*(?:target|tp)\b/.test(ssdh))))) { if (!asing.includes(c)) asing.push(c); titik.push([i, m.index + m[0].length, '?' + c]); }
    }
    for (const m of t.matchAll(/\b(?:ihsg|composite|jci|s&p ?500|nasdaq|dow jones|bitcoin|btc|emas|rupiah)\b/g)) if (m[0] !== 'rupiah' || !/\d\s*$/.test(t.slice(Math.max(0, m.index - 4), m.index))) titik.push([m.index, m.index + m[0].length, '?']);
    if (!titik.some((x) => x[2][0] !== '?')) for (const s of stocks) { const n = s.n.toLowerCase().replace(/\b(?:tbk|pt|inc|corp)\b\.?/g, '').trim(), i = n.length >= 6 ? t.indexOf(n) : -1; if (i >= 0) titik.push([i, i + n.length, s.s]); }
    titik.sort((x, y) => x[0] - y[0]); const kode = [...new Set(titik.map((x) => x[2]).filter((c) => c[0] !== '?'))].slice(0, 5);
    // Kode yang ditulis berderet dianggap satu kelompok: "BBCA, BBRI target ..." berlaku untuk keduanya
    const grup = []; for (const x of titik) { const g = grup.at(-1); if (g && /^(?:\.jk)?\s*(?:,|&|\/|dan|serta|\+|\s)*\s*$/.test(t.slice(g.z, x[0]))) { g.k.push(x[2]); g.z = x[1]; } else grup.push({ a: x[0], z: x[1], k: [x[2]] }); }
    // Angka sesudah indeks atau komoditas: milik indeks itu bila satu klausa, milik sahamnya bila sudah lewat koma dan hanya satu saham dibahas. Yang meragukan ditandai samar
    let samar = false; const punya = (i) => { let g = null; for (const x of grup) if (x.a <= i) g = x; if (g && g.k.every((c) => c[0] === '?') && kode.length === 1) { const dulu = grup.some((x) => x.z <= g.a && x.k.includes(kode[0]) && !/[;\n!?]|\.(?!\d)/.test(t.slice(x.z, i))); if (dulu) { if (g.k.every((c) => c === '?') && /,(?!\d)/.test(t.slice(g.z, i))) return kode; samar = true; return ['?']; } }
      if (!g) g = grup[0]; else if (g.k.every((c) => c === '?')) { const lain = grup.find((x) => x.a > i && !/[.;\n!?]/.test(t.slice(i, x.a).replace(/\d[.,]\d/g, ''))); if (lain && !/[.;\n]/.test(t.slice(g.z, i)) ) return ['?']; } return g ? g.k : kode; };
    const kalimat = (i) => { let a = i, z = i; while (a > 0 && !(/[\n!?;]/.test(t[a - 1]) || (t[a - 1] === '.' && !/\d/.test(t[a] || '')))) a--; while (z < t.length && !(/[\n!?;]/.test(t[z]) || (t[z] === '.' && !/\d/.test(t[z + 1] || '')))) z++; return t.slice(a, z); };
    const milik = {}, target = [], naik = [], kasih = (i, j, v) => { let w = waktu(kalimat(i)); for (const c of j === 'target' ? punya(i).slice(-1) : punya(i)) if (c[0] !== '?') { const m = (milik[c] ??= { target: [], naik: [], waktu: 0 }); m[j].push(v); if (w) m.waktu = w; } };
    for (const m of t.matchAll(RE_TARGET)) for (const [x, k] of [[m[3], m[4]], [m[5], m[6]], [m[7], m[8]]]) { if (!x || (m[2] && !BY.has(m[2].toUpperCase()))) continue; const v = angka(x) * (k || (m[6] && x === m[3]) ? 1000 : 1), jelas = /^(?:target|tp|tujuan|ke harga)/.test(m[1]); if (!(v > 0) || (!jelas && /^20[2-4]\d$/.test(x)) || (!jelas && v < 20 && !/\$/.test(m[0]))) continue; target.push(v); kasih(m[2] ? m.index + m[0].indexOf(m[2], m[1].length) + 4 : m.index, 'target', v); }
    for (const m of t.matchAll(RE_NAIK)) { if (KINERJA.test(t.slice(Math.max(0, m.index - 30), m.index)) || /\b(?:laba|pendapatan|turun|rugi)\b/.test(m[0])) continue; const v = Math.max(angka(m[1]), m[2] ? angka(m[2]) : 0); if (v > 0) { naik.push(v); kasih(m.index, 'naik', v); } }
    for (const m of t.matchAll(/\bnaik( sepuluh| dua puluh| lima puluh| seratus) persen\b/g)) { naik.push(KATA[m[1]]); kasih(m.index, 'naik', KATA[m[1]]); }
    for (const m of t.matchAll(/\b(\d{1,3})\s*(?:x lipat|kali lipat|bagger)/g)) { const v = (+m[1] - 1) * 100; if (v > 0) { naik.push(v); kasih(m.index, 'naik', v); } }
    const sebut = (re, bukan) => sebutan(re, t, bukan), klaim = [], W = waktu(t); for (const c of kode) { const m = (milik[c] ??= { target: [], naik: [], waktu: 0 }); if (!m.waktu && grup.length === 1) m.waktu = W; }
    if (sebut(/\b(?:akumulasi|dikumpulkan|diakumulasi|bandar(?: \w+)? masuk|asing(?: \w+)? masuk|net buy)\b/)) klaim.push('akumulasi'); if (sebut(/\b(?:breakout|break out|jebol resisten\w*|tembus resisten\w*)\b/, /\b(?:belum|tidak|gagal) $/)) klaim.push('breakout'); if (sebut(/\b(?:murah|undervalue\w*|salah harga|diskon(?! \d))\b/, /\b(?:tidak|belum|nggak|gak|bukan) $/)) klaim.push('valuasi'); if (sebut(/\b(?:fundamental\w*|usahanya bagus|perusahaan bagus)\b/)) klaim.push('fundamental'); if (sebut(/\b(?:laba|profit perusahaan|kinerja)\b.{0,20}\b(?:naik|tumbuh|melonjak|meroket|meningkat)\b/)) klaim.push('laba'); if (sebut(/\bdividen\b/)) klaim.push('dividen'); if (sebut(/\buptrend|tren naik|bullish\b/)) klaim.push('tren');
    // Ada angka sesudah kata target tetapi tidak terbaca: harus dikatakan, bukan didiamkan
    const buram = samar || (!target.length && !naik.length && /\b(?:target|tp)\b/.test(t));
    return { teks: T.trim(), kode, asing: asing.slice(0, 5), target, naik: naik.filter((x) => x < 1e5), waktu: W, milik, buram, tanda: TANDA.filter((x) => sebutan(x[2], T, x[5])).map(([k, w, , n, q]) => ({ k, w, n, q })), klaim };
  }
  // Seberapa sering harga tertinggi N hari ke depan mencapai kenaikan x%. h: {h,c}. Rentang yang tumpang tindih dihitung semua
  function riwayatNaik(h, x, n) { const N = h.c.length; let k = 0, m = 0; for (let i = 0; i + n < N; i++) { if (!(h.c[i] > 0)) continue; m++; let z = 0; for (let j = i + 1; j <= i + n; j++) if (h.h[j] > z) z = h.h[j]; if (z >= h.c[i] * (1 + x / 100)) k++; } return m >= 60 ? { n: m, kena: k, pct: (k / m) * 100 } : null; }
  const batasAra = (p) => (p <= 200 ? 35 : p <= 5000 ? 25 : 20);
  // Pemeriksaan sahamnya. o: {hist, berat: [kata berita berat], rp: usd}
  function periksa(u, s, o = {}) {
    const b = [], F = (x, d = 1) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }).format(x), tambah = (h, n, d, w = 1) => b.push({ h, n, d, w: h === 'awas' ? w : 0 }), harga = (x) => (s.mk === 'us' ? `US$${F(x, 2)}` : F(x, 0));
    const m = (u.milik && u.milik[s.s]) || { target: [], naik: [], waktu: 0 }, tg = m.target.filter((x) => x > s.p * 1.005), dariTarget = tg.length ? (Math.max(...tg) / s.p - 1) * 100 : 0, x = Math.max(dariTarget, ...m.naik, 0), n = m.waktu || 20, ara = s.jg && s.jg.l ? 10 : batasAra(s.p);
    if (!tg.length && m.target.length) tambah('netral', `Target ${harga(Math.max(...m.target))}`, `Tidak di atas harga saat ini, ${harga(s.p)}.`);
    if (x > 0) {
      const r = o.hist && riwayatNaik(o.hist, x, n), hrg = dariTarget >= x ? `Target ${harga(Math.max(...tg))}, +${F(x)}%` : `Klaim naik ${F(x)}%`, w = m.waktu ? `${n} hari bursa` : '20 hari bursa (jangka waktu tidak disebut)';
      if (s.mk === 'id' && n === 1 && x > ara + .5) tambah('awas', `${hrg} dalam 1 hari`, `Melebihi auto rejection atas (ARA) ${ara}% ${ara === 10 ? 'di papan pemantauan khusus' : 'untuk harga ini'}.`, 2);
      else if (x >= 900) tambah('awas', hrg, `Setara ${F(x / 100 + 1, 0)}x harga saat ini.`, 5);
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
    return { v: s.v, butir: b, klaim: u.klaim.map((k) => { const [h, d] = K[k](); return { n: NK[k], h, d }; }) };
  }
  // Tingkat risiko dari bahasa ajakan, kondisi saham, dan klaim yang tidak cocok dengan data. Status Hindari selalu tinggi.
  // buta: isi klaimnya tidak bisa dibandingkan dengan data. Bahasa pesan yang sudah berisiko tinggi tetap disebut tinggi
  const tingkat = (u, p) => { const n = u.tanda.reduce((a, x) => a + x.w, 0) + (p ? p.butir.reduce((a, x) => a + x.w, 0) + p.klaim.filter((x) => x.h === 'tolak').length : 0) + (u.asing.length && !u.kode.length ? 1 : 0); const k = n >= 5 || (p && p.v === 'hindari') ? 'tinggi' : u.buram || !u.kode.length ? 'buta' : n >= 1 ? 'sedang' : 'nihil'; return { n, k, u: ['nihil', 'sedang', 'buta', 'tinggi'].indexOf(k) }; };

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
  // pos: [{s, q: lembar sekarang, h: nilai jual bersih per lembar sekarang, w: perubahan harga 5 hari (%), tx: [{t, a, q, v}] sesudah tanggal awal, dv: [[tanggal, rupiah bersih per lembar]] sesudah tanggal awal}]
  // Semua lembar dalam satuan hari ini (sudah disesuaikan stock split). Nilai awal dihitung dari lembar yang dipegang di tanggal awal, jadi jual beli di tengah minggu tidak terbaca sebagai untung atau rugi
  function minggu(pos) {
    const baris = pos.map((x) => {
      const tx = x.tx || [], jum = (a, k) => tx.reduce((o, y) => o + (y.a === a ? y[k] : 0), 0), dari = (d) => Math.max(0, x.q - tx.reduce((o, y) => o + (y.t >= d ? (y.a === 'beli' ? y.q : -y.q) : 0), 0)); // lembar di akhir hari sebelum d
      const q0 = dari(''), awal = (q0 * x.h) / (1 + (x.w || 0) / 100), dv = (x.dv || []).reduce((o, [d, r]) => o + dari(d) * r, 0), dasar = awal + jum('beli', 'v'), u = x.q * x.h + jum('jual', 'v') + dv - dasar;
      return { s: x.s, u, p: dasar > 0 ? (u / dasar) * 100 : 0, dulu: dasar, baru: !q0, habis: !x.q };
    }).filter((x) => x.dulu > 0).sort((a, b) => b.u - a.u), dulu = baris.reduce((a, x) => a + x.dulu, 0), u = baris.reduce((a, x) => a + x.u, 0); return { baris, u, pct: dulu > 0 ? (u / dulu) * 100 : null };
  }
  return { ubah, faktor, posisi, urai, riwayatNaik, batasAra, periksa, tingkat, dividenNanti, kalender, minggu, FED };
})();
if (typeof module === 'object') module.exports = CEK;
