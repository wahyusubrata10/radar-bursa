// Pengambil data Yahoo Finance: sopan (jeda, ulang bertahap) dan menyimpan cookie yang diminta endpoint laporan keuangan.
const fs = require('fs'), path = require('path');
const UA = 'Mozilla/5.0'; // tanda pengenal umum; tidak menyamar sebagai peramban tertentu
let next = 0; const GAP = 120; // jeda antar permintaan (ms) supaya tidak membebani sumber
let cookie = '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* Sekring untuk Yahoo, satu untuk harga dan satu untuk laporan keuangan supaya gangguan di yang satu tidak mematikan yang lain.
   Putus bila beberapa permintaan berturut-turut gagal total (jaringan, 429, atau 5xx), atau bila waktu yang habis menunggu jawaban gagal sudah terlalu lama walau gagalnya berselang-seling. Sesudah putus, sisanya langsung ditolak.
   Tandanya berupa berkas yang terikat pada satu jalan: langkah berikutnya di jalan yang sama cukup mencoba sekali, jalan berikutnya mulai dari awal */
const TANDA = process.env.YAHOO_TANDA || path.join(__dirname, '..', '.cache', 'yahoo-mati'), BATAS = 4, TUNGGU = +process.env.YAHOO_TUNGGU || 24e4, UMUR = 20 * 6e4, JALAN = process.env.GITHUB_RUN_ID || '';
const sekring = (nama) => { const f = `${TANDA}-${nama}`; let curiga = false; try { const [t, j] = fs.readFileSync(f, 'utf8').split('|'); curiga = Date.now() - t < UMUR && j === JALAN; } catch (e) {} return { nama, f, curiga, gagal: 0, tunggu: 0, mati: false }; };
const HARGA = sekring('harga'), LAPOR = sekring('laporan'), pilih = (u) => (!/^https:\/\/query[12]\.finance\.yahoo\.com\//.test(u) ? null : /\/finance\/chart\//.test(u) ? HARGA : LAPOR);
const putus = (y) => { if (y.mati) return; y.mati = true; console.log(`Yahoo (${y.nama}) tidak menjawab, permintaan berikutnya dihentikan`); try { fs.mkdirSync(path.dirname(y.f), { recursive: true }); fs.writeFileSync(y.f, `${Date.now()}|${JALAN}`); } catch (e) {} };
// Dua alamat Yahoo melayani data yang sama. Percobaan ulang bergantian di antara keduanya
exports.lain = (u, k) => (k % 2 && pilih(u) ? u.replace(/^https:\/\/query([12])/, (_, n) => `https://query${n === '1' ? 2 : 1}`) : u);
exports.get = async (url, as = 'json') => {
  const y = pilih(url), tolak = () => new Error('Yahoo tidak menjawab'); if (y && y.mati) throw tolak();
  const kali = y && y.curiga ? 1 : 4; let r, err, isi = '';
  for (let k = 0; k < kali; k++) {
    err = null; const at = Math.max(Date.now(), next); next = at + GAP; if (at > Date.now()) await sleep(at - Date.now()); const mulai = Date.now();
    try {
      r = await fetch(exports.lain(url, k), { headers: Object.assign({ 'User-Agent': UA, Accept: '*/*' }, cookie ? { Cookie: cookie } : {}), signal: AbortSignal.timeout(k ? 12000 : 20000) });
      const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
      if (sc.length && /yahoo/.test(url)) cookie = sc.map((c) => c.split(';')[0]).join('; ');
      if (r.status !== 429 && r.status < 500) { if (r.ok) isi = await r.text(); if (y) y.tunggu += Math.max(0, Date.now() - mulai - 3000); break; } // isinya bisa tersendat sesudah header datang, jadi dibaca di sini. Jawaban yang sah tetapi sangat lambat ikut dihitung
    } catch (e) { err = e; }
    const jeda = k < kali - 1 ? 1200 * 2 ** k : 0; if (y) { y.tunggu += Date.now() - mulai + jeda; if (y.tunggu >= TUNGGU) putus(y); if (y.mati) break; }
    if (jeda) await sleep(jeda);
  }
  if (y) {
    if (y.tunggu >= TUNGGU) putus(y);
    if (err || r.status === 429 || r.status >= 500) { if (++y.gagal >= (y.curiga ? 1 : BATAS)) putus(y); }
    else { y.gagal = 0; if (y.curiga) { y.curiga = false; try { fs.rmSync(y.f, { force: true }); } catch (e) {} } }
  }
  if (err) throw err;
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return as === 'json' ? JSON.parse(isi) : isi;
};
