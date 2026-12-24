/* Mesin "Racik aturan sendiri". Satu berkas dipakai tiga kali: di halaman, di Web Worker (menguji semua saham tanpa membuat layar macet), dan di tes. Tidak menyentuh layar.
   Aturan mainnya: syarat dibaca saat penutupan, jual belinya di pembukaan hari bursa berikutnya, biaya dihitung, dan data dibelah dua menurut tanggal. */
'use strict';
if (typeof TK === 'undefined' && typeof importScripts === 'function') importScripts('teknikal.js');
const RK = (() => {
  const T = typeof TK !== 'undefined' ? TK : require('./teknikal.js'), ada = Number.isFinite, n1 = (x) => String(x).replace('.', ','), MULAI = 200, GESER = 240, TEPI = .15, BIAYA = { beli: .0015, jual: .0025 };
  // Tiap syarat: p = pilihannya, t = kalimatnya, balik = kalimat syarat kebalikannya (dipakai kalau memilih "jual saat berbalik")
  const SYARAT = {
    rata: { n: 'Rata-rata harga', p: { a: [['atas', 'Di atas'], ['bawah', 'Di bawah']], n: [[20, '20 hari'], [50, '50 hari'], [200, '200 hari']] }, baku: { a: 'atas', n: 200 }, q: 'Harga di atas rata-ratanya berarti sedang condong naik.', t: (x) => `harga di ${x.a} rata-rata ${x.n} hari`, balik: (x) => `harga kembali ke ${x.a === 'atas' ? 'bawah' : 'atas'} rata-rata ${x.n} hari`, s: (x) => `${x.a === 'atas' ? 'Di atas' : 'Di bawah'} rata-rata ${x.n}` },
    rsi: { n: 'RSI', p: { a: [['bawah', 'Di bawah'], ['atas', 'Di atas']], v: [[20, '20'], [30, '30'], [40, '40'], [50, '50'], [60, '60'], [70, '70']] }, baku: { a: 'bawah', v: 30 }, q: 'RSI di bawah 30 berarti turunnya sudah terlalu cepat. Di atas 70, naiknya yang terlalu cepat.', t: (x) => `RSI di ${x.a} ${x.v}`, balik: (x) => (x.a === 'bawah' ? `RSI naik ke ${Math.max(55, x.v + 15)}` : `RSI turun ke bawah ${x.v - 10}`), s: (x) => `RSI di ${x.a} ${x.v}` },
    tembus: { n: 'Tembus tertinggi', p: { n: [[20, '20 hari'], [50, '50 hari'], [100, '100 hari'], [200, '200 hari']] }, baku: { n: 50 }, q: 'Harga ditutup lebih tinggi dari harga tertinggi sekian hari sebelumnya.', t: (x) => `harga menembus tertinggi ${x.n} hari`, balik: (x) => `harga jebol terendah ${x.n / 2} hari`, s: (x) => `Tembus ${x.n} hari` },
    volume: { n: 'Transaksi ramai', p: { x: [[1.5, '1,5 kali'], [2, '2 kali'], [3, '3 kali'], [5, '5 kali']] }, baku: { x: 2 }, q: 'Dibanding rata-rata transaksi 20 hari sebelumnya.', t: (x) => `transaksi minimal ${n1(x.x)} kali biasanya`, s: (x) => `Ramai ${n1(x.x)}x` },
    macd: { n: 'MACD', p: { a: [['positif', 'Sedang naik'], ['baru', 'Baru berbalik naik']] }, baku: { a: 'baru' }, q: 'MACD mengukur dorongan naik dari dua rata-rata harga.', t: (x) => (x.a === 'baru' ? 'MACD baru berbalik naik' : 'MACD sedang naik'), balik: () => 'MACD berbalik turun', s: (x) => (x.a === 'baru' ? 'MACD berbalik naik' : 'MACD naik') },
    bb: { n: 'Dasar Bollinger', p: { a: [['dekat', 'Dekat dasarnya'], ['bawah', 'Di bawah dasarnya']] }, baku: { a: 'bawah' }, q: 'Bollinger adalah jalur gerak yang biasa. Di dasarnya, harga sedang rendah dibanding 20 hari terakhir.', t: (x) => (x.a === 'dekat' ? 'harga dekat dasar jalur Bollinger' : 'harga di bawah jalur Bollinger'), balik: () => 'harga kembali ke tengah jalur Bollinger', s: () => 'Dasar Bollinger' },
  };
  const JUAL = {
    cut: { n: 'Batas rugi', p: [[0, 'Tanpa'], [5, '5%'], [8, '8%'], [15, '15%'], ['a2', '2x gerak']], t: (v) => (v === 'a2' ? 'rugi dua kali gerak hariannya' : `rugi ${v}%`), s: (v) => (v === 'a2' ? 'rugi 2x gerak' : `rugi ${v}%`) },
    target: { n: 'Ambil untung', p: [[0, 'Tanpa'], [10, '10%'], [15, '15%'], [25, '25%'], [50, '50%']], t: (v) => `untung ${v}%`, s: (v) => `untung ${v}%` },
    hari: { n: 'Paling lama dipegang', p: [[0, 'Bebas'], [5, '5 hari'], [10, '10 hari'], [20, '20 hari'], [60, '60 hari']], t: (v) => `sudah ${v} hari bursa`, s: (v) => `${v} hari` },
    balik: { n: 'Saat syaratnya berbalik', p: [[0, 'Tidak'], [1, 'Ya, jual']] },
  };
  const bisaBalik = (r) => r.beli.some((x) => SYARAT[x.j].balik);
  // Racikan dari simpanan atau cadangan tidak dipercaya begitu saja: yang tidak ada di daftar pilihan dibuang
  const bersih = (r) => { if (!r || !Array.isArray(r.beli)) return null; const beli = [], sama = new Set(); for (const x of r.beli) { const d = x && Object.hasOwn(SYARAT, x.j) && SYARAT[x.j]; if (!d || beli.length >= 3) continue; const o = { j: x.j }; for (const k in d.p) o[k] = d.p[k].some((q) => q[0] === x[k]) ? x[k] : d.baku[k]; const id = x.j === 'rata' ? x.j + o.n : x.j; if (sama.has(id)) continue; sama.add(id); beli.push(o); } if (!beli.length) return null; const o = { beli }; for (const k in JUAL) o[k] = JUAL[k].p.some((q) => q[0] === r[k]) ? r[k] : 0; if (o.balik && !bisaBalik(o)) o.balik = 0; return o; };
  const kunci = (r) => JSON.stringify([r.beli.map((x) => Object.keys(SYARAT[x.j].p).reduce((a, k) => a + ':' + x[k], x.j)).sort(), r.cut, r.target, r.hari, r.balik]);
  const sah = (r) => !!r && r.beli.length > 0 && !!(r.cut || r.target || r.hari || (r.balik && bisaBalik(r)));
  const rangkai = (a, k) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')}${a.length > 2 ? ',' : ''} ${k} ${a.at(-1)}`);
  const kata = (r) => { const j = []; for (const k of ['cut', 'target', 'hari']) if (r[k]) j.push(JUAL[k].t(r[k])); if (r.balik) for (const x of r.beli) if (SYARAT[x.j].balik) j.push(SYARAT[x.j].balik(x)); return { beli: rangkai(r.beli.map((x) => SYARAT[x.j].t(x)), 'dan'), jual: rangkai(j, 'atau') }; };
  const judul = (r) => r.beli.map((x) => SYARAT[x.j].s(x)).join(' + '), sub = (r) => { const j = []; for (const k of ['cut', 'target', 'hari']) if (r[k]) j.push(JUAL[k].s(r[k])); if (r.balik) j.push('berbalik'); return 'Jual: ' + rangkai(j, 'atau'); };

  const urai = (h) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); return Object.assign({}, h, { t }); };
  // Deret dihitung sekali lalu diingat di datanya, jadi racikan berikutnya jauh lebih cepat
  const deret = (d, k, f) => { const m = d.m_ || (d.m_ = {}); return m[k] || (m[k] = f()); };
  const puncak = (a, n, cari) => { const o = new Array(a.length).fill(NaN), q = []; for (let i = 0; i < a.length; i++) { if (i >= n) { while (q.length && q[0] < i - n) q.shift(); o[i] = a[q[0]]; } while (q.length && (cari > 0 ? a[q[q.length - 1]] <= a[i] : a[q[q.length - 1]] >= a[i])) q.pop(); q.push(i); } return o; }; // tertinggi atau terendah n hari SEBELUM hari i
  const uji1 = { // [syarat beli terpenuhi, sudah berbalik]
    rata: (d, x) => { const m = deret(d, 'm' + x.n, () => T.sma(d.c, x.n)), a = x.a === 'atas'; return [(i) => (a ? d.c[i] > m[i] : d.c[i] < m[i]), (i) => (a ? d.c[i] < m[i] : d.c[i] > m[i])]; },
    rsi: (d, x) => { const r = deret(d, 'rsi', () => T.rsi(d.c)), a = x.a === 'atas', y = a ? x.v - 10 : Math.max(55, x.v + 15); return [(i) => (a ? r[i] > x.v : r[i] < x.v), (i) => (a ? r[i] < y : r[i] >= y)]; },
    tembus: (d, x) => { const h = deret(d, 'h' + x.n, () => puncak(d.h, x.n, 1)), l = deret(d, 'l' + x.n / 2, () => puncak(d.l, x.n / 2, -1)); return [(i) => d.c[i] > h[i], (i) => d.c[i] < l[i]]; },
    volume: (d, x) => { const v = deret(d, 'v20', () => T.sma(d.vol, 20)); return [(i) => v[i - 1] > 0 && d.vol[i] >= x.x * v[i - 1], null]; },
    macd: (d, x) => { const h = deret(d, 'macd', () => T.macd(d.c).h); return [x.a === 'baru' ? (i) => h[i] > 0 && h[i - 1] <= 0 : (i) => h[i] > 0, (i) => h[i] < 0]; },
    bb: (d, x) => { const b = deret(d, 'bb', () => T.bb(d.c)); return [x.a === 'dekat' ? (i) => b.a[i] > b.b[i] && (d.c[i] - b.b[i]) / (b.a[i] - b.b[i]) <= .1 : (i) => d.c[i] < b.b[i], (i) => d.c[i] >= b.m[i]]; },
  };
  const syarat = (d, r) => { const l = r.beli.map((x) => uji1[x.j](d, x)), b = l.map((x) => x[1]).filter(Boolean); return { masuk: (i) => l.every((x) => x[0](i)), balik: (i) => b.some((f) => f(i)) }; };

  /* Satu saham, baris A sampai B-1. Posisi yang masih terbuka di ujung dihitung dijual di penutupan terakhir, supaya yang sedang rugi tidak disembunyikan */
  const jalan = (d, r, A, B, { beli, jual } = BIAYA) => {
    const { masuk, balik } = syarat(d, r), at = r.cut === 'a2' ? deret(d, 'atr', () => T.atr(d)) : null, tx = [], kurva = []; let kas = 1, lbr = 0, p = null, mau = false, sebab = '', hari = 0;
    for (let i = A; i < B; i++) {
      const h = d.o[i] > 0 ? d.o[i] : d.c[i - 1], bisa = d.vol[i] > 0; // tanpa transaksi hari itu, tidak ada yang bisa membeli atau menjual
      if (p && mau && bisa) { kas = lbr * h * (1 - jual); tx.push([p.i, i, p.h, h, kas / p.k - 1, sebab]); lbr = 0; p = null; mau = false; } else if (!p && mau && bisa && i < B - 1) { p = { i, h, k: kas, cut: r.cut === 'a2' ? h - 2 * at[i - 1] : r.cut ? h * (1 - r.cut / 100) : 0, t: r.target ? h * (1 + r.target / 100) : Infinity }; lbr = (kas * (1 - beli)) / h; kas = 0; mau = false; }
      const c = d.c[i]; if (p) { hari++; sebab = c <= p.cut ? 'rugi' : c >= p.t ? 'target' : r.balik && balik(i) ? 'balik' : r.hari && i - p.i + 1 >= r.hari ? 'hari' : ''; mau = !!sebab; } else mau = masuk(i); kurva.push(kas + lbr * c);
    }
    if (p) { const c = d.c[B - 1]; kas = lbr * c * (1 - jual); tx.push([p.i, B - 1, p.h, c, kas / p.k - 1, 'akhir']); kurva[kurva.length - 1] = kas; }
    const p0 = d.o[A] > 0 ? d.o[A] : d.c[A], diam = kurva.map((_, i) => ((1 - beli) * d.c[A + i]) / p0); if (diam.length) diam[diam.length - 1] *= 1 - jual; let top = 1, turun = 0; for (const v of kurva) { top = Math.max(top, v); turun = Math.min(turun, v / top - 1); }
    return { tx, kurva, diam, turun, hari, akhir: kas, akhirDiam: diam.length ? diam[diam.length - 1] : 1 };
  };
  const tengah = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; }, rata = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  /* Asal beli: semua transaksi digeser bersama sekian hari (melingkar), sahamnya, banyaknya, dan lama pegangnya tetap. Digeser bersama karena saham sering naik turun
     berbarengan; mengacak satu-satu membuat racikan tampak lebih hebat dari kenyataannya.
     Geseran pendek dilewati (TEPI): beli sedikit sebelum RSI jatuh ke bawah 30 pasti rugi, jadi itu bukan hari sembarang. l: [{o: harga buka jendelanya, tx: [[masuk, lama]]}] */
  const acak = (l, { beli, jual } = BIAYA, G = GESER) => { const f = (1 - beli) * (1 - jual), sebar = [], menang = []; for (let g = 1; g <= G; g++) { let s = 0, m = 0, n = 0; for (const { o, tx } of l) { const L = o.length, k = Math.round((TEPI + (1 - 2 * TEPI) * (g / (G + 1))) * L); for (const [e, h] of tx) { const a = (e + k) % (L - 1), b = a + h, x = (b <= L - 1 ? o[b] / o[a] : (o[L - 1] / o[a]) * (o[b - L + 1] / o[0])) * f - 1; s += x; if (x > 0) m++; n++; } } if (n) { sebar.push(s / n); menang.push(m / n); } } return { sebar, menang }; };
  const ekor = (z) => { const t = 1 / (1 + .2316419 * Math.abs(z)), p = .3989423 * Math.exp((-z * z) / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? p : 1 - p; }; // peluang sebaran normal di atas z

  const belah = (l) => { let a = Infinity, z = -Infinity; for (const d of l) if (d.t.length > MULAI + 60) { a = Math.min(a, d.t[MULAI]); z = Math.max(z, d.t[d.t.length - 1]); } return ada(a) ? { dari: a, tengah: Math.round((a + z) / 2), sampai: z } : null; };
  /* l: daftar saham. Hasilnya dua paruh dengan tolok ukur yang sama, supaya racikan yang hanya menghafal data lama ketahuan */
  const uji = (l, r, biaya = BIAYA) => {
    const B = belah(l); if (!B) return null; const paruh = { lama: [], baru: [] };
    for (const d of l) { const n = d.t.length, q0 = d.t.findIndex((t) => t >= B.tengah), q = q0 < 0 ? n : Math.max(MULAI, q0); for (const [k, a, z] of [['lama', MULAI, q], ['baru', q, n]]) if (z - a >= 60) { const h = jalan(d, r, a, z, biaya); paruh[k].push({ s: d.s, h, o: d.o.slice(a, z).map((x, i) => (x > 0 ? x : d.c[a + i])), tx: h.tx.map((x) => [x[0] - a, Math.max(1, x[1] - x[0])]) }); } }
    const o = { ...B, saham: l.length }; for (const k in paruh) { const p = paruh[k], tx = p.flatMap((x) => x.h.tx), net = tx.map((x) => x[4]), A = acak(p.filter((x) => x.tx.length), biaya), m = rata(A.sebar), sd = A.sebar.length > 5 ? Math.sqrt(rata(A.sebar.map((x) => (x - m) ** 2))) : 0, me = rata(net);
      o[k] = { n: net.length, untung: net.filter((x) => x > 0).length, rata: me, tengah: tengah(net), lama: rata(tx.map((x) => x[1] - x[0])), pegang: p.length ? rata(p.map((x) => x.h.hari / x.h.kurva.length)) : 0, akhir: rata(p.map((x) => x.h.akhir)), diam: rata(p.map((x) => x.h.akhirDiam)), turun: p.length === 1 ? p[0].h.turun : null, saham: p.length, acak: m, acakUntung: rata(A.menang), sebar: A.sebar, z: sd > 0 && net.length > 1 ? (me - m) / sd : null, kalahkan: A.sebar.length ? A.sebar.filter((x) => x < me).length / A.sebar.length : null, sebab: tx.reduce((a, x) => ((a[x[5]] = (a[x[5]] || 0) + 1), a), {}) }; }
    if (l.length === 1) { const p = [paruh.lama[0], paruh.baru[0]].filter(Boolean), k = [], g = []; let a = 1, b = 1; for (const x of p) { k.push(...x.h.kurva.map((v) => v * a)); g.push(...x.h.diam.map((v) => v * b)); a = k.at(-1); b = g.at(-1); } Object.assign(o, { kurva: k, kurvaDiam: g, tx: p.flatMap((x) => x.h.tx) }); }
    return o;
  };
  // Saham yang memenuhi semua syarat beli di penutupan terakhir. Yang datanya sudah basi tidak ikut
  const kini = (l, r) => { const z = Math.max(...l.map((d) => d.t[d.t.length - 1])); return { t: z, l: l.filter((d) => d.t.length > MULAI && z - d.t[d.t.length - 1] <= 4 && d.vol[d.vol.length - 1] > 0 && syarat(d, r).masuk(d.t.length - 1)).map((d) => d.s) }; };
  /* Putusan. Makin banyak racikan dicoba, makin tinggi syarat lolosnya (batas 5% dibagi banyaknya percobaan), karena satu di antara banyak percobaan pasti tampak bagus */
  // Peluangnya diambil dari dua cara hitung, dan dipakai yang lebih pelit
  const putusan = (h, coba = 1) => {
    const a = h.lama, b = h.baru, min = h.saham > 1 ? 30 : 10; if (!b || b.n < min || b.z == null) return { k: 'kurang', t: 'Terlalu jarang untuk dinilai', q: `Di data baru hanya ada ${b ? b.n : 0} jual beli. Perlu minimal ${min}.` };
    const sisa = (x) => 1 - (x.kalahkan ?? 0), p = Math.max(ekor(b.z), sisa(b)), lama = a && a.z > 1 && sisa(a) < .2; if (b.z < -1.65 && sisa(b) > .95) return { k: 'buruk', t: 'Lebih buruk dari asal beli', q: 'Di data baru, hari belinya justru merugikan.' };
    if (p < .05 / Math.max(1, coba) && lama) return b.rata > 0 ? { k: 'baik', t: 'Ada tanda baik', q: 'Lebih baik dari asal beli di data lama maupun data baru. Tetap bisa gagal di masa depan.' } : { k: 'rugi', t: 'Lebih baik dari asal beli, tetapi tetap rugi', q: 'Rata-rata jual belinya masih minus sesudah biaya.' };
    if (p < .05) return { k: 'mungkin', t: 'Mungkin hanya kebetulan', q: lama ? `Hasilnya di atas asal beli, tetapi belum cukup kuat sesudah ${coba} racikan dicoba.` : 'Bagus di data baru, tetapi tidak di data lama. Yang benar-benar bekerja biasanya bagus di keduanya.' };
    if (a && a.z > 1.65 && sisa(a) < .05) return { k: 'pudar', t: 'Bagus di data lama, hilang di data baru', q: 'Itu tanda racikannya hanya cocok dengan masa lalu.' };
    return { k: 'belum', t: 'Belum lebih baik dari asal beli', q: 'Hari beli pilihan racikan ini tidak lebih baik dari hari sembarang.' };
  };
  const kebetulan = (n) => 1 - .95 ** Math.max(0, n); // peluang minimal satu dari n racikan yang tak berguna tetap lolos batas 5%

  /* Mengambil riwayat semua saham, enam sekaligus. Yang sudah diambil disimpan di memori selama aplikasi terbuka */
  const gudang = new Map(); const ambilSemua = async (kode, alamat, maju, berhenti = () => false) => { let i = 0, n = 0, gagal = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < kode.length && !berhenti()) { const s = kode[i++]; if (!gudang.has(s)) try { const x = await fetch(`${alamat}${encodeURIComponent(s)}.json`); if (!x.ok) throw 0; const d = urai(await x.json()); if (!Array.isArray(d.c) || d.c.length !== d.t.length) throw 0; gudang.set(s, d); } catch (e) { gagal++; } maju && maju(++n, kode.length); } })); return { l: kode.map((s) => gudang.get(s)).filter(Boolean), gagal }; };
  return { SYARAT, JUAL, MULAI, BIAYA, bersih, kunci, sah, kata, judul, sub, bisaBalik, urai, syarat, jalan, acak, uji, kini, putusan, kebetulan, belah, ambilSemua, gudang, ekor };
})();
if (typeof module !== 'undefined') module.exports = RK;
/* Pekerja latar: {id, kode, alamat, daftar: [racikan], uji: true/false} -> kemajuan, lalu satu hasil per racikan */
if (typeof document === 'undefined' && typeof importScripts === 'function') { let kini = 0; onmessage = async ({ data: m }) => { if (m.alamat && new URL(m.alamat, location.href).origin !== location.origin) return; kini = m.id; if (m.batal) return; if (m.segar) RK.gudang.clear(); try { const { l, gagal } = await RK.ambilSemua(m.kode, m.alamat, (n, dari) => { if (kini === m.id) postMessage({ id: m.id, maju: n, dari }); }, () => kini !== m.id); if (kini !== m.id) return; if (l.length < m.kode.length * .6) throw new Error('data'); postMessage({ id: m.id, selesai: m.daftar.map((r) => ({ uji: m.uji ? RK.uji(l, r) : null, kini: RK.kini(l, r) })), gagal, n: l.length }); } catch (e) { if (kini === m.id) postMessage({ id: m.id, galat: String(e && e.message) }); } }; }
