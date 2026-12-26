/* Urutan hasil pencarian universal: kode, nama, sinonim, dan satu salah ketik. Tanpa layar, supaya bisa diuji */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.TEMUKANH = m; })(this, () => {
  'use strict';
  const rapi = (t) => String(t ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9%\s]/g, ' ').replace(/\s+/g, ' ').trim();
  // Satu huruf berbeda, kurang, lebih, atau dua huruf bersebelahan yang tertukar
  function mirip(a, b) {
    if (a === b) return true; const d = a.length - b.length; if (Math.abs(d) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (!d) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); return d > 0 ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  // Nilai satu calon. x: { kode?, nama, kata? (sinonim) }. 0 berarti tidak cocok
  function nilai(x, q) {
    const t = rapi(q); if (!t) return 0; const k = rapi(x.kode), n = rapi(x.nama), w = n.split(' '), s = rapi(x.kata), T = t.split(' ');
    if (k && k === t) return 100; if (n === t) return 95; if (k && k.startsWith(t)) return 80 - (k.length - t.length); if (n.startsWith(t)) return 75; if (t.length < 2) return 0;
    const kata = [...w, ...s.split(' ')].filter(Boolean); if (T.every((y) => w.some((z) => z.startsWith(y)))) return 65; if (T.every((y) => kata.some((z) => z.startsWith(y)))) return 60; if (t.length >= 3 && (n.includes(t) || s.includes(t))) return 45;
    if (T.length === 1 && t.length >= 4 && ((k && k.length === t.length && mirip(k, t)) || kata.some((z) => z.length >= 4 && mirip(z, t)))) return 25; return 0;
  }
  // l: calon dengan bobot (ukuran), dipakai saat nilainya sama. Hasil salah ketik hanya tampil bila tidak ada yang cocok sungguhan
  function cari(l, q, n) { const h = []; for (const x of l) { const v = nilai(x, q); if (v) h.push([v, x]); } const pas = h.filter((x) => x[0] > 25); return (pas.length ? pas : h).sort((a, b) => b[0] - a[0] || (b[1].bobot || 0) - (a[1].bobot || 0) || (a[1].nama < b[1].nama ? -1 : 1)).slice(0, n).map((x) => ({ ...x[1], nilai: x[0] })); }
  const terakhir = (l, kode, n = 8) => [kode, ...(Array.isArray(l) ? l : []).filter((x) => typeof x === 'string' && x !== kode)].slice(0, n);
  return { rapi, mirip, nilai, cari, terakhir };
});
