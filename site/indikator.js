/* Panel indikator di grafik penuh. Terbuka di atas separuh bawah layar supaya grafiknya tetap terlihat berubah saat indikator dinyalakan.
   Tiap baris memuat bacaan terakhir. Rumusnya di teknikal.js dan indikator-hitung.js */
'use strict';
const INDIKATOR = (() => {
  // [kunci, nama, keterangan, warna]
  const GRUP = [
    ['Tren', [['m20', 'MA20', 'Simple moving average 20', 'matahari'], ['m50', 'MA50', 'Simple moving average 50', 'air'], ['m200', 'MA200', 'Simple moving average 200', 'ungu'], ['strend', 'SuperTrend', 'ATR 10, pengali 3', 'naik'], ['ichi', 'Ichimoku Cloud', '9, 26, 52', 'turun'], ['adx', 'ADX dan DMI', 'Kekuatan tren, 14']]],
    ['Momentum', [['rsi', 'RSI', 'Relative strength index 14'], ['macd', 'MACD', '12, 26, 9'], ['stoch', 'Stochastic', '14, 3, 3']]],
    ['Volatilitas', [['bb', 'Bollinger', '20, 2 standar deviasi', 'redup']]],
    ['Volume', [['ramai', 'Volume', 'Volume per bar'], ['vwap', 'VWAP 20', 'Harga rata-rata tertimbang volume', 'ink'], ['profil', 'Volume profile', 'Volume per level harga', 'ungu'], ['mfi', 'MFI', 'Money flow index 14'], ['obv', 'OBV', 'On-balance volume']]],
    ['Tampilan', [['lilin', 'Candlestick', 'Open, high, low, close'], ['heikin', 'Heikin Ashi', 'Candle rata-rata, bukan harga transaksi']]],
    ['Level dan penanda', [['rencana', 'Trading plan', 'Area entry, target, stop loss', 'matahari'], ['lantai', 'S/R', 'Support dan resistance terdekat', 'air'], ['tanda', 'Cross & breakout', 'Golden cross, breakout 50 hari'], ['acara', 'Event', 'Dividen, split, berita, transaksi'], ['pola', 'Pattern', 'Chart pattern yang terdeteksi', 'ungu']]],
  ];
  const PENDEK = { ichi: 'Ichimoku', adx: 'ADX', vwap: 'VWAP' }, SEMUA = GRUP.flatMap((x) => x[1]), I = Object.fromEntries(SEMUA.map((x) => [x[0], x])), LAMA = ['rencana', 'lantai', 'lilin', 'm20', 'm50', 'm200', 'bb', 'ramai', 'profil', 'rsi', 'macd', 'tanda', 'acara', 'pola'];
  let ada = () => true, urut = [], fokus = null;
  const kotak = (w) => (w ? `<i class="kotakwarna" style="--w:var(--${w})"></i>` : '');
  const kepingnya = (k) => `<button class="keping" data-lapis="${k}" aria-pressed="${!!LP[k]}">${kotak(I[k][3])}${PENDEK[k] || I[k][1]}</button>`;
  // Deret tombol di bawah grafik: pintu panel, yang menyala, lalu yang lain. Indikator baru muncul di sini hanya bila menyala
  function keping(s, plan) {
    ada = (k) => (k !== 'rencana' || plan) && (k !== 'pola' || POLA.punya(s)); urut = LAJURB.filter((k) => LP[k]); const l = SEMUA.map((x) => x[0]).filter(ada), on = l.filter((k) => LP[k]);
    return `<button class="keping in-p" data-act="indikator" aria-haspopup="dialog">${SVG}Indikator</button>${on.concat(LAMA.filter((k) => ada(k) && !LP[k])).map(kepingnya).join('')}`;
  }
  const SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';

  /* ---------- nyala dan padam ---------- */
  function pasang(k, on) {
    G.S.layer[k] = LP[k] = on; for (const b of $$(`[data-lapis="${k}"]`, LB)) b.setAttribute(b.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', on);
    if (on && !$(`#lapisan [data-lapis="${k}"]`, SB)) $('#lapisan .in-p', SB)?.insertAdjacentHTML('afterend', kepingnya(k));
  }
  function alih(k) {
    if (!G || !I[k]) return; const on = !G.S.layer[k]; pasang(k, on);
    if (LAJURB.includes(k)) { urut = urut.filter((x) => x !== k && LP[x]); if (on) { urut.push(k); while (urut.length > G.muat()) { const x = urut.shift(); pasang(x, false); toast(`${PENDEK[x] || I[x][1]} dilepas, maksimal ${G.muat()} panel`); } } }
    if (on && k === 'heikin' && LP.lilin) pasang('lilin', false); if (on && k === 'lilin' && LP.heikin) pasang('heikin', false);
    store.set('lapis', LP); G.minta(); buzz(4);
  }

  /* ---------- panel ---------- */
  const AR = { '1': ['naik', 'Bullish'], '0': ['', 'Netral'], '-1': ['turun', 'Bearish'] }, harga = (v, q) => { const x = v / q; return cur.mk === 'us' ? F2.format(x) : F0.format(x); };
  function bacaan() { // kunci -> [kelas, teks]
    const o = {}; if (!G || !G.S.d || G.S.kosong) return o; const [d, r, x] = G.bacaan(), n = d.c.length - 1, q = d.q, sat = { D: 'hari', W: 'minggu', M: 'bulan' }[G.S.tf], tanpa = cur.sb ? (G.S.tf === 'D' ? +hist?.open || 0 : 1) : 0;
    for (const [k, a, v] of TK.baca(d, undefined, r, tanpa)) { if (!I[k]) continue; const [w, t] = AR[a]; o[k] = [w, /^m\d/.test(k) ? pct(v) : k === 'macd' || k === 'obv' ? t : k === 'bb' ? (v > 100 ? 'Di atas upper band' : v < 0 ? 'Di bawah lower band' : t) : `${F0.format(v)}, ${k === 'adx' ? (v < 20 ? 'tanpa tren' : t.toLowerCase()) : k === 'rsi' ? (v >= 70 ? 'overbought' : v <= 30 ? 'oversold' : t.toLowerCase()) : v >= 80 ? 'overbought' : v <= 20 ? 'oversold' : t.toLowerCase()}`]; }
    const st = INDH.baca('strend', d, x), ic = INDH.baca('ichi', d, x), vw = INDH.baca('vwap', d, x, n - tanpa), ha = INDH.baca('heikin', d, x);
    if (st) o.strend = [AR[st[0]][0], `${st[0] > 0 ? 'Buy' : 'Sell'} ${n - st[2] + 1} ${sat}`]; if (ic) o.ichi = [AR[ic[0]][0], ic[0] > 0 ? 'Di atas cloud' : ic[0] < 0 ? 'Di bawah cloud' : 'Di dalam cloud']; if (vw) o.vwap = [AR[vw[0]][0], harga(vw[1], q)]; if (ha && ha[0]) o.heikin = [AR[ha[0]][0], `${ha[1]} ${sat} ${ha[0] > 0 ? 'hijau' : 'merah'}`];
    return o;
  }
  const baris = ([k, n, t, w], b) => `<button class="in-b" role="switch" aria-checked="${!!G.S.layer[k]}" data-lapis="${k}"><span><b>${kotak(w)}${n}</b><small>${t}</small></span>${b ? `<em class="${b[0]}">${b[1]}</em>` : '<em></em>'}<i class="in-s" aria-hidden="true"></i></button>`;
  function buka() {
    if (!G || !cur || !G.S.pan || $('#ind', LB)) return; ACARA.tutup(); fokus = document.activeElement; const b = bacaan(), e = document.createElement('div'); e.id = 'ind'; e.className = 'ind'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Indikator');
    e.innerHTML = `<div class="in-k"><h2>Indikator</h2><small>${{ D: 'Harian', W: 'Mingguan', M: 'Bulanan' }[G.S.tf]}</small><button class="ikon" data-act="intutup" aria-label="Tutup">${ICON.x}</button></div><div class="in-l">${GRUP.map(([n, l]) => { const m = l.filter((x) => ada(x[0])); return m.length ? `<h3>${n}</h3>${m.map((x) => baris(x, b[x[0]])).join('')}` : ''; }).join('')}</div>`;
    LB.append(e); $('.in-k .ikon', e).focus({ preventScroll: true }); buzz(5);
  }
  function tutup(langsung) { const e = $('#ind', LB); if (!e) return false; e.id = ''; if (langsung || hemat.matches) e.remove(); else { e.classList.add('pergi'); e.inert = true; setTimeout(() => e.remove(), 170); } if (fokus?.isConnected) fokus.focus({ preventScroll: true }); fokus = null; return true; }
  Object.assign(ACT, { indikator: buka, intutup: () => tutup() });
  document.addEventListener('pointerdown', (e) => { if ($('#ind', LB) && !e.target.closest?.('#ind') && !e.target.closest?.('#cv')) tutup(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#ind', LB)) { e.stopPropagation(); tutup(); } }, true);
  return { keping, alih, tutup, buka };
})();
