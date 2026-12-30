/* Rekam jejak kejadian apa pun, dua pembanding:
   beda: return M hari sesudahnya, dari close hari kejadian, dikurangi rata-rata saham lain di hari yang sama.
   setara: dari open besok, dikurangi rata-rata 10 saham yang trennya paling mirip hari itu (sisi MA50 sama, momentum 20 hari terdekat). Tanpa ini, sinyal yang hanya muncul di saham naik terlihat unggul padahal yang unggul trennya.
   S: [{ d, bagi: dividen per lembar per hari, cair(i), k: { kunci: [indeks] } }]. t dari rata-rata per blok 20 hari bursa, supaya hari yang berdekatan tidak dihitung berkali-kali */
const DEKAT = 10, rata = (l) => l.reduce((a, x) => a + x, 0) / l.length;
const uji = exports.uji = (B) => { const m = [...B.entries()].sort((a, b) => a[0] - b[0]).map((x) => rata(x[1])), n = m.length; if (n < 12) return null; const mu = rata(m), sb = Math.sqrt(m.reduce((a, x) => a + (x - mu) ** 2, 0) / (n - 1) / n), t = sb > 0 ? mu / sb : 0, hf = n >> 1, dua = [rata(m.slice(0, hf)), rata(m.slice(hf))]; return { mu, t, n, arah: Math.abs(t) > 3.5 && dua.every((x) => Math.sign(x) === Math.sign(t)) ? Math.sign(t) : 0 }; };
exports.rekam = (S, KUNCI, arah, { M = 10, min = 40, blok = 20, dari = 60 } = {}) => {
  const hari = new Map(), E = Object.fromEntries(KUNCI.map((k) => [k, []])); let total = 0;
  S.forEach(({ d, bagi, cair, k: K }, no) => {
    const n = d.c.length, ada = new Uint8Array(n); let s50 = 0;
    for (let i = 0; i < n; i++) {
      s50 += d.c[i]; if (i >= 50) s50 -= d.c[i - 50]; if (i < dari || i + M >= n || !cair(i)) continue;
      let z = 0; for (let j = i + 2; j <= i + M; j++) z += bagi[j] || 0; const v = ((d.c[i + M] + z + (bagi[i + 1] || 0)) / d.c[i] - 1) * 100, o = d.o[i + 1] > 0 ? d.o[i + 1] : d.c[i], h = hari.get(d.t[i]) || hari.set(d.t[i], { tot: 0, nk: 0, tr: 0, l: [], di: new Map() }).get(d.t[i]);
      h.tot += v; if (v > 0) h.nk++; if (v < 0) h.tr++; h.di.set(no, h.l.length); h.l.push({ no, v, w: ((d.c[i + M] + z) / o - 1) * 100, m: d.c[i] / d.c[i - 20] - 1, atas: d.c[i] > s50 / 50 }); ada[i] = 1;
    }
    for (const k of KUNCI) for (const i of K[k]) if (ada[i]) { E[k].push([d.t[i], no]); total++; }
  });
  const T = [...hari.keys()].filter((h) => hari.get(h).l.length >= min).sort((a, b) => a - b), no = new Map(T.map((h, i) => [h, Math.floor(i / blok)])); if (T.length < blok * 12) return null; const o = {};
  const setara = (h, x) => { if (x.s !== undefined) return x.s; const l = h.l.filter((y) => y !== x && y.atas === x.atas).map((y) => [Math.abs(y.m - x.m), y.w]).sort((a, b) => a[0] - b[0]).slice(0, DEKAT); return (x.s = l.length >= DEKAT / 2 ? x.w - rata(l.map((y) => y[1])) : null); };
  for (const k of KUNCI) {
    const s = arah(k) || 1, A = new Map(), B = new Map(), l = E[k].filter((e) => no.has(e[0])), isi = (Q, b, v) => (Q.get(b) || Q.set(b, []).get(b)).push(v); if (l.length < 30) continue; let ya = 0, ac = 0;
    for (const [t, q] of l) { const h = hari.get(t), x = h.l[h.di.get(q)], n = h.l.length, y = s > 0 ? x.v > 0 : x.v < 0, b = no.get(t), z = setara(h, x); ya += y; ac += ((s > 0 ? h.nk : h.tr) - y) / (n - 1); isi(A, b, x.v - (h.tot - x.v) / (n - 1)); if (z !== null) isi(B, b, z); }
    const a = uji(A), b = uji(B); if (!a || !b) continue;
    // Puluhan kejadian diuji sekaligus, jadi batasnya 3,5 di kedua arah, tandanya sama di dua paruh waktu, dan harus lolos kedua pembanding
    o[k] = { n: l.length, blok: a.n, beda: +a.mu.toFixed(1), t: +a.t.toFixed(1), setara: +b.mu.toFixed(1), ts: +b.t.toFixed(1), kena: Math.round((ya / l.length) * 100), acak: Math.round((ac / l.length) * 100), cap: a.arah && a.arah === b.arah ? a.arah : 0 };
  }
  return { saham: S.length, dari: T[0], sampai: T.at(-1), n: total, d: o };
};
exports.utuh = (r, J) => !!r && [r.n, r.dari].every(Number.isFinite) && !!r.d && Object.entries(r.d).every(([k, x]) => Object.hasOwn(J, k) && x && [x.n, x.beda, x.t, x.setara, x.ts, x.kena, x.acak, x.cap].every(Number.isFinite));
