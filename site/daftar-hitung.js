/* Hitungan watchlist: beberapa daftar di atas satu watchlist. Daftar hanya menyimpan kode; saham yang bintangnya dilepas tidak tampil di daftar mana pun. Tanpa layar, supaya bisa diuji */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.DAFTARH = m; })(this, () => {
  'use strict';
  const MAKS = 12, ISI = 100, kode = (x) => typeof x === 'string' && /^[A-Z0-9.-]{1,8}$/.test(x), nama = (x) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
  // [{ id, n: nama, s: [kode] }]; dari simpanan atau berkas cadangan, jadi tidak dipercaya
  function bersih(l) { const o = [], ada = new Set(), id = new Set(); for (const x of Array.isArray(l) ? l : []) { const n = x && nama(x.n), k = n && n.toLowerCase(); if (!n || ada.has(k) || o.length >= MAKS) continue; ada.add(k); let i = /^[a-z0-9]{1,16}$/.test(x.id) && !id.has(x.id) ? x.id : 'd' + o.length + Math.random().toString(36).slice(2, 8); id.add(i); o.push({ id: i, n, s: [...new Set((Array.isArray(x.s) ? x.s : []).filter(kode))].slice(0, ISI) }); } return o; }
  // null: nama kosong, sudah dipakai, atau daftar penuh
  const bisa = (l, n, kecuali) => { const k = nama(n); return !k ? 'Isi nama daftar.' : l.some((x) => x.id !== kecuali && x.n.toLowerCase() === k.toLowerCase()) ? 'Nama itu sudah dipakai.' : !kecuali && l.length >= MAKS ? `Maksimum ${MAKS} daftar.` : null; };
  const buat = (l, n, s = []) => { const x = { id: Date.now().toString(36), n: nama(n), s }; return [bersih([...l, x]), x.id]; };
  const alih = (l, id, c) => l.map((x) => (x.id !== id ? x : { ...x, s: x.s.includes(c) ? x.s.filter((y) => y !== c) : [...x.s, c].slice(-ISI) }));
  const isi = (d, watch) => (d ? watch.filter((c) => d.s.includes(c)) : watch);
  // Ringkasan harian: rata-rata sederhana dan selisihnya dari indeks
  function ringkas(saham, ix) { const g = saham.filter((s) => !s.old && Number.isFinite(s.d)), b = g.filter((s) => s.mk !== 'us') /* IHSG hanya untuk saham BEI */, r = g.length ? g.reduce((a, s) => a + s.d, 0) / g.length : null; return { n: saham.length, naik: g.filter((s) => s.d >= .05).length, turun: g.filter((s) => s.d <= -.05).length, rata: r, beda: !b.length || !Number.isFinite(ix) ? null : b.reduce((a, s) => a + s.d, 0) / b.length - ix, us: b.length < g.length }; }
  // Kosong selalu di bawah, apa pun arah urutannya
  const urut = (l, f, arah) => l.slice().sort((a, b) => { const x = f(a), y = f(b); return (x == null) - (y == null) || (typeof x === 'string' ? arah * (x < y ? -1 : x > y ? 1 : 0) : arah * (x - y)) || 0; });
  return { MAKS, nama, bersih, bisa, buat, alih, isi, ringkas, urut };
});
