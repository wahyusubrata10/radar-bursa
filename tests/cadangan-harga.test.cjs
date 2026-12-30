const test = require('node:test'), eq = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), C = require('../pipeline/cadangan.cjs'), Y = require('../pipeline/yahoo.cjs');
const wib = (s) => Date.parse(s + '+07:00'), KINI = wib('2026-12-28T11:00:00');
const hal = ({ kode = 'BBCA.JK', p = '5,950', pc = '5,975', o = '5,950', r = '5,950 - 6,050', jam = '10:45:55', tgl = '28/12/2026' } = {}) => `<h2 class="a">BNK CENTRAL ASIA</h2><h2 class="b">${p}</h2><span>Last updated:&nbsp;${jam} WIB | ${tgl}&nbsp;| Data is</span><div type="chart" menutype="stocks" code="${kode}" title="x"></div>${[['PRICE PREV. CLOSE', pc], ['PRICE OPEN', o], ['PRICE DAY RANGE', r], ['52 - WEEK RANGE', '4,740 - 8,175']].map(([a, b]) => `<span class="t">${a}</span>\n <span class="u">\n ${b}  </span>`).join('')}<h2>999</h2>`;
const riwayat = (hari, c, s = 'BBCA.JK') => ({ meta: { symbol: s, regularMarketTime: wib(hari.at(-1) + 'T16:14:00') / 1000, regularMarketPrice: c.at(-1) }, timestamp: hari.map((d) => wib(d + 'T09:00:00') / 1000), events: {}, indicators: { quote: [{ open: [...c], high: c.map((x) => x + 50), low: c.map((x) => x - 50), close: [...c], volume: c.map(() => 100) }] } });
const H = ['2026-12-21', '2026-12-22', '2026-12-23'], x0 = C.urai(hal(), 'BBCA.JK', KINI), tutup = (r) => r.indicators.quote[0].close, tgl = (r) => r.timestamp.map((t) => new Date((t + 25200) * 1000).toISOString().slice(0, 10));

