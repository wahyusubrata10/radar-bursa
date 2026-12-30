/* Candlestick pattern: daftar harian dan rekam jejaknya. Dihitung di pipeline/candle.cjs; penanda di chart penuh dihitung di HP dengan rumus yang sama (candle-hitung.js) */
'use strict';
const CANDLE = (() => {
  const H = CANDLEH; let D = null, RK = {}, at = 0, sedang = null, gagal = false, st = { mk: 'id', a: 0, j: null }, n = 30;
  const pasang = () => { if (D) for (const s of [...DATA.stocks, ...LAIN.semua()]) if (D[s.s]) s.cdl = D[s.s][0]; };
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('candle', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) { gagal = !D; return; } at = t; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1]))); RK = Object.fromEntries(Object.entries(j.rk || {}).filter((x) => x[1] && x[1].dari > 0 && x[1].d && Object.entries(x[1].d).every(([k, v]) => H.JENIS[k] && v && [v.n, v.beda, v.kena, v.acak, v.cap].every(Number.isFinite)))); pasang(); if (ui.q.trim()) listStocks(); if (isOpen) isi(); }));
  }
  const punya = (s) => (D && !s.old && D[s.s]) || null, hari = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }), nada = (k) => (H.JENIS[k][1] > 0 ? 'naik' : 'turun');
  // Candle asli sepuluh hari terakhir; yang membentuk pattern digambar penuh, sisanya redup
  function gambar(x, W = 84, T = 46) {
    const G = x[4], hi = Math.max(...G.map((g) => g[1])), lo = Math.min(...G.map((g) => g[2])), Y = (v) => +(2 + ((hi - v) / (hi - lo || 1)) * (T - 4)).toFixed(1), l = W / G.length, z = G.length - 1 - x[3], a = z - H.JENIS[x[0]][3] + 1;
    return `<svg class="cn-g" viewBox="0 0 ${W} ${T}" aria-hidden="true">${G.map(([o, h, w, c], i) => { const X = +((i + .5) * l).toFixed(1), y1 = Y(Math.max(o, c)), y2 = Y(Math.min(o, c)), b = l * .62; return `<g class="${c >= o ? 'p' : 'm'}${i >= a && i <= z ? ' on' : ''}"><path d="M${X} ${Y(h)}V${Y(w)}"/><rect x="${(X - b / 2).toFixed(1)}" y="${y1}" width="${b.toFixed(1)}" height="${Math.max(1.2, y2 - y1).toFixed(1)}"/></g>`; }).join('')}</svg>`;
  }
  const calon = () => { const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) if (s.mk === st.mk && !m.has(s.s) && BY[s.s] === s && punya(s)) m.set(s.s, { s, x: punya(s) }); return [...m.values()].sort((a, b) => b.x[1] - a.x[1] || (b.s.val || 0) - (a.s.val || 0)); };
  const cocok = (l) => l.filter(({ x }) => (!st.a || H.JENIS[x[0]][1] === st.a) && (!st.j || x[0] === st.j));
  const p1 = (v) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${F1.format(Math.abs(v))}`;
  function tabel() {
    const r = RK[st.mk]; if (!r) return ''; const l = Object.entries(r.d).sort((a, b) => H.JENIS[b[0]][1] - H.JENIS[a[0]][1] || H.JENIS[b[0]][1] * (b[1].beda - a[1].beda)), arah = (k) => H.JENIS[k][1], nm = (z) => z.map(([k]) => H.JENIS[k][0]).join(', '), baik = l.filter(([k, x]) => x.cap * arah(k) > 0), buruk = l.filter(([k, x]) => x.cap * arah(k) < 0);
    return `<h2>Rekam jejak sejak ${new Date(r.dari * 864e5).getUTCFullYear()}</h2><p class="keterangan">${baik.length ? `Bekerja sesuai arahnya: ${nm(baik)}.` : 'Belum ada pattern yang terbukti bekerja.'}${buruk.length ? ` Berlawanan dengan arahnya: ${nm(buruk)}.` : ''} Pakai untuk membaca chart, bukan sinyal beli atau jual.</p><div class="tabel er-t pl-t"><div class="jd"><b>${num(r.n)} kejadian</b><b>Sesuai arah</b><b>vs saham lain</b></div>${l.map(([k, x]) => `<div class="tb"><span><b>${H.JENIS[k][0]} (${H.JENIS[k][2]})</b><small>${num(x.n)} kali, ${arah(k) > 0 ? 'bullish' : 'bearish'}</small></span><span>${x.kena}%<small>acak ${x.acak}%</small></span><span class="${x.cap ? kls(x.beda) : ''}">${p1(x.beda)}<small>${x.cap ? 'signifikan' : 'tidak signifikan'}</small></span></div>`).join('')}</div><p class="halus">Return ${H.M} hari setelah pattern selesai, termasuk dividen, belum dipotong biaya, dari emiten yang masih tercatat sekarang. Sesuai arah: naik untuk bullish, turun untuk bearish. Acak: persentase saham lain di hari yang sama. Kolom terakhir dalam poin persen; untuk bearish, minus berarti sesuai arah. Singkatan dalam kurung dipakai di chart.</p>`;
  }
  function isi() {
    const e = $('#cn-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Candlestick pattern belum bisa dimuat.</p><button class="tautan" data-act="candleulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat candlestick pattern</p>'; return; }
    const S = calon(), l = cocok(S), hit = (f) => S.filter(({ x }) => f(x)).length, kp = (g, v, t, c, on) => `<button class="keping" data-cn${g}="${v}" aria-pressed="${on}" ${c ? '' : 'disabled'}>${t}, ${c}</button>`, jl = H.KUNCI.map((k) => [k, hit((x) => x[0] === k)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]), y = $('.er-j', e)?.scrollLeft || 0;
    e.innerHTML = `<div class="geser er-j">${kp('a', 1, 'Bullish', hit((x) => H.JENIS[x[0]][1] > 0), st.a === 1)}${kp('a', -1, 'Bearish', hit((x) => H.JENIS[x[0]][1] < 0), st.a === -1)}${jl.map(([k, c]) => kp('j', k, H.JENIS[k][0], c, st.j === k)).join('')}</div>${st.j ? `<p class="keterangan kecil" style="margin-top:.7rem">${H.JENIS[st.j][4]}</p>` : ''}
    ${l.length ? `<div class="pl-d">${l.slice(0, n).map(({ s, x }) => `<button data-cns="${s.s}">${gambar(x)}<span><b>${s.s}<i class="${nada(x[0])}">${H.JENIS[x[0]][0]}</i></b><small>${hari(x[1])}${x[2] ? `, RVOL ${F1.format(x[2])}x` : ''}</small></span><em>${num(s.p)}<small class="${kls(s.d)}">${pct(s.d)}</small></em></button>`).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="candlelagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}` : '<p class="keterangan" style="margin-top:.8rem">Tidak ada pattern yang cocok dalam 3 hari terakhir.</p>'}${tabel()}`; const g = $('.er-j', e); if (g) g.scrollLeft = y;
  }
  const muatIsi = () => { isi(); if (!D || at !== DATA.at) muat().then(isi); };
  function layar(o = {}, tetap) { st = { ...st, ...o }; if (!tetap) n = 30; openSheet(`<h2>Candlestick pattern</h2>${POLA.jenis('candle')}${DATA.us ? `<div class="er-p">${seg('cnpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<p class="keterangan">Selesai dalam 3 hari bursa terakhir, transaksi terbesar di atas.</p><div id="cn-i"></div>`, { label: 'Pattern', ulang: () => layar({}, true) }); muatIsi(); }
  // Dibuka dari daftar: halaman saham di tab Grafik, dengan penandanya menyala di grafik penuh
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen || !$('#cn-i', SB)) return; const d = b.dataset, ganti = (o, q) => { Object.assign(st, o); n = 30; buzz(4); isi(); if (q) $(q, SB)?.focus({ preventScroll: true }); };
    if (b.parentNode?.dataset?.seg === 'cnpas') ganti({ mk: d.v, a: 0, j: null }); else if (d.cna) ganti({ a: st.a === +d.cna ? 0 : +d.cna, j: null }, `[data-cna="${d.cna}"]`); else if (d.cnj) ganti({ j: st.j === d.cnj ? null : d.cnj, a: 0 }, `[data-cnj="${d.cnj}"]`);
    else if (d.cns) { SEBELAH.isi(cocok(calon()).map((x) => x.s.s), d.cns); BAG[d.cns] = 'grafik'; BAG._ = null; if (!LP.cdl) { LP.cdl = true; store.set('lapis', LP); } openStock(d.cns); }
  });
  Object.assign(ACT, { candle: () => layar(cur ? { mk: cur.mk } : {}), candleulang: () => { isi(); muat().then(isi); }, candlelagi: () => { const a = n; n += 30; isi(); $$('[data-cns]', SB)[a]?.focus({ preventScroll: true }); } });
  return { siap: () => !!D, muat, pasang, punya, layar, mk: () => st.mk };
})();
