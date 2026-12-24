/* Jalur: geser antar saham dengan satu penggaris yang tetap di tempat. Butuh gerak.js (Pegas, putar, Laju, karet).
   Penggaris memakai skala yang sama untuk semua saham di daftar, diukur dari harga beli. Jadi panjangnya boleh dibandingkan. */
'use strict';
function Jalur(wadah, o) {
  // o.daftar: [kode]  o.mulai: urutan awal  o.saat(kode): {kode,nama,harga,ubah,kelas,kata,sebab,kini,plan:{cut,lo,hi,t1}|null,tulis(harga),rugi,untung,warna,belum}
  // o.bawah(kode, el): isi di bawah penggaris  o.pindah(kode, i): tujuan berubah  o.tiba(kode, i): sudah berhenti  o.boleh(): false bila lembar sedang bergerak  o.getar(ms)
  const N = o.daftar.length, S = o.daftar.map(o.saat), el = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }, jepit = (x, a, b) => Math.max(a, Math.min(b, x)), bulat = (x) => Math.round(x * 100);
  /* ---------- skala bersama ---------- */
  const masuk = (s) => s.plan && Math.min(s.kini, s.plan.hi);                         // harga beli yang masuk akal: sekarang, atau atas area beli bila sudah lewat
  const jarak = S.map((s) => { const e = masuk(s), p = s.plan; return p && e > p.cut ? { cut: p.cut / e - 1, lo: p.lo / e - 1, hi: p.hi / e - 1, t1: p.t1 / e - 1, kini: s.kini / e - 1, ada: 1 } : null; });
  const ada = jarak.filter(Boolean), Ki = Math.min(.25, Math.max(.02, ...ada.map((j) => -j.cut))), Ka = Math.min(.4, Math.max(.02, ...ada.map((j) => Math.max(j.t1, j.kini)))), TP = .06;
  const X = (v) => TP + (1 - 2 * TP) * jepit((v + Ki) / (Ki + Ka), 0, 1), tengah = { cut: X(0), lo: X(0), hi: X(0), t1: X(0), kini: X(0), ada: 0, sah: 1 };
  const V = jarak.map((j, n) => j ? { cut: X(j.cut), lo: X(j.lo), hi: X(j.hi), t1: X(j.t1), kini: X(j.kini), ada: 1, sah: S[n].belum ? .35 : 1 } : tengah);
  const campur = (f) => { f = jepit(f, 0, N - 1); const a = Math.floor(f), t = f - a, p = V[a], q = V[Math.min(N - 1, a + 1)], r = {}; for (const k in p) r[k] = p[k] + (q[k] - p[k]) * t; return r; };
  /* ---------- kerangka ---------- */
  wadah.classList.add('jalur');
  wadah.innerHTML = '<div class="jl-panggung"></div><p class="sr" aria-live="polite"></p>';
  const PG = wadah.firstChild, suara = wadah.lastChild, garis = el('<div class="jl-garis" aria-hidden="true"><div class="jl-alas"><i class="rg"></i><i class="ut"></i><i class="ar"></i><i class="bt"></i><i class="tg"></i></div><i class="hc"></i><i class="ht"></i><b></b></div>');
  const L = [0, 1, 2].map(() => { const e = el('<article class="jl-lembar"></article>'); e.n = null; PG.append(e); return e; }); PG.append(garis);
  const g = (q) => garis.querySelector(q), G = { rg: g('.rg'), ut: g('.ut'), ar: g('.ar'), bt: g('.bt'), tg: g('.tg'), kini: g('b'), hc: g('.hc'), ht: g('.ht') };
  const pita = el(`<div class="jl-pita"><button class="ikon" data-jl="-1" aria-label="Saham sebelumnya"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><div class="jl-rel" role="slider" tabindex="0" aria-label="Pilih saham di daftar" aria-valuemin="1" aria-valuemax="${N}">${S.map((s) => `<i class="${s.warna || ''}"></i>`).join('')}<b></b></div><span class="jl-no" aria-hidden="true"></span><button class="ikon" data-jl="1" aria-label="Saham berikutnya"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div>`);
  const rel = pita.querySelector('.jl-rel'), jarum = rel.lastChild, nomor = pita.querySelector('.jl-no'), [kiri, kanan] = pita.querySelectorAll('button');
  let W = 1, R = 1, P = 1, sapu = false, jeda = 0, i = jepit(o.mulai || 0, 0, N - 1), asal = null, tuju = i; const p = new Pegas(0);
  /* ---------- isi tiap lembar ---------- */
  const beda = (n) => { const a = jarak[n]; return !a ? '' : `Batas rugi ${bulat(-a.cut)}%, target ${bulat(a.t1)}%${ada.length > 1 ? `. Skala semua saham sama` : ''}`; };
  const tulisBeda = (e) => { const x = e.querySelector('.jl-beda'), t = beda(e.n, asal); if (x && x.textContent !== t) x.textContent = t; };
  function tataLabel(e) { // tiap label tepat di bawah tandanya, lalu saling menjauh kalau bertabrakan
    const l = [...e.querySelectorAll('.jl-ket>span')]; if (!l.length) return; const v = V[e.n], x = [v.cut, (v.lo + v.hi) / 2, v.t1], w = l.map((a) => a.offsetWidth), k = x.map((a, j) => jepit(a * R - w[j] / 2, 0, R - w[j])), S2 = 12;
    k[0] = Math.min(k[0], Math.max(0, k[1] - S2 - w[0])); k[1] = Math.max(k[1], k[0] + w[0] + S2); k[2] = Math.max(k[2], k[1] + w[1] + S2); const lebih = k[2] + w[2] - R; if (lebih > 0) { k[2] -= lebih; k[1] = Math.min(k[1], k[2] - S2 - w[1]); k[0] = Math.max(0, Math.min(k[0], k[1] - S2 - w[0])); }
    l.forEach((a, j) => { a.style.transform = `translateX(${Math.round(k[j])}px)`; });
  }
  const isiBawah = (e) => { if (!e.kosong || !S[e.n]) return; e.kosong = false; o.bawah?.(S[e.n].kode, e.querySelector('.jl-bawah')); };
  function isi(e, n) {
    if (e.n === n) return; e.n = n; const s = S[n]; e.hidden = !s; if (!s) return; const q = s.plan, H = esc_;
    e.innerHTML = `<header><h1>${H(s.kode)}</h1><span>${H(s.nama)}</span></header><div class="harga"><b>${H(s.harga)}</b><span>${H(s.ubah)}</span></div><p class="vonis ${s.kelas}">${H(s.kata)}</p><p class="jl-sebab">${H(s.sebab)}</p><div class="jl-celah"></div>`
      + (jarak[n] ? `<div class="jl-ket"><span class="turun">Batas rugi<strong>${s.tulis(q.cut)}</strong></span><span>Area beli<strong>${s.tulis(q.lo)}${q.hi !== q.lo ? '–' + s.tulis(q.hi) : ''}</strong></span><span class="naik">Target<strong>${s.tulis(q.t1)}</strong></span></div><p class="jl-beda"></p><p class="jl-tiap">Beli di ${s.tulis(masuk(s))}, tiap Rp1 juta sesudah biaya:</p><div class="timbang"><div><small>Kena batas rugi</small><b>${H(s.rugi)}</b></div><div class="${s.belum ? 'polos' : ''}"><small>Sampai target</small><b>${H(s.untung)}</b></div></div>`
        : '<p class="jl-ket jl-tanpa">Untungnya terlalu kecil dibanding ruginya, atau harganya sedang jatuh. Jadi belum ada rencana beli.</p>') + '<div class="jl-bawah"></div>';
    tulisBeda(e); tataLabel(e); e.kosong = true; if (!sapu) isiBawah(e);
  }
  const jendela = (c) => { for (const n of [c, c + 1, c - 1]) isi(L[((n % 3) + 3) % 3], n); };
  /* ---------- gambar pada letak x (px). f = urutan pecahan ---------- */
  const F = (x) => jepit(x / W, 0, N - 1), px = (v) => `translate3d(${v}px,0,0)`;
  const gayaGaris = (di) => [
    [G.rg, (x) => { const v = campur(di(x)); return { transform: `scaleX(${v.cut * v.ada})` }; }],
    [G.ut, (x) => { const v = campur(di(x)); return { transform: `scaleX(${(1 - v.t1) * v.ada})` }; }],
    [G.ar, (x) => { const v = campur(di(x)), l = Math.max(v.hi - v.lo, 4 / R); return { transform: `translate3d(${v.lo * R}px,0,0) scaleX(${l})`, opacity: v.ada * v.sah }; }],
    [G.bt, (x) => { const v = campur(di(x)); return { transform: px(v.cut * R - 1), opacity: v.ada }; }],
    [G.tg, (x) => { const v = campur(di(x)); return { transform: px(v.t1 * R - 1), opacity: v.ada }; }],
    [G.kini, (x) => { const v = campur(di(x)); return { transform: px(v.kini * R - 2), opacity: v.ada }; }],
    ...[['hc', 'cut'], ['ht', 't1']].map(([h, k]) => [G[h], (x) => asal == null ? { opacity: 0, transform: 'none' } : { opacity: V[asal].ada * Math.min(1, Math.abs(di(x) - asal) * 3), transform: px(V[asal][k] * R - 1) }]),
    [jarum, (x) => ({ transform: px((di(x) + .5) * P / N - 2) })]];
  const gayaLembar = () => L.map((e) => [e, (x) => ({ transform: px((e.n ?? 9) * W - x) })]);
  const semua = () => [...gayaLembar(), ...gayaGaris(F)], taruh = (x, d = semua()) => { for (const [e, f] of d) Object.assign(e.style, f(x)); };
  /* ---------- berhenti, pindah ---------- */
  function tandai(n) { // yang langsung terlihat: nomor, tombol, bacaan pembaca layar
    if (tandai.siap) o.pindah?.(S[n].kode, n); tandai.siap = true;
    nomor.textContent = `${n + 1} dari ${N}`; kiri.disabled = !n; kanan.disabled = n === N - 1; rel.setAttribute('aria-valuenow', n + 1); rel.setAttribute('aria-valuetext', `${S[n].kode}, ${n + 1} dari ${N}. ${S[n].kata}`); }
  let siap = 0; const senggang = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 300 }) : (f) => setTimeout(f, 60);
  function sampai() { i = tuju; L.forEach((e) => { e.inert = e.n !== i; }); const k = ++siap; senggang(() => { if (k === siap && !p.jalan && m < 1) jendela(i); }); suara.textContent = `${S[i].kode}. ${S[i].kata}`; o.tiba?.(S[i].kode, i); }
  function ke(n, v) { // aman dipanggil di tengah gerak: berangkat dari letak dan kecepatan yang sedang berjalan
    p.batal?.(); const x = p.kini()[0], f = x / W; n = jepit(n, 0, N - 1); const lama = tuju; tuju = n; if (n !== lama) o.getar?.(5); tandai(n);
    if (Math.abs(n - f) > 2) { if (asal == null) asal = i; jendela(n); p.x0 = p.ke = n * W; taruh(p.ke); return sampai(); } // lompatan jauh tidak meluncur melewati semuanya
    for (let a = Math.floor(jepit(Math.min(f, n), 0, N - 1)), b = Math.ceil(Math.max(f, n)); a <= b && a < N; a++) isi(L[a % 3], a);
    p.menuju(n * W, { v, resp: .34, redam: 1 }); putar(p, semua(), sampai); }
  /* ---------- jari di isi ---------- */
  let m = -1, id = null, x0 = 0, y0 = 0, dasar = 0, awal = 0, geserTadi = false; let laju = Laju(); const jari = new Set();
  const mulaiDari = () => { asal = tuju; L.forEach((e) => S[e.n] && tulisBeda(e)); };
  function batalJari() { if (m === 1) ke(awal, 0); m = -1; }
  PG.addEventListener('pointerdown', (e) => { jari.add(e.pointerId); if (jari.size > 1) return batalJari(); geserTadi = false; m = -1;
    if (N < 2 || (e.pointerType === 'mouse' && e.button) || e.clientX < 24 || e.clientX > innerWidth - 24 || (visualViewport?.scale || 1) > 1.01 || o.boleh?.() === false || e.target.closest('canvas,input,textarea,.geser,[role=slider],.kunci')) return; // tepi layar milik gestur kembali
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; awal = tuju; laju = Laju(); m = 0; });
  PG.addEventListener('pointermove', (e) => { if (m < 0 || e.pointerId !== id) return; const d = e.clientX - x0;
    if (!m) { const t = Math.hypot(d, e.clientY - y0); if (t < 8) return; if (Math.abs(d) <= Math.abs(e.clientY - y0) * 1.2) { m = -1; return; } m = 1; geserTadi = true; try { PG.setPointerCapture(id); } catch (x) {} if (!p.jalan) { siap++; mulaiDari(); jendela(tuju); } p.batal?.(); p.jalan = false; x0 += Math.sign(d) * 8; dasar = p.x0; }
    laju.catat(e.timeStamp, e.clientX); let x = dasar - (e.clientX - x0); const max = (N - 1) * W, a = Math.max(0, awal - 1) * W, b = Math.min(N - 1, awal + 1) * W; // satu geseran paling jauh satu saham
    if (x < a) x = a + karet(x - a, W, .3); else if (x > b) x = b + karet(x - b, W, .3); p.x0 = p.ke = x; p.v0 = 0; taruh(x); });
  const lepas = (e) => { jari.delete(e.pointerId); if (e.pointerId !== id) return; if (e.type === 'pointercancel') return batalJari(); if (m === 1) { const v = -laju.v(e.timeStamp), f = p.x0 / W; ke(jepit(v > 350 ? Math.floor(f) + 1 : v < -350 ? Math.ceil(f) - 1 : Math.round(f), awal - 1, awal + 1), v); } m = -1; id = null; }; // dikibaskan: searah jari; pelan: yang terdekat
  PG.addEventListener('pointerup', lepas); PG.addEventListener('pointercancel', lepas);
  PG.addEventListener('click', (e) => { if (geserTadi) { e.preventDefault(); e.stopPropagation(); geserTadi = false; } }, true);
  /* ---------- jari di pita: sapu semua saham, penggaris menyusul tanpa jeda ---------- */
  let pf = null; const urut = (e) => { const r = rel.getBoundingClientRect(); return jepit((e.clientX - r.left) / r.width * N - .5, 0, N - 1); }, pg = new Pegas(0);
  const sapuKe = (f) => { pf = f; const n = Math.round(f); if (n !== tuju) { tuju = n; o.getar?.(4); tandai(n); isi(L[n % 3], n); clearTimeout(jeda); jeda = setTimeout(() => isiBawah(L[tuju % 3]), 90); } p.x0 = p.ke = n * W; taruh(p.ke, gayaLembar()); taruh(f, gayaGaris((x) => x)); };
  rel.addEventListener('pointerdown', (e) => { if (e.button) return; p.batal?.(); pg.batal?.(); p.jalan = false; siap++; if (!sapu) mulaiDari(); sapu = true; try { rel.setPointerCapture(e.pointerId); } catch (x) {} sapuKe(urut(e)); });
  rel.addEventListener('pointermove', (e) => { if (sapu) sapuKe(urut(e)); });
  const angkat = () => { if (!sapu) return; sapu = false; clearTimeout(jeda); L.forEach(isiBawah); pg.x0 = pf * W; pg.v0 = 0; pg.jalan = false; pg.menuju(tuju * W, { resp: .24 }); putar(pg, gayaGaris(F), sampai); }; rel.addEventListener('pointerup', angkat); rel.addEventListener('pointercancel', angkat);
  /* ---------- tombol dan papan ketik: setara dengan gestur ---------- */
  const langkah = (d) => { if (sapu) return; pg.batal?.(); if (!p.jalan) { siap++; mulaiDari(); } ke(tuju + d); };
  pita.addEventListener('click', (e) => { const b = e.target.closest('[data-jl]'); if (b) langkah(+b.dataset.jl); });
  rel.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], n = d ? tuju + d : { Home: 0, End: N - 1 }[e.key]; if (n == null) return; e.preventDefault(); e.stopPropagation(); langkah(n - tuju); });
  /* ---------- ukuran ---------- */
  function ukur() { if (!wadah.isConnected) return ro.disconnect(); if (m === 1 || sapu) return; p.batal?.(); pg.batal?.(); W = PG.clientWidth || 1; const c = L[tuju % 3].querySelector('.jl-celah'); if (c) { garis.style.top = c.offsetTop + 'px'; R = c.offsetWidth; } P = rel.clientWidth || 1; p.x0 = p.ke = tuju * W; p.jalan = false; L.forEach((e) => S[e.n] && tataLabel(e)); taruh(p.x0); }
  jendela(i); tandai(i); L.forEach((e) => { e.inert = e.n !== i; }); const ro = new ResizeObserver(ukur); ro.observe(PG); ro.observe(rel); document.fonts?.ready.then(ukur);
  return { pita, ke: (n) => { if (!p.jalan) mulaiDari(); ke(n); }, kini: () => S[tuju].kode, letak: () => tuju, x: () => p.kini()[0] / W, buang() { p.batal?.(); pg.batal?.(); clearTimeout(jeda); siap++; ro.disconnect(); wadah.innerHTML = ''; pita.remove(); } };
}
const esc_ = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