test('halaman dibaca lengkap, dan ditolak bila saham atau angkanya tidak cocok', () => {
  eq.deepEqual(x0, { p: 5950, pc: 5975, o: 5950, h: 6050, l: 5950, t: wib('2026-12-28T10:45:55') / 1000, hari: '2026-12-28' });
  eq.equal(C.urai(hal({ kode: '.JKSE', p: '5,189.205', pc: '5,186.45', o: '5,197.614', r: '5,189.205 - 5,241.207' }), '.JKSE', KINI).p, 5189.205);
  for (const [n, h] of [['saham lain', hal({ kode: 'BBRI.JK' })], ['last di luar rentang', hal({ p: '7,000' })], ['tanpa angka', hal({ p: 'N/A' })], ['nol', hal({ p: '0' })], ['jam di masa depan', hal({ jam: '15:00:00' })], ['tanpa jam', hal().replace('Last updated', 'x')], ['kosong', ''], ['bukan teks', null], ['rentang mustahil', hal({ r: '50 - 6,050', o: '50' })]]) eq.equal(C.urai(h, 'BBCA.JK', KINI), null, n);
  const k = C.urai(hal({ p: '5,975', o: '0', r: '0 - 0' }), 'BBCA.JK', KINI); eq.equal(k.o, null); eq.equal(k.p, 5975);
});
test('harga cadangan ditempel sesudah riwayat hanya bila closing sebelumnya bertemu', () => {
  const r = C.bekukan(riwayat(H, [5800, 5900, 5975]), KINI), z = C.sambung(r, x0); eq.equal(z.n, 1); eq.equal(z.cek, true); eq.deepEqual(tutup(z.r), [5800, 5900, 5975, 5950]); eq.equal(z.r.indicators.quote[0].volume.at(-1), 0); eq.equal(tutup(r).length, 3, 'simpanan tidak ikut berubah');
  eq.deepEqual([C.sambung(C.bekukan(riwayat(H, [5800, 5900, 3000]), KINI), x0)].map((q) => [q.n, q.cek]), [[0, false]]); // aksi korporasi
  eq.deepEqual([C.sambung(r, null)].map((q) => [q.n, q.cek]), [[0, false]]);
  const sama = C.sambung(r, C.urai(hal({ tgl: '23/12/2026' }), 'BBCA.JK', KINI)); eq.deepEqual([sama.n, sama.cek], [0, true]); // bursa libur: simpanan sudah lengkap
  const belum = C.sambung(r, C.urai(hal({ p: '5,975', o: '0', r: '0 - 0' }), 'BBCA.JK', KINI)); eq.deepEqual([belum.n, belum.cek], [0, true]);
});
test('hari yang terlewat diisi dari cadangan kemarin, dibetulkan dengan closing yang tertulis hari ini', () => {
  const r = C.bekukan(riwayat(['2026-12-21', '2026-12-22'], [5800, 5900]), KINI), satu = () => ['2026-12-23'];
  const z = C.sambung(r, x0, [['2026-12-23', 5900, 5950, 5875, 5925, 0]], satu); eq.equal(z.n, 2); eq.deepEqual(tutup(z.r), [5800, 5900, 5975, 5950]); eq.equal(z.r.indicators.quote[0].high[2], 5975); eq.deepEqual(tgl(z.r).slice(-2), ['2026-12-23', '2026-12-28']);
  eq.equal(C.sambung(r, x0, [['2026-12-23', 5900, 5950, 5875, 5925, 1]], satu).n, 0, 'closing pasti yang tidak bertemu berarti aksi korporasi');
  eq.equal(C.sambung(r, x0, [['2026-12-23', 5000, 5000, 5000, 5000, 0]], satu).n, 0);
});
test('hari terlewat ketahuan walau closing-nya kebetulan sama, dan harga di luar ARA/ARB ditolak', () => {
  const r = C.bekukan(riwayat(['2026-12-21', '2026-12-22'], [5800, 5975]), KINI); eq.equal(C.sambung(r, x0, [], () => ['2026-12-23']).n, 0); eq.equal(C.sambung(r, x0, [], () => null).n, 0); eq.equal(C.sambung(r, x0, [], () => []).n, 1);
  eq.equal(C.sambung(r, x0, [['2026-12-23', 5900, 5950, 5875, 5975, 0]], () => ['2026-12-23', '2026-12-24']).n, 0, 'catatan setengah hari tidak boleh ditimpa closing hari lain');
  const h = C.bekukan(riwayat(H, [5800, 5900, 5975]), KINI); eq.equal(C.sambung(h, { ...x0, o: 1195, h: 1200, l: 1190, p: 1195 }).n, 0);
  const i = C.bekukan(ix(H, [5000, 5100, 5189]), KINI), q = { ...px, pc: 5189.02 }; eq.equal(C.sambung(i, q, [], () => ['2026-12-24']).n, 1, 'libur yang tidak ada di kalender: closing IHSG yang bertemu cukup'); eq.equal(C.sambung(i, { ...px, pc: 5190 }).n, 0);
});
test('simpanan hanya memuat hari yang sudah selesai', () => {
  const r = riwayat([...H, '2026-12-28'], [1, 2, 3, 4].map((x) => x * 100)); eq.equal(C.bekukan(r, KINI).timestamp.length, 3); eq.equal(C.bekukan(r, wib('2026-12-28T16:45:00')).timestamp.length, 4); eq.equal(C.bekukan(r, KINI).meta.regularMarketPrice, undefined);
});
test('Yahoo macet bila IHSG tertinggal lebih dari satu jam sesi; istirahat siang tidak dihitung', () => {
  const x = (j, h = '2026-12-28') => ({ o: 1, hari: h, t: wib(`${h}T${j}:00`) / 1000 }), a = (s) => wib(s) / 1000;
  eq.equal(C.macet(a('2026-12-28T10:20:00'), x('10:45')), false); eq.equal(C.macet(a('2026-12-28T09:20:00'), x('10:45')), true); eq.equal(C.macet(a('2026-12-23T16:00:00'), x('09:50')), false); eq.equal(C.macet(a('2026-12-23T16:00:00'), x('10:45')), true);
  eq.equal(C.macet(a('2026-12-28T11:50:00'), x('13:45')), false); eq.equal(C.macet(a('2026-12-28T11:50:00'), x('15:00')), true); eq.equal(C.macet(a('2026-12-23T16:00:00'), x('16:00', '2026-12-23')), false); eq.equal(C.macet(a('2026-12-23T16:00:00'), null), false);
});
const penjaga = (cache, ambil, hal2, kini = KINI) => { const minta = []; return [C.buat({ cache, ambil, kini: () => kini, libur: new Set(['2026-12-24', '2026-12-25']), lihat: async (s) => { minta.push(s); return hal2[s] || null; } }), minta]; }, baru = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cad-')), bungkus = (r) => ({ chart: { result: [r] } }), mati = async () => { throw new Error('mati'); };
const IX = '^JKSE', ix = (hari, c) => riwayat(hari, c, IX), px = { p: 5200, pc: 5189, o: 5190, h: 5210, l: 5180, hari: '2026-12-28', t: wib('2026-12-28T10:45:00') / 1000 };
test('Yahoo sehat: cadangan hanya ditanya sekali, jawaban Yahoo tidak disentuh', async () => {
  const d = baru(), r = { [IX]: ix([...H, '2026-12-28'], [5000, 5100, 5189, 5199]), 'BBCA.JK': riwayat([...H, '2026-12-28'], [5800, 5900, 5975, 5950]) }; r[IX].meta.regularMarketTime = wib('2026-12-28T10:40:00') / 1000;
  const [P, minta] = penjaga(d, async (s) => bungkus(r[s]), { [IX]: px }); await P.siap(); for (const s in r) eq.equal((await P.harian(s, s)).chart.result[0], r[s]); eq.deepEqual(minta, [IX]); eq.deepEqual(P.tempel, {}); eq.equal(P.macet, false); P.simpan();
  // Jalan berikutnya Yahoo mati: riwayat dari simpanan, harga dari cadangan. Komoditas berhenti di closing terakhir
  const [Q, m2] = penjaga(d, mati, { [IX]: px, 'BBCA.JK': x0 }); await Q.siap(); await Q.harian('u', IX); const j = await Q.harian('u', 'BBCA.JK'); eq.deepEqual(tutup(j.chart.result[0]), [5800, 5900, 5975, 5950]); eq.deepEqual(Q.tempel, { 'BBCA.JK': 1, [IX]: 1 }); eq.deepEqual(m2, [IX, 'BBCA.JK']); await eq.rejects(Q.harian('u', 'XXXX.JK'), /mati/); Q.simpan();
  // Cadangan ikut mati: tidak ada yang disebut segar
  const [R] = penjaga(d, mati, {}); await R.siap(); await R.harian('u', 'BBCA.JK'); await R.harian('u', IX); eq.equal(R.segar.size, 0); eq.equal(R.lama.size, 2);
  // Besoknya masih mati: hari kemarin diambil dari catatan cadangan
  const besok = { ...x0, hari: '2026-12-29', pc: 5960, p: 6000, o: 5975, h: 6000, l: 5950, t: wib('2026-12-29T10:45:00') / 1000 }, [T] = penjaga(d, mati, { [IX]: { ...px, hari: '2026-12-29', pc: 5205, p: 5210, t: besok.t }, 'BBCA.JK': besok }, wib('2026-12-29T11:00:00')); await T.siap(); await T.harian('u', IX); eq.deepEqual(tutup((await T.harian('u', 'BBCA.JK')).chart.result[0]), [5800, 5900, 5975, 5960, 6000]); eq.equal(T.tempel['BBCA.JK'], 2);
  // Simpanan yang terlalu tua tidak dipakai
  const [V] = penjaga(d, mati, { 'BBCA.JK': besok }, wib('2027-02-28T11:00:00')); await eq.rejects(V.harian('u', 'BBCA.JK'), /mati/);
});
test('Yahoo macet setengah hari: harga siangnya dibuang, diganti cadangan', async () => {
  const r = { [IX]: ix([...H, '2026-12-28'], [5000, 5100, 5189, 5185]), 'BBCA.JK': riwayat([...H, '2026-12-28'], [5800, 5900, 5975, 5800]) }; r[IX].meta.regularMarketTime = wib('2026-12-28T09:15:00') / 1000;
  const [P] = penjaga(baru(), async (s) => bungkus(r[s]), { [IX]: px, 'BBCA.JK': x0 }); await P.siap(); eq.equal(tutup((await P.harian(IX, IX)).chart.result[0]).at(-1), 5200); eq.equal(P.macet, true); eq.deepEqual(tutup((await P.harian('BBCA.JK', 'BBCA.JK')).chart.result[0]), [5800, 5900, 5975, 5950]);
});
test('bursa libur dan Yahoo mati: tidak ada permintaan per saham', async () => {
  const d = baru(), r = { [IX]: ix(H, [5000, 5100, 5189]), 'BBCA.JK': riwayat(H, [5800, 5900, 5975]) }, lama = { ...px, hari: '2026-12-23', t: wib('2026-12-23T16:00:00') / 1000 }, k = wib('2026-12-25T11:00:00'), [P] = penjaga(d, async (s) => bungkus(r[s]), { [IX]: lama }, k); await P.siap(); for (const s in r) await P.harian(s, s); P.simpan();
  const [Q, m] = penjaga(d, mati, { [IX]: lama }, k); await Q.siap(); for (const s in r) await Q.harian(s, s); eq.deepEqual(m, [IX]); eq.equal(Q.segar.size, 2); eq.deepEqual(Q.tempel, {});
});
test('pengambil berhenti sesudah delapan kegagalan, dan halaman yang berubah bentuk dianggap gagal', async () => {
  let n = 0; const L = C.pengambil({ jeda: 0, kini: () => KINI, f: async () => { n++; return new Response('<html>halaman baru</html>'); } }); for (let i = 0; i < 12; i++) eq.equal(await L('BBCA.JK'), null); eq.equal(n, 8);
  const M = C.pengambil({ jeda: 0, kini: () => KINI, f: async (u) => { eq.match(u, /quote\/\.JKSE$/); return new Response(hal({ kode: '.JKSE' })); } }); eq.equal((await M('^JKSE')).p, 5950);
});
test('percobaan ulang bergantian di dua alamat Yahoo; sumber lain tidak diubah', () => {
  const u = 'https://query1.finance.yahoo.com/v8/x?a=query1'; eq.equal(Y.lain(u, 0), u); eq.equal(Y.lain(u, 1), 'https://query2.finance.yahoo.com/v8/x?a=query1'); eq.equal(Y.lain('https://query2.finance.yahoo.com/a', 1), 'https://query1.finance.yahoo.com/a'); eq.equal(Y.lain('https://news.google.com/rss', 1), 'https://news.google.com/rss');
});
const jalan = (t, n, isi, { url = "'https://query1.finance.yahoo.com/v8/finance/chart/A'", env = {} } = {}) => execFileSync('node', ['-e', `let k=0,g=0;const T=setTimeout;globalThis.setTimeout=(f,ms)=>T(f,0);globalThis.fetch=async(u)=>{k++;${isi}};const Y=require(${JSON.stringify(path.join(__dirname, '../pipeline/yahoo.cjs'))});(async()=>{for(let i=0;i<${n};i++)await Y.get(${url}).catch(()=>g++);console.log(k,g)})()`], { env: { ...process.env, GITHUB_RUN_ID: '7', YAHOO_TANDA: t, ...env } }).toString().trim().split('\n').at(-1), buruk = "throw new TypeError('x')", baik = "return new Response('{}')", tanda = () => path.join(baru(), 'mati');
test('sekring: Yahoo yang mati cepat ditinggal, dan langkah berikutnya di jalan yang sama hanya mencoba sekali', () => {
  const t = tanda(); eq.equal(jalan(t, 10, buruk), '16 10'); eq.ok(fs.existsSync(t + '-harga')); eq.equal(jalan(t, 10, buruk), '1 10'); eq.equal(jalan(t, 10, buruk, { env: { GITHUB_RUN_ID: '8' } }), '16 10', 'jalan berikutnya mulai dari awal'); fs.writeFileSync(t + '-harga', Date.now() + '|7'); eq.equal(jalan(t, 3, baik), '3 0'); eq.ok(!fs.existsSync(t + '-harga'));
  eq.equal(jalan(t, 10, "return new Response('',{status:404})"), '10 10'); eq.equal(jalan(t, 10, buruk, { url: "'https://news.google.com/b'" }), '40 10', 'sumber lain tidak punya sekring');
});
test('sekring: laporan keuangan yang mati tidak mematikan harga', () => {
  eq.equal(jalan(tanda(), 20, "if(/chart/.test(u))return new Response('{}');throw new TypeError('x')", { url: "i%2?'https://query1.finance.yahoo.com/v8/finance/chart/A':'https://query2.finance.yahoo.com/v10/finance/quoteSummary/A'" }), '26 10');
});
test('sekring: gagal berselang-seling tetap putus sesudah terlalu lama menunggu', () => {
  // tiap permintaan gagal sekali lalu berhasil: gagal beruntun tidak pernah tercapai. Satu kegagalan dihitung minimal 1,2 detik
  eq.equal(jalan(tanda(), 40, `if(k%2){${buruk}}${baik}`), '80 0'); const [k, g] = jalan(tanda(), 40, `if(k%2){${buruk}}${baik}`, { env: { YAHOO_TUNGGU: '6000' } }).split(' ').map(Number); eq.ok(k <= 10 && g >= 35, `${k} ${g}`);
});
test('CNBC yang menggantung dibatasi waktunya, dan simpanan yang rusak tidak menjatuhkan jalan', async () => {
  let n = 0; const L = C.pengambil({ jeda: 0, sabar: 60, f: async () => { n++; await new Promise((q) => setTimeout(q, 25)); throw new Error('habis waktu'); } }); for (let i = 0; i < 6; i++) eq.equal(await L('BBCA.JK'), null); eq.ok(n <= 3, String(n));
  for (const isi of ['', '{', '[]', '{"v":1,"d":5,"sela":{}}', '{"v":1,"d":{"BBCA.JK":{"at":1}},"sela":{"BBCA.JK":5,"^JKSE":[1]}}', '{"v":1,"d":{"BBCA.JK":null},"sela":{"BBCA.JK":[["x",1,2,3,4,0]]}}']) { const d = baru(); fs.writeFileSync(path.join(d, 'harian.json'), isi); const [P] = penjaga(d, mati, { [IX]: px }); await P.siap(); await eq.rejects(P.harian('u', 'BBCA.JK'), /mati/); const r = riwayat(H, [5800, 5900, 5975]), [Q] = penjaga(d, async () => bungkus(r), { [IX]: px }); await Q.siap(); await Q.harian('u', 'BBCA.JK'); Q.simpan(); }
});
test('Yahoo berhenti pukul 15.05: sesudah closing batasnya 15 menit', async () => {
  const k = wib('2026-12-28T16:25:00'), tes = async (jamY) => { const r = ix([...H, '2026-12-28'], [5000, 5100, 5189, 5195]); r.meta.regularMarketTime = wib(`2026-12-28T${jamY}:00`) / 1000; const [P] = penjaga(baru(), async () => bungkus(r), { [IX]: { ...px, t: wib('2026-12-28T16:00:00') / 1000 } }, k); await P.siap(); await P.harian('u', IX); return P.macet; };
  eq.equal(await tes('15:05'), true); eq.equal(await tes('15:50'), false); eq.equal(await tes('16:00'), false);
});
test('seri yang berhenti diisi sumbernya tidak dianggap harga terakhir', () => {
  const { berhenti } = require('../pipeline/jaga.cjs'), k = wib('2026-12-25T11:00:00'), t = [400, 300, 3, 2, 1].map((h) => k / 1000 - h * 86400);
  eq.equal(berhenti(t, [100, 96, null, null, null], k), true); eq.equal(berhenti(t, [100, 96, 97, null, null], k), false); eq.equal(berhenti(t, [null, null, null, null, null], k), true); eq.equal(berhenti([], [], k), true);
});
test('cadangan yang berhenti di tengah hari: bukan closing, dan tidak dipakai bila tertinggal lebih dari satu jam sesi', async () => {
  const d = baru(), r = { [IX]: ix(H, [5000, 5100, 5189]), 'BBCA.JK': riwayat(H, [5800, 5900, 5975]) }, [P] = penjaga(d, async (s) => bungkus(r[s]), {}, wib('2026-12-24T09:00:00')); for (const s in r) await P.harian(s, s); P.simpan();
  const siang = { ...px, t: wib('2026-12-28T15:20:00') / 1000 }, x = { ...x0, t: siang.t };
  const [Q] = penjaga(d, mati, { [IX]: siang, 'BBCA.JK': x }, wib('2026-12-28T16:20:00')); await Q.siap(); eq.deepEqual([Q.tutup, Q.basi], [false, false]); await Q.harian('u', IX); await Q.harian('u', 'BBCA.JK'); eq.equal(Q.tempel['BBCA.JK'], 1); Q.simpan(); eq.equal(JSON.parse(fs.readFileSync(path.join(d, 'harian.json'))).sela['BBCA.JK'][0][5], 0);
  const [R] = penjaga(d, mati, { [IX]: { ...px, t: wib('2026-12-28T14:00:00') / 1000 }, 'BBCA.JK': x }, wib('2026-12-28T16:20:00')); await R.siap(); eq.equal(R.basi, true); await R.harian('u', IX); await R.harian('u', 'BBCA.JK'); eq.equal(R.segar.size, 0); eq.deepEqual(R.tempel, {});
  const [T] = penjaga(d, mati, { [IX]: { ...px, t: wib('2026-12-28T16:00:00') / 1000 } }, wib('2026-12-28T16:20:00')); await T.siap(); eq.equal(T.tutup, true);
});
test('IHSG tidak tersambung: saham lain ikut tidak ditempel', async () => {
  const d = baru(), r = { [IX]: ix(H, [5000, 5100, 5189]), 'BBCA.JK': riwayat(H, [5800, 5900, 5975]) }, [P] = penjaga(d, async (s) => bungkus(r[s]), {}, wib('2026-12-24T09:00:00')); for (const s in r) await P.harian(s, s); P.simpan();
  const [Q] = penjaga(d, mati, { [IX]: { ...px, pc: 5300 }, 'BBCA.JK': x0 }); await Q.siap(); await Q.harian('u', IX); await Q.harian('u', 'BBCA.JK'); eq.deepEqual(Q.tempel, {}); eq.equal(Q.segar.size, 0);
});
test('stop loss saat harga cadangan: diminta cek ex-date, bukan langsung exit', () => {
  const I = require('../site/ingat.js'), m = { milik: [{ s: 'A', cut: 100, t1: 200, at: 0, r: 1 }] }, s = { s: 'A', p: 90, day: '2026-12-28' }, isi = (x) => I.cek(m, [{ ...s, ...x }])[0].isi;
  eq.match(isi({ sb: 1 }), /ex-date/); eq.doesNotMatch(isi({ dv: [['2025-06-01', 0]] }), /ex-date/);
});
test('selama harga cadangan aktif, tidak ada kalimat yang langsung menyuruh exit atau menyebut closing yang belum terjadi', () => {
  const t = fs.readFileSync(path.join(__dirname, '../site/app.js'), 'utf8'), ambil = (n) => t.match(new RegExp(`^const (?:day|jam|final|sejakData|basiHarga|kataExit) =.*$`, 'gm')).join('\n'), f = (D) => new Function('DATA', `const hariData = () => DATA.id.day; ${ambil()}; return { sejakData, final, kataExit, kataTunggu };`)(D);
  const at = wib('2026-12-28T16:30:00'), s = { day: '2026-12-28', mk: 'id' }, d = { at, id: { day: '2026-12-28' } }, A = f({ ...d, jalan: wib('2026-12-28T15:20:00') }), B = f(d);
  eq.equal(A.final({ ...s, sb: 1 }), false); eq.equal(A.final(s), true); eq.equal(B.final({ ...s, sb: 1 }), true); eq.match(A.sejakData({ ...d, at: wib('2026-12-29T08:00:00'), jalan: wib('2026-12-28T15:20:00') }), /^Data 28 Des, 15.20/); eq.match(B.sejakData({ ...d, at: wib('2026-12-29T08:00:00') }), /^Closing/);
  for (const k of ['kataExit', 'kataTunggu']) { eq.match(A[k]({ sb: 1 }), /ex-date/); eq.doesNotMatch(A[k]({ sb: 1 }), /exit/); eq.match(A[k]({}), /exit/); } for (const k of ['kataExit', 'kataTunggu']) { eq.match(A[k]({ mk: 'id', day: '2026-12-23' }), /23 Des, cek harga terbaru/); eq.doesNotMatch(A[k]({ mk: 'id', day: '2026-12-23' }), /exit/); }
});
test('sekring: jawaban yang tersendat sesudah header, dan jawaban sah yang sangat lambat, ikut dihitung', () => {
  eq.equal(jalan(tanda(), 10, "return{ok:true,status:200,headers:new Headers(),text:async()=>{throw new Error('tersendat')}}"), '16 10');
  const lambat = "const N=Date.now;let maju=globalThis.MJ||0;globalThis.MJ=maju+8000;if(!globalThis.NA){globalThis.NA=N;Date.now=()=>NA()+(globalThis.MJ||0)}return new Response('{}')", [k, g] = jalan(tanda(), 100, lambat).split(' ').map(Number); eq.ok(k > 40 && k < 60 && g === 100 - k, `${k} ${g}`);
});
