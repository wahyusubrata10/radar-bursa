/* Emiten BEI. emiten.txt: KODE|Nama|kata kunci|sektor|P (P: likuid saat daftar ini dibuat).
   Yang likuid dianalisis penuh bersama daftar inti di engine/data.js; sisanya hanya harga, chart, dan rasio (ringan.cjs), tanpa skor, plan, atau putusan.
   Emiten yang baru tercatat di bursa datang sendiri dari daftar Yahoo, diperiksa sekali sehari */
const fs = require('fs'), path = require('path');
// Kode BEI yang sama dengan kode saham AS di aplikasi (COIN: Indokripto dan Coinbase) memakai akhiran .JK, supaya harga, laporan, dan posisi keduanya tidak tertukar
const AS = new Set(Object.values(require('./names.cjs').US).join(' ').split(' ')), kunci = (s) => (AS.has(s) ? s + '.JK' : s);
exports.jk = (s) => (s.endsWith('.JK') ? s : s + '.JK'); // kode aplikasi -> simbol Yahoo
exports.kode = (y) => kunci(y.replace(/\.JK$/, '')); // simbol Yahoo -> kode aplikasi
exports.MASUK = 1e9; exports.KELUAR = 5e8; exports.UMUR = 120; exports.MAKS = 180; // median nilai transaksi 20 hari, dan panjang riwayat yang dibutuhkan mesin
// Papan Akselerasi: batas naik dan turun harian 10%, tetapi bukan lelang berkala. Cocok dengan gerak harganya sejak 20 Oktober 2026
exports.AKSELERASI = new Set('AMMS BMBL CASH CHIP EURO FLMC GRPM HAJJ HBAT IBOS IDEA ISAP KING KLIN LFLO LMAX LOPI LUCY MANG MEJA MGLV MSIE NANO NAYZ NINE OLIV PACK PGJO PLAN PPGL RCCC RELF RUNS SMKM SOFA SPRE UDNG WGSH WIDI'.split(' '));
const SEK = { Energy: 'E', 'Consumer Defensive': 'P', 'Financial Services': 'K', 'Consumer Cyclical': 'N', Industrials: 'I', 'Basic Materials': 'B', 'Real Estate': 'R', Technology: 'T', Utilities: 'F', 'Communication Services': 'T', Healthcare: 'S' };
exports.urai = (teks) => Object.fromEntries(teks.split('\n').filter((l) => /^[A-Z]{4}\|/.test(l)).map((l) => { const [s, n, k, sek, p] = l.trim().split('|'); return [kunci(s), { n, k: k || '', sek, p: p === 'P' }]; }));
exports.DAFTAR = exports.urai(fs.readFileSync(path.join(__dirname, 'emiten.txt'), 'utf8'));
// Nama dari Yahoo dirapikan: tanpa PT, Tbk, (Persero), dan tanda baca di ujung
exports.rapi = (n) => String(n || '').replace(/^\s*PT\.?\s+/i, '').replace(/[\s,(]*\b(Tbk|Persero|Terbuka)\b\.?\)?/gi, '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').replace(/[\s.,(]+$/, '').trim().slice(0, 60);
// Jawaban pencarian Yahoo -> { KODE: { n, sek, p, d } }. Hanya saham biasa BEI: empat huruf
exports.cari = (j) => { const o = {}; for (const x of j?.finance?.result?.[0]?.documents || []) { const m = /^([A-Z]{4})\.JK$/.exec(x.symbol); if (!m || (x.quoteType && x.quoteType !== 'equity')) continue; const p = x.regularMarketPrice?.raw, d = x.regularMarketPercentChange?.raw; o[kunci(m[1])] = { n: exports.rapi(x.shortName), sek: SEK[x.industryName] || 'I', p: p > 0 ? p : null, d: Number.isFinite(d) ? d : null }; } return o; };
/* Kode yang dianalisis penuh di luar daftar inti. stat: { KODE: { v: median nilai transaksi 20 hari, v60: 60 hari, tx: hari bertransaksi dari 20, n: jumlah hari riwayat, diam: hari tanpa transaksi di ujung } }, lama: daftar sebelumnya.
   Masuk: ramai 20 hari terakhir dan bukan lonjakan sesaat. Keluar: nilainya jatuh di bawah separuhnya atau berhenti diperdagangkan. Dua ambang supaya saham di perbatasan tidak keluar masuk tiap hari */
exports.pilih = (stat, lama, inti) => { const L = new Set(lama), I = new Set(inti); const l = Object.keys(stat).filter((s) => !I.has(s) && exports.layak(stat[s], L.has(s))).sort((a, b) => L.has(b) - L.has(a) || stat[b].v - stat[a].v).slice(0, exports.MAKS); return [...l, ...lama.filter((s) => !stat[s] && !I.has(s) && !l.includes(s))].slice(0, exports.MAKS).sort(); }; // anggota lama yang datanya sedang gagal diambil dipertahankan
exports.layak = (x, sudah) => x.n > exports.UMUR && x.diam <= 3 && (sudah ? x.v >= exports.KELUAR : x.v >= exports.MASUK && x.tx >= 18 && x.v60 >= exports.KELUAR);
exports.awal = (inti) => { const I = new Set(inti); return Object.keys(exports.DAFTAR).filter((s) => exports.DAFTAR[s].p && !I.has(s)).sort(); };
// Emiten di luar daftar inti yang dianalisis penuh: dari .cache/semesta.json, atau dari emiten.txt kalau simpanannya belum ada
const baca = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
exports.tambahan = (cache, inti) => { const I = new Set(inti), x = baca(path.join(cache, 'semesta.json')), nama = (baca(path.join(cache, 'daftar.json')) || {}).d || {}, l = Array.isArray(x?.d) ? x.d.map((k) => exports.kode(k)) : exports.awal(inti); return l.filter((s) => /^[A-Z]{4}(\.JK)?$/.test(s) && !I.has(s)).map((s) => { const a = exports.DAFTAR[s], b = nama[s]; return { s, n: a?.n || b?.n || s, k: a?.k || '', sek: a?.sek || b?.sek || 'I' }; }); };
