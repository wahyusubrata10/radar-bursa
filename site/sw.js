// Kerangka dari simpanan (instan), data dari internet dulu lalu simpanan bila gagal.
importScripts('ingat.js', 'alert-hitung.js');
const V = 'yh-__BUILD__', DATA = 'yh-data';
const SHELL = ['./', 'index.html', 'app.css', 'ios.css', 'ios.js', 'gerak.js', 'teknikal.js', 'logika.js', 'lajur.js', 'indikator-hitung.js', 'grafik.js', 'indikator.js', 'peta.js', 'putar-hitung.js', 'putar.js', 'band-hitung.js', 'band.js', 'dca-hitung.js', 'dca.js', 'kalku-hitung.js', 'kalku.js', 'dividen-hitung.js', 'dividen.js', 'musim-hitung.js', 'musim.js', 'movers-hitung.js', 'movers.js', 'sebar-hitung.js', 'sebar.js', 'bagger-hitung.js', 'bagger.js', 'meja-hitung.js', 'meja.js', 'twin-hitung.js', 'twin.js', 'bursa-hitung.js', 'bursa.js', 'arus-hitung.js', 'arus.js', 'lain.js', 'rapor-hitung.js', 'rapor.js', 'xray-hitung.js', 'xray.js', 'catat-hitung.js', 'catat.js', 'jurnal-hitung.js', 'jurnal.js', 'acara-hitung.js', 'acara.js', 'studio-hitung.js', 'studio.js', 'brief-hitung.js', 'brief.js', 'plg.js', 'pola-hitung.js', 'pola.js', 'candle-hitung.js', 'candle.js', 'scan-hitung.js', 'scan.js', 'mtf-hitung.js', 'mtf.js', 'pairs-hitung.js', 'pairs.js', 'sentimen-hitung.js', 'sentimen.js', 'stres-hitung.js', 'stres.js', 'yield-hitung.js', 'yield.js', 'trail-hitung.js', 'trail.js', 'rakit-hitung.js', 'rakit.js', 'tema-hitung.js', 'tema.js', 'dinding-hitung.js', 'dinding.js', 'sasaran-hitung.js', 'sasaran.js', 'strategi-hitung.js', 'strategi.js', 'skor-hitung.js', 'skor.js', 'sebelah.js', 'keuangan-hitung.js', 'keuangan.js', 'analisis-hitung.js', 'analisis.js', 'daftar-hitung.js', 'daftar.js', 'laba-hitung.js', 'laba.js', 'compare-hitung.js', 'compare.js', 'temukan-hitung.js', 'temukan.js', 'susun.js', 'alert-hitung.js', 'alert.js', 'sambung.js', 'rumah-hitung.js', 'rumah.js', 'alat.js', 'ingat.js', 'fitur.js', 'pro.js', 'latihan.js', 'lapor.js', 'kenapa.js', 'pilih-hitung.js', 'cek-hitung.js', 'cek.js', 'cekbeli-hitung.js', 'cekbeli.js', 'dorong.js', 'jalur.css', 'jalur.js', 'jalur-pasang.js', 'peluang.js', 'jalan.json', 'kalimat.js', 'racik-kerja.js', 'racik.js', 'asli-hitung.js', 'posisi-hitung.js', 'cadang.js', 'asli.js', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'fonts/mona-sans.woff2'];
// Alamatnya diberi tanda versi, supaya server perantara tidak mungkin memberi berkas versi lama. Satu saja gagal, versi ini batal dan yang lama tetap dipakai
const isi = async () => { const r = await Promise.all(SHELL.map(async (u) => { const x = await fetch(`${u}?v=${V}`, { cache: 'no-cache' }); if (!x.ok) throw new Error(u); return [u, x]; })), c = await caches.open(V); await Promise.all(r.map(([u, x]) => c.put(u, x))); };
// Kalau simpanannya terhapus (misalnya oleh aplikasi lain di alamat yang sama), diisi lagi begitu ada internet
let pulih = null; const sembuh = () => (pulih ||= isi().catch(() => {}).then(() => { pulih = null; }));
self.addEventListener('install', (e) => e.waitUntil(isi().then(() => caches.open(DATA)).then((c) => c.add('data/latest.json').catch(() => {})).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('yh-') && x !== V && x !== DATA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/data/')) { const key = u.origin + u.pathname; e.respondWith((async () => { const c = await caches.open(DATA), old = await c.match(key);
    // Berkas yang terpotong di jalan tidak boleh menimpa simpanan yang baik. Kalau sinyal menggantung, simpanan tampil dulu.
    const net = fetch(e.request, AbortSignal.timeout ? { signal: AbortSignal.timeout(9000) } : {}).then(async (r) => { if (!r.ok) throw r.status === 404 ? r : 0; JSON.parse(await r.clone().text()); await c.put(key, r.clone()); return r; });
    e.waitUntil(net.catch(() => {})); if (!old) return net.catch((x) => (x instanceof Response ? x : Response.error())); // 404: berkasnya memang tidak ada, bukan koneksi
    const simpan = (n) => { const h = new Headers(old.headers); h.set('x-simpanan', n); return new Response(old.body, { status: 200, headers: h }); };
    return new Promise((ok) => { const t = setTimeout(() => ok(simpan('2')), 2500); net.then((r) => { clearTimeout(t); ok(r); }, () => { clearTimeout(t); ok(simpan('1')); }); }); })()); return; }
  const buka = e.request.mode === 'navigate', ada = caches.match(buka ? 'index.html' : e.request, { ignoreSearch: true, cacheName: V }); e.respondWith(ada.then((r) => r || fetch(e.request))); if (buka) e.waitUntil(ada.then((r) => r || sembuh()));
});

