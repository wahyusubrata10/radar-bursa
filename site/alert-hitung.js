/* Hitungan alert teknikal. Dipakai bersama oleh halaman, pekerja latar (sw.js), pipeline, dan tes. Tidak menyentuh layar.
   Satu alert: {id, s: kode, k: syarat, dari: closing terakhir yang sudah terlihat saat dipasang, at: waktu, picu: [tanggal], baca}.
   Syarat k: rb (RSI di bawah), ra (RSI di atas), m50/m200 (1 menembus ke atas, -1 ke bawah), hi (breakout 55 hari), rv (RVOL di atas). Semua harus terpenuhi di closing yang sama.
   Tidak ada angka harga di dalamnya, jadi stock split sesudah alert dipasang tidak mengubah artinya. */
'use strict';
const AH = (() => {
  const ada = Number.isFinite, HARI = 5, MAJU = 20, MIN = 10, HIGH = 55, B = { a50: 1, b50: 2, a200: 4, b200: 8, hi: 16, tahan: 32 };
  const tgl = (t) => new Date(t * 864e5).toISOString().slice(0, 10), nomor = (d) => Math.round(Date.parse(d) / 864e5), n1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }), n2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  /* ---------- syarat ---------- */
  const arah = (x) => x === 1 || x === -1, SAH = { rb: (x) => ada(x) && x >= 5 && x <= 95, ra: (x) => ada(x) && x >= 5 && x <= 95, m50: arah, m200: arah, hi: (x) => x === HIGH, rv: (x) => ada(x) && x >= 1 && x <= 10 };
  // Satu kunci asing saja membatalkan seluruh alert: membuang syaratnya diam-diam akan membuat alert lebih longgar daripada yang dipasang
  const syarat = (k) => { if (!k || typeof k !== 'object' || Array.isArray(k)) return null; const o = {}; for (const x of Object.keys(k)) { if (!Object.prototype.hasOwnProperty.call(SAH, x) || !SAH[x](k[x])) return null; o[x] = k[x]; } return !Object.keys(o).length || (o.rb != null && o.ra != null) ? null : o; };
  const sama = (a, b) => Object.keys(SAH).every((x) => a[x] === b[x]);
  const TGL = /^\d{4}-\d\d-\d\d$/, sahTgl = (d) => typeof d === 'string' && TGL.test(d) && ada(Date.parse(d));
  const bersih = (l) => { const id = new Set(), o = []; for (const a of Array.isArray(l) ? l : []) { if (!a || typeof a !== 'object' || typeof a.s !== 'string' || !/^[A-Z0-9.-]{1,8}$/.test(a.s) || !ada(a.at) || a.at < 0 || !sahTgl(a.dari) || Date.parse(a.dari) > Date.now() + 2 * 864e5) continue; const k = syarat(a.k), i = String(a.id ?? '').slice(0, 24).replace(/[^\w.-]/g, ''); if (!k || !i || id.has(i)) continue; id.add(i); o.push({ id: i, s: a.s, k, dari: a.dari, at: a.at, picu: [...new Set((Array.isArray(a.picu) ? a.picu : []).filter(sahTgl))].sort().slice(-30), baca: a.baca !== false }); if (o.length === 40) break; } return o; };
  const nama = (k) => [k.hi && `Breakout ${HIGH} hari`, k.m50 && `Tembus MA50 ${k.m50 > 0 ? 'naik' : 'turun'}`, k.m200 && `Tembus MA200 ${k.m200 > 0 ? 'naik' : 'turun'}`, k.rb != null && `RSI < ${n1.format(k.rb)}`, k.ra != null && `RSI > ${n1.format(k.ra)}`, k.rv != null && `RVOL > ${n1.format(k.rv)}x`].filter(Boolean).join(' + ');

  /* ---------- penilaian satu closing: r RSI, v RVOL, b tanda. null berarti datanya belum cukup ---------- */
  const nilai = (k, r, v, b) => { if ((k.rb != null || k.ra != null) && !ada(r)) return null; if (k.rv != null && !ada(v)) return null; return !(k.rb != null && !(r < k.rb)) && !(k.ra != null && !(r > k.ra)) && !(k.rv != null && !(v > k.rv)) && !(k.hi && !(b & B.hi)) && !(k.m50 && !(b & (k.m50 > 0 ? B.a50 : B.b50))) && !(k.m200 && !(b & (k.m200 > 0 ? B.a200 : B.b200))); };
  // Menyeberang: kemarin belum terpenuhi, hari ini terpenuhi. Hari ex-date, stock split, dan hari tanpa transaksi ditahan
  const terpicu = (k, R, V, T, i) => i > 0 && !(T[i] & B.tahan) && nilai(k, R[i], V[i], T[i]) === true && nilai(k, R[i - 1], V[i - 1], T[i - 1]) === false;

  /* ---------- deret dari riwayat harga. d: {t, c, vol, open}, tahan: [tanggal ex-date dan split] ---------- */
  const deret = (d, tahan = [], tk = typeof TK === 'undefined' ? null : TK) => {
    const N = d.c.length - (d.open ? 1 : 0), potong = (a) => (a.length === N ? a : a.slice(0, N)), t = potong(d.t), c = potong(d.c), w = potong(d.vol), off = new Set(tahan.map(nomor)), m50 = tk.sma(c, 50), m200 = tk.sma(c, 200), bulat = (x, k) => (ada(x) ? Math.round(x * k) / k : NaN); // lilin hari berjalan tidak pernah ikut
    const r = tk.rsi(c).map((x) => bulat(x, 10)), v = [], b = [], atap = []; let s = 0; const antre = []; // antre: indeks calon tertinggi 55 hari, dari besar ke kecil
    for (let i = 0; i < N; i++) {
      v.push(i >= 20 && s > 0 ? bulat(w[i] / (s / 20), 100) : NaN); s += w[i]; if (i >= 20) s -= w[i - 20];
      while (antre.length && antre[0] < i - HIGH) antre.shift(); atap.push(i >= HIGH ? c[antre[0]] : NaN); while (antre.length && c[antre[antre.length - 1]] <= c[i]) antre.pop(); antre.push(i);
      let x = off.has(t[i]) || !(w[i] > 0) ? B.tahan : 0; if (i) { for (const [m, a, z] of [[m50, B.a50, B.b50], [m200, B.a200, B.b200]]) if (ada(m[i - 1])) { if (c[i - 1] <= m[i - 1] && c[i] > m[i]) x |= a; else if (c[i - 1] >= m[i - 1] && c[i] < m[i]) x |= z; } if (ada(atap[i - 1]) && c[i - 1] <= atap[i - 1] && c[i] > atap[i]) x |= B.hi; } b.push(x);
    }
    return { t, c, r, v, b, m50, m200, atap };
  };
  // Riwayat dua tahun (h) didahului bagian lama dari riwayat lima tahun (l), supaya MA200 sudah terisi sejak awal dua tahun itu. Kalau harganya tidak bertemu, h dipakai sendiri
  const sambung = (h, l) => { if (!l || !(l.q > 0) || !Array.isArray(l.t)) return h; const n = l.t.findIndex((t) => t >= h.t[0]), k = h.q / l.q; if (n < 1 || l.t[n] !== h.t[0] || Math.abs((l.c[n] * k) / h.c[0] - 1) > .01) return h; return { ...h, t: [...l.t.slice(0, n), ...h.t], c: [...l.c.slice(0, n).map((x) => x * k), ...h.c], vol: [...l.vol.slice(0, n), ...h.vol] }; };
  // Hari pertama yang semua syaratnya sudah bisa dinilai (ditambah satu, karena butuh hari sebelumnya)
  const awal = (k, D) => { let a = 0; const m = (x) => { let i = 0; while (i < x.length && !ada(x[i])) i++; a = Math.max(a, i); }; if (k.rb != null || k.ra != null) m(D.r); if (k.rv != null) m(D.v); if (k.hi) m(D.atap); if (k.m50) m(D.m50); if (k.m200) m(D.m200); return a + 1; };
  const tengah = (l) => { const b = [...l].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  // Riwayat pemicu dua tahun terakhir. bulan: panjang riwayat yang benar-benar bisa dinilai
  const riwayat = (k, D, lama = 730) => {
    const N = D.c.length, akhir = D.t[N - 1]; let a = awal(k, D); while (a < N && D.t[a] <= akhir - lama) a++; const i = []; for (let j = a; j < N; j++) if (terpicu(k, D.r, D.v, D.b, j)) i.push(j); const f = (j) => (D.c[j + 1 + MAJU] / D.c[j + 1] - 1) * 100 /* dari closing esoknya: alert baru terbaca sesudah closing */, q = i.filter((j) => j + 1 + MAJU < N).map(f);
    const o = { i, n: i.length, a, bulan: a < N ? Math.round((akhir - D.t[a]) / 30.4) : 0, sampel: q.length, med: null, semua: null }; if (q.length >= MIN) { o.med = tengah(q); const s = []; for (let j = a; j + 1 + MAJU < N; j++) s.push(f(j)); o.semua = tengah(s); } return o;
  };

  /* ---------- status ringkas di latest.json: [RSI x10, RVOL x100, tanda] untuk 6 closing terakhir. Tanggalnya di th per bursa; elemen keempat hanya bila berbeda ---------- */
  const kemas = (D) => { const N = D.c.length, a = Math.max(0, N - HARI - 1), q = (x, k) => (ada(x) ? Math.round(x * k) : null); return N < 2 ? null : { hari: D.t.slice(a).map(tgl), ta: [D.r.slice(a).map((x) => q(x, 10)), D.v.slice(a).map((x) => q(x, 100)), D.b.slice(a)] }; };
  const status = (s, L) => { const x = s && !s.old && s.ta, m = L && L[s && s.mk], h = x && (x[3] || (m && m.th)); if (!Array.isArray(x) || !Array.isArray(h) || ![0, 1, 2].every((i) => Array.isArray(x[i]) && x[i].length === h.length) || !h.every(sahTgl)) return null; return { hari: h, r: x[0].map((y) => (ada(y) ? y / 10 : NaN)), v: x[1].map((y) => (ada(y) ? y / 100 : NaN)), b: x[2] }; };
  const kejadian = (a, s, L) => { const x = status(s, L), o = []; if (x) for (let i = 1; i < x.hari.length; i++) if (x.hari[i] > a.dari && terpicu(a.k, x.r, x.v, x.b, i)) o.push([x.hari[i], x.r[i], x.v[i]]); return o; };

  /* ---------- notifikasi: hanya kode, syarat, dan angka teknikal ---------- */
  const hari = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const cek = (l, L) => { const by = {}, o = []; for (const s of (L && L.stocks) || []) by[s.s] = s; for (const a of bersih(l)) for (const [d, r, v] of kejadian(a, by[a.s], L)) o.push({ id: `k:${a.id}:${d}`, a: a.id, d, s: a.s, judul: `${a.s}: ${nama(a.k)}`, isi: `Terpicu di closing ${hari(d)}. ${[ada(r) && `RSI ${n1.format(r)}`, ada(v) && `RVOL ${n2.format(v)}x`].filter(Boolean).join(', ')}. Bukan sinyal beli.` }); return o; };
  // Beberapa kejadian dari alert yang sama menumpuk selagi HP mati: cukup yang terakhir dikabarkan
  const terbaru = (l) => { const m = Object.create(null); for (const x of l) if (x.a && (!m[x.a] || m[x.a].d < x.d)) m[x.a] = x; return l.filter((x) => !x.a || m[x.a] === x); };
  return { HARI, HIGH, MIN, MAJU, B, syarat, sama, bersih, nama, nilai, deret, sambung, riwayat, kemas, status, kejadian, cek, terbaru, tengah, tgl };
})();
if (typeof module !== 'undefined') module.exports = AH;
