// Push notification ke HP pemilik. Dijalankan sesudah situs terbit. node pipeline/dorong.cjs --catatan .catatan/dorong.json
// Kunci dan alamat HP hanya ada di GitHub Secrets (NOTIF, NOTIF2). Isi portofolio tidak pernah ada di sini: HP sendiri yang mencocokkan harga dengan alert-nya.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const b64 = (b) => Buffer.from(b).toString('base64url'), buf = (s) => Buffer.from(s, 'base64url');
const TUJUAN = /^(?:fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

// Teks dari layar aktivasi di aplikasi: {v,e: alamat, k: kunci HP, a: auth, x,y,d: kunci pengirim}
exports.bacaKode = (t) => {
  let j; try { j = JSON.parse(buf(String(t).trim().replace(/^fs1\./, '')).toString('utf8')); } catch (e) { return null; }
  if (!j || j.v !== 1 || !['e', 'k', 'a', 'x', 'y', 'd'].every((q) => typeof j[q] === 'string')) return null; let u; try { u = new URL(j.e); } catch (e) { return null; }
  if (u.protocol !== 'https:' || !TUJUAN.test(u.hostname) || u.port || u.username || buf(j.k).length !== 65 || buf(j.a).length !== 16 || buf(j.d).length !== 32) return null; return j;
};
exports.sidik = (j) => crypto.createHash('sha256').update(j.e).digest('hex').slice(0, 16);

// RFC 8291 (aes128gcm). kunci dan garam hanya diisi saat diuji
exports.bungkus = (isi, k, a, { kunci, garam } = {}) => {
  const e = crypto.createECDH('prime256v1'); if (kunci) e.setPrivateKey(kunci); else e.generateKeys(); const as = e.getPublicKey(), ua = buf(k), salt = garam || crypto.randomBytes(16), h = (s, i, info, n) => Buffer.from(crypto.hkdfSync('sha256', i, s, info, n));
  const ikm = h(buf(a), e.computeSecret(ua), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as]), 32), c = crypto.createCipheriv('aes-128-gcm', h(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), h(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12));
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096); return Buffer.concat([salt, rs, Buffer.from([as.length]), as, c.update(Buffer.concat([Buffer.from(isi), Buffer.from([2])])), c.final(), c.getAuthTag()]);
};
// RFC 8292 (VAPID)
exports.tanda = (j, kini = Date.now()) => {
  const p = `${b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64(JSON.stringify({ aud: new URL(j.e).origin, exp: Math.floor(kini / 1000) + 12 * 3600, sub: 'https://wahyusubrata10.github.io/radar-bursa/' }))}`;
  const k = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: j.x, y: j.y, d: j.d }, format: 'jwk' }); return `vapid t=${p}.${b64(crypto.sign('sha256', Buffer.from(p), { key: k, dsaEncoding: 'ieee-p1363' }))}, k=${b64(Buffer.concat([Buffer.from([4]), buf(j.x), buf(j.y)]))}`;
};

// Dua kali sehari di hari bursa: sesudah sesi I dan sesudah penutupan. Dilewati bila datanya bukan dari hari ini.
// Push penutupan menunggu sampai closing hari ini masuk status alert (l.id.th), supaya alert teknikal tidak tertinggal sehari. Paling lama sampai 17.40 WIB
exports.giliran = (l, kini = Date.now()) => { const w = new Date(kini + 7 * 36e5), d = w.toISOString().slice(0, 10), m = w.getUTCHours() * 60 + w.getUTCMinutes(); if (l.id.day !== d || l.demo) return ''; const at = new Date(l.at + 7 * 36e5), a = at.getUTCHours() * 60 + at.getUTCMinutes(); return a >= 975 && m >= 975 ? (l.jalan || l.id.th && l.id.th.at(-1) !== d && m < 1060 ? '' : d + ' tutup') : a >= 720 && m >= 720 && m < 815 ? d + ' sesi1' : ''; };
exports.pesan = (l, j) => ({ j, p: l.id.ix.p, d: l.id.ix.d, naik: l.id.adv, turun: l.id.dec, day: l.id.day });

exports.kirim = async (j, isi, f = fetch) => { const r = await f(j.e, { method: 'POST', redirect: 'error', headers: { TTL: '14400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: exports.tanda(j) }, body: exports.bungkus(JSON.stringify(isi), j.k, j.a), signal: AbortSignal.timeout(15000) }); return r.status; };
// st: {sidik: {salam, slot, mati}} disimpan di cabang catatan. Isinya hanya sidik jari alamat, bukan alamatnya
exports.jalan = async (l, kode, st, f, kini = Date.now()) => {
  const o = { ...st }, lapor = [], g = exports.giliran(l, kini); for (const [i, t] of kode.entries()) {
    if (!t || !t.trim()) continue; const nm = `perangkat ${i + 1}`, j = exports.bacaKode(t); if (!j) { lapor.push(`${nm}: isi secret tidak dikenali`); continue; } const id = exports.sidik(j), x = (o[id] = { ...o[id] }); if (x.mati) { lapor.push(`${nm}: perlu aktivasi ulang dari aplikasi`); continue; }
    const jenis = !x.salam ? 'salam' : g && x.slot !== g ? g.split(' ')[1] : ''; if (!jenis) { lapor.push(`${nm}: belum waktunya`); continue; }
    try { const s = await exports.kirim(j, exports.pesan(l, jenis), f); if (s >= 200 && s < 300) { if (jenis === 'salam') x.salam = 1; if (g) x.slot = g; } else if (s === 404 || s === 410) x.mati = 1; lapor.push(`${nm}: ${jenis}, status ${s}`); } catch (e) { lapor.push(`${nm}: ${jenis}, gagal terkirim (${e.name})`); } // alamatnya tidak pernah dicetak
  } return { st: o, lapor };
};
if (require.main === module) (async () => {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return path.resolve(i < 0 ? path.join(__dirname, '..', d) : process.argv[i + 1]); }, F = arg('--catatan', 'dorong.json'), l = JSON.parse(fs.readFileSync(path.join(arg('--out', 'site/data'), 'latest.json'), 'utf8')), kode = [process.env.NOTIF, process.env.NOTIF2];
  if (!kode.some(Boolean)) return console.log('push: belum diaktifkan'); let st = {}; try { st = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) {} const r = await exports.jalan(l, kode, st); fs.writeFileSync(F, JSON.stringify(r.st) + '\n'); console.log('push: ' + r.lapor.join('; '));
})().catch((e) => { console.error('PUSH GAGAL: ' + e.name); process.exit(1); });
