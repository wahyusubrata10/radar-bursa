/* Share saham: angka dan caption untuk gambar yang dibagikan. Sumbernya sama dengan halaman saham (TK, MTFH, INDH), dan hanya data pasar:
   posisi, stop loss riil, dan simulasi pengguna tidak pernah dibaca di sini. Tidak menyentuh layar */
'use strict';
const BAGIH = (() => {
  const ada = Number.isFinite;
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  // Status yang sama dengan halaman saham. Trading plan tidak pernah tampil tanpa status ini, supaya penerima tahu sahamnya lolos kriteria atau tidak
  function status(s, plan) {
    const [, j, t] = JUDUL(s, '').map((x) => String(x || '')), kecil = (x) => x.replace(/^M/, 'm'); if (!plan) return [j, t].filter(Boolean);
    if (s.v === 'menarik') return ['Lolos kriteria', t]; if (s.wait) return [s.wait === 'turun' ? 'Tunggu pullback' : 'Tunggu konfirmasi', t];
    return /^Risk\/reward/.test(j) ? ['Belum layak entry', `${j} dari last price${t ? `, ${kecil(t)}` : '.'}`] : [j, t].filter(Boolean);
  }

  /* ---------- semua angka di gambar, dikumpulkan dari yang sudah tampil di halaman saham ---------- */
  function potret(s, h, panjang) {
    const q = h.q, i = h.c.length - 1, r = TK.deret(h), B = MTFH.tiga(h, panjang || h, s.sb), P = Object.fromEntries(B.D.map((x) => [x[0], x])), hp = (v) => num(fraksi(s, v / q)), f = s.f || {};
    const st = INDH.superTrend(h), ic = INDH.ichimoku(h), vw = INDH.vwap(h), atr = TK.atr(h)[i], a = Math.max(ic.A[i], ic.B[i]), b = Math.min(ic.A[i], ic.B[i]), c = h.c[i], arah = (v, t = 0) => (v > t ? 1 : v < -t ? -1 : 0);
    const o = [], T = (n, v, x) => o.push([n, v, x]), ambil = (k) => (P[k] ? P[k][1] : null);
    if (P.rsi) T('RSI 14', F1.format(P.rsi[2]), P.rsi[2] >= 70 ? 'Overbought' : P.rsi[2] <= 30 ? 'Oversold' : ambil('rsi'));
    if (P.macd) T('MACD 12, 26, 9', (Math.abs(r.macd.h[i] / q) < 10 ? F1 : F0).format(r.macd.h[i] / q).replace('-', '−'), ambil('macd'));
    if (P.stoch) T('Stochastic 14, 3', F0.format(P.stoch[2]), P.stoch[2] > 80 ? 'Overbought' : P.stoch[2] < 20 ? 'Oversold' : ambil('stoch'));
    if (P.adx) T('ADX 14', F0.format(P.adx[2]), P.adx[2] < 20 ? 'Tanpa tren' : ambil('adx'));
    if (P.mfi) T('MFI 14', F0.format(P.mfi[2]), P.mfi[2] >= 80 ? 'Overbought' : P.mfi[2] <= 20 ? 'Oversold' : ambil('mfi'));
    if (P.bb) T('Bollinger %B', String(Math.round(P.bb[2]) || 0).replace('-', '−'), P.bb[2] > 100 ? 'Atas band' : P.bb[2] < 0 ? 'Bawah band' : ambil('bb'));
    if (st.s[i]) T('SuperTrend 10, 3', hp(st.v[i]), st.s[i]);
    if (ada(a) && ada(b)) T('Ichimoku', `${hp(b)}–${hp(a)}`, c > a ? 1 : c < b ? -1 : 0);
    if (ada(vw[i])) T('VWAP 20', hp(vw[i]), arah(c / vw[i] - 1, .005));
    if (P.obv) T('OBV vs MA20', P.obv[1] > 0 ? 'Di atas' : 'Di bawah', ambil('obv'));
    const plan = s.v !== 'hindari' && s.plan && !s.tp ? s.plan : null, z = h.z || [], L = [], tg = (x) => (x.lo + x.hi) / 2 / q, lv = (nm, sg, v, w, x = 0) => { if (v > 0) L.push({ nm, sg, v: fraksi(s, v), w, x }); };
    z.filter((x) => x.j === 'a').slice(0, 2).forEach((x, k) => lv(`Resistance ${k + 1}`, `R${k + 1}`, tg(x), 'air', x.n)); z.filter((x) => x.j === 'b').slice(0, 2).forEach((x, k) => lv(`Support ${k + 1}`, `S${k + 1}`, tg(x), 'air', x.n));
    if (plan) { lv('Target 2', 'TP2', plan.t2, 'naik'); lv('Target 1', 'TP1', plan.t1, 'naik'); lv('Stop loss', 'SL', plan.cut, 'turun'); }
    const pf = i > 40 ? TK.profil(h, Math.max(0, i - 119), i) : null; if (pf) lv('Point of control', 'POC', poc(s, pf, q), 'ungu'); lv('High 52 minggu', '', s.hi, 'redup'); lv('Low 52 minggu', '', s.lo, 'redup');
    const sn = [], sc = SCAN.punya(s), pl = POLA.punya(s); if (pl) sn.push([POLAH.JENIS[pl[0]][0] + (pl[2] ? '' : ', belum breakout'), pl[1]]);
    if (sc) SCANH.KUNCI.filter((k) => k in sc).sort((x, y) => sc[x] - sc[y]).forEach((k) => sn.push([SCANH.JENIS[k][1], SCANH.JENIS[k][2]])); if (!sc) (s.sg || []).forEach((k) => SINYAL[k] && sn.push([SINYAL[k].n, 1]));
    let mj = null; try { const k = MEJA.uji.putusan(s.s); if (k) mj = [{ buy: 'Buy', wait: 'Wait', avoid: 'Avoid' }[k], MEJA.uji.J().d[s.s][7], MEJA.uji.J().n]; } catch { mj = null; }
    const v20 = h.vol.slice(-21, -1).reduce((x, y) => x + y, 0) / 20;
    return { s, h, r, q, i, rt: MTFH.TF.map((k) => TK.rating(B[k])), jml: TK.jumlah(B.D), ind: o, plan, lv: L, zona: z, sn, mj, atr: (atr / c) * 100, rvol: h.vol[i] > 0 && v20 > 0 ? h.vol[i] / v20 : NaN, waktu: final(s) ? 'Closing' : 'Harga', sumber: s.sb ? 'CNBC Indonesia' : 'Yahoo Finance', gerak: [['1 minggu', s.w], ['1 bulan', s.m], ['3 bulan', s.x?.m3], ['1 tahun', s.y]].filter((x) => ada(x[1])), f, status: status(s, plan) };
  }

  const uang = (v, mk) => { if (!ada(v)) return 'n/a'; if (mk === 'us') v /= DATA.usd; const [b, u] = v >= 1e12 ? [1e12, 'T'] : v >= 1e9 ? [1e9, mk === 'us' ? 'B' : 'M'] : [1e6, mk === 'us' ? 'M' : 'jt'], z = v / b; return `${mk === 'us' ? '$' : 'Rp'}${(z >= 100 ? F0 : F1).format(z)} ${u}`; };
  const poc = (s, f, q) => Math.min(Math.max((f.ramai[0] + f.ramai[1]) / 2 / q, s.lo || 0), s.hi || Infinity); // tengah kelompok harga teramai, tidak pernah di luar rentang 52 minggu
  const kali = (v) => (ada(v) ? `${F1.format(v)}x` : 'n/a');
  const tgl = (t) => { const d = new Date(`${t}T00:00:00Z`); return `${d.getUTCDate()} ${BLN[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

  function caption(D) {
    const { s, plan: P, rt, r, q } = D, L = (sg) => D.lv.find((l) => l.sg === sg), I = Object.fromEntries(D.ind.map((z) => [z[0].split(' ')[0], z])), k = (v) => (v == null ? 'n/a' : typeof v === 'string' ? v.toLowerCase() : v > 0 ? 'bullish' : v < 0 ? 'bearish' : 'netral'), ma = (m) => (r[m][D.i] ? num(fraksi(s, r[m][D.i] / q)) : 'n/a'), o = [];
    o.push(`*${s.s}* ${s.mk === 'us' ? money(s.p, 'us') : num(s.p)} (${pct(s.d)})`, `${s.n}, ${D.waktu.toLowerCase()} ${tgl(s.day)}`, '', `Rating: ${['1D', '1W', '1M'].map((t, i) => `${t} ${rt[i] == null ? 'n/a' : RATING[rt[i]]}`).join(', ')}`, `MA20 ${ma('m20')}, MA50 ${ma('m50')}, MA200 ${ma('m200')}`, `RSI ${ada(r.rsi[D.i]) ? F0.format(r.rsi[D.i]) : 'n/a'}, MACD ${k(I.MACD?.[2])}, Stochastic ${k(I.Stochastic?.[2])}, RVOL ${kali(D.rvol)}`);
    const a = ['R1', 'R2'].map(L).filter(Boolean).map((l) => num(l.v)), b = ['S1', 'S2'].map(L).filter(Boolean).map((l) => num(l.v)); if (a.length) o.push(`Resistance: ${a.join(', ')}`); if (b.length) o.push(`Support: ${b.join(', ')}`); if (D.sn.length) o.push(`Sinyal: ${D.sn.slice(0, 4).map((z) => z[0]).join(', ')}`);
    if (P) o.push('', `Status: ${D.status[0]}`, ...(D.status[1] ? [D.status[1]] : []), '', 'Trading plan', `Entry ${num(P.lo)}–${num(P.hi)}`, `Stop loss ${num(P.cut)} (${pct((P.cut / P.hi - 1) * 100)})`, `Target ${num(P.t1)}${P.t2 ? `, ${num(P.t2)}` : ''}`, `Risk/reward 1 : ${F1.format(P.rr)}`); else if (D.status[0]) o.push('', `${D.status.join('. ')}`);
    o.push('', 'Fin Sabana. Bukan rekomendasi investasi.'); return o.join('\n');
  }

  return { potret, caption, uang, tgl, kali, poc };
})();
