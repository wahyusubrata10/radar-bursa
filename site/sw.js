// Kerangka dari simpanan (instan), data dari internet dulu lalu simpanan bila gagal.
const V = 'yh-__BUILD__', DATA = 'yh-data';
const SHELL = ['./', 'index.html', 'app.css', 'gerak.js', 'grafik.js', 'peta.js', 'alat.js', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'fonts/mona-sans.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => caches.open(DATA)).then((c) => c.add('data/latest.json').catch(() => {})).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('yh-') && x !== V && x !== DATA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/data/')) { const key = u.origin + u.pathname; e.respondWith((async () => { const c = await caches.open(DATA), old = await c.match(key);
    // Berkas yang terpotong di jalan tidak boleh menimpa simpanan yang baik. Kalau sinyal menggantung, simpanan tampil dulu.
    const net = fetch(e.request, AbortSignal.timeout ? { signal: AbortSignal.timeout(9000) } : {}).then(async (r) => { if (!r.ok) throw 0; JSON.parse(await r.clone().text()); await c.put(key, r.clone()); return r; });
    e.waitUntil(net.catch(() => {})); if (!old) return net.catch(() => Response.error());
    const simpan = (n) => { const h = new Headers(old.headers); h.set('x-simpanan', n); return new Response(old.body, { status: 200, headers: h }); };
    return new Promise((ok) => { const t = setTimeout(() => ok(simpan('2')), 2500); net.then((r) => { clearTimeout(t); ok(r); }, () => { clearTimeout(t); ok(simpan('1')); }); }); })()); return; }
  e.respondWith(caches.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true, cacheName: V }).then((r) => r || fetch(e.request)));
});
