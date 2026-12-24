// Rekam jejak: mencatat saran tiap hari bursa lalu menilainya dengan harga sesudahnya. Saran yang sudah lewat tidak pernah diubah.
// node pipeline/catat.cjs [--out site/data] [--catatan catatan.jsonl]
const fs = require('fs'), path = require('path'); const { nasib, BELI } = require('./nasib.cjs');
const ok = Number.isFinite, SELESAI = ['target', 'rugi', 'habis', 'lewat'], r2 = (x) => (ok(x) ? Math.round(x * 100) / 100 : null), rp = (x) => (ok(x) ? +x.toPrecision(7) : null);
const hariKe = (s) => Math.floor(Date.parse(s + 'T00:00:00Z') / 864e5), baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const tulis = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.baru', t); fs.renameSync(f + '.baru', f); };

// Satu baris per hari bursa. Saham Amerika punya tanggalnya sendiri karena bursanya tutup saat Indonesia sudah besok.
exports.baris = (l) => ({ day: l.id.day, m: l.mood.m, reg: l.id.reg, s: l.stocks.filter((s) => s.v === 'menarik' && !s.old && s.plan).map((s) => ({ s: s.s, mk: s.mk, d: s.day, p: s.p, lo: s.plan.lo, hi: s.plan.hi, cut: s.plan.cut, t1: s.plan.t1 })) });
// Baris yang rusak disimpan apa adanya, tidak dibuang
exports.muat = (teks) => { const o = { hari: [], rusak: [] }; for (const x of teks.split('\n')) { if (!x.trim()) continue; try { const j = JSON.parse(x); if (!/^\d{4}-\d\d-\d\d$/.test(j.day) || !Array.isArray(j.s)) throw 0; o.hari.push(j); } catch (e) { o.rusak.push(x); } } return o; };
exports.tambah = (hari, b) => { const lama = hari.find((x) => x.day === b.day); if (lama) for (const n of b.s) { const o = lama.s.find((x) => x.s === n.s && x.d === n.d); if (o && o.r) Object.assign(n, o); } return [...hari.filter((x) => x.day !== b.day), b].sort((x, y) => (x.day < y.day ? -1 : 1)); };

