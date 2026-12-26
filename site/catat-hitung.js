/* Tempel transaksi: membaca baris teks bebas atau CSV menjadi catatan beli dan jual. Murni, tanpa layar dan tanpa simpanan.
   Yang meragukan ditandai, tidak pernah ditebak diam-diam. Hasil: q lembar, h sen (perseratus rupiah) */
const CATATH = (() => {
  const BELI = new Set(['beli', 'dibeli', 'buy', 'bought', 'pembelian', 'b']), JUAL = new Set(['jual', 'dijual', 'sell', 'sold', 'penjualan', 's']), BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 }, NB = '(jan(?:uari|uary)?|feb(?:ruari|ruary)?|mar(?:et|ch)?|apr(?:il)?|mei|may|jun[ie]?|jul[iy]?|agu(?:stus)?|ags|agt|aug(?:ust)?|sep(?:t(?:ember)?)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|des(?:ember)?|dec(?:ember)?)'; // nama bulan utuh, supaya 10 MARK bukan 10 Maret
  const dua = (n) => String(n).padStart(2, '0'), sah = (t) => /^20\d\d-\d\d-\d\d$/.test(t) && !Number.isNaN(Date.parse(t)) && new Date(Date.parse(t)).toISOString().slice(0, 10) === t, geser = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
  // "9.275", "9,275", "9275.50", "9,275.00", "1.234,5". Satu pemisah diikuti tepat tiga angka berarti ribuan
  function angka(t) {
    if (!/^\d[\d.,]*$/.test(t)) return null; t = t.replace(/[.,]+$/, ''); const a = t.lastIndexOf('.'), b = t.lastIndexOf(','); let des = -1;
    if (a >= 0 && b >= 0) des = Math.max(a, b); else { const p = Math.max(a, b), k = p >= 0 ? t[p] : ''; if (p >= 0 && t.split(k).length === 2 && t.length - p - 1 !== 3) des = p; }
    const utuh = (des < 0 ? t : t.slice(0, des)), pec = des < 0 ? '' : t.slice(des + 1); if (/[.,]/.test(utuh) && !/^\d{1,3}([.,]\d{3})+$/.test(utuh)) return null; if (/[.,]/.test(pec)) return null; const n = +`${utuh.replace(/[.,]/g, '')}.${pec || 0}`; return Number.isFinite(n) ? n : null;
  }
  function tanggal(s, kini) {
    const y4 = (y) => (y ? (+y < 100 ? 2000 + +y : +y) : null), jadi = (y, m, d) => { if (y) return `${y}-${dua(m)}-${dua(d)}`; const x = `${kini.slice(0, 4)}-${dua(m)}-${dua(d)}`; return x > kini ? `${+kini.slice(0, 4) - 1}${x.slice(4)}` : x; };
    for (const [r, f] of [[/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?:t[\d:.]+z?)?(?!\d)/i, (m) => jadi(+m[1], m[2], m[3])], [/\b(\d{1,2})[-/](\d{1,2})[-/](20\d\d|\d\d)(?!\d)/, (m) => jadi(y4(m[3]), m[2], m[1])], [/\b(\d{1,2})\.(\d{1,2})\.(20\d\d)(?!\d)/, (m) => jadi(+m[3], m[2], m[1])], [/^\s*(20\d\d)(0[1-9]|1[0-2])([0-3]\d)\b/, (m) => jadi(+m[1], +m[2], +m[3])], [new RegExp(`\\b(\\d{1,2})[-\\s]+${NB}\\b\\.?(?:[-\\s,]+(20\\d\\d|\\d\\d)(?![\\d.,]|\\s*(?:lot|lembar|lbr|share)))?`, 'i'), (m) => jadi(y4(m[3]), BLN[m[2].slice(0, 3).toLowerCase()], m[1])], [new RegExp(`\\b${NB}\\.?\\s+(\\d{1,2}),?\\s+(20\\d\\d)\\b`, 'i'), (m) => jadi(+m[3], BLN[m[1].slice(0, 3).toLowerCase()], m[2])], [/\b(\d{1,2})\/(\d{1,2})(?![\d/])/, (m) => jadi(null, m[2], m[1])], [/\bkemarin\b/i, () => geser(kini, -1)], [/\bhari ini\b/i, () => kini]]) {
      const m = r.exec(s); if (m) return { t: f(m), sisa: s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length) };
    }
    return { t: null, sisa: s };
  }
  /* o: { kode: Set kode BEI, hari: hari ini, bawaan: tanggal bila tidak tertulis, satuan: 'lot' | 'lembar' untuk jumlah tanpa satuan, harga(s): harga terakhir atau 0 } */
  // CSV berkoma: hanya bila komanya memisahkan kata, bukan ribuan. Isi di dalam tanda kutip tetap satu
  const csv = (t) => ((t.match(/[a-z"],|,[a-z"]/gi) || []).length < 2 || /[\t;]/.test(t) ? t : t.replace(/"([^"]*)"|,/g, (m, k) => (k == null ? '\t' : k)));
  // Order yang tidak terjadi, atau yang baru direncanakan
  const JADI = /\b(?:done|match(?:ed)?|filled|executed)\b/i, PRA = /\b(?:not|belum|tidak|gak|nggak|un)[\s-]*(?:done|match(?:ed)?|filled|executed)\b/i, GAGAL = /\b(?:reject(?:ed)?|cancel(?:l?ed)?|batal|dibatalkan|ditolak|pending|queued?|antre|antri|withdrawn?|withdraw|expired|kadaluarsa|amend(?:ed)?|gagal|failed|void|draft|placed|dihapus|deleted|declined|inactive|suspended|waiting|menunggu|antrean|sent|in process|(?:belum|tidak) ter(?:isi|jadi)|(?:gak|ga|nggak|enggak|tidak|belum) jadi|(?:rencana|target)\s+(?:beli|jual|buy|sell))\b|\bnew\s*$/i;
  // Kata status yang membuat baris bukan transaksi jadi, atau null. "Open" dan "partial" hanya dihitung bila tidak ada keterangan jadi
  const SEBAGIAN = /\bpartial(?:ly)?\b|\bsebagian\b|\b(?:done|match(?:ed)?|filled|executed) ?:? ?0(?![\d:.,])|\b0 ?%? ?(?:done|match(?:ed)?|filled|executed)\b/i, dariN = (t) => { const m = /\b(?:done|match(?:ed)?|filled|executed)\s*:?\s*(\d+)\s*(?:\/|dari|of)\s*(\d+)(?![\/\d])/i.exec(t); return m && +m[1] !== +m[2] ? m : null; };
  const batal = (t) => { const m = PRA.exec(t) || GAGAL.exec(t) || SEBAGIAN.exec(t) || dariN(t) || /\bopen\b.*\b(?:done|matched|filled) ?\d+(?![\d:.])/i.exec(t); if (m) return m[0].trim().toLowerCase(); if (JADI.test(t)) return null; const p = /\bpartial(?:ly)?\b|\bopen\b(?! (?:market|price))/i.exec(t.replace(/\bdi open\b/gi, ' ')); return p ? p[0].toLowerCase() : null; };
  /* Kode dan aksi dicari dulu di seluruh baris. Kode yang ditulis huruf besar didahulukan, supaya "Bank Rakyat Indonesia BBRI" bukan BANK. "Beli" juga kode saham: dianggap aksi, kecuali ada aksi lain dan ditulis huruf besar */
  function kenali(s, o) {
    const w = s.split(/[\s;|\t"'(),:]+/).map((x) => x.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').replace(/\.?JK$/i, (x) => (x[0] === '.' ? '' : x))).filter(Boolean), aksi = w.map((x, i) => [x, i, BELI.has(x.toLowerCase()) ? 'beli' : JUAL.has(x.toLowerCase()) ? 'jual' : null]).filter((x) => x[2]), panjang = aksi.filter((x) => x[0].length > 1), A = panjang.length ? panjang : aksi;
    const lain = A.filter((x) => x[0] !== 'BELI'), sbgKode = lain.length ? A.find((x) => x[0] === 'BELI' && o.kode.has('BELI')) : null, AK = new Set(A.filter((x) => x !== sbgKode).map((x) => x[2])), pakai = new Set(A.filter((x) => x !== sbgKode).map((x) => x[1]));
    const K = w.filter((x, i) => !pakai.has(i) && /^[A-Za-z]{4}$/.test(x) && o.kode.has(x.toUpperCase())), besar = [...new Set(K.filter((x) => x === x.toUpperCase()))], semua = [...new Set(K.map((x) => x.toUpperCase()))], kd = besar.length ? besar : semua;
    return { a: [...AK][0] || null, s: kd[0] || null, banyakS: besar.length > 1 || (!besar.length && semua.length > 1), banyakA: AK.size > 1 };
  }
  function baris(asli, o) {
    const teks = csv(asli), T = tanggal(teks, o.hari), kn = kenali(T.sisa, o), r = { teks: asli.trim(), a: kn.a, s: kn.s, t: T.t || o.bawaan, tanpaTgl: !T.t, q: null, h: null, kira: false, salah: null };
    const Q = [...T.sisa.matchAll(/([\d.,]*\d)\s*(lots?|lembar|lbr|shares?)\b/gi)].map((m) => [angka(m[1]), /^lot/i.test(m[2])]), setara = Q.length === 2 && Q[0][1] !== Q[1][1] && (Q[0][1] ? Q[0][0] * 100 === Q[1][0] : Q[1][0] * 100 === Q[0][0]), banyakQ = Q.length > 1 && !setara; // "10 lot (1.000 lembar)" satu jumlah
    let s = (setara ? T.sisa.replace(/[\d.,]*\d\s*(?:lembar|lbr|shares?)\b/i, ' ') : T.sisa).replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' '), satuan = null, jumlah = null, harga = null;
    s = s.replace(/([\d.,]*\d)\s*(lots?|lembar|lbr|shares?|saham)\b/i, (_, n, u) => { jumlah = angka(n); satuan = /^lot/i.test(u) ? 'lot' : 'lembar'; return ' '; });
    if (jumlah == null) s = s.replace(/\b(lots?|lembar|lbr|shares?|qty|jumlah|volume)\s*[:=]?\s*(\d[\d.,]*)/i, (_, u, n) => { jumlah = angka(n); satuan = /^lot/i.test(u) ? 'lot' : /^(lembar|lbr|share)/i.test(u) ? 'lembar' : null; return ' '; });
    s = s.replace(/(?:@|\b(?:harga|price|di|at)\s*[:=]?)\s*(?:rp\.?|idr)?\s*(\d[\d.,]*)/i, (_, n) => { harga = angka(n); return ' '; });
    const kata = s.split(/[\s;|\t"'()]+|,(?!\d)/).filter(Boolean), bebas = [];
    for (const k of kata) {
      const n = angka(k.replace(/^,*(rp\.?|idr)?/i, '')); if (n != null && n > 0) bebas.push(n);
    }
    // Angka tanpa keterangan: urutannya jumlah, harga, lalu total
    const p = r.s && o.harga ? o.harga(r.s) : 0, dekatP = (x) => Math.abs(Math.log(x / p)), tukar = jumlah == null && harga == null && p > 0 && bebas.length > 1 && dekatP(bebas[0]) < dekatP(bebas[1]);
    if (jumlah == null && harga == null) [jumlah, harga] = [bebas[0] ?? null, bebas[1] ?? null]; else if (jumlah == null) jumlah = bebas[0] ?? null; else if (harga == null) harga = bebas[0] ?? null;
    if (jumlah != null && satuan == null) { const tot = bebas.find((x) => x !== jumlah && x !== harga && x > harga), dekat = (x) => tot && harga && Math.abs(tot / (x * harga) - 1) < .02; if (dekat(jumlah * 100)) satuan = 'lot'; else if (dekat(jumlah)) satuan = 'lembar'; else { satuan = o.satuan; r.kira = true; } }
    r.q = jumlah == null ? null : Math.round(jumlah * (satuan === 'lot' ? 100 : 1)); r.h = harga == null ? null : Math.round(harga * 100);
    r.salah = batal(teks) ? `Statusnya "${batal(teks)}", bukan transaksi jadi` : kn.banyakS ? 'Lebih dari satu kode saham' : kn.banyakA || banyakQ ? 'Lebih dari satu transaksi, pisahkan barisnya' : !r.s ? 'Kode saham tidak dikenali' : !r.a ? 'Tulis beli atau jual' : !(r.q > 0) ? 'Jumlah tidak terbaca' : !(r.h > 0) ? 'Harga tidak terbaca' : tukar ? 'Urutan jumlah dan harga tidak jelas, tulis lot atau lembar' : !sah(r.t) || r.t > o.hari ? 'Tanggal tidak valid' : null;
    const H = r.h / 100; r.jauh = !r.salah && p > 0 && (H / p > 5 || H / p < .2);
    // Angka lain yang besarnya seperti harga: nomor order, fee, atau saldo
    const lain = r.salah ? null : bebas.find((x) => x !== harga && x !== jumlah && x / H < 3 && x / H > .33 && Math.abs(x / (H * r.q) - 1) > .02); r.lain = lain ?? null; return r;
  }
  /* Tabel dengan judul kolom: arti tiap angka dibaca dari judulnya, jadi urutan kolom bebas. Kolom yang jadi (done, matched) didahulukan daripada yang dipesan */
  const DN = '(?:done|match(?:ed)?|filled|executed)', JUDUL = [
    ['t', /^(tanggal|tgl|date|trade date|transaction date|tanggal transaksi)$/], ['s', /^(kode|kode saham|kode efek|stock code|symbol|simbol|code|ticker|saham|stock|efek|emiten|instrument)$/], ['a', /^(aksi|side|tipe|type|jenis|transaksi|buy\/sell|b\/s|beli\/jual|action|jenis transaksi|order type)$/],
    ['hj', new RegExp(`^(?:${DN}) price$`)], ['av', /^(avg|average) price$|^harga rata-rata$/], ['h', /^(harga|price|harga satuan|order price|harga order)$/], ['lotj', new RegExp(`^${DN} lots?$|^lots? ${DN}$`)], ['qj', new RegExp(`^${DN} (?:qty|quantity|volume|vol|shares?)$|^(?:qty|quantity|volume) ${DN}$`)],
    ['lot', /^(lots?|lot\(s\)|(?:qty|jumlah|volume|order) \(?lots?\)?)$/], ['lembar', /^(shares?|lembar|lembar saham|jumlah saham|(?:qty|jumlah|volume|order) \(?(?:shares?|lembar)\)?)$/], ['q', /^(qty|quantity|jumlah|volume|vol|order qty)$/], ['n', /^(amount|nilai|value|total|gross amount|net amount|nilai transaksi|total nilai|trade value|gross)$/]];
  const belah = (x) => { const d = x.includes('\t') ? '\t' : x.includes(';') ? ';' : x.includes('|') ? '|' : ',', o = []; let a = '', k = false; for (const c of x) { if (c === '"') k = !k; else if (c === d && !k) { o.push(a.trim()); a = ''; } else a += c; } o.push(a.trim()); while (o.length && !o.at(-1)) o.pop(); return o; };
  function kolom(x) { if (/\d/.test(x)) return null; const l = belah(x), k = {}; l.forEach((y, i) => { const w = y.toLowerCase().replace(/[\s_]+/g, ' ').replace(/\s*\((?:rp\.?|idr|rupiah)\)$/, '').trim(), g = JUDUL.find((j) => j[1].test(w)); if (g) (k[g[0]] ??= []).push(i); }); return k.s && (k.h || k.hj || k.av) && (k.lot || k.lotj || k.lembar || k.q || k.qj) ? { k, n: l.length } : null; }
  const tanpaTanda = (x) => angka(String(x || '').replace(/^\((.*)\)$/, '$1').replace(/^[-−+]?\s*(?:rp\.?|idr)?\s*[-−]?/i, '').replace(/\s*(?:lots?|lembar|shares?)$/i, ''));
  function barisTabel(asli, o, J) {
    const c = belah(asli), { k } = J, isi = (n) => (k[n] || []).map((i) => c[i] || ''), satu = (n) => isi(n).find(Boolean) || '', r = { teks: asli.trim(), a: null, s: null, t: o.bawaan, tanpaTgl: true, q: null, h: null, kira: false, salah: null, jauh: false, lain: null };
    const T = tanggal(satu('t'), o.hari); if (T.t) { r.t = T.t; r.tanpaTgl = false; }
    r.s = isi('s').map((x) => x.replace(/\.JK$/i, '').toUpperCase()).find((x) => o.kode.has(x)) || kenali(isi('s').join(' '), { kode: o.kode }).s; for (const x of isi('a')) { const w = x.toLowerCase(); r.a ??= BELI.has(w) ? 'beli' : JUAL.has(w) ? 'jual' : kenali(x, { kode: new Set() }).a; }
    const h0 = tanpaTanda(satu('hj') || satu('h')), av = satu('hj') ? null : tanpaTanda(satu('av')), duaHarga = h0 > 0 && av > 0 && h0 !== av, harga = h0 || av, adaJadi = k.lotj || k.qj, lot = tanpaTanda(satu(k.lotj ? 'lotj' : 'lot')), lembar = k.lotj || k.qj ? null : tanpaTanda(satu('lembar')), q = k.qj ? tanpaTanda(satu('qj')) : tanpaTanda(satu('q')), tot = tanpaTanda(satu('n')), cocok = (x) => tot > 0 && harga > 0 && Math.abs(tot / (x * harga) - 1) < .02;
    let bentrok = false; if (k.lotj || (k.lot && !k.qj)) { r.q = lot == null ? null : Math.round(lot * 100); bentrok = lembar > 0 && lembar !== r.q; } else if (k.lembar && !k.qj) r.q = lembar == null ? null : Math.round(lembar); else if (q != null) { if (cocok(q) || (k.qj && k.lot && q > lot && q <= lot * 100)) /* dipesan dalam lot, yang jadi dalam lembar */ r.q = Math.round(q); else if (cocok(q * 100)) r.q = Math.round(q * 100); else { r.q = Math.round(q * (o.satuan === 'lot' ? 100 : 1)); r.kira = true; } }
    r.h = harga == null ? null : Math.round(harga * 100); const st = batal(adaJadi ? asli.replace(/\b(?:partial(?:ly)?|open)\b/gi, ' ') : asli), beda = !bentrok && tot > 0 && r.q > 0 && harga > 0 && !r.kira && Math.abs(tot / (r.q * harga) - 1) > .05, P = r.s && o.harga ? o.harga(r.s) : 0;
    r.salah = satu('t') && !T.t ? 'Tanggal tidak terbaca' : c.length > J.n ? 'Jumlah kolomnya tidak sama dengan judul' : st ? `Statusnya "${st}", bukan transaksi jadi` : adaJadi && r.q === 0 ? 'Belum ada yang jadi' : !r.s ? 'Kode saham tidak dikenali' : !r.a ? 'Tulis beli atau jual' : !(r.q > 0) ? 'Jumlah tidak terbaca' : bentrok ? 'Jumlah lot dan lembar tidak cocok' : !(r.h > 0) ? 'Harga tidak terbaca' : duaHarga ? 'Price dan average price berbeda, sisakan harga transaksinya' : beda || (r.kira && tot > 0) ? 'Nilai tidak cocok dengan jumlah kali harga' : !sah(r.t) || r.t > o.hari ? 'Tanggal tidak valid' : null;
    r.jauh = !r.salah && P > 0 && (harga / P > 5 || harga / P < .2); return r;
  }
  /* Judul boleh di baris mana pun, juga berulang di tiap halaman. Judul yang tidak lengkap hanya menentukan satuannya. judul: baris judul yang dipakai tiap hasil, supaya sisa yang belum tersimpan tetap terbaca sama */
  function baca(teks, o) {
    let satuan = o.satuan, J = null, judul = null, asing = false; const l = String(teks).split(/\r?\n/).filter((x) => x.trim()).slice(0, 500), hasil = [], punyaJudul = l.findIndex((x) => kolom(x));
    for (const [i, x] of l.entries()) {
      const k = kolom(x); if (k) { J = k; judul = x; continue; } if (!/\d/.test(x) && l.length > 1 && (i === 0 || i < punyaJudul)) { const y = x.replace(/\b(?:kode|nama)\s+saham\b/gi, ' '); if (!o.paksa) satuan = /\blots?\b/i.test(y) ? 'lot' : /\b(shares?|lembar|jumlah saham)\b/i.test(y) ? 'lembar' : satuan; asing = belah(x).length > 3; continue; }
      const r = J ? barisTabel(x, { ...o, satuan }, J) : baris(x, { ...o, satuan }); if (asing && !J && r.kira && !r.salah) r.salah = 'Judul kolomnya tidak dikenali. Tulis lot atau lembar'; r.judul = judul; hasil.push(r);
    }
    return { l: hasil, satuan, kira: hasil.some((x) => x.kira) };
  }
  return { baca, angka, tanggal };
})();
if (typeof module === 'object') module.exports = CATATH;
