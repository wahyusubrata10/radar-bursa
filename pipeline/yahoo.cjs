// Pengambil data Yahoo Finance: sopan (jeda, ulang bertahap) dan menyimpan cookie yang diminta endpoint laporan keuangan.
const fs = require('fs'), path = require('path');
const UA = 'Mozilla/5.0'; // tanda pengenal umum; tidak menyamar sebagai peramban tertentu
let next = 0; const GAP = 120; // jeda antar permintaan (ms) supaya tidak membebani sumber
let cookie = '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* Sekring untuk Yahoo: sesudah beberapa permintaan berturut-turut gagal total (jaringan, 429, atau 5xx), sisanya langsung ditolak supaya jalannya tidak habis menunggu.
   Tandanya berupa berkas, jadi langkah berikutnya di jalan yang sama cukup mencoba sekali. Jalan 25 menit kemudian mulai dari awal lagi */
const TANDA = process.env.YAHOO_TANDA || path.join(__dirname, '..', '.cache', 'yahoo-mati'), BATAS = 4, UMUR = 20 * 6e4;
let gagal = 0, mati = false, curiga = false; try { curiga = Date.now() - +fs.readFileSync(TANDA, 'utf8') < UMUR; } catch (e) {}
exports.mati = () => mati;
const yahooKah = (u) => /^https:\/\/query[12]\.finance\.yahoo\.com\//.test(u);
// Dua alamat Yahoo melayani data yang sama. Percobaan ulang bergantian di antara keduanya
exports.lain = (u, k) => (k % 2 && yahooKah(u) ? u.replace(/^https:\/\/query([12])/, (_, n) => `https://query${n === '1' ? 2 : 1}`) : u);
exports.get = async (url, as = 'json') => {
  const y = yahooKah(url); if (y && mati) throw new Error('Yahoo tidak menjawab');
  const kali = y && curiga ? 1 : 4; let r, err;
  for (let k = 0; k < kali; k++) {
    err = null; const at = Math.max(Date.now(), next); next = at + GAP; if (at > Date.now()) await sleep(at - Date.now());
    try {
      r = await fetch(exports.lain(url, k), { headers: Object.assign({ 'User-Agent': UA, Accept: '*/*' }, cookie ? { Cookie: cookie } : {}), signal: AbortSignal.timeout(k ? 12000 : 20000) });
      const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
      if (sc.length && /yahoo/.test(url)) cookie = sc.map((c) => c.split(';')[0]).join('; ');
      if (r.status !== 429 && r.status < 500) break;
    } catch (e) { err = e; }
    if (k < kali - 1) { if (y && mati) break; await sleep(1200 * 2 ** k); }
  }
  if (y) {
    if (err || r.status === 429 || r.status >= 500) { if (++gagal >= (curiga ? 1 : BATAS) && !mati) { mati = true; console.log('Yahoo tidak menjawab, permintaan berikutnya dihentikan'); try { fs.mkdirSync(path.dirname(TANDA), { recursive: true }); fs.writeFileSync(TANDA, String(Date.now())); } catch (e) {} } }
    else { gagal = 0; if (curiga) { curiga = false; try { fs.rmSync(TANDA, { force: true }); } catch (e) {} } }
  }
  if (err) throw err;
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return as === 'json' ? r.json() : r.text();
};
