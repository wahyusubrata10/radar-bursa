/* Penjaga jadwal. Jadwal bawaan GitHub sering telat berjam-jam atau tidak jalan sama sekali, jadi alur kecil ini (jaga.yml) memeriksa sendiri
   kapan pembaruan terakhir dimulai, lalu memicu update.yml bila sudah waktunya. Hanya menunggu selama jam bursa Indonesia; di luar itu langsung selesai. */
const fs = require('fs'), path = require('path');
const MNT = 6e4, JAM = 36e5, HARI = 864e5;
exports.JEDA = 25; // menit antar pembaruan di jam bursa

// Kalender libur BEI hanya ditulis sekali, di site/app.js. Kalau barisnya tidak terbaca, semua hari kerja dianggap hari bursa: paling-paling ada pembaruan yang tidak perlu
exports.libur = (teks = fs.readFileSync(path.join(__dirname, '../site/app.js'), 'utf8')) => {
  const b = (teks.match(/^const LIBUR = new Set\(\[(.*?)\]\)/m) || [])[1] || '', o = new Set(b.match(/\b20\d\d-\d\d-\d\d\b/g) || []), m = b.match(/\.\.\.'([^']+)'\.split\(' '\)\.map\(\(x\) => '(20\d\d)-' \+ x\)/);
  if (m) for (const x of m[1].split(' ')) o.add(`${m[2]}-${x}`); return o;
};

/* kini, akhir: ms. akhir = waktu mulai pembaruan terakhir (yang sedang antre atau berjalan dihitung mulai sekarang).
   Hasil: { picu: perlu memicu sekarang, tunggu: masih jam jaga, periksa lagi nanti } */
exports.putuskan = (kini, akhir, libur = new Set()) => {
  const d = new Date(kini), tgl = d.toISOString().slice(0, 10), nol = Date.parse(tgl), hari = d.getUTCDay(), m = (kini - nol) / MNT, a = (akhir - nol) / MNT;
  // Bursa Indonesia: 09.00-16.00 WIB = 02.00-09.00 UTC. Harga penutupan dianggap lengkap 16.20 WIB, jadi harus ada satu pembaruan sesudahnya
  if (hari > 0 && hari < 6 && !libur.has(tgl) && m >= 60 && m < 660) {
    if (m < 125) return { picu: false, tunggu: true };
    if (m >= 562) return { picu: a < 562, tunggu: false };
    return { picu: m - a >= exports.JEDA, tunggu: true };
  }
  // Bursa Amerika: closing lengkap 21.05 UTC (sampai 01.00 UTC hari berikutnya). Cukup satu pembaruan
  const tutup = m < 60 ? nol - HARI + 21 * JAM + 10 * MNT : nol + 21 * JAM + 10 * MNT, ht = new Date(tutup).getUTCDay();
  if (kini >= tutup && ht > 0 && ht < 6) return { picu: akhir < tutup, tunggu: false };
  return { picu: false, tunggu: false };
};

// runs: dari API GitHub. Pembaruan yang gagal tetap dihitung, supaya kegagalan tidak dipicu ulang tiap menit
exports.akhir = (runs, kini) => Math.max(0, ...runs.map((r) => (r.status !== 'completed' ? kini : Date.parse(r.run_started_at || r.created_at) || 0)));

if (require.main === module) (async () => {
  const repo = process.env.GITHUB_REPOSITORY, api = async (p, o) => { const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${p}`, { ...o, headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(2e4) }); if (!r.ok) throw new Error(`${p.split('?')[0]}: ${r.status}`); return r.status === 204 ? null : r.json(); };
  const picu = (w) => api(`${w}/dispatches`, { method: 'POST', body: '{"ref":"main"}' }), sampai = Date.now() + 11 * MNT, lb = exports.libur(); let gagal = 0;
  for (;;) {
    let x = { tunggu: true }; try { const kini = Date.now(), j = await api('update.yml/runs?branch=main&per_page=10'); x = exports.putuskan(kini, exports.akhir(j.workflow_runs, kini), lb); if (x.picu) { await picu('update.yml'); console.log(new Date().toISOString(), 'pembaruan dipicu'); } gagal = 0; }
    catch (e) { console.log('::warning::' + e.message); if (++gagal > 4) throw e; }
    if (!x.tunggu) return console.log('di luar jam jaga, selesai'); if (Date.now() >= sampai) break; await new Promise((r) => setTimeout(r, MNT));
  }
  await picu('jaga.yml'); console.log('giliran berikutnya diantrekan');
})().catch((e) => { console.error(e); process.exit(1); });
