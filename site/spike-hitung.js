/* Volume spike: volume minimal 2x rata-rata 20 hari, dikelompokkan menurut gerak harganya. Dipakai layar, pekerja latar (sw.js), dan tes. Tidak menyentuh layar.
   Bahannya data/swing.json: vs { KODE: [rvol, perubahan %, nilai transaksi rupiah, candle berjalan 1/0] }, vt { id, us } tanggal candle terakhir. */
'use strict';
const SPIKEH = (() => {
  const RVOL = 2, GERAK = 2, F = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), JENIS = { naik: 'Naik', turun: 'Turun', datar: 'Datar' };
  const sah = (x) => Array.isArray(x) && x.length === 4 && x.every(Number.isFinite) && x[0] >= RVOL, jenis = (x) => (x[1] >= GERAK ? 'naik' : x[1] <= -GERAK ? 'turun' : 'datar');
  const utuh = (j) => !!j && j.v === 1 && !!j.vs && typeof j.vs === 'object' && !!j.vt && typeof j.vt === 'object';
  // Hanya yang volumenya disertai gerak harga sepadan yang dikabarkan. Satu saham satu kali per hari, per arah
  const cek = (kode, j, by) => { const o = []; if (!utuh(j)) return o; for (const k of new Set(kode)) { const x = j.vs[k], s = by[k]; if (!sah(x) || !s || s.old || jenis(x) === 'datar') continue; const t = j.vt[s.mk]; if (!/^\d{4}-\d\d-\d\d$/.test(t || '')) continue; const g = `${x[1] > 0 ? '+' : '−'}${F.format(Math.abs(x[1]))}%`; o.push({ id: `v:${k}:${t}:${jenis(x)}`, s: k, p: s.p, judul: `${k} volume spike ${F.format(x[0])}x, ${g}`, isi: `Volume ${F.format(x[0])}x rata-rata 20 hari${x[3] ? ', perdagangan masih berjalan' : ''}. Bukan sinyal beli.` }); } return o; };
  return { RVOL, GERAK, JENIS, sah, jenis, utuh, cek };
})();
if (typeof module !== 'undefined') module.exports = SPIKEH;