// Pengingat di latar: Android membangunkan pekerja ini sesekali. Daftar pengingat dititipkan halaman di laci 'ingat' dan tidak pernah dikirim ke mana pun.
const JUDUL = { salam: 'Push notification aktif', sesi1: 'Sesi I selesai', tutup: 'Bursa tutup' }, N2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }), PS = (x) => `${Math.abs(x) < .05 ? '' : x > 0 ? '+' : '−'}${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(x))}%`;
const baca = async (c, f) => { const r = await c.match(new URL(f, self.registration.scope).href); return r ? r.json() : null; }, tulis = (c, f, v) => c.put(new URL(f, self.registration.scope).href, new Response(JSON.stringify(v)));
async function cekHarga(dorong) {
  const c = await caches.open('ingat'), d = await baca(c, 'daftar'); if (!d || (!d.nyala && !dorong) || Notification.permission !== 'granted') return;
  const r = await fetch(new URL('data/latest.json', self.registration.scope), { cache: 'no-cache' }); if (!r.ok) return; const simpan = r.clone(), j = await r.json(); if (!j || j.v !== 2 || !Array.isArray(j.stocks)) return;
  await (await caches.open(DATA)).put(new URL('data/latest.json', self.registration.scope).href, simpan);
  // Emiten di luar daftar utama hanya diambil kalau memang dipegang atau punya alert. Berkasnya sama untuk semua orang
  const ada = new Set(j.stocks.map((s) => s.s)); if ([...(d.milik || []), ...(d.alarm || [])].some((x) => !ada.has(x.s)) || (d.riil || []).some((k) => !ada.has(k))) try { const henti = new AbortController(); setTimeout(() => henti.abort(), 7000); const x = await fetch(new URL('data/lain.json', self.registration.scope), { cache: 'no-cache', signal: henti.signal }), l = x.ok ? await x.json() : null; if (l && l.v === 1 && Array.isArray(l.d)) j.stocks.push(...l.d.filter((s) => !ada.has(s.s) && s.p > 0)); } catch (e) {}
  const { baru, sudah } = INGAT.baru([...INGAT.cek(d, j.stocks), ...AH.cek(d.teknikal, j)], await baca(c, 'sudah')), kirim = AH.terbaru(baru); if (baru.length) { const k = (await baca(c, 'kena')) || {}; for (const x of baru) if (/^[ak]:/.test(x.id)) k[x.id] = { t: Date.now(), p: x.p || 0 }; for (const id in k) if (Date.now() - k[id].t > 60 * 864e5) delete k[id]; await tulis(c, 'kena', k); }
  await tulis(c, 'sudah', sudah);
  const o = { icon: 'icons/icon-192.png', lang: 'id' };
  if (dorong) { const i = j.stocks.reduce((a, s) => ((a[s.s] = s), a), {}), l = [...new Set([...(d.milik || []).map((x) => x.s), ...(d.riil || [])])].map((k) => i[k]).filter((s) => s && !s.old); dorong.milik = l.sort((a, b) => a.d - b.d).slice(0, 4).map((s) => `${s.s} ${PS(s.d)}`).join(', '); }
  if (kirim.length > 3) return self.registration.showNotification(`${kirim.length} alert terpicu`, { ...o, body: kirim.map((x) => x.judul).join('. '), tag: 'banyak' });
  for (const x of kirim) await self.registration.showNotification(x.judul, { ...o, body: x.isi, tag: x.id, data: { s: x.s } });
}
// Push dari GitHub Actions. Isinya hanya data pasar; alert dan portofolio dicocokkan di sini. Tiap push wajib menampilkan notifikasi
async function terimaDorong(e) {
  let p = {}; try { p = e.data ? e.data.json() : {}; } catch (x) {} const m = {}, c = await caches.open('ingat'); await tulis(c, 'dorong', { t: Date.now() }).catch(() => {}); if (p.j !== 'salam') await Promise.race([cekHarga(m).catch(() => {}), new Promise((r) => setTimeout(r, 12000))]);
  const pasar = Number.isFinite(p.p) && Number.isFinite(p.d) ? `IHSG ${N2.format(p.p)} (${PS(p.d)}). ${p.naik} saham naik, ${p.turun} turun.` : 'Data terbaru tersedia.';
  await self.registration.showNotification(JUDUL[p.j] || 'Fin Sabana', { body: p.j === 'salam' ? 'Ringkasan pasar dan alert dikirim setelah sesi I dan penutupan.' : `${pasar}${m.milik ? `\nPosisi: ${m.milik}` : ''}`, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'id', tag: 'pasar' });
}
self.addEventListener('push', (e) => e.waitUntil(terimaDorong(e)));
self.addEventListener('periodicsync', (e) => { if (e.tag === 'cek-harga') e.waitUntil(cekHarga()); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); const s = e.notification.data && e.notification.data.s; e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window' }); if (l[0]) { await l[0].focus(); if (s) l[0].postMessage({ buka: s }); return; } await self.clients.openWindow(new URL(s ? `./#s=${s}` : './', self.registration.scope)); })()); });
