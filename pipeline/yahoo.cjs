// Pengambil data Yahoo Finance: sopan (jeda, ulang bertahap) dan menyimpan cookie yang diminta endpoint laporan keuangan.
const UA = 'Mozilla/5.0'; // tanda pengenal umum; tidak menyamar sebagai peramban tertentu
let next = 0; const GAP = 120; // jeda antar permintaan (ms) supaya tidak membebani sumber
let cookie = '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
exports.get = async (url, as = 'json') => {
  let r, err;
  for (let k = 0; k < 4; k++) {
    err = null; const at = Math.max(Date.now(), next); next = at + GAP; if (at > Date.now()) await sleep(at - Date.now());
    try {
      r = await fetch(url, { headers: Object.assign({ 'User-Agent': UA, Accept: '*/*' }, cookie ? { Cookie: cookie } : {}), signal: AbortSignal.timeout(20000) });
      const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
      if (sc.length && /yahoo/.test(url)) cookie = sc.map((c) => c.split(';')[0]).join('; ');
      if (r.status !== 429 && r.status < 500) break;
    } catch (e) { err = e; }
    if (k < 3) await sleep(1200 * 2 ** k);
  }
  if (err) throw err;
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return as === 'json' ? r.json() : r.text();
};
