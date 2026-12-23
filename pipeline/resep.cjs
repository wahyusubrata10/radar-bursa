// Pintasan saringan. Syarat memakai jalur field di latest.json, sehingga layar dan uji masa lalu memakai rumus yang sama persis.
// Syarat: [jalur, op, nilai]. op: '>=' '<=' '>' '!=' ; '>=?' berarti lolos juga bila kosong. 'puncak' = harga dibanding puncak setahun (%).
const RAMAI = ['val', '>=', 1e9], AMAN = ['v', '!=', 'hindari'];
exports.RESEP = {
  juara: { n: 'Paling kuat', urut: ['x.rs', -1], syarat: [['x.rs', '>=', 85], ['rep.arah', '>=', 70], ['puncak', '>=', 85], RAMAI, AMAN] },
  murah: { n: 'Murah dan sehat', urut: ['rep.usaha', -1], syarat: [['rep.usaha', '>=', 60], ['rep.wajar', '>=', 70], ['f.pe', '>=', 1], ['f.pe', '<=', 15], ['f.nm', '>', 0], RAMAI, AMAN] },
  dividen: { n: 'Rajin bagi untung', urut: ['f.div', -1], syarat: [['f.div', '>=', 4], ['f.div', '<=', 15], ['rep.usaha', '>=', 50], ['f.nm', '>', 0], ['x.at', '<=', 3], RAMAI, AMAN] },
  lantai: { n: 'Dekat lantai harga', urut: ['x.lt', 1], syarat: [['x.lt', '<=', 3], ['x.ap', '>=?', 5], RAMAI, AMAN] },
};
const ambil = (s, j) => (j === 'puncak' ? (s.p / s.hi) * 100 : j.split('.').reduce((a, k) => (a == null ? a : a[k]), s));
exports.ambil = ambil;
exports.lolos = (s, r) => !s.old && r.syarat.every(([j, op, x]) => { const v = ambil(s, j); if (op === '!=') return v !== x; if (!Number.isFinite(v)) return op === '>=?'; return op === '<=' ? v <= x : op === '>' ? v > x : v >= x; });
exports.urutkan = (l, r) => { const [j, d] = r.urut; return l.slice().sort((a, b) => d * (ambil(a, j) - ambil(b, j)) || (a.s < b.s ? -1 : 1)); };
