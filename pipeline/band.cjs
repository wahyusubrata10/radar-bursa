// Valuation band 3 tahun: harga per laba 12 bulan (PER) dan per nilai buku (PBV) terhadap riwayat saham itu sendiri.
// Hasilnya data/n/<KODE>.json, kecil dan hanya diminta saat tab Fundamental dibuka. Semua dari simpanan harga5.json, hargaus5.json, dan fund.json.
// Jebakan yang dijaga: laporan baru dipakai setelah jeda publikasi, jumlah saham dari sumber sudah disesuaikan stock split, laba negatif tidak punya PER,
// empat kuartal harus berurutan, dan emiten yang melapor dalam USD dikalikan kurs hari itu.
const { jk: JK } = require('./emiten.cjs');
const fs = require('fs'), path = require('path');
const { LAG, sahamJanggal } = require('./fund.cjs');
const HARI = 864e5, ke = (t) => Math.floor(Date.parse(t) / HARI), tgl = (d) => new Date(d * HARI).toISOString().slice(0, 10), sig = (x) => +x.toPrecision(7);
const JANGKA = exports.JANGKA = 1096, CAKUP = .95, TUA = 560;

/* Laba 12 bulan: laporan tahunan, angka trailing, lalu jumlah empat kuartal yang benar-benar berurutan. Tiap tanggal buku dipakai sekali.
   Hasil [[hari berlaku, tanggal buku, nilai]] menurut tanggal buku */
exports.laba12 = (d, k, am) => {
  const m = new Map(), q = d['quarterly' + k] || [], isi = (t, jeda, x) => { if (!m.has(t)) m.set(t, [ke(t) + jeda, t, x]); };
  for (const [t, x] of d['annual' + k] || []) isi(t, am ? LAG.quarterly : LAG.annual, x); for (const [t, x] of d['trailing' + k] || []) isi(t, LAG.trailing, x);
  for (let i = 3; i < q.length; i++) { const a = q.slice(i - 3, i + 1), rapat = a.every((x, j) => !j || Math.abs(ke(x[0]) - ke(a[j - 1][0]) - 91) < 12); if (rapat) isi(q[i][0], LAG.quarterly, a.reduce((s, x) => s + x[1], 0)); }
  return [...m.values()].sort((a, b) => (a[1] < b[1] ? -1 : 1));
};
// Pos neraca (ekuitas, jumlah saham): tahunan didahulukan kalau tanggalnya sama
exports.neraca = (d, k, am) => { const m = new Map(); for (const p of ['annual', 'quarterly']) for (const [t, x] of d[p + k] || []) if (!m.has(t)) m.set(t, [ke(t) + LAG[am ? 'quarterly' : p], t, x]); return [...m.values()].sort((a, b) => (a[1] < b[1] ? -1 : 1)); };

/* Nilai per lembar yang diketahui publik, berubah hanya pada hari berlakunya: [[hari, tanggal buku, nilai per lembar]].
   Laporan paling akhir yang sudah ada di sumber berarti sudah terbit, jadi berlaku paling lambat hari ini (kini) */
