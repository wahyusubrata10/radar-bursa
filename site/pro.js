/* Alat teknikal: grafik besar, bacaan teknikal, tangga harga, uji aturan, tabel, sektor, dan risiko dompet. Rumusnya di teknikal.js. */
'use strict';
let TEK = null; // hasil uji aturan dan bacaan di semua saham, dari pipeline/panjang.cjs
const LP = Object.assign({ rencana: true, lantai: true, lilin: true, m20: true, m50: true, m200: false, bb: false, ramai: true, profil: false, rsi: true, macd: false, tanda: false, acara: true, pola: true, cdl: false, strend: false, ichi: false, vwap: false, avwap: false, heikin: false, stoch: false, adx: false, mfi: false, obv: false }, store.get('lapis', null) || {});
const juta1 = (x) => `Rp${x >= 1 ? F2.format(x) + ' juta' : F0.format(Math.round(x * 1000)) + ' ribu'}`, tglT = (t, o = { day: 'numeric', month: 'short', year: '2-digit' }) => new Date(t * 864e5).toLocaleDateString('id-ID', { ...o, timeZone: 'UTC' });

/* ---------- grafik besar ---------- */
const tulisOHLC = (i, kej) => { const e = $('#ohlc'); if (!e || !G || !G.S.d || G.S.kosong) return; const d = G.S.d, k = i < 0 ? d.c.length - 1 : i; e.innerHTML = kej && kej.length ? `<b>${esc(kej[0])}</b>` : [['Open', d.o], ['High', d.h], ['Low', d.l]].map(([n, a]) => `${n} <b>${num(a[k] / d.q)}</b>`).join(''); };
const tandaRentang = (n, semua) => { const N = hist ? hist.c.length : 510, p = hist && G?.S.asli?.c.length > hist.c.length, r = semua ? (p ? 1260 : [22, 66, 250, 510].find((x) => x >= N - 1) || 510) : [22, 66, 250, 510].find((x) => Math.abs(n + 1 - x) <= (G && G.S.tf === 'M' ? 22 : G && G.S.tf === 'W' ? 6 : 2)); setSeg($('[data-seg=rg]'), r); };
let panjang = null;
// Riwayat lima tahun disambung di depan riwayat dua tahun, yang lebih segar
async function muatPanjang(s, h = hist, masih = () => cur === s) {
  if (panjang && panjang.s === s.s) return panjang; const r = await fetch(`data/l/${encodeURIComponent(s.s)}.json`, { signal: batasWaktu(15000) }); if (!r.ok) throw new Error(r.status); const l = uraiLilin(await r.json()); if (!h || !masih()) return null; return (panjang = { ...MTFH.sambung(h, l), s: s.s });
}
async function rentang(n) { if (n < 1260) return G.tampil(n); const s = cur; try { const d = await muatPanjang(s); if (!d || cur !== s || !G) return; if (G.S.asli.c.length !== d.c.length) G.ganti(d); G.tampil(1260); } catch (e) { toast('Data 5 tahun belum bisa dimuat'); G?.tampil(510); } }
// Garis gambaran sendiri disimpan per saham. Kalau sahamnya dipecah, harganya ikut dibagi
const ambilGaris = (s) => { const g = (store.get('garis', {}) || {})[s.s]; if (!g || !Array.isArray(g.l)) return []; const k = kaliPecah(s, g.t || 0); return g.l.filter((x) => x && (x.j === 'h' ? x.v > 0 : (x.j === 't' || x.j === 'f') && x.a?.[1] > 0 && x.b?.[1] > 0)).map((x) => (x.j === 'h' ? { j: 'h', v: x.v / k } : { j: x.j, a: [x.a[0], x.a[1] / k], b: [x.b[0], x.b[1] / k] })); };
const tulisGaris = (s, l) => { const g = store.get('garis', {}) || {}; if (l.length) g[s.s] = { t: Date.now(), l: l.slice(-20) }; else delete g[s.s]; return store.set('garis', g); };
const tandaAlat = () => { for (const [i, a] of [['#gd', 'h'], ['#gm', 't']]) $(i)?.setAttribute('aria-pressed', !!G && G.S.alat === a); $('#gf')?.setAttribute('aria-pressed', !!G && G.S.gambar.some((x) => x.j === 'f')); };
function simpanGaris(s, l, v, geser) { const oke = tulisGaris(s, l); tandaAlat(); buzz(geser ? 5 : 10); if (!oke) return toast(PENUH); if (geser) return; if (v == null || v === s.p) return toast('Garis tersimpan'); toast(`Garis di ${num(v)} tersimpan`, 'Pasang alert', () => { const h = fraksi(s, v), t = Date.now(); if (!AL.some((a) => a.s === s.s && !a.kena && a.h === h)) { AL.unshift({ id: t.toString(36), s: s.s, j: h < s.p ? 'turun' : 'naik', h, at: t }); simpanAL(); dompet(); } toast(`Alert ${s.s} di ${num(h)} aktif`); }); }
const pakaiAlat = (j) => { if (!G) return; const on = G.alat(j); tandaAlat(); gagangPos(); if (on) toast(j === 'h' ? 'Tahan grafik, geser ke level harga, lepas' : 'Tandai titik pertama, lalu titik kedua'); };

