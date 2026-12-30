/* Gerak: pegas yang bisa disela, kecepatan jari diteruskan, dan lembar yang bisa dipegang kapan saja. Tanpa pustaka. */
'use strict';
/* Pegas solusi tertutup: posisi & kecepatan diketahui di detik mana pun, jadi selalu bisa disela. */
class Pegas {
  constructor(x = 0) { this.x0 = this.ke = x; this.v0 = 0; this.t0 = 0; this.jalan = false; }
  di(t) { // t detik sejak dilepas -> [posisi, kecepatan per detik]
    const w = this.w, z = this.z, a = this.x0 - this.ke, v = this.v0;
    if (z >= 1) { const b = v + w * a, e = Math.exp(-w * t); return [this.ke + e * (a + b * t), e * (b - w * (a + b * t))]; }
    const d = w * Math.sqrt(1 - z * z), b = (v + z * w * a) / d, e = Math.exp(-z * w * t), c = Math.cos(d * t), s = Math.sin(d * t);
    return [this.ke + e * (a * c + b * s), e * ((b * d - z * w * a) * c - (a * d + z * w * b) * s)];
  }
  kini(n = performance.now()) { return this.jalan ? this.di(Math.max(0, n - this.t0) / 1000) : [this.x0, 0]; }
  henti() { const [x] = this.kini(); this.x0 = this.ke = x; this.v0 = 0; this.jalan = false; return x; }
  menuju(ke, { v, resp = .36, redam = 1 } = {}) { // resp = detik terasa, redam 1 = tanpa pantulan
    const [x, vk] = this.kini(); this.x0 = x; this.v0 = v ?? vk; this.ke = ke; this.w = 2 * Math.PI / resp; this.z = redam; this.t0 = performance.now(); this.jalan = true; return this;
  }
  lama(eps = .4) { let t = .08; while (t < 1.6) { const [x, v] = this.di(t); if (Math.abs(x - this.ke) < eps && Math.abs(v) < eps * 20) break; t += 1 / 60; } return t; }
}
/* Pemutar: pegas direkam menjadi bingkai kunci lalu diputar WAAPI (transform/opacity, di luar utas utama). */
const hemat = matchMedia('(prefers-reduced-motion:reduce)');
function putar(p, pengikut, selesai) { // pengikut: [[elemen, x => ({transform, opacity})], ...]
  p.batal?.(); const T = hemat.matches ? .001 : p.lama(), N = Math.max(2, Math.ceil(T * 60)); let hidup = true;
  const xs = Array.from({ length: N + 1 }, (_, i) => i === N ? p.ke : p.di(i / N * T)[0]);
  const an = pengikut.map(([el, gaya]) => { Object.assign(el.style, gaya(p.ke)); return el.animate(xs.map(gaya), { duration: T * 1000, easing: 'linear' }); });
  p.batal = () => { if (!hidup) return; hidup = false; const t = an[0].currentTime; if (t != null) p.t0 = performance.now() - t; const x = p.henti(); for (const [el, gaya] of pengikut) Object.assign(el.style, gaya(x)); an.forEach((a) => a.cancel()); };
  an[0].finished.then(() => { if (!hidup) return; hidup = false; p.x0 = p.ke; p.v0 = 0; p.jalan = false; selesai?.(); }, () => {});
}
/* Kecepatan jari: regresi 80 ms terakhir, bukan selisih dua titik. px per detik. */
const Laju = () => { let q = []; return { catat(t, x) { q.push([t, x]); while (q.length > 2 && t - q[0][0] > 80) q.shift(); }, v(t) { if (q.length < 2 || t - q[q.length - 1][0] > 60) return 0; const n = q.length, mt = q.reduce((a, b) => a + b[0], 0) / n, mx = q.reduce((a, b) => a + b[1], 0) / n; let s = 0, d = 0; for (const [a, b] of q) { s += (a - mt) * (b - mx); d += (a - mt) ** 2; } return d ? s / d * 1000 : 0; } }; };
const karet = (d, L, c = .55) => Math.sign(d) * (1 - 1 / (Math.abs(d) * c / L + 1)) * L;      // tarikan di luar batas
const proyeksi = (x, v, r = .994) => x + v / 1000 * r / (1 - r);                                // titik jatuh lemparan
const terdekat = (x, a) => a.reduce((m, y) => Math.abs(y - x) < Math.abs(m - x) ? y : m);

