/* Hitungan Latihan, Kebiasaan, dan Jeda. Tanpa layar dan tanpa jaringan, supaya bisa diuji. Angka uang dalam rupiah. */
'use strict';
const BL = { MODAL: 1e7, LIHAT: 120, MAJU: 20, JAUH: { dekat: 1, sedang: 2, jauh: 3 }, RISIKO: [1e5, 25e4, 5e5], PORSI: .4, B: .0015, S: .0025 };
const tengahL = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; }, rataL = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const atrL = (d, i, n = 14) => { let s = 0; for (let j = i - n + 1; j <= i; j++) s += Math.max(d.h[j] - d.l[j], Math.abs(d.h[j] - d.c[j - 1]), Math.abs(d.l[j] - d.c[j - 1])); return s / n; };
/* Layak jadi soal: HANYA melihat hari i dan sebelumnya. Satu-satunya syarat masa depan: datanya ada. */
function layakSoal(d, i) { if (i < BL.LIHAT || i > d.c.length - 1 - 60) return false; if (d.c[i] / d.q < 200) return false; const v = []; let kosong = 0; for (let j = i - 59; j <= i; j++) { v.push((d.vol[j] * d.c[j]) / d.q); if (!d.vol[j]) kosong++; } return kosong <= 3 && tengahL(v) >= 2e9 && atrL(d, i) / d.c[i] >= .008; }
/* Satu soal untuk lapis waktu [t0,t1). acak: () => 0..1. null = coba saham lain. */
function pilihHari(d, t0, t1, acak = Math.random) { const l = []; for (let i = BL.LIHAT; i < d.c.length - 60; i++) if (d.t[i] >= t0 && d.t[i] < t1 && layakSoal(d, i)) l.push(i); return l.length ? l[Math.floor(acak() * l.length)] : null; }
/* Hasil satu pembelian. Beli di pembukaan besoknya, jual di pembukaan sesudah ditutup di bawah batas, atau di penutupan hari ke-20. */
function nasibSoal(d, i, jauh, risiko) {
  const k = BL.JAUH[jauh], A = atrL(d, i), cut = d.c[i] - k * A, jarak = (k * A) / d.c[i] + BL.B + BL.S, beli = Math.min(risiko / jarak, BL.PORSI * BL.MODAL), b = d.o[i + 1]; let j, e, kena = 0;
  for (j = 1; j <= BL.MAJU; j++) if (d.c[i + j] < cut) { kena = j; e = d.o[i + j + 1]; break; } if (!kena) e = d.c[i + BL.MAJU];
  const uang = Math.round((beli * (e * (1 - BL.S) - b * (1 + BL.B))) / b); return { uang, beli: Math.round(beli), rencana: Math.round(beli * jarak), dibatasi: beli < risiko / jarak - 1, jarak: (k * A) / d.c[i], cut, kena, loncat: kena > 0 && uang < -1.5 * beli * jarak };
}
/* jawab: [{a:'beli'|'lewat', u:uang nyata (0 bila lewat), p:uang bila pilihan sendiri tapi risiko 100rb, b:uang baku (sedang, 100rb)}] */
function rekap(l, acak = Math.random) {
  const n = l.length, m = l.filter((x) => x.a === 'beli'), k = m.length, semua = rataL(l.map((x) => x.b)); if (!n) return null;
  const o = { n, k, hasil: m.reduce((a, x) => a + x.u, 0), asal: l.reduce((a, x) => a + x.b, 0), pilih: k ? rataL(m.map((x) => x.b)) - semua : 0, batas: k ? rataL(m.map((x) => x.p - x.b)) : 0, ukuran: m.reduce((a, x) => a + x.u - x.p, 0), terburuk: Math.min(0, ...m.map((x) => x.u)), nyata: null };
  if (n >= 50 && k >= 15 && n - k >= 15) { const b = l.map((x) => x.b); let jauh = 0; for (let z = 0; z < 2000; z++) { for (let i = 0; i < k; i++) { const j = i + Math.floor(acak() * (n - i)), t = b[i]; b[i] = b[j]; b[j] = t; } let s = 0; for (let i = 0; i < k; i++) s += b[i]; if (Math.abs(s / k - semua) >= Math.abs(o.pilih) - 1e-9) jauh++; } o.nyata = jauh / 2000 < .05; } return o;
}
/* tx baru: beli {p,cut,t1,tot,rs,ps,w,at}, jual {p}. rs: rugi seluruh posisi bila kena batas, ps: nilai posisi, tot: isi dompet. */
function perjalanan(tx) { const buka = {}, o = []; for (const t of [...tx].sort((a, b) => a.t - b.t)) { if (t.a === 'beli') { const x = (buka[t.s] ||= { s: t.s, mulai: t.t, q: 0, modal: 0, cut: 0, t1: 0, batas: [] }); x.q += t.q; x.modal += t.v; if (t.cut) { x.cut = Math.max(x.cut, t.cut); x.batas.push([t.t, x.cut]); } if (t.t1) x.t1 = t.t1; } else if (buka[t.s]) { const x = buka[t.s]; delete buka[t.s]; o.push({ ...x, selesai: t.t, g: t.g, jual: t.p, pas: Math.abs(t.q - x.q) < 1 }); } } return { tutup: o, buka: Object.values(buka) }; }
/* harga: kode -> {t:[hari epoch], c:[penutupan rupiah]}. Sudah disesuaikan pemecahan. */
const hariWIB = (ms) => Math.floor((ms + 7 * 36e5) / 864e5);
function kenaBatas(x, h) { if (!h || !x.batas.length) return null; for (let i = 0; i < h.t.length; i++) { if (h.t[i] < hariWIB(x.mulai) || (x.selesai && h.t[i] > hariWIB(x.selesai))) continue; const b = x.batas.filter((y) => hariWIB(y[0]) <= h.t[i]).at(-1); if (b && h.c[i] < b[1]) return i; } return -1; }
function rapor(tx, harga, kini = Date.now()) {
  const { tutup, buka } = perjalanan(tx), beli = tx.filter((t) => t.a === 'beli'), dg = beli.filter((t) => t.tot > 0), R = {}, butir = (k, n, d, min, ganggu) => (R[k] = { n, d, siap: d >= min, ganggu: d >= min && ganggu });
  let patuh = 0, uji = 0, panik = 0; for (const x of [...tutup, ...buka]) { const h = harga[x.s], i = kenaBatas(x, h); if (i == null) continue; if (i < 0) { if (x.selesai && x.g < 0) panik++; continue; } const akhir = x.selesai ? hariWIB(x.selesai) : h.t.at(-1), lewat = h.t.filter((t) => t > h.t[i] && t <= akhir).length; if (!x.selesai && lewat <= 2) continue; uji++; if (x.selesai && lewat <= 2) patuh++; }
  butir('patuh', patuh, uji, 3, patuh / uji < .8); R.panik = { n: panik, siap: panik >= 3, ganggu: panik >= 3 };
  const un = tutup.filter((x) => x.g > 0 && x.t1 && x.jual && x.pas), cepat = un.filter((x) => { const b = x.modal / x.q / (1 + BL.B); return x.t1 > b && (x.jual - b) / (x.t1 - b) < .5; }).length; butir('cepat', cepat, un.length, 5, cepat / un.length >= .6);
  const besar = dg.filter((t) => t.rs / t.tot > .02 || t.ps / t.tot > .4).length; butir('besar', besar, dg.length, 5, besar >= 2 && besar / dg.length >= .3);
  const loncat = dg.filter((t) => t.w >= Math.max(10, 3 * (t.at || 0))).length; butir('loncat', loncat, dg.length, 5, loncat >= 2 && loncat / dg.length >= .3);
  const bln = tx.filter((t) => kini - t.t < 28 * 864e5), biaya = bln.reduce((a, t) => a + (t.a === 'beli' ? (t.v * BL.B) / (1 + BL.B) : (t.v * BL.S) / (1 - BL.S)), 0), tot = dg.length ? [...dg].sort((a, b) => b.t - a.t)[0].tot : 0; R.sering = { n: bln.length, biaya: Math.round(biaya), siap: beli.length >= 5 && tot > 0, ganggu: beli.length >= 5 && tot > 0 && biaya / tot > .01 };
  return R;
}
/* Jeda. a: {p, hi, at(%), d(%), w(%), tot, rs, ps, punya, rata, satu:rugi seluruh posisi tanpa beli baru, kini, tx, s} */
function jeda(a) {
  const o = [], hr = 864e5, jual = a.tx.filter((t) => t.a === 'jual'), rugiBaru = jual.find((t) => t.g < 0 && a.kini - t.t < hr), sama = jual.find((t) => t.s === a.s && a.kini - t.t < 7 * hr), hariIni = a.tx.filter((t) => t.a === 'beli' && hariWIB(t.t) === hariWIB(a.kini)).length;
  if (a.rs > .02 * a.tot) o.push('rugi'); else if (a.ps > .4 * a.tot) o.push('porsi'); if (a.punya && a.p < a.rata * .97) o.push('tambah'); if (a.d >= Math.max(5, 2 * a.at) || a.w >= Math.max(10, 3 * a.at)) o.push('loncat'); else if (a.p > a.hi * (1 + a.at / 100)) o.push('mahal'); if (rugiBaru) o.push('balas'); else if (sama) o.push('ulang'); else if (hariIni >= 3) o.push('ramai'); return o.slice(0, 2);
}
if (typeof module === 'object') module.exports = { BL, atrL, layakSoal, pilihHari, nasibSoal, rekap, perjalanan, kenaBatas, rapor, jeda };