/* ---------- bacaan teknikal ---------- */
const BACAAN = {
  arah: ['Tren', {
    m20: [(u) => `MA20 ${u}`, (v) => pct(v), 'Harga di atas MA20, tren jangka pendek naik.', 'Harga di sekitar MA20.', 'Harga di bawah MA20, tren jangka pendek turun.'],
    m50: [(u) => `MA50 ${u}`, (v) => pct(v), 'Tren jangka menengah naik.', 'Harga di sekitar MA50.', 'Tren jangka menengah turun.'],
    m200: [(u) => `MA200 ${u}`, (v) => pct(v), 'Tren jangka panjang naik.', 'Harga di sekitar MA200.', 'Tren jangka panjang turun.'],
    silang: [() => 'MA50 vs MA200', (v) => pct(v), 'MA50 di atas MA200 (golden cross).', 'MA50 dan MA200 berimpit.', 'MA50 di bawah MA200 (death cross).'],
    adx: [() => 'ADX', (v) => F0.format(v), 'Tren kuat, arah naik.', 'Di bawah 20, tidak ada tren.', 'Tren kuat, arah turun.'],
  }],
  tenaga: ['Momentum', {
    macd: [() => 'MACD', () => '', 'MACD di atas signal line.', 'MACD di sekitar signal line.', 'MACD di bawah signal line.'],
    rsi: [() => 'RSI', (v) => F0.format(v), 'Momentum positif, belum overbought.', (v) => (v >= 70 ? 'Overbought, rawan koreksi.' : v <= 30 ? 'Oversold, potensi rebound atau lanjut turun.' : 'Netral.'), 'Momentum negatif.'],
    stoch: [() => 'Stochastic', (v) => F0.format(v), '%K memotong %D ke atas.', (v) => (v > 80 ? 'Overbought.' : v < 20 ? 'Oversold.' : 'Netral.'), '%K memotong %D ke bawah.'],
    bb: [() => 'Bollinger', (v) => F0.format(v), 'Di atas middle band.', (v) => (v > 100 ? 'Di atas upper band.' : v < 0 ? 'Di bawah lower band.' : 'Di sekitar middle band.'), 'Di bawah middle band.'],
  }],
  uang: ['Volume', {
    mfi: [() => 'MFI', (v) => F0.format(v), 'Money flow positif.', (v) => (v >= 80 ? 'Overbought, inflow ekstrem.' : v <= 20 ? 'Oversold, outflow ekstrem.' : 'Money flow seimbang.'), 'Money flow negatif.'],
    obv: [() => 'OBV', () => '', 'OBV di atas rata-ratanya.', 'OBV di sekitar rata-ratanya.', 'OBV di bawah rata-ratanya.'],
  }],
};
const ARAHKATA = (x) => (x > 0 ? ['naik', 'Bullish'] : x < 0 ? ['turun', 'Bearish'] : ['diam', 'Netral']);
const TF = { D: ['1D', 'hari', 'Harian'], W: ['1W', 'minggu', 'Mingguan'], M: ['1M', 'bulan', 'Bulanan'] }, RATING = { 2: 'Strong bullish', 1: 'Bullish', 0: 'Netral', '-1': 'Bearish', '-2': 'Strong bearish' };
let MTF = null; // { s, h, d, st }: riwayat lima tahun untuk 1W dan 1M, diambil saat rinciannya dibuka. st: muat, ada, tiada (berkasnya memang tidak ada), gagal
async function muatMtf(s) {
  if (MTF && MTF.s === s && MTF.h === hist && MTF.st !== 'gagal') return; const h = hist, lama = panjang, x = (MTF = { s, h, d: null, st: 'muat' }); gambarTeknikal();
  try { const d = await muatPanjang(s); if (panjang !== lama && G?.S.asli?.c.length !== d?.c.length) panjang = lama; /* chart masih memakai dua tahun */ x.d = d; x.st = d ? 'ada' : 'gagal'; } catch (e) { x.st = e.message === '404' ? 'tiada' : 'gagal'; /* 1W dan 1M tetap dihitung dari dua tahun, dan itu ditulis */ }
  if (MTF === x && cur === s && hist === h) gambarTeknikal();
}
document.addEventListener('toggle', (e) => { if (e.target.id === 'l-tek' && e.target.open && cur && hist) muatMtf(cur); }, true);
Object.assign(ACT, { mtfulang: () => { if (cur && hist) muatMtf(cur); } });
function gambarTeknikal() {
  const e = $('#tek-s'), s = cur; if (!e || !s || !hist) return; if (TFRAME.asal === s.s) { TFRAME.asal = ''; const r = $('#l-tek', SB); if (r) r.open = true; } /* kembali dari Emiten lain */ const w = TF[ui.tkw] ? ui.tkw : 'D', mi = MTF && MTF.s === s && MTF.h === hist ? MTF : null; if (!mi && $('#l-tek')?.open) return muatMtf(s); /* rinciannya sudah dibuka sebelum harganya datang */
  const fokus = $('.mt-s', e)?.contains(document.activeElement), penuh = MTFH.penuh(hist), nunggu = penuh && mi?.st === 'muat', pj = mi?.d || hist, B = MTFH.tiga(hist, pj, s.sb);
  const b = B[w], u = TF[w][1], n = TK.jumlah(b), P = Object.fromEntries(b.map((x) => [x[0], x])), buka = $$('details[open][data-bc]', e).map((x) => x.dataset.bc), rt = Object.fromEntries(Object.keys(TF).map((k) => [k, TK.rating(B[k])])), nada = (r) => (r > 0 ? 'naik' : r < 0 ? 'turun' : 'diam'), kata = (r) => (r === undefined ? 'Memuat' : r == null ? 'Data kurang' : RATING[r]); if (nunggu) rt.W = rt.M = undefined;
  const t = TEK && TEK.bacaan, bukti = t && t.naik && t.naik.untung != null ? `<p class="halus" style="margin-top:.7rem">Backtest BEI, 1 bulan: win rate rating harian bullish ${t.naik.untung}%, semua saham ${t.semua.untung}%. ${Math.abs(t.naik.t || 0) >= 2.5 ? 'Signifikan, tetapi selisihnya kecil.' : 'Selisihnya belum signifikan.'}</p>` : '';
  const kel = Object.entries(BACAAN).map(([k, [nm, isi]]) => { const l = Object.keys(isi).filter((x) => P[x]); if (!l.length) return ''; const j = TK.jumlah(l.map((x) => P[x])), [c, a] = ARAHKATA(j[0] - j[2]); return `<details data-bc="${k}" ${buka.includes(k) ? 'open' : ''}><summary><b>${nm}</b><span class="${c}">${a === 'Netral' ? 'Campur' : a}</span></summary><div>${l.map((x) => { const [, ar, v] = P[x], q = isi[x], [c2, a2] = ARAHKATA(ar), y = q[3 - ar], g = q[1](v); return `<div class="bc"><b>${q[0](u)}${g ? ` <i>${g}</i>` : ''}</b><strong class="${c2}">${a2}</strong><small>${typeof y === 'function' ? y(v) : y}</small></div>`; }).join('')}</div></details>`; }).join('');
  // Semua indikator di tiga timeframe sekaligus
  const sel = (k, x) => { const y = B[k].find((z) => z[0] === x), [c, a] = y ? ARAHKATA(y[1]) : ['', 'Data kurang']; return `<td><i class="mt-k ${c}" role="img" aria-label="${a}">${y ? `<svg viewBox="0 0 12 12"><path d="${y[1] > 0 ? 'M6 2l5 8H1z' : y[1] < 0 ? 'M6 10L1 2h10z' : 'M2 4.5h8v3H2z'}"/></svg>` : ''}</i></td>`; };
  const silang = `<details data-bc="mtf" ${buka.includes('mtf') ? 'open' : ''}><summary><b>Perbandingan timeframe</b><span></span></summary><div><table class="mt-t"><thead><tr><th scope="col">Indikator</th>${Object.values(TF).map((x) => `<th scope="col">${x[0]}</th>`).join('')}</tr></thead><tbody>${Object.values(BACAAN).flatMap(([, isi]) => Object.entries(isi)).map(([x, q]) => `<tr><th scope="row">${q[0]('').trim()}</th>${Object.keys(TF).map((k) => sel(k, x)).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const sama = nunggu ? '' : MTFH.kunci(MTFH.TF.map((k) => rt[k])), kond = sama && MTFH.JENIS[sama];
  e.innerHTML = `<div class="seg mt-s" role="group" aria-label="Timeframe" data-seg="tkw" style="--n:3;--i:${Object.keys(TF).indexOf(w)}">${Object.entries(TF).map(([k, x]) => `<button data-v="${k}" aria-pressed="${k === w}" aria-label="${x[2]}, ${kata(rt[k])}">${x[0]}<small class="${rt[k] == null ? '' : nada(rt[k])}">${kata(rt[k])}</small></button>`).join('')}</div>${kond ? `<button class="sinyal mt-n" data-tfsama="${sama}"><span><b>${kond[0]}</b><small>${kond[2]}</small></span><em>Emiten lain</em></button>` : ''}${penuh && mi?.st === 'gagal' ? '<p class="keterangan kecil" style="margin-top:.6rem">1W dan 1M dihitung dari data 2 tahun, riwayat 5 tahun belum termuat.</p><button class="tautan" data-act="mtfulang">Coba lagi</button>' : ''}${nunggu && w !== 'D' ? '<p class="keterangan" style="margin-top:.7rem">Memuat riwayat 5 tahun</p>' : b.length ? `${s.v === 'hindari' ? '<p class="halus" style="margin-top:.2rem">Rating teknikal saja. Status saham tetap Hindari.</p>' : ''}<div style="margin-top:.7rem">${bagi(n, ['var(--h1)', 'var(--garis)', 'var(--m1)'])}</div><div class="ketb" style="margin-bottom:.8rem"><span class="naik">${n[0]} bullish</span><span class="diam">${n[1]} netral</span><span class="turun">${n[2]} bearish</span></div>${kel}${nunggu ? '' : silang}<p class="halus" style="margin-top:.7rem">1W dan 1M termasuk candle yang masih berjalan${penuh && mi?.st === 'tiada' ? ', dihitung dari data 2 tahun' : ''}.</p>${bukti}` : '<p class="keterangan" style="margin-top:.7rem">Data historis belum cukup.</p>'}`;
  if (fokus) $('.mt-s [aria-pressed=true]', e)?.focus({ preventScroll: true });
  { const h = B.D, [x, , y] = TK.jumlah(h); if (h.length) $('#r-tek').innerHTML = `<span class="${x - y > 1 ? 'naik' : x - y < -1 ? 'turun' : 'diam'}">${x < y ? `${y} dari ${h.length} bearish` : `${x} dari ${h.length} bullish`}</span>`; } /* baris ringkasnya selalu harian */ $('#tangga-s').innerHTML = tangga(s);
}
// Semua harga penting satu saham, dari yang tertinggi ke yang terendah
function tangga(s) {
  const q = hist.q, n = hist.c.length, z = hist.z || [], p = s.v !== 'hindari' ? rencana(s) : null, f = n > 40 ? TK.profil(hist, Math.max(0, n - 120), n - 1) : null, o = [[s.p, 'Last price', 'ink']], tambah = (v, t, w) => { if (v > 0 && !o.some((x) => x[1] === t)) o.push([v, t, w]); }, tg = (x) => (x.lo + x.hi) / 2 / q;
  tambah(s.hi, '52W high', 'redup'); tambah(s.lo, '52W low', 'redup'); z.filter((x) => x.j === 'a').slice(0, 2).forEach((x, i) => tambah(tg(x), i ? 'Resistance 2' : 'Resistance 1', 'air')); z.filter((x) => x.j === 'b').slice(0, 2).forEach((x, i) => tambah(tg(x), i ? 'Support 2' : 'Support 1', 'air'));
  if (p) { tambah(p.t1, 'Target', 'h1'); tambah(p.hi, 'Batas atas entry', 'matahari'); tambah(p.cut, 'Stop loss', 'm1'); } if (f) tambah((f.ramai[0] + f.ramai[1]) / 2 / q, 'Point of control', 'ungu');
  o.sort((a, b) => b[0] - a[0] || (a[1] === 'Last price' ? -1 : 1)); { const at = o.filter((x) => /Resistance/.test(x[1]) && x[0] > s.p).at(-1), lt = o.find((x) => /Support/.test(x[1]) && x[0] < s.p), y = at || lt; if (y) $('#r-tangga').innerHTML = `${at ? 'Resistance' : 'Support'} ${num(fraksi(s, y[0]))}<em class="tmb">${pct((fraksi(s, y[0]) / s.p - 1) * 100)}</em>`; } return `<p class="keterangan">Level kunci dan jaraknya dari last price.${s.x.at > 0 ? ` ATR ${s.s} ${F1.format(s.x.at)}% per hari.` : ''}</p><div class="tangga">${o.map(([v, t, w]) => { const kini = t === 'Last price', x = fraksi(s, v); return `<div class="${kini ? 'kini' : ''}"><span><i style="--w:var(--${w})"></i>${t}</span><b>${num(kini ? s.p : x)}</b><span>${kini ? '' : pct((x / s.p - 1) * 100)}</span></div>`; }).join('')}</div>`;
}

/* ---------- uji aturan ---------- */
const ATURAN_T = {
  silang: ['MA cross', 'Buy: MA20 memotong MA50 ke atas. Sell: memotong ke bawah.'], m200: ['MA200', 'Hold selama harga di atas MA200. Sell saat di bawahnya.'], tembus: ['Breakout', 'Buy: menembus high 20 hari. Sell: menembus low 10 hari.'],
  macd: ['MACD', 'Buy: MACD bullish cross. Sell: bearish cross.'], rsi: ['RSI reversal', 'Buy: RSI naik kembali dari bawah 30. Sell: RSI 55.'], bb: ['Bollinger reversal', 'Buy: close di bawah lower band. Sell: kembali ke middle band.'],
};
let AT = 'silang', UJS = null; // UJS: saham di lembar backtest. Halaman sahamnya sudah tertutup, jadi harganya dibawa atau dimuat sendiri
async function ujiSheet(code) {
  const s = BY[code]; if (!s) return; UJS = s; const dari = hist && hist.s === code ? hist : null;
  openSheet(`<h2>Backtest strategi</h2><div id="uji-s"><p class="keterangan">Memuat data 5 tahun</p></div>`, { label: 'Backtest ' + code, ulang: () => ujiSheet(code) }); const e = $('#uji-s'), masih = () => UJS === s && e.isConnected;
  try { const h = dari || uraiLilin(await loadHist(code)); try { await muatPanjang(s, h, masih); } catch (x) { if (masih()) panjang = { ...h, s: code, pendek: 1 }; } if (masih()) gambarUji(); }
  catch (x) { if (masih()) e.innerHTML = `<p class="keterangan">Belum bisa dihitung, data historis belum dimuat.</p><button class="pil lebar" data-ujis="${code}" style="margin-top:.8rem">Coba lagi</button>`; }
}
const jarang = (a, n = 130) => (a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round((i / (n - 1)) * (a.length - 1))]));
function gambarUji() {
  const e = $('#uji-s'), s = UJS, d = panjang; if (!e || !s || !d || d.s !== s.s) return; const biaya = { beli: FEE.b, jual: FEE.s }, r = d.r || (d.r = TK.deret(d)), h = TK.uji(d, AT, { ...biaya, r }), geser = $('.geser', e)?.scrollLeft || 0, T = TEK && TEK.aturan && TEK.aturan[AT], terbuka = !!$('details[open]', e);
  if (!h) { e.innerHTML = '<p class="keterangan">Data historis belum cukup untuk backtest.</p>'; return; }
  const L = h.tx.slice().reverse(), sejak = tglT(d.t[h.mulai], { month: 'long', year: 'numeric' });
  e.innerHTML = `<p class="keterangan">Backtest di ${s.s} sejak ${sejak}, modal awal Rp1 juta.</p><div class="geser" style="margin:.5rem calc(var(--tepi)*-1) .3rem;padding-inline:var(--tepi)">${Object.entries(ATURAN_T).map(([k, x]) => `<button class="keping" data-aturan="${k}" aria-pressed="${k === AT}">${x[0]}</button>`).join('')}</div><p class="keterangan kecil">${ATURAN_T[AT][1]}</p>
  ${h.tx.length ? `<div style="margin:.8rem 0 0">${garisHarga(jarang(h.kurva), 120, jarang(h.kurvaDiam))}</div><div class="bg"><div class="duaket"><span><i></i><b>Strategi</b> ${juta1(h.akhir)}</span><span><i class="g2"></i><b>Buy and hold</b> ${juta1(h.diam)}</span></div></div><p class="keterangan kecil" style="margin-top:.4rem">Setelah fee beli dan jual, belum termasuk dividen.</p>
  <div class="hasiluji"><div><small>Win rate</small><b>${h.n ? `${F0.format((h.untung / h.n) * 100)}% (${h.untung}/${h.n})` : 'n/a'}</b></div><div><small>Exposure</small><b>${F0.format(h.pegang * 100)}%</b></div><div><small>Max drawdown</small><b class="turun">${pct(h.turun * 100, 0)}</b></div><div><small>Max DD buy and hold</small><b class="turun">${pct(h.turunDiam * 100, 0)}</b></div></div>
  <details class="lipat" style="margin-top:.6rem" ${terbuka ? 'open' : ''}><summary><b>Daftar transaksi</b><span>${h.tx.length}</span></summary><div class="penuh">${L.slice(0, 30).map((x) => `<div class="baris"><span class="kecil" style="grid-column:1/3">${tglT(d.t[x[0]])} di ${num(fraksi(s, x[2] / d.q))}, ${x[1] == null ? 'open' : `exit ${num(fraksi(s, x[3] / d.q))}`}</span><b class="${x[4] < 0 ? 'turun' : 'naik'}">${pct(x[4] * 100)}</b></div>`).join('')}</div>${L.length > 30 ? `<p class="keterangan kecil" style="margin-top:.4rem">Ditampilkan 30 yang terakhir.</p>` : ''}</details>` : '<p class="keterangan" style="margin-top:.7rem">Tidak ada sinyal buy di periode ini.</p>'}
  ${T && T.saham && s.mk === 'id' ? `<p class="halus">Di ${T.saham} saham BEI, strategi ini profit di ${T.untung} saham. Median: Rp1 juta menjadi ${juta1(T.akhir)}, buy and hold ${juta1(T.diam)}. ${T.akhir < 1 ? (T.akhir > T.diam ? 'Rugi lebih kecil dari buy and hold, tetapi tetap rugi.' : 'Underperform buy and hold.') : 'Kinerja historis bukan jaminan.'} Memilih strategi terbaik dari enam rawan overfitting.</p>` : '<p class="halus">Kinerja historis bukan jaminan.</p>'}<button class="pil lebar" data-act="racik" data-k="${s.s}" style="margin-top:.8rem">Buat strategi sendiri</button>`; $('.geser', e).scrollLeft = geser;
}

