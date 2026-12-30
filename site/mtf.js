/* Multi-timeframe: semua emiten disaring dari rating teknikal 1D, 1W, dan 1M. Dihitung di pipeline/mtf.cjs; rumusnya di mtf-hitung.js */
'use strict';
const TFRAME = (() => {
  const H = MTFH; let D = null, RK = {}, at = 0, sedang = null, gagal = false, n = 30, st = { mk: 'id', k: 'mtn', u: 'val' };
  const pasang = () => { if (D) for (const s of [...DATA.stocks, ...LAIN.semua()]) if (D[s.s]) s.mtf = D[s.s]; };
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('mtf', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) gagal = !D; else { at = t; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1]))); RK = Object.fromEntries(Object.entries(j.rk || {}).filter((x) => x[1] && x[1].dari > 0 && x[1].d && Object.entries(x[1].d).every(([k, v]) => Object.hasOwn(H.JENIS, k) && v && [v.n, v.beda, v.setara, v.kena, v.acak, v.cap].every(Number.isFinite)))); pasang(); if (ui.q.trim()) listStocks(); } if (isOpen) isi(); }));
  }
  const punya = (s) => (D && !s.old && D[s.s]) || null, p1 = (v) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${F1.format(Math.abs(v))}`, jml = (x) => x.reduce((a, v) => a + (v || 0), 0);
  const lencana = (v) => (v == null ? '<i class="mt-k" role="img" aria-label="Data kurang"></i>' : `<i class="mt-k ${v > 0 ? 'naik' : v < 0 ? 'turun' : 'diam'}${Math.abs(v) > 1 ? ' kuat' : ''}" role="img" aria-label="${RATING[v]}"><svg viewBox="0 0 12 12"><path d="${v > 0 ? 'M6 2l5 8H1z' : v < 0 ? 'M6 10L1 2h10z' : 'M2 4.5h8v3H2z'}"/></svg></i>`);
  const semua = () => { const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) if (s.mk === st.mk && !m.has(s.s) && BY[s.s] === s && punya(s)) m.set(s.s, s); return [...m.values()]; };
  const cocok = (l) => l.filter((s) => !st.k || H.kunci(D[s.s]) === st.k).sort((a, b) => (st.u === 'naik' ? jml(D[b.s]) - jml(D[a.s]) : st.u === 'turun' ? jml(D[a.s]) - jml(D[b.s]) : 0) || (b.val || 0) - (a.val || 0));
  const catatan = () => { const x = RK[st.mk]?.d[st.k]; return x ? `${F0.format(x.n)} kejadian sejak ${new Date(RK[st.mk].dari * 864e5).getUTCFullYear()}. Return 10 hari ${p1(x.beda)} poin vs saham lain dan ${p1(x.setara)} poin vs saham dengan tren serupa, ${x.cap ? 'signifikan' : 'tidak signifikan'}, belum dipotong biaya.` : ''; };
  function isi() {
    const e = $('#tf-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Rating multi-timeframe belum bisa dimuat.</p><button class="tautan" data-act="tfulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat rating multi-timeframe</p>'; return; }
    const S = semua(), c = {}; for (const s of S) { const k = H.kunci(D[s.s]); c[k] = (c[k] || 0) + 1; } const l = cocok(S), y = $('.er-j', e)?.scrollLeft || 0;
    e.innerHTML = `<div class="geser er-j" role="group" aria-label="Kondisi">${[...H.KUNCI.map((k) => [k, H.JENIS[k][0], c[k] || 0]), ['', 'Semua emiten', S.length]].map(([k, t, z]) => `<button class="keping" data-tfk="${k}" aria-pressed="${k === st.k}">${t}, ${F0.format(z)}</button>`).join('')}</div>
    <p class="keterangan" style="margin-top:.8rem">${st.k ? `${H.JENIS[st.k][2]}.` : 'Rating teknikal semua emiten likuid.'}</p>${st.k && catatan() ? `<p class="keterangan kecil">${catatan()}</p>` : ''}
    <div class="sc-u"><b>${F0.format(l.length)} saham</b>${seg('tfurut', [['val', 'Transaksi'], ['naik', 'Bullish'], ['turun', 'Bearish']], st.u)}</div>
    ${l.length ? `<div class="tf-d"><div class="tf-j" aria-hidden="true"><span>Saham</span><i>1D</i><i>1W</i><i>1M</i><span>Harga</span></div>${l.slice(0, n).map((s) => `<button data-tfs="${s.s}"><span><b>${s.s}</b><small>${esc(s.n)}</small></span>${D[s.s].map(lencana).join('')}<em>${num(s.p)}<small class="${kls(s.d)}">${pct(s.d)}</small></em></button>`).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="tflagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}<p class="halus" style="margin-top:.8rem">Kotak penuh: strong bullish atau strong bearish. Rating merangkum 11 indikator di candle terakhir, termasuk minggu dan bulan yang masih berjalan.</p>` : '<p class="keterangan" style="margin-top:.8rem">Tidak ada saham dengan kondisi ini sekarang.</p>'}`; const g = $('.er-j', e); if (g) g.scrollLeft = y;
  }
  function layar(o = {}, tetap) { st = { ...st, ...o }; if (!tetap) n = 30; openSheet(`<h2>Multi-timeframe</h2>${DATA.us ? `<div class="er-p">${seg('tfpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<div id="tf-i"></div>`, { label: 'Multi-timeframe', ulang: () => layar({}, true) }); isi(); if (!D || at !== DATA.at) muat(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen) return; const d = b.dataset; if (d.tfsama && cur) { buzz(4); API.asal = cur.s; return layar({ mk: cur.mk, k: d.tfsama, u: 'val' }); } if (!$('#tf-i', SB)) return;
    const s = b.parentNode?.dataset?.seg, ganti = (o, q) => { Object.assign(st, o); n = 30; buzz(4); isi(); if (q) $(q, SB)?.focus({ preventScroll: true }); };
    if (s === 'tfpas') ganti({ mk: d.v }); else if (s === 'tfurut') ganti({ u: d.v }, `[data-seg=tfurut] [data-v=${d.v}]`); else if (d.tfk != null) ganti({ k: d.tfk }, `[data-tfk="${d.tfk}"]`);
    else if (d.tfs) { SEBELAH.isi(cocok(semua()).map((x) => x.s), d.tfs); BAG[d.tfs] = 'grafik'; BAG._ = null; openStock(d.tfs); }
  });
  Object.assign(ACT, { mtf: () => layar({ k: 'mtn', u: 'val', ...(cur ? { mk: cur.mk } : {}) }), tfulang: () => { gagal = false; isi(); muat(); }, tflagi: () => { const a = n; n += 30; isi(); $$('[data-tfs]', SB)[a]?.focus({ preventScroll: true }); } });
  const API = { siap: () => !!D, muat, pasang, punya, layar, asal: '' }; return API; // asal: saham yang rincian indikatornya dibuka lagi saat kembali
})();
