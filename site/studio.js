/* Chart Studio: alat di grafik penuh. Compare (sampai tiga pembanding dalam satu skala persen) dan Replay (grafik diputar per hari, dengan simulasi beli dan jual). Hitungannya di studio-hitung.js */
'use strict';
const STUDIO = (() => {
  const H = STUDIOH, WARNA = ['air', 'matahari', 'ungu'], MULAI = [[66, '3 bln'], [130, '6 bln'], [250, '1 thn'], [500, '2 thn']], LAJU = [[600, '1x'], [250, '2x'], [90, '4x']];
  let mode = null, B = [], cariB = '', R = null, no = 0; const el = () => $('#studio', SB), simpan = new Map();
  // Selama ada Fibonacci, trading plan dan S/R disembunyikan supaya levelnya terbaca. Pilihan lapisan yang tersimpan tidak berubah
  const lapisFib = () => { if (!G) return; const f = G.S.gambar.some((x) => x.j === 'f'); for (const k of ['rencana', 'lantai']) { G.S.layer[k] = !f && !G.S.fokus && !!LP[k]; $(`[data-lapis=${k}]`, SB)?.setAttribute('aria-pressed', G.S.layer[k]); } G.minta(); };
  const tombol = () => { for (const k of ['banding', 'ulang']) $(`[data-studio="${k}"]`, SB)?.setAttribute('aria-pressed', mode === k); LB.classList.toggle('ulang', mode === 'ulang'); LB.classList.toggle('bandingkan', mode === 'banding'); };

  /* ---------- Compare ---------- */
  async function deret(code) {
    if (simpan.has(code)) return simpan.get(code); let d;
    if (code === 'IHSG') { if (!RW) await ambilRiwayat(); if (!RW) throw new Error('ihsg'); d = { t: RW.ihsg.map((x) => Date.parse(x[0]) / 864e5), c: RW.ihsg.map((x) => x[1]) }; }
    else { const r = await fetch(`data/s/${encodeURIComponent(code)}.json`, { signal: batasWaktu(12e3) }); if (!r.ok) throw new Error(r.status); const h = uraiLilin(await r.json()), lama = panjang; d = h; try { panjang = null; d = (await muatPanjang({ s: code }, h, () => true)) || h; } catch (e) {} finally { panjang = lama; } d = { t: d.t, c: d.c }; }
    simpan.set(code, d); return d;
  }
  const saran = () => { const s = cur, q = cariB.trim().toUpperCase(), sudah = (c) => c === s.s || B.some((x) => x.s === c), l = Object.values(BY).filter((x) => x.mk === s.mk && !sudah(x.s)); if (q) return [...('IHSG'.startsWith(q) && s.mk === 'id' && !sudah('IHSG') ? ['IHSG'] : []), ...l.filter((x) => x.s.startsWith(q)).sort((a, b) => b.val - a.val), ...l.filter((x) => !x.s.startsWith(q) && x.n.toUpperCase().includes(q)).sort((a, b) => b.val - a.val)].map((x) => x.s || x).slice(0, 8); return [...(s.mk === 'id' && !sudah('IHSG') ? ['IHSG'] : []), ...l.filter((x) => x.sec === s.sec && !x.tp && !x.old).sort((a, b) => b.val - a.val).slice(0, 6).map((x) => x.s)]; };
  const kepingB = () => `${B.map((x) => `<button class="keping st-ada" data-stbuang="${x.s}" aria-label="Lepas ${x.s}"><i class="kotakwarna" style="--w:var(--${x.w})"></i>${x.s}${ICON.x}</button>`).join('')}${B.length < 3 ? saran().map((c) => `<button class="keping" data-sttambah="${c}">+ ${c}</button>`).join('') : ''}`;
  function layarB() { const e = el(); if (!e) return; e.innerHTML = `<div class="st-cari"><input id="st-q" type="search" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" placeholder="Kode" aria-label="Tambah saham pembanding" value="${esc(cariB)}" ${B.length >= 3 ? 'disabled' : ''}><div class="geser" id="st-k">${kepingB()}</div></div>`; }
  // fokus: kode yang baru ditambah, atau kosong sesudah melepas. Kolom Kode tidak difokuskan supaya papan ketik tidak muncul
  const pasangB = (fokus = '') => { G?.banding(B); const k = $('#st-k', SB), q = $('#st-q', SB); if (q) q.disabled = B.length >= 3; if (k) { k.innerHTML = kepingB(); ($(`[data-stbuang="${fokus}"]`, k) || $('button', k))?.focus({ preventScroll: true }); } };
  async function tambah(code) { const s = cur, n = ++no; if (B.length >= 3 || B.some((x) => x.s === code)) return; buzz(5); try { const d = await deret(code); if (cur !== s || mode !== 'banding' || B.length >= 3 || B.some((x) => x.s === code)) return; B.push({ s: code, w: WARNA.find((w) => !B.some((x) => x.w === w)), t: d.t, c: d.c }); cariB = ''; const q = $('#st-q', SB); if (q) q.value = ''; pasangB(code); } catch (e) { if (cur === s && n === no) toast(`Data ${code} belum bisa dimuat`); } }

  /* ---------- Replay ---------- */
  const kini = () => R.d.t.length && { p: R.d.c[R.i] / R.d.q, t: R.d.t[R.i] }, tglR = (t) => new Date(t * 864e5).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  // Hari tanpa volume: tidak ada yang bisa dibeli atau dijual. Batang terakhir dikecualikan karena volumenya bisa belum lengkap
  const diam = () => R.i < R.d.c.length - 1 && !(R.d.vol[R.i] > 0);
  const persenR = (v) => `<b class="${kls(v)}">${pct(v)}</b>`;
  function kepalaR() { const k = kini(), a = R.i ? R.d.c[R.i - 1] / R.d.q : k.p; $('#px').textContent = money(k.p, cur.mk); $('#pc').innerHTML = `${tglR(k.t)}, ${arah((k.p / a - 1) * 100)}`; tulisOHLC(-1); G.cv.setAttribute('aria-label', `Replay ${cur.s}, ${tglR(k.t)}, harga ${num(k.p)}`); }
  function layarR() {
    const e = el(); if (!e || !R) return; const h = H.hasil(R.buku, kini().p, R.awal), habis = R.i >= R.d.c.length - 1, jalan = !!R.jam;
    if (!$('#st-m', e)) e.innerHTML = `<p class="st-h" id="st-h" aria-live="off"></p><div class="st-m" id="st-m"><button class="ikon" data-act="stmain" id="st-p"></button><button class="pil" data-act="stmaju">+1 hari</button><button class="pil emas" data-act="stdagang" id="st-d"></button></div><div class="alatgr">${seg('stlaju', LAJU, R.laju)}</div><div class="alatgr">${seg('stmulai', MULAI.filter(([n]) => n < R.d.c.length - 20), R.dari)}</div>`;
    $('#st-h', e).innerHTML = `${R.buku.pos ? `Posisi ${persenR(h.terbuka)}. ` : ''}Total ${persenR(h.total)}, buy &amp; hold ${persenR(h.tahan)}.${h.n ? ` ${h.n} transaksi, win rate ${F0.format((h.menang / h.n) * 100)}%.` : ''}${diam() ? ' Tidak ada transaksi hari ini.' : ''}`;
    const p = $('#st-p', e); p.innerHTML = jalan ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12-7.500z"/></svg>'; p.setAttribute('aria-label', jalan ? 'Jeda' : 'Putar'); p.disabled = $('[data-act=stmaju]', e).disabled = habis; $('#st-d', e).textContent = R.buku.pos ? 'Jual' : 'Beli'; $('#st-d', e).disabled = diam() || (habis && !R.buku.pos);
  }
  const gambarR = () => { if (!R || G !== R.g) return hentiR(); G.S.gambar = R.buku.pos ? [{ j: 'h', v: R.buku.pos.p, n: 'Entry' }] : []; G.S.jejak = [...R.buku.tx.flatMap((x) => [[R.d.t[x.a], 1], [R.d.t[x.b], -1]]), ...(R.buku.pos ? [[R.d.t[R.buku.pos.i], 1]] : [])]; G.ganti(H.potong(R.d, R.i + 1)); kepalaR(); layarR(); };
  const jeda = () => { if (R) { clearInterval(R.jam); R.jam = 0; } };
  function maju() { if (!R || G !== R.g || !isOpen) return hentiR(); if (R.i >= R.d.c.length - 1) { jeda(); return layarR(); } R.i++; gambarR(); if (R.i >= R.d.c.length - 1) { jeda(); layarR(); toast('Replay sampai data terakhir'); } }
  const putar = () => { jeda(); R.jam = setInterval(() => { if (!document.hidden) maju(); }, R.laju); };
  function mulaiR(n) { jeda(); R.dari = n; R.i = Math.max(20, R.d.c.length - 1 - n); R.awal = kini().p; R.buku = H.buku(cur.mk === 'us' ? { b: FEE.b, s: FEE.s } : FEE); const e = el(); if (e) e.innerHTML = ''; gambarR(); G.tampil(Math.min(100, R.i + 1, Math.floor((G.cv.clientWidth - 74) / 4))); }
  async function bukaR() {
    const s = cur, g = G; let d = hist; try { d = (await muatPanjang(s)) || hist; } catch (e) {} if (cur !== s || G !== g || !G.S.pan || mode !== 'ulang') return; if (!d || d.c.length < 60) { mode = null; tombol(); el().innerHTML = ''; return toast('Data historis belum cukup untuk Replay'); }
    R = { g, d, label: G.cv.getAttribute('aria-label'), asli: G.S.asli, plan: G.S.plan, garis: G.S.gambar, layer: { ...G.S.layer }, laju: LAJU[0][0], i: 0, buku: null, jam: 0 }; Object.assign(G.S.layer, { rencana: false, lantai: false }); G.S.plan = null; G.S.gambar = []; const ada = MULAI.filter(([n]) => n < d.c.length - 20); mulaiR((ada.find(([n]) => n === 130) || ada[0] || [Math.floor(d.c.length / 2)])[0]);
  }
  function hentiR() { if (!R) return; const x = R; jeda(); R = null; if (G !== x.g) return; G.S.plan = x.plan; G.S.gambar = x.garis; G.S.jejak = null; if (x.label) G.cv.setAttribute('aria-label', x.label); Object.assign(G.S.layer, x.layer); G.ganti(x.asli); setChg(); }

  /* ---------- pintu ---------- */
  function pakai(k) {
    if (!G || !cur || G.S.kosong) return; const dulu = mode; if (G.S.alat) { G.alat(G.S.alat); tandaAlat(); } if (dulu === 'ulang') hentiR(); if (dulu === 'banding') { B = []; G.banding(null); setChg(); } mode = dulu === k ? null : k; tombol(); const e = el(); if (e) e.innerHTML = ''; buzz(5);
    if (mode === 'banding') { cariB = ''; layarB(); } else if (mode === 'ulang') { e.innerHTML = '<p class="st-h">Memuat riwayat</p>'; bukaR(); }
  }
  function saat(on) { if (on) { mode = null; B = []; tombol(); lapisFib(); tandaAlat(); return; } hentiR(); if (B.length) G?.banding(null); mode = null; B = []; const e = el(); if (e) e.innerHTML = ''; tombol(); lepasFib(); }
  const lepasFib = () => { if (G) { G.S.layer.rencana = G.S.layer.lantai = true; G.minta(); } };
  // Fibonacci dari gerakan terbesar di rentang yang tampak. Ujungnya bisa digeser; ketuk lagi untuk melepas
  function fibo() {
    if (!G || !cur || G.S.kosong) return; const l = G.S.gambar, i = l.findIndex((x) => x.j === 'f'); if (i >= 0) { l.splice(i, 1); tulisGaris(cur, l); lapisFib(); tandaAlat(); return toast('Fibonacci dilepas'); }
    const [w0, w1] = G.tampak(), T = G.S.d.t, d = G.S.asli, i0 = w0 ? d.t.findIndex((t) => t > T[w0 - 1]) : 0, i1 = d.t.findLastIndex ? d.t.findLastIndex((t) => t <= T[w1]) : d.t.filter((t) => t <= T[w1]).length - 1, x = H.ayunan(d, i0, i1); /* dari batang harian, supaya tanggal swing tepat juga di 1W dan 1M */ if (!x) return toast('Rentang terlalu pendek'); const u = (p) => [d.t[p.i], p.v / d.q]; l.push({ j: 'f', a: u(x[0]), b: u(x[1]) }); tulisGaris(cur, l); lapisFib(); tandaAlat(); buzz(8); toast('Geser titik untuk mengubah swing');
  }
  // Angka saat jari menahan grafik. true: sudah ditulis di sini
  function baca(i) {
    if (mode === 'ulang' && R) { if (i < 0) kepalaR(); return i < 0; } if (mode !== 'banding' || !B.length || i < 0) return false; const [i0, i1] = G.tampak(), d = G.S.d, L = [{ s: cur.s, f: d.c, w: 'ink' }, ...B.map((x) => ({ s: x.s, f: x.f || H.selaras(d.t, x), w: x.w }))], m = H.mulai(L.map((x) => x.f), i0, i1);
    $('#px').textContent = tglR(d.t[i]); $('#pc').textContent = ''; $('#ohlc').innerHTML = L.map((x, k) => { const v = H.persen(x.f, m[k], i); return `<i class="kotakwarna" style="--w:var(--${x.w})"></i>${x.s} <b>${v == null ? '–' : pct(v)}</b>`; }).join(' '); return true;
  }
  Object.assign(ACT, { gfib: fibo, stmain: () => { if (!R) return; if (R.jam) { jeda(); layarR(); } else { putar(); layarR(); } buzz(5); }, stmaju: () => { if (!R) return; jeda(); maju(); buzz(3); }, stdagang: () => { if (!R || diam()) return; const p = kini().p; R.buku = R.buku.pos ? H.jual(R.buku, R.i, p) : H.beli(R.buku, R.i, p); buzz(10); gambarR(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b || !cur) return; const d = b.dataset, sg = b.parentNode?.dataset?.seg; if (d.studio) pakai(d.studio); else if (d.sttambah) tambah(d.sttambah); else if (d.stbuang) { B = B.filter((x) => x.s !== d.stbuang); buzz(4); pasangB(); } else if (R && sg === 'stlaju') { R.laju = +d.v; if (R.jam) putar(); } else if (R && sg === 'stmulai') mulaiR(+d.v); });
  document.addEventListener('input', (e) => { if (e.target.id !== 'st-q') return; cariB = e.target.value; const k = $('#st-k', SB); if (k) k.innerHTML = kepingB(); });
  document.addEventListener('keydown', (e) => { if (e.target.id !== 'st-q' || e.key !== 'Enter') return; const c = saran()[0]; if (cariB.trim() && c) tambah(c); e.target.blur(); });
  // Lembar ditutup dengan usapan atau diganti isinya: grafiknya sudah dibuang, jadi cukup keadaannya yang dikembalikan
  function lepas() { jeda(); R = null; mode = null; B = []; cariB = ''; tombol(); }
  return { saat, lepas, garis: () => (R && G === R.g ? R.garis : null), /* daftar asli selama Replay */ baca, aktif: () => mode };
})();
