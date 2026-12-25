/* Sambung: baris saham membesar menjadi halamannya, lalu kembali ke baris yang sama.
   Spesifikasi
   - Pemicu: ketuk baris (daftar, tabel, berita, heatmap, daftar di dalam lembar). Kembali: tombol tutup, tombol kembali, tirai, atau tarik ke bawah.
   - Kurva: pegas tanpa pantulan. Buka 0,40 detik terasa, tutup 0,34 detik terasa. Hanya transform dan opacity yang berubah.
   - Asal: kotak baris. Kode, harga, dan garis harga berpindah tempat di atas kartu polos; isi lain baru muncul saat ketiganya hampir sampai.
   - Dibatalkan di tengah: jari memegang kartu 1 banding 1, lalu lemparannya menentukan arah. Tombol kembali di tengah jalan membalik gerak dari posisi saat itu.
   - Baris sudah tidak terlihat, gerak dikurangi, atau peramban sudah menggambar gerak kembalinya sendiri: gerak lembar biasa yang dipakai. */
'use strict';
const SAMBUNG = (() => {
  // Satu-satunya hal yang diketahui tentang halaman saham. Yang tidak ketemu tidak ikut terbang, hanya memudar.
  const TUJU = { kode: 'h1', harga: '#px', grafik: '#cv' };
  const BUKA = .4, TUTUP = .34, SKALA = 1000, jepit = (x) => Math.max(0, Math.min(1, x)), antara = (a, b, q) => a + (b - a) * q, geser = (x, y, a = 1, b = a) => `translate3d(${x}px,${y}px,0) scale(${a},${b})`;
  const bungkus = () => { const b = document.createElement('div'); b.className = 'bingkai'; return b; };
  // Kotak kartu dipotong oleh dua geseran: tepi atas-kiri milik kartu, tepi bawah-kanan milik bingkainya. Tidak ada skala, jadi isi tidak pernah gepeng
  const BK = bungkus(); LB.before(BK); BK.append(LB); const TB = document.createElement('div'); TB.id = 'terbang'; TB.inert = true; TB.hidden = true; BK.after(TB);
  let J = null, asalku = null, garisTunggu = null;

  /* ---- mengukur ---- */
  const daun = (r, cocok) => [r, ...r.querySelectorAll('*')].find((e) => !e.firstElementChild && cocok(e.textContent.trim()));
  const kotakTeks = (el, t) => { const n = el.firstChild, i = n && n.nodeType === 3 ? n.data.indexOf(t) : -1; if (i < 0) return null; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + t.length); const k = r.getBoundingClientRect(); return k.width ? k : null; };
  const latarnya = (e) => { for (; e; e = e.parentElement) { const w = getComputedStyle(e).backgroundColor; if (w !== 'transparent' && !/, 0\)$/.test(w)) return w; } return getComputedStyle(document.body).backgroundColor; };
  const bagianBaris = (el, s) => ({ kode: daun(el, (t) => t === s.s), harga: daun(el, (t) => t === num(s.p) || t === money(s.p, s.mk)), grafik: el.querySelector('svg.sp') });
  // Petak heatmap digambar di kanvas; tiruannya dibuat dari letak yang sama
  const tiruPetak = (s) => { const p = tab === 'peta' && ui.petak === 'peta' && PT && PT.letak(s.s); if (!p) return null; const el = document.createElement('div'); el.className = 'petak-tiru'; Object.assign(el.style, { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px', background: p.warna }); for (const t of p.teks) { const b = document.createElement('span'); b.textContent = t.t; Object.assign(b.style, { font: t.font, color: t.w, left: t.x - p.x + 'px', top: t.y - p.y + 'px' }); el.append(b); } TB.hidden = false; TB.append(el); return el; };
  const terlihat = (e, akar) => { const r = e.getBoundingClientRect(), a = akar.getBoundingClientRect(), k = $('.atas', akar), m = r.top + r.height / 2, atas = akar === SB ? a.top + 44 : k ? k.getBoundingClientRect().bottom : a.top, bawah = akar === SB ? innerHeight : $('#tabs').getBoundingClientRect().top; return r.width > a.width * .6 && r.left > -2 && r.right < innerWidth + 2 && m > atas && m < bawah; };
  /* Asal gerak: baris yang diketuk, atau baris lain dengan saham yang sama bila yang itu sudah digambar ulang. null = tidak ada yang bisa dituju */
  function asal(kode, akar = $('#v-' + tab), baru = false) {
    const s = BY[kode]; if (!s || hemat.matches) return null; const cocok = (e) => e && e.isConnected && e.dataset.open === kode && akar.contains(e), tr = APP.style.transform; let el = null, tiru = null; if (tr) APP.style.transform = 'none';
    if (baru) asalku = cocok(tekan) ? tekan : null;
    if (asalku && cocok(asalku)) el = terlihat(asalku, akar) ? asalku : null; else el = [...akar.querySelectorAll(`[data-open="${CSS.escape(kode)}"]`)].find((e) => terlihat(e, akar)) || null;
    if (!el && akar !== SB) el = tiru = tiruPetak(s); if (!el) { APP.style.transform = tr; return null; }
    const r = el.getBoundingClientRect(), b = bagianBaris(el, s), semua = [...el.querySelectorAll('*')], o = { kode, s, el: tiru ? null : el, r, warna: latarnya(el), b: {} }, ind = el.parentElement, cs = getComputedStyle(el), klon = el.cloneNode(true), kl = [...klon.querySelectorAll('*')];
    for (const k in b) { const e = b[k]; if (!e) continue; const c = getComputedStyle(e), t = e.textContent.trim(), k1 = k === 'grafik' ? e.getBoundingClientRect() : kotakTeks(e, t); if (k1 && k1.width) o.b[k] = { r: k1, t, gaya: gayaTeks(c), warna: c.color, el: k === 'grafik' ? e.cloneNode(true) : null, klon: kl[semua.indexOf(e)] }; }
    // Induknya ikut ditiru satu tingkat, karena sebagian gaya baris bergantung pada kelas induk
    o.sisa = tiru ? tiru : ind.cloneNode(false); if (!tiru) { o.sisa.removeAttribute('id'); o.sisa.removeAttribute('style'); o.sisa.classList.add('tiru'); o.sisa.style.font = getComputedStyle(ind).font; o.sisa.append(klon); klon.style.borderTop = cs.borderTop; klon.style.color = cs.color; o.sisa.style.width = r.width + 'px'; klon.style.height = r.height + 'px'; } else { o.sisa = klon; tiru.remove(); klon.style.background = 'none'; klon.style.left = klon.style.top = 0; }
    APP.style.transform = tr; return o;
  }
  const gayaTeks = (c) => ({ fontFamily: c.fontFamily, fontSize: c.fontSize, fontWeight: c.fontWeight, fontStretch: c.fontStretch, letterSpacing: c.letterSpacing, fontFeatureSettings: c.fontFeatureSettings, fontVariantNumeric: c.fontVariantNumeric });
  // Letak bagian yang sama di halaman saham, diukur saat kartu terbuka penuh
  const tujuan = (A) => tujuanDari(A.s, A.b);
  function tujuanDari(s, ada) {
    const lb = LB.style.transform; LB.style.transform = 'translate3d(0px,0px,0px)'; const o = { r: LB.getBoundingClientRect(), b: {} };
    const isi = { kode: [s.s], harga: [num(s.p), money(s.p, s.mk)] };
    for (const k in TUJU) { const e = $(TUJU[k], SB); if (!e || (ada && !ada[k])) continue; if (k === 'grafik') { const g = G && G.ramal(s), c = e.getBoundingClientRect(); if (g && c.width && c.top + g.y < innerHeight - 40 && c.top + g.y + g.h > o.r.top + 60) o.b[k] = { e, r: { left: c.left + g.x, top: c.top + g.y, width: g.w, height: g.h } }; continue; }
      const p = e.textContent, t = (ada ? [ada[k].t] : isi[k]).find((x) => p.includes(x)), r = t && kotakTeks(e, t); if (!r) continue; const d = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (d && (d === e || e.contains(d) || d.contains(e)) && LB.contains(d)) { const c = getComputedStyle(e); o.b[k] = { e, r, t, p, gaya: gayaTeks(c), warna: c.color }; } }
    LB.style.transform = lb; return o;
  }

  /* ---- menyusun gerak. q = 1 di baris, q = 0 halaman penuh ---- */
  function susun(A, T, o) { // o: { lb, bk } kartu yang bergerak, g: jarak turun saat dilepas jari, alas: lembar di bawahnya
    const a = A.r, t = T.r, g = o.g || 0, r0 = 1 - g / (innerHeight || 1), VW = innerWidth, VH = innerHeight, ikut = [], sembunyi = [], polos = (q) => jepit((q - .12) / .36), tampil = (q) => jepit((q - .55) / .35), kr = (q) => (a.left - t.left) * q, at = (q) => antara(g, a.top - t.top, q);
    const kx = (q) => antara(t.right, a.right, q) - VW, ky = (q) => antara(t.bottom, a.bottom, q) - VH, tambah = (e, f) => { ikut.push([e, (x) => f(x / SKALA)]); return e; }, hilang = (e) => { sembunyi.push([e, e.style.opacity]); e.style.opacity = 0; };
    TB.replaceChildren(); TB.hidden = false; tambah(o.bk, (q) => ({ transform: geser(kx(q), ky(q)) })); tambah(o.lb, (q) => ({ transform: geser(kr(q) - kx(q), at(q) - ky(q)), opacity: 1 }));
    const cat = document.createElement('div'); cat.className = 'cat'; cat.style.background = A.warna; o.lb.append(cat); tambah(cat, (q) => ({ opacity: polos(q) })); if (!A.el) { cat.style.background = latarnya(o.lb); const w = document.createElement('div'); w.className = 'cat'; w.style.background = A.warna; o.lb.append(w); o.buang.push(w); tambah(w, (q) => ({ opacity: jepit((q - .72) / .22) })); } // warna petak heatmap segera luruh, tidak membanjiri layar
    if (o.alas) { const d = document.createElement('div'); d.className = 'cat gelap'; o.alas.append(d); o.buang.push(d); tambah(d, (q) => ({ opacity: .35 * (1 - jepit(q)) })); } else { tambah(TR, (q) => ({ opacity: .6 * r0 * (1 - jepit(q)) })); tambah(APP, (q) => ({ transform: `scale(${1 - .06 * r0 * (1 - jepit(q))})` })); }
    TB.append(A.sisa); tambah(A.sisa, (q) => ({ transform: geser(t.left + kr(q), t.top + at(q)), opacity: tampil(q) }));
    let garis = null; const nanti = []; // semua salinan huruf diukur sekaligus di akhir, supaya tata letak dihitung sekali
    for (const k in A.b) { const s = A.b[k], d = T.b[k]; if (!d || (d.t && d.t !== s.t)) continue; s.klon && (s.klon.style.visibility = 'hidden');
      if (k === 'grafik') { const buat = (r, w) => { const e = s.el.cloneNode(true); e.classList.add('garis-t'); Object.assign(e.style, { width: r.width + 'px', height: r.height + 'px', color: w }); o.lb.append(e); o.buang.push(e); return e; }, /* di dalam kartu, jadi ikut terpotong tepinya */ jalan = (r) => (q) => geser(antara(d.r.left, s.r.left, q) - t.left - kr(q), antara(d.r.top + g, s.r.top, q) - t.top - at(q), antara(d.r.width, s.r.width, q) / r.width, antara(d.r.height, s.r.height, q) / r.height), j1 = jalan(d.r), j2 = jalan(s.r); garis = tambah(buat(d.r, getComputedStyle(LB).color), (q) => ({ transform: j1(q), opacity: 1 - jepit((q - .75) / .25) })); garis.letak = d.r; tambah(buat(s.r, s.warna), (q) => ({ transform: j2(q), opacity: jepit((q - .7) / .25) })); /* lajur level tetap tampak; hanya garis harganya yang digantikan garis yang terbang */ if (G && G.cv === d.e) { const gr = G; gr.terbang(true); o.buang.push({ remove: () => gr.terbang(false) }); } else { sembunyi.push([d.e, '']); tambah(d.e, (q) => ({ opacity: 1 - jepit(q / .05) })); } continue; }
      // Dua salinan di jalur yang sama: gaya baris memudar ke gaya halaman, jadi kedua ujungnya persis
      const huruf = (gy, w, isi, sebelum, sesudah, hantu) => { const e = document.createElement('span'); e.className = 'huruf-t'; Object.assign(e.style, gy, { color: w }); const x = [sebelum, isi, sesudah].map((z) => { const b = document.createElement('span'); b.textContent = z; return b; }); (hantu ? [x[1]] : [x[0], x[2]]).forEach((b) => (b.style.visibility = 'hidden')); e.append(...x); TB.append(e); let c = null; nanti.push(() => { c = kotakTeks(x[1], isi); }); return [e, (q) => { const z = antara(d.r.width, s.r.width, q) / c.width; return geser(antara(d.r.left, s.r.left, q) - c.left * z, antara(d.r.top + g, s.r.top, q) - c.top * z, z); }]; };
      const i = d.p.indexOf(d.t), dp = [d.p.slice(0, i), d.p.slice(i + d.t.length)], [e1, f1] = huruf(d.gaya, d.warna, d.t, ...dp), [e2, f2] = huruf(s.gaya, s.warna, s.t, '', '');
      tambah(e1, (q) => ({ transform: f1(q), opacity: jepit((1 - q) / .2) })); tambah(e2, (q) => ({ transform: f2(q), opacity: jepit((q - .35) / .45) })); if (dp[0] || dp[1]) { const [e3, f3] = huruf(d.gaya, d.warna, d.t, ...dp, true); tambah(e3, (q) => ({ transform: f3(q), opacity: jepit((.5 - q) / .4) })); } hilang(d.e); }
    if (A.el) hilang(A.el); o.buang.push(cat); nanti.forEach((f) => f());
    return { ...o, kode: A.kode, ikut, sembunyi, garis, D: Math.max(240, a.top - t.top - g), p: new Pegas(0) };
  }
  const taruh = (x) => { J.p.x0 = J.p.ke = x; J.p.v0 = 0; J.p.jalan = false; for (const [e, f] of J.ikut) Object.assign(e.style, f(x)); };
  // Sudah di tujuan (jari menariknya sampai ujung): tetap selesai sesudah pemanggilnya, karena closeSheet baru menurunkan isOpen setelah ini
  const main = (ke, v) => { const j = J, x = j.p.kini()[0]; if (hemat.matches || Math.abs(x - ke) < .5) return queueMicrotask(selesai); j.p.batal?.(); j.p.menuju(ke, { v: v ?? j.p.kini()[1], resp: ke ? TUTUP : BUKA }); j.sampai = performance.now() + j.p.lama() * 1000; putar(j.p, j.ikut, selesai); };
  // Melepas semua yang ditempelkan gerak. Mengembalikan posisi terakhir supaya gerak berikutnya bisa meneruskan
  function henti() {
    if (!J) return null; const j = J; J = null; j.p.batal?.(); for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) removeEventListener(t, jari[t], true); const x = j.p.kini()[0];
    for (const [e, o] of j.sembunyi) e.style.opacity = o; j.buang.forEach((e) => e.remove()); TB.replaceChildren(); TB.hidden = true; for (const e of [BK, LB]) { e.style.transform = ''; e.style.zIndex = ''; } LB.style.opacity = TB.style.zIndex = ''; SL.dari(isOpen ? 0 : opsi.H); return { q: x / SKALA, kode: j.kode, v: j.vAkhir };
  }
  function selesai() { const j = J; if (!j) return; const gr = j.garis, buka = j.arah === 'buka'; henti(); if (buka && gr) titipGaris(gr); if (buka || j.dalam) return; opsi.habis(); }
  function mulai(j, arah, q) { J = j; J.arah = arah; for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, jari[t], { capture: true, passive: false }); taruh(q * SKALA); }

  /* ---- grafik belum tiba: garis sebulan dari baris menunggu di tempatnya, lalu memudar ke grafik asli ---- */
  function titipGaris(e) { const c = $(TUJU.grafik, SB); if (!c || !e.letak) return; const r = c.getBoundingClientRect(), i = c.parentElement.getBoundingClientRect(); garisTunggu?.remove(); e.style.transform = `translate3d(${e.letak.left - i.left}px,${e.letak.top - i.top}px,0)`; e.style.opacity = 1; if (r.width) { c.parentElement.append(e); garisTunggu = e; } if (G && G.S.d && !G.S.kosong) grafikSiap(); }
  function grafikSiap() { const e = garisTunggu; if (!e) return; garisTunggu = null; e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out' }).finished.then(() => e.remove(), () => e.remove()); }

  /* ---- jari di tengah gerak ---- */
  const L = Laju(); let y0 = 0, x0 = 0, pegang = false, id = null;
  const jari = {
    touchstart(e) {
      if (pegang) { e.preventDefault(); e.stopPropagation(); return; } if (!J) return; const q = J.p.kini()[0] / SKALA;
      if (J.arah === 'buka' ? q < .04 : q > .86 || !J.bk.contains(e.target)) { if (J.arah === 'buka' || q > .86) { J.p.batal?.(); selesai(); } return; } // sudah sampai: ketukan diteruskan ke yang ada di bawahnya
      e.preventDefault(); e.stopPropagation(); const t = e.changedTouches[0]; id = t.identifier; J.p.batal?.(); pegang = true; x0 = J.p.kini()[0]; y0 = t.clientY; L.catat(e.timeStamp, y0); },
    touchmove(e) { if (!pegang) return; e.preventDefault(); e.stopPropagation(); const t = [...e.touches].find((x) => x.identifier === id); if (!t || !J) return; L.catat(e.timeStamp, t.clientY); taruh(Math.max(-15, Math.min(SKALA, x0 + ((t.clientY - y0) / J.D) * SKALA))); },
    touchend(e) {
      if (!pegang) return; e.preventDefault(); e.stopPropagation(); if ([...e.touches].some((x) => x.identifier === id)) return; pegang = false; if (!J) return; const v = (L.v(e.timeStamp) / J.D) * SKALA, x = J.p.kini()[0], diam = Math.abs(x - x0) < 8 && Math.abs(v) < 80, tutup = diam ? J.arah === 'tutup' : proyeksi(x, v) > SKALA / 2; J.vAkhir = v;
      if (tutup) { if (J.arah === 'tutup') main(SKALA, v); else if (J.dalam) history.back(); else closeSheet(false, 0); }
      else if (J.arah === 'buka') main(0, v); else { const y = SB.scrollTop, k = J.kode; if (J.dalam) main(SKALA, v); else { openStock(k); SB.scrollTop = y; } } },
  }; jari.touchcancel = jari.touchend;

  /* ---- pintu masuk dari app.js ---- */
  // Dari tab. Isi halaman selesai digambar dulu, baru diukur dan digerakkan, masih di bingkai yang sama
  function buka(A, dulu) { SL.dari(0); LB.style.opacity = 0; TR.style.opacity = 0; APP.style.transform = ''; requestAnimationFrame(() => { if (!isOpen || !LB.classList.contains('saham')) { LB.style.opacity = ''; if (isOpen) SL.dari(0); return; } LB.style.opacity = ''; mulai(susun(A, tujuan(A), { lb: LB, bk: BK, buang: [] }), 'buka', dulu ? dulu.q : 1); main(0, dulu ? dulu.v || 0 : 0); }); }
  // Dari daftar di dalam lembar: daftar lama tinggal di bawah sebagai alas, tidak ikut bergerak
  function cangkang(h) { const c = LB.cloneNode(false); c.removeAttribute('aria-modal'); c.inert = true; c.classList.add('alas'); c.style.transform = 'none'; c.style.opacity = 1; h.classList.remove('lama'); c.append($('#gagang-lembar').cloneNode(true), h); return c; }
  function bukaDalam(A, h) { const y = h.scrollTop, c = cangkang(h); BK.after(c); h.scrollTop = y; BK.style.zIndex = 1; TB.style.zIndex = 2; LB.style.opacity = 0; requestAnimationFrame(() => { LB.style.opacity = ''; if (!isOpen || !LB.classList.contains('saham')) { c.remove(); BK.style.zIndex = ''; return; } mulai(susun(A, tujuan(A), { lb: LB, bk: BK, buang: [c], alas: c, dalam: true }), 'buka', 1); main(0, 0); }); return true; }
  function kembaliDalam(kode, T, h, dulu) { const A = T && asal(kode, SB); if (!A) return false; const y = h.scrollTop, c = h.kulit, bk = bungkus(); c.append($('#gagang-lembar').cloneNode(true), h); h.classList.remove('lama'); bk.append(c); BK.after(bk); h.scrollTop = y; mulai(susun(A, T, { lb: c, bk, buang: [bk], alas: LB, dalam: true }), 'tutup', dulu ? dulu.q : 0); main(SKALA, dulu ? dulu.v || 0 : 0); return true; }
  function tutup(kode, v) {
    if (J) { if (J.dalam) { henti(); } else { J.arah = 'tutup'; if (!pegang) main(SKALA, J.vAkhir ?? undefined); return true; } }
    if (!LB.classList.contains('saham') || LB.classList.contains('besar') || SL.p.jalan) return false; const A = asal(kode); if (!A) return false; garisTunggu?.remove(); garisTunggu = null; const g = Math.max(0, SL.p.kini()[0]);
    mulai(susun(A, tujuan(A), { lb: LB, bk: BK, buang: [], g }), 'tutup', 0); main(SKALA, v > 0 && A.r.top - LB.offsetTop > g ? Math.min(6000, (v / J.D) * SKALA) : 0); return true;
  }
  // Sebelum isi halaman saham dipindah: letak tujuannya diukur selagi masih utuh
  const asalPulang = (kode) => (BY[kode] && !hemat.matches && !LB.classList.contains('besar') ? tujuanDari(BY[kode]) : null);
  return { TUJU, asalPulang, asal, buka, bukaDalam, kembaliDalam, tutup, henti, grafikSiap, sisa: () => (J ? Math.max(0, J.sampai - performance.now()) : 0), jalan: () => !!J };
})();

