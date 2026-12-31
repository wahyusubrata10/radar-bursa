/* Overview di menu Pasar: konteks makro, foreign flow, advancer/decliner, indeks sektoral BEI, dan money flow antar sektor. Data dari pipeline/pasar.cjs, hitungannya di pasar-hitung.js */
'use strict';
const PASAR = (() => {
  const H = PASARH, st = { r: 'h', i: null, t: null }; let J = null, at = 0, sedang = null, gagal = false, coba = [0, 0], K = null;
  const muat = () => { if (J && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; if (coba[0] === t && Date.now() - coba[1] < 3e4) return Promise.resolve(); coba = [t, Date.now()]; gagal = false; return (sedang = kecil('pasar', 1, H.utuh).then((j) => { sedang = null; if (j) { J = j; at = t; st.i = st.t = null; } else gagal = !J; gambar(); })); };
  const semua = () => { const m = new Map(); for (const s of [...LAIN.semua(), ...DATA.stocks]) if (s.mk === 'id' && !s.old) m.set(s.s, s); return [...m.values()]; }, tg = (t, o = {}) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC', ...o }), net = (n) => `${n < 0 ? 'Net sell' : 'Net buy'} ${big(Math.abs(n))}`, plus = (n) => `${n < 0 ? '−' : '+'}${big(Math.abs(n))}`;
  const MAKRO = ['IDRX', 'BZF', 'GCF', 'GSPC', 'VIX'];

  function gambar() {
    const e = $('#pasar-r'); if (!e || e.hidden) return; if (!J && !gagal) muat(); else if (J && at !== DATA.at) muat(); const l = semua(), [a, b, c] = H.sebaran(l), I = DATA.id, w = [...MAKRO.map((k) => DATA.world.find((x) => x.id === k)).filter(Boolean), ...DATA.world.filter((x) => !MAKRO.includes(x.id) && x.g === 'k')].slice(0, 5), sel = (n, p, d, at2, kl = kls(d)) => `<button ${at2}><small>${n}</small><b>${num(p)}</b><span class="${kl}">${pct(d)}</span></button>`;
    e.innerHTML = `<div class="isi"><section class="bagian"><p class="lu">${terakhir()}</p><div class="ps-m">${sel('IHSG', I.ix.p, I.ix.d, 'data-act="ulang"')}${w.map((x) => sel(esc(x.n), x.p, x.d, `data-w="${x.id}"`, x.id === 'IDRX' || x.id === 'VIX' ? 'diam' : kls(x.d))).join('')}</div>
      <div class="ps-ad"><div class="ps-b" role="img" aria-label="${a} saham naik, ${b} turun, ${c} tetap"><i class="np" style="flex:${a}"></i><i style="flex:${c}"></i><i class="tp" style="flex:${b}"></i></div><div class="ps-k"><span><b class="naik">${F0.format(a)}</b> advancer</span><span>A/D ratio <b>${b ? num(Math.round((a / b) * 100) / 100) : 'n/a'}</b></span><span><b class="turun">${F0.format(b)}</b> decliner</span></div></div></section>
      <section class="bagian" id="ps-f">${asing()}</section>${EDGE.pasar()}${sektoral(l)}${aliran()}</div>`;
    K?.buang(); K = null; const cv = $('#ps-cv'); if (cv) { K = Kanvas(cv, lukis); cv.addEventListener('click', ketuk); K.minta(); }
  }

  /* ---------- foreign flow ---------- */
  // Hari dan minggu tanpa laporan tetap mendapat tempat kosong, supaya jaraknya tidak menipu
  const deret = () => H.slot(J, st.r).map((x) => (st.r === 'h' ? [x[0], x[1], x[2] ? 'sesi I' : ''] : [x[0], x[1], x[2] ? '' : `${x[3]}/${x[4] || 5} hari`]));
  function asing() {
    if (!J) return `<h2>Foreign flow</h2>${gagal ? '<p class="keterangan">Data belum bisa dimuat.</p><button class="tautan" data-act="psulang">Coba lagi</button>' : '<p class="keterangan">Memuat data</p>'}`; if (!J.hari.length) return '<h2>Foreign flow</h2><p class="keterangan">Belum ada data.</p>';
    const L = deret(), i = st.i ?? akhirL(L), x = L[i] || [J.hari.at(-1)[0], J.hari.at(-1)[1], ''], T = J.saham.find((q) => q.t === st.t) || J.saham[0], kol = (t, q, c) => `<div><h3 class="${c}">${t}, ${tg(T.t)}</h3>${q.length ? q.map(([k, v]) => `<button data-open="${k}"${BY[k] ? '' : ' disabled'}><b>${k}</b><span>${big(v)}</span></button>`).join('') : '<p class="keterangan kecil">Tidak dipublikasikan</p>'}</div>`;
    return `<div class="kepala"><h2>Foreign flow</h2></div>${seg('psr', [['h', 'Harian'], ['m', 'Mingguan']], st.r)}<p class="ps-n" aria-live="polite"><b class="${kls(x[1])}">${net(x[1])}</b><span>${st.r === 'h' ? tg(x[0], { weekday: 'long' }) : `Pekan ${tg(x[0])}`}${x[2] ? `, ${x[2]}` : ''}</span></p><canvas id="ps-cv" role="img" aria-label="Net asing ${st.r === 'h' ? 'per hari' : 'per minggu'}"></canvas>
      ${T ? `<div class="geser ps-t" role="group" aria-label="Tanggal">${J.saham.slice(0, 8).map((q) => `<button class="keping" data-pst="${q.t}" aria-pressed="${q === T}">${tg(q.t)}</button>`).join('')}</div><div class="ps-2">${kol('Top net buy', T.b, 'naik')}${kol('Top net sell', T.j, 'turun')}</div><p class="halus">Seluruh pasar, hanya hari yang dilaporkan. Angka tiap media bisa berbeda. Sumber: <a class="tautan" href="${esc(T.u[0])}" target="_blank" rel="noopener">CNBC Indonesia</a>, ${tg(T.t, { year: 'numeric' })}${T.s ? ', sesi I' : ''}.</p>` : ''}`;
  }
  let titik = []; const akhirL = (L) => L.findLastIndex ? L.findLastIndex((x) => x[1] != null) : L.map((x) => x[1] != null).lastIndexOf(true);
  function lukis({ g, W, H: Hh, w, garis, huruf }) {
    const L = deret(), n = L.length, mx = Math.max(1, ...L.map((x) => x[1])), mn = Math.min(-1, ...L.map((x) => x[1])), y0 = 8 + (mx / (mx - mn)) * (Hh - 34), Y = (v) => y0 - (v / (mx - mn)) * (Hh - 34), lb = W / Math.max(n, 6), g0 = Math.min(lb * .72, 34), pilih = st.i ?? akhirL(L); titik = []; huruf(12); g.textBaseline = 'middle'; g.textAlign = 'center'; garis(0, Math.round(y0) + .5, W, Math.round(y0) + .5, w.garis);
    let akhir = -99; L.forEach(([t, v, k], i) => { const x = (i + .5) * lb; titik.push(x); if (v == null) { g.fillStyle = w.garis; g.fillRect(x - g0 / 2, Math.round(y0) - 1, g0, 3); return; } g.globalAlpha = i === pilih ? 1 : .5; g.fillStyle = v >= 0 ? w.naik : w.turun; const y = Y(v), h = Math.max(2, Math.abs(y - y0)); if (k) { g.strokeStyle = g.fillStyle; g.lineWidth = 1.5; g.strokeRect(x - g0 / 2 + 1, Math.min(y, y0) + 1, g0 - 2, Math.max(1, h - 2)); } else g.fillRect(x - g0 / 2, Math.min(y, y0), g0, h); g.globalAlpha = 1; });
    [...L.keys()].reverse().forEach((i) => { const x = titik[i], s = tg(L[i][0]), l = g.measureText(s).width / 2, X = Math.max(l, Math.min(W - l, x)); if (akhir !== -99 && akhir - X < 2 * l + 10) return; akhir = X; g.fillStyle = i === pilih ? w.ink : w.redup; g.fillText(s, X, Hh - 8); });
  }
  function segar() { const e = $('#ps-f'); if (!e) return; const y = $('.ps-t', e)?.scrollLeft || 0; e.innerHTML = asing(); const t = $('.ps-t', e); if (t) t.scrollLeft = y; K?.buang(); K = null; const cv = $('#ps-cv'); if (cv) { K = Kanvas(cv, lukis); cv.addEventListener('click', ketuk); K.minta(); } }
  function ketuk(e) { const x = e.clientX - e.currentTarget.getBoundingClientRect().left; let m = 40, i = null; const L0 = deret(); titik.forEach((t, j) => { if (L0[j][1] != null && Math.abs(t - x) < m) { m = Math.abs(t - x); i = j; } }); if (i == null || i === st.i) return; st.i = i; const t = deret()[i][0], q = J.saham.find((y) => (st.r === 'h' ? y.t : H.senin(y.t)) === t); if (q) st.t = q.t; buzz(4); segar(); }

  /* ---------- indeks sektoral ---------- */
  function sektoral(l) {
    if (!J || !J.ix.length) return ''; const S = J.ix.map((x) => { const I = H.INDEKS.find((q) => q[0] === x[0]); if (!I) return null; const q = I[2] ? l.filter((s) => s.sec === I[2]) : []; return { n: I[1], sec: I[2], p: x[1], d: x[2], w: x[3], m: x[4], ew: x[3] == null ? H.tertimbang(q, 'w') : null, em: x[4] == null ? H.tertimbang(q, 'm') : null, t: x[5] }; }).filter(Boolean), A = S.filter((x) => x.sec).sort((a, b) => (b.d ?? -99) - (a.d ?? -99)), B = S.filter((x) => !x.sec), t = S.map((x) => x.t).sort().at(-1), kira = S.some((x) => x.ew != null || x.em != null), sel = (v, e) => (v != null ? `<span class="${kls(v)}">${pct(v, 1)}</span>` : e != null ? `<span class="${kls(e)} ps-kr">${pct(e, 1)}</span>` : '<span class="diam">n/a</span>'), br = (x) => `<${x.sec ? `button data-sektor="${esc(x.sec)}" data-mk="id" data-masa="d"` : 'div'} class="ps-r"><span><b>${esc(x.n.replace(/^IDX /, x.sec ? '' : 'IDX '))}</b><small>${num(x.p)}</small></span>${sel(x.d)}${sel(x.w, x.ew)}${sel(x.m, x.em)}</${x.sec ? 'button' : 'div'}>`;
    return `<section class="bagian"><h2>Indeks sektoral BEI</h2><div class="ps-r ps-j"><span>${tg(t)}</span><span>1 hari</span><span>1 minggu</span><span>1 bulan</span></div>${A.map(br).join('')}${B.map(br).join('')}${kira ? '<p class="halus">Miring: perkiraan dari saham anggota, tertimbang market cap. Untuk IHSG cara ini meleset median 0,4 poin seminggu dan 0,7 sebulan; sektor bisa lebih besar.</p>' : ''}</section>`;
  }

  /* ---------- money flow antar sektor ---------- */
  function aliran() {
    const A = J ? J.sek : []; if (A.length < 4) return ''; const mx = Math.max(...A.map((x) => Math.abs(x.n)));
    return `<section class="bagian"><h2>Money flow antar sektor</h2><p class="keterangan kecil">Rata-rata per hari, 20 hari terakhir. Estimasi dari harga dan volume, bukan data broker.</p>${A.map((x) => `<button class="ps-a" data-sektor="${esc(x.sec)}" data-mk="id" data-masa="m"><span><b>${esc(x.sec)}</b><small>${x.l.join(', ')}</small></span><i><u class="${x.n >= 0 ? 'np' : 'tp'}" style="${x.n >= 0 ? 'left:50%' : 'right:50%'};width:${((Math.abs(x.n) / mx) * 50).toFixed(1)}%"></u></i><strong class="${kls(x.n)}">${plus(x.n)}</strong></button>`).join('')}<button class="tautan" data-act="arus">Money flow per saham</button></section>`;
  }

  /* ---------- halaman saham ---------- */
  const riwayat = (k) => (J ? J.saham.flatMap((x) => { const b = x.b.find((q) => q[0] === k), j = x.j.find((q) => q[0] === k); return b || j ? [{ t: x.t, s: x.s, n: b ? b[1] : -j[1], u: x.u[0] }] : []; }) : []);

  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b) return; if (b.dataset.pst) { st.t = b.dataset.pst; const i = deret().findIndex((x) => x[1] != null && x[0] === (st.r === 'h' ? st.t : H.senin(st.t))); if (i >= 0) st.i = i; buzz(4); segar(); $(`[data-pst="${st.t}"]`)?.focus({ preventScroll: true }); } else if (b.parentNode?.dataset?.seg === 'psr') { st.r = b.dataset.v; st.i = st.t = null; segar(); $(`[data-seg=psr] [data-v=${st.r}]`)?.focus({ preventScroll: true }); } });
  Object.assign(ACT, { kepasar: () => { if (isOpen) closeSheet(); bukaPetak('ringkas'); }, psulang: () => { gagal = false; coba = [0, 0]; gambar(); } });
  return { gambar, muat, riwayat, siap: () => !!J };
})();
