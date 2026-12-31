/* Aturan pengingat. Dipakai bersama oleh halaman dan pekerja latar (sw.js), jadi tidak menyentuh layar. */
'use strict';
const INGAT = (() => {
  const F = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }), n = (x) => F.format(x);
  // Saham dipecah sesudah pengingat dibuat: harga yang ditunggu ikut dibagi
  const kali = (s, t) => (s.pecah || []).reduce((a, [d, k]) => (d <= s.day && Date.parse(d) > t && k > 0 ? a * k : a), 1);
  const harga = (a, s) => a.h / kali(s, a.at || 0);
  const kena = (a, s) => !!s && !s.old && (a.j === 'turun' ? s.p <= harga(a, s) : s.p >= harga(a, s));
  // d: {alarm:[{id,s,j,h,at,kena}], milik:[{s,cut,t1,at,r}], pantau:[kode]} -> yang sedang berlaku. r: posisi riil, tanpa target dan tanpa menyebut rupiah atau lot karena tampil di layar kunci
  const cek = (d, stocks) => {
    const by = Object.fromEntries(stocks.map((s) => [s.s, s])), o = [];
    for (const a of d.alarm || []) { const s = by[a.s]; if (a.kena || !kena(a, s)) continue; o.push({ id: 'a:' + a.id, s: a.s, p: s.p, judul: `${a.s} ${a.j === 'turun' ? 'turun' : 'naik'} ke ${n(s.p)}`, isi: `Alert di ${n(harga(a, s))} terpicu.` }); }
    for (const x of d.milik || []) { const s = by[x.s]; if (!s || s.old) continue; const k = kali(s, x.at || 0), dv = (s.dv || []).reduce((a, [d, r]) => (d <= s.day && Date.parse(d) > (x.at || 0) ? a + r : a), 0), cut = x.cut / k - dv, t1 = x.t1 / k - dv; // harga turun sebesar dividen di ex-date, jadi batasnya ikut turun
      if (x.r) { if (s.p < cut) o.push({ id: `R:${x.s}:${n(cut)}`, s: x.s, p: s.p, judul: `${x.s} ${n(s.p)}, di bawah stop loss ${n(cut)}`, isi: s.sb ? 'Posisi riil. Cek closing dan ex-date sebelum exit, dividen terbaru belum tercatat.' : 'Posisi riil. Cek closing, exit lewat aplikasi sekuritas.' }); continue; }
      if (s.p < cut) o.push({ id: `r:${x.s}:${n(cut)}`, s: x.s, p: s.p, judul: `${x.s} menembus stop loss`, isi: `Last ${n(s.p)}, stop loss ${n(cut)}.${s.sb ? ' Cek ex-date, dividen terbaru belum tercatat.' : ''}` });
      else if (s.p >= t1) o.push({ id: `t:${x.s}:${n(t1)}`, s: x.s, p: s.p, judul: `${x.s} mencapai target`, isi: `Last ${n(s.p)}, target ${n(t1)}.` }); }
    const punya = new Set((d.milik || []).filter((x) => !x.r).map((x) => x.s));
    for (const c of d.pantau || []) { const s = by[c]; if (s && !s.old && !punya.has(c) && s.v === 'menarik') o.push({ id: 'p:' + c, s: c, p: s.p, judul: `${c} lolos kriteria entry`, isi: `Last ${n(s.p)}, di area entry. Risiko rugi tetap ada.` }); }
    return o;
  };
  // sudah: {id: waktu}. Yang tidak berlaku lagi dilupakan, supaya bisa mengingatkan lagi lain kali.
  const baru = (kini, sudah) => { const s = {}; for (const x of kini) s[x.id] = (sudah || {})[x.id] || Date.now(); for (const id in sudah || {}) if (/^[kv]:/.test(id) && Date.now() - sudah[id] < 30 * 864e5) s[id] ??= sudah[id]; /* alert teknikal dan volume spike terikat pada satu tanggal, jadi tidak pernah diulang */ return { baru: kini.filter((x) => !(sudah || {})[x.id]), sudah: s }; };
  return { cek, kena, harga, baru, kali };
})();
if (typeof module !== 'undefined') module.exports = INGAT;