/* Tekan lama baris saham: Watchlist dan Alert.
   Bukan geser baris: sapuan ke samping sudah berarti pindah tab, dan di Screener hampir seluruh layar adalah baris.
   Pemicu: tahan 0,38 detik tanpa bergeser 8 px, klik kanan, atau tombol menu di papan ketik. Batal: jari bergeser, layar digulir, ketuk di luar, Escape. */
const CEPAT = (() => {
  let buka = null, tunda = 0, x0 = 0, y0 = 0, telan = false;
  const baris = (t) => { const e = t.closest?.('[data-open]:not(.pil):not(.tautan):not(.keping):not([disabled])'); return e && BY[e.dataset.open] && e.offsetWidth > innerWidth * .6 ? e : null; };
  const tutup = (segera) => { const b = buka; if (!b) return; buka = null; b.el.classList.remove('ditahan'); b.w.inert = true; if (segera || hemat.matches) return b.w.remove(); b.p.batal?.(); b.p.menuju(b.l, { resp: .24 }); putar(b.p, b.ikut, () => b.w.remove()); };
  function tampil(el, papan) {
    if (SAMBUNG.jalan()) return; tutup(true); const k = el.dataset.open, r = el.getBoundingClientRect(), on = watch.includes(k), w = document.createElement('div'), h = Math.min(r.height, 76); w.className = 'laci'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', `Aksi ${k}`); Object.assign(w.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: h + 'px' });
    w.innerHTML = `<div><button data-laci="pantau" aria-pressed="${on}">${ICON.star}<span>${on ? 'Hapus' : 'Watchlist'}</span></button><button data-laci="alert"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21h4"/></svg><span>Alert</span></button></div>`; document.body.append(w); el.classList.add('ditahan');
    const d = w.firstChild, l = d.offsetWidth, p = new Pegas(l), ikut = [[d, (x) => ({ transform: `translate3d(${x}px,0,0)` })]]; buka = { w, el, k, p, l, ikut }; p.menuju(0, { resp: .28 }); putar(p, ikut); buzz(8); if (papan) $('button', w).focus({ preventScroll: true });
  }
  const batal = () => { clearTimeout(tunda); tunda = 0; };
  document.addEventListener('touchstart', (e) => { batal(); telan = false; if (buka) { if (!buka.w.contains(e.target)) { telan = true; tutup(); } return; } const t = e.touches[0], el = e.touches.length === 1 && t.clientX > 24 && baris(e.target); if (!el) return; x0 = t.clientX; y0 = t.clientY; tunda = setTimeout(() => { tunda = 0; if (el.isConnected) { telan = true; tampil(el); } }, 380); }, { passive: true });
  document.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (tunda && Math.hypot(t.clientX - x0, t.clientY - y0) > 8) batal(); }, { passive: true });
  for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, batal, { passive: true });
  addEventListener('scroll', () => { batal(); tutup(true); }, { capture: true, passive: true }); addEventListener('resize', () => tutup(true)); addEventListener('popstate', () => tutup(true));
  document.addEventListener('contextmenu', (e) => { const el = baris(e.target); if (!el) return; e.preventDefault(); if (e.pointerType === 'touch' || buka?.el === el) return; tampil(el, !e.pointerType || e.button < 0 || e.detail === 0 && !e.clientX); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && buka) { e.stopPropagation(); const el = buka.el; tutup(); el.focus({ preventScroll: true }); } }, true);
  addEventListener('click', (e) => { const b = e.target.closest?.('[data-laci]'); if (b && buka) { e.stopPropagation(); const { k, el } = buka; tutup(b.dataset.laci === 'alert'); if (b.dataset.laci === 'pantau') pantau(k); else ingatSheet(k); if (b.dataset.laci === 'pantau') el.focus({ preventScroll: true }); return; } if (telan) { telan = false; e.preventDefault(); e.stopPropagation(); return; } if (buka) { e.stopPropagation(); tutup(); } }, true);
  return { tampil, tutup, terbuka: () => !!buka };
})();

