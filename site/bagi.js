/* Share saham: satu gambar teknikal (Lengkap 9:16 atau Ringkas 4:5) dan captionnya, dibuat di HP lalu dikirim lewat menu share. Angkanya dari bagi-hitung.js */
'use strict';
const BAGI = (() => {
  const W = 1080, M = 56, ada = Number.isFinite, uang = BAGIH.uang, tgl = BAGIH.tgl, kali = BAGIH.kali;
  const WARNA = {
    terang: { dasar: '#FFFFFF', ink: '#0F2A26', redup: '#536864', garis: '#DCE5E2', naung: '#EEF3F2', naik: '#0A6E46', turun: '#B23818', emas: '#FFBF2B', tepi: '#0F2A26', air: '#1F6486', ungu: '#6A4FA3', zona: 'rgba(31,100,134,.10)', entry: 'rgba(255,191,43,.30)', vn: '#A9D2BE', vt: '#E5B9AB' },
    gelap: { dasar: '#0D0F11', ink: '#E3E7EA', redup: '#A0A8B1', garis: '#2A2E34', naung: '#181B1F', naik: '#46E0AE', turun: '#FF6E6A', emas: '#F5B82E', tepi: '#0D0F11', air: '#6CB6E8', ungu: '#B9A2F2', zona: 'rgba(108,182,232,.13)', entry: 'rgba(245,184,46,.22)', vn: '#17614C', vt: '#7A3136' },
  };
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function gambar(D, { tema = 'terang', bentuk = 'lengkap', ikon } = {}) {
    const H = bentuk === 'lengkap' ? 1920 : 1350, cv = document.createElement('canvas'), K = WARNA[tema], { s, h, r, q } = D; cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const huruf = (px, w = 500) => { x.font = `${w} ${px}px Mona, system-ui, sans-serif`; };
    const tulis = (t, X, Y, px, w, c, rata = 'left', maks = 0) => { huruf(px, w); x.fillStyle = K[c] || c; x.textAlign = rata; x.textBaseline = 'alphabetic'; t = String(t); if (maks) { while (x.measureText(t).width > maks && t.length > 2) t = t.replace(/.…?$/, '…'); } x.fillText(t, X, Y); return x.measureText(t).width; };
    const pas = (t, X, Y, px, w, c, rata, maks) => { huruf(px, w); const l = x.measureText(String(t)).width; return tulis(t, X, Y, l > maks ? Math.floor(px * maks / l) : px, w, c, rata); }; // angka panjang mengecil, tidak dipotong
    const garis = (Y, a = M, b = W - M, c = 'garis', l = 2) => { x.fillStyle = K[c]; x.fillRect(a, Math.round(Y), b - a, l); };
    const nada = (v) => (v > 0 ? 'naik' : v < 0 ? 'turun' : 'redup'), kata = (v) => (typeof v === 'string' ? v : v > 0 ? 'Bullish' : v < 0 ? 'Bearish' : 'Netral'), persen = (v) => pct(v);
    const segi = (X, Y, v, u = 9) => { x.fillStyle = K[nada(v)]; x.beginPath(); if (v > 0) { x.moveTo(X, Y - u); x.lineTo(X + u, Y + u * .8); x.lineTo(X - u, Y + u * .8); } else if (v < 0) { x.moveTo(X, Y + u * .9); x.lineTo(X + u, Y - u * .9); x.lineTo(X - u, Y - u * .9); } else x.rect(X - u, Y - 3, u * 2, 6); x.fill(); };
    x.fillStyle = K.dasar; x.fillRect(0, 0, W, H);

    const sinyal = () => { garis(y); if (!D.sn.length) tulis('Tidak ada sinyal teknikal baru dalam 5 hari terakhir', M, y + 40, 26, 500, 'redup'); let X0 = M; const Y0 = y + 40; for (const [t, a] of D.sn) { huruf(26, 600); const w = x.measureText(t).width + 30; if (X0 + w > W - M) break; segi(X0 + 9, Y0 - 9, a, 8); tulis(t, X0 + 26, Y0, 26, 600, 'ink'); X0 += w + 30; } y += 56; };

    /* kepala */
    let y = 122; const kode = tulis(s.s, M - 4, y, 116, 800, 'ink'); const hw = tulis(money(s.p, s.mk).replace('Rp', ''), W - M, y - 14, 84, 750, 'ink', 'right'); tulis(persen(s.d), W - M, y + 40, 36, 700, nada(s.d), 'right');
    tulis(s.n, M, y + 40, 30, 600, 'ink', 'left', W - 2 * M - 190); tulis(s.sec, M, y + 76, 27, 450, 'redup'); tulis(`${D.waktu} ${tgl(s.day)}`, W - M, y + 78, 27, 450, 'redup', 'right');

    /* rating */
    y = 222; garis(y); const lebar = (W - 2 * M) / 4; ['1D', '1W', '1M'].forEach((t, k) => { const X = M + k * lebar, v = D.rt[k]; tulis(`Rating ${t}`, X, y + 42, 25, 450, 'redup'); if (v == null) tulis('n/a', X, y + 80, 31, 700, 'redup'); else tulis(RATING[v], X, y + 80, 31, 700, nada(v), 'left', lebar - 14); });
    if (D.mj) { tulis('Analyst Desk', M + 3 * lebar, y + 42, 25, 450, 'redup'); const w = tulis(D.mj[0], M + 3 * lebar, y + 80, 31, 700, D.mj[0] === 'Buy' ? 'naik' : D.mj[0] === 'Avoid' ? 'turun' : 'ink'); tulis(`${D.mj[1]}/${D.mj[2]}`, M + 3 * lebar + w + 12, y + 80, 25, 500, 'redup'); }
    else { tulis('RVOL', M + 3 * lebar, y + 42, 25, 450, 'redup'); tulis(kali(D.rvol), M + 3 * lebar, y + 80, 31, 700, 'ink'); }
    garis(y + 100);

    /* chart */
    const penuh = bentuk === 'lengkap', n = Math.min(125, h.c.length), a0 = h.c.length - n, KR = 178, x1 = W - M - KR, lb = (x1 - M) / n, X = (i) => M + (i - a0 + .5) * lb;
    const yl = y + 138; let lx = M; [['MA20', 'm20', 'emas'], ['MA50', 'm50', 'air'], ['MA200', 'm200', 'ungu']].forEach(([t, k, c]) => { const v = r[k][D.i]; if (!ada(v)) return; x.fillStyle = K[c]; x.fillRect(lx, yl - 11, 26, 6); lx += 36; lx += tulis(t, lx, yl, 25, 500, 'redup') + 9; lx += tulis(num(fraksi(s, v / q)), lx, yl, 25, 700, 'ink') + 34; });
    const ya = yl + 28, yb = (penuh ? 778 : 745) - (D.plan ? (penuh ? 50 : 34) : 0); let hi = -Infinity, lo = Infinity; for (let i = a0; i <= D.i; i++) { hi = Math.max(hi, h.h[i]); lo = Math.min(lo, h.l[i]); }
    const batasA = hi + (hi - lo) * .22, batasB = lo - (hi - lo) * .22, plot = D.lv.filter((l) => l.sg && l.sg !== 'POC').map((l) => ({ ...l, y0: l.v * q })).filter((l) => l.y0 <= batasA && l.y0 >= batasB); for (const l of plot) { hi = Math.max(hi, l.y0); lo = Math.min(lo, l.y0); } if (D.plan) { lo = Math.min(lo, D.plan.lo * q); }
    const pad = (hi - lo) * .035 || hi * .03 || 1; /* harga yang tidak bergerak tetap punya rentang */ hi += pad; lo -= pad; const Y = (v) => ya + ((hi - v) / (hi - lo)) * (yb - ya);
    x.save(); x.beginPath(); x.rect(0, ya, W, yb - ya); x.clip();
    for (const z of D.zona) { const p = Y(z.hi), w = Math.max(4, Y(z.lo) - p); if (p < yb && p + w > ya && plot.some((l) => Math.abs(l.v * q - (z.lo + z.hi) / 2) < z.hi * .02)) { x.fillStyle = K.zona; x.fillRect(M, p, x1 - M, w); } }
    if (D.plan) { x.fillStyle = K.entry; const p = Y(D.plan.hi * q); x.fillRect(X(D.i - 32), p, x1 - X(D.i - 32), Math.max(5, Y(D.plan.lo * q) - p)); }
    for (const [k, c] of [['m200', 'ungu'], ['m50', 'air'], ['m20', 'emas']]) { x.strokeStyle = K[c]; x.lineWidth = 3.4; x.lineJoin = 'round'; x.beginPath(); let m = false; for (let i = a0; i <= D.i; i++) { const v = r[k][i]; if (!ada(v)) { m = false; continue; } m ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v)); m = true; } x.stroke(); }
    const bd = Math.max(2, Math.round(lb * .66)); for (let i = a0; i <= D.i; i++) { const nk = h.c[i] >= h.o[i]; x.fillStyle = K[nk ? 'naik' : 'turun']; x.fillRect(Math.round(X(i)) - 1, Y(h.h[i]), 2, Math.max(1, Y(h.l[i]) - Y(h.h[i]))); const p = Y(Math.max(h.o[i], h.c[i])); x.fillRect(Math.round(X(i) - bd / 2), p, bd, Math.max(2, Y(Math.min(h.o[i], h.c[i])) - p)); }
    x.restore();
    // tangga harga di kanan: label digeser bila berdekatan, garisnya tetap di harga sebenarnya
    const label = [...plot.map((l) => ({ sg: l.sg, v: l.v, w: l.w, y: Y(l.y0) })), { sg: 'Last', v: s.p, w: 'ink', y: Y(s.p * q), kini: 1 }]; if (D.plan && s.p !== D.plan.hi) label.push({ sg: 'Entry', v: D.plan.hi, w: 'emas', y: Y(D.plan.hi * q), tl: 1 });
    label.sort((a, b) => a.y - b.y); const JR = 36; label.forEach((l) => (l.t = l.y)); for (let u = 0; u < 60; u++) for (let k = 1; k < label.length; k++) { const g = JR - (label[k].t - label[k - 1].t); if (g > 0) { label[k].t += g / 2; label[k - 1].t -= g / 2; } } { const k = label[0].t - (ya + 14); if (k < 0) { label[0].t -= k; for (let j = 1; j < label.length; j++) label[j].t = Math.max(label[j].t, label[j - 1].t + JR); } const e = label.at(-1).t - (yb - 6); if (e > 0) { label.at(-1).t -= e; for (let j = label.length - 2; j >= 0; j--) label[j].t = Math.min(label[j].t, label[j + 1].t - JR); } }
    for (const l of label) { x.strokeStyle = K[l.w]; x.lineWidth = l.kini ? 2.5 : 2; x.setLineDash(l.kini ? [] : [7, 6]); x.globalAlpha = l.kini ? 1 : .75; x.beginPath(); x.moveTo(l.kini ? X(D.i) : l.sg === 'Entry' ? X(D.i - 32) : M, l.y); x.lineTo(x1, l.y); x.stroke(); x.setLineDash([]); x.beginPath(); x.moveTo(x1, l.y); x.lineTo(x1 + 16, l.t); x.stroke(); x.globalAlpha = 1; const c = l.w === 'emas' ? 'ink' : l.w; if (l.kini) { x.fillStyle = K.ink; x.fillRect(x1 + 16, l.t - 18, KR - 16, 36); } const lw = tulis(l.sg, x1 + 26, l.t + 9, 24, l.kini ? 700 : 600, l.kini ? K.dasar : c), kn = l.kini ? 10 : 0; pas(num(l.v), W - M - kn, l.t + 9, 26, 750, l.kini ? K.dasar : c, 'right', KR - 26 - kn - lw - 10); }

    /* volume, RSI, MACD */
    const panel = (y0, t, nm, v, wn) => { garis(y0, M, x1, 'garis', 1.5); tulis(nm, x1 + 26, y0 + 34, 24, 600, 'redup'); tulis(v, W - M, y0 + 34, 26, 750, wn || 'ink', 'right'); return y0 + t; };
    let yp = yb + 14; { const t = 60, m = Math.max(...h.vol.slice(a0)) || 1; panel(yp, t, 'RVOL', kali(D.rvol)); for (let i = a0; i <= D.i; i++) { const g = (h.vol[i] / m) * (t - 8); x.fillStyle = K[h.c[i] >= h.o[i] ? 'vn' : 'vt']; x.fillRect(Math.round(X(i) - bd / 2), yp + t - g, bd, g); } yp += t + 12; }
    const deret = (a, y0, t, mn, mx, c, l = 3) => { x.strokeStyle = K[c]; x.lineWidth = l; x.beginPath(); let m = false; for (let i = a0; i <= D.i; i++) { if (!ada(a[i])) continue; const p = y0 + ((mx - a[i]) / (mx - mn)) * t; m ? x.lineTo(X(i), p) : x.moveTo(X(i), p); m = true; } x.stroke(); };
    if (ada(r.rsi[D.i])) { const t = 72, v = r.rsi[D.i]; panel(yp, t, 'RSI', F0.format(v), v >= 70 ? 'turun' : v <= 30 ? 'naik' : 'ink'); const y0 = yp + 8, p = (z) => y0 + ((90 - z) / 80) * (t - 12); x.fillStyle = K.naung; x.fillRect(M, p(70), x1 - M, p(30) - p(70)); deret(r.rsi, y0, t - 12, 10, 90, 'ink'); yp += t + 12; }
    if (penuh && ada(r.macd.h[D.i])) { const t = 72, A = [r.macd.m, r.macd.s, r.macd.h].flatMap((z) => z.slice(a0)).filter(ada).map(Math.abs), m = Math.max(...A) || 1, y0 = yp + 8, u = t - 12; panel(yp, t, 'MACD', D.ind.find((z) => z[0].startsWith('MACD'))?.[1], nada(D.ind.find((z) => z[0].startsWith('MACD'))?.[2])); for (let i = a0; i <= D.i; i++) { const v = r.macd.h[i]; if (!ada(v)) continue; const g = (Math.abs(v) / m) * u / 2; x.fillStyle = K[v >= 0 ? 'vn' : 'vt']; x.fillRect(Math.round(X(i) - bd / 2), v >= 0 ? y0 + u / 2 - g : y0 + u / 2, bd, Math.max(1, g)); } deret(r.macd.m, y0, u, -m, m, 'ink'); deret(r.macd.s, y0, u, -m, m, 'emas'); yp += t + 6; }
    { let akhir = -99; garis(yp, M, x1, 'garis', 1.5); for (let i = a0 + 1; i <= D.i; i++) { const d = new Date(h.t[i] * 864e5), e = new Date(h.t[i - 1] * 864e5); if (d.getUTCMonth() !== e.getUTCMonth() && X(i) - akhir > 90 && X(i) < x1 - 50) { tulis(BLN[d.getUTCMonth()], X(i), yp + 30, 24, 450, 'redup'); akhir = X(i); } } yp += 30; }

    /* trading plan */
    y = yp + 20; garis(y); const P = D.plan, kol = (W - 2 * M) / 5;
    if (P) { const w = tulis(D.status[0], M, y + 37, 29, 750, s.v === 'menarik' ? 'naik' : 'ink'); if (D.status[1]) pas(D.status[1], M + w + 18, y + 37, 25, 500, 'redup', 'left', W - 2 * M - w - 18); y += 50; garis(y); }
    if (P) [['Entry', `${num(P.lo)}–${num(P.hi)}`, s.p > P.hi ? 'Last di atas area' : s.p < P.lo ? 'Last di bawah area' : 'Last di area entry', 'ink'], ['Stop loss', num(P.cut), persen((P.cut / P.hi - 1) * 100), 'turun'], ['Target 1', num(P.t1), persen((P.t1 / P.hi - 1) * 100), 'naik'], ['Target 2', P.t2 ? num(P.t2) : 'n/a', P.t2 ? persen((P.t2 / P.hi - 1) * 100) : '', 'naik'], ['Risk/reward', `1 : ${F1.format(P.rr)}`, `dari ${num(P.hi)}`, 'ink']].forEach(([t, v, k, c], j) => { const X0 = M + [0, 1.5, 2.45, 3.4, 4.2][j] * kol; tulis(t, X0, y + 40, 25, 450, 'redup'); tulis(v, X0, y + 80, 33, 750, c); tulis(k, X0, y + 112, 24, 500, 'redup'); });
    else { tulis('Trading plan', M, y + 40, 25, 450, 'redup'); tulis(D.status[0] || 'n/a', M, y + 80, 33, 750, s.v === 'hindari' ? 'turun' : 'ink'); tulis(D.status.slice(1).join(' '), M, y + 112, 24, 500, 'redup', 'left', W - 2 * M); }
    y += 130; garis(y);

    /* tabel indikator dan level */
    if (penuh) {
      const g = 52, k1 = M + (W - 2 * M - g) / 2, k2 = k1 + g, br = 35; tulis('Indikator 1D', M, y + 38, 27, 700, 'ink'); tulis(`${D.jml[0]} bullish, ${D.jml[2]} bearish`, k1, y + 40, 24, 500, 'redup', 'right'); tulis('Level harga', k2, y + 40, 27, 700, 'ink'); tulis('Jarak', W - M, y + 40, 24, 500, 'redup', 'right');
      D.ind.slice(0, 10).forEach(([t, v, a], j) => { const p = y + 82 + j * br; const nw = tulis(t, M, p, 25, 450, 'redup'); pas(v, k1 - 160, p, 26, 700, 'ink', 'right', k1 - 160 - M - nw - 12); tulis(kata(a), k1, p, 25, 600, typeof a === 'string' ? 'ink' : nada(a), 'right'); });
      [...D.lv, { nm: 'Last price', v: s.p, w: 'ink', kini: 1 }].sort((a, b) => b.v - a.v).slice(0, 10).forEach((l, j) => { const p = y + 82 + j * br; if (l.kini) { x.fillStyle = K.ink; x.fillRect(k2, p - 26, W - M - k2, 35); } const c = l.kini ? K.dasar : null; x.fillStyle = K[l.w]; if (!l.kini) x.fillRect(k2, p - 18, 6, 20); tulis(l.nm, k2 + (l.kini ? 12 : 18), p, 25, l.kini ? 700 : 450, c || 'redup'); tulis(num(l.v), W - M - 118, p, 26, 700, c || 'ink', 'right'); if (!l.kini) pas(persen((l.v / s.p - 1) * 100), W - M, p, 25, 550, l.v > s.p ? 'naik' : 'turun', 'right', 104); });
      y += 82 + 9 * br + 20; garis(y);
      const f = D.f, baris = [...D.gerak.map(([t, v]) => [t, persen(v), nada(v)]), ['RS Rating', D.s.x?.rs ? `${D.s.x.rs}` : 'n/a', 'ink'], ['ATR 14', ada(D.atr) ? `${F1.format(D.atr)}%` : 'n/a', 'ink'], ['PER', f.pe != null ? `${num(f.pe)}x` : 'n/a', 'ink'], ['PBV', f.pb != null ? `${num(f.pb)}x` : 'n/a', 'ink'], ['ROE', f.roe != null ? `${F1.format(f.roe).replace('-', '−')}%` : 'n/a', 'ink'], ['Dividend yield', f.div != null ? `${F1.format(f.div)}%` : 'n/a', 'ink'], ['Transaksi', uang(s.val, s.mk), 'ink'], ['Market cap', f.mc != null ? uang(f.mc, s.mk) : 'n/a', 'ink']].slice(0, 12), kl = (W - 2 * M) / 6;
      baris.forEach(([t, v, c], j) => { const X0 = M + (j % 6) * kl, Y0 = y + 34 + Math.floor(j / 6) * 74; tulis(t, X0, Y0, 23, 450, 'redup', 'left', kl - 8); tulis(v, X0, Y0 + 32, 27, 700, c, 'left', kl - 8); }); y += 34 + 74 + 46;
      sinyal();
    } else {
      const I = Object.fromEntries(D.ind.map((z) => [z[0].split(' ')[0], z])), sel = [['MACD', I.MACD], ['Stochastic', I.Stochastic], ['ADX', I.ADX], ['SuperTrend', I.SuperTrend], ['MFI', I.MFI]].filter((z) => z[1]); sel.slice(0, 5).forEach(([t, z], j) => { const X0 = M + j * kol; tulis(t, X0, y + 38, 25, 450, 'redup'); tulis(kata(z[2]), X0, y + 74, 28, 700, typeof z[2] === 'string' ? 'ink' : nada(z[2]), 'left', kol - 8); }); y += 94;
    }
    if (!penuh) sinyal();
    /* kaki */
    const yk = H - 40; garis(yk - 48); if (ikon) x.drawImage(ikon, M, yk - 27, 36, 36); tulis('Fin Sabana', M + (ikon ? 48 : 0), yk, 27, 700, 'ink'); tulis(`Bukan rekomendasi investasi. Data ${D.sumber}.`, W - M, yk, 24, 450, 'redup', 'right'); cv.sisa = yk - 48 - y; return cv;
  }

  /* ---------- layar ---------- */
  let U = null, ikon = null; const st = { b: store.get('bagi', '') === 'ringkas' ? 'ringkas' : 'lengkap' }, tema = () => (document.documentElement.hasAttribute('data-gelap') ? 'gelap' : 'terang');
  const lepas = () => { if (U?.url) URL.revokeObjectURL(U.url); if (U) { U.url = ''; U.blob = null; } };
  const muatIkon = () => (ikon ? null : new Promise((ok) => { const g = new Image(); g.onload = () => { ikon = g; ok(); }; g.onerror = ok; g.src = 'icons/icon-192.png'; }));
  async function data(s) {
    const h = uraiLilin(await loadHist(s.s)); if (!h.c?.length) throw new Error('kosong'); let l = null; // 1W dan 1M memakai riwayat 5 tahun bila ada, sama dengan Indikator teknikal
    const lima = MTFH.penuh(h) ? fetch(`data/l/${encodeURIComponent(s.s)}.json`, { signal: batasWaktu(12e3) }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) l = MTFH.sambung(h, uraiLilin(j)); }).catch(() => {}) : null;
    await Promise.all([lima, SCAN.muat(), POLA.muat(), MEJA.muat(), document.fonts?.load('700 30px Mona').catch(() => {}), muatIkon()]);
    return BAGIH.potret(s, h, l);
  }
  const kotak = () => $('#bgi-g', SB), kolom = () => $('#bgi-t', SB), tombol = (mati) => { for (const b of $$('.bgi-a button', SB)) b.disabled = mati; };
  const salah = () => { const e = kotak(); if (e) e.innerHTML = '<div class="kosong">Gambar belum bisa dibuat, data historis belum termuat.<br><button class="tautan" data-act="bagiulang">Coba lagi</button></div>'; };
  async function buat() {
    const u = U, bentuk = st.b, warna = tema(); if (!u?.D || !kotak()) return; const no = (u.no = (u.no || 0) + 1), cv = gambar(u.D, { tema: warna, bentuk, ikon }), blob = await new Promise((ok) => cv.toBlob(ok, 'image/png')); cv.width = cv.height = 0;
    if (U !== u || no !== u.no || !kotak()) return; if (!blob) return salah();
    lepas(); u.blob = blob; u.url = URL.createObjectURL(blob); u.tema = warna; u.bentuk = bentuk; const g = new Image(); g.alt = `Gambar teknikal ${u.s.s}`; g.src = u.url; kotak().replaceChildren(g); tombol(false);
  }
  const tinggi = () => { const t = kolom(); if (t) { const y = SB.scrollTop; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; SB.scrollTop = y; } }; // posisi gulir dikembalikan supaya kursor tidak terlempar ke balik papan ketik
  async function muat() {
    const u = U; try { const D = await data(u.s); if (U !== u || !kotak()) return; u.D = D; if (!u.ubah) u.cap = BAGIH.caption(D); const t = kolom(); t.value = u.cap; t.disabled = false; tinggi(); await buat(); }
    catch (e) { if (U === u) salah(); }
  }
  function buka(k) {
    const s = BY[k]; if (!s) return; lepas(); if (U?.s !== s) U = { s, D: null, cap: '', ubah: false };
    openSheet(`<h2>Share ${k}</h2><div class="bgi-s">${seg('bagib', [['lengkap', 'Lengkap'], ['ringkas', 'Ringkas']], st.b)}</div><div id="bgi-g" class="bgi-g"><div class="kosong">Membuat gambar</div></div>
    <label class="bgi-c"><span>Caption</span><textarea id="bgi-t" rows="6" ${U.cap ? '' : 'disabled'}></textarea></label><p class="keterangan kecil">Caption ikut disalin saat share. Tempel jika aplikasi tujuan hanya menerima gambarnya.</p>
    <div class="bilah bgi-a${ios ? ' dua' : ''}"><button class="pil emas" data-act="bagikirim" disabled>Share</button><button class="pil" data-act="bagisalin" disabled>Salin caption</button>${ios ? '' : '<button class="pil" data-act="bagisimpan" disabled>Simpan</button>'}</div>`, { label: `Share ${k}`, ulang: () => buka(k) });
    kolom().value = U.cap; tinggi(); if (U.D) buat(); else muat();
  }
  const salin = async (diam) => { const t = (kolom()?.value || '').trim(); if (!t) { if (!diam) toast('Caption masih kosong'); return false; } try { await navigator.clipboard.writeText(t); if (!diam) toast('Caption disalin'); return true; } catch (e) { if (!diam) toast('Caption belum bisa disalin'); return false; } };
  const berkas = () => new File([U.blob], `${U.s.s}-${U.s.day}-${U.bentuk}.png`, { type: 'image/png' });
  function simpan(pesan) { if (!U?.url) return; const a = document.createElement('a'); a.href = U.url; a.download = berkas().name; a.click(); toast(pesan || 'Gambar disimpan'); }
  // Gambar sudah siap sebelum tombol ditekan: menu share di iPhone hanya terbuka langsung dari ketukan, tanpa menunggu apa pun
  function kirim() {
    if (!U?.blob) return; const f = berkas(), t = kolom().value.trim(), d = { files: [f] }; if (t) d.text = t; buzz(6); const sal = t ? salin(true) : false, gagal = async () => simpan((await sal) ? 'Gambar disimpan, caption disalin' : '');
    if (!navigator.canShare?.({ files: [f] })) return gagal(); navigator.share(d).catch((e) => { if (!['AbortError', 'InvalidStateError'].includes(e.name)) gagal(); });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen) return; if (b.dataset.bagi) { buzz(4); return buka(b.dataset.bagi); }
    if (b.parentNode?.dataset?.seg === 'bagib' && b.dataset.v !== st.b) { st.b = b.dataset.v; store.set('bagi', st.b); buzz(4); tombol(true); buat(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'bgi-t' && U) { U.cap = e.target.value; U.ubah = true; tinggi(); } });
  addEventListener('resize', () => { if (isOpen) tinggi(); });
  new MutationObserver(() => { if (isOpen && U?.D && U.tema !== tema() && kotak()) buat(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-gelap'] });
  Object.assign(ACT, { bagikirim: kirim, bagisalin: () => salin(), bagisimpan: () => simpan(), bagiulang: () => { if (!U || !kotak()) return; kotak().innerHTML = '<div class="kosong">Membuat gambar</div>'; muat(); } });
  return { buka, uji: { gambar, U: () => U } };
})();
