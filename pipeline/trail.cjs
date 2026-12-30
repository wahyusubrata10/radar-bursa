/* Trailing stop semua emiten, dan ujinya: beli di uptrend lalu keluar menurut tiap aturan, dibanding tanpa stop dan stop loss tetap 8%. node pipeline/trail.cjs [--out site/data] [--cache .cache]
   Keluaran: data/trail.json { v, at, d: { kode: [chandelier, low 20, MA50 (per lembar), hari di bawah level masing-masing] }, rk: { id, us } }. Rumusnya site/trail-hitung.js */
const fs = require('fs'), path = require('path'), H = require('../site/trail-hitung.js'), { bersih } = require('./panjang.cjs'), { uji } = require('./jejak.cjs'), { biaya } = require('./pairs.cjs'), { jk: JK } = require('./emiten.cjs'), hariKe = (t, us) => Math.floor((t + (us ? 0 : 25200)) / 86400), rata = (l) => l.reduce((a, x) => a + x, 0) / l.length;
const LAMA = 60, JARAK = 5, ATURAN = ['ce', 'lo', 'ma', 'sl', 'x'], TETAP = .08;
/* S: [{ d: { t, o, h, l, c, vol }, bagi: { indeks: dividen }, us }]. Beli di open sehari sesudah closing berada di atas ketiga level, paling lama LAMA hari bursa.
   Exit di open hari berikutnya yang ada transaksinya setelah closing menembus level, jadi gap ikut terhitung. Hasil bersih sesudah biaya beli, jual, dan satu fraksi harga.
   Tiap aturan: [rata-rata %, menang %, persentil 5, median hari pegang, rata-rata rugi, beda dengan tanpa stop, t, cap] */
exports.rekam = (S, ix) => {
  const no = new Map(ix.map((t, i) => [t, i])), O = Object.fromEntries(ATURAN.map((k) => [k, []])), B = Object.fromEntries(ATURAN.map((k) => [k, new Map()])); let n = 0, dari = Infinity;
  for (const { d, bagi, us } of S) {
    const L = H.deret(d), m = d.c.length;
    for (let i = 60; i + LAMA + 1 < m; i++) {
      const w = no.get(d.t[i]); if (w === undefined || w % JARAK || !(d.vol[i] > 0) || !(d.vol[i + 1] > 0) || !['ce', 'lo', 'ma'].every((k) => d.c[i] > L[k][i])) continue; let nilai = 0; for (let j = i - 19; j <= i; j++) nilai += d.c[j] * d.vol[j]; if (nilai / 20 < (us ? 5e6 : 1e9)) continue;
      const beli = d.o[i + 1], b = biaya(beli, us), hasil = {}; let batal = false;
      for (const k of ATURAN) { let j = i + 1, div = 0; const akhir = i + 1 + LAMA; for (; j < akhir; j++) { if (j > i + 1) div += bagi[j] || 0; const lv = k === 'x' ? 0 : k === 'sl' ? beli * (1 - TETAP) : L[k][j]; if (d.c[j] < lv) { j++; while (j < m - 1 && !(d.vol[j] > 0)) { div += bagi[j] || 0; j++; } div += bagi[j] || 0; break; } } const jual = d.o[j]; if (!(jual > 0)) { batal = true; break; } hasil[k] = [((jual + div) / beli - 1) * 100 - b, j - i - 1]; }
      if (batal) continue; n++; dari = Math.min(dari, d.t[i]); const g = Math.floor(w / LAMA); for (const k of ATURAN) { O[k].push(hasil[k]); if (k !== 'x') (B[k].get(g) || B[k].set(g, []).get(g)).push(hasil[k][0] - hasil.x[0]); }
    }
  }
  if (n < 500) return null; const r1 = (x) => Math.round(x * 10) / 10, q = (l, p) => l[Math.floor(p * (l.length - 1))], r = {};
  for (const k of ATURAN) { const v = O[k].map((x) => x[0]).sort((a, b) => a - b), rugi = v.filter((x) => x < 0), u = k === 'x' ? null : uji(B[k]); r[k] = [r1(rata(v)), Math.round((v.filter((x) => x > 0).length / v.length) * 100), r1(q(v, .05)), q(O[k].map((x) => x[1]).sort((a, b) => a - b), .5), r1(rata(rugi)), u ? r1(u.mu) : 0, u ? r1(u.t) : 0, u ? u.arah : 0]; } return { n, dari, saham: S.length, r };
};
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) return console.log('trail: data contoh atau tidak ada'); const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {}, S = { id: [], us: [] }, o = {}, sudah = new Set(), ang = (x) => (Number.isFinite(x) && x > 0 ? +x.toPrecision(7) : null); let galat = 0;
  for (const s of [...L.stocks, ...((baca(path.join(OUT, 'lain.json')) || {}).d || [])]) {
    if (sudah.has(s.s)) continue; sudah.add(s.s); const us = s.mk === 'us'; try {
      const x = us ? u[s.s] : h[JK(s.s)], g = baca(path.join(OUT, 's', `${s.s}.json`)); // level dari berkas yang juga dipakai chart, supaya angkanya sama
      if (g && g.c.length > 60) { const t = [g.t0]; for (const y of g.dt) t.push(t.at(-1) + y); const q = (a) => a.map((y) => y / (g.q || 1)), d = { h: q(g.h), l: q(g.l), c: q(g.c) }, r = H.deret(d), k = Object.keys(H.JENIS); o[s.s] = [...k.map((y) => ang(r[y].at(-1))), ...k.map((y) => H.tembus(d, r[y]))]; }
      if (!x || !Array.isArray(x.t) || s.tb || s.tp) continue; const d = bersih(x, us), no = new Map(d.t.map((t, i) => [t, i])), bagi = {}; if (d.c.length < 260) continue; for (const e of Object.values((x.ev && x.ev.dividends) || {})) { const i = no.get(hariKe(e.date, us)); if (i !== undefined) bagi[i] = (bagi[i] || 0) + e.amount; } S[us ? 'us' : 'id'].push({ d, bagi, us });
    } catch (e) { galat++; }
  }
  if (Object.keys(o).length < 100) return console.log('trail gagal: terlalu sedikit emiten'); const rk = {}; for (const mk of ['id', 'us']) { const ix = mk === 'id' ? h['^JKSE'] : baca(path.join(CACHE, 'spx5.json')) || h['^GSPC']; if (ix) try { const r = exports.rekam(S[mk], ix.t.filter((_, i) => ix.c[i] > 0).map((t) => hariKe(t, mk === 'us'))); if (r) rk[mk] = r; } catch (e) { galat++; } }
  fs.writeFileSync(path.join(OUT, 'trail.json'), JSON.stringify({ v: 1, at: L.at, d: o, rk })); console.log(`trail: ${Object.keys(o).length} emiten, ${Object.entries(rk).map(([k, x]) => `${k} ${x.n} kejadian ${JSON.stringify(x.r)}`).join('; ')}, ${galat} galat, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
}
if (require.main === module) main();