exports.perLembar = (pos, saham, kini, kali = 1) => {
  const maju = (l) => l.map(([h, t, x], i) => [i === l.length - 1 ? Math.min(h, kini) : h, t, x]), P = maju(pos), S = maju(saham), hari = [...new Set([...P, ...S].map((x) => x[0]))].filter((h) => h <= kini).sort((a, b) => a - b), o = [];
  for (const h of hari) { const a = P.filter((x) => x[0] <= h).at(-1), s = S.filter((x) => x[0] <= h).at(-1); if (!a || !s || !(s[2] > 0)) continue; const v = sig(a[2] / (s[2] * kali)), z = o.at(-1); if (z && z[1] === a[1] && z[2] === v) continue; o.push([h, a[1], v]); }
  return o;
};
/* Band = exp(rata-rata ln ± SD), dari nilai harian. n: jumlah hari bursa di jangka itu. Kurang dari 95% hari terisi: tidak ada band, hanya alasannya */
exports.pita = (l, n, kosong) => {
  const x = l.filter((v) => v > 0).map(Math.log); if (!(n > 0) || x.length < CAKUP * n) { const rugi = l.filter((v) => v != null && !(v > 0)).length; return { x: rugi > (1 - CAKUP) * n ? kosong : 'riwayat', p: Math.round((100 * (rugi > (1 - CAKUP) * n ? rugi : x.length)) / (n || 1)) }; }
  const m = x.reduce((a, b) => a + b, 0) / x.length, sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length); return { m: +Math.exp(m).toPrecision(6), sd: +sd.toPrecision(5) };
};
/* o: { s, raw: laporan mentah, t: [hari], c: [harga penutupan apa adanya], kal: [hari bursa], fx: null atau (hari) => kurs, kali: pengali lembar (split sesudah laporan terakhir), terbit: hari saham baru terbit atau 0 } */
exports.susun = (o) => {
  const { raw, t, c } = o, d = (raw && raw.d) || {}, akhir = t.at(-1), dari = akhir - JANGKA, kal = o.kal.filter((h) => h >= dari && h <= akhir), dasar = { v: 1, s: o.s, h: tgl(akhir) }, gagal = (x) => ({ ...dasar, pe: { x }, pb: { x } });
  if (sahamJanggal({ d }, o.pecah)) return gagal('saham'); // jumlah saham salah catat: rasio harian ikut salah
  const NI = d.annualNetIncomeCommonStockholders ? 'NetIncomeCommonStockholders' : 'NetIncome', L = exports.laba12(d, NI, o.am), B = exports.neraca(d, 'StockholdersEquity', o.am), S = exports.neraca(d, 'OrdinarySharesNumber', o.am);
  if (!L.length || !B.length || !S.length || akhir - ke(L.at(-1)[1]) > TUA) return gagal('laporan');
  // Saham baru terbit sesudah laporan terakhir: harganya sudah turun, jumlah sahamnya belum bertambah. Sesudah dilaporkan, jumlah barunya berlaku sejak hari terbitnya
  if (o.terbit >= dari) { const k = S.findIndex((x) => ke(x[1]) >= o.terbit); if (k < 0) return gagal('terbit'); S[k][0] = Math.min(S[k][0], o.terbit); }
  const e = exports.perLembar(L, S, akhir, o.kali || 1), b = exports.perLembar(B, S, akhir, o.kali || 1), bursa = new Set(kal), nilai = (l) => { const z = []; let k = -1; t.forEach((h, i) => { while (k + 1 < l.length && l[k + 1][0] <= h) k++; if (h < dari || !bursa.has(h)) return; z.push(k < 0 ? null : l[k][2] > 0 ? c[i] / (l[k][2] * (o.fx ? o.fx(h) : 1)) : 0); }); return z; };
  const pe = exports.pita(nilai(e), kal.length, 'rugi'), pb = exports.pita(nilai(b), kal.length, 'ekuitas'); if (pe.x && pb.x) return { ...dasar, pe, pb };
  // Satu titik tiap minggu: hari bursa terakhirnya. HP membaginya sendiri dengan nilai per lembar yang berlaku hari itu
  const mg = []; t.forEach((h, i) => { if (h < dari) return; const w = Math.floor((h + 3) / 7); if (mg.length && mg.at(-1)[0] === w) mg[mg.length - 1] = [w, h, i]; else mg.push([w, h, i]); });
  const q = mg.every((x) => Math.abs(c[x[2]] - Math.round(c[x[2]])) < 1e-6) ? 1 : 100, pakai = (l) => l.filter((x, i) => x[0] > dari || !l[i + 1] || l[i + 1][0] > dari);
  return { ...dasar, q, t0: mg[0][1], dt: mg.slice(1).map((x, i) => x[1] - mg[i][1]), c: mg.map((x) => Math.round(c[x[2]] * q)), ...(o.fx ? { k: mg.map((x) => Math.round(o.fx(x[1]))) } : {}), e: pakai(e), b: pakai(b), pe, pb };
};
// Kurs penutupan terakhir pada atau sebelum hari h
exports.kurs = (r, off = 25200) => { const l = r.t.map((t, i) => [Math.floor((t + off) / 86400), r.c[i]]).filter((x) => x[1] > 0); return (h) => { let a = 0, b = l.length - 1, k = 0; while (a <= b) { const m = (a + b) >> 1; if (l[m][0] <= h) { k = m; a = m + 1; } else b = m - 1; } return l[k][1]; }; };
/* Yahoo menyesuaikan jumlah saham di laporan lama beberapa minggu sesudah stock split. lihat: jumlah pertama yang terlihat (jumlah-saham.json, ditulis build.cjs) */
exports.belumPecah = (s, d, p, lihat = {}) => { const q = (d.quarterlyOrdinarySharesNumber || d.annualOrdinarySharesNumber || []).at(-1); if (!q) return 1; return (p || []).filter(([w, k]) => { const a = lihat[`${s} ${w}`]; return w > q[0] && !(a && a[0] === q[0] && Math.abs(q[1] / a[1] / k - 1) < .2); }).reduce((a, x) => a * x[1], 1); };

