// Rekam jejak kejadian apa pun: return M hari sesudahnya dikurangi rata-rata saham lain di hari yang sama.
// S: [{ d, bagi: dividen per lembar per hari, cair(i), k: { kunci: [indeks] } }]. t dari rata-rata per blok 20 hari bursa, supaya hari yang berdekatan tidak dihitung berkali-kali
exports.rekam = (S, KUNCI, arah, { M = 10, min = 40, blok = 20, dari = 60 } = {}) => {
  const hari = new Map(), E = Object.fromEntries(KUNCI.map((k) => [k, []])); let total = 0;
  for (const { d, bagi, cair, k: K } of S) {
    const n = d.c.length, R = new Float64Array(n).fill(NaN); for (let i = dari; i + M < n; i++) if (cair(i)) { let z = 0; for (let j = i + 1; j <= i + M; j++) z += bagi[j] || 0; const v = (R[i] = ((d.c[i + M] + z) / d.c[i] - 1) * 100), h = hari.get(d.t[i]) || hari.set(d.t[i], [0, 0, 0, 0]).get(d.t[i]); h[0] += v; h[1]++; if (v > 0) h[2]++; if (v < 0) h[3]++; }
    for (const k of KUNCI) for (const i of K[k]) if (Number.isFinite(R[i])) { E[k].push([d.t[i], R[i]]); total++; }
  }
  const T = [...hari.keys()].filter((h) => hari.get(h)[1] >= min).sort((a, b) => a - b), no = new Map(T.map((h, i) => [h, Math.floor(i / blok)])); if (T.length < blok * 12) return null; const o = {}, rata = (l) => l.reduce((a, x) => a + x, 0) / l.length;
  for (const k of KUNCI) {
    const s = arah(k) || 1, B = new Map(), l = E[k].filter((e) => no.has(e[0])); if (l.length < 30) continue; let ya = 0, ac = 0;
    for (const [t, r] of l) { const [tot, n, nk, tr] = hari.get(t), y = s > 0 ? r > 0 : r < 0; ya += y; ac += ((s > 0 ? nk : tr) - y) / (n - 1); const b = no.get(t); (B.get(b) || B.set(b, []).get(b)).push(r - (tot - r) / (n - 1)); }
    const m = [...B.entries()].sort((a, b) => a[0] - b[0]).map((x) => rata(x[1])), n = m.length; if (n < 12) continue; const mu = rata(m), sb = Math.sqrt(m.reduce((a, x) => a + (x - mu) ** 2, 0) / (n - 1) / n), t = sb > 0 ? mu / sb : 0, hf = n >> 1, dua = [rata(m.slice(0, hf)), rata(m.slice(hf))];
    // Puluhan kejadian diuji sekaligus, jadi batasnya 3,5 di kedua arah dan tandanya harus sama di dua paruh waktu
    o[k] = { n: l.length, blok: n, beda: +mu.toFixed(1), t: +t.toFixed(1), kena: Math.round((ya / l.length) * 100), acak: Math.round((ac / l.length) * 100), cap: Math.abs(t) > 3.5 && dua.every((x) => Math.sign(x) === Math.sign(t)) ? Math.sign(t) : 0 };
  }
  return { saham: S.length, dari: T[0], sampai: T.at(-1), n: total, d: o };
};
exports.utuh = (r, J) => !!r && [r.n, r.dari].every(Number.isFinite) && !!r.d && Object.entries(r.d).every(([k, x]) => Object.hasOwn(J, k) && x && [x.n, x.beda, x.t, x.kena, x.acak, x.cap].every(Number.isFinite));