/* Dua gerak kecil yang menjelaskan perubahan data. Keduanya mati bila gerak dikurangi. */
const UBAH = (() => {
  const layar = () => (isOpen ? SB : $('#v-' + tab)), tampak = (e) => { const r = e.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  // Angka berganti: hanya digit yang berubah yang bergulir, naik bila nilainya naik. Elemen lain ikut dengan memberi atribut data-gulir="kunci"
  const angka = () => { const o = new Map(); if (hemat.matches || !DATA) return o; for (const e of layar().querySelectorAll('[data-open],[data-gulir]')) { if (!tampak(e)) continue; if (e.dataset.gulir) o.set('#' + e.dataset.gulir, e.textContent); else { const s = BY[e.dataset.open]; if (s) o.set(s.s, num(s.p)); } if (o.size > 24) break; } return o; };
  const nilai = (t) => +t.replace(/[^\d,−-]/g, '').replace(/^[−-]/, '-').replace(',', '.');
  function gulir(el, a, b) {
    const naik = nilai(b) >= nilai(a) ? 1 : -1, A = [...a.padStart(b.length)].slice(-b.length), jalan = []; el.replaceChildren(...[...b].map((c, i) => { if (c === A[i]) return document.createTextNode(c); const [s, x, y] = [0, 0, 0].map(() => document.createElement('i')); s.className = 'gulir'; x.textContent = c; y.textContent = A[i]; y.setAttribute('aria-hidden', 'true'); s.append(x, y); jalan.push([x, naik * 100, 0], [y, 0, -naik * 100]); return s; }));
    const an = jalan.map(([e, p, q]) => e.animate([{ transform: `translate3d(0,${p}%,0)` }, { transform: `translate3d(0,${q}%,0)` }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' })); an[0]?.finished.then(() => { if (el.isConnected && el.querySelector('.gulir')) el.textContent = b; }, () => {});
  }
  const sesudah = (o) => { if (!o.size || SAMBUNG.jalan()) return; for (const e of layar().querySelectorAll('[data-open],[data-gulir]')) { if (!tampak(e)) continue; const g = e.dataset.gulir, s = BY[e.dataset.open], a = o.get(g ? '#' + g : e.dataset.open), b = g ? e.textContent : s && num(s.p); if (!a || !b || a === b) continue; const t = g ? e : [...e.querySelectorAll('*')].find((x) => !x.firstElementChild && (x.textContent === b || x.textContent === money(s.p, s.mk))); if (t && !t.firstElementChild) { const d = t.textContent.slice(0, t.textContent.length - b.length); gulir(t, d + a, d + b); } } };
  // Urutan berganti: baris yang tetap terlihat berpindah ke tempat barunya, yang baru masuk memudar
  function urut(gambar) {
    const el = $('#lst'); if (hemat.matches || !el || isOpen) return gambar(); const y = new Map(); for (const e of el.querySelectorAll('[data-open]')) if (tampak(e)) y.set(e.dataset.open, e.getBoundingClientRect().top); gambar(); const l = []; for (const e of el.querySelectorAll('[data-open]')) { const r = e.getBoundingClientRect(); if (r.top > innerHeight) break; if (r.bottom > 0) l.push([e, r.top]); } if (!l.length) return; el.classList.add('pindah');
    const an = l.map(([e, t]) => { const a = y.get(e.dataset.open); return e.animate(a == null ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translate3d(0,${a - t}px,0)` }, { transform: 'none' }], { duration: a == null ? 180 : 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); Promise.allSettled(an.map((a) => a.finished)).then(() => el.classList.remove('pindah'));
  }
  return { angka, sesudah, urut };
})();
