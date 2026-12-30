// Penjaga data: membetulkan harga yang terbukti salah dari sumber, dan mengenali saham yang jual belinya lelang berkala.
// Yahoo kadang menyesuaikan harga hanya untuk beberapa hari menjelang penerbitan saham baru (rights issue). Harga yang lebih lama tertinggal,
// sehingga terlihat jatuh dalam padahal tidak. Dibetulkan hanya kalau kelipatan harga bursa membuktikan satu angka pengali; kalau ragu, dibiarkan.
const tick = (p) => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25);
const pas = (p, longgar = 0.02) => { const t = tick(p); return Math.abs(p / t - Math.round(p / t)) * t <= longgar; };
const tgl = (t) => new Date((t + 25200) * 1000).toISOString().slice(0, 10);

// r: chart.result[0] dari Yahoo untuk saham BEI. Diubah di tempat. Mengembalikan catatan [[tanggal saham baru, pengali]] dan jumlah hari palsu yang dibuang
exports.betulkan = (r) => {
  const q = r && r.indicators && r.indicators.quote && r.indicators.quote[0]; if (!q || !r.timestamp) return { kali: [], buang: 0 }; const K = ['open', 'high', 'low', 'close'], kali = []; let buang = 0;
  // Sehari melompat mustahil tanpa transaksi lalu kembali: hari palsu
  for (let i = 1; i < q.close.length - 1; i++) { const a = q.close[i - 1], b = q.close[i], c = q.close[i + 1]; if (a > 0 && b > 0 && c > 0 && !(q.volume[i] > 0) && (b / a < 0.6 || b / a > 1.6) && Math.abs(c / a - 1) < 0.35) { for (const k of K) q[k][i] = null; buang++; } }
  const ix = q.close.map((c, i) => i).filter((i) => q.close[i] > 0), utuh = (i) => K.every((k) => !(q[k][i] > 0) || pas(q[k][i], 1e-4));
  for (let a = ix.length - 1; a > 0; a--) { // cari potongan tidak bulat yang diapit potongan bulat
    if (utuh(ix[a]) || !utuh(ix[a - 1])) continue; let z = a; while (z < ix.length && !utuh(ix[z])) z++; if (z === ix.length || z - a > 15 || z - a < 2) continue;
    const dulu = q.close[ix[a - 1]], c = q.close[ix[a]], calon = []; if (c / dulu > 0.97) continue;
    for (let p = Math.ceil(dulu * 0.64 / tick(dulu * 0.64)) * tick(dulu * 0.64); p <= dulu * 1.36; p += tick(p)) { const k = c / p; if (k > 0.98 || k < 0.2) continue; let baik = true; for (let j = a; baik && j < z; j++) for (const n of K) if (q[n][ix[j]] > 0 && !pas(q[n][ix[j]] / k, 0.12)) { baik = false; break; } if (baik) calon.push(k); }
    if (calon.length !== 1) continue; const k = calon[0], batas = ix[a];
    for (let i = 0; i < batas; i++) { for (const n of K) if (q[n][i] > 0) q[n][i] *= k; if (q.volume[i] > 0) q.volume[i] = Math.round(q.volume[i] / k); }
    for (const d of Object.values((r.events && r.events.dividends) || {})) if (d.date < r.timestamp[batas]) d.amount *= k;
    kali.push([tgl(r.timestamp[ix[z]]), Math.round(k * 1e4) / 1e4]);
  }
  return { kali, buang };
};

// Lelang berkala: hampir semua transaksi sebulan jatuh di enam waktu yang sama. r: chart.result[0] lilin 5 menit. Keluaran persen, atau null bila datanya kurang
exports.lelang = (r) => {
  const q = r && r.indicators && r.indicators.quote && r.indicators.quote[0], hari = {}, c = {}; let n = 0; if (!q || !r.timestamp) return null;
  r.timestamp.forEach((t, i) => { if (!(q.volume[i] > 0)) return; const x = new Date((t + 25200) * 1000).toISOString(), j = x.slice(11, 16); hari[x.slice(0, 10)] = 1; c[j] = (c[j] || 0) + 1; n++; });
  const h = Object.keys(hari).length; if (h < 10 || n / h < 3) return null; return Math.round((100 * Object.values(c).sort((a, b) => b - a).slice(0, 6).reduce((a, b) => a + b, 0)) / n);
};
// Yahoo menandai bar harian kurs dengan awal hari di London. Selama musim panas itu 23.00 UTC hari sebelumnya, jadi dimajukan sejam supaya tanggalnya benar
exports.kurs = (x) => (x && Array.isArray(x.t) ? { ...x, t: x.t.map((t) => (t % 86400 === 82800 ? t + 3600 : t)) } : x);
exports.AMBANG = 80;
// Simpanan harga lima tahun: {'KODE.JK': {t,o,h,l,c,v,ev}}. Aman diulang karena harga yang sudah betul tidak disentuh
exports.betulkanSimpanan = (m) => { for (const s in m || {}) if (s.endsWith('.JK')) { const x = m[s]; exports.betulkan({ timestamp: x.t, events: x.ev || {}, indicators: { quote: [{ open: x.o, high: x.h, low: x.l, close: x.c, volume: x.v }] } }); } return m; };

// Lilin hari ini baru sah sesudah bursa tutup. Sebelum itu dibuang, supaya tidak ada angka setengah hari yang disebut "penutupan"
const ZONA = { id: 'Asia/Jakarta', us: 'America/New_York' }, TUTUP = 16 * 60 + 30;
const setempat = (ms, pasar) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ZONA[pasar], year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return { tgl: `${p.year}-${p.month}-${p.day}`, menit: +p.hour * 60 + +p.minute, kerja: !/Sat|Sun/.test(p.weekday) }; };
exports.setempat = setempat;
// Seri yang ditinggalkan sumbernya: barisnya masih bertambah, isinya kosong. Pernah terjadi pada batu bara API2, harganya berhenti setahun dan tetap terbaca sebagai harga terakhir
exports.berhenti = (t, c, kini = Date.now(), hari = 14) => { let i = c.length - 1; while (i >= 0 && !(c[i] > 0)) i--; return i < 0 || kini - t[i] * 1000 > hari * 864e5; };
exports.potongHariIni = (x, pasar = 'id', kini = Date.now()) => { const s = setempat(kini, pasar); if (!Array.isArray(x.t) || s.menit >= TUTUP) return x; let n = x.t.length; while (n && setempat(x.t[n - 1] * 1000, pasar).tgl >= s.tgl) n--; if (n === x.t.length) return x; const o = { ...x }; for (const k of ['t', 'o', 'h', 'l', 'c', 'v']) if (Array.isArray(x[k])) o[k] = x[k].slice(0, n); return o; };
// Simpanan harian: diambil lagi sesudah 18 jam, atau begitu bursa tutup di hari kerja
exports.segar = (at, pasar = 'id', kini = Date.now()) => { if (!(kini - at < 18 * 36e5)) return false; const s = setempat(kini, pasar); return !(s.kerja && s.menit >= TUTUP && at < kini - (s.menit - TUTUP) * 6e4); };
