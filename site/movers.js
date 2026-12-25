/* Market movers di menu Pasar: top gainer, top loser, most active, dan kontributor IHSG. Semua dari latest.json; hitungannya di movers-hitung.js */
'use strict';
const MOVERS = (() => {
  const H = MOVERSH, JENIS = [['naik', 'Top gainer'], ['turun', 'Top loser'], ['ramai', 'Most active'], ['ix', 'Kontributor IHSG']]; let masa = 'd';
  const id = () => DATA.stocks.filter((s) => s.mk === 'id'), poin = (x) => `${x > 0 ? '+' : '−'}${F1.format(Math.abs(x))}`, miliar = (x) => (x >= 1e10 ? F0 : F1).format(x / 1e9), kosong = (t) => `<p class="keterangan mv-ks">${t}</p>`;
  const baris = (s, b, k, x) => `<button class="hz" data-open="${s.s}"><span style="min-width:0"><b>${s.s}</b><span class="n">${esc(k)}</span></span>${sp(s.sp)}<span class="r"><b>${b}</b><span class="${kls(x)}">${arah(x)}</span></span></button>`, ubah = (s) => (masa === 'w' ? s.w : s.d);
  function isi() {
    const l = id(), w = masa === 'w';
    if (ui.mv === 'ix') {
      const k = H.kontribusi(l, DATA.id.ix, masa); if (!k) return kosong('Kontribusi belum bisa dihitung.'); const b = (a, t) => `<h2 class="mv-h">${t}</h2>${a.length ? a.map((x) => baris(x.s, poin(x.poin), x.s.n, ubah(x.s))).join('') : kosong('Tidak ada saham.')}`;
      return `<p class="keterangan kecil mv-k">Estimasi dari market cap penuh, bukan free float. Saham dengan free float kecil terbaca terlalu besar.</p><dl class="mv-j"><div><dt>Estimasi ${k.saham} saham</dt><dd>${poin(k.jumlah)} poin</dd></div><div><dt>IHSG aktual</dt><dd>${poin(k.nyata)} poin</dd></div></dl>${b(k.naik, 'Kontributor positif')}${b(k.turun, 'Kontributor negatif')}`;
    }
    if (ui.mv === 'ramai') { const nt = H.punyaNilai(l), a = H.aktif(l, masa); return `<p class="keterangan kecil mv-k">${nt ? `Nilai transaksi ${w ? '5 hari bursa' : hari(DATA.id.day)}, miliar rupiah.` : 'Nilai transaksi harian, median 20 hari, miliar rupiah.'}</p>${a.map((s) => baris(s, miliar(H.nilai(s, masa)), s.n, ubah(s))).join('') || kosong('Belum ada transaksi.')}`; }
    const a = H.gerak(l, ui.mv === 'naik' ? 1 : -1, masa); return `<p class="keterangan kecil mv-k">Nilai transaksi min. Rp1 miliar per hari.</p>${a.map((s) => baris(s, num(s.p), s.n, ubah(s))).join('') || kosong(`Tidak ada saham yang ${ui.mv === 'naik' ? 'naik' : 'turun'}.`)}`;
  }
  // Tombol hanya bila ada isinya
  const auto = () => { const b = H.batas(DATA.stocks, DATA.id.day); if (!b) return ''; const t = (a, k, n) => `<button class="mv-a" data-act="${k}" ${a.length ? '' : 'disabled'}><span>${n}</span><b class="${a.length ? (k === 'mvara' ? 'naik' : 'turun') : 'diam'}">${a.length} saham</b></button>`; return `<div class="mv-ar" role="group" aria-label="Auto rejection">${t(b.ara, 'mvara', 'Di ARA')}${t(b.arb, 'mvarb', 'Di ARB')}</div>`; };
  function gambar() {
    const e = $('#movers'); if (!e || !DATA) return; const y = e.scrollTop, x = $('.geser', e)?.scrollLeft || 0, l = id();
    e.innerHTML = `<div class="isi" style="padding-bottom:0"><section class="bagian"><p class="keterangan kecil">${sejakData(DATA)}. ${l.length} saham aplikasi, bukan seluruh BEI.</p>${auto()}<div class="geser mv-p">${JENIS.map(([k, t]) => `<button class="keping" data-mv="${k}" aria-pressed="${ui.mv === k}">${t}</button>`).join('')}</div>${seg('mvw', [['d', '1 hari'], ['w', '1 minggu']], masa)}<div class="penuh" id="mvl">${isi()}</div></section></div>`; e.scrollTop = y; const g = $('.geser', e); if (g) { g.scrollLeft = x; requestAnimationFrame(() => { const b = $('[aria-pressed=true]', g), r = b && b.getBoundingClientRect(), p = g.getBoundingClientRect(); if (r && r.width && r.right > p.right) g.scrollLeft += r.right - p.right + 20; }); }
  }
  const lembar = (k) => { const b = H.batas(DATA.stocks, DATA.id.day), l = b ? b[k] : [], n = k.toUpperCase(); openSheet(`<h2>Harga di ${n} ${hari(DATA.id.day)}</h2><p class="keterangan">Auto rejection ${k === 'ara' ? 'atas' : 'bawah'}: batas ${k === 'ara' ? 'naik' : 'turun'} harian dari closing sebelumnya. Dari ${b ? b.n : 0} saham aplikasi.</p><div class="penuh" style="margin:.6rem calc(var(--tepi)*-1) 0">${l.sort((x, y) => y.val - x.val).map(row).join('')}</div>`, { auto: l.length < 6, label: 'Harga di ' + n, ulang: () => lembar(k) }); };
  const buka = (k) => { if (k) ui.mv = k; if (isOpen) closeSheet(); bukaPetak('movers'); };
  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mv) { ui.mv = b.dataset.mv; $$('[data-mv]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#mvl').innerHTML = isi(); buzz(4); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: hemat.matches ? 'auto' : 'smooth' }); } else if (b.dataset.v && b.parentNode.dataset.seg === 'mvw') { masa = b.dataset.v; $('#mvl').innerHTML = isi(); } });
  Object.assign(ACT, { penggerak: () => buka('naik'), mvara: () => lembar('ara'), mvarb: () => lembar('arb') }); return { gambar, buka };
})();
