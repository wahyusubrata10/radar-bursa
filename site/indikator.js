/* Panel indikator di grafik penuh. Terbuka di atas separuh bawah layar supaya grafiknya tetap terlihat berubah saat indikator dinyalakan.
   Tiap baris memuat bacaan terakhir. Rumusnya di teknikal.js dan indikator-hitung.js */
'use strict';
const INDIKATOR = (() => {
  // [kunci, nama, keterangan, warna]
  const GRUP = [
    ['Tren', [['m20', 'MA20', 'Simple moving average 20', 'matahari'], ['m50', 'MA50', 'Simple moving average 50', 'air'], ['m200', 'MA200', 'Simple moving average 200', 'ungu'], ['strend', 'SuperTrend', 'ATR 10, pengali 3', 'naik'], ['ichi', 'Ichimoku Cloud', '9, 26, 52', 'air'], ['adx', 'ADX dan DMI', 'Kekuatan tren, 14']]],
    ['Momentum', [['rsi', 'RSI', 'Relative strength index 14'], ['macd', 'MACD', '12, 26, 9'], ['stoch', 'Stochastic', '14, 3, 3']]],
    ['Volatilitas', [['bb', 'Bollinger', '20, 2 standar deviasi', 'redup']]],
    ['Volume', [['ramai', 'Volume', 'Volume per bar'], ['vwap', 'VWAP 20', 'Harga rata-rata tertimbang volume', 'teks'], ['avwap', 'Anchored VWAP', 'VWAP sejak titik awal', 'mawar'], ['profil', 'Volume profile', 'Volume per level harga', 'ungu'], ['mfi', 'MFI', 'Money flow index 14'], ['obv', 'OBV', 'On-balance volume']]],
    ['Tampilan', [['lilin', 'Candlestick', 'Open, high, low, close'], ['heikin', 'Heikin Ashi', 'Candle rata-rata, bukan harga transaksi']]],
    ['Level dan penanda', [['smc', 'Smart Money Concepts', 'Fair Value Gap, Order Block, CHoCH, BOS', 'naik'], ['rencana', 'Trading plan', 'Area entry, target, stop loss', 'matahari'], ['lantai', 'S/R', 'Support dan resistance terdekat', 'air'], ['tanda', 'Cross & breakout', 'Golden cross, breakout 50 hari'], ['acara', 'Event', 'Dividen, split, berita, transaksi'], ['pola', 'Chart pattern', 'Triangle, double bottom, dan lainnya', 'ungu'], ['cdl', 'Candlestick pattern', 'Engulfing, hammer, morning star']]],
  ];
  // Sekali ketuk: mengganti semua indikator, tidak menyentuh trading plan, S/R, dan penanda
  const PRESET = { swing: ['Swing', 'lilin m20 m50 bb rsi ramai'], tren: ['Trend following', 'lilin strend m50 m200 adx'], volume: ['Volume', 'lilin vwap ramai profil obv mfi'], awan: ['Ichimoku', 'lilin ichi ramai'], bersih: ['Bersih', 'lilin'] };
  const PENDEK = { smc: 'SMC', pola: 'Pattern', cdl: 'Candle pattern', ichi: 'Ichimoku', adx: 'ADX', vwap: 'VWAP', avwap: 'AVWAP' }, SEMUA = GRUP.flatMap((x) => x[1]), I = Object.fromEntries(SEMUA.map((x) => [x[0], x])), LAMA = ['rencana', 'lantai', 'lilin', 'm20', 'm50', 'm200', 'bb', 'ramai', 'profil', 'rsi', 'macd', 'tanda', 'acara', 'pola'];
  const JANGKAR = [['low', 'Low 1Y'], ['high', 'High 1Y'], ['ytd', 'Awal tahun'], ['acc', 'Akumulasi']]; let jk = store.get('avwap', 'low'); if (!JANGKAR.some((x) => x[0] === jk)) jk = 'low'; const jangkar = () => (jk === 'acc' ? EDGE.jangkar(cur?.s) ?? 'low' : jk);
  let ada = () => true, urut = [], fokus = null;
  const kotak = (w) => (w ? `<i class="kotakwarna" style="--w:${w === 'teks' ? 'currentColor' : `var(--${w})`}"></i>` : '');
  const kepingnya = (k) => `<button class="keping" data-lapis="${k}" aria-pressed="${!!LP[k]}">${kotak(I[k][3])}${PENDEK[k] || I[k][1]}</button>`;
  // Deret tombol di bawah grafik: pintu panel, yang menyala, lalu yang lain. Indikator baru muncul di sini hanya bila menyala
  function keping(s, plan) {
    ada = (k) => (k !== 'rencana' || plan) && (k !== 'pola' || POLA.punya(s)); urut = LAJURB.filter((k) => LP[k]); const l = SEMUA.map((x) => x[0]).filter(ada), on = l.filter((k) => LP[k]);
    return `<button class="keping in-p" data-act="indikator" aria-haspopup="dialog">${SVG}Indikator</button>${on.concat(LAMA.filter((k) => ada(k) && !LP[k])).map(kepingnya).join('')}`;
  }
  const SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';

  /* ---------- nyala dan padam ---------- */
  function pasang(k, on) {
    G.S.layer[k] = LP[k] = on; for (const b of $$(`[data-lapis="${k}"]`, LB)) b.setAttribute(b.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', on); if (k === 'avwap') { const e = $('.in-av', LB); if (e) e.hidden = !on; }
    if (on && !$(`#lapisan [data-lapis="${k}"]`, SB)) $('#lapisan .in-p', SB)?.insertAdjacentHTML('afterend', kepingnya(k));
  }
  function alih(k) {
    if (!G || !I[k]) return; const on = !G.S.layer[k]; if (on && LAJURB.includes(k) && !G.muat()) return toast('Layar terlalu pendek untuk panel ini'); pasang(k, on);
    if (LAJURB.includes(k)) { urut = urut.filter((x) => x !== k && LP[x]); if (on) { urut.push(k); const lepas = []; while (urut.length > G.muat()) { const x = urut.shift(); pasang(x, false); lepas.push(PENDEK[x] || I[x][1]); } if (lepas.length) toast(`${daftarKata(lepas)} dilepas, maksimal ${G.muat()} panel`); } }
    if (on && k === 'heikin' && LP.lilin) pasang('lilin', false); if (on && k === 'lilin' && LP.heikin) pasang('heikin', false);
    store.set('lapis', LP); G.minta(); buzz(4); tandai();
  }

  const TEKNIS = GRUP.slice(0, 5).flatMap((x) => x[1].map((y) => y[0])), isiPreset = (n) => PRESET[n][1].split(' ');
  const cocok = () => Object.keys(PRESET).find((n) => { const l = isiPreset(n); return TEKNIS.every((k) => !!LP[k] === l.includes(k)); });
  function tandai() { const c = cocok(); for (const b of $$('[data-inpre]', LB)) b.setAttribute('aria-pressed', b.dataset.inpre === c); }
  function preset(n) { if (!G || !PRESET[n]) return; const l = isiPreset(n); for (const k of TEKNIS) if (!!LP[k] !== l.includes(k)) pasang(k, l.includes(k)); urut = LAJURB.filter((k) => LP[k]); store.set('lapis', LP); G.minta(); buzz(6); tandai(); }

  /* ---------- panel ---------- */
  const AR = { '1': ['naik', 'Bullish'], '0': ['', 'Netral'], '-1': ['turun', 'Bearish'] }, harga = (v, q) => { const x = v / q; return cur.mk === 'us' ? F2.format(x) : F0.format(x); };
  function bacaan() { // kunci -> [kelas, teks]
    const o = {}; if (!G || !G.S.d || G.S.kosong) return o; const [d, r, x] = G.bacaan(), n = d.c.length - 1, q = d.q, sat = { D: 'hari', W: 'minggu', M: 'bulan' }[G.S.tf], tanpa = cur.sb ? (G.S.tf === 'D' ? +hist?.open || 0 : 1) : 0;
    for (const [k, a, v] of TK.baca(d, undefined, r, tanpa)) { if (!I[k]) continue; const [w, t] = AR[a]; o[k] = [w, /^m\d/.test(k) ? pct(v) : k === 'macd' || k === 'obv' ? t : k === 'bb' ? (v > 100 ? 'Di atas upper band' : v < 0 ? 'Di bawah lower band' : t) : `${F0.format(v)}, ${k === 'adx' ? (v < 20 ? 'tanpa tren' : t.toLowerCase()) : k === 'rsi' ? (v >= 70 ? 'overbought' : v <= 30 ? 'oversold' : t.toLowerCase()) : v >= 80 ? 'overbought' : v <= 20 ? 'oversold' : t.toLowerCase()}`]; }
    const st = INDH.baca('strend', d, x), ic = INDH.baca('ichi', d, x), vw = INDH.baca('vwap', d, x, n - tanpa), ha = INDH.baca('heikin', d, x), av = x.av(jangkar()), at = d.t[av.i], c = d.c[n], w = av.v[n];
    if (Number.isFinite(w)) o.avwap = [c > w ? 'naik' : c < w ? 'turun' : '', `${harga(w, q)}<small>${pct((c / w - 1) * 100)} sejak ${tglT(at)}</small>`];
    if (st) o.strend = [AR[st[0]][0], `${st[0] > 0 ? 'Uptrend' : 'Downtrend'} ${n - st[2] + 1} ${sat}`]; if (ic) o.ichi = [AR[ic[0]][0], ic[0] > 0 ? 'Di atas cloud' : ic[0] < 0 ? 'Di bawah cloud' : 'Di dalam cloud']; if (vw) o.vwap = [AR[vw[0]][0], harga(vw[1], q)]; if (ha && ha[0]) o.heikin = [AR[ha[0]][0], `${ha[1]} ${sat} ${ha[0] > 0 ? 'hijau' : 'merah'}`];
    return o;
  }
  const baris = ([k, n, t, w], b) => `<button class="in-b" role="switch" aria-checked="${!!G.S.layer[k]}" data-lapis="${k}"><span><b>${kotak(w)}${n}</b><small>${t}</small></span>${b ? `<em class="${b[0]}">${b[1]}</em>` : '<em></em>'}<i class="in-s" aria-hidden="true"></i></button>`;
  function buka() {
    if (!G || !cur || !G.S.pan || $('#ind', LB)) return; ACARA.tutup(); fokus = document.activeElement; const b = bacaan(), e = document.createElement('div'); e.id = 'ind'; e.className = 'ind'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Indikator');
    e.innerHTML = `<div class="in-k"><h2>Indikator</h2><small>${{ D: 'Harian', W: 'Mingguan', M: 'Bulanan' }[G.S.tf]}</small><button class="ikon" data-act="intutup" aria-label="Tutup">${ICON.x}</button></div><div class="in-l"><div class="geser in-pr" role="group" aria-label="Preset">${Object.entries(PRESET).map(([k, x]) => `<button class="keping" data-inpre="${k}">${x[0]}</button>`).join('')}</div>${GRUP.map(([n, l]) => { const m = l.filter((x) => ada(x[0])); return m.length ? `<h3>${n}</h3>${m.map((x) => baris(x, b[x[0]]) + (x[0] === 'avwap' ? `<div class="in-av" ${G.S.layer.avwap ? '' : 'hidden'}>${seg('inav', JANGKAR, jk)}</div>` : '')).join('')}` : ''; }).join('')}</div>`;
    LB.append(e); tandai(); $('.in-k .ikon', e).focus({ preventScroll: true }); buzz(5);
  }
  function tutup(langsung) { const e = $('#ind', LB); if (!e) return false; e.id = ''; if (langsung || hemat.matches) e.remove(); else { e.classList.add('pergi'); e.inert = true; setTimeout(() => e.remove(), 170); } if (fokus?.isConnected) fokus.focus({ preventScroll: true }); fokus = null; return true; }
  // Dari daftar alat: grafik penuh saham pertama di watchlist, atau yang transaksinya terbesar, langsung dengan panelnya
  function langsung() { const c = watch.find((x) => BY[x]) || DATA.stocks.filter((s) => s.mk === 'id' && !s.old).sort((a, b) => b.val - a.val)[0].s, h = Date.now(); openStock(c); const t = setInterval(() => { if (!isOpen || !cur || cur.s !== c || Date.now() - h > 9e3) return clearInterval(t); if (!G || G.S.kosong) return; clearInterval(t); besar(true); setTimeout(() => { if (cur?.s === c && G?.S.pan) buka(); }, 450); }, 120); }
  Object.assign(ACT, { indikator: buka, sorotindi: langsung, intutup: () => tutup() });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-inpre]'); if (b) return preset(b.dataset.inpre); const v = e.target.closest?.('[data-seg=inav] button')?.dataset.v; if (v && v !== jk) { jk = v; store.set('avwap', v); setSeg($('[data-seg=inav]', LB), v); const m = $('[data-lapis=avwap] em', $('#ind', LB)), t = bacaan().avwap; if (m && t) { m.className = t[0]; m.innerHTML = t[1]; } G?.minta(); buzz(4); } });
  document.addEventListener('pointerdown', (e) => { if ($('#ind', LB) && !e.target.closest?.('#ind') && !e.target.closest?.('#cv')) tutup(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#ind', LB)) { e.stopPropagation(); tutup(); } }, true);
  // Dari halaman saham: AVWAP dengan titik awal yang sama dengan Anchored Accumulation Cost
  const akumulasi = () => { jk = 'acc'; store.set('avwap', jk); pasang('avwap', true); store.set('lapis', LP); G.minta(); };
  return { akumulasi, keping, alih, tutup, buka, jangkar };
})();