function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, OUT = arg('--out', 'site/data'), CACHE = arg('--cache', '.cache'), SIMPAN = arg('--simpan', '.cache'), mulai = Date.now();
  const baca = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } }, tulis = (m) => { fs.mkdirSync(path.join(OUT, 'n'), { recursive: true }); for (const s in m) fs.writeFileSync(path.join(OUT, 'n', s + '.json'), JSON.stringify(m[s])); };
  try {
    const J = require('./jaga.cjs'), { bersih } = require('./panjang.cjs'), L = baca(path.join(OUT, 'latest.json')); if (!L || L.demo) throw new Error(L ? 'data contoh' : 'latest.json tidak ada');
    const id = baca(path.join(CACHE, 'harga5.json')), us = baca(path.join(CACHE, 'hargaus5.json')) || {}, F = (baca(path.join(CACHE, 'fund.json')) || {}).v || {}, lihat = (baca(path.join(CACHE, 'jumlah-saham.json')) || {}).v || {}; if (!id || !id['^JKSE'] || !id['IDR=X']) throw new Error('harga lima tahun tidak ada');
    const fx = exports.kurs(id['IDR=X']), hariKe = (r, off) => r.t.map((t, i) => (r.c[i] > 0 ? Math.floor((t + off) / 86400) : 0)).filter(Boolean), kal = { id: hariKe(id['^JKSE'], 25200), us: Object.values(us).map((r) => hariKe(r, 0)).sort((a, b) => b.length - a.length)[0] || [] }, m = {}, ada = { pe: 0, pb: 0 };
    for (const x of L.stocks) {
      const am = x.mk === 'us', r = am ? us[x.s] : id[JK(x.s)], raw = F[x.s] && F[x.s].v; if (!r) continue; let kali = [];
      if (!am) { const z = { timestamp: r.t, events: r.ev || {}, indicators: { quote: [{ open: r.o, high: r.h, low: r.l, close: r.c, volume: r.v }] } }; kali = J.betulkan(z).kali; }
      const d = bersih(r, am); if (d.c.length < 60) continue;
      // Harga sebelum saham baru terbit dikembalikan ke yang sungguh terjadi, karena dikalikan jumlah saham waktu itu
      for (const [w, k] of kali) d.t.forEach((h, i) => { if (h < ke(w)) d.c[i] /= k; });
      const cur = raw && raw.cur, asing = am ? cur !== 'USD' : cur !== 'IDR' && cur !== 'USD', p = am ? x.pecah : Object.values((r.ev && r.ev.splits) || {}).filter((q) => q.numerator > 0 && q.denominator > 0).map((q) => [tgl(Math.floor((q.date + 25200) / 86400)), q.numerator / q.denominator]);
      if (!raw || asing) { m[x.s] = { v: 1, s: x.s, h: tgl(d.t.at(-1)), pe: { x: raw ? 'valuta' : 'laporan' }, pb: { x: raw ? 'valuta' : 'laporan' } }; continue; }
      const A = x.s === 'BRK-B' ? 1500 : 1; // laporannya menghitung saham kelas A: 1 kelas A = 1.500 kelas B
      const o = m[x.s] = exports.susun({ s: x.s, am, raw, pecah: p || [], t: d.t, c: d.c, kal: am ? kal.us : kal.id, fx: !am && cur === 'USD' ? fx : null, kali: exports.belumPecah(x.s, raw.d, p, lihat) * A, terbit: kali.length ? ke(kali.at(-1)[0]) : 0 }); for (const k in ada) if (!o[k].x) ada[k]++;
    }
    if (Object.keys(m).length < L.stocks.length * .6) throw new Error('saham yang terhitung terlalu sedikit'); tulis(m); fs.mkdirSync(SIMPAN, { recursive: true }); fs.writeFileSync(path.join(SIMPAN, 'band.json'), JSON.stringify(m));
    console.log(`band: ${Object.keys(m).length} saham, PER ${ada.pe}, PBV ${ada.pb}, ${((Date.now() - mulai) / 1000).toFixed(1)} detik`);
  } catch (e) { const l = baca(path.join(SIMPAN, 'band.json')); if (l && e.message !== 'data contoh') tulis(l); console.log('band gagal:', e.message, l && e.message !== 'data contoh' ? '(memakai hasil sebelumnya)' : ''); }
}
if (require.main === module) main();
