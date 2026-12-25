// Pembuatan data dari ujung ke ujung dengan bursa tiruan: hasil saat Yahoo mati dibandingkan dengan hasil saat Yahoo sehat di jam yang sama
const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
const root = path.join(__dirname, '..'), akar = fs.mkdtempSync(path.join(os.tmpdir(), 'alur-')), baca = (o, f = 'latest.json') => JSON.parse(fs.readFileSync(path.join(akar, o, f), 'utf8'));
const jalan = (nama, cache, KINI, YAHOO = 'ok', CNBC = 'ok') => new Promise((ok) => { const C = path.join(akar, 'c-' + nama); if (cache) fs.cpSync(path.join(akar, 'c-' + cache), C, { recursive: true }); execFile(process.execPath, ['-r', path.join(__dirname, 'bursa-tiruan.cjs'), path.join(root, 'pipeline/build.cjs'), '--out', path.join(akar, nama)], { env: { ...process.env, KINI: KINI + ':00+07:00', YAHOO, CNBC, YH_CACHE: C, YAHOO_TANDA: path.join(C, 'mati'), GITHUB_RUN_ID: nama } }, (e, a, b) => ok({ kode: e ? e.code : 0, log: a + b })); });
const sama = (a, b, k) => { const m = Object.fromEntries(b.stocks.map((s) => [s.s, s])); for (const s of a.stocks) if (s.mk === 'id') for (const q of k) eq.deepEqual(s[q], m[s.s][q], `${s.s} ${q}`); }, BEI = (l) => l.stocks.filter((s) => s.mk === 'id'), HARGA = ['p', 'd', 'w', 'm', 'y', 'tr', 'day', 'sp', 'ar'];
test('Yahoo mati atau macet: harga, return, dan IHSG sama dengan Yahoo sehat, penilaian ditahan, dan harga lama tidak pernah terbit', async () => {
  const s0 = await jalan('senin', '', '2027-01-12T17:00'); eq.equal(s0.kode, 0, s0.log); eq.equal(baca('senin').sb, undefined);
  const [n1, m1, n2, m2] = await Promise.all([jalan('n1', 'senin', '2027-01-13T14:30'), jalan('m1', 'senin', '2027-01-13T14:30', 'mati'), jalan('n2', 'senin', '2027-01-13T16:45'), jalan('m2', 'senin', '2027-01-13T16:45', '15:05')]); for (const x of [n1, m1, n2, m2]) eq.equal(x.kode, 0, x.log);
  // Siang hari, Yahoo mati
  const A = baca('m1'), a = baca('n1'); sama(A, a, HARGA); eq.deepEqual(A.id.ix, a.id.ix); eq.deepEqual([A.id.adv, A.id.dec, A.id.day], [a.id.adv, a.id.dec, a.id.day]); eq.equal(A.sb, BEI(A).length); eq.equal(new Date(A.jalan).toISOString(), '2027-01-13T07:30:00.000Z'); eq.ok(BEI(A).every((s) => s.sb && s.nt === undefined)); eq.equal(a.jalan, undefined);
  // Sesudah closing, Yahoo berhenti pukul 15.05: yang terbit harga closing, bukan harga 15.05
  const B = baca('m2'), b = baca('n2'); sama(B, b, HARGA); eq.deepEqual(B.id.ix, b.id.ix); eq.equal(B.jalan, undefined); eq.equal(B.sb, BEI(B).length); const h = baca('m2', 's/BBCA.json'); eq.equal(h.open, 1); eq.equal(h.vol.at(-1), 0); eq.ok(h.vol.at(-2) > 0);
  // Hari kedua Yahoo mati, lalu dua sumber mati
  const [n3, m3, m4, m5] = await Promise.all([jalan('n3', 'n2', '2027-01-14T16:45'), jalan('m3', 'm1', '2027-01-14T16:45', 'mati'), jalan('m4', 'm2', '2027-01-14T16:45', 'mati', 'mati'), jalan('m5', 'senin', '2027-01-14T16:45', 'mati')]); eq.equal(n3.kode, 0, n3.log); eq.equal(m3.kode, 0, m3.log);
  const C = baca('m3'); sama(C, baca('n3'), HARGA); eq.deepEqual(C.id.ix, baca('n3').id.ix); eq.equal(baca('m3', 's/BBCA.json').open, 2); eq.ok(BEI(C).every((s) => s.v !== 'menarik' && !s.wait && /^Volume belum lengkap\. Skor dan plan memakai closing 12 Januari/.test(s.warn[0]))); eq.equal(C.id.th.at(-1), '2027-01-12');
  for (const x of [m4, m5]) { eq.equal(x.kode, 1); eq.match(x.log, /harga BEI terbaru tidak didapat dari dua sumber/); } eq.ok(!fs.existsSync(path.join(akar, 'm4'))); eq.ok(!fs.existsSync(path.join(akar, 'm5')), 'hari terlewat tanpa catatan: tidak ditebak');
  fs.rmSync(akar, { recursive: true, force: true });
});
test('kalimat stop loss hanya lewat satu pintu, supaya peringatan ex-date tidak terlewat', () => {
  const S = path.join(root, 'site'); for (const f of fs.readdirSync(S).filter((x) => x.endsWith('.js'))) for (const b of fs.readFileSync(path.join(S, f), 'utf8').split('\n')) if (/Sesuai plan: exit|exit jika tetap/i.test(b)) eq.ok(f === 'app.js' && b.startsWith('const kataExit'), `${f}: ${b.slice(0, 120)}`);
});
test('MFI dan OBV berhenti di closing terakhir yang volumenya lengkap', () => {
  const TK = require('../site/teknikal.js'), n = 260, c = Array.from({ length: n }, (_, i) => 1000 + 80 * Math.sin(i / 9) + i), d = { t: c.map((_, i) => i), o: c, h: c.map((x) => x + 9), l: c.map((x) => x - 9), c, vol: c.map((_, i) => 100 + (i % 7) * 30) }, k = (b, x) => b.find((y) => y[0] === x), z = { ...d, vol: d.vol.map((v, i) => (i >= n - 2 ? 0 : v)) }, dulu = TK.baca(d, n - 3), kini = TK.baca(z, undefined, undefined, 2);
  for (const x of ['mfi', 'obv']) eq.deepEqual(k(kini, x), k(dulu, x)); eq.deepEqual(k(kini, 'rsi'), k(TK.baca(d), 'rsi'));
});
test('alert teknikal dan money flow membuang semua lilin yang belum lengkap, bukan hanya satu', () => {
  const TKN = require('../site/teknikal.js'), n = 260, c = Array.from({ length: n }, (_, i) => Math.round(1000 + 80 * Math.sin(i / 9) + i)), d = (k, open) => ({ t0: 20000, dt: Array(k - 1).fill(1), t: c.slice(0, k).map((_, i) => 20000 + i), q: 1, open, o: c.slice(0, k), h: c.slice(0, k).map((x) => x + 9), l: c.slice(0, k).map((x) => x - 9), c: c.slice(0, k), vol: c.slice(0, k).map((_, i) => (i >= n - 2 ? 0 : 100 + (i % 7) * 30)) });
  for (const M of [require('../site/alert-hitung.js'), require('../site/arus-hitung.js')]) eq.deepEqual(JSON.stringify(M.deret(d(n, 2), [], TKN)), JSON.stringify(M.deret(d(n - 2, 0), [], TKN)));
});
