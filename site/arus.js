/* Money flow: baris ringkas dan lembar di halaman saham, dan daftar pasar di Screener. Hitungannya di arus-hitung.js, sama dengan pipeline/arus.cjs. */
'use strict';
const MFLOW = (() => {
  const FASE = { a: ['Akumulasi', 'naik'], n: ['Netral', 'diam'], d: ['Distribusi', 'turun'] }, NAMA = { a: 'Akumulasi', n: 'Netral', d: 'Distribusi', p: 'Divergensi positif', m: 'Divergensi negatif', i: 'Intensity ≥3x' }, PUTUS = { '-1': 'Rata-rata di bawah saham lain.', 0: 'Belum signifikan.', 1: 'Ada indikasi positif.' };
  const RG = [[66, '3 bln'], [126, '6 bln'], [250, '1 thn']], ESTIMASI = 'Estimasi dari harga dan volume, bukan broker summary.';
  const fl = (x) => (x == null ? 'n/a' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${F2.format(Math.abs(x))}`), kaliI = (x) => (x == null ? 'n/a' : `${F1.format(x)}x`), tg = (o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o }), FT = tg({ day: 'numeric', month: 'short', year: 'numeric' }), FB = tg({ month: 'short' }), FM = tg({ month: 'short', year: 'numeric' });
  const sah = (s) => !!s && !s.old && Array.isArray(s.mf) && Number.isFinite(s.mf[0]), cair = (s) => s.val >= ARUS.CAIR;
  let RJ = null, X = null, K = null, titik = -1, raf = 0, ke = 0, rg = RG.some((x) => x[0] === store.get('arusrg', 126)) ? store.get('arusrg', 126) : 126, pilih = 'a'; const P = new Pegas(1), B = new Pegas(1); // P: ganti rentang, B: garis tumbuh saat pertama dibuka

  /* ---------- rekam jejak ---------- */
  const jejak = (k) => { const r = RJ && RJ.id && RJ.id.d[k]; return r ? `Backtest BEI, 20 hari: ${pct(r.beda)} vs rata-rata saham lain, ${r.menang}% mengungguli median. ${PUTUS[r.cap]} Sebelum biaya.` : ''; };
  function rekam(s, k, dv) {
    if (s.mk === 'us') return '<h2>Rekam jejak</h2><p class="keterangan">Belum tersedia untuk saham AS, sampel terlalu sedikit.</p>'; const r = RJ && RJ.id; if (!r) return '<h2>Rekam jejak</h2><p class="keterangan">Rekam jejak belum bisa dimuat.</p>';
    const inti = dv || k, ini = (x) => x === k || x === dv, b = Object.keys(NAMA).filter((x) => r.d[x]).map((x) => { const y = r.d[x]; return `<tr${ini(x) ? ' class="kini" aria-current="true"' : ''}><th>${NAMA[x]}</th><td>${F0.format(y.n)}</td><td>${pct(y.beda)}</td><td>${y.menang}%</td></tr>`; }).join('');
    return `<h2>Rekam jejak</h2><p class="keterangan">Return 20 hari berikutnya, dibanding rata-rata saham lain.</p><table class="rapor-p mf-rj"><thead><tr><th>Fase</th><th>Sampel</th><th>Selisih</th><th>&gt; median</th></tr></thead><tbody>${b}</tbody></table>${r.d[inti] ? `<p class="keterangan" style="margin-top:.6rem"><b>${NAMA[inti]}: ${PUTUS[r.d[inti].cap].toLowerCase()}</b> Alat baca, bukan sinyal beli.</p>` : ''}<p class="halus" style="margin-top:.5rem">${r.saham} saham BEI, ${FM.format(r.dari * 864e5)} sampai ${FM.format(r.sampai * 864e5)}. Sampel: hari saham${r.d[inti] && r.d[inti].blok ? ` dari ${r.d[inti].blok} periode 20 hari` : ''}. &gt; median: porsi yang mengungguli median. Sebelum biaya, dan hanya saham yang masih tercatat, sehingga selisih positif cenderung terlalu tinggi.</p>`;
  }
  const terima = (r) => { RJ = r; const e = $('#mf-rj', SB); if (e && X) isiRekam(); const j = $('#mf-j', SB); if (j) j.textContent = kakiPasar(); };
  const isiRekam = () => { const i = X.D.n - 1; $('#mf-rj', SB).innerHTML = rekam(X.s, ARUS.fase(X.D.f[i]), ARUS.beda(X.D.f[i], X.D.p[i])); };

  /* ---------- halaman saham ---------- */
  const baris = (s) => { if (!sah(s)) return ''; const f = FASE[ARUS.fase(s.mf[0])]; return `<button class="lanjut mf-buka" data-act="arus" data-k="${s.s}"><b>Money flow</b><span><em class="${f[1]}">${f[0]} ${fl(s.mf[0])}</em><em class="tmb">intensity ${kaliI(s.mf[1])}</em></span></button>`; };
  async function buka(b) {
    const kode = typeof b === 'string' ? b : b.dataset.k, s = BY[kode]; if (!s) return; const no = ++ke; tutup(); X = null;
    openSheet(`<div class="kepala"><h2>Money flow ${esc(kode)}</h2><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><p class="keterangan kecil">${ESTIMASI}</p><div id="mf-isi"><p class="keterangan mf-tunggu">Memuat data historis</p></div>`, { label: `Money flow ${kode}`, ulang: () => buka(kode) });
    let D; try { const h = hist && hist.s === kode ? hist : await loadHist(kode); D = ARUS.deret(h, s.dv); } catch (e) { if (no === ke && $('#mf-isi')) $('#mf-isi').innerHTML = `<div class="kosong"><b>Data historis belum bisa dimuat</b>Periksa koneksi.</div><button class="pil lebar" data-act="arus" data-k="${kode}">Coba lagi</button>`; return; }
    const e = $('#mf-isi'); if (no !== ke || !e) return; const r = ARUS.ringkas(D), m = ARUS.satuan(D); if (!r || !m) { e.innerHTML = '<div class="kosong"><b>Data belum cukup</b>Butuh 60 hari bursa dan transaksi yang rutin.</div>'; return; }
    let z = 0; X = { s, D, C: D.a.map((x) => (z += x) / m) };
    e.innerHTML = `<div class="vb-kini mf-kini"><b id="mf-f"></b><span id="mf-l"></span><small id="mf-t"></small></div><dl class="vb-baca"><div><dt>Money flow 20 hari</dt><dd id="mf-1"></dd></div><div><dt>Intensity</dt><dd id="mf-2"></dd></div><div><dt>Return 20 hari</dt><dd id="mf-3"></dd></div></dl><p class="keterangan kecil" id="mf-d"></p>
    ${seg('mfrg', RG, rg)}<canvas id="mf-g" class="kunci" role="img" tabindex="0"></canvas><p class="sb-skala mf-skala"><span><i style="background:var(--h1)"></i>Akumulasi</span><span><i style="background:var(--m1)"></i>Distribusi</span><span><i style="background:var(--matahari)"></i>Intensity ≥3x</span></p>
    <p class="keterangan kecil">Intensity: nilai transaksi dibagi median 60 hari, tidak menunjukkan arah.${cair(s) ? '' : ' Likuiditas rendah, angka mudah berubah.'}</p><div id="mf-rj"></div>`;
    K = Kanvas($('#mf-g'), lukis); jariGrafik(K.cv, geser); K.cv.addEventListener('keydown', (ev) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (!d) return; ev.preventDefault(); pakai(Math.max(X.a, Math.min(D.n - 1, (titik < 0 ? D.n - 1 : titik) + d))); }); K.cv.addEventListener('blur', () => pakai(-1));
    X.a = X.a0 = awal(); P.x0 = 1; P.jalan = false; titik = -1; baca(); isiRekam(); label(); B.x0 = hemat.matches ? 1 : 0; B.jalan = false; if (!hemat.matches) { B.menuju(1, { resp: .7 }); jalan(); }
  }
  const tutup = () => { K?.buang(); K = null; cancelAnimationFrame(raf); }, awal = () => Math.max(0, X.D.n - rg);
  const jalan = () => { cancelAnimationFrame(raf); const f = () => { if (!K || !K.cv.isConnected) return tutup(); K.minta(); const t = performance.now(); if ((P.jalan && t - P.t0 < 700) || (B.jalan && t - B.t0 < 1100)) raf = requestAnimationFrame(f); else { P.henti(); B.henti(); P.x0 = B.x0 = 1; K.minta(); } }; f(); };
  const label = () => { const D = X.D, i = D.n - 1; K.cv.setAttribute('aria-label', `Harga, money flow kumulatif, dan intensity ${X.s.s}, ${RG.find((x) => x[0] === rg)[1]}. Money flow 20 hari ${fl(D.f[i])}, ${FASE[ARUS.fase(D.f[i])][0]}. Kumulatif ${fl(ARUS.bulat(X.C[i] - X.C[X.a], 1))} hari transaksi.`); };
  function baca() {
    const { D, s } = X, i = titik < 0 ? D.n - 1 : titik, k = ARUS.fase(D.f[i]), f = FASE[k], n = k ? ARUS.lama(D, i) : 0, dv = ARUS.beda(D.f[i], D.p[i]); $('#mf-f').textContent = f ? f[0] : 'n/a'; $('#mf-f').className = f ? f[1] : 'diam';
    $('#mf-l').textContent = k ? `${n} hari di fase ini` : 'Transaksi terlalu jarang'; $('#mf-t').textContent = `${FT.format(D.t[i] * 864e5)}, ${num(s.mk === 'us' ? D.c[i] : Math.round(D.c[i] * 100) / 100)}`; $('#mf-1').textContent = fl(D.f[i]); $('#mf-2').textContent = kaliI(D.i[i]); $('#mf-3').textContent = pct(D.p[i]);
    $('#mf-d').textContent = dv === 'p' ? 'Divergensi positif: flow positif, harga tidak naik.' : dv === 'm' ? 'Divergensi negatif: flow negatif, harga tidak turun.' : 'Tidak ada divergensi.';
  }
  const pakai = (i) => { if (!X || i === titik) return; const a = titik; titik = i; if (a >= 0 && i >= 0 && ARUS.fase(X.D.f[a]) !== ARUS.fase(X.D.f[i])) buzz(4); baca(); K?.minta(); };
  const lane = () => 46 * K.hu, geser = (x) => { if (!X) return; if (x == null) return pakai(-1); const n = X.D.n - 1; pakai(Math.max(X.a, Math.min(n, Math.round(X.a + ((x - 10) / (K.W - lane() - 18)) * (n - X.a))))); };

  /* Tiga bidang pada satu sumbu waktu. Saat rentang diganti, awal dan skalanya bergerak ke tujuan */
  function skala(a) { const { D, C } = X, c = D.c.slice(a), k = C.slice(a).map((x) => x - C[a]), hi = Math.max(...c), lo = Math.min(...c), kh = Math.max(0, ...k), kl = Math.min(0, ...k), j = Math.max(kh - kl, 1) * .06; return { hi: hi + (hi - lo || hi) * .05, lo: lo - (hi - lo || hi) * .05, h: hi, l: lo, kh: kh + j, kl: kl - j, dasar: C[a], im: Math.max(3.6, Math.min(6, ...[Math.max(...D.i.slice(a).map((x) => x || 0))])) }; }
  function lukis({ g, W, H, w, hu, garis, jalur, huruf }) {
    if (!X) return; const { D, C } = X, n = D.n - 1, q = Math.min(1, P.kini()[0]), tuju = skala(X.a), dari = q < 1 ? skala(X.a0) : tuju, S = {}; for (const k in tuju) S[k] = dari[k] + (tuju[k] - dari[k]) * q; const a = X.a0 + (X.a - X.a0) * q, i0 = Math.max(0, Math.floor(a));
    const R = W - lane(), x0 = 10, x1 = R - 8, XX = (i) => x0 + ((i - a) / (n - a)) * (x1 - x0), jt = 18 * hu, bw = 20 * hu, isi = H - bw - 3 * jt, hP = isi * .5, hK = isi * .32, hI = isi * .18, yP = jt, yK = yP + hP + jt, yI = yK + hK + jt, dx = (x1 - x0) / (n - a);
    const Yp = (v) => yP + ((S.hi - v) / (S.hi - S.lo)) * hP, Yk = (v) => yK + ((S.kh - v) / (S.kh - S.kl)) * hK, Yi = (v) => yI + (1 - Math.min(v, S.im) / S.im) * hI;
    // Zona fase, dari harga sampai garis kumulatif
    g.save(); g.beginPath(); g.rect(0, 0, R, H); g.clip(); for (let i = i0; i <= n; ) { const k = ARUS.fase(D.f[i]); let j = i; while (j < n && ARUS.fase(D.f[j + 1]) === k) j++; if (k === 'a' || k === 'd') { const l = Math.max(0, XX(i) - dx / 2), r = Math.min(R, XX(j) + dx / 2); g.globalAlpha = .16; g.fillStyle = w[k === 'a' ? 'h1' : 'm1']; g.fillRect(l, 0, r - l, yK + hK); } i = j + 1; } g.restore(); g.globalAlpha = 1;
    // Garis bantu dan angka di lajur kanan
    huruf(12); g.textBaseline = 'middle'; garis(0, yK - jt + .5, W, yK - jt + .5, w.garis); garis(0, yI - jt + .5, W, yI - jt + .5, w.garis); garis(0, yI + hI + .5, R, yI + hI + .5, w.garis); garis(0, Yk(0), R, Yk(0), w.redup, 1, [4, 4]); for (const v of [1, 3]) garis(0, Yi(v), R, Yi(v), w.garis, 1, v === 1 ? [] : [4, 4]);
    g.textAlign = 'right'; g.fillStyle = w.redup; const tulis = (t, y) => g.fillText(t, W - 8, y), hr = (v) => (v >= 1e4 ? F0.format(v) : num(v)); tulis(hr(tuju.h), Yp(S.h)); tulis(hr(tuju.l), Yp(S.l)); { const y0 = Yk(0), u = [[tuju.kh, yK + 6 * hu], [tuju.kl, yK + hK - 6 * hu]]; tulis('0', y0); for (const [v, y] of u) if (Math.abs(y - y0) > 14 * hu) tulis(`${v > 0 ? '+' : '−'}${(Math.abs(v) >= 10 ? F0 : F1).format(Math.abs(v))}`, y); } if (Yi(1) - Yi(3) > 13 * hu) tulis('1x', Yi(1)); tulis('3x', Yi(3));
    g.textAlign = 'left'; huruf(12, 660); for (const [t, y] of [['Harga', 0], ['Money flow kumulatif (hari transaksi)', yK - jt], ['Intensity', yI - jt]]) g.fillText(t, 10, y + jt / 2 + 1);
    // Bulan: ditulis selama muat
    huruf(12); let ujung = -99; for (let i = Math.max(1, i0 + 1); i <= n; i++) { const m = new Date(D.t[i] * 864e5).getUTCMonth(); if (m === new Date(D.t[i - 1] * 864e5).getUTCMonth()) continue; const x = XX(i), t = FB.format(D.t[i] * 864e5), l = g.measureText(t).width; if (x < 0 || x < ujung + 12 || x + l > R) continue; g.fillText(t, x, H - bw / 2 + 1); garis(x, yI + hI, x, yI + hI + 4, w.redup); ujung = x + l; }
    g.save(); const tb = Math.min(1, B.kini()[0]); g.beginPath(); g.rect(0, 0, tb < 1 ? x0 + (R - x0) * tb : R, H); g.clip();
    const lb = Math.max(1, dx * .66); for (let i = i0; i <= n; i++) { const v = D.i[i]; if (!v) continue; const y = Yi(v), x = XX(i) - lb / 2; g.globalAlpha = v >= ARUS.INTENS ? 1 : .55; g.fillStyle = v >= ARUS.INTENS ? w.matahari : w.redup; g.fillRect(x, y, lb, yI + hI - y); if (v > S.im + .05) { g.globalAlpha = 1; g.fillStyle = w.dasar; g.fillRect(x - 1, yI + 4, lb + 2, 2); } } g.globalAlpha = 1; // batang yang lebih tinggi dari skala diberi potongan
    const m = n - i0 + 1; jalur(m, (i) => XX(i + i0), (i) => Yk(C[i + i0] - S.dasar), w.air, 2); jalur(m, (i) => XX(i + i0), (i) => Yp(D.c[i + i0]), w.ink, 2); g.restore();
    if (titik >= 0 || tb > .98) { const i = titik < 0 ? n : titik, x = XX(i); if (titik >= 0) garis(x, 0, x, yI + hI, w.ink, 1); for (const [y, c] of [[Yp(D.c[i]), w.ink], [Yk(C[i] - S.dasar), w.air]]) { g.fillStyle = w.dasar; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = c; g.fillRect(x - 3.5, y - 3.5, 7, 7); } }
  }

  /* ---------- daftar pasar ---------- */
  const JENIS = { a: ['Akumulasi', (s) => ARUS.fase(s.mf[0]) === 'a', (a, b) => b.mf[0] - a.mf[0]], d: ['Distribusi', (s) => ARUS.fase(s.mf[0]) === 'd', (a, b) => a.mf[0] - b.mf[0]], i: ['Intensity', (s) => s.mf[1] >= 1.5, (a, b) => b.mf[1] - a.mf[1]], b: ['Divergensi', (s) => !!ARUS.beda(s.mf[0], s.mf[2]), (a, b) => Math.abs(b.mf[0]) - Math.abs(a.mf[0])] };
  const semua = () => semesta().filter((s) => sah(s) && cair(s)), kakiPasar = () => (pilih === 'b' ? [['Divergensi positif', jejak('p')], ['Divergensi negatif', jejak('m')]].filter((x) => x[1]).map(([n, t]) => `${n}. ${t}`).join(' ') : jejak(pilih));
  const ketBaris = (s) => { const [f, i, p, n] = s.mf; return pilih === 'i' ? `${kaliI(i)}, ${FASE[ARUS.fase(f)][0].toLowerCase()} ${fl(f)}` : pilih === 'b' ? `${fl(f)}, harga 20 hari ${pct(p)}` : `${fl(f)}, ${n} hari. Intensity ${kaliI(i)}`; };
  function pasar() {
    const l = semua(), [, f, u] = JENIS[pilih], c = { a: 0, n: 0, d: 0 }; for (const s of l) c[ARUS.fase(s.mf[0])]++; const h = l.filter(f).sort(u), daftar = (x) => `<div class="penuh">${x.map((s) => row(s, ketBaris(s), true)).join('')}</div>`, grup = (k, t) => { const x = h.filter((s) => ARUS.beda(s.mf[0], s.mf[2]) === k); return x.length ? `<h2>${t} (${x.length})</h2>${daftar(x)}` : ''; };
    const geserL = $('#mf-p', SB)?.scrollLeft || 0, hr = l.map((s) => s.day).sort().at(-1);
    openSheet(`<div class="kepala"><h2>Money flow pasar</h2><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><p class="keterangan kecil">${ESTIMASI}</p>${DATA.us ? `<div style="margin-top:.7rem">${seg('mfmk', [['id', 'Indonesia'], ['us', 'Amerika']], ui.mk)}</div>` : ''}
    ${l.length ? `<div class="mf-lebar">${bagi([c.a, c.d, c.n], ['var(--h1)', 'var(--m1)', 'var(--garis)'])}<div class="ketb"><span class="naik">${c.a} akumulasi</span><span class="turun">${c.d} distribusi</span><span class="diam">${c.n} netral</span></div></div>
    <div class="geser" id="mf-p">${Object.entries(JENIS).map(([k, x]) => `<button class="keping" data-mfp="${k}" aria-pressed="${pilih === k}">${x[0]}</button>`).join('')}</div>
    <p class="keterangan kecil">${pilih === 'i' ? 'Nilai transaksi terhadap median 60 hari, min. 1,5x. Tidak menunjukkan arah.' : pilih === 'b' ? 'Money flow 20 hari berlawanan dengan arah harga.' : `Money flow 20 hari ${pilih === 'a' ? 'min. +0,15' : 'maks. −0,15'}, skala −1 sampai +1.`}</p>
    ${!h.length ? '<div class="kosong"><b>Tidak ada saham</b>Tidak ada yang memenuhi kriteria di closing terakhir.</div>' : pilih === 'b' ? grup('p', 'Flow positif, harga tidak naik') + grup('m', 'Flow negatif, harga tidak turun') : daftar(h)}<p class="halus" id="mf-j">${kakiPasar()}</p><p class="halus" style="margin-top:.4rem">${final(l.find((s) => s.day === hr)) ? `Per closing ${day(hr)}` : 'Per closing hari bursa sebelumnya'}. Nilai transaksi min. Rp1 miliar per hari. Alat baca, bukan sinyal beli.</p>` : '<div class="kosong"><b>Data money flow belum tersedia</b>Coba lagi setelah pembaruan berikutnya.</div>'}`, { label: 'Money flow pasar', ulang: pasar }); const e = $('#mf-p', SB); if (e) e.scrollLeft = geserL;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.mfp && JENIS[d.mfp]) { pilih = d.mfp; buzz(5); return pasar(); } const sg = d.v && b.parentNode?.dataset.seg;
    if (sg === 'mfmk') { ui.mk = d.v; setSeg($('[data-seg=mk]'), d.v); listStocks(); pasar(); }
    else if (sg === 'mfrg' && X && K && +d.v !== rg) { rg = +d.v; store.set('arusrg', rg); titik = -1; X.a0 = X.a; X.a = awal(); P.x0 = hemat.matches ? 1 : 0; P.jalan = false; if (!hemat.matches) { P.menuju(1, { v: 0, resp: .42 }); jalan(); } else K.minta(); baca(); label(); }
  });
  Object.assign(ACT, { arus: buka, aruspasar: () => { if (!JENIS[pilih]) pilih = 'a'; pasar(); } });
  return { baris, jejak, terima, fl, kaliI };
})();
