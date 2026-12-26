/* Daily Brief: hitungan tanpa layar dan tanpa jaringan, supaya bisa diuji. Isinya aturan dan data sendiri, bukan teks buatan AI. */
'use strict';
const BRIEFH = (() => {
  const ada = Number.isFinite;
  /* Potret status per saham tiap closing. P: { kini: {h, s}, lalu: {h, s} } atau null, h: tanggal data, s: { KODE: [putusan, kode Report Card] }.
     Closing yang sama memperbarui potretnya; closing baru menggeser yang lama menjadi pembanding */
  const potret = (P, h, s) => (!P || !P.kini || P.kini.h > h ? { kini: { h, s }, lalu: null } : P.kini.h === h ? { ...P, kini: { h, s } } : { kini: { h, s }, lalu: P.kini });
  /* Apa yang berubah dari potret lalu. nama: nama 30 kriteria menurut urutannya. Hanya lulus <-> gagal; dari atau ke "tanpa data" bukan perubahan.
     Hasil: [{ s, dari, ke, naik: [nama], turun: [nama] }], perubahan putusan lebih dulu, lalu yang paling banyak kriterianya */
  function berubah(P, nama) {
    const utuh = (x) => !!x && !!x.s && typeof x.s === 'object'; if (!P || !utuh(P.kini) || !utuh(P.lalu)) return []; const o = [];
    for (const [s, q] of Object.entries(P.kini.s)) { const l = P.lalu.s[s]; if (!Array.isArray(l) || !Array.isArray(q)) continue; const [v, k] = q; const naik = [], turun = []; if (typeof k === 'string' && typeof l[1] === 'string' && k.length === l[1].length) for (let i = 0; i < k.length; i++) if (k[i] !== l[1][i]) { if (k[i] === '1' && l[1][i] === '0') naik.push(nama[i]); else if (k[i] === '0' && l[1][i] === '1') turun.push(nama[i]); } if (v !== l[0] || naik.length || turun.length) o.push({ s, dari: l[0], ke: v, ubah: v !== l[0], naik, turun }); }
    return o.sort((a, b) => b.ubah - a.ubah || b.naik.length + b.turun.length - a.naik.length - a.turun.length || (a.s < b.s ? -1 : 1));
  }
  /* Saham yang paling pantas dijelaskan: bergerak minimal 2% dan minimal separuh ATR-nya, lebih dari satu fraksi harga (tik), penyumbang rupiah terbesar lebih dulu. L: [{s, d: persen hari ini, at: ATR persen, u: rupiah}] */
  const sorot = (L) => L.filter((x) => ada(x.d) && !(x.tik < 1.5) && Math.abs(x.d) >= 2 && !(Math.abs(x.d) < .5 * x.at)).sort((a, b) => Math.abs(b.u || 0) - Math.abs(a.u || 0) || Math.abs(b.d) - Math.abs(a.d))[0] || null;
  /* Jarak ke stop loss, terdekat lebih dulu. L: [{s, p, cut, at}], cut 0 atau kosong: tanpa stop. Hasil j: persen turun dari harga sekarang ke stop (negatif: sudah di bawahnya), n: berapa kali ATR */
  const jarak = (L) => L.map((x) => { const j = x.cut > 0 && x.p > 0 ? (1 - x.cut / x.p) * 100 : null; return { s: x.s, cut: x.cut || null, j, n: j != null && x.at > 0 ? j / x.at : null }; }).sort((a, b) => (a.j == null) - (b.j == null) || a.j - b.j);
  return { potret, berubah, sorot, jarak };
})();
if (typeof module === 'object') module.exports = BRIEFH;
