/* Grafik Pintar: satu kanvas untuk bukit harga, lilin harian, lantai dan atap, area beli, batas rugi, dan target. */
'use strict';
const FONT = 'Mona, system-ui, sans-serif';
const TGL = [{ month: 'short', year: 'numeric' }, { day: 'numeric', month: 'short' }].map((x) => new Intl.DateTimeFormat('id-ID', { ...x, timeZone: 'UTC' }));
function Grafik(cv, o = {}) {
  const g = cv.getContext('2d'), jari = new Map(), laju = Laju(), p = new Pegas(0);
  const S = { d: null, a: 0, b: 1, lane: 102, plan: null, layer: { rencana: true, lantai: true, lilin: false, rata: false, ramai: false }, pan: false, baik: false, titik: -1 };
  let W = 0, H = 0, hu = 1,  raf = 0, jl = 0, tl = 0, tn = 0, awal = null, turun = 0, ketuk = 0, sk = null, warna = {}, tahan = 0, baca = false;
  const n = () => S.d.c.length, tepi = 10, L = () => W - S.lane - tepi, min = 15;
  const minta = () => { raf ||= requestAnimationFrame(() => { raf = 0; if (cv.isConnected) lukis(); }); };
  const cat = () => { const c = getComputedStyle(cv); hu = Math.min(1.3, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16); S.lane = 102 * hu; /* tulisan kanvas ikut Ukuran tampilan */ for (const k of ['ink-langit', 'langit', 'langit2', 'matahari', 'di-matahari', 'm1', 'm3', 'h1', 'h2', 'batu1', 'batu2', 'naik', 'turun', 'air', 'dasar']) warna[k] = c.getPropertyValue('--' + k).trim(); };
  const ukur = () => { const k = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); } H = S.tinggi ?? H; g.setTransform(k, 0, 0, k, 0, 0); };
  /* ---- kamera ---- */
  const atur = (a, s, lunak) => { const N = n() - 1; s = Math.max(Math.min(min, N), Math.min(N, s)); const hi = N - s; S.a = lunak && (a < 0 || a > hi) ? (a < 0 ? karet(a, s) : hi + karet(a - hi, s)) : Math.max(0, Math.min(hi, a)); S.b = S.a + s; minta(); };
  const stop = () => { cancelAnimationFrame(jl); clearTimeout(tn); S.tuju = null; p.henti(); };
  const luncur = (dari, ke, s0, s1, v) => { stop(); if (hemat.matches) return selesai(ke, s1); p.x0 = 0; p.jalan = false; S.tuju = s1; const d = ke - dari || .001; p.menuju(1, { v: (v || 0) / d, resp: .42 }); const T = p.lama(.002) * 1000, t0 = p.t0;
    const f = () => { const t = performance.now() - t0, x = t >= T ? 1 : p.kini()[0]; atur(dari + d * x, s0 + (s1 - s0) * x, true); if (t < T) jl = requestAnimationFrame(f); else { p.henti(); selesai(ke, s1); } }; f(); };
  const selesai = (a, s) => { S.tuju = null; atur(a, s); o.rentang?.(S.b - S.a); };
  const pusat = () => { const q = [...jari.values()]; return q.length > 1 ? [(q[0] + q[1]) / 2, Math.max(24, Math.abs(q[0] - q[1]))] : [q[0], 0]; };
  const jangkar = () => { const [x, d] = pusat(); awal = { x, d, a: S.a, s: S.b - S.a }; };
  const cari = (x) => { const i = Math.round(S.a + ((x - tepi) / L()) * (S.b - S.a)); return Math.max(0, Math.min(n() - 1, Math.max(Math.ceil(S.a), Math.min(Math.floor(S.b), i)))); };
  const lihat = (x) => { const i = cari(x); if (i !== S.titik) { S.titik = i; o.baca?.(i, S); minta(); } };
  const lupakan = () => { clearTimeout(tahan); if (S.titik >= 0) { S.titik = -1; o.baca?.(-1, S); minta(); } baca = false; };
  cv.style.touchAction = 'pan-y'; for (const e of ['gesturestart', 'gesturechange']) cv.addEventListener(e, (x) => x.preventDefault());
  cv.addEventListener('pointerdown', (e) => { if (!S.d) return; stop(); turun = jari.size ? -1e9 : e.timeStamp; jari.set(e.pointerId, e.offsetX); try { cv.setPointerCapture(e.pointerId); } catch (x) {} jangkar(); if (jari.size > 1) { lupakan(); return; } const x = e.offsetX; clearTimeout(tahan); tahan = setTimeout(() => { if (jari.size === 1) { baca = true; lihat(x); } }, S.pan ? 260 : 90); });
  cv.addEventListener('pointermove', (e) => { if (!jari.has(e.pointerId)) { if (e.pointerType === 'mouse' && S.d) lihat(e.offsetX); return; } jari.set(e.pointerId, e.offsetX); const [x, d] = pusat();
    if (!d) { if (baca) return lihat(x); if (!S.pan) { if (Math.abs(x - awal.x) > 5) { baca = true; lihat(x); } return; } if (Math.abs(x - awal.x) > 6) clearTimeout(tahan); }
    const N = n() - 1, s2 = Math.max(Math.min(min, N), Math.min(N, d ? (awal.s * awal.d) / d : awal.s)), t = awal.a + ((awal.x - tepi) / L()) * awal.s; if (!d) laju.catat(e.timeStamp, x); atur(t - ((x - tepi) / L()) * s2, s2, true); });
  const up = (e) => { if (!jari.delete(e.pointerId)) return; const dulu = baca; if (!jari.size) lupakan(); if (jari.size) return jangkar(); const s = S.b - S.a, N = n() - 1, hi = N - s, jepit = (x, m) => Math.max(0, Math.min(m, x)), v = S.pan && !dulu ? (-laju.v(e.timeStamp) / L()) * s : 0;
    if (e.type === 'pointerup' && Math.abs(e.offsetX - awal.x) < 8 && e.timeStamp - turun < 250) { if (e.timeStamp - ketuk < 350) { ketuk = 0; return tampil(s > 75 || s < 55 ? 66 : N); } ketuk = e.timeStamp; }
    if (dulu && !v) return; luncur(S.a, jepit(proyeksi(S.a, v, .992), hi), s, s, v); };
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, up); cv.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !jari.size && lupakan());
  const tampil = (s) => { const N = n() - 1; s = Math.min(N, s - 1); luncur(S.a, N - s, S.b - S.a, s); };
  /* ---- lukis ---- */
  function skala() { // rentang tegak: bagian yang tampak, ditambah rencana, minimal 15% dari harga supaya gerak kecil tidak tampak besar
    const { h, l, c } = S.d, i0 = Math.max(0, Math.floor(S.a)), i1 = Math.min(n() - 1, Math.ceil(S.b)); let lo = Infinity, hi = -Infinity; for (let i = i0; i <= i1; i++) { if (l[i] < lo) lo = l[i]; if (h[i] > hi) hi = h[i]; }
    const now = c[n() - 1], P = S.plan; lo = Math.min(lo, now); hi = Math.max(hi, now); if (P && S.layer.rencana) { lo = Math.min(lo, P.cut); hi = Math.max(hi, P.t1); }
    if (S.beli) { lo = Math.min(lo, S.beli); hi = Math.max(hi, S.beli); } const mid = (lo + hi) / 2, half = Math.max((hi - lo) / 2, mid * .075) * 1.08; const t = [mid - half, mid + half];
    const q = laju60(); if (!sk || q === 1) sk = t; else { sk = [sk[0] + (t[0] - sk[0]) * q, sk[1] + (t[1] - sk[1]) * q]; if (Math.abs(sk[0] - t[0]) + Math.abs(sk[1] - t[1]) > half * .004) minta(); else sk = t; }
  }
  let dtk = 0; const laju60 = () => (hemat.matches ? 1 : 1 - Math.exp(-dtk / 60)); // waktu, bukan hitungan bingkai: sama di 30, 60, dan 120 Hz
  const bobot = (k, ke) => { const q = laju60(); if (S[k] == null || q === 1) S[k] = ke; else { S[k] += (ke - S[k]) * q; if (Math.abs(ke - S[k]) < .01) S[k] = ke; else minta(); } return S[k]; };
  const bawah = () => 22 + 32 * (S.wv || 0), atas = 14;
  const X = (i) => tepi + ((i - S.a) / (S.b - S.a)) * L(), Y = (v) => atas + (1 - (v - sk[0]) / (sk[1] - sk[0])) * (H - atas - bawah());
  function lukis() {
    if (!S.d) return; ukur(); if (!W) return; if (!warna.h1) cat(); const nw = performance.now(); dtk = Math.min(50, nw - tl) || 16; tl = nw; const lebar = S.tuju ?? S.b - S.a, wl = bobot('wl', S.layer.lilin || lebar <= 40 ? 1 : 0), wv = bobot('wv', S.layer.ramai || S.pan && lebar <= 40 ? 1 : 0); skala(); g.clearRect(0, 0, W, cv.clientHeight);
    const { o: op, h, l, c, vol, z } = S.d, N = n(), i0 = Math.max(0, Math.floor(S.a)), i1 = Math.min(N - 1, Math.ceil(S.b)), P = S.plan, dasar = H - bawah(), kanan = X(S.b), now = c[N - 1], tag = [];
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    // lantai dan atap terdekat saja, satu pasang
    const zona = []; if (S.layer.lantai && z) { const f = (j) => z.find((q) => q.j === j); let lt = f('b'), at = f('a'); const di = f('d'); if (di) { if (!lt) lt = di; else if (!at) at = di; } for (const [q, k] of [[lt, 'Lantai'], [at, 'Atap']]) if (q && q.hi > sk[0] && q.lo < sk[1]) zona.push([q, k]); }
    const pita = (lo, hi, w, al) => { const y1 = Y(hi), y2 = Y(lo); g.globalAlpha = al; g.fillStyle = w; g.fillRect(0, y1, W, Math.max(3, y2 - y1)); g.globalAlpha = 1; };
    const bukit = new Path2D(); for (let i = i0; i <= i1; i++) i === i0 ? bukit.moveTo(X(i), Y(c[i])) : bukit.lineTo(X(i), Y(c[i])); const isi = new Path2D(bukit); isi.lineTo(X(i1), H); isi.lineTo(X(i0), H); isi.closePath();
    g.fillStyle = S.baik ? warna.h1 : warna.batu1; g.globalAlpha = 1 - .65 * wl; g.fill(isi); g.globalAlpha = 1;
    for (const [q, k] of zona) { const di = P && S.layer.rencana && q.lo <= P.hi && q.hi >= P.lo; if (!di) pita(q.lo, q.hi, warna.air, .42); tag.push({ v: (q.lo + q.hi) / 2, t: k, s: angka(q), w: warna.air, f: '#fff', u: 1 }); }
    if (P && S.layer.rencana) { pita(P.lo, P.hi, warna.matahari, .72); g.save(); g.clip(isi); g.fillStyle = warna.m1; g.globalAlpha = .9; g.fillRect(0, Y(P.cut), W, 9); g.restore();
      const garis = (v, w, d) => { g.strokeStyle = w; g.lineWidth = 2; g.setLineDash(d); g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); g.stroke(); g.setLineDash([]); }; garis(P.cut, warna.m1, [7, 5]); garis(P.t1, warna.naik, [2, 5]);
      tag.push({ v: P.t1, t: 'Target', s: num(P.t1 / S.d.q), w: warna.h1, f: '#fff', u: 3 }, { v: (P.lo + P.hi) / 2, t: 'Area beli', s: rtg(P.lo / S.d.q, P.hi / S.d.q), w: warna.matahari, f: warna['di-matahari'], u: 2 }, { v: P.cut, t: 'Batas rugi', s: num(P.cut / S.d.q), w: warna.m1, f: '#fff', u: 4 }); }
    if (wv) { let m = 1; for (let i = i0; i <= i1; i++) m = Math.max(m, vol[i]); const w = Math.max(1, (L() / (S.b - S.a)) * .6); g.fillStyle = warna['ink-langit']; g.globalAlpha = .35 * wv; for (let i = i0; i <= i1; i++) { const q = (vol[i] / m) * 34; g.fillRect(X(i) - w / 2, H - 18 - q, w, q); } g.globalAlpha = 1; }
    if (S.layer.rata) { const r = rata(); g.strokeStyle = warna.air; g.lineWidth = 2; g.beginPath(); for (let i = Math.max(i0, 19); i <= i1; i++) i === Math.max(i0, 19) ? g.moveTo(X(i), Y(r[i])) : g.lineTo(X(i), Y(r[i])); g.stroke(); }
    if (wl < 1) { g.globalAlpha = 1 - wl; g.strokeStyle = warna['ink-langit']; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke(bukit); g.globalAlpha = 1; }
    if (wl) { g.globalAlpha = wl; // bila terlalu rapat, beberapa hari digabung menjadi satu lilin
      const px = L() / (S.b - S.a), k = px >= 4 ? 1 : px >= 1 ? 5 : 10, w = Math.max(1.5, px * k * .66); for (let i = i0 - (i0 % k); i <= i1; i += k) { const e = Math.min(N - 1, i + k - 1); let hh = -Infinity, ll = Infinity; for (let j = i; j <= e; j++) { hh = Math.max(hh, h[j]); ll = Math.min(ll, l[j]); } const x = X((i + e) / 2), naik = c[e] >= op[i]; g.fillStyle = g.strokeStyle = naik ? warna.naik : warna.turun; g.lineWidth = Math.max(1, Math.min(2, w * .2)); g.beginPath(); g.moveTo(x, Y(hh)); g.lineTo(x, Y(ll)); g.stroke(); const y1 = Y(Math.max(op[i], c[e])), y2 = Y(Math.min(op[i], c[e])); if (S.d.open && e === N - 1) { g.lineWidth = 1.5; g.fillStyle = warna.langit2; g.fillRect(x - w / 2, y1, w, Math.max(2, y2 - y1)); g.strokeRect(x - w / 2, y1, w, Math.max(2, y2 - y1)); } else g.fillRect(x - w / 2, y1, w, Math.max(1.5, y2 - y1)); } g.globalAlpha = 1; }
    if (S.b >= N - 1.5) { const x = X(N - 1), y = Y(now); g.fillStyle = warna['ink-langit']; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.fillStyle = warna.langit2; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
    if (S.titik >= 0) { const x = X(S.titik), y = Y(c[S.titik]); g.strokeStyle = warna['ink-langit']; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = warna['ink-langit']; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    g.font = `500 ${12 * hu}px ${FONT}`; g.textBaseline = 'alphabetic'; const tgl = (i) => TGL[S.b - S.a > 200 ? 0 : 1].format(S.d.t[i] * 864e5); const kiri = tgl(i0), kn = tgl(i1), wa = g.measureText(kiri).width, wb = g.measureText(kn).width; g.fillStyle = '#fff'; g.textAlign = 'left'; const alas = (x, w) => { g.fillStyle = warna['ink-langit']; g.globalAlpha = .82; g.beginPath(); g.roundRect ? g.roundRect(x - 6, H - 19, w + 12, 17, 8) : g.rect(x - 6, H - 19, w + 12, 17); g.fill(); g.globalAlpha = 1; g.fillStyle = warna.dasar; }; alas(tepi + 6, wa); g.fillText(kiri, tepi + 6, H - 6); alas(kanan - wb - 6, wb); g.fillText(kn, kanan - wb - 6, H - 6);
    label(tag); g.restore(); o.lukis?.(S, Y);
  }
  const angka = (q) => (q.hi - q.lo < q.hi * .004 ? num(q.hi / S.d.q) : num(q.lo / S.d.q) + '–' + num(q.hi / S.d.q));
  let rt = null; const rata = () => { if (rt) return rt; const c = S.d.c, k = 2 / 21; rt = [c[0]]; for (let i = 1; i < c.length; i++) rt[i] = rt[i - 1] + (c[i] - rt[i - 1]) * k; return rt; };
  function label(t) { // label di jalur kanan: urutan harga tetap, yang bertumpuk disebar, yang tidak penting dibuang dulu
    const hh = 33 * hu, x = W - S.lane + 4; const top = 2, bot = H - 2; while (t.length && t.length * (hh + 3) > bot - top) t.splice(t.indexOf(t.reduce((a, b) => (b.u < a.u ? b : a))), 1);
    t.sort((a, b) => b.v - a.v); for (const q of t) { q.y0 = Y(q.v); q.y = Math.max(top, Math.min(bot - hh, q.y0 - hh / 2)); } for (let k = 0; k < 30; k++) { let m = 0; for (let i = 1; i < t.length; i++) { const d = t[i - 1].y + hh + 3 - t[i].y; if (d > .5) { t[i - 1].y -= d / 2; t[i].y += d / 2; m = 1; } } if (t.length) { t[0].y = Math.max(top, t[0].y); for (let i = 1; i < t.length; i++) t[i].y = Math.max(t[i].y, t[i - 1].y + hh + 3); const e = t[t.length - 1]; if (e.y > bot - hh) { e.y = bot - hh; for (let i = t.length - 2; i >= 0; i--) t[i].y = Math.min(t[i].y, t[i + 1].y - hh - 3); m = 1; } } if (!m) break; }
    for (const q of t) { const c = q.y + hh / 2; g.fillStyle = q.w; if (Math.abs(c - q.y0) > 6) { g.strokeStyle = q.w; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, Math.max(2, Math.min(H - 2, q.y0))); g.lineTo(x + 6, c); g.stroke(); } g.beginPath(); g.roundRect ? g.roundRect(x, q.y, S.lane + 20, hh, 18) : g.rect(x, q.y, S.lane, hh); g.fill(); g.fillStyle = q.f; g.textAlign = 'left'; g.font = `500 ${12 * hu}px ${FONT}`; g.fillText(q.t, x + 11, q.y + 13.5 * hu); let sz = 13.5 * hu; g.font = `700 ${sz}px ${FONT}`; while (g.measureText(q.s).width > S.lane - 19 && sz > 10) { sz -= .5; g.font = `700 ${sz}px ${FONT}`; } g.fillText(q.s, x + 11, q.y + 27.5 * hu); }
    S.tag = t.map((q) => ({ t: q.t, y: q.y, h: hh, y0: q.y0 }));
  }
  const ro = new ResizeObserver(minta); ro.observe(cv);
  return { S, minta, tampil, segera(h) { S.tinggi = h; cancelAnimationFrame(raf); raf = 0; lukis(); }, ulangi() { warna = {}; minta(); }, Y: (v) => Y(v), harga: (y) => sk[0] + (1 - (y - atas) / (H - atas - bawah())) * (sk[1] - sk[0]), buang() { stop(); ro.disconnect(); },
    isi(d, plan, baik, rentang = 66) { S.d = d; rt = null; sk = null; const q = d.q; S.plan = plan ? { lo: plan.lo * q, hi: plan.hi * q, cut: plan.cut * q, t1: plan.t1 * q } : null; S.baik = baik; const s = Math.min(n() - 1, rentang - 1); if (o.tumbuh && !hemat.matches) { const s0 = Math.min(s, 21); S.tuju = s; atur(n() - 1 - s0, s0); tn = setTimeout(() => luncur(n() - 1 - s0, n() - 1 - s, s0, s), o.tumbuh()); } else atur(n() - 1 - s, s); } };
}
// Berkas per saham -> deret lengkap
const uraiLilin = (h) => { const t = [h.t0]; for (const x of h.dt) t.push(t[t.length - 1] + x); return Object.assign({}, h, { t }); };
