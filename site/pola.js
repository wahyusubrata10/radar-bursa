/* Chart pattern: daftar, kartu di halaman saham, dan garisnya di grafik penuh. Dihitung di pipeline/pola.cjs; HP hanya menggambar data/pola.json. Definisinya di pola-hitung.js */
'use strict';
const POLA = (() => {
  const H = POLAH; let D = null, RK = {}, at = 0, sedang = null, gagal = false, st = { mk: 'id', a: 0, x: null }, n = 30;
  const pasang = () => { if (D) for (const s of [...DATA.stocks, ...LAIN.semua()]) if (D[s.s]) s.pola = D[s.s][0]; };
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('pola', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) { gagal = !D; return; } at = t; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1]))); RK = Object.fromEntries(Object.entries(j.rk || {}).filter((x) => x[1] && x[1].dari > 0 && x[1].d && Object.entries(x[1].d).every(([k, v]) => H.JENIS[k.replace(/[+-]$/, '')] && v && [v.n, v.beda, v.kena, v.acak, v.cap].every(Number.isFinite)))); pasang(); if (ui.q.trim()) listStocks(); if (cur && $('#pola-s', SB)) $('#pola-s', SB).innerHTML = bagian(cur); }));
  }
  const punya = (s) => (D && !s.old && D[s.s]) || null, nm = (x) => H.JENIS[x[0]][0], harga = (s, v) => money(fraksi(s, v), s.mk), hari = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const nada = (x) => (x[1] > 0 ? 'naik' : x[1] < 0 ? 'turun' : 'diam'), p1 = (v) => `${v < 0 ? '−' : ''}${F1.format(Math.abs(v))}%`;
  // Kerangka polanya: titik balik, garis batas, dan harga sekarang
  function gambar(s, x, W, Hh) {
    const T = x[7], G = x[8], akhir = Math.max(...G.map((g) => g[1][0]), T.at(-1)[0]) + 1, t0 = Math.min(T[0][0], ...G.map((g) => g[0][0])), jr = akhir - t0 || 1, v = [...T.map((p) => p[1]), ...G.flat().map((p) => p[1]), s.p], hi = Math.max(...v), lo = Math.min(...v), X = (t) => (3 + ((t - t0) / jr) * (W - 8)).toFixed(1), Y = (y) => (3 + ((hi - y) / (hi - lo || 1)) * (Hh - 6)).toFixed(1);
    return `<svg class="pl-g ${nada(x)}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true">${G.map((g) => `<path class="b" d="M${X(g[0][0])} ${Y(g[0][1])}L${X(g[1][0])} ${Y(g[1][1])}"/>`).join('')}<path class="g" d="M${[...T.map((p) => `${X(p[0])} ${Y(p[1])}`), `${X(akhir)} ${Y(s.p)}`].join('L')}"/><circle cx="${X(akhir)}" cy="${Y(s.p)}" r="2.6"/></svg>`;
  }
  const turun = (x) => x[4] < x[3], sebut = (x) => (turun(x) ? 'breakdown' : 'breakout'); // rectangle belum berarah: levelnya sisi yang paling dekat
  const status = (x) => (x[2] ? `${x[1] < 0 ? 'Breakdown' : 'Breakout'} ${hari(x[2])}${x[6] ? `, RVOL ${F1.format(x[6])}x` : ''}` : `Belum ${sebut(x)}`), sisa = (s, x) => (x[2] ? (x[4] / s.p - 1) * 100 : (x[3] / s.p - 1) * 100);
  const rekam = (mk, x) => { const r = RK[mk]?.d, k = H.JENIS[x[0]][1] ? x[0] : x[0] + (turun(x) ? '-' : '+'); return r ? r[k] : null; }, tahun = (mk) => (RK[mk] ? new Date(RK[mk].dari * 864e5).getUTCFullYear() : '');

  // Rectangle yang belum berarah punya dua batas: sebut juga sisi seberangnya
  const lain = (s, x) => { if (x[1] || x[8].length < 2) return ''; const [a, b] = x[8].map((g) => g[1][1]); return turun(x) ? `Breakout di ${harga(s, Math.max(a, b))}. ` : `Breakdown di ${harga(s, Math.min(a, b))}. `; };

  /* ---------- kartu di tab Grafik ---------- */
  function bagian(s) {
    const x = punya(s); if (!x) return ''; const r = rekam(s.mk, x), bawah = turun(x);
    return `<h2>Chart pattern</h2><button class="pl-k" data-pola="${s.s}">${gambar(s, x, 120, 64)}<span><b>${nm(x)}</b><small>${status(x)}</small></span></button><dl class="vb-baca pl-m"><div><dt>${bawah ? 'Breakdown' : 'Breakout'}</dt><dd>${harga(s, x[3])}</dd></div><div><dt>Target</dt><dd>${harga(s, x[4])}</dd></div>${x[5] ? `<div><dt>Invalid</dt><dd>${harga(s, x[5])}</dd></div>` : ''}</dl><p class="halus">${lain(s, x)}Target dari tinggi pattern (measured move).${r ? ` Sejak ${tahun(s.mk)}, ${r.n} ${bawah ? 'breakdown' : 'breakout'} serupa: ${r.kena}% mencapai target dalam ${H.HT} hari, hari acak ${r.acak}%. Return 20 hari ${r.beda < 0 ? '−' : '+'}${F1.format(Math.abs(r.beda))} poin terhadap saham lain${r.cap ? '' : ', tidak signifikan'}.` : ''}</p>`;
  }
  const wadah = (s) => `<div id="pola-s">${bagian(s)}</div>`;

  /* ---------- grafik penuh ---------- */
  let tunggu = 0;
  function diGrafik(s) { // halaman saham dibuka, lalu grafik penuh dengan rentang polanya
    const x = punya(s); if (!x) return; const mulai = () => { besar(true); G.S.layer.pola = true; for (const k of ['rencana', 'lantai']) { G.S.layer[k] = false; $(`[data-lapis=${k}]`, SB)?.setAttribute('aria-pressed', false); } // hanya level polanya, seperti Fibonacci; pilihan tersimpan tidak berubah
      $$('[data-lapis=pola]', SB).forEach((b) => b.setAttribute('aria-pressed', true)); const t = G.S.d.t; let i = t.findIndex((y) => y >= x[7][0][0]); if (i < 0) i = 0; G.pola(x, true); G.tampil(t.length - i + 14, true); };
    clearInterval(tunggu); if (cur === s && G && !G.S.kosong) return mulai(); if (cur !== s) openStock(s.s); const gagalH = () => cur === s && G?.S.kosong && $('#ggl', SB)?.hidden === false && (toast('Data historis belum dimuat'), true); if (gagalH()) return; let k = 0; tunggu = setInterval(() => { if (cur !== s || !isOpen || ++k > 60 || gagalH()) return clearInterval(tunggu); if (G && !G.S.kosong) { clearInterval(tunggu); mulai(); } }, 100);
  }

  /* ---------- daftar ---------- */
  function calon() { const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) if (s.mk === st.mk && !m.has(s.s) && BY[s.s] === s && punya(s)) m.set(s.s, { s, x: punya(s) }); return [...m.values()].sort((a, b) => b.x[2] - a.x[2] || Math.abs(sisa(a.s, a.x)) - Math.abs(sisa(b.s, b.x))); }
  const cocok = (l) => l.filter(({ x }) => (!st.a || x[1] === st.a) && (st.x == null || (st.x ? x[2] > 0 : !x[2])));
  function tabel() {
    const r = RK[st.mk]; if (!r) return ''; const l = Object.entries(r.d).sort((a, b) => b[1].beda - a[1].beda), arah = (k) => H.JENIS[k.replace(/[+-]$/, '')][1] || (/-$/.test(k) ? -1 : 1), nmk = (z) => z.map(([k]) => H.JENIS[k.replace(/[+-]$/, '')][0]).join(', '), baik = l.filter(([k, x]) => x.cap * arah(k) > 0), buruk = l.filter(([k, x]) => x.cap * arah(k) < 0);
    return `<h2>Rekam jejak sejak ${tahun(st.mk)}</h2><p class="keterangan">${baik.length ? `Bekerja sesuai arahnya: ${nmk(baik)}.` : 'Belum ada pattern yang terbukti bekerja.'}${buruk.length ? ` Berlawanan dengan arahnya: ${nmk(buruk)}.` : ''} Pakai sebagai acuan level, bukan sinyal beli.</p><div class="tabel er-t pl-t"><div class="jd"><b>${num(r.n)} breakout</b><b>Kena target</b><b>vs saham lain</b></div>${l.map(([k, x]) => { const j = k.replace(/[+-]$/, ''), a = /\+$/.test(k) ? ' ke atas' : /-$/.test(k) ? ' ke bawah' : ''; return `<div class="tb"><span><b>${H.JENIS[j][0]}</b><small>${x.n} kali${a}</small></span><span>${x.kena}%<small>acak ${x.acak}%</small></span><span class="${x.cap ? kls(x.beda) : ''}">${x.beda < 0 ? '−' : x.beda > 0 ? '+' : ''}${F1.format(Math.abs(x.beda))}<small>${x.cap ? 'signifikan' : 'tidak signifikan'}</small></span></div>`; }).join('')}</div><p class="halus">Kena target dalam ${H.HT} hari sebelum level invalid ditembus. Acak: saham yang sama di hari acak, dengan jarak target dan invalid yang sama. Kolom terakhir: return 20 hari setelah breakout dikurangi rata-rata saham lain di hari yang sama, dalam poin persen. Pattern dengan kurang dari 30 kejadian tidak ditulis.</p>`;
  }
  function isi() {
    const e = $('#pl-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Chart pattern belum bisa dimuat.</p><button class="tautan" data-act="polaulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat chart pattern</p>'; return; }
    const S = calon(), l = cocok(S), k = (f) => S.filter(({ x }) => f(x)).length, kp = (g, v, t, c) => `<button class="keping" data-pl${g}="${v}" aria-pressed="${(g === 'a' ? st.a : st.x) === v}" ${c ? '' : 'disabled'}>${t}, ${c}</button>`;
    e.innerHTML = `<div class="geser er-j">${kp('x', 1, 'Breakout', k((x) => x[2] > 0))}${kp('x', 0, 'Terbentuk', k((x) => !x[2]))}${kp('a', 1, 'Bullish', k((x) => x[1] > 0))}${kp('a', -1, 'Bearish', k((x) => x[1] < 0))}</div>
    ${l.length ? `<div class="pl-d">${l.slice(0, n).map(({ s, x }) => { const v = sisa(s, x); return `<button data-pls="${s.s}">${gambar(s, x, 84, 46)}<span><b>${s.s}<i class="${nada(x)}">${nm(x)}</i></b><small>${status(x)}</small></span><em>${p1(v)}<small>${x[2] ? 'ke target' : `ke ${sebut(x)}`}</small></em></button>`; }).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="polalagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}` : '<p class="keterangan" style="margin-top:.8rem">Tidak ada pattern yang cocok hari ini.</p>'}${tabel()}`;
  }
  const muatIsi = () => { isi(); if (!D || at !== DATA.at) muat().then(isi); };
  const jenis = (k) => `<div class="er-p">${seg('pljen', [['pola', 'Chart'], ['candle', 'Candlestick']], k)}</div>`; // satu lembar, dua jenis pattern
  function layar(o = {}) { st = { ...st, ...o }; n = 30; openSheet(`<h2>Chart pattern</h2>${jenis('pola')}${DATA.us ? `<div class="er-p">${seg('plpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<p class="keterangan">Double bottom, triangle, wedge, cup and handle, dan head and shoulders dari chart harian.</p><div id="pl-i"></div>`, { label: 'Pattern', ulang: () => layar() }); muatIsi(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen) return; const d = b.dataset, ganti = (o, q) => { Object.assign(st, o); n = 30; buzz(4); isi(); if (q) $(q, SB)?.focus({ preventScroll: true }); };
    if (d.pola && cur) return diGrafik(cur); if (b.parentNode?.dataset?.seg === 'pljen') { const ini = !!$('#pl-i', SB); if (ini === (d.v === 'pola')) return; buzz(4); if (ini) CANDLE.layar({ mk: st.mk }); else layar({ mk: CANDLE.mk() }); SB.scrollTop = 0; $(`[data-seg=pljen] [data-v=${d.v}]`, SB)?.focus({ preventScroll: true }); return; } if (!$('#pl-i', SB)) return;
    if (b.parentNode?.dataset?.seg === 'plpas') ganti({ mk: d.v, a: 0, x: null }); else if (d.pla) ganti({ a: st.a === +d.pla ? 0 : +d.pla }, `[data-pla="${d.pla}"]`); else if (d.plx) ganti({ x: st.x === +d.plx ? null : +d.plx }, `[data-plx="${d.plx}"]`);
    else if (d.pls) { SEBELAH.isi(cocok(calon()).map((x) => x.s.s), d.pls); BAG[d.pls] = 'grafik'; BAG._ = null; openStock(d.pls); }
  });
  Object.assign(ACT, { pola: () => layar(cur ? { mk: cur.mk } : {}), polaulang: () => { isi(); muat().then(isi); }, polalagi: () => { n += 30; isi(); } });
  return { siap: () => !!D, muat, pasang, punya, wadah, layar, jenis, nama: nm };
})();
