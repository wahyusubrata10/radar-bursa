/* Market Canvas: semua emiten BEI dalam satu layar yang bisa dicubit sampai ke candle, dan waktu yang bisa digeser sampai 2005.
   Satu petak tetap satu emiten di semua tampilan: yang berubah hanya letaknya. Hitungannya di bursa-hitung.js.
   Datanya satu berkas untuk semua emiten; candle baru diminta untuk petak yang diperbesar sendiri oleh pemakai */
'use strict';
const BURSA = (() => {
  const H = BURSAH, MODE = [['petak', 'Sektor'], ['return', 'Return'], ['risiko', 'Risiko'], ['valuasi', 'Valuasi']], JENDELA = [[1, '1M'], [12, '1Y'], ['kini', 'Sejak']], BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const st = { mode: 'petak', w: 12, p: 0, pilih: null, f: { pe: 50, roe: 0, der: 200, div: 0 } }, T = new Map(); let J = null, janji = null, D = [], ix = null, SS = null, K = null, KT = null, cam = { z: 1, x: 0, y: 0 }, tuju = null, vx = 0, vy = 0, t0 = 0, B = null, tl = null, main = false, tMain = 0, ke = null, sejajar = 0, pegang = new Set(), C = null, tema = '', LUT = [], jd = [], lolos = 0, tempo = 0, kabar = 0, ditulis = -1, petunjuk = 0;
  const candle = new Map(), akhir = () => J.n - 1, bln = (p) => { const m = J.m0 + Math.round(p); return `${BLN[m % 12]} ${Math.floor(m / 12)}`; }, th = (i) => Math.floor((J.m0 + i) / 12), kini = () => st.p > akhir() - .01;
  const sah = (x) => !Number.isNaN(x), persenK = (x) => { const v = H.persen(x); return v >= 900 ? `${F0.format(Math.round(v / 100) + 1)}x` : pct(v, 0); }; // riwayat bulanan disimpan sampai 1%, jadi tanpa desimal. Naik 900% ke atas ditulis kelipatan
  const acuan = () => ({ 1: Math.log(1.3), 12: Math.log(2.2), kini: Math.log(8) })[st.w], ACU = [Math.log(1.3), Math.log(2.2), Math.log(8)];

  /* ---------- data ---------- */
  async function muat() {
    if (J && J.untuk === DATA.at) return true; if (janji) return janji; const at = DATA.at;
    return (janji = (async () => { const j = await kecil('waktu', 1, H.utuh); janji = null; if (!j) return !!J; J = { ...j, untuk: at, lalu: J ? st.p : undefined, lama: J ? akhir() : 0 }; ix = H.urai(j.ix, j.n); SS = H.susut(ix.l); const m = new Map([...LAIN.semua(), ...DATA.stocks].filter((s) => s.mk !== 'us').map((s) => [s.s, s])); T.clear();
      D = [...m.values()].filter((s) => j.s[s.s]).map((s) => ({ s, k: s.s, d: H.urai(j.s[s.s], j.n) })).sort((a, b) => (b.s.f.mc || 0) - (a.s.f.mc || 0) || (b.s.val || 0) - (a.s.val || 0)); st.p = J.lalu === undefined || J.lalu >= J.lama ? akhir() : Math.min(akhir(), J.lalu); return true; })());
  }

  /* ---------- layar ---------- */
  const geser = (k, n, a, b, l) => `<div class="dc-atur mc-f"><label for="mc-${k}">${n}</label><b id="mc-${k}t"></b><input type="range" id="mc-${k}" data-mcf="${k}" min="${a}" max="${b}" step="${l}" value="${st.f[k]}"></div>`;
  function layar() {
    openSheet(`<div class="mc"><div class="mc-a"><div><h2>Market Canvas</h2><small id="mc-n" aria-live="polite">Memuat data</small></div><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div>${seg('mcm', MODE, st.mode)}
      <div class="mc-g penuh"><canvas id="mc-cv" class="kunci" role="img" tabindex="0" aria-label="Semua emiten BEI, satu petak satu emiten"></canvas><button class="keping" id="mc-u" hidden>Reset zoom</button></div>
      <div class="mc-b"><div id="mc-k"></div><div id="mc-w"><div class="mc-j"><button class="ikon" id="mc-p" aria-label="Putar"></button><b id="mc-t"></b>${seg('mcw', JENDELA, st.w)}</div><canvas id="mc-x" class="kunci penuh" role="slider" tabindex="0" aria-label="Waktu"></canvas></div>
      <div id="mc-v" hidden>${geser('pe', 'PER maks.', 5, 50, 1)}${geser('roe', 'ROE min.', 0, 40, 1)}${geser('der', 'DER maks.', 0, 200, 10)}${geser('div', 'Yield min.', 0, 15, .5)}</div></div></div>`, { label: 'Market Canvas', ulang: layar });
    K?.buang(); KT?.buang(); K = KT = null; berhenti(); t0 = 0; tema = ''; pegang = new Set([...W.pos.map((x) => x.s), ...pegangRiil().map((x) => x.s)]);
    muat().then((ok) => { if (!$('#mc-cv', SB)) return; if (!ok) { $('#mc-n').textContent = ''; $('#mc-k').innerHTML = '<p class="keterangan">Data belum bisa dimuat.</p><button class="tautan" data-act="kanvas">Coba lagi</button>'; return; }
      for (const e of ['gesturestart', 'gesturechange']) $('.mc', SB).addEventListener(e, (x) => x.preventDefault()); $('#mc-x').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); K = Kanvas($('#mc-cv'), lukis); KT = Kanvas($('#mc-x'), lukisWaktu); jari(K.cv); jariWaktu(KT.cv); bagian(); K.minta(); KT.minta();
      if (!store.get('kanvas', 0)) { store.set('kanvas', 1); if (!hemat.matches && st.mode === 'petak') { st.p = 0; mulai(38); } } });
  }
  // Bagian bawah menurut tampilan
  function bagian() { const v = st.mode === 'valuasi'; $('#mc-w').hidden = v; $('#mc-v').hidden = !v; if (v) { berhenti(); ke = null; } setSeg($('[data-seg=mcm]', SB), st.mode); setSeg($('[data-seg=mcw]', SB), String(st.w)); angkaF(); kaki(); }
  const TF = { pe: (v) => (v >= 50 ? 'Semua' : `${F0.format(v)}x`), roe: (v) => (v <= 0 ? 'Semua' : `${F0.format(v)}%`), der: (v) => (v >= 200 ? 'Semua' : `${F0.format(v)}%`), div: (v) => (v <= 0 ? 'Semua' : `${F1.format(v)}%`) };
  const angkaF = () => { for (const k in TF) { const e = $('#mc-' + k), t = $(`#mc-${k}t`); if (e) { t.textContent = TF[k](st.f[k]); e.setAttribute('aria-valuetext', t.textContent); e.style.setProperty('--n', `${((e.value - e.min) / (e.max - e.min)) * 100}%`); } } };
  const saring = (s) => { const f = st.f, x = s.f; return !s.old && (f.pe >= 50 || (x.pe > 0 && x.pe <= f.pe)) && (f.roe <= 0 || x.roe >= f.roe) && (f.der >= 200 || (s.sec !== 'Keuangan' && x.der != null && x.der <= f.der)) && (f.div <= 0 || x.div >= f.div); };
  const hasilD = (d) => H.hasil(d, st.p, st.w);

  // Baris keterangan: emiten yang dipilih, atau ringkasan pasar pada waktu itu
  function kaki() {
    const e = $('#mc-k'); if (!e || !J) return; const n = $('#mc-n'), v = st.mode === 'valuasi'; n.setAttribute('aria-live', main || ke != null ? 'off' : 'polite'); $('#mc-t').textContent = bln(st.p); const pb = $('#mc-p'); if (pb.dataset.on !== String(main)) { pb.dataset.on = main; pb.innerHTML = main ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.500"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12-7.500z" fill="currentColor"/></svg>'; pb.setAttribute('aria-label', main ? 'Jeda' : 'Putar'); }
    const ada = D.filter((x) => sah(H.di(x.d, st.p))).length; n.textContent = petunjuk > performance.now() ? 'Cubit untuk zoom, geser untuk waktu' : v ? 'Fundamental terkini, warna return 1Y' : `${F0.format(ada)} emiten${kini() ? '' : ' yang masih tercatat'}, ${bln(st.p)}${st.w === 1 && kini() ? ' (MTD)' : ''}`; $('#mc-x').setAttribute('aria-valuetext', bln(st.p));
    const q = st.pilih && D.find((x) => x.k === st.pilih); if (q) return kartu(e, q, v); e.className = '';
    if (v) { const l = D.filter((x) => saring(x.s)).length; e.innerHTML = `<p><b>${F0.format(l)} emiten lolos</b><small>PBV mendatar, ROE tegak.</small></p>${l ? '<button class="pil" id="mc-l">Lihat daftar</button>' : ''}`; return; }
    const r = H.ringkas(D.map((x) => hasilD(x.d))), i = H.hasil(ix, st.p, st.w), dd = SS.dd[Math.round(st.p)]; if (!r.n || (st.w === 'kini' && kini())) { e.innerHTML = `<p><b>${st.w === 'kini' ? 'Geser waktu ke belakang' : 'Riwayat belum cukup'}</b><small>${st.w === 'kini' ? 'Return dihitung dari bulan itu sampai sekarang.' : `Butuh ${st.w} bulan data.`}</small></p>`; return; }
    const pp = (v) => `<span class="${kls(v)}">${pct(v, 0)}</span>`; e.innerHTML = `<p><b>Median ${pp(r.med)}, IHSG ${pp(H.persen(i))}</b><small>${F0.format((r.naik / r.n) * 100)}% dari ${F0.format(r.n)} emiten naik. ${st.w === 'kini' ? 'Tanpa dividen.' : dd < -.05 ? `IHSG ${pct(H.persen(dd), 0)} dari puncak.` : 'IHSG di dekat puncak.'}</small></p>`;
  }
  function kartu(e, { s, d }, v) {
    const r = hasilD(d), lalu = !kini() && !v, h = Math.exp(H.di(d, st.p)), jt = st.w === 'kini' && lalu && sah(r) ? `Rp10 juta jadi ${big(1e7 * Math.exp(r))}, tanpa dividen` : '', f = s.f; e.className = 'ada';
    e.innerHTML = `<button data-open="${s.s}"><b>${s.s}</b><span>${esc(s.n)}</span><strong>${v ? `PBV ${f.pb == null ? 'n/a' : num(f.pb) + 'x'}, ROE ${f.roe == null ? 'n/a' : pct(f.roe)}` : !sah(h) ? (st.p > d.z ? `Tidak diperdagangkan sejak ${bln(d.z)}` : `Data tersedia sejak ${bln(d.a)}`) : jt || `${lalu ? '±' : ''}${rp(lalu ? +h.toPrecision(3) : s.p)}${sah(r) && st.w !== 'kini' ? `, <span class="${kls(H.persen(r))}">${persenK(r)}</span> ${st.w === 1 ? '1M' : '1Y'}` : ''}`}</strong></button><button class="ikon" id="mc-c" aria-label="Lepas pilihan">${ICON.x}</button>`;
  }

  /* ---------- letak tujuan ---------- */
  const PAD = 4; // ruang bingkai di kiri kanan
  const lebarJ = () => { K.huruf(pxJ() / K.hu, 660); return Math.max(...D.map((x) => K.g.measureText(x.s.sec).width)) + 12; };
  const AX = 20; // tinggi angka sumbu
  const pxJ = () => Math.min(12 * K.hu, Math.max(12, K.W * .036)), tJ = () => pxJ() + 5; // huruf dan tinggi judul sektor
  function susunPetak(W, Hh) { const m = new Map(); for (const x of D) { const g = m.get(x.s.sec); if (g) g.push(x); else m.set(x.s.sec, [x]); } return H.petak([...m].sort((a, b) => b[1].length - a[1].length).map(([n, l]) => ({ n, l: l.map((x) => x.k) })), W, Hh, tJ(), 3, lebarJ()); }
  function tata(W, Hh) {
    const P = { W, H: Hh, k: 1, sumbu: null }, o = new Map(); const kunci = `${st.mode}|${W}|${Hh}|${K.hu}`;
    if (st.mode === 'petak') { if (!B || B.kunci !== kunci) B = { kunci, ...susunPetak(W, Hh) }; P.s = B.c; P.kepala = B.j; P.samping = B.samping; for (const x of D) { const q = B.o.get(x.k); o.set(x.k, [q[0], q[1], hasilD(x.d), sah(H.di(x.d, st.p)) ? 1 : -1]); } }
    else if (st.mode === 'return') { const r = D.map((x) => hasilD(x.d)), t = H.tumpuk(r, st.w, W, Hh - AX - 10, sejajar); for (const q of t.o) if (q) q[1] += 10; sejajar = t.k; P.s = t.c; P.sumbu = 'r'; D.forEach((x, i) => { const q = t.o[i]; o.set(x.k, q ? [q[0], q[1], r[i], 1] : [W / 2, Hh, NaN, 0]); }); B = null; }
    else if (st.mode === 'risiko') { P.s = Math.max(5, W / 62); P.k = .62; P.sumbu = 'v'; const s = H.SUMBU[12]; for (const x of D) { const v = H.vol(x.d, st.p), r = H.hasil(x.d, st.p, 12); if (Number.isNaN(v) || Number.isNaN(r) || v < .004) { o.set(x.k, [30, Hh / 2, NaN, 0]); continue; } o.set(x.k, [30 + H.nisbah(v, 0, 1.6) * (W - 40), 6 + (1 - H.nisbah(r, s.a, s.b)) * (Hh - AX - 12), r, 1]); } B = null; }
    else { P.s = Math.max(6, W / 56); P.k = .62; P.sumbu = 'f'; lolos = 0; for (const x of D) { const f = x.s.f, a = f.pb > 0 && f.roe != null, ok = saring(x.s); if (!a) { o.set(x.k, [30, Hh / 2, NaN, 0]); continue; } o.set(x.k, [30 + H.nisbah(Math.log(f.pb), Math.log(.15), Math.log(20)) * (W - 40), 6 + (1 - H.nisbah(f.roe, -30, 50)) * (Hh - AX - 12), (x.s.y ?? 0) > -99 && x.s.y != null ? (Math.log(1 + x.s.y / 100) / ACU[1]) * acuan() : NaN, ok ? 1 : .1]); } B = null; }
    P.o = o; return P;
  }

  /* ---------- gambar ---------- */
  function warnai() { const c = getComputedStyle(K.cv), v = (k) => c.getPropertyValue('--' + k).trim(), rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, w = ['p-2', 'p-1', 'p0', 'p1', 'p2'].map((k) => rgb(v(k))), A = [-1, -.32, 0, .32, 1]; LUT = Array.from({ length: 81 }, (_, i) => { const x = i / 40 - 1; let j = 0; while (j < 3 && x > A[j + 1]) j++; const f = (x - A[j]) / (A[j + 1] - A[j]), q = w[j].map((a, z) => Math.round(a + (w[j + 1][z] - a) * f)), L = (q[0] * 299 + q[1] * 587 + q[2] * 114) / 1000; return [`rgb(${q})`, L > 140 ? '#0B1715' : '#FFFFFF']; }); }
  const lut = (r, a = acuan()) => LUT[Math.round((Math.max(-1, Math.min(1, r / a)) + 1) * 40)];
  // Ukuran layar berubah (HP diputar): petak yang tadi di tengah tetap di tengah
  function ukur(P, W, Hh, zM) {
    K.langsung = true; tuju = null; vx = vy = 0; if (cam.z <= 1.01) { cam = { z: 1, x: 0, y: 0 }; return; } let k = null, m = 1e9; for (const [n, a] of T) { const q = P.o.get(n), j = Math.hypot(a.X - C.W / 2, a.Y - C.H / 2); if (q && q[3] && j < m) { m = j; k = q; } }
    const s = (C.P.s / P.s) ** (1 / P.k), z = Math.max(1, Math.min(zM, cam.z * (Number.isFinite(s) ? s : 1))); cam = k ? H.jepit({ z, x: W / 2 - (k[0] + PAD) * z, y: Hh / 2 - k[1] * z }, W, Hh, zM) : { z: 1, x: 0, y: 0 };
  }
  function lukis({ g, W, H: Hh, w, hu, garis, huruf }) {
    if (!J) return; if (tema !== w.ink) { tema = w.ink; warnai(); } const now = performance.now(), dt = t0 ? Math.min(.05, (now - t0) / 1000) : .016; t0 = now; let lagi = false;
    if (main) { st.p = Math.min(akhir(), st.p + dt * tMain); if (st.p >= akhir()) { berhenti(); if (tMain > 20) petunjuk = now + 7e3; kaki(); } else lagi = true; } else if (ke != null) { const q = 1 - Math.exp(-dt / .11); st.p += (ke - st.p) * (hemat.matches ? 1 : q); if (Math.abs(ke - st.p) < .2) { st.p = ke; ke = null; } else lagi = true; }
    if (lagi || main) { KT?.minta(); if (now - kabar > 90) { kabar = now; ditulis = st.p; kaki(); } } else if (ditulis !== st.p) { ditulis = st.p; KT?.minta(); kaki(); }
    const P = tata(W - 2 * PAD, Hh), zM = Math.max(8, (Math.min(W, Hh) * .92) / P.s); if (C && (C.W !== W || C.H !== Hh)) ukur(P, W, Hh, zM); C = { W, H: Hh, zM, P };
    if (tuju) { const q = hemat.matches ? 1 : 1 - Math.exp(-dt / .11), l = (a, b) => a + (b - a) * q, z = Math.exp(l(Math.log(cam.z), Math.log(tuju.z))), f = Math.abs(tuju.z - cam.z) < 1e-3 ? q : (z - cam.z) / (tuju.z - cam.z); cam = { z, x: cam.x + (tuju.x - cam.x) * f, y: cam.y + (tuju.y - cam.y) * f }; if (Math.abs(z / tuju.z - 1) < .002 && Math.abs(cam.x - tuju.x) + Math.abs(cam.y - tuju.y) < .6) { cam = tuju; tuju = null; } lagi = true; }
    else if (vx || vy) { const n = H.jepit({ z: cam.z, x: cam.x + vx * dt, y: cam.y + vy * dt }, W, Hh, zM), k = Math.exp(-dt / .28); vx = n.x === cam.x ? 0 : vx * k; vy = n.y === cam.y ? 0 : vy * k; cam = n; if (Math.hypot(vx, vy) < 12) vx = vy = 0; lagi = true; }
    const { z } = cam, X = (x) => (x + PAD) * z + cam.x, Y = (y) => y * z + cam.y, ch = tempo ? .34 : .5, s1 = P.s * z ** P.k; sumbu(g, W, W - 2 * PAD, Hh, w, hu, garis, huruf, P, X, Y);
    // letak dan warna mengejar tujuannya; satu petak tetap satu emiten
    const L = []; for (const x of D) { const q = P.o.get(x.k); let a = T.get(x.k); const s = P.s; if (!a) T.set(x.k, (a = { x: q[0], y: q[1], s, u: 0, v: 0, q: 0, r: sah(q[2]) ? q[2] / acuan() : 0, al: 0, d: x }));
      if (hemat.matches || K.langsung) { a.x = q[0]; a.y = q[1]; a.s = s; a.u = a.v = a.q = 0; } else { if (q[3] !== 0) for (const [m, n, k, e] of [['x', 'u', q[0], .02], ['y', 'v', q[1], .02], ['s', 'q', s, .005]]) if (a[m] !== k || a[n]) { if (a.al < .02) { a[m] = k; a[n] = 0; continue; } [a[m], a[n]] = H.pegas(a[m], a[n], k, ch, dt); if (Math.abs(a[m] - k) < e && Math.abs(a[n]) < 1) { a[m] = k; a[n] = 0; } else lagi = true; } }
      const c = sah(q[2]) ? q[2] / acuan() : 0, qa = 1 - Math.exp(-dt / .09), al = q[3] < 0 ? .16 : q[3]; if (a.r !== c) { a.r += (c - a.r) * (main || hemat.matches ? 1 : qa); if (Math.abs(a.r - c) < .01) a.r = c; else lagi = true; } if (a.al !== al) { a.al += (al - a.al) * (hemat.matches ? 1 : qa); if (Math.abs(a.al - al) < .01) a.al = al; else lagi = true; }
      a.na = !sah(q[2]) || q[3] < 0; a.X = X(a.x); a.Y = Y(a.y); a.S = a.s * z ** P.k; if (a.al > .01 && a.X + a.S / 2 > 0 && a.X - a.S / 2 < W && a.Y + a.S / 2 > 0 && a.Y - a.S / 2 < Hh) L.push(a); }
    if (P.k < 1) L.sort((p, q) => p.al - q.al); g.textBaseline = 'middle'; const sela = Math.min(3, Math.max(.7, s1 * .07)); let pil = null, besar = 0;
    for (const a of L) { if (a.d.k === st.pilih) { pil = a; continue; } if (a.S > 170) besar++; petak(g, a, w, sela, W, Hh, garis); }
    for (const a of L) if (pegang.has(a.d.k) && a !== pil) bingkai(g, a, w.ink, 1.6); if (pil) { petak(g, pil, w, sela, W, Hh, garis); bingkai(g, pil, w.ink, 2.6); } g.globalAlpha = 1;
    if (P.kepala) judul(g, P, W, Hh, w, huruf, X, Y, z); const u = $('#mc-u'); if (u && u.hidden !== z < 1.02) u.hidden = z < 1.02; K.langsung = false; if (tempo && now > tempo) tempo = 0; if (lagi || tempo) K.minta(); else t0 = 0;
  }
  const kotakB = (g, x, y, s, r) => { g.beginPath(); if (r > .8 && g.roundRect) g.roundRect(x, y, s, s, r); else g.rect(x, y, s, s); };
  const bingkai = (g, a, warna, t) => { const s = Math.max(a.S, 9) + t; g.globalAlpha = Math.min(1, a.al + .2); g.strokeStyle = warna; g.lineWidth = t; kotakB(g, a.X - s / 2, a.Y - s / 2, s, Math.min(10, s * .1)); g.stroke(); };
  function petak(g, a, w, sela, W, Hh, garis) {
    const s = a.S - sela, x = a.X - s / 2, y = a.Y - s / 2, [c, t] = lut(a.r, 1), k = a.d.k; g.globalAlpha = a.al; g.fillStyle = a.na ? w.garis : c; const r = Math.min(12, s * .1); if (s < 14) g.fillRect(x, y, s, s); else { kotakB(g, x, y, s, r); g.fill(); } if (s < 34 || a.al < .3) return;
    const f = (p, b) => { g.font = `${b} ${p}px ${FONT}`; }, teks = a.na ? w.redup : t, rr = hasilD(a.d.d); g.fillStyle = teks; g.textAlign = 'center';
    if (s < 104) { const p = Math.max(12, Math.min(20, s * .29)); f(p, 720); if (s < 54 || !sah(rr) || st.mode === 'valuasi') { g.fillText(k, a.X, a.Y + .5); return; } g.fillText(k, a.X, a.Y - p * .55); f(Math.max(12, p * .74), 560); g.fillText(persenK(rr), a.X, a.Y + p * .72); return; }
    // cukup besar: grafik di dalam petaknya sendiri. Dari 170 px dasarnya berganti ke warna layar supaya grafik terbaca
    const b = Math.max(0, Math.min(1, (s - 150) / 60)); if (b) { g.globalAlpha = a.al * b; g.fillStyle = w.bidang; kotakB(g, x, y, s, r); g.fill(); g.strokeStyle = w['garis-sd'] || w.garis; g.lineWidth = 1; g.stroke(); g.globalAlpha = a.al; }
    const ink = b > .5 ? w.ink : teks, m = Math.min(16, s * .09), p = Math.min(24, s * (s < 170 ? .125 : .13)); g.textAlign = 'left'; g.fillStyle = ink; f(p, 740); g.fillText(k, x + m, y + m + p * .5); const naik = rr >= 0; if (sah(rr)) { g.textAlign = 'right'; f(Math.max(12, p * .7), 640); g.fillStyle = b > .5 ? (Math.abs(rr) < 5e-4 ? w.redup : naik ? w.naik : w.turun) : ink; g.fillText(persenK(rr), x + s - m, y + m + p * .5); }
    let atas = y + m + p * 1.35; if (s > 210) { g.textAlign = 'left'; g.fillStyle = w.redup; f(12.5, 540); g.save(); g.beginPath(); g.rect(x + m, y, s - 2 * m, s); g.clip(); g.fillText(a.d.s.n, x + m, atas + 5); g.restore(); atas += 18; }
    const kaki = s > 210 ? 20 : 0, G = { x: x + m, y: atas, w: s - 2 * m, h: y + s - m - kaki - atas }; if (G.h < 20) return; if (s > 240 && kini() && st.mode !== 'valuasi' ? lilin(g, a, G, w, f) : false) return; jejak(g, a, G, w, f, ink, b > .5, kaki);
  }
  // Harga bulanan sejak tercatat (skala log). Yang sesudah waktu terpilih digambar redup
  function jejak(g, a, G, w, f, ink, terang, kaki) {
    const { a: aw, z: ak, l } = a.d.d, m = terang ? aw : Math.max(aw, Math.floor(st.p) - 60), sp = terang ? ak : Math.min(ak, Math.max(m + 2, Math.round(st.p))); if (sp - m < 2) return; let lo = 1e9, hi = -1e9; for (let i = m; i <= sp; i++) { if (l[i] < lo) lo = l[i]; if (l[i] > hi) hi = l[i]; } const X = (i) => G.x + ((i - m) / (sp - m)) * G.w, Y = (v) => G.y + G.h - ((v - lo) / (hi - lo || 1)) * G.h, t = Math.max(m, Math.min(sp, Math.round(st.p)));
    const garisnya = (p, q, c, tb) => { if (q <= p) return; g.strokeStyle = c; g.lineWidth = tb; g.lineJoin = 'round'; g.beginPath(); for (let i = p; i <= q; i++) i === p ? g.moveTo(X(i), Y(l[i])) : g.lineTo(X(i), Y(l[i])); g.stroke(); }; const al = g.globalAlpha; if (terang) { g.globalAlpha = al * .3; garisnya(t, sp, ink, 1.6); g.globalAlpha = al; } garisnya(m, t, ink, 2); if (terang && t < sp && st.p >= aw && st.p <= ak) { g.fillStyle = ink; g.beginPath(); g.arc(X(t), Y(l[t]), 4, 0, 7); g.fill(); }
    if (kaki) { f(12, 540); g.fillStyle = w.redup; g.textAlign = 'left'; g.fillText(`${bln(m)}, bulanan, log`, G.x, G.y + G.h + 14); }
  }
  // Candle harian 60 hari terakhir. false: belum ada, jadi garis bulanan yang digambar
  function lilin(g, a, G, w, f) {
    const k = a.d.k, h = candle.get(k); if (h === undefined) { if (tuju || Math.abs(a.X - C.W / 2) > a.S * .6 || Math.abs(a.Y - C.H / 2) > a.S * .6) return false; candle.set(k, null); loadHist(k).then((d) => { candle.set(k, d && Array.isArray(d.c) && d.c.length > 5 ? { d, t: performance.now() } : 0); K?.minta(); }, () => candle.set(k, 0)); return false; } if (!h) return false;
    const { d } = h, n = d.c.length, m = Math.max(0, n - 60), N = n - m, lb = G.w / N; let lo = 1e15, hi = 0; for (let i = m; i < n; i++) { if (d.l[i] < lo) lo = d.l[i]; if (d.h[i] > hi) hi = d.h[i]; } const Y = (v) => G.y + G.h - ((v - lo) / (hi - lo || 1)) * G.h, u = hemat.matches ? 1 : Math.min(1, (performance.now() - h.t) / 420), al = g.globalAlpha; if (u < 1) setTimeout(() => K?.minta(), 0);
    for (let i = m; i < n; i++) { const x = G.x + (i - m + .5) * lb, o = d.o[i], c = d.c[i], e = Math.max(0, Math.min(1, u * 2 - (i - m) / N)); if (!e) continue; g.globalAlpha = al * e; g.fillStyle = c >= o ? w.naik : w.turun; g.fillRect(Math.round(x) - .5, Y(d.h[i]), 1, Math.max(1, Y(d.l[i]) - Y(d.h[i]))); const y1 = Y(Math.max(o, c)), y2 = Y(Math.min(o, c)); g.fillRect(x - lb * .33, y1, Math.max(1.5, lb * .66), Math.max(1.2, y2 - y1)); } g.globalAlpha = al;
    f(12, 540); g.fillStyle = w.redup; g.textAlign = 'left'; g.fillText('Daily, 60 hari', G.x, G.y + G.h + 14); return true;
  }
  function judul(g, { kepala: l, samping }, W, Hh, w, huruf, X, Y, z) { if (samping && z > 1.15) return; huruf(pxJ() / K.hu, 660); const h = tJ(); for (const s of l) { const y = Y(s.y), x = Math.max(0, X(0)); if (y < -h * z || y > Hh) continue; const r = D.filter((q) => q.s.sec === s.n).map((q) => hasilD(q.d)).filter(sah), m = r.length > 2 ? H.median(r) : NaN, ty = samping ? Y(s.y) + Math.min(9, (h * z) / 2) : Y(s.y + h) - Math.min(9, (h * z) / 2); g.fillStyle = w.ink; g.textAlign = 'left'; g.fillText(s.n, Math.max(samping ? 0 : 6, x + 1), ty); if (samping) { if (z < 1.02 && s.t > 2 * h && sah(m) && !(st.w === 'kini' && kini())) { g.fillStyle = Math.abs(m) < 5e-4 ? w.redup : m > 0 ? w.naik : w.turun; g.fillText(persenK(m), x + 1, ty + h - 1); } continue; } if (sah(m) && !(st.w === 'kini' && kini())) { g.textAlign = 'right'; g.fillStyle = Math.abs(m) < 5e-4 ? w.redup : m > 0 ? w.naik : w.turun; g.fillText(persenK(m), W - 6, ty); } } }
  function sumbu(g, W, WP, Hh, w, hu, garis, huruf, P, X, Y) {
    if (!P.sumbu) return; huruf(12); g.textBaseline = 'middle'; const y1 = Hh - AX, tulis = (t, x, y, a = 'center') => { g.textAlign = a; g.fillStyle = w.redup; g.fillText(t, x, y); }, KP = (v) => (v >= 900 ? `${v / 100 + 1}x` : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`);
    if (P.sumbu === 'r') { const s = H.SUMBU[st.w]; for (const v of s.t) { const x = X(H.nisbah(Math.log(1 + v / 100), s.a, s.b) * WP); garis(Math.round(x) + .5, 0, Math.round(x) + .5, y1, v ? w.garis : w.redup, 1, v ? [] : [4, 4]); if (x > 16 && x < W - 16) tulis(KP(v), x, Hh - 8); } return; }
    if (P.sumbu === 'v') { const s = H.SUMBU[12]; for (const v of [25, 50, 100, 150]) { const x = X(30 + H.nisbah(v / 100, 0, 1.6) * (WP - 40)); garis(Math.round(x) + .5, 0, Math.round(x) + .5, y1, w.garis); if (x > 60 && x < W - 16) tulis(`${v}%`, x, Hh - 8); } for (const v of s.t) { const y = Y(6 + (1 - H.nisbah(Math.log(1 + v / 100), s.a, s.b)) * (Hh - AX - 12)); garis(0, Math.round(y) + .5, W, Math.round(y) + .5, v ? w.garis : w.redup, 1, v ? [] : [4, 4]); if (y > 8 && y < y1 - 6) tulis(KP(v), 4, y - 8, 'left'); } tulis('Volatilitas', 4, Hh - 8, 'left'); return; }
    for (const v of [.5, 1, 2, 5, 10]) { const x = X(30 + H.nisbah(Math.log(v), Math.log(.15), Math.log(20)) * (WP - 40)); garis(Math.round(x) + .5, 0, Math.round(x) + .5, y1, w.garis); if (x > 40 && x < W - 12) tulis(`${num(v).replace(',00', '').replace('0,50', '0,5')}x`, x, Hh - 8); } for (const v of [-20, 0, 20, 40]) { const y = Y(6 + (1 - H.nisbah(v, -30, 50)) * (Hh - AX - 12)); garis(0, Math.round(y) + .5, W, Math.round(y) + .5, v ? w.garis : w.redup, 1, v ? [] : [4, 4]); if (y > 8 && y < y1 - 6) tulis(`${v < 0 ? '−' : ''}${Math.abs(v)}%`, 4, y - 8, 'left'); } tulis('PBV', 4, Hh - 8, 'left');
  }

  /* ---------- waktu ---------- */
  const TX = 20, xw = (W, i) => TX + (i / akhir()) * (W - 2 * TX);
  function lukisWaktu({ g, W, H: Hh, w, garis, huruf }) {
    if (!J) return; const l = ix.l, n = J.n, y1 = Hh - 18; let lo = 1e9, hi = -1e9; for (const v of l) { if (v < lo) lo = v; if (v > hi) hi = v; } const X = (i) => xw(W, i), Y = (v) => y1 - 3 - ((v - lo) / (hi - lo)) * (y1 - 18), px = X(st.p); huruf(12, 560); g.textBaseline = 'middle';
    for (const [a, b, , d] of SS.e) { g.fillStyle = w.turun; g.globalAlpha = .13; g.fillRect(X(a), 0, X(b) - X(a), y1); g.globalAlpha = 1; } // dari puncak sampai dasar
    g.beginPath(); for (let i = 0; i < n; i++) i ? g.lineTo(X(i), Y(l[i])) : g.moveTo(X(i), Y(l[i])); g.strokeStyle = w.redup; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke(); g.save(); g.beginPath(); g.rect(0, 0, px, y1); g.clip(); g.beginPath(); for (let i = 0; i < n; i++) i ? g.lineTo(X(i), Y(l[i])) : g.moveTo(X(i), Y(l[i])); g.strokeStyle = w.ink; g.lineWidth = 2; g.stroke(); g.lineTo(X(n - 1), y1); g.lineTo(X(0), y1); g.globalAlpha = .1; g.fillStyle = w.ink; g.fill(); g.restore();
    garis(TX, y1 + .5, W - TX, y1 + .5, w.garis); g.fillStyle = w.redup; g.textAlign = 'center'; for (let i = 0; i < n; i++) if ((J.m0 + i) % 60 === 0 && i < n - 8) g.fillText(th(i), Math.max(TX + 12, X(i)), Hh - 7);
    for (const [a, b, , d] of SS.e) { const t = pct(d, 0), x = (X(a) + X(b)) / 2, lt = g.measureText(t).width; if (Math.abs(Math.min(W - lt / 2 - 3, x) - px) < lt / 2 + 5) continue; g.fillStyle = w.turun; g.textAlign = 'center'; g.fillText(t, Math.min(W - lt / 2 - 3, Math.max(lt / 2 + 3, x)), 8); }
    g.fillStyle = w.ink; g.fillRect(px - 1, 0, 2, y1); g.beginPath(); g.arc(px, Y(H.di(ix, st.p)), 6, 0, 7); g.fillStyle = w.matahari; g.fill(); g.strokeStyle = w.ink; g.lineWidth = 2; g.stroke(); KT.cv.setAttribute('aria-valuenow', Math.round(st.p)); KT.cv.setAttribute('aria-valuemin', 0); KT.cv.setAttribute('aria-valuemax', akhir());
  }
  const keWaktu = (p) => { berhenti(); ke = Math.max(0, Math.min(akhir(), p)); K?.minta(); };
  function mulai(laju) { ke = null; tMain = laju || 11; const awal = st.w === 'kini' ? 0 : st.w; if (st.p >= akhir() - .5) st.p = awal; main = true; K.minta(); kaki(); }
  function berhenti() { if (main) { main = false; ke = Math.round(st.p); K?.minta(); } }
  function jariWaktu(cv) { let on = false; const di = (e) => { const r = cv.getBoundingClientRect(), i = Math.round(((e.clientX - r.left - TX) / (r.width - 2 * TX)) * akhir()), q = Math.max(0, Math.min(akhir(), i)); if (ke !== q) { ke = q; K.minta(); if (Math.abs(q % 12) === 0) buzz(3); } }; cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', (e) => { if (e.button) return; berhenti(); on = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} di(e); }); cv.addEventListener('pointermove', (e) => on && di(e)); for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { on = false; });
    cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -12, PageUp: 12, Home: -1e4, End: 1e4 }[e.key]; if (!d) return; e.preventDefault(); keWaktu(Math.round(ke ?? st.p) + d); }); }

  /* ---------- jari: dua jari memperbesar, satu jari menggeser bidang atau (sebelum diperbesar) waktu, ketuk memilih lalu mendekat ---------- */
  function terbang(k) { const q = C && C.P.o.get(k); if (!q || !q[3]) return; const P = C.P, z = Math.min(C.zM, P.k === 1 ? C.zM * .98 : 12); tuju = H.jepit({ z, x: C.W / 2 - (q[0] + PAD) * z, y: C.H / 2 - q[1] * z }, C.W, C.H, C.zM); vx = vy = 0; K.minta(); }
  const utuhkan = () => { tuju = { z: 1, x: 0, y: 0 }; vx = vy = 0; K?.minta(); };
  const pilih = (k) => { st.pilih = k; buzz(5); kaki(); K.minta(); };
  function jari(cv) {
    const R = new Map(); let a = null, ger = false, t = 0, ketuk = null, lama = null, lj = Laju(), ly = Laju(); const pusat = () => { const q = [...R.values()], x = q.reduce((s, p) => s + p[0], 0) / q.length, y = q.reduce((s, p) => s + p[1], 0) / q.length; return [x, y, q.length > 1 ? Math.max(24, Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1])) : 0]; }, jangkar = () => { const [x, y, d] = pusat(); a = { x, y, d, K: { ...cam }, p: ke ?? st.p }; }, di = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; if (e.isPrimary) R.clear(); tuju = null; vx = vy = 0; ketuk = null; if (!R.size) { ger = false; t = e.timeStamp; } else ger = true; R.set(e.pointerId, di(e)); try { cv.setPointerCapture(e.pointerId); } catch (x) {} lj = Laju(); ly = Laju(); jangkar(); });
    cv.addEventListener('pointermove', (e) => { if (!R.has(e.pointerId) || !C) return; R.set(e.pointerId, di(e)); const [x, y, d] = pusat(); if (!ger && Math.hypot(x - a.x, y - a.y) < 8) return; ger = true; lj.catat(e.timeStamp, x); ly.catat(e.timeStamp, y);
      if (!d && a.K.z <= 1.01) { if (st.mode === 'valuasi') return; berhenti(); const q = Math.max(0, Math.min(akhir(), Math.round(a.p + ((x - a.x) / C.W) * 150))); if (q !== ke) { ke = q; K.minta(); } return; }
      const z = a.d && d ? (a.K.z * d) / a.d : a.K.z, n = H.zoomDi(a.K, z, a.x, a.y, C.W, C.H, C.zM); cam = H.jepit({ z: n.z, x: a.x - ((a.x - a.K.x) * n.z) / a.K.z + x - a.x, y: a.y - ((a.y - a.K.y) * n.z) / a.K.z + y - a.y }, C.W, C.H, C.zM); K.minta(); });
    const lepas = (e) => { if (!R.has(e.pointerId)) return; const n = R.size; R.delete(e.pointerId); if (R.size) return jangkar(); if (e.type === 'pointerup' && !ger && e.timeStamp - t < 450) { ketuk = di(e); return; } if (ger && n === 1 && cam.z > 1.01 && !hemat.matches && e.type === 'pointerup') { vx = lj.v(e.timeStamp); vy = ly.v(e.timeStamp); K.minta(); } }; for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, lepas);
    cv.addEventListener('click', () => { if (!ketuk || !C) return; const [x, y] = ketuk; ketuk = null; let q = null, m = 24; for (const b of T.values()) { if (b.al < .3 && !(st.mode === 'petak' && b.al > .1)) continue; const j = Math.max(Math.abs(b.X - x), Math.abs(b.Y - y)) - b.S / 2; if (j < m) { m = j; q = b; } } const now = performance.now(), dua = lama && now - lama.t < 320 && Math.hypot(x - lama.x, y - lama.y) < 26; lama = { t: now, x, y };
      if (!q) { if (dua) cam.z > 3 ? utuhkan() : ((tuju = H.zoomDi(cam, cam.z * 4, x, y, C.W, C.H, C.zM)), K.minta()); else if (st.pilih) pilih(null); return; } if (q.d.k !== st.pilih) return pilih(q.d.k); if (q.S > 200) return openStock(q.d.k); terbang(q.d.k); });
    cv.addEventListener('wheel', (e) => { if (!C) return; e.preventDefault(); const [x, y] = di(e); tuju = null; cam = H.zoomDi(cam, cam.z * Math.exp(-e.deltaY * .0022), x, y, C.W, C.H, C.zM); K.minta(); }, { passive: false });
    cv.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cam.z > 1.01) { e.stopPropagation(); return utuhkan(); } if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); keWaktu(Math.round(ke ?? st.p) + (e.key === 'ArrowLeft' ? -1 : 1)); });
  }

  function mode(m) { if (st.mode === m) return; st.mode = m; tempo = performance.now() + 900; if (cam.z > 1.01) { cam = { z: 1, x: 0, y: 0 }; tuju = null; } if (m === 'risiko' && st.w !== 12) st.w = 12; if (m === 'valuasi') { st.pilih = null; if (!kini()) { berhenti(); st.p = akhir(); } } bagian(); K?.minta(); KT?.minta(); }
  // "Sejak" di bulan terakhir tidak punya jarak, jadi waktunya mundur lima tahun
  function jendela(v) { st.w = v === 'kini' ? 'kini' : +v; tempo = performance.now() + 900; if (st.mode === 'risiko' && st.w !== 12) st.mode = 'return'; if (st.w === 'kini' && st.p > akhir() - 12) keWaktu(akhir() - 60); bagian(); K?.minta(); }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b || !SB.contains(b) || !b.closest('.mc')) return; const n = b.parentNode.dataset?.seg; if (n === 'mcm') { mode(b.dataset.v); buzz(5); } else if (n === 'mcw') { jendela(b.dataset.v); buzz(5); } else if (b.id === 'mc-p') { main ? berhenti() : mulai(); kaki(); buzz(5); } else if (b.id === 'mc-u') utuhkan(); else if (b.id === 'mc-c') pilih(null); else if (b.id === 'mc-l') DINDING.layar({ n: 'Market Canvas', l: D.filter((x) => saring(x.s)).map((x) => x.k) }); });
  document.addEventListener('input', (e) => { const k = e.target.dataset?.mcf; if (!k) return; st.f[k] = +e.target.value; st.pilih = null; angkaF(); kaki(); K?.minta(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#mc-cv')) { K?.minta(); KT?.minta(); } }); // iOS bisa membuang isi kanvas saat aplikasi di latar
  ACT.kanvas = () => layar();
  return { layar, uji: { st, T, cam: () => cam, terbang, D: () => D } };
})();
