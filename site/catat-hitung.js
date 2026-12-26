/* Tempel transaksi: membaca baris teks bebas atau CSV menjadi catatan beli dan jual. Murni, tanpa layar dan tanpa simpanan.
   Yang meragukan ditandai, tidak pernah ditebak diam-diam. Hasil: q lembar, h sen (perseratus rupiah) */
const CATATH = (() => {
  const BELI = new Set(['beli', 'buy', 'bought', 'pembelian', 'b']), JUAL = new Set(['jual', 'sell', 'sold', 'penjualan', 's']), BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
  const dua = (n) => String(n).padStart(2, '0'), sah = (t) => /^20\d\d-\d\d-\d\d$/.test(t) && !Number.isNaN(Date.parse(t)) && new Date(Date.parse(t)).toISOString().slice(0, 10) === t, geser = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
  // "9.275", "9,275", "9275.50", "9,275.00", "1.234,5". Satu pemisah diikuti tepat tiga angka berarti ribuan
  function angka(t) {
    if (!/^\d[\d.,]*$/.test(t)) return null; t = t.replace(/[.,]+$/, ''); const a = t.lastIndexOf('.'), b = t.lastIndexOf(','); let des = -1;
    if (a >= 0 && b >= 0) des = Math.max(a, b); else { const p = Math.max(a, b), k = p >= 0 ? t[p] : ''; if (p >= 0 && t.split(k).length === 2 && t.length - p - 1 !== 3) des = p; }
    const utuh = (des < 0 ? t : t.slice(0, des)), pec = des < 0 ? '' : t.slice(des + 1); if (/[.,]/.test(utuh) && !/^\d{1,3}([.,]\d{3})+$/.test(utuh)) return null; if (/[.,]/.test(pec)) return null; const n = +`${utuh.replace(/[.,]/g, '')}.${pec || 0}`; return Number.isFinite(n) ? n : null;
  }
  function tanggal(s, kini) {
    const y4 = (y) => (y ? (+y < 100 ? 2000 + +y : +y) : null), jadi = (y, m, d) => { if (y) return `${y}-${dua(m)}-${dua(d)}`; const x = `${kini.slice(0, 4)}-${dua(m)}-${dua(d)}`; return x > kini ? `${+kini.slice(0, 4) - 1}${x.slice(4)}` : x; };
    for (const [r, f] of [[/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})(?:t[\d:.]+z?)?(?!\d)/i, (m) => jadi(+m[1], m[2], m[3])], [/\b(\d{1,2})[-/](\d{1,2})[-/](20\d\d|\d\d)(?!\d)/, (m) => jadi(y4(m[3]), m[2], m[1])], [/\b(\d{1,2})\.(\d{1,2})\.(20\d\d)(?!\d)/, (m) => jadi(+m[3], m[2], m[1])], [/\b(\d{1,2})[-\s]+(jan|feb|mar|apr|mei|may|jun|jul|agu|ags|agt|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?(?:[-\s,]+(20\d\d|\d\d)(?![\d.,]))?/i, (m) => jadi(y4(m[3]), BLN[m[2].toLowerCase()], m[1])], [/\b(\d{1,2})\/(\d{1,2})(?![\d/])/, (m) => jadi(null, m[2], m[1])], [/\bkemarin\b/i, () => geser(kini, -1)], [/\bhari ini\b/i, () => kini]]) {
      const m = r.exec(s); if (m) return { t: f(m), sisa: s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length) };
    }
    return { t: null, sisa: s };
  }
  /* o: { kode: Set kode BEI, hari: hari ini, bawaan: tanggal bila tidak tertulis, satuan: 'lot' | 'lembar' untuk jumlah tanpa satuan, harga(s): harga terakhir atau 0 } */
  // CSV berkoma: hanya bila komanya memisahkan kata, bukan ribuan. Isi di dalam tanda kutip tetap satu
  const csv = (t) => ((t.match(/[a-z"],|,[a-z"]/gi) || []).length < 2 || /[\t;]/.test(t) ? t : t.replace(/"([^"]*)"|,/g, (m, k) => (k == null ? '\t' : k)));
  function baris(asli, o) {
    const teks = csv(asli), T = tanggal(teks, o.hari), r = { teks: asli.trim(), a: null, s: null, t: T.t || o.bawaan, tanpaTgl: !T.t, q: null, h: null, kira: false, salah: null };
    let s = T.sisa.replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' '), satuan = null, jumlah = null, harga = null;
    s = s.replace(/([\d.,]*\d)\s*(lots?|lembar|lbr|shares?|saham)\b/i, (_, n, u) => { jumlah = angka(n); satuan = /^lot/i.test(u) ? 'lot' : 'lembar'; return ' '; });
    if (jumlah == null) s = s.replace(/\b(lots?|lembar|lbr|shares?|qty|jumlah|volume)\s*[:=]?\s*(\d[\d.,]*)/i, (_, u, n) => { jumlah = angka(n); satuan = /^lot/i.test(u) ? 'lot' : /^(lembar|lbr|share)/i.test(u) ? 'lembar' : null; return ' '; });
    s = s.replace(/(?:@|\b(?:harga|price|di|at)\s*[:=]?)\s*(?:rp\.?|idr)?\s*(\d[\d.,]*)/i, (_, n) => { harga = angka(n); return ' '; });
    const kata = s.split(/[\s;|\t"'()]+|,(?!\d)/).filter(Boolean), bebas = [];
    for (const k of kata) {
      const w = k.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''); if (!w) continue;
      if (!r.a && (BELI.has(w) || JUAL.has(w))) { r.a = BELI.has(w) ? 'beli' : 'jual'; continue; } // kata pertama adalah transaksinya, jadi "beli BELI 1 lot" tetap terbaca
      const c = w.toUpperCase().replace(/\.?JK$/, (x) => (x.startsWith('.') ? '' : x)); if (!r.s && /^[A-Z]{4}$/.test(c) && o.kode.has(c)) { r.s = c; continue; }
      const n = angka(k.replace(/^,*(rp\.?|idr)?/i, '')); if (n != null && n > 0) bebas.push(n);
    }
    // Angka tanpa keterangan: urutannya jumlah, harga, lalu total
    if (jumlah == null && harga == null) [jumlah, harga] = [bebas[0] ?? null, bebas[1] ?? null]; else if (jumlah == null) jumlah = bebas[0] ?? null; else if (harga == null) harga = bebas[0] ?? null;
    if (jumlah != null && satuan == null) { const tot = bebas.find((x) => x !== jumlah && x !== harga && x > harga), dekat = (x) => tot && harga && Math.abs(tot / (x * harga) - 1) < .02; if (dekat(jumlah * 100)) satuan = 'lot'; else if (dekat(jumlah)) satuan = 'lembar'; else { satuan = o.satuan; r.kira = true; } }
    r.q = jumlah == null ? null : Math.round(jumlah * (satuan === 'lot' ? 100 : 1)); r.h = harga == null ? null : Math.round(harga * 100);
    r.salah = !r.s ? 'Kode saham tidak dikenali' : !r.a ? 'Tulis beli atau jual' : !(r.q > 0) ? 'Jumlah tidak terbaca' : !(r.h > 0) ? 'Harga tidak terbaca' : !sah(r.t) || r.t > o.hari ? 'Tanggal tidak valid' : null;
    const p = r.s && o.harga ? o.harga(r.s) : 0; r.jauh = !r.salah && p > 0 && (r.h / 100 / p > 5 || r.h / 100 / p < .2); return r;
  }
  // Baris judul CSV dilewati. Judul yang menyebut lot atau lembar menentukan satuannya
  function baca(teks, o) {
    let satuan = o.satuan; const l = String(teks).split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 500), hasil = [];
    for (const [i, x] of l.entries()) { if (!/\d/.test(x) && i === 0 && l.length > 1) { if (!o.paksa) satuan = /\blots?\b/i.test(x) ? 'lot' : /\b(shares?|lembar|saham)\b/i.test(x) ? 'lembar' : satuan; continue; } hasil.push(baris(x, { ...o, satuan })); }
    return { l: hasil, satuan, kira: hasil.some((x) => x.kira) };
  }
  return { baca, angka, tanggal };
})();
if (typeof module === 'object') module.exports = CATATH;
