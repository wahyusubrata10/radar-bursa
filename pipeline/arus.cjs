// Money flow: angka ringkas per saham untuk latest.json (dipanggil build.cjs), dan rekam jejak tiap fase di data/arus.json.
// Rumusnya site/arus-hitung.js, sama dengan yang dipakai HP. Rekam jejak dihitung dari simpanan harga lima tahun, tanpa mengambil apa pun.
const { jk: JK } = require('./emiten.cjs');
const fs = require('fs'), path = require('path'), ARUS = require('../site/arus-hitung.js');
// stocks: saham dari pack(), hist: keluaran history() (berkas yang sama dengan yang dibaca HP)
exports.pasang = (stocks, hist) => {
  const by = Object.fromEntries(hist.map((h) => [h.s, h])); let n = 0;
  for (const s of stocks) { if (s.old || !by[s.s]) continue; const r = ARUS.ringkas(ARUS.deret(by[s.s], s.dv)); if (!r) continue; s.mf = r; n++; if (s.val >= ARUS.CAIR) s.sg = [...(s.sg || []), ...ARUS.sinyal(r)]; } return n;
};
const tgl = (t, off) => new Date((t + off) * 1000).toISOString().slice(0, 10);
exports.bahan = (x, us) => { const d = require('./panjang.cjs').bersih(x, us), dv = Object.values((x.ev && x.ev.dividends) || {}).map((q) => [tgl(q.date, us ? 0 : 25200), q.amount]); return d.c.length < 200 ? null : ARUS.deret(d, dv); };
function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now();
  const baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }, tulis = (o) => fs.writeFileSync(path.join(OUT, 'arus.json'), JSON.stringify(o));
  try {
    const L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) throw new Error(L ? 'data contoh' : 'latest.json tidak ada');
    const h = require('./jaga.cjs').betulkanSimpanan(baca(path.join(CACHE, 'harga5.json')) || {}), u = baca(path.join(CACHE, 'hargaus5.json')) || {}, o = { v: 1, at: Date.now() };
    for (const mk of ['id', 'us']) { const l = L.stocks.filter((s) => s.mk === mk && !s.tb).map((s) => (mk === 'us' ? u[s.s] : h[JK(s.s)])).filter((x) => x && Array.isArray(x.t)).map((x) => exports.bahan(x, mk === 'us')).filter(Boolean); o[mk] = ARUS.rekam(l, { kurs: mk === 'us' ? L.usd : 1 }); }
    if (!o.id || o.id.saham < 60 || !o.id.d.a || !o.id.d.d) throw new Error('riwayat lima tahun tidak cukup'); if (!ARUS.utuh(o)) throw new Error('hasil tidak waras');
    tulis(o); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'arus.json'), JSON.stringify(o)); console.log(`arus: ${o.id.saham} saham BEI, ${o.us ? o.us.saham : 0} saham AS, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`); if (process.argv.includes('--rinci')) console.log(JSON.stringify(o, null, 1));
  } catch (e) { const l = baca(path.join(SIMPAN, 'arus.json')), pakai = e.message !== 'data contoh' && ARUS.utuh(l) && l.id; if (pakai) tulis(l); console.log('arus gagal:', e.message, pakai ? '(memakai hasil sebelumnya)' : ''); }
}
if (require.main === module) main();
