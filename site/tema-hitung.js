/* Tema dan grup usaha: daftar anggotanya dan hitungannya, tanpa layar. Daftarnya sendiri ada di groups.js */
(function (akar, buat) { if (typeof module === 'object' && module.exports) module.exports = buat(require('./groups.js')); else akar.TEMAH = buat(akar.GROUPS); })(this, (D) => {
  'use strict';
  const ada = Number.isFinite, MIN = 3;
  // Keanggotaannya di groups.js. Urutan: [kode, nama, keterangan singkat, anggota, kata kunci]
  const SEMUA = Object.entries(D).flatMap(([j, l]) => l.map(([id, n, k, a, kata]) => ({ id, n, k, a: a.split(' '), j, mk: j === 'us' ? 'us' : 'id', kata: kata || '' }))), KODE = Object.fromEntries(SEMUA.map((x) => [x.id, x]));
  const MASA = { d: ['1 hari', (s) => s.d], w: ['1 mgg', (s) => s.w], m: ['1 bln', (s) => s.m], m3: ['3 bln', (s) => (s.x ? s.x.m3 : null)], y: ['1 thn', (s) => s.y] };
  const rata = (l) => (l.length ? l.reduce((a, x) => a + x, 0) / l.length : null), tengah = (l) => { const b = l.filter(ada).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  // Anggota yang ada datanya dan masih diperdagangkan. cari: kode → saham atau undefined
  const anggota = (t, cari) => t.a.map(cari).filter((s) => s && !s.old && s.mk === t.mk);
  function ringkas(L, k) { const v = L.map(MASA[k][1]).filter(ada); return { n: v.length, r: v.length >= MIN ? rata(v) : null, naik: v.filter((x) => x > 0).length, turun: v.filter((x) => x < 0).length }; }
  const fundamental = (L) => ({ mc: L.reduce((a, s) => a + (s.f && s.f.mc > 0 ? s.f.mc : 0), 0), pe: tengah(L.map((s) => (s.f && s.f.pe > 0 ? s.f.pe : null))), pb: tengah(L.map((s) => (s.f && s.f.pb > 0 ? s.f.pb : null))), div: tengah(L.map((s) => (s.f && ada(s.f.div) ? s.f.div : null))), rugi: L.filter((s) => s.f && s.f.nm < 0).length });
  // Return indeks acuan per masa, dengan jumlah hari bursa yang sama seperti sahamnya. Tanpa angkanya: null, bukan perkiraan dari data bulanan
  function acuan(ix, k) { if (!ix) return null; const c = ix.sp || [], dari = (n) => (c.at(-1 - n) > 0 ? (ix.p / c.at(-1 - n) - 1) * 100 : null); return k === 'd' ? ix.d : k === 'w' ? dari(5) : k === 'm' ? (ada(ix.m) ? ix.m : dari(21)) : k === 'm3' ? dari(63) : ada(ix.y) ? ix.y : null; }
  /* Indeks tema dari data/bulan.json: tiap bulan rata-rata return anggota yang sudah tercatat, bobot sama. Hasil: { V, B: indeks acuan, b0: bulan awal, n: anggota yang punya riwayat, mula: anggota di bulan pertama } */
  function indeks(J, kode, ix, bulan = 60) {
    const S = kode.map((k) => J.d[k]).filter((x) => Array.isArray(x) && Array.isArray(x[1])), I = J.d[ix]; if (S.length < 2 || !I) return null; const di = (x, b) => { const v = x[1][b - x[0]]; return ada(v) ? v / 1000 : null; }; let b = Math.max(J.e - bulan + 1, I[0]); while (b <= J.e && S.filter((x) => di(x, b) != null).length < 2) b++; if (J.e - b < 11) return null;
    const V = [1], B = [1], mula = S.filter((x) => di(x, b) != null).length; for (let i = b; i <= J.e; i++) { const r = rata(S.map((x) => di(x, i)).filter((x) => x != null)); V.push(V.at(-1) * (1 + (r || 0))); B.push(B.at(-1) * (1 + (di(I, i) || 0))); } return { V, B, b0: b - 1, n: S.length, mula };
  }
  const milik = (kode) => SEMUA.filter((t) => t.a.includes(kode));
  return { MIN, D, SEMUA, KODE, MASA, tengah, anggota, ringkas, fundamental, acuan, indeks, milik };
});