/* ---------- bagian halaman saham: isinya sungguh berganti, jadi halamannya pendek ---------- */
function pilihBagian(k, diam) {
  const b = $$('.loncat [data-loncat]', SB), l = b.map((x) => x.dataset.loncat), dari = l.indexOf(SB.dataset.bag), ke = l.indexOf(k); if (ke < 0) return; SB.dataset.bag = k; if (cur) { BAG[cur.s] = k; BAG._ = { k, at: Date.now() }; }
  b.forEach((x, i) => { x.setAttribute('aria-selected', i === ke); x.tabIndex = i === ke ? 0 : -1; }); for (const e of SB.children) if (e.dataset.p) { e.hidden = e.dataset.p !== k; if (!diam && !e.hidden && !hemat.matches) { e.classList.remove('masuk'); void e.offsetWidth; e.style.setProperty('--arah', ke < dari ? -1 : 1); e.classList.add('masuk'); } }
  if (k === 'usaha') { RAPOR.buka(); ANALISIS.buka(); } if (k === 'keuangan') { KEU.buka(); BAND.buka(); } // sebelum menggulir, supaya tinggi halamannya sudah cukup
  if (!diam) { const n = $('.loncat', SB), y = n.previousElementSibling.offsetTop + n.previousElementSibling.offsetHeight + parseFloat(getComputedStyle(n).marginTop) - 44; SB.scrollTo({ top: k === 'grafik' ? 0 : y, behavior: hemat.matches ? 'auto' : 'smooth' }); } // grafik tetap di atas; bagian lain naik sampai barisnya menempel
  if (k === 'rencana') uang(); isiLajur(); gagangPos(); gambarAksi();
}
SB.addEventListener('keydown', (e) => { if (e.target.getAttribute('role') !== 'tab' || !/^Arrow(Left|Right)$/.test(e.key)) return; const b = $$('.loncat [data-loncat]', SB), i = (b.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1) + b.length) % b.length; pilihBagian(b[i].dataset.loncat); b[i].focus(); });

