/* Penjaga jadwal. Jadwal bawaan GitHub sering telat berjam-jam atau tidak jalan sama sekali, jadi alur kecil ini (jaga.yml) memeriksa sendiri
   kapan pembaruan terakhir dimulai, lalu memicu update.yml bila sudah waktunya. Hanya menunggu di hari bursa Indonesia, dari pagi sampai data penutupan masuk; di luar itu langsung selesai. */
const fs = require('fs'), path = require('path');
const MNT = 6e4, JAM = 36e5, HARI = 864e5;
exports.JEDA = 25; // menit antar pembaruan di jam bursa

// Kalender libur BEI hanya ditulis sekali, di site/app.js. Kalau barisnya tidak terbaca, semua hari kerja dianggap hari bursa: paling-paling ada pembaruan yang tidak perlu
exports.libur = (teks = fs.readFileSync(path.join(__dirname, '../site/app.js'), 'utf8')) => {
  const b = (teks.match(/^const LIBUR = new Set\(\[(.*?)\]\)/m) || [])[1] || '', o = new Set(b.match(/\b20\d\d-\d\d-\d\d\b/g) || []), m = b.match(/\.\.\.'([^']+)'\.split\(' '\)\.map\(\(x\) => '(20\d\d)-' \+ x\)/);
  if (m) for (const x of m[1].split(' ')) o.add(`${m[2]}-${x}`); return o;
};

/* kini: ms. x.mulai = waktu mulai pembaruan terakhir (yang antre atau berjalan dihitung mulai sekarang), x.sukses = waktu mulai pembaruan terakhir yang berhasil.
   Hasil: { picu: perlu memicu sekarang, tunggu: masih jam jaga, periksa lagi nanti }.
   Jam jaga: 05.00-18.00 WIB (22.00-11.00 UTC) di hari bursa. Mulainya jauh sebelum bursa buka karena rantai ini sendiri dihidupkan jadwal GitHub yang sering telat */
exports.putuskan = (kini, x, libur = new Set()) => {
  const tgl = (t) => new Date(t).toISOString().slice(0, 10), bursa = (t) => new Date(t).getUTCDay() % 6 > 0 && !libur.has(tgl(t)), nol = Date.parse(tgl(kini)), m = (kini - nol) / MNT, a = (x.mulai - nol) / MNT, lewat = (kini - x.mulai) / MNT;
  // Bursa Amerika: closing lengkap 21.05 UTC. Harus ada satu pembaruan yang berhasil sesudahnya; yang gagal diulang tiap 30 menit sampai 01.00 UTC (Sabtu sampai 10.00, karena sesudah itu tidak ada pembaruan sampai Senin)
  const sabtu = new Date(nol).getUTCDay() === 6, tutup = (m < (sabtu ? 600 : 60) ? nol - HARI : nol) + 21 * JAM + 10 * MNT, as = kini >= tutup && new Date(tutup).getUTCDay() % 6 > 0 && x.sukses < tutup, picuAS = as && (x.mulai < tutup || lewat >= 30);
  if (m >= 1320) return { picu: picuAS, tunggu: as || bursa(nol + HARI) };
  if (m >= 660) return { picu: picuAS, tunggu: as };
  if (!bursa(nol)) return { picu: picuAS, tunggu: as };
  // Bursa Indonesia: 09.00-16.00 WIB = 02.00-09.00 UTC
  if (m < 125) return { picu: picuAS, tunggu: true };
  // Harga penutupan lengkap 16.20 WIB: harus ada satu pembaruan yang berhasil sesudahnya; yang gagal diulang tiap 10 menit
  if (m >= 562) { const beres = x.sukses >= nol + 562 * MNT; return { picu: !beres && (a < 562 || lewat >= 10), tunggu: !beres }; }
  return { picu: lewat >= exports.JEDA, tunggu: true };
};

// runs: dari API GitHub
exports.akhir = (runs, kini) => { const w = (r) => Date.parse(r.run_started_at || r.created_at) || 0; return { mulai: Math.max(0, ...runs.map((r) => (r.status !== 'completed' ? kini : w(r)))), sukses: Math.max(0, ...runs.filter((r) => r.status === 'completed' && r.conclusion === 'success').map(w)) }; };

const tidur = (n) => new Promise((r) => setTimeout(r, n));
exports.ulang = async (f, n = 4, jeda = 5000) => { for (let i = 1; ; i++) try { return await f(); } catch (e) { console.log(`::warning::${e.message}`); if (i >= n) throw e; await tidur(jeda * i); } };

if (require.main === module) (async () => {
  const repo = process.env.GITHUB_REPOSITORY, api = async (p, o) => { const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${p}`, { ...o, headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(1e4) }); if (!r.ok) throw new Error(`${p.split('?')[0]}: ${r.status}`); return r.status === 204 ? null : r.json(); };
  const picu = (w) => exports.ulang(() => api(`${w}/dispatches`, { method: 'POST', body: '{"ref":"main"}' })), sampai = Date.now() + 10 * MNT, lb = exports.libur();
  for (;;) {
    // Kalau GitHub tidak menjawab, lamanya jaga tetap ditentukan jam saja, supaya rantainya tidak putus
    const kini = Date.now(); let x = { mulai: kini, sukses: 0 }; try { x = exports.akhir((await exports.ulang(() => api('update.yml/runs?branch=main&per_page=20'), 2)).workflow_runs, kini); } catch (e) {}
    const y = exports.putuskan(kini, x, lb); if (y.picu) try { await picu('update.yml'); console.log(new Date().toISOString(), 'pembaruan dipicu'); } catch (e) {}
    if (!y.tunggu) return console.log('di luar jam jaga, selesai'); if (Date.now() >= sampai) break; await tidur(MNT);
  }
  await picu('jaga.yml'); console.log('giliran berikutnya diantrekan');
})().catch((e) => { console.error(e); process.exit(1); });
