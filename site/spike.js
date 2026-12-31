/* Volume Spike & Smart Alert: penanda di daftar saham, baris di Hari ini untuk watchlist dan portofolio, dan daftar seluruh pasar. Aturannya di spike-hitung.js */
'use strict';
const SPIKE = (() => {
  const H = SPIKEH; let arahS = 'naik';
  const nyala = () => store.get('spike', true) !== false, x = (s) => { const v = SWING.spike(s); return H.sah(v) ? v : null; };
  const cap = (s) => { const v = x(s); return v ? `<i class="cap vs ${H.jenis(v)}" title="Volume spike">Vol ${F1.format(v[0])}x</i>` : ''; };
  const ket = (s, v) => `RVOL ${F1.format(v[0])}x, transaksi ${big(v[2])}${v[3] ? ', masih berjalan' : ''}`;
  const milik = () => { const r = new Set([...pegangRiil().map((y) => y.s), ...W.pos.map((y) => y.s)]); return [...new Set([...r, ...watch])].map((k) => BY[k]).filter((s) => s && x(s)).map((s) => [s, x(s), r.has(s.s) ? 'Portofolio' : 'Watchlist']).sort((a, b) => b[1][0] - a[1][0]); };
  const br = ([s, v, t]) => `<button class="hz vs-b" data-open="${s.s}"><span style="min-width:0"><b>${s.s}</b><span class="n dua">${t ? t + '. ' : ''}${ket(s, v)}</span></span><span class="r"><b>${num(s.p)}</b><span class="${kls(v[1])}">${pct(v[1])}</span></span></button>`;
  // Hari ini: hanya muncul kalau ada saham sendiri yang volumenya melonjak
  const strip = () => { SWING.muat(); const l = nyala() ? milik() : []; return l.length ? `<div class="kepala"><h2>Volume spike</h2><button class="tautan" data-act="spike">Semua saham</button></div><div class="penuh">${l.slice(0, 4).map(br).join('')}</div>` : ''; };
  function buka(ulang) {
    const siap = SWING.siap(), p0 = SWING.muat(); if (!siap && ulang !== true) p0.then(() => { if (isOpen && $('[data-seg=vsa]', SB)) buka(true); }); const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) { const v = x(s); if (v && s.mk === ui.mk) m.set(s.s, [s, v]); } const l = [...m.values()].sort((a, b) => b[1][0] - a[1][0]), n = (k) => l.filter((y) => H.jenis(y[1]) === k).length, p = l.filter((y) => H.jenis(y[1]) === arahS), KET = { naik: 'Harga naik minimal 2%.', turun: 'Harga turun minimal 2%.', datar: 'Harga bergerak kurang dari 2%.' };
    openSheet(`<h2>Volume spike</h2><p class="keterangan">Volume minimal 2x rata-rata 20 hari. ${SWING.vt(ui.mk) ? day(SWING.vt(ui.mk)) + '.' : ''}</p><div style="margin:.8rem 0 .4rem">${seg('vsa', Object.entries(H.JENIS).map(([k, t]) => [k, `${t} ${n(k)}`]), arahS)}</div><p class="keterangan kecil">${KET[arahS]}</p><div class="penuh">${p.length ? p.map(br).join('') : `<div class="kosong">${siap ? '<b>Tidak ada</b>Tidak ada saham di kelompok ini.' : SWING.gagal() ? '<b>Data belum bisa dimuat</b><button class="tautan" data-act="spikeulang">Coba lagi</button>' : 'Memuat data'}</div>`}</div>
    <div class="al-syarat ${nyala() ? 'on' : ''}" style="margin-top:1rem"><button role="switch" aria-checked="${nyala()}" data-act="spikealert"><span><b>Smart Alert</b><small>Volume spike watchlist dan portofolio di Hari ini. Push setelah sesi I dan penutupan, bila notifikasi aktif.</small></span><i aria-hidden="true"></i></button></div>
    <p class="halus">Hanya emiten dengan transaksi minimal Rp1 miliar per hari. Volume spike menandai aktivitas, tidak terbukti memberi return lebih tinggi.</p>`, { label: 'Volume spike', ulang: () => buka() });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-seg=vsa] button'); if (!b) return; arahS = b.dataset.v; buzz(5); const y = SB.scrollTop; buka(); SB.scrollTop = y; $(`[data-seg=vsa] [data-v=${arahS}]`, SB)?.focus({ preventScroll: true }); });
  Object.assign(ACT, { spike: () => buka(), spikeulang: () => { SWING.ulangi(); buka(); }, spikealert: (b) => { const v = !nyala(); store.set('spike', v); titipLatar(); buzz(6); b.setAttribute('aria-checked', v); b.parentNode.classList.toggle('on', v); home(); } });
  // Yang sudah terlihat di aplikasi tidak dikirim lagi sebagai notifikasi
  const cek = (t) => (t.spike ? H.cek([...t.pantau, ...t.riil, ...t.milik.map((y) => y.s)], SWING.bahan(), BY) : []);
  return { cap, strip, buka, nyala, cek };
})();