/* ---------- tabel ---------- */
const persen = (v) => `<span class="${kls(v)}">${v == null ? '–' : pct(v)}</span>`, polos = (f) => (v) => `<span>${v == null ? '–' : f(v)}</span>`, KOLOM = {
  harga: ['Harga', [['Harga', (s) => s.p, polos(num)], ['1 hari', (s) => s.d, persen], ['1 mgg', (s) => s.w, persen], ['1 bln', (s) => s.m, persen]]],
  lama: ['Performa', [['3 bln', (s) => s.x.m3, persen], ['1 thn', (s) => s.y, persen], ['52W high', (s) => (s.hi ? (s.p / s.hi - 1) * 100 : null), persen], ['RS', (s) => s.x.rs, polos(F0.format)]]],
  teknikal: ['Teknikal', [['RSI', (s) => s.x.ri, polos(F0.format)], ['RVOL', (s) => s.x.rv, polos((v) => F1.format(v) + 'x')], ['vs MA200', (s) => s.x.d2, persen], ['Bullish', (s) => (s.x.tk ? s.x.tk[0] : null), polos(F0.format)]]],
  usaha: ['Fundamental', [['PER', (s) => s.f.pe, polos((v) => (v > 0 ? F1.format(v) + 'x' : 'rugi'))], ['PBV', (s) => s.f.pb, polos((v) => F1.format(v) + 'x')], ['ROE', (s) => s.f.roe, polos((v) => (v < -99 ? 'rugi' : F0.format(v) + '%'))], ['Yield', (s) => s.f.div, polos((v) => F1.format(v) + '%')]]],
};
KOLOM.rapor = ['Report Card', [['Lulus', (s) => RAPOR.persen(s), polos((v) => F0.format(v) + '%')], ...[['Valuasi', 'valuasi'], ['Growth', 'tumbuh'], ['Sehat', 'sehat']].map(([t, k]) => [t, (s) => { const h = RAPOR.ringkas(s); return h && h.aspek[k][1] ? h.aspek[k][0] / h.aspek[k][1] : null; }, polos((v) => F0.format(v * 100) + '%')])]];
const TB = Object.assign({ k: 'harga', i: 1, a: -1 }, store.get('tabel', null) || {}); if (!KOLOM[TB.k] || !(TB.i >= -1 && TB.i < 4)) Object.assign(TB, { k: 'harga', i: 1, a: -1 });
const barisTabel = (s) => `<button class="tb" data-open="${s.s}"><span><b>${s.s}</b></span>${KOLOM[TB.k][1].map((c) => c[2](c[1](s))).join('')}</button>`;
function gambarTabel(l) {
  const K = KOLOM[TB.k][1], v = (s) => (TB.i < 0 ? null : K[TB.i][1](s)); l = TB.i < 0 ? l.slice().sort((a, b) => TB.a * (a.s < b.s ? -1 : 1)) : l.slice().sort((a, b) => { const x = v(a), y = v(b); return (x == null) - (y == null) || TB.a * (x - y); });
  $('#urut').innerHTML = SUSUN.pasar() + Object.entries(KOLOM).map(([k, x]) => `<button class="keping" data-kolom="${k}" aria-pressed="${TB.k === k}">${x[0]}</button>`).join(''); const jd = (i, t) => { const on = TB.i === i; return `<button data-urutkol="${i}" aria-pressed="${on}" ${on ? `aria-label="${t}, urut dari yang ${TB.a < 0 ? 'terbesar' : 'terkecil'}"` : ''}>${t}${on ? (TB.a < 0 ? ' ↓' : ' ↑') : ''}</button>`; };
  const el = $('#lst'); el.innerHTML = `<div class="tabel"><div class="jd">${jd(-1, 'Saham')}${K.map((c, i) => jd(i, c[0])).join('')}</div><div id="tbi">${l.slice(0, 40).map(barisTabel).join('')}</div></div>`; clearTimeout(listStocks.t); const susul = (i) => { if (i >= l.length || !$('#tbi')) return; $('#tbi').insertAdjacentHTML('beforeend', l.slice(i, i + 50).map(barisTabel).join('')); listStocks.t = setTimeout(susul, 32, i + 50); }; if (l.length > 40) listStocks.t = setTimeout(susul, 60, 40);
}

