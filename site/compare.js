/* Compare: dua sampai empat saham, satu grafik return dan satu tabel metrik. Hitungannya di compare-hitung.js. Harga historis dan laporan hanya diminta untuk saham yang dipilih di layar ini */
'use strict';
const COMPARE = (() => {
  const H = COMPAREH, WARNA = ['ink', 'air', 'matahari', 'ungu'], RG = [[31, '1 bln'], [92, '3 bln'], [183, '6 bln'], [366, '1 thn']], simpan = new Map(); let L = [], rg = 366, D = null, no = 0, noW = 0, tambahan = false;
  const TULIS = { pct: (v) => pct(v, Math.abs(v) >= 100 ? 0 : 1), x: (v) => `${(v >= 100 ? F0 : F1).format(v)}x`, p: (v) => `${v < 0 ? '−' : ''}${(Math.abs(v) >= 100 ? F0 : F1).format(Math.abs(v))}%`, n: (v) => F0.format(v), d: (v) => (v < 0 ? '−' : '') + F1.format(Math.abs(v)), uang: (v) => { const [b, u] = v >= 1e12 ? [1e12, ' T'] : v >= 1e9 ? [1e9, ' M'] : [1e6, ' jt'], x = v / b; return (x >= 100 ? F0 : F1).format(x) + u; } };
  const saham = () => L.map((c) => BY[c]).filter(Boolean), kotak = (i) => `<i class="kotakwarna" style="--w:var(--${WARNA[i]})"></i>`;

  /* ---------- memilih saham ---------- */
  const barisL = (x) => `<button class="hz" data-banding="${x.s}"><span style="min-width:0"><b>${x.s}</b><span class="n">${esc(x.n)}</span></span>${sp(x.sp)}<span class="r"><b>${num(x.p)}</b><span class="${kls(x.m)}">${pct(x.m)} 1 bln</span></span></button>`;
  const saran = (q = '') => { const a = BY[L[0]]; return (a ? lawan(a, q) : q ? lawan({ s: '' }, q) : [...watch.map((c) => BY[c]).filter(Boolean)]).filter((x) => !L.includes(x.s)); };
  function pilih() { const l = saran(); openSheet(`<h2>${L.length ? `Bandingkan ${esc(L.join(', '))} dengan` : 'Pilih saham pertama'}</h2><label class="kotak" style="margin:.7rem 0 .6rem">${ICON.cari}<input type="search" id="bq" placeholder="Kode atau nama" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Cari saham pembanding"></label><p class="keterangan kecil" id="bk">${l.length ? (L.length ? 'Satu sektor:' : 'Watchlist:') : 'Ketik kode saham.'}</p><div class="penuh" id="bl">${l.map(barisL).join('')}</div>`, { label: 'Pilih pembanding', ulang: pilih }); }
  const cari = (t) => { const q = t.trim().toLowerCase(), l = saran(q); $('#bl').innerHTML = l.map(barisL).join('') || '<div class="kosong"><b>Tidak ketemu</b>Coba kode seperti BBCA.</div>'; $('#bk').textContent = q ? '' : L.length ? 'Satu sektor:' : 'Watchlist:'; };

  /* ---------- lembar ---------- */
  function layar(kode) {
    if (kode) L = H.kode(kode.filter((c) => BY[c])); if (L.length < 2) return pilih(); D = null; const S = saham();
    openSheet(`<h2>Compare</h2><div class="geser cp-k">${L.map((c, i) => `<button class="keping" data-cpbuang="${c}" aria-label="Lepas ${c}">${kotak(i)}${c}${ICON.x}</button>`).join('')}${L.length < H.MAKS ? '<button class="keping" data-act="cptambah">+ Saham</button>' : ''}</div>
    <div class="cp" style="--n:${L.length}"><div class="cp-w" id="cp-w"><div id="cp-g"><p class="keterangan">Memuat grafik</p></div></div>${seg('cprg', RG, rg)}${L.length === 2 ? `<button class="tautan" data-prb="${L.join(',')}">Rasio dan z-score</button>` : ''}
    <div class="cp-t" id="cp-t">${tabel(S)}</div></div>`, { label: 'Compare', ulang: () => layar() }); grafik(); wajar(S);
  }
  function tabel(S) {
    const menang = S.map(() => 0); let dinilai = 0; const rc = S.every((s) => RAPOR.ringkas(s)) ? ['Report Card', [['Kriteria lulus', (s) => RAPOR.persen(s), 'n%', 1], ...RAPORH.ASPEK.map(([k, t]) => [t, (s) => RAPOR.aspek(s, k), 'n%', 1])]] : null, K = [H.KELOMPOK[0], ...(rc ? [rc] : []), ...H.KELOMPOK.slice(1)];
    const isi = [H.RETURN, ...K].map(([n, b]) => { const r = b.map(([nm, f, w, a, sah, semua]) => { const v = S.map((s) => { const x = f(s); return Number.isFinite(x) ? x : null; }), t = w === 'n%' ? (x) => F0.format(x) + '%' : TULIS[w]; if (v.every((x) => x == null)) return ''; const u = H.unggul(v, a, sah, t, semua); if (u.length && n !== 'Return') { dinilai++; u.forEach((i) => menang[i]++); } return `<div class="cp-b"><span>${nm}</span>${v.map((x, i) => `<b class="${u.includes(i) ? 'ya' : ''}">${x == null ? '–' : w === 'x' && x <= 0 ? 'Rugi' : t(x)}</b>`).join('')}</div>`; }).join(''); return r && `<h3>${n}</h3>${r}`; }).join('');
    return `<div class="cp-b cp-j"><span></span>${S.map((s, i) => `<button data-open="${s.s}" style="--w:var(--${WARNA[i]})"><b>${s.s}</b><small>${num(s.p)}</small><small class="${kls(s.d)}">${arah(s.d)}</small></button>`).join('')}</div><div class="cp-b cp-u"><span id="cp-p"></span>${S.map((_, i) => `<b id="cp-r${i}">–</b>`).join('')}</div><h3>Ringkasan</h3><div class="cp-b"><span>Metrik unggul</span>${menang.map((x) => `<b class="${x === Math.max(...menang) && x > 0 ? 'ya' : ''}">${x}/${dinilai}</b>`).join('')}</div><div class="cp-b" id="cp-f"><span>Fair value base</span>${S.map(() => '<b>…</b>').join('')}</div>${isi}<p class="halus">Tebal: terbaik di baris itu. Metrik berbobot sama dan sebagian saling berkaitan, jadi jumlah unggul bukan rekomendasi. Fair value adalah simulasi terhadap harga sekarang.${new Set(S.map((s) => s.mk)).size > 1 ? ' Return dalam mata uang masing-masing.' : ''}</p>`;
  }
  async function wajar(S) {
    let galat = false; const n = ++noW, v = await Promise.all(S.map(async (s) => { try { const [j, lengkap] = await Promise.all([KEU.ambil(s), KEU.pembanding(s)]); if (!lengkap) galat = true; const k = lengkap && KEU.nilai(s, j), b = k && KEUH.wajar(k.base); return b > 0 ? (b / s.p - 1) * 100 : null; } catch (e) { galat = true; return null; } }));
    const e = $('#cp-f', SB); if (n !== noW || !e) return; if (galat) { e.innerHTML = '<span>Fair value base</span><button class="tautan" data-act="cpwajar" style="grid-column:2/-1;justify-self:end">Belum dimuat. Coba lagi</button>'; return; } if (v.every((x) => x == null)) { e.remove(); return; } e.innerHTML = `<span>Fair value base</span>${v.map((x) => `<b>${x == null ? '–' : pct(x, 0)}</b>`).join('')}`;
  }

  /* ---------- grafik ---------- */
  const ambil = async (c) => { const a = simpan.get(c); if (a && a.at === DATA.at) return a.d; const h = uraiLilin(await loadHist(c)), d = { t: h.t, c: h.c }; simpan.set(c, { at: DATA.at, d }); return d; };
  async function grafik() {
    const n = ++no, k = L.slice(); let d; try { d = await Promise.all(k.map(ambil)); } catch (e) { if (n === no && $('#cp-g', SB)) $('#cp-g', SB).innerHTML = '<p class="keterangan">Grafik belum bisa dimuat. Periksa koneksi.</p><button class="tautan" data-act="cpgrafik">Coba lagi</button>'; return; }
    if (n !== no || !$('#cp-g', SB)) return; D = H.deret(d, rg); if (!D) { $('#cp-g', SB).innerHTML = '<p class="keterangan">Data historis belum cukup.</p>'; return; } lukis();
  }
  function lukis() {
    const a = D.v.flat().filter((x) => x != null), lo = Math.min(0, ...a), hi = Math.max(0, ...a), W0 = 1000, T = 200, p = (hi - lo) * .06 || 1, X = (i) => (i / (D.t.length - 1)) * W0, Y = (v) => (1 - (v - lo + p) / (hi - lo + 2 * p)) * T; const K = H.kisi(lo, hi); D.X = (i) => i / (D.t.length - 1);
    $('#cp-g', SB).innerHTML = `<div class="cp-v"><svg viewBox="0 0 ${W0} ${T}" preserveAspectRatio="none" role="img" aria-label="Return ${L.map((c, i) => `${c} ${pct(D.v[i].at(-1))}`).join(', ')}">${K.map((k) => `<path class="${k ? 'kisi' : 'nol'}" d="M0 ${Y(k).toFixed(1)}H${W0}"/>`).join('')}${D.v.map((v, i) => `<path style="stroke:var(--${WARNA[i]})" d="${v.map((x, j) => (x == null ? '' : `${j && v[j - 1] != null ? 'L' : 'M'}${X(j).toFixed(1)} ${Y(x).toFixed(1)}`)).join('')}"/>`).reverse().join('')}</svg>${K.map((k) => `<span class="cp-y" style="top:${(Y(k) / T * 100).toFixed(2)}%">${k ? pct(k, 0) : '0%'}</span>`).join('')}<i class="cp-s" id="cp-s" hidden></i></div><div class="cp-x"><span id="cp-a"></span><span id="cp-z"></span></div>`; baca(-1);
  }
  const tgl = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  function baca(i) { if (!D || !$('#cp-a', SB)) return; const k = i < 0 ? D.t.length - 1 : i; $('#cp-a', SB).textContent = tgl(D.t[0]); $('#cp-z', SB).textContent = tgl(D.t[k]); $('#cp-p', SB).textContent = i < 0 ? `Sejak ${tgl(D.t[0])}` : `s.d. ${tgl(D.t[k]).replace(/ \d{4}$/, '')}`; const v = D.v.map((x) => x[k]), b = Math.max(...v.filter((x) => x != null)); v.forEach((x, j) => { const e = $('#cp-r' + j, SB); if (e) { e.textContent = x == null ? '–' : TULIS.pct(x); e.className = x === b ? 'ya' : ''; } }); const s = $('#cp-s', SB); s.hidden = i < 0; if (i >= 0) s.style.left = `${D.X(i) * 100}%`; }
  const sentuh = (e) => { const w = e.target.closest?.('#cp-w'); if (!w || !D) return; const v = $('.cp-v', w), r = v && v.getBoundingClientRect(); if (!r) return; baca(Math.max(0, Math.min(D.t.length - 1, Math.round(((e.clientX - r.left) / r.width) * (D.t.length - 1))))); }, lepas = () => { if ($('#cp-s', SB) && !$('#cp-s', SB).hidden) baca(-1); };
  SB.addEventListener('pointerdown', sentuh); SB.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) sentuh(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) SB.addEventListener(k, lepas);

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), d = b && b.dataset; if (!b) return; if (d.lawan) { L = [d.lawan]; tambahan = false; pilih(); } else if (d.banding) { L = H.kode([...L, d.banding]); buzz(5); if (tambahan && tumpuk.length) { tambahan = false; closeAtas(); } else { const n = tumpuk.length; layar(); if (tumpuk.length > n) tumpuk.length = n; /* pemilihnya diganti, jadi kembali langsung ke halaman asal */ } }
    else if (d.cpbuang) { if (L.length <= 2) return toast('Compare butuh minimal 2 saham'); L = L.filter((c) => c !== d.cpbuang); buzz(4); layar(); } else if (b.parentNode?.dataset?.seg === 'cprg') { rg = +d.v; buzz(4); grafik(); }
  });
  const closeAtas = () => history.back();
  document.addEventListener('input', (e) => { if (e.target.id === 'bq') cari(e.target.value); });
  Object.assign(ACT, { cpgrafik: () => { $('#cp-g', SB).innerHTML = '<p class="keterangan">Memuat grafik</p>'; grafik(); }, cpwajar: () => { $('#cp-f', SB).innerHTML = `<span>Fair value base</span>${L.map(() => '<b>…</b>').join('')}`; wajar(saham()); }, cptambah: () => { tambahan = true; pilih(); }, compare: () => { tambahan = false; const w = watch.filter((c) => BY[c]); L = w.length >= 2 ? H.kode(w) : []; layar(); } });
  return { layar, pilih: (c) => { L = [c]; pilih(); } };
})();
