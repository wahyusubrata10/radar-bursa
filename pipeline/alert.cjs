// Status teknikal semua saham untuk alert, disisipkan ke latest.json. HP mencocokkannya sendiri tanpa meminta data per saham.
// Dihitung dari berkas grafik yang sama dengan yang dibaca HP, supaya riwayat pemicu di layar dan alert yang terkirim tidak pernah berbeda.
const AH = require('../site/alert-hitung.js'), TK = require('../site/teknikal.js');
exports.urai = (h) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); return { ...h, t }; };
// stocks: saham dari pack(), hist: keluaran history(). Mengembalikan tanggal closing yang berlaku untuk bursa itu
exports.pasang = (stocks, hist) => {
  const by = Object.fromEntries(stocks.map((s) => [s.s, s])), hasil = [], suara = {};
  for (const h of hist) { const s = by[h.s]; if (!s || s.old) continue; const x = AH.kemas(AH.deret(exports.urai(h), [...(s.dv || []), ...(s.pecah || [])].map((y) => y[0]), TK)); if (!x) continue; const k = x.hari.join(' '); hasil.push([s, x, k]); suara[k] = (suara[k] || 0) + 1; }
  const umum = Object.keys(suara).sort((a, b) => suara[b] - suara[a])[0]; if (!umum) return undefined; for (const [s, x, k] of hasil) s.ta = k === umum ? x.ta : [...x.ta, x.hari]; return umum.split(' ');
};
