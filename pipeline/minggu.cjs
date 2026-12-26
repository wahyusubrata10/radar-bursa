// Penutupan mingguan semua emiten BEI, dua tahun (data/minggu.json), untuk grafik P/L portofolio. Satu berkas untuk semua orang,
// jadi HP tidak pernah meminta data per saham yang dimiliki. Dari simpanan harga5.json dan ringan.json, tanpa permintaan jaringan.
// Saham AS ditulis ke data/mingguus.json dengan bentuk yang sama, untuk Chart Wall. ix: deret indeks acuannya (IHSG atau S&P 500).
'use strict';
const { trim } = require('./lilin.cjs'), fs = require('fs'), path = require('path'), LIHAT = 105, HARI = 86400;
const hariKe = (t) => Math.floor((t + 25200) / HARI), minggu = (h) => Math.floor((h + 3) / 7); // Senin sampai Minggu

/* H: { KODE: { t: [detik], c } }, acuan: daftar kode untuk kalender. Hasil: t: hari terakhir tiap minggu (nomor hari), d: { KODE: [urutan minggu pertama, harga, selisih, ...] }.
   Harga sudah dibagi menurut stock split sesudahnya. Minggu tanpa transaksi memakai penutupan terakhir */
exports.susun = (H, acuan, lihat = LIHAT) => {
  const ada = new Map(); for (const s of acuan) if (H[s]) for (const h of new Set(H[s].t.map(hariKe))) ada.set(h, (ada.get(h) || 0) + 1); if (!ada.size) throw new Error('kalender kosong');
  const batas = Math.max(...ada.values()) * .4, kal = [...ada].filter((x) => x[1] >= batas).map((x) => x[0]).sort((a, b) => a - b), t = kal.filter((h, i) => i === kal.length - 1 || minggu(kal[i + 1]) !== minggu(h)).slice(-lihat), d = {};
  for (const s in H) {
    const x = H[s]; let j = -1, p = null; const o = []; for (let i = 0; i < t.length; i++) { while (j + 1 < x.t.length && hariKe(x.t[j + 1]) <= t[i]) { j++; if (x.c[j] > 0) p = Math.round(x.c[j] * 100) / 100; } if (p == null) continue; if (!o.length) o.push(i, p); else o.push(Math.round((p - o.akhir) * 100) / 100); o.akhir = p; }
    if (o.length > 1) d[s] = [...o];
  }
  return { t, d };
};
// Sama dengan grafik sahamnya: riwayat sebelum lompatan yang tidak mungkin terjadi di bursa (aksi korporasi yang belum disesuaikan) dibuang
exports.potong = (h) => { const i = h.c.map((x, i) => (x > 0 ? i : -1)).filter((x) => x >= 0); return trim({ t: i.map((x) => h.t[x]), c: i.map((x) => h.c[x]) }); };
// Satu pasar beserta indeksnya. Indeks tidak masuk ke d supaya tidak pernah tertukar dengan kode saham
exports.denganIndeks = (H, acuan, ix, lihat) => { const r = exports.susun(ix && ix.t && ix.t.length ? { ...H, '^IX': { t: ix.t, c: ix.c } } : H, acuan, lihat), x = r.d['^IX']; delete r.d['^IX']; return x ? { ...r, ix: x } : r; };
function tulisUs(baca, OUT, SIMPAN, CACHE, L, id) {
  const lama = baca(path.join(SIMPAN, 'mingguus.json')), simpan = (o, d) => fs.writeFileSync(path.join(d, 'mingguus.json'), JSON.stringify(o));
  try {
    const u = baca(path.join(CACHE, 'hargaus5.json')) || {}, l = L.stocks.filter((s) => s.mk === 'us'), H = {}; if (!l.length) return; for (const s of l) if (u[s.s] && u[s.s].t && u[s.s].t.length) H[s.s] = { t: u[s.s].t, c: u[s.s].c };
    const o = { v: 1, at: Date.now(), h: L.us && L.us.day, ...exports.denganIndeks(H, Object.keys(H), id['^GSPC'] || baca(path.join(CACHE, 'spx5.json'))) }; if (Object.keys(o.d).length < 20) throw new Error('terlalu sedikit emiten'); simpan(o, OUT); simpan(o, SIMPAN); console.log(`minggu US: ${Object.keys(o.d).length} emiten, ${o.t.length} minggu`);
  } catch (e) { if (lama && lama.v === 1) simpan(lama, OUT); console.log('minggu US gagal:', e.message, lama ? '(memakai hasil sebelumnya)' : ''); }
}
function main() {
  const A = process.argv.slice(2), arg = (k, d) => (A.includes(k) ? A[A.indexOf(k) + 1] : d), OUT = arg('--out', path.join(__dirname, '../site/data')), CACHE = arg('--cache', path.join(__dirname, '../.cache')), SIMPAN = arg('--simpan', CACHE), mulai = Date.now();
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }, tulis = (o) => fs.writeFileSync(path.join(OUT, 'minggu.json'), JSON.stringify(o)), lama = baca(path.join(SIMPAN, 'minggu.json'));
  try {
    const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) throw new Error(L ? 'data contoh' : 'latest.json tidak ada'); const hid = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), R = baca(path.join(CACHE, 'ringan.json')) || {}, H = {}, id = L.stocks.filter((s) => s.mk === 'id');
    for (const s of id) { const h = hid[(s.s === 'COIN.JK' ? 'COIN' : s.s) + '.JK']; if (h && h.t && h.t.length) H[s.s] = exports.potong(h); } for (const s of (baca(path.join(OUT, 'lain.json')) || { d: [] }).d) { const h = R[s.s] && R[s.s].cd; if (h && h.t.length) H[s.s] = { t: h.t, c: h.c }; }
    const o = { v: 1, at: Date.now(), h: L.id.day, ...exports.denganIndeks(H, id.filter((s) => !s.tb).map((s) => s.s), hid['^JKSE']) }; if (Object.keys(o.d).length < 100) throw new Error('terlalu sedikit emiten');
    tulis(o); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'minggu.json'), JSON.stringify(o)); console.log(`minggu: ${Object.keys(o.d).length} emiten, ${o.t.length} minggu, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
    tulisUs(baca, OUT, SIMPAN, CACHE, L, hid);
  } catch (e) { if (e.message !== 'data contoh' && lama && lama.v === 1) tulis(lama); console.log('minggu gagal:', e.message, lama ? '(memakai hasil sebelumnya)' : ''); }
}
if (require.main === module) main();
