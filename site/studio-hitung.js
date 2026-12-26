/* Chart Studio: hitungan tanpa layar. Fibonacci, beberapa saham dalam satu skala persen, dan buku transaksi Replay. */
'use strict';
const STUDIOH = (() => {
  const FIB = [0, .236, .382, .5, .618, .786, 1], ada = Number.isFinite;
  // Harga tiap level. a: harga awal gerakan, b: harga akhirnya. 0% di akhir gerakan, 100% di awalnya
  const fib = (a, b) => FIB.map((r) => [r, b + (a - b) * r]);
  /* Gerakan terbesar di antara batang i0 dan i1: high tertinggi dan low terendah, yang lebih dulu menjadi awal. Hasil: [{i, v}, {i, v}] atau null */
  function ayunan(d, i0, i1) { let h = i0, l = i0; for (let i = i0; i <= i1; i++) { if (d.h[i] > d.h[h]) h = i; if (d.l[i] < d.l[l]) l = i; } if (h === l || !(d.h[h] > d.l[l])) return null; const H = { i: h, v: d.h[h] }, L = { i: l, v: d.l[l] }; return h < l ? [H, L] : [L, H]; }
  /* Harga penutupan e di batang-batang t: yang terakhir pada atau sebelum hari itu. Batang mingguan dan bulanan memakai hari pertamanya, jadi batasnya akhir batang itu. Sebelum riwayatnya mulai: null */
  function selaras(t, e) { const o = new Array(t.length).fill(null), jeda = t.length > 1 ? (t.at(-1) - t[0]) / (t.length - 1) : 1, ekor = jeda < 4 ? 0 : jeda < 15 ? 6 : 30; let j = -1; for (let i = 0; i < t.length; i++) { const z = Math.min(t[i] + ekor, i + 1 < t.length ? t[i + 1] - 1 : Infinity); while (j + 1 < e.t.length && e.t[j + 1] <= z) j++; if (j >= 0 && e.c[j] > 0) o[i] = e.c[j]; } return o; }
  /* Semua deret dimulai dari nol persen di batang pertama yang tampak. L: [deret], i0: batang awal. Hasil per deret: { i: batang awalnya, d: nilai awalnya } atau null */
  const mulai = (L, i0, i1) => L.map((f) => { for (let i = i0; i <= i1; i++) if (ada(f[i]) && f[i] > 0) return { i, d: f[i] }; return null; });
  const persen = (f, m, i) => (m && i >= m.i && ada(f[i]) ? (f[i] / m.d - 1) * 100 : null);

  /* Buku Replay: satu posisi penuh, beli dan jual di penutupan hari itu, setelah fee. Semua dalam persen modal */
  const buku = (fee) => ({ fee, n: 1, pos: null, tx: [] });
  const beli = (B, i, p) => (B.pos || !(p > 0) ? B : { ...B, pos: { i, p }, tx: B.tx });
  const jual = (B, i, p) => { if (!B.pos || !(p > 0)) return B; const k = (p * (1 - B.fee.s)) / (B.pos.p * (1 + B.fee.b)); return { ...B, n: B.n * k, pos: null, tx: [...B.tx, { a: B.pos.i, b: i, p: B.pos.p, q: p, u: (k - 1) * 100 }] }; };
  // Hasil sampai harga p: posisi terbuka dinilai seandainya dijual sekarang. pasar: beli di awal replay lalu ditahan, dengan fee yang sama
  const hasil = (B, p, awal) => { const x = B.pos ? jual(B, 0, p) : B; return { total: (x.n - 1) * 100, terbuka: B.pos ? x.tx.at(-1).u : null, n: B.tx.length, menang: B.tx.filter((t) => t.u > 0).length, tahan: ((p * (1 - B.fee.s)) / (awal * (1 + B.fee.b)) - 1) * 100 }; };
  const potong = (d, n) => { const o = { ...d, z: null, open: 0 }; for (const k of ['t', 'o', 'h', 'l', 'c', 'vol']) o[k] = d[k].slice(0, n); return o; };
  return { FIB, fib, ayunan, selaras, mulai, persen, buku, beli, jual, hasil, potong };
})();
if (typeof module === 'object') module.exports = STUDIOH;
