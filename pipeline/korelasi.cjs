// Korelasi return harian semua pasangan saham dalam satu bursa (data/kor.json), dari simpanan harga lima tahun, tanpa mengambil apa pun.
// Satu berkas untuk semua saham, jadi HP bisa membacanya tanpa menyebut saham mana yang dipegang.
// Jendela 250 hari: diuji di luar sampel terhadap 60 dan 120 hari sesudahnya (147 saham BEI, 35 saham AS, 2023-2026), urutan pasangannya lebih bertahan daripada 21, 60, atau 120 hari di kedua bursa.
const fs = require('fs'), path = require('path'), J = require('./jaga.cjs'), P = require('./putar.cjs'), C = require('../site/cekbeli-hitung.js');
const JENDELA = 250, MIN_SAH = .8, MIN_GERAK = .5, hariKe = (t, us) => Math.floor((t + (us ? 0 : 25200)) / 86400);
exports.JENDELA = JENDELA;

/* Return harian di kalender bursa. Hanya bila saham itu ditransaksikan di hari itu dan di hari bursa sebelumnya: harga yang diam karena suspensi atau tanpa transaksi bukan return nol */
exports.panel = (h, kode, { us = false, w = JENDELA } = {}) => {
  const D = {}, isi = new Map(); for (const s of kode) { const x = h[s]; if (!x || !Array.isArray(x.t) || !Array.isArray(x.c) || !Array.isArray(x.v)) continue; const d = P.bersih(x, us), v = new Map(x.t.map((t, i) => [hariKe(t, us), x.v[i]])); D[s] = new Map(d.t.map((t, i) => [t, [d.c[i], v.get(t) > 0]])); for (const t of d.t) isi.set(t, (isi.get(t) || 0) + 1); }
  const batas = Math.max(0, ...isi.values()) * .4, kal = [...isi].filter((x) => x[1] >= batas).map((x) => x[0]).sort((a, b) => a - b).slice(-(w + 1)), r = {};
  for (const s in D) r[s] = kal.slice(1).map((t, i) => { const a = D[s].get(kal[i]), b = D[s].get(t); return a && b && a[1] && b[1] ? b[0] / a[0] - 1 : null; }); return { kal, r };
};
// Jarang ditransaksikan atau harganya lebih sering diam: angkanya mendekati nol karena harganya macet, bukan karena geraknya berbeda
exports.layak = (r) => { const a = r.filter((x) => x != null); return a.length >= r.length * MIN_SAH && a.filter((x) => Math.abs(x) > 1e-9).length >= a.length * MIN_GERAK; };
exports.kor = (a, b, min) => {
  let n = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) if (a[i] != null && b[i] != null) { n++; x += a[i]; y += b[i]; } if (n < min || !n) return null; x /= n; y /= n;
  let xy = 0, xx = 0, yy = 0; for (let i = 0; i < a.length; i++) if (a[i] != null && b[i] != null) { const p = a[i] - x, q = b[i] - y; xy += p * q; xx += p * p; yy += q * q; } return xx > 1e-9 && yy > 1e-9 ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy))) : null;
};
// { w: jendela, h: hari terakhir, k: kode, r: segitiga atas per baris dalam perseratus, null bila hari bersamanya kurang }
exports.susun = (h, kode, { us = false, w = JENDELA } = {}) => {
  const { kal, r } = exports.panel(h, kode, { us, w }); if (kal.length < w + 1) throw new Error('riwayat harga kurang'); const k = Object.keys(r).filter((s) => exports.layak(r[s])).sort(), o = [];
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const x = exports.kor(r[k[i]], r[k[j]], w * MIN_SAH); o.push(x == null ? null : Math.round(x * 100) || 0); }
  return { w, h: new Date(kal.at(-1) * 864e5).toISOString().slice(0, 10), k, r: o };
};
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now(), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  try {
    const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) throw new Error(L ? 'data contoh' : 'latest.json tidak ada'); const kode = (mk) => L.stocks.filter((s) => s.mk === mk).map((s) => s.s), m = J.betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), id = {}; for (const y in m) if (y.endsWith('.JK')) id[require('./emiten.cjs').kode(y)] = m[y];
    const o = { v: 1, at: Date.now(), id: exports.susun(id, kode('id')) }; if (o.id.k.length < 60) throw new Error('saham BEI kurang');
    const u = baca(path.join(CACHE, 'hargaus5.json')); if (u && kode('us').length) try { const x = exports.susun(u, kode('us'), { us: true }); if (x.k.length > 1) o.us = x; } catch (e) { console.log('AS dilewati:', e.message); }
    if (!C.korUtuh(o)) throw new Error('hasil tidak waras'); const j = JSON.stringify(o); fs.writeFileSync(path.join(OUT, 'kor.json'), j); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'kor.json'), j);
    const lewat = kode('id').filter((s) => !o.id.k.includes(s)); console.log(`korelasi: ${o.id.k.length} saham BEI${o.us ? `, ${o.us.k.length} saham AS` : ''}, ${o.id.w} hari sampai ${o.id.h}; dilewati ${lewat.join(' ') || 'tidak ada'}; ${(j.length / 1024).toFixed(0)} KB, gzip ${(require('zlib').gzipSync(j).length / 1024).toFixed(1)} KB, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
  } catch (e) { const l = e.message !== 'data contoh' && baca(path.join(SIMPAN, 'kor.json')), pakai = l && C.korUtuh(l); if (pakai) fs.writeFileSync(path.join(OUT, 'kor.json'), JSON.stringify(l)); console.log('korelasi gagal:', e.message, pakai ? '(memakai berkas sebelumnya)' : ''); }
}
if (require.main === module) main();
