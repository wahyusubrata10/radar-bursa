/* Tab Analisis di halaman saham: ringkasan, bull case, bear case, yang perlu dipantau, tanya data, dan peers. Aturannya di analisis-hitung.js; isinya data yang sama dengan tab lain */
'use strict';
const ANALISIS = (() => {
  const H = ANALISISH; let ke = 0, X = null, topik = null, luas = {};
  // Ringkasan di atas Report Card, rinciannya di bawah
  const wadah = () => `<div id="an-r"></div>${RAPOR.wadah()}<div id="an-s"></div>`;
  async function buka() {
    const e = $('#an-s', SB), s = cur; if (!e || !s || e.dataset.siap === String(DATA.at)) return; const no = ++ke; if (!e.innerHTML) { topik = null; luas = {}; $('#an-r', SB).innerHTML = '<p class="keterangan an-tunggu">Menyusun dari laporan, valuasi, dan harga</p>'; e.innerHTML = ' '; }
    const [k, r, n] = await Promise.all([KEU.ambil(s), RAPOR.ambil(s), BAND.ambil(s)].map((p) => p.then((v) => v, (x) => (x.message === '404' ? null : undefined)))), gagal = [k, r, n].includes(undefined); if (no !== ke || cur !== s || !e.isConnected) return;
    X = { s, a: RAPOR.angka(s), k: k || null, band: n ? { pe: BAND.pita(s, 'pe'), pb: BAND.pita(s, 'pb') } : null, lapor: LAPOR && LAPOR.d[s.s] ? LAPOR.d[s.s].b : null, berita: beritaBerat(s)[0] || null }; if (!gagal) e.dataset.siap = DATA.at; /* ada yang gagal dimuat: dicoba lagi saat tab dibuka lagi */
    gambar(e, gagal); STRATEGI.isiSaham(s, r || null);
  }
  const butir = (l, jn) => { const buka1 = luas[jn], t = buka1 ? l : l.slice(0, 4); return `${t.map((o) => `<button class="an-b" data-loncat="${o.ke}"><b>${esc(o.t)}</b><span>${esc(o.d)}</span></button>`).join('')}${l.length > 4 ? `<button class="tautan" data-anluas="${jn}" aria-expanded="${!!buka1}">${buka1 ? 'Ringkas' : `${l.length - 4} faktor lain`}</button>` : ''}`; };
  // Tombol yang mengarah ke tab yang sedang dibuka tidak ada gunanya: menggulir ke Report Card
  const kasus = (n, l, jn, kosong) => `<div class="an-k ${jn}"><h3>${n}<span>${l.length}</span></h3>${l.length ? butir(l, jn) : `<p class="keterangan">${kosong}</p>`}</div>`;
  function gambar(e, gagal) {
    const s = X.s, r = H.ringkas(X), k = H.kasus(X), p = H.pantau(X, wib()); const ulang = gagal ? '<p class="keterangan">Sebagian data belum bisa dimuat, analisis belum lengkap.</p><button class="tautan" data-act="anulang">Coba lagi</button>' : '', kosong = (t) => (gagal ? 'Belum lengkap, sebagian data gagal dimuat.' : t); if (!r && !k.bull.length && !k.bear.length) { $('#an-r', SB).innerHTML = ulang || '<p class="keterangan an-tunggu">Data belum cukup untuk dianalisis.</p>'; e.innerHTML = ''; return; }
    $('#an-r', SB).innerHTML = (r ? `<p class="an-r">${r.t}</p><p class="keterangan">${r.i}</p>` : '') + ulang;
    e.innerHTML = `${kasus('Bull case', k.bull, 'bull', kosong('Aturan ini tidak menemukan faktor pendukung.'))}${kasus('Bear case', k.bear, 'bear', kosong('Aturan ini tidak menemukan faktor risiko. Bukan berarti tanpa risiko.'))}
    ${p.length ? `<h2>Yang perlu dipantau</h2><dl class="rinci an-p">${p.map(([a, b, c]) => `<dt>${esc(a)}<small>${esc(b)}</small></dt><dd>${esc(c)}</dd>`).join('')}</dl>` : ''}
    <h2>Tanya data ${s.s}</h2><form class="an-f" id="an-f"><input id="an-q" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="Contoh: apakah dividennya aman" aria-label="Pertanyaan tentang ${s.s}"><button class="ikon" type="submit" aria-label="Tanya">${ICON.cari}</button></form>
    <div class="geser an-c">${Object.entries(H.TOPIK).map(([t, n]) => `<button class="keping" data-antopik="${t}" aria-pressed="${t === topik}">${n}</button>`).join('')}</div><div id="an-j" aria-live="polite"></div><div id="an-g"></div>${peers(s)}
    <p class="halus an-kaki">Disusun otomatis dengan aturan tetap dari data di aplikasi ini. Bukan rekomendasi investasi.</p>`; if (topik) jawab(topik);
  }
  function jawab(t, asal) {
    const e = $('#an-j', SB); if (!e || !X) return; topik = t; $$('[data-antopik]', SB).forEach((b) => b.setAttribute('aria-pressed', b.dataset.antopik === t)); if (!t) { e.innerHTML = asal ? `<div class="an-j"><b>Belum bisa dijawab dari data yang ada</b><p>Topik yang tersedia: ${Object.values(H.TOPIK).join(', ')}.</p></div>` : ''; return; }
    const s = X.s, kb = t === 'gerak' && BERITA ? kabarnya(s).filter((n) => !BUKAN.includes(n.j) && Date.parse(s.day) - n.d < 3 * 864e5).sort((a, b) => b.d - a.d)[0] : null, pl = rencana(s), a = H.jawab(X, t, { gerak: kalimatGerak(s), kabar: kb ? `Berita terkait: ${kb.t}` : '', plan: pl && s.v !== 'hindari' ? `Area entry ${rtg(pl.lo, pl.hi)}, stop loss ${num(pl.cut)}, target ${num(pl.t1)}.` : s.no || '' });
    const tab = a && a.ke !== 'usaha' && $(`.loncat [data-loncat="${a.ke}"]`, SB); e.innerHTML = `<div class="an-j"><small>${H.TOPIK[t]}</small>${a ? `<b>${esc(a.j)}</b>${a.l.map((x) => `<p>${esc(x)}</p>`).join('')}${tab ? `<button class="tautan" data-loncat="${a.ke}">Buka ${tab.textContent}</button>` : ''}` : '<b>Data tidak tersedia</b><p>Sumber data belum memuat angka untuk topik ini.</p>'}</div>`;
  }
  // Emiten sesektor dengan market cap terdekat, tanpa yang tidak likuid
  function peers(s) {
    if (!(s.f.mc > 0)) return ''; const l = Object.values(BY).filter((x) => x.s !== s.s && x.mk === s.mk && x.sec === s.sec && !x.tp && !x.old && x.f.mc > 0).sort((a, b) => Math.abs(Math.log(a.f.mc / s.f.mc)) - Math.abs(Math.log(b.f.mc / s.f.mc))).slice(0, 5); if (l.length < 2) return ''; const v = (x, f) => (x == null ? '–' : f(x)), kali = (x) => v(x, (y) => (y > 0 ? (y >= 100 ? F0 : F1).format(y) + 'x' : 'rugi'));
    const brs = (x) => `<${x === s ? 'div' : `button data-open="${x.s}"`} class="ku-b ${x === s ? 'inti' : ''}"><span><b class="kode">${x.s}</b></span><b>${v(x.f.mc, (y) => { const m = x.mk === 'us' ? y / DATA.usd : y; return m >= 1e12 ? `${(m >= 1e14 ? F0 : m >= 1e13 ? F1 : F2).format(m / 1e12)} T` : `${F0.format(m / 1e9)} M`; })}</b><b>${x.f.pe == null && x.f.nm < 0 ? 'rugi' : kali(x.f.pe)}</b><b>${kali(x.f.pb)}</b><b>${v(x.f.roe, (y) => pct(y, 0).replace('+', ''))}</b><b>${RAPOR.persen(x) == null ? '–' : RAPOR.persen(x) + '%'}</b></${x === s ? 'div' : 'button'}>`;
    return `<h2>Peers, ${esc(s.sec)}</h2><div class="ku-t an-peer" style="--n:5"><div class="ku-h"><span>Emiten</span><b>Mkt cap</b><b>PER</b><b>PBV</b><b>ROE</b><b>Lulus</b></div>${[s, ...l].sort((a, b) => b.f.mc - a.f.mc).map(brs).join('')}</div><p class="halus">Market cap terdekat di sektornya, ${s.mk === 'us' ? 'dalam USD' : 'dalam rupiah'} (T: triliun, M: miliar). Lulus: persen kriteria Report Card.</p>`;
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b || !cur) return; const d = b.dataset; if (d.antopik) { buzz(4); const q = $('#an-q', SB); if (q) q.value = ''; jawab(topik === d.antopik ? null : d.antopik); } else if (d.anluas) { luas[d.anluas] = !luas[d.anluas]; buzz(4); const y = b.getBoundingClientRect().top, w = b.closest('.an-k'), k = H.kasus(X)[d.anluas]; w.innerHTML = w.querySelector('h3').outerHTML + butir(k, d.anluas); const n = $(`[data-anluas="${d.anluas}"]`, w); if (!luas[d.anluas]) SB.scrollTop += n.getBoundingClientRect().top - y; n.focus({ preventScroll: true }); } });
  document.addEventListener('submit', (e) => { if (e.target.id !== 'an-f') return; e.preventDefault(); const q = $('#an-q', SB), t = q.value.trim(); if (!t) return; q.blur(); jawab(H.topik(t), t); });
  ACT.anulang = () => { const e = $('#an-s', SB); if (e) { delete e.dataset.siap; buzz(4); buka(); } }; return { wadah, buka };
})();