/* ---------- sektor ---------- */
const MASA = { d: ['1 hari', (s) => s.d], w: ['1 mgg', (s) => s.w], m: ['1 bln', (s) => s.m], m3: ['3 bln', (s) => s.x.m3] }, MASAK = { d: '1 hari', w: '1 minggu', m: '1 bulan', m3: '3 bulan' };
// Rata-rata yang sama dengan di peta: saham yang lebih ramai dihitung lebih besar, tetapi dibatasi supaya satu saham tidak menguasai sektornya
const rataSektor = (l, f) => { let a = 0, b = 0; for (const s of l) { const v = f(s); if (v == null) continue; const w = Math.max(3, Math.min(30, Math.sqrt((s.val || 0) / 1e9))) + 2; a += v * w; b += w; } return b ? a / b : null; };
function sektor(mk, masa) {
  const g = {}, f = MASA[masa][1]; for (const s of DATA.stocks) if (s.mk === mk && f(s) != null) (g[s.sec] ??= []).push(s); const o = Object.entries(g).map(([n, l]) => ({ n, l, v: rataSektor(l, f), naik: l.filter((s) => f(s) > 0).length })).sort((a, b) => b.v - a.v); o.maks = Math.max(.5, ...o.map((x) => Math.abs(x.v))); return o;
}
const barisSektor = (x, mk, masa, maks) => `<button class="sek" data-sektor="${esc(x.n)}" data-mk="${mk}" data-masa="${masa}"><b>${esc(x.n)}</b><strong class="${kls(x.v)}">${pct(x.v)}</strong><span class="btg" aria-hidden="true"><i class="${x.v >= 0 ? 'p' : 'm'}" style="--h:${((Math.abs(x.v) / maks) * 50).toFixed(1)}"></i></span><small>${x.naik} dari ${x.l.length} saham naik</small></button>`;
function gambarSektor() {
  const e = $('#sektor'); if (!e) return; const mk = DATA.us ? ui.skm || 'id' : 'id', w = ui.skw || 'd', l = sektor(mk, w), y = e.scrollTop; if (PUTAR.sektor(e, mk)) return;
  e.innerHTML = `<div class="isi" style="padding-bottom:0"><section class="bagian"><div style="margin-bottom:.5rem">${PUTAR.pilihan(mk)}</div>${seg('skw', Object.entries(MASA).map(([k, x]) => [k, x[0]]), w)}<p class="keterangan kecil" style="margin-top:.7rem">Return rata-rata tertimbang nilai transaksi.</p><button class="lanjut" data-act="tema" style="margin:.7rem 0"><b>Tema dan grup usaha</b><span>Batu bara, nikel, Grup Barito, Grup Astra, dan lainnya</span></button></section><div class="penuh" style="border-top:1px solid var(--garis)">${l.map((x) => barisSektor(x, mk, w, l.maks)).join('')}</div></div>`; e.scrollTop = y;
}
function sektorSheet(n, mk, w) { const x = sektor(mk, w).find((q) => q.n === n), f = MASA[w][1]; if (!x) return; const l = x.l.slice().sort((a, b) => f(b) - f(a)); openSheet(`<h2>${esc(n)}</h2><p class="keterangan">${x.naik} dari ${l.length} saham naik dalam ${MASAK[w]}.</p><div class="penuh" style="margin-top:.6rem">${l.map((s) => row(s, w === 'd' ? s.n : `${pct(f(s))} ${MASAK[w]}`)).join('')}</div>`, { label: 'Sektor ' + n, ulang: () => sektorSheet(n, mk, w) }); }