/* Angka mengejar nilai baru paling lama 0,3 detik. langsung = true saat jari yang menggerakkan (harus 1 banding 1). */
function kejar(el, ke, tulis, langsung) {
  if (!el) return; cancelAnimationFrame(el.raf_); const p = el.peg_, tls = (x) => { const t = tulis(x); if (el.textContent !== t) el.textContent = t; }; if (!p || langsung || hemat.matches) { el.peg_ = new Pegas(ke); return tls(ke); }
  const [x] = p.kini(); if (x === ke) return tls(ke); p.menuju(ke, { resp: .24 }); const T = Math.min(300, p.lama(Math.abs(ke - x) * .01) * 1000), t0 = p.t0, f = () => { if (performance.now() - t0 >= T) { p.x0 = p.ke; p.v0 = 0; p.jalan = false; return tls(ke); } tls(p.kini()[0]); el.raf_ = requestAnimationFrame(f); }; f();
}
/* Lembar: menempel di jari, bisa dipegang lagi di tengah gerak, dan meneruskan lemparan. o.H = tinggi saat tertutup. */
function Lembar(el, isi, o) {
  const p = new Pegas(1e4), L = Laju(); let y0 = 0, x0 = 0, dasar = 0, m = -1;
  // o.asal: jarak dari tempat yang diketuk. Lembar lahir di sana dan memudar masuk, bukan datang dari luar layar.
  const ikut = () => { const D = o.asal || o.H, a = o.asal, r = (y) => Math.max(0, Math.min(1, 1 - y / D)); return [[el, (y) => ({ transform: `translate3d(0,${y}px,0)`, opacity: a ? Math.max(0, Math.min(1, (r(y) - .12) / .2)) : 1 })], [o.tirai, (y) => ({ opacity: .6 * r(y) })], ...(o.latar ? [[o.latar, (y) => ({ transform: o.mundur ? `scale(${1 - .06 * r(y)})` : 'none' })]] : [])]; };
  const taruh = (y) => ikut().forEach(([e, g]) => Object.assign(e.style, g(y)));
  const ke = (y, v = p.kini()[1]) => { p.batal?.(); p.menuju(y, { v, redam: y < o.H && Math.abs(v || 0) > 900 ? .82 : 1 }); putar(p, ikut(), y > 0 ? o.habis : null); };
  const mulai = (e) => { if (e.touches.length > 1 || e.target.closest('input,textarea,[role=slider],.kunci') || !o.buka) { if (m !== 1) m = -1; return; } const t = e.touches[0], gerak = p.jalan; p.batal?.(); dasar = p.kini()[0]; y0 = t.clientY; x0 = t.clientX; if (gerak && dasar <= 2) { dasar = 0; p.x0 = p.ke = 0; taruh(0); } m = gerak && dasar > 2 ? 1 : 0; L.catat(e.timeStamp, t.clientY); };
  const geser = (e) => { if (m < 0) return; if (e.touches.length > 1 && m !== 1) { m = -1; return; } const t = e.touches[0], d = t.clientY - y0; L.catat(e.timeStamp, t.clientY);
    if (!m) { const dx = t.clientX - x0; if (Math.hypot(d, dx) < 6) return; m = Math.abs(d) > Math.abs(dx) && d > 0 && (isi.scrollTop <= 0 || e.target.closest('.pegang')) ? 1 : -1; if (m < 0) return; y0 = t.clientY; if (!dasar) o.asal = null; }
    if (e.cancelable) e.preventDefault(); let y = dasar + t.clientY - y0; if (y < 0) y = karet(y, o.H); p.x0 = p.ke = y; taruh(y); };
  const lepas = (e) => { if (m !== 1) { m = -1; return; } if (e.touches && e.touches.length) return; m = -1; const v = L.v(e.timeStamp); terdekat(proyeksi(p.x0, v), [0, o.H]) === o.H ? o.tutup(v) : ke(0, v); };
  el.addEventListener('touchstart', mulai, { passive: true }); el.addEventListener('touchmove', geser, { passive: false }); el.addEventListener('touchend', lepas); el.addEventListener('touchcancel', lepas);
  return { ke, p, taruh, dari(y) { p.batal?.(); p.x0 = p.ke = y; p.v0 = 0; p.jalan = false; taruh(y); } };
}
