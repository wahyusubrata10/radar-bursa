/* Kejadian di grafik penuh: tanda di atas sumbu tanggal, ketuk untuk rinciannya. Susunan dan penempatannya di acara-hitung.js */
'use strict';
const ACARA = (() => {
  const H = ACARAH; let L = [], kode = null;
  const bl = (x) => (Number.isInteger(x) ? F0.format(x) : num(x)), lotnya = (s, q) => (s.mk === 'us' || q % 100 ? `${bl(q)} lembar` : `${bl(q / 100)} lot`);
  // Transaksi riil bila ada, kalau tidak transaksi simulasi
  function transaksi(s) {
    if (asliAda() && AS.tx.some((x) => x.s === s.s)) return AS.tx.filter((x) => x.s === s.s).map((x) => ({ a: x.a, t: x.t, q: x.q, h: x.h / 100 }));
    return W.tx.filter((x) => x.s === s.s && (x.a === 'beli' || x.a === 'jual') && x.q > 0).map((x) => ({ a: x.a, t: x.t, q: x.q, h: s.mk === 'us' ? null : x.p, sim: 1 }));
  }
  function isi(s) { tutup(); kode = s.s; const tx = transaksi(s); L = H.susun({ dv: s.dv, pecah: s.pecah, kabar: BERITA ? kabarnya(s).filter((x) => !BUKAN.includes(x.j)) : [], tx }); L.sim = !!(tx[0] && tx[0].sim); return L; }
  const tgl = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const JUDUL = { D: (x, s) => [`Dividen ${s.mk === 'us' ? 'US$' + F2.format(x.v) : 'Rp' + num(x.v)} per lembar`, 'Ex-date'], S: (x) => [x.v > 1 && x.v < 2 && !Number.isInteger(x.v * 2) ? `Penyesuaian saham, faktor ${F2.format(x.v)}` : x.v > 1 ? `Stock split 1:${bl(x.v)}` : `Reverse split ${bl(Math.round(1 / x.v * 100) / 100)}:1`, 'Berlaku'], N: (x) => [x.k.t, x.k.m], B: (x, s) => [`Beli ${lotnya(s, x.q)}${x.h ? ` di ${money(x.h, s.mk)}` : ''}`, L.sim ? 'Simulasi' : 'Transaksi riil'], J: (x, s) => [`Jual ${lotnya(s, x.q)}${x.h ? ` di ${money(x.h, s.mk)}` : ''}`, L.sim ? 'Simulasi' : 'Transaksi riil'] };
  const teks = (x) => { const s = BY[kode]; return s ? JUDUL[x.j](x, s)[0] : ''; };
  function tutup() { $('#ac-k', SB)?.remove(); }
  function buka(k, x) { // k: { isi, x }, letak mendatar tandanya di kanvas
    const w = $('.gr', SB), s = BY[kode]; tutup(); if (!w || !s || !k) return; const l = k.isi.slice().reverse(), e = document.createElement('div'); e.id = 'ac-k'; e.className = 'ac-k'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Rincian kejadian');
    e.innerHTML = l.slice(0, 12).map((y) => { const [a, b] = JUDUL[y.j](y, s), t = `<i class="ac-t ac-${y.j}">${y.j}</i><span><b>${esc(a)}</b><small>${esc(b)}, ${tgl(y.t)}</small></span>`; return y.j === 'N' ? `<button data-kabar="${BERITA.items.indexOf(y.k)}">${t}</button>` : `<div>${t}</div>`; }).join('') + (l.length > 12 ? `<div><span><small>${l.length - 12} kejadian lebih lama, perbesar grafik untuk melihatnya.</small></span></div>` : '');
    w.append(e); const W0 = w.clientWidth, b = e.offsetWidth; e.style.left = `${Math.max(8, Math.min(W0 - b - 8, x - b / 2))}px`; buzz(4);
  }
  document.addEventListener('pointerdown', (e) => { if ($('#ac-k', SB) && !e.target.closest?.('#ac-k')) tutup(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#ac-k', SB)) { e.stopPropagation(); tutup(); } }, true);
  return { isi, buka, tutup, teks };
})();