/* ---------- risiko dompet ---------- */
function catatNilai() { // satu titik tiap hari bursa, supaya terlihat perjalanan dompetnya
  if (!W.pos.length && !W.tx.length) return; const l = store.daftar('nilai').filter((x) => x && typeof x.d === 'string' && x.v > 0 && x.i > 0), p = { d: String(DATA.id.day), v: Math.round(W.cash + W.pos.reduce((a, x) => a + val(x), 0)), i: DATA.id.ix.p }, k = l.at(-1); if (k && k.d === p.d) l[l.length - 1] = p; else if (!k || k.d < p.d) l.push(p); store.set('nilai', l.slice(-500));
}
const performaDompet = () => { const l = store.daftar('nilai').filter((x) => x && x.v > 0 && x.i > 0); return l.length >= 5 ? `<section class="bagian"><div class="kepala"><h2>Performa portofolio</h2></div>${garisHarga(jarang(l.map((x) => x.v / l[0].v)), 110, jarang(l.map((x) => x.i / l[0].i)))}<div class="bg"><div class="duaket"><span><i></i><b>Portofolio</b> ${pct((l.at(-1).v / l[0].v - 1) * 100)}</span><span><i class="g2"></i><b>IHSG</b> ${pct((l.at(-1).i / l[0].i - 1) * 100)}</span></div></div></section>` : ''; };
// Dipakai simulasi dan riil. L: [{s, q, v: nilai sekarang, cut: stop loss atau null}] urut nilai, tot: nilai seluruh portofolio. Sisanya diisi gambarRisiko (kenapa.js)
function risikoDompet(L, tot) {
  if (!L.length) return ''; let rugi = 0, apes = 0, tanpa = 0; for (const x of L) { const s = BY[x.s]; if (!s || !(x.cut > 0)) { tanpa++; continue; } const c = Math.min(x.cut, s.p), hilang = (h) => Math.max(0, x.v - x.q * idr(s, h) * (1 - FEE.s)); rugi += hilang(c); apes += hilang(hargaApes(s, c)); }
  const saham = L.reduce((a, x) => a + x.v, 0), sek = {}; for (const x of L) { const k = BY[x.s] ? BY[x.s].sec : 'Lainnya'; sek[k] = (sek[k] || 0) + x.v; } const S = Object.entries(sek).sort((a, b) => b[1] - a[1])[0], p = (rugi / tot) * 100, besar = (L[0].v / tot) * 100;
  const pesan = [p > 10 ? 'Total risiko tinggi. Kurangi ukuran posisi.' : '', L.length > 1 && S[1] / saham > .6 ? `Konsentrasi sektor ${S[0]} ${F0.format((S[1] / saham) * 100)}%.` : '', L.length > 1 && besar > 40 ? `Bobot ${L[0].s} ${F0.format(besar)}% dari portofolio.` : ''].filter(Boolean), kecil = [tanpa ? `${tanpa} posisi tanpa stop loss, belum dihitung.` : '', apes > rugi * 1.02 ? `Dengan slippage ${rp(-apes)}.` : ''].filter(Boolean).join(' ');
  return `<section class="bagian" id="risiko"><div class="kepala"><h2>Risiko portofolio</h2></div><dl class="rinci" style="margin-block:.2rem 0"><dt>Semua stop loss kena<small>Dari nilai sekarang</small></dt><dd>${tanpa === L.length ? 'n/a' : `${rp(-rugi)} (${F1.format(p)}%)`}</dd></dl>${kecil ? `<p class="keterangan kecil">${kecil}</p>` : ''}<div id="rsk"><p class="keterangan" style="margin-top:.8rem">Menghitung risiko</p></div>${pesan.length ? `<ul class="butir awas" style="margin-top:.6rem">${pesan.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="keterangan kecil" style="margin-top:.6rem">Stop loss tidak dieksekusi otomatis.</p>${DATA.demo ? '' : '<button class="lanjut" data-act="trail"><b>Trailing stop</b><span>Level exit tiap posisi</span></button><button class="lanjut" data-act="stres"><b>Stress test</b><span>Penurunan IHSG sebelumnya, beta, komoditas</span></button>'}</section>`;
}

const tutupDulu = (f) => () => { if (isOpen) closeSheet(); f(); };
Object.assign(ACT, { gdatar: () => pakaiAlat('h'), gmiring: () => pakaiAlat('t'), ghapus: () => { if (!G || !G.S.gambar.length) return toast('Belum ada garis'); const l = G.S.gambar, x = l.pop(), s = cur; tulisGaris(s, l); G.minta(); toast('Garis dihapus', 'Batalkan', () => { const kini = cur === s && G ? STUDIO.garis() || G.S.gambar : ambilGaris(s); kini.push(x); tulisGaris(s, kini); G?.minta(); }); /* daftar yang berlaku saat itu, supaya garis yang dibuat sesudahnya tidak ikut hilang */ }, kedunia: tutupDulu(() => bukaPetak('dunia')), kesektor: tutupDulu(() => bukaPetak('sektor')), kedompet: tutupDulu(() => go('dompet')), ketabel: tutupDulu(() => { ui.lihat = 'tabel'; store.set('lihatdaftar', 'tabel'); $('#q').value = ui.q = ''; setSeg($('[data-seg=lihat]'), 'tabel'); listStocks(); go('cari'); }) });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.kolom) { Object.assign(TB, { k: d.kolom, i: d.kolom === 'harga' ? 1 : 0, a: -1 }); store.set('tabel', TB); buzz(4); listStocks(); } else if (d.urutkol) { const i = +d.urutkol; TB.a = TB.i === i ? -TB.a : i < 0 ? 1 : -1; TB.i = i; store.set('tabel', TB); buzz(4); listStocks(); $(`[data-urutkol="${i}"]`)?.focus({ preventScroll: true }); }
  else if (d.sektor) sektorSheet(d.sektor, d.mk, d.masa); else if (d.aturan) { AT = d.aturan; buzz(4); gambarUji(); $(`[data-aturan="${AT}"]`)?.focus({ preventScroll: true }); }
  else if (d.ujis) ujiSheet(d.ujis); else if (d.loncat) { buzz(4); pilihBagian(d.loncat); } });