// Harga harian dari berkas s/*.json (v2). Lilin hari berjalan belum selesai, jadi tidak dipakai menilai.
exports.lilin = (h) => { if (!h || h.v !== 2 || !Array.isArray(h.c) || !h.c.length) return null; const q = h.q || 1, t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); const n = h.c.length - (h.open ? 1 : 0), f = (a) => a.slice(0, n).map((x) => (x == null ? NaN : x / q)); return { t: t.slice(0, n), o: f(h.o), h: f(h.h), l: f(h.l), c: f(h.c), v: h.vol ? h.vol.slice(0, n) : undefined }; };
// Dividen dari latest.json ditaruh di indeks harinya, supaya dihitung dengan aturan yang sama seperti backtest (nasib.cjs)
exports.pasangDividen = (b, dv) => { if (!b || !dv || !dv.length) return b; const o = {}; for (const [d, a] of dv) { const i = b.t.findIndex((t) => t >= hariKe(d)); if (i >= 0 && a > 0) o[i] = (o[i] || 0) + a; } return { ...b, dv: o }; };
// ihsg: [[tanggal, penutupan]]. Pembanding: IHSG dari penutupan sebelum hari beli sampai hari jual
const gerakIhsg = (l, a, z) => { if (!l || !l.length) return null; let p = null, q = null; for (const [t, c] of l) { if (t < a) p = c; if (t <= z) q = c; else break; } return p > 0 && q > 0 && l.at(-1)[0] >= z ? r2((q / p - 1) * 100) : null; }; exports.gerakIhsg = gerakIhsg;
exports.nilai = (x, b, ihsg) => {
  if (!b) return null; const d = hariKe(x.d); let k = -1; for (let i = 0; i < b.t.length && b.t[i] <= d; i++) k = i; if (k < 0) return null; // riwayatnya tidak sampai ke hari saran
  // Pemecahan saham mengubah semua harga lama: sesuaikan rencana bila harga hari itu sekarang tercatat jauh berbeda
  const kali = b.t[k] === d && ok(b.c[k]) ? b.c[k] / x.p : 1, f = kali > 1.4 || kali < 0.7 ? kali : 1;
  const z = nasib(b, k + 1, { lo: x.lo * f, hi: x.hi * f, cut: x.cut * f, t1: x.t1 * f }); const o = { r: z.hasil, a: ok(z.akhir) ? rp(z.akhir / f) : null, pct: ok(z.pct) ? r2(z.pct) : null };
  if (z.dv > 0) o.ph = r2(z.pct - ((z.dv * 0.9) / (z.beli * BELI)) * 100); // return harga saja: IHSG tidak memuat dividen, jadi pembandingnya juga tanpa dividen
  const tg = (i) => new Date(b.t[i] * 864e5).toISOString().slice(0, 10); if (z.k !== undefined) { o.k = tg(z.k); o.h = z.hari; const g = z.j !== undefined && x.mk !== 'us' ? gerakIhsg(ihsg, tg(z.j), o.k) : null; if (g != null) o.ix = g; } return { ...o, tetap: SELESAI.includes(z.hasil) && !z.tunda };
};
// Menilai semua saran. Hasil yang sudah pasti disimpan di catatan supaya tidak berubah walau riwayat harganya kelak diubah atau hilang.
exports.rekam = (hari, ambil, ihsg) => {
  const urut = [], sudah = new Set(); for (const h of [...hari].reverse()) for (const x of h.s) { const q = x.s + '|' + x.d; if (!sudah.has(q)) { sudah.add(q); urut.push(x); } } urut.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.s < b.s ? -1 : 1));
  const sibuk = {}, daftar = [], n = { target: 0, rugi: 0, habis: 0, jalan: 0, tunggu: 0, lewat: 0, kosong: 0 }, simpan = {};
  for (const x of urut) {
    if (sibuk[x.s] && x.d <= sibuk[x.s]) continue; // saran yang sama muncul berhari-hari: dihitung sekali sampai selesai
    let z = x.r ? { r: x.r, a: x.a, pct: x.pct, k: x.k, ix: x.ix, h: x.h, ph: x.ph } : null; if (!z) { const b = x.s in simpan ? simpan[x.s] : (simpan[x.s] = ambil(x.s)); z = exports.nilai(x, b, ihsg); if (z && z.tetap) { x.r = z.r; x.a = z.a; x.pct = z.pct; for (const q of ['k', 'ix', 'h', 'ph']) if (z[q] !== undefined) x[q] = z[q]; } }
    if (!z) { n.kosong++; continue; } n[z.r]++; if (z.r === 'lewat') continue;
    sibuk[x.s] = SELESAI.includes(z.r) ? z.k : '9999'; daftar.push({ day: x.d, s: x.s, p: x.p, lo: x.lo, hi: x.hi, cut: x.cut, t1: x.t1, hasil: z.r, akhir: z.a, pct: z.pct, ...(z.k ? { k: z.k, h: z.h } : {}), ...(z.ix != null ? { ix: z.ix } : {}), ...(z.ph != null ? { ph: z.ph } : {}) });
  }
  // Ringkasan hanya dari sinyal yang sudah selesai, semua sinyal, bukan yang dipilih
  const tuntas = daftar.filter((x) => SELESAI.includes(x.hasil) && ok(x.pct)), rata = (l) => (l.length ? r2(l.reduce((a, b) => a + b, 0) / l.length) : null), untung = tuntas.filter((x) => x.pct > 0), rugi = tuntas.filter((x) => x.pct <= 0), jum = (l) => l.reduce((a, x) => a + Math.abs(x.pct), 0), adaIx = tuntas.filter((x) => ok(x.ix));
  const stat = { n: tuntas.length, menang: untung.length, rata: rata(tuntas.map((x) => x.pct)), untung: rata(untung.map((x) => x.pct)), rugi: rata(rugi.map((x) => x.pct)), pf: jum(rugi) > 0 ? r2(jum(untung) / jum(rugi)) : null, ihsg: rata(adaIx.map((x) => x.ix)), rataIx: rata(adaIx.map((x) => x.ph ?? x.pct)), nIx: adaIx.length, hari: rata(tuntas.map((x) => x.h).filter(ok)) };
  return { v: 1, stat, tanpa: hari.filter((x) => !x.s.length).length, mulai: hari.length ? hari[0].day : null, hari: hari.length, n: n.target + n.rugi + n.habis + n.jalan, ...n, daftar: daftar.reverse().slice(0, 60) };
};

if (require.main === module) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }; const OUT = arg('--out', 'site/data'), F = arg('--catatan', 'catatan.jsonl');
  const l = baca(path.join(OUT, 'latest.json')); if (!l || !l.id || !l.id.day) { console.error('CATAT GAGAL: latest.json tidak terbaca'); process.exit(1); }
  const { hari, rusak } = exports.muat(fs.existsSync(F) ? fs.readFileSync(F, 'utf8') : ''); const semua = l.demo ? hari : exports.tambah(hari, exports.baris(l)); // data contoh tidak boleh masuk rekam jejak
  const o = { ...exports.rekam(semua, (s) => (/^[A-Z0-9.-]+$/i.test(s) ? exports.pasangDividen(exports.lilin(baca(path.join(OUT, 's', s + '.json'))), (l.stocks.find((x) => x.s === s) || {}).dv) : null), (baca(path.join(OUT, 'asli.json')) || {}).ihsg), at: Date.now() };
  if (!l.demo) tulis(F, [...rusak, ...semua.map((x) => JSON.stringify(x))].join('\n') + '\n'); tulis(path.join(OUT, 'rekam.json'), JSON.stringify(o));
  console.log(`catat: ${semua.length} hari${l.demo ? ' (data contoh, tidak dicatat)' : ''}, ${o.n} saran terbeli: target ${o.target}, rugi ${o.rugi}, habis waktu ${o.habis}, berjalan ${o.jalan}; menunggu ${o.tunggu}, tidak terbeli ${o.lewat}, tanpa data ${o.kosong}${rusak.length ? `, ${rusak.length} baris rusak dibiarkan` : ''}`);
}
