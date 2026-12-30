/* Pairs: rasio harga dua saham, z-score, dan half-life. Daftarnya dihitung di pipeline/pairs.cjs; layar rincian menghitung sendiri dari harga dua saham yang dipilih, dengan rumus yang sama (pairs-hitung.js) */
'use strict';
const PAIRS = (() => {
  const H = PAIRH, RG = [[183, '6 bln'], [366, '1 thn'], [9999, '2 thn']], simpan = new Map(), sig = (n) => new Intl.NumberFormat('id-ID', { maximumSignificantDigits: n }), FR = sig(4), FS = sig(3);
  let D = null, RK = {}, at = 0, sedang = null, gagal = false, n = 30, st = { mk: 'id', k: 'z', u: 'z', s: '' }, P = null, rg = 366, tampak = 'r', X = null, no = 0, slot = -1;
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('pairs', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) gagal = !D; else { at = t; D = Object.fromEntries(['id', 'us'].map((m) => [m, (Array.isArray(j.d[m]) ? j.d[m] : []).filter(H.utuh)])); RK = Object.fromEntries(Object.entries(j.rk || {}).filter(([, x]) => x && x.dari > 0 && [x.n, x.tutup, x.bersih, x.caps, x.beli, x.capb, x.kena, x.acak].every(Number.isFinite))); } if (isOpen) { isi(); catat(); } }));
  }
  const tanda = (v, f = F1) => { const t = f.format(Math.abs(v)); return `${/[1-9]/.test(t) ? (v < 0 ? '−' : '+') : ''}${t}`; }, tgl = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), hl = (x) => (x ? `${F0.format(Math.max(1, Math.round(x)))} hari` : 'tidak terukur');
  const rekam = (mk) => { const x = RK[mk], y = (c) => (c ? 'signifikan' : 'tidak signifikan'); return x ? `${F0.format(x.n)} kejadian z-score menembus ±${H.BATAS} sejak ${new Date(x.dari * 864e5).getUTCFullYear()}. Selisihnya menyempit dalam 20 hari di ${x.kena}% kejadian, di hari biasa ${x.acak}%. Long yang di bawah mean, short yang di atas: ${tanda(x.tutup)} poin, setelah biaya ${tanda(x.bersih)} poin, ${y(x.caps)}. Long saja: ${tanda(x.beli)} poin vs saham lain, ${y(x.capb)}.${mk === 'id' ? ' Short selling di BEI terbatas.' : ''}` : ''; };

  /* ---------- daftar ---------- */
  const semua = () => (D ? D[st.mk] : []).filter((x) => BY[x[0]] && BY[x[1]] && (!st.s || x[0] === st.s || x[1] === st.s)), ekstrem = (x) => Math.abs(x[3]) >= H.BATAS, URUT = { z: (x) => -Math.abs(x[3]), kor: (x) => -x[2] };
  const baris = (x) => `<button data-prb="${x[0]},${x[1]}"><span><b>${x[0]} / ${x[1]}</b><small>Korelasi ${F2.format(x[2])}, half-life ${hl(x[4])}</small></span><em>${tanda(x[3])}<small>${Math.abs(x[3]) < 1 ? 'Dekat mean' : `${H.tinggal(x[0], x[1], x[3])} di bawah mean`}</small></em></button>`;
  function isi() {
    const e = $('#pr-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Daftar pair belum bisa dimuat.</p><button class="tautan" data-act="prulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat daftar pair</p>'; return; }
    const S = semua(), k = st.s ? '' : st.k, l = (k ? S.filter(ekstrem) : S).sort((a, b) => URUT[st.u](a) - URUT[st.u](b)), hit = {}; if (k) for (const x of l) for (const c of x.slice(0, 2)) hit[c] = (hit[c] || 0) + 1; const [bk, bn] = Object.entries(hit).sort((a, b) => b[1] - a[1])[0] || [];
    e.innerHTML = `${st.s ? '' : `<div class="geser er-j" role="group" aria-label="Kondisi">${[['z', `z-score min. ${H.BATAS}`, S.filter(ekstrem).length], ['', 'Semua pair', S.length]].map(([v, t, z]) => `<button class="keping" data-prk="${v}" aria-pressed="${v === k}">${t}, ${F0.format(z)}</button>`).join('')}</div>`}
    <p class="keterangan" style="margin-top:.8rem">Saham sesektor dengan korelasi min. 0,5. z-score rasio terhadap mean 120 hari.</p>${st.s || !rekam(st.mk) ? '' : `<p class="keterangan kecil">${rekam(st.mk)}</p>`}
    <div class="sc-u"><b>${F0.format(l.length)} pair</b>${seg('prurut', [['z', 'z-score'], ['kor', 'Korelasi']], st.u)}</div>
    ${bn >= 4 ? `<p class="keterangan kecil">${bk} ada di ${bn} pair: satu pergerakan ${bk}, bukan ${bn} sinyal terpisah.</p>` : ''}${l.length ? `<div class="pr-d">${l.slice(0, n).map(baris).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="prlagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}` : `<div class="kosong"><b>Tidak ada pair</b>${st.s ? `Tidak ada emiten sesektor dengan korelasi min. 0,5 terhadap ${st.s}.` : 'Belum ada pair dengan z-score sebesar itu.'}</div>`}
    <button class="tautan" data-act="prsendiri" style="margin-top:.6rem">Pilih dua saham sendiri</button>`;
  }
  function layar(o, tetap) { if (!tetap) { st = { ...st, ...o }; n = 30; } openSheet(`<h2>Pairs${st.s ? ' ' + st.s : ''}</h2>${DATA.us && !st.s ? `<div class="er-p">${seg('prpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<div id="pr-i"></div>`, { label: 'Pairs', ulang: ((a) => () => { st = a; layar(null, true); })(st) }); isi(); if (!D || at !== DATA.at) muat(); }

  /* ---------- memilih saham ---------- */
  const barisL = (x) => `<button class="hz" data-prpilih="${x.s}"><span style="min-width:0"><b>${x.s}</b><span class="n">${esc(x.n)}</span></span>${sp(x.sp)}<span class="r"><b>${num(x.p)}</b><span class="${kls(x.m)}">${pct(x.m)} 1 bln</span></span></button>`;
  const lain = () => BY[(P || [])[1 - slot]], saran = (q) => (lain() ? lawan(lain(), q) : q ? lawan({ s: '' }, q) : watch.map((c) => BY[c]).filter(Boolean));
  const cari = (t) => { const q = t.trim().toLowerCase(), l = saran(q); $('#pr-l', SB).innerHTML = l.map(barisL).join('') || (q || lain() ? '<div class="kosong"><b>Tidak ketemu</b>Coba kode seperti BBCA.</div>' : ''); $('#pr-t', SB).textContent = q ? '' : lain() ? `Satu sektor dengan ${lain().s}:` : l.length ? 'Watchlist:' : 'Ketik kode saham.'; };
  function pilih(i) { slot = i; openSheet(`<h2>${lain() ? `Pair ${lain().s} dengan` : 'Pilih saham pertama'}</h2><label class="kotak" style="margin:.7rem 0 .6rem">${ICON.cari}<input type="search" id="prq" placeholder="Kode atau nama" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Cari saham"></label><p class="keterangan kecil" id="pr-t"></p><div class="penuh" id="pr-l"></div>`, { label: 'Pilih saham', ulang: () => pilih(i) }); cari(''); }

  /* ---------- rincian ---------- */
  const angka = (nm, f, w) => { const v = P.map((c) => f(BY[c])); return v.every((x) => !Number.isFinite(x)) ? '' : `<div class="cp-b"><span>${nm}</span>${v.map((x) => `<b>${Number.isFinite(x) ? w(x) : '–'}</b>`).join('')}</div>`; };
  const kali = (x) => (x > 0 ? `${F1.format(x)}x` : 'Rugi'), persen = (x) => `${x < 0 ? '−' : ''}${F1.format(Math.abs(x))}%`;
  function rinci(a, b) {
    if (a) P = [a, b]; if (!P || P.some((c) => !BY[c])) return toast('Data saham ini belum termuat. Periksa koneksi.'); const [p, q] = P, S = P.map((c) => BY[c]); X = null;
    openSheet(`<h2>Pair ${p} / ${q}</h2><div class="pr-p"><button class="keping" data-prganti="0" aria-label="Ganti ${p}">${p}</button><button class="keping" data-act="prtukar" aria-label="Tukar posisi">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/></svg>'}</button><button class="keping" data-prganti="1" aria-label="Ganti ${q}">${q}</button></div>
    <div class="cp pr" style="--n:2"><div id="pr-r"><p class="keterangan er-tunggu">Memuat harga ${p} dan ${q}</p></div>
    <div class="cp-t"><div class="cp-b cp-j pr-j"><span></span>${S.map((s) => `<button data-open="${s.s}"><b>${s.s}</b><small>${num(s.p)}</small><small class="${kls(s.d)}">${arah(s.d)}</small></button>`).join('')}</div>${angka('Return 1 bln', (s) => s.m, (x) => pct(x))}${angka('Return 3 bln', (s) => s.x && s.x.m3, (x) => pct(x))}${angka('Return 1 thn', (s) => s.y, (x) => pct(x))}${angka('PER', (s) => s.f.pe, kali)}${angka('PBV', (s) => s.f.pb, kali)}${angka('ROE', (s) => s.f.roe, persen)}</div>
    <button class="pil lebar" data-act="prcompare" style="margin-top:1rem">Compare lengkap</button><div id="pr-c"></div></div>`, { label: 'Pair', ulang: ((x) => () => rinci(...x))([...P]) }); hitung(); if (!D || at !== DATA.at) muat(); else catat();
  }
  const ambil = async (c) => { const a = simpan.get(c); if (a && a.at === DATA.at) return a.l; const h = uraiLilin(await loadHist(c)), l = H.seri(h, BY[c].dv || []); simpan.set(c, { at: DATA.at, l }); return l; };
  async function hitung() {
    const m = ++no, k = [...P]; let l; try { l = await Promise.all(k.map(ambil)); } catch (e) { const r = $('#pr-r', SB); if (m === no && r) r.innerHTML = '<p class="keterangan" style="margin-top:.8rem">Harga belum bisa dimuat. Periksa koneksi.</p><button class="tautan" data-act="prmuat">Coba lagi</button>'; return; }
    const r = $('#pr-r', SB); if (m !== no || !r) return; const x = H.ringkas(...l); if (!x) { r.innerHTML = '<p class="keterangan" style="margin-top:.8rem">Riwayat bersama kedua saham belum cukup, minimal 180 hari bursa.</p>'; return; }
    // Rasio ditulis sebagai harga hari ini dibagi harga hari ini; hari sebelumnya sudah memperhitungkan dividen
    const f = l[0].p[l[0].t.indexOf(x.t.at(-1))] / l[1].p[l[1].t.indexOf(x.t.at(-1))]; let lama = 0; while (Math.abs(x.z.at(-1 - lama) ?? 0) >= H.BATAS) lama++; X = { ...x, k, lama, skala: (v) => Math.exp(v - x.r.at(-1)) * f };
    r.innerHTML = `<div class="pr-a"><div><small>Rasio</small><b id="pr-v0"></b></div><div><small>z-score</small><b id="pr-v1"></b></div><div><small>Vs mean</small><b id="pr-v2"></b></div></div><p class="keterangan" id="pr-k"></p><div class="pr-s">${seg('prtampak', [['r', 'Rasio'], ['z', 'z-score']], tampak)}</div><div class="cp-w" id="pr-g"></div>${seg('prrg', RG, rg)}
    <div class="pr-f"><div class="cp-b"><span>Korelasi return 1 thn</span><b>${x.kor == null ? '–' : (x.kor < 0 ? '−' : '') + F2.format(Math.abs(x.kor))}</b></div><div class="cp-b"><span>Half-life</span><b>${hl(x.hl).replace(/^t/, 'T')}</b></div></div>`; lukis();
  }
  function lukis() {
    const g = $('#pr-g', SB); if (!g || !X) return; const akhir = X.t.at(-1), dari = Math.max(0, X.t.findIndex((t) => t >= akhir - rg)), I = X.t.map((_, i) => i).slice(dari), r = tampak === 'r', v = (i) => (r ? X.r[i] : X.z[i]), W = 1000, T = 200;
    const pita = I.filter((i) => X.z[i] !== null), at1 = (i) => (r ? X.m[i] + H.BATAS * X.sd[i] : H.BATAS), at0 = (i) => (r ? X.m[i] - H.BATAS * X.sd[i] : -H.BATAS), a = [...I.map(v), ...pita.map(at1), ...pita.map(at0)].filter((x) => x !== null), lo = Math.min(...a), hi = Math.max(...a), p = (hi - lo) * .06 || .01, x = (i) => ((i - dari) / Math.max(1, I.length - 1)) * W, y = (q) => (1 - (q - lo + p) / (hi - lo + 2 * p)) * T;
    const jalur = (l, f) => l.map((i, j) => `${j ? 'L' : 'M'}${x(i).toFixed(1)} ${y(f(i)).toFixed(1)}`).join(''), garis = I.filter((i) => v(i) !== null), K = r ? [lo, (lo + hi) / 2, hi].map((q) => [q, FS.format(X.skala(q))]) : [-H.BATAS, 0, H.BATAS].map((q) => [q, q ? tanda(q, F0) : '0']);
    X.I = I; g.innerHTML = `<div class="cp-v"><svg viewBox="0 0 ${W} ${T}" preserveAspectRatio="none" role="img" aria-label="${r ? 'Rasio' : 'z-score'} ${X.k.join(' terhadap ')}, terakhir z-score ${tanda(X.zk)}">${pita.length > 1 ? `<path class="pr-b" d="${jalur(pita, at1)}${jalur([...pita].reverse(), at0).replace('M', 'L')}Z"/><path class="sr-m" d="${jalur(pita, (i) => (r ? X.m[i] : 0))}"/>` : ''}<path style="stroke:var(--ink)" d="${jalur(garis, v)}"/></svg>${K.map(([q, t]) => `<span class="cp-y" style="top:${((y(q) / T) * 100).toFixed(2)}%">${t}</span>`).join('')}<i class="cp-s" id="pr-x" hidden></i></div><div class="cp-x"><span>${tgl(X.t[dari])}</span><span id="pr-z"></span></div>`; baca(-1);
  }
  function baca(j) {
    if (!X || !$('#pr-z', SB)) return; const i = X.I[j < 0 ? X.I.length - 1 : j], z = X.z[i], d = z === null ? null : (Math.exp(X.r[i] - X.m[i]) - 1) * 100, [a, b] = X.k; $('#pr-z', SB).textContent = tgl(X.t[i]); $('#pr-v0', SB).textContent = FR.format(X.skala(X.r[i])); $('#pr-v1', SB).textContent = z === null ? '–' : tanda(z); $('#pr-v2', SB).textContent = d === null ? '–' : `${tanda(d)}%`;
    const henti = X.k.map((c) => BY[c]).filter((s) => s && s.old), usang = !henti.length && Math.max(...X.k.map((c) => Date.parse(BY[c]?.day) / 864e5 || 0)) - X.t.at(-1) > 4;
    if (j < 0) $('#pr-k', SB).textContent = henti.length ? henti.map((s) => `${s.s} tidak diperdagangkan sejak ${day(s.day)}.`).join(' ') : `${usang ? `Data sampai ${tgl(X.t.at(-1))}. ` : ''}${Math.abs(z) < 1 ? `Rasio dekat mean ${H.N} hari.` : `${H.tinggal(a, b, z)} di bawah mean terhadap ${z < 0 ? b : a}${X.lama ? `, hari ke-${X.lama} di luar ±${H.BATAS} SD` : ''}.`}`; const s = $('#pr-x', SB); s.hidden = j < 0; if (j >= 0) s.style.left = `${(j / Math.max(1, X.I.length - 1)) * 100}%`;
  }
  // Catatan rekam jejak hanya untuk pasangan yang memenuhi syarat daftarnya
  function catat() { const e = $('#pr-c', SB); if (!e || !P) return; const [a, b] = P.map((c) => BY[c]), k = D && D[a.mk]?.find((x) => P.includes(x[0]) && P.includes(x[1])); e.innerHTML = `<p class="halus" style="margin-top:.8rem">${k ? (ekstrem(k) ? rekam(a.mk) : '') : D ? 'Pasangan ini di luar daftar: beda sektor, korelasi di bawah 0,5, atau kurang likuid. z-score-nya kurang bermakna.' : ''} Dividen sudah diperhitungkan.${a.mk !== b.mk ? ' Rasio dan return dalam mata uang masing-masing.' : ''}</p>`; }

  const sentuh = (e) => { const w = e.target.closest?.('#pr-g'); if (!w || !X || !X.I) return; const v = $('.cp-v', w), r = v && v.getBoundingClientRect(); if (r) baca(Math.max(0, Math.min(X.I.length - 1, Math.round(((e.clientX - r.left) / r.width) * (X.I.length - 1))))); }, lepas = () => { const s = $('#pr-x', SB); if (s && !s.hidden) baca(-1); };
  SB.addEventListener('pointerdown', sentuh); SB.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) sentuh(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) SB.addEventListener(k, lepas);
  document.addEventListener('input', (e) => { if (e.target.id === 'prq') cari(e.target.value); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset, s = b.parentNode?.dataset?.seg, ganti = (o, q) => { Object.assign(st, o); n = 30; buzz(4); isi(); if (q) $(q, SB)?.focus({ preventScroll: true }); };
    if (d.prs) { buzz(4); layar({ mk: BY[d.prs].mk, s: d.prs, u: 'z' }); } else if (d.prb) { buzz(4); rinci(...d.prb.split(',')); }
    else if (s === 'prpas') ganti({ mk: d.v }); else if (s === 'prurut') ganti({ u: d.v }, `[data-seg=prurut] [data-v=${d.v}]`); else if (d.prk != null) ganti({ k: d.prk }, `[data-prk="${d.prk}"]`);
    else if (s === 'prrg') { rg = +d.v; buzz(4); lukis(); } else if (s === 'prtampak') { tampak = d.v; buzz(4); lukis(); }
    else if (d.prganti) { buzz(4); pilih(+d.prganti); }
    else if (d.prpilih) { const k = d.prpilih; buzz(5); if (P && P[1 - slot] === k) return toast('Pilih saham yang berbeda'); P = P || []; P[slot] = k; if (!P[1 - slot]) return pilih(1 - slot); const t = tumpuk.length; rinci(); if (tumpuk.length > t) tumpuk.length = t; /* pemilihnya diganti, jadi kembali langsung ke layar asal */ }
  });
  Object.assign(ACT, { pairs: () => layar({ k: 'z', u: 'z', s: '' }), prulang: () => { gagal = false; isi(); muat(); }, prlagi: () => { const a = n; n += 30; isi(); $$('[data-prb]', SB)[a]?.focus({ preventScroll: true }); }, prmuat: () => { $('#pr-r', SB).innerHTML = '<p class="keterangan er-tunggu">Memuat harga</p>'; hitung().then(() => ($('[data-seg=prtampak] [aria-pressed=true]', SB) || $('[data-act=prmuat]', SB))?.focus({ preventScroll: true })); }, prtukar: () => { P = [P[1], P[0]]; buzz(4); rinci(); $('[data-act=prtukar]', SB)?.focus({ preventScroll: true }); }, prcompare: () => COMPARE.layar([...P]), prsendiri: () => { P = null; pilih(0); } });
  // Data baru: hanya bila lembarnya sedang terbuka
  const segar = () => { if (!isOpen || !$('#pr-i, #pr-c', SB)) return; muat(); if ($('#pr-r', SB)) hitung(); };
  return { segar, layar, rinci, pintu: (s) => (s.sec && !s.old ? ['Pairs', 'Rasio harga dan z-score vs emiten sesektor.', `data-prs="${s.s}"`] : null) };
})();
