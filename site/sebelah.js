/* Sebelah: dari halaman saham langsung ke saham sebelum atau sesudahnya di daftar asal, tanpa menutup halaman.
   Daftarnya diambil dari layar saat baris diketuk, jadi urutannya persis yang dilihat. Tab yang sedang dibuka tetap. */
'use strict';
const SEBELAH = (() => {
  let L = [], kini1 = null, g = null; const INGAT = new Map(); /* daftar asal per saham, dipakai saat tombol kembali */ const PANAH = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'}"/></svg>`;
  const kodeB = (e) => e.dataset.open || e.dataset.skb || e.dataset.lbs;
  const ada = (s) => L.length > 1 && kini1 === s && L.includes(s), tuju = (d) => (cur && ada(cur.s) ? L[L.indexOf(cur.s) + d] : undefined);
  function isi(l, s) { L = [...new Set(l)].filter((c) => BY[c]); kini1 = s; INGAT.set(s, L); }
  // Daftar terdekat yang memuat paling sedikit tiga saham; baris yang sedang disembunyikan tidak ikut
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), s = b && kodeB(b); if (!s || !BY[s]) return; const akar = isOpen ? SB : $('#v-' + tab); let el = b.parentElement, l = [];
    for (; el && akar.contains(el); el = el.parentElement) { l = [...el.querySelectorAll('[data-open],[data-skb],[data-lbs]')].filter((x) => x.offsetParent).map(kodeB); if (new Set(l).size > 2) break; } if (cur && cur.s === s) return; isi(new Set(l).size > 2 ? l : [], s);
  }, true);
  function pindah(d) {
    const s = tuju(d); if (!s) return false; const n = tumpuk.length, t = $('.loncat [aria-selected=true]', SB)?.dataset.loncat; kini1 = s; INGAT.set(s, L); if (/^(usaha|keuangan)$/.test(t)) { BAG[s] = t; BAG._ = { k: t, at: Date.now() }; } else BAG._ = null; buzz(6);
    openSheet.kiri = d < 0; openSheet.y = 0; openStock(s); if (tumpuk.length > n) tumpuk.length = n; const f = $(`[data-sebelah="${d}"]`, SB); if (f && !f.disabled) f.focus({ preventScroll: true }); return true;
  }
  const tombol = (s) => { if (openSheet.mundur && kini1 !== s && INGAT.has(s)) { L = INGAT.get(s); kini1 = s; } if (!ada(s)) return ''; const i = L.indexOf(s), b = (d, t) => `<button class="ikon" data-sebelah="${d}" ${L[i + d] ? `aria-label="${t}: ${L[i + d]}"` : `disabled aria-label="${t}"`}>${PANAH(d)}</button>`; return `<span class="sbl" role="group" aria-label="Saham ${i + 1} dari ${L.length} di daftar">${b(-1, 'Sebelumnya')}${b(1, 'Berikutnya')}</span>`; };
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-sebelah]'); if (b) pindah(+b.dataset.sebelah); });
  /* Usap mendatar di bagian harga. Isinya ikut jari sedikit supaya terasa arahnya; tepi kiri layar milik gestur kembali */
  const lepas = (balik) => { if (!g) return; const el = g.el; g = null; el.style.transition = balik && !hemat.matches ? 'transform .22s cubic-bezier(.2,.8,.2,1)' : ''; el.style.transform = ''; };
  SB.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || !e.isPrimary || e.clientX < 26) return; const el = e.target.closest('.saham-atas'); if (!el || !cur || !ada(cur.s) || LB.classList.contains('besar')) return; g = { el, x: e.clientX, y: e.clientY, t: performance.now(), arah: 0, id: e.pointerId }; });
  SB.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.arah) { if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) return lepas(); if (Math.abs(dx) < 9) return; g.arah = 1; g.el.style.transition = 'none'; } g.dx = dx; g.el.style.transform = `translate3d(${dx * (tuju(dx < 0 ? 1 : -1) ? .45 : .14)}px,0,0)`; });
  SB.addEventListener('pointerup', (e) => { if (!g || e.pointerId !== g.id) return; const { arah: a, dx = 0, t } = g, d = dx < 0 ? 1 : -1, ok = a && (Math.abs(dx) > 70 || (Math.abs(dx) > 28 && Math.abs(dx) / (performance.now() - t) > .45)); lepas(!ok); if (ok && !pindah(d)) buzz(3); });
  SB.addEventListener('pointercancel', () => lepas(true));
  return { isi, tombol, pindah };
})();
