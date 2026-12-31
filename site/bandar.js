/* Kartu Accumulation / Distribution di halaman saham. Hitungannya di bandar-hitung.js; net asing dari pasar.js */
'use strict';
const BANDAR = (() => {
  const FASE = { a: ['Akumulasi', 'naik'], n: ['Netral', 'diam'], d: ['Distribusi', 'turun'] }, p0 = (x) => `${F0.format(x * 100)}%`, sen = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${F2.format(Math.abs(x))}`, tg = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const sisi = (n, x) => `<div class="bd-s"><span>${n}</span><i role="img" aria-label="Akumulasi ${p0(x)}, distribusi ${p0(1 - x)}"><u style="flex:${x}"></u><u style="flex:${1 - x}"></u></i><b class="naik">${p0(x)}</b><b class="turun">${p0(1 - x)}</b></div>`;
  function isi(s, h) {
    const e = $('#bd-s', SB); if (!e) return; let r = null; try { r = BANDARH.ukur(ARUS.deret(h, s.dv), h.vol); } catch (x) { console.error(x); } if (!r) { e.innerHTML = ''; return; }
    const f = FASE[r.fase], hrg = (x) => (s.mk === 'us' ? num(x) : F0.format(x)), asing = PASAR.riwayat(s.s).slice(0, 3);
    e.innerHTML = `<h2>Accumulation / Distribution</h2><p class="keterangan kecil">Estimasi dari harga dan volume, bukan broker summary.</p><div class="bd-k"><b class="${f[1]}">${f[0]}</b><span>${r.fase === 'n' ? '20 hari terakhir' : `${r.lama} hari bursa`}</span><strong>${sen(r.f)}</strong></div><div class="bd-m" role="img" aria-label="Money flow 20 hari ${sen(r.f)}, dari −1 distribusi sampai +1 akumulasi"><u></u><u></u><u></u><i style="left:${(50 + Math.max(-1, Math.min(1, r.f / .6)) * 50).toFixed(1)}%"></i></div><div class="bd-u"><span>Distribusi</span><span>Akumulasi</span></div>
    <div class="bd-j"><span>Transaksi terbesar, 20 hari</span><b>Acc</b><b>Dist</b></div>${sisi('3 hari', r.top3)}${sisi('5 hari', r.top5)}
    <dl class="rinci bd-r"><dt>VWAP<small>Sejak ${tg(r.sejak)}</small></dt><dd>${hrg(r.avg)}<small class="${kls(r.jarak)}">Harga ${pct(r.jarak)}</small></dd><dt>Concentration ratio<small>Porsi 5 hari terbesar dari transaksi 20 hari</small></dt><dd>${p0(r.kons)}</dd>${asing.map((x) => `<dt>Foreign ${x.n < 0 ? 'net sell' : 'net buy'}<small>${new Date(x.t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })}${x.s ? ', sesi I' : ''}</small></dt><dd class="${kls(x.n)}">${big(Math.abs(x.n))}</dd>`).join('')}</dl>
    <p class="halus">${s.mk === 'id' ? 'Belum terbukti memprediksi: 20 hari sesudah fase Akumulasi 47% saham naik, sesudah Distribusi 45%, semua saham 46% (147 saham inti, 2022–2026).' : ''}${asing.length ? ` Foreign flow: <a class="tautan" href="${esc(asing[0].u)}" target="_blank" rel="noopener">CNBC Indonesia</a>, hanya saat masuk 10 besar.` : ''}</p><button class="tautan" data-act="arus" data-k="${s.s}">Chart money flow</button>`;
  }
  const segar = () => { if (cur && hist && hist.s === cur.s) isi(cur, hist); }, wadah = (s) => { if (s.mk === 'id') PASAR.muat().then(segar); return '<div id="bd-s"></div>'; };
  return { wadah, isi };
})();
