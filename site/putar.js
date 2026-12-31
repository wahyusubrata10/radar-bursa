/* Mesin waktu pasar: satu dok waktu untuk heatmap, market breadth, dan RRG. Datanya data/putar.json (pipeline/putar.cjs), dimuat saat menu Pasar dibuka.
   p: letak waktu dalam minggu, boleh pecahan selama bergerak. Di ujung kanan (M.akhir) layar memakai data terkini seperti biasa. */
'use strict';
const PUTAR = (() => {
  const H = PUTARH, LAJU = 4, NAMA = { leading: 'Leading', weakening: 'Weakening', lagging: 'Lagging', improving: 'Improving' }, URUT = ['leading', 'weakening', 'lagging', 'improving'], WARNA = { leading: 'naik', weakening: 'matahari', lagging: 'turun', improving: 'air' };
  const PENDEK = { 'Konsumen Non-Primer': 'Kons. Non-Primer', 'Konsumen Primer': 'Kons. Primer' };
  const IK = { putar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12-7.500z" fill="currentColor"/></svg>', jeda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.500"/></svg>' };
  let J = null, gagal = false, janji = null, coba = 0, M = null, p = 0, tuju = null, main = false, seret = false, raf = 0, tl = 0, masaLama = null, iLama = -1, pLama = -1, laluLama = false, C = null;
  const punya = {}, fT = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), fB = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }), tgl = (t) => fT.format(t * 864e5);
  const i = () => Math.round(p), lalu = () => !!M && i() < M.akhir, mg = (t) => Math.floor((t + 3) / 7);

  /* ---------- data ---------- */
  const utuhM = (m) => m && Number.isFinite(m.t0) && Array.isArray(m.dt) && m.dt.length > 60 && Array.isArray(m.ix) && m.ix.length === m.dt.length + 1 && m.awal >= 0 && m.awal < m.dt.length - 1 && m.s && m.k, utuhP = (j) => utuhM(j.id) && j.id.b && ['a50', 'a200', 'ad', 'nh', 'nl'].every((k) => Array.isArray(j.id.b[k]) && j.id.b[k].length === j.id.b.dt.length + 1);
  function siapkan(mk) {
    if (punya[mk]) return punya[mk]; const m = J && J[mk]; if (!utuhM(m)) return null; const t = H.tanggal(m.t0, m.dt), n = t.length, malas = (o) => { const isi = {}; return (k) => (isi[k] ??= H.urai(o[k], n)); };
    const o = { mk, t, n, awal: m.awal, akhir: n - 1, ix: m.ix, lix: m.ix.map(Math.log), kode: Object.keys(m.s), sek: Object.keys(m.k), s: malas(m.s), k: malas(m.k) };
    if (m.b) { const bt = H.tanggal(m.b.t0, m.b.dt); let j = 0, q = 0; o.b = { ...m.b, t: bt, x: bt.map((d) => { while (j < n - 1 && t[j] < d) j++; return j && d < t[j] ? j - 1 + (d - t[j - 1]) / (t[j] - t[j - 1]) : j; }), di: t.map((d) => { while (q + 1 < bt.length && bt[q + 1] <= d) q++; return q; }) }; }
    return (punya[mk] = o);
  }
  const mkAktif = () => (ui.petak === 'peta' ? ui.pmk || 'id' : ui.petak === 'sektor' && DATA.us ? ui.skm || 'id' : 'id');
  // Pindah pasar tetap di minggu yang sama
  const sinkron = () => { const mk = mkAktif(); if (M && M.mk === mk) return M; const m = siapkan(mk); if (m) { if (M && lalu()) { const w = mg(M.t[i()]); let k = m.akhir - 1; while (k > m.awal && mg(m.t[k]) > w) k--; p = k; } else p = m.akhir; tuju = null; } M = m; iLama = pLama = -1; return M; };
  async function muat() {
    if (janji || !DATA) return janji; const basi = J && J.id.t0 + J.id.dt.reduce((a, b) => a + b, 0) < Date.parse(DATA.id.day) / 864e5; if (J && !(basi && Date.now() - coba > 6e5)) return;
    coba = Date.now(); janji = kecil('putar', 1, utuhP); const j = await janji; janji = null; gagal = !j && !J; if (j) { J = j; for (const k in punya) delete punya[k]; const l = lalu() ? M.t[i()] : 0; M = null; sinkron(); if (l && M) { let k = M.akhir - 1; while (k > M.awal && M.t[k] > l) k--; p = k; } } segar();
  }

  /* ---------- heatmap ---------- */
  const minggon = () => (ui.masa === 'm' ? 4 : 1), nilaiDi = (c, k) => (!M || k >= M.akhir ? (BY[c] ? BY[c][ui.masa] : null) : H.ubah(M.s(c), k, minggon()));
  const rataDi = (l, k) => rataSektor(l.map((c) => BY[c]).filter(Boolean), (s) => nilaiDi(s.s, k)), siap = () => { if (J) sinkron(); return M; };
  const nilai = (c) => { siap(); return nilaiDi(c, M ? i() : 0); }, rata = (l) => { siap(); return rataDi(l, M ? i() : 0); };
  const angka = {}, rgb = (s) => { if (angka[s]) return angka[s]; const g = (rgb.g ||= document.createElement('canvas').getContext('2d')); g.fillStyle = '#000'; g.fillStyle = s; const h = g.fillStyle; return (angka[s] = h[0] === '#' ? [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)) : (h.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number)); };
  const campur = (a, b, f) => { if (a === b || f <= 0) return a; const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, k) => Math.round(v + (y[k] - v) * f)).join(',')})`; };
  // Dipanggil peta.js untuk tiap petak. Di antara dua minggu warnanya berbaur; saham yang belum tercatat dibiarkan kosong
  const isian = (l, w, tahap) => { if (!siap() || p >= M.akhir) return null; const a = Math.floor(p), f = p - a, v = (k) => (l.length > 1 ? rataDi(l, k) : nilaiDi(l[0], k)), wr = (x) => (x == null ? cat().naung : w.p[tahap(x)]); return f < .01 ? wr(v(a)) : campur(wr(v(a)), wr(v(a + 1)), f); };
  const keping = () => (ui.pmk === 'us' && DATA.us ? '' : `<button class="keping" data-act="kelebar" id="dk-lb" ${M && M.b ? '' : 'hidden'}>${kataLebar()}</button>`), kataLebar = () => { const m = siapkan('id'); if (!m || !m.b || !M) return ''; const v = m.b.a200[m.b.di[M.mk === 'id' ? i() : m.akhir]]; return `${v == null ? 'n/a' : v + '%'} saham > MA200`; };

  /* ---------- dok waktu ---------- */
  const cat = () => { if (C) return C; const c = getComputedStyle(document.documentElement), v = (k) => c.getPropertyValue('--' + k).trim(); C = { hu: parseFloat(c.fontSize) / 16 || 1 }; for (const k of ['dasar', 'naung', 'ink', 'redup', 'garis', 'naik', 'turun', 'matahari', 'air']) C[k] = v(k); return C; };
  const dok = () => `<div id="dok"><div class="dk-a"><span><b id="dk-tgl">&nbsp;</b><small id="dk-ket">Memuat data historis</small></span><button class="pil gelap" data-act="kekini" id="dk-kini">Hari ini</button></div><div class="dk-b"><button class="ikon" data-act="putarwaktu" id="dk-main" aria-label="Putar">${IK.putar}</button><div id="dk-jalur" role="slider" tabindex="0" aria-label="Geser waktu"><canvas aria-hidden="true"></canvas><i class="dk-g"></i></div></div></div>`;
  const TEPI = 8, kanvas = (c) => { const w = c.clientWidth, h = c.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (!w || !h) return null; c.width = Math.round(w * r); c.height = Math.round(h * r); const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.lineJoin = 'round'; return [g, w, h]; };
  const X = (k, w, kiri = 0) => kiri + TEPI + ((k - M.awal) / (M.akhir - M.awal)) * (w - kiri - 2 * TEPI);
  const huruf = (n, b = 560) => `${b} ${n * cat().hu}px ${FONT}`;
  function tahun(g, w, y, kiri = 0, atas = 0) { // garis dan angka tahun, sejajar di dok dan di semua grafik breadth
    const c = cat(); g.font = huruf(12); g.textAlign = 'center'; for (let k = M.awal + 1; k <= M.akhir; k++) { const a = new Date(M.t[k] * 864e5).getUTCFullYear(); if (a === new Date(M.t[k - 1] * 864e5).getUTCFullYear()) continue; const x = Math.round(X(k, w, kiri)) + .5; g.strokeStyle = c.garis; g.lineWidth = 1; g.beginPath(); g.moveTo(x, atas); g.lineTo(x, y - (atas ? 0 : 14 * c.hu)); g.stroke(); const t = g.measureText(a).width / 2; if (!atas && x > kiri + t && x < w - t) { g.fillStyle = c.redup; g.fillText(a, x, y - 1); } }
  }
  function gambarJalur() { const c = $('#dk-jalur canvas'), q = c && M && kanvas(c); if (!q) return; const [g, w, h] = q, k = cat(), b = h - 17 * k.hu, l = M.ix.slice(M.awal), a = Math.min(...l), z = Math.max(...l); tahun(g, w, h); g.strokeStyle = k.redup; g.lineWidth = 1.5; g.beginPath(); l.forEach((v, j) => { const x = X(M.awal + j, w), y = 4 + (1 - (v - a) / (z - a)) * (b - 8); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
  function teksDok() {
    const k = i(), l = lalu(), t = $('#dk-tgl'); if (!t || !M) return; const ub = (M.ix[k] / M.ix[k - 1] - 1) * 100, live = !l && ui.petak === 'peta' && M.mk === 'id'; t.textContent = live ? tgl(Date.parse(DATA.id.day) / 864e5) : tgl(M.t[k]);
    $('#dk-ket').textContent = l ? `${Math.round((M.t[M.akhir] - M.t[k]) / 7)} minggu lalu, ${namaIndeks(M.mk)} ${F0.format(M.ix[k])} (${pct(ub)})` : `${live && !/^Closing/.test(sejakData(DATA)) ? `Data ${jam(DATA.jalan || DATA.at)}` : 'Closing terakhir'}, ${namaIndeks(M.mk)} ${F0.format(live ? DATA.id.ix.p : M.ix[k])}`;
    const s = $('#dk-jalur'); s.setAttribute('aria-valuemin', M.awal); s.setAttribute('aria-valuemax', M.akhir); s.setAttribute('aria-valuenow', k); s.setAttribute('aria-valuetext', l ? `${tgl(M.t[k])}, data historis` : 'Terkini'); const b = $('#dk-lb'); if (b) { b.textContent = kataLebar(); b.hidden = !M.b; }
  }
  // Masuk atau keluar dari masa lalu: seluruh layar Pasar ditandai, dan return 1 hari diganti 1 minggu karena datanya mingguan
  function tandai() {
    const l = lalu(), el = $('.petak'); if (!el) return; el.classList.toggle('lalu', l && !$('#dok').hidden); if (l === laluLama) return; laluLama = l; const kena = l ? ui.masa === 'd' : masaLama; if (kena && ui.petak === 'peta' && tab === 'peta') PT.foto(); if (l && ui.masa === 'd') { masaLama = 'd'; ui.masa = 'w'; } else if (!l && masaLama) { ui.masa = masaLama; masaLama = null; } kepingMasa(); if (kena) pLama = -1;
  }
  const kepingMasa = () => $$('[data-pf=masa]').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.k === ui.masa); b.hidden = b.dataset.k === 'd' && lalu(); }), kiniSaja = () => { if (lalu()) toast(`Data terkini, bukan ${tgl(M.t[i()])}`); };
  const ikonMain = () => { const b = $('#dk-main'); if (b) { b.innerHTML = main ? IK.jeda : IK.putar; b.setAttribute('aria-label', main ? 'Jeda' : 'Putar'); } };

  /* ---------- satu bingkai ---------- */
  const minta = () => { raf ||= requestAnimationFrame(bingkai); };
  const berhenti = () => { if (!main) return; main = false; ikonMain(); if (M) tuju = Math.min(M.akhir, Math.ceil(p)); minta(); };
  function bingkai(t) {
    raf = 0; if (!M) return; const dt = tl ? Math.min(64, t - tl) / 1000 : 1 / 60; tl = t;
    if (main) { if (isOpen || document.hidden || tab !== 'peta') berhenti(); else if (hemat.matches) { bingkai.j = (bingkai.j || 0) + dt; if (bingkai.j >= .5) { bingkai.j = 0; p = Math.min(M.akhir, i() + 1); } } else p = Math.min(M.akhir, p + dt * LAJU); if (p >= M.akhir && main) { main = false; ikonMain(); buzz(6); } }
    else if (tuju != null) { const d = tuju - p; p = hemat.matches || Math.abs(d) < .02 ? tuju : p + d * (1 - Math.exp(-dt * 16)); if (p === tuju) tuju = null; }
    lukis(); const lanjutR = rrgTampil() && RR.gambar(dt); if (main || tuju != null || lanjutR) minta(); else { tl = 0; if (rrgTampil()) RR.daftar(); }
  }
  function lukis() {
    const k = i(), baru = k !== iLama, bl = baru && iLama >= 0 && M.t[iLama] !== undefined && fB.format(M.t[k] * 864e5) !== fB.format(M.t[iLama] * 864e5); if (seret && bl) buzz(4); tandai();
    const s = $('#dk-jalur'), g = $('.dk-g', s); if (s && s.clientWidth) g.style.transform = `translate3d(${X(p, s.clientWidth)}px,0,0)`; if (baru) teksDok();
    if (ui.petak === 'peta' && p !== pLama) PT.warnai(baru || pLama < 0); if (ui.petak === 'lebar') LB2.kini(baru); iLama = k; pLama = p;
  }
  const ke = (x, langsung) => { if (!M) return; x = Math.max(M.awal, Math.min(M.akhir, x)); if (langsung) { p = x; tuju = null; } else tuju = x; minta(); };
  // Jari di jalur atau di grafik breadth: letak jari = letak waktu, lalu menepi ke minggu terdekat saat dilepas
  function geserWaktu(el, kiri, tegak) {
    let id = null, x0 = 0, y0 = 0; const di = (e) => { const r = el.getBoundingClientRect(); return M.awal + ((e.clientX - r.left - kiri - TEPI) / (r.width - kiri - 2 * TEPI)) * (M.akhir - M.awal); };
    el.addEventListener('pointerdown', (e) => { if (!M || (e.pointerType === 'mouse' && e.button)) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; if (!tegak) { berhenti(); seret = true; try { el.setPointerCapture(id); } catch (x) {} ke(di(e), Math.abs(di(e) - p) < 6); } });
    el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; if (!seret) { const dx = Math.abs(e.clientX - x0); if (dx < 7 || dx < Math.abs(e.clientY - y0)) return; berhenti(); seret = true; try { el.setPointerCapture(id); } catch (x) {} } ke(di(e), true); });
    const lepas = (e) => { if (e.pointerId !== id) return; id = null; if (seret) { seret = false; ke(Math.round(tuju ?? p)); } else if (e.type === 'pointerup' && Math.hypot(e.clientX - x0, e.clientY - y0) < 7) { berhenti(); ke(Math.round(di(e))); } }; for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, lepas);
  }

  /* ---------- market breadth ---------- */
  const LB2 = (() => {
    const KIRI = 52, blok = (id, j, nilai, ket) => `<section class="bagian"><div class="kepala lb-j"><h2>${j}</h2><span class="lb-n">${nilai}</span></div><div class="lb-k" id="${id}"><canvas role="img" aria-label="${j}"></canvas><i class="lb-g"></i></div>${ket ? `<p class="keterangan kecil">${ket}</p>` : ''}</section>`;
    function isi() {
      const e = $('#lebar'); if (!e) return; if (!M || !M.b) { e.innerHTML = kosong(); return; } if (e.dataset.t !== String(M.t[M.akhir]) || !$('#lb-a', e)) { e.dataset.t = M.t[M.akhir]; const v = M.b.a200.filter((x) => x != null), dari = fB.format(M.t[M.awal] * 864e5);
        e.innerHTML = `<div class="isi" style="padding-bottom:0"><div class="lb-s"><h2 id="lb-0"></h2><p class="keterangan" id="lb-00"></p></div>${blok('lb-a', '% di atas MA', '<span><i class="g1"></i>MA50 <b id="lb-1"></b></span><span><i class="g2"></i>MA200 <b id="lb-2"></b></span>', `Dari ${M.b.n} saham aplikasi, bukan seluruh BEI. Rentang MA200 sejak ${dari}: ${Math.min(...v)}–${Math.max(...v)}%.`)}${blok('lb-b', 'Advance-decline line', '<b id="lb-3"></b>', `Kumulatif saham naik dikurangi turun, sejak ${dari}.`)}${blok('lb-c', 'New high / new low', '<span class="naik" id="lb-4"></span><span class="turun" id="lb-5"></span>', 'Closing tertinggi dan terendah 250 hari, jumlah saham.')}</div>`; for (const k of $$('.lb-k', e)) geserWaktu(k, KIRI, true); }
      gambar(); kini(true);
    }
    const sumbu = (g, w, y, t) => { const c = cat(); g.strokeStyle = c.garis; g.lineWidth = 1; g.beginPath(); g.moveTo(KIRI, Math.round(y) + .5); g.lineTo(w, Math.round(y) + .5); g.stroke(); g.fillStyle = c.redup; g.font = huruf(12); g.textAlign = 'right'; g.fillText(t, KIRI - 8, y + 4 * c.hu); };
    const garis = (g, w, l, Y, wr, tb) => { g.strokeStyle = wr; g.lineWidth = tb; g.beginPath(); let nyala = false; l.forEach((v, j) => { if (v == null) { nyala = false; return; } const x = X(M.b.x[j], w, KIRI); nyala ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); nyala = true; }); g.stroke(); };
    function gambar() {
      const c = cat(), P = 7 * c.hu; let q = kanvas($('#lb-a canvas')); if (!q) return; { const [g, w, h] = q, Y = (v) => P + (1 - v / 100) * (h - 2 * P); tahun(g, w, h, KIRI, .01); for (const v of [0, 50, 100]) sumbu(g, w, Y(v), v + '%'); garis(g, w, M.b.a50, Y, c.air, 1.25); garis(g, w, M.b.a200, Y, c.ink, 2); }
      q = kanvas($('#lb-b canvas')); if (q) { const [g, w, h] = q, a = Math.min(0, ...M.b.ad), z = Math.max(0, ...M.b.ad), Y = (v) => P + (1 - (v - a) / (z - a || 1)) * (h - 2 * P), s = [500, 1000, 2000, 5000, 10000].find((x) => (z - a) / x <= 3.5) || 20000; tahun(g, w, h, KIRI, .01); for (let v = Math.ceil(a / s) * s; v <= z; v += s) sumbu(g, w, Y(v), F0.format(v).replace('-', '−')); garis(g, w, M.b.ad, Y, c.ink, 2); }
      q = kanvas($('#lb-c canvas')); if (q) { const [g, w, h] = q, a = Math.max(5, ...M.b.nl), z = Math.max(5, ...M.b.nh), Y = (v) => P + (1 - (v + a) / (z + a)) * (h - 2 * P), lb = Math.max(1, (w - KIRI) / M.b.t.length - .3); tahun(g, w, h, KIRI, .01); sumbu(g, w, Y(z), F0.format(z)); sumbu(g, w, Y(-a), F0.format(a)); const n0 = Math.round(Y(0)); for (const [l, k, wr] of [[M.b.nh, 1, c.naik], [M.b.nl, -1, c.turun]]) { g.fillStyle = wr; l.forEach((v, j) => { if (v) { const y = Y(v * k); g.fillRect(X(M.b.x[j], w, KIRI) - lb / 2, Math.min(y, n0), lb, Math.abs(n0 - y)); } }); } sumbu(g, w, n0, '0'); }
    }
    function kini(teks) { const a = $('#lb-a'); if (!a || !M.b) return; const x = X(p, a.clientWidth, KIRI); for (const g of $$('#lebar .lb-g')) g.style.transform = `translate3d(${x}px,0,0)`; if (!teks) return; const b = M.b, k = b.di[i()], s = (v, e = '') => (v == null ? 'n/a' : F0.format(v).replace('-', '−') + e); { const v = b.a200[k]; $('#lb-0').textContent = v == null ? 'Breadth n/a' : v < 30 ? 'Breadth lemah' : v > 70 ? 'Breadth kuat' : 'Breadth sedang'; $('#lb-00').textContent = v == null ? '' : `${v}% saham di atas MA200. Konvensi: lemah < 30%, kuat > 70%.`; } $('#lb-1').textContent = s(b.a50[k], '%'); $('#lb-2').textContent = s(b.a200[k], '%'); $('#lb-3').textContent = s(b.ad[k]); $('#lb-4').textContent = `${s(b.nh[k])} high`; $('#lb-5').textContent = `${s(b.nl[k])} low`; }
    return { isi, gambar, kini };
  })();
  const kosong = () => (gagal ? `<div class="isi" style="padding-top:1.2rem"><div class="kosong" style="padding-inline:var(--tepi)"><b>Data historis belum tersedia</b>Periksa internet, lalu coba lagi.</div><div style="margin-top:.8rem"><button class="pil" data-act="muatputar">Coba lagi</button></div></div>` : '<div class="isi"><p class="keterangan" style="padding-top:1.2rem">Memuat data historis</p></div>');

  /* ---------- RRG ---------- */
  const rrgTampil = () => ui.petak === 'sektor' && ui.skt === 'rrg' && !!$('#rrg');
  // Kode saham yang dipegang, riil dan simulasi. Dihitung di HP dan tidak memicu permintaan data
  const pegang = () => { const o = new Set(W.pos.map((x) => x.s)); try { if (asliAda()) for (const s of new Set(AS.tx.map((t) => t.s))) if (posisiRiil(s)) o.add(s); } catch (e) {} return o; };
  const RR = (() => {
    let isiK = [], pilih = null, R = 3, lahir = null, L = {}, milik = new Set(), sorot = null, arahan = null, tenang = '', rapi = false;
    const judul = () => (pilih === '*' ? 'Posisi Anda' : pilih || 'Semua sektor');
    function susun() { // titik yang digambar: semua sektor, saham di satu sektor, atau saham yang dipegang
      milik = pegang(); const ada = M.kode.filter((c) => BY[c]), jd = (id, n, l, m) => ({ id, n, r: H.rrg(l, M.lix), m }); if (pilih === '*' && !ada.some((c) => milik.has(c))) pilih = null; if (pilih && pilih !== '*' && !M.sek.includes(pilih)) pilih = null;
      isiK = pilih ? ada.filter((c) => (pilih === '*' ? milik.has(c) : BY[c].sec === pilih)).map((c) => jd(c, c, M.s(c), milik.has(c))) : M.sek.map((s) => jd(s, PENDEK[s] || s, M.k(s), ada.some((c) => BY[c].sec === s && milik.has(c)))); isiK.sort((a, b) => b.m - a.m || (a.id < b.id ? -1 : 1));
      R = 2; for (const q of isiK) for (let k = M.awal; k < M.n; k++) if (q.r.x[k] != null && q.r.y[k] != null) R = Math.max(R, Math.abs(q.r.x[k] - 100), Math.abs(q.r.y[k] - 100)); R *= 1.05; L = {};
    }
    function bangun(e, mk) {
      e.innerHTML = `<div class="rr-atas">${pilihan(mk)}</div>${M ? `<div class="rr-nav" id="rr-nav"></div><div id="rrg"><canvas role="img" aria-label="Relative Rotation Graph. Daftar yang sama ada di bawahnya."></canvas></div><p class="keterangan kecil rr-ket">Posisi relatif terhadap ${namaIndeks(mk)}, bukan prediksi rotasi.<br>Ekor 3 minggu, 8 minggu saat ditahan.<span id="rr-m"></span></p><div id="rr-l"></div>` : kosong()}`; if (!M) return;
      const c = $('#rrg'); c.addEventListener('pointerdown', (ev) => { sorot = dekat(ev); if (sorot) minta(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(t, () => { if (sorot) { sorot = null; minta(); } }); c.addEventListener('click', (ev) => { const q = dekat(ev); if (q) buka(q); });
    }
    function tampil(e, mk) { sinkron(); if (M) { milik = pegang(); if (e.dataset.mk !== mk) pilih = null; } const y = e.scrollTop; e.dataset.mk = mk; bangun(e, mk); if (!M) return; susun(); nav(); tenang = ''; e.scrollTop = y; daftar(); minta(); }
    function nav() { const n = M.kode.filter((c) => BY[c] && milik.has(c)).length, e = $('#rr-nav'); if (!e) return; e.innerHTML = `${pilih ? `<button class="keping" data-act="rrgsemua">Semua sektor</button><b>${esc(judul())}</b>` : `<b>${M.sek.length} sektor</b>`}${n && !pilih ? `<button class="keping" data-act="rrgposisi">Posisi Anda ${n}</button>` : ''}<button class="keping" data-act="rrgbaca">Metode</button>`; const m = $('#rr-m'); if (m) m.textContent = n && pilih !== '*' && isiK.some((q) => q.m) ? (pilih ? ' Titik berbingkai: posisi Anda.' : ' Titik berbingkai: sektor posisi Anda.') : ''; }
    // Saham lahir dari titik sektornya, supaya terlihat dari mana asalnya
    function masuk(k) { const a = k && isiK.find((q) => q.id === k), z = a && H.letak(a.r, p); pilih = k; susun(); nav(); lahir = hemat.matches ? null : { x: z ? z[0] : 100, y: z ? z[1] : 100, e: 0 }; tenang = ''; daftar(); buzz(5); $('#sektor').scrollTo({ top: 0, behavior: hemat.matches ? 'auto' : 'smooth' }); minta(); }
    const buka = (q) => { if (pilih) { buzz(5); berhenti(); openStock(q.id); kiniSaja(); } else masuk(q.id); };
    const dekat = (ev) => { const r = $('#rrg').getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let b = null, m = 26; for (const q of isiK) { const l = L[q.id]; if (!l || l.hx == null) continue; const a = Math.hypot(x - l.hx, y - l.hy), t = l.a > .4 ? Math.hypot(Math.max(l.lx - x, 0, x - l.lx - l.w), Math.max(l.ly - y, 0, y - l.ly - l.h)) + 1 : 99, d = Math.min(a, t); if (d < m) { m = d; b = q; } } return b; };
    function gambar(dt) {
      const el = $('#rrg canvas'), w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w || !h) return false; if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); } const g = el.getContext('2d'), c = cat(), hu = c.hu, kaki = 18 * hu, b = h - kaki, px = (v) => w / 2 + ((v - 100) / R) * (w / 2), py = (v) => b / 2 - ((v - 100) / R) * (b / 2); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
      // Empat kuadran: warna rata tipis, garis 100 sebagai batas
      g.globalAlpha = .1; for (const [k, x, y] of [['improving', 0, 0], ['leading', 1, 0], ['lagging', 0, 1], ['weakening', 1, 1]]) { g.fillStyle = c[WARNA[k]]; g.fillRect((x * w) / 2, (y * b) / 2, w / 2, b / 2); } g.globalAlpha = 1; g.strokeStyle = c.garis; g.lineWidth = 1; g.beginPath(); for (let v = Math.ceil(100 - R); v <= 100 + R; v++) { if (v === 100) continue; const x = Math.round(px(v)) + .5, y = Math.round(py(v)) + .5; g.moveTo(x, 0); g.lineTo(x, b); g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); g.strokeStyle = c.redup; g.beginPath(); g.moveTo(Math.round(w / 2) + .5, 0); g.lineTo(Math.round(w / 2) + .5, b); g.moveTo(0, Math.round(b / 2) + .5); g.lineTo(w, Math.round(b / 2) + .5); g.stroke();
      g.font = huruf(12); g.fillStyle = c.redup; g.textAlign = 'center'; for (let v = Math.ceil(100 - R); v <= 100 + R; v++) if (px(v) > 70 * hu && px(v) < w - 16 * hu) g.fillText(v, px(v), h - 4); const yM = (w < 345 * hu ? 34 : 17) * hu; g.textAlign = 'left'; g.fillText('RS-Ratio', 6, h - 4); g.fillText('RS-Momentum', w / 2 + 6, yM);
      const lr = [], pjk = (k, kn, bw) => { g.font = huruf(13, 700); g.fillStyle = c.redup; g.textAlign = kn ? 'right' : 'left'; const t = g.measureText(NAMA[k]).width; g.fillText(NAMA[k], kn ? w - 8 : 8, bw ? b - 8 : 17 * hu); lr.push([kn ? w - 10 - t : 0, bw ? b - 22 * hu : 0, kn ? w : t + 10, bw ? b : 22 * hu]); }; pjk('improving'); pjk('leading', 1); pjk('lagging', 0, 1); pjk('weakening', 1, 1); lr.push([w / 2, yM - 17 * hu, w / 2 + 92 * hu, yM + 5 * hu]);
      let gerak = false, e = 1; if (lahir) { lahir.e = Math.min(1, lahir.e + dt / .42); e = 1 - (1 - lahir.e) ** 3; if (lahir.e >= 1) lahir = null; else gerak = true; } const di = (x, y) => (lahir ? [px(lahir.x + (x - lahir.x) * e), py(lahir.y + (y - lahir.y) * e)] : [px(x), py(y)]);
      const T = []; for (const q of isiK) { const z = H.letak(q.r, p), l = (L[q.id] ||= { k: -1, a: 0 }); if (!z) { l.hx = null; l.a = 0; l.k = -1; continue; } const [x, y] = di(...z); l.hx = x; l.hy = y; if (l.hu !== hu) { g.font = huruf(12.5, q.m ? 760 : 640); l.w = g.measureText(q.n).width; l.h = 15 * hu; l.hu = hu; } T.push({ q, l, x, y, w: l.w, h: l.h, j: q.m ? 7 : 5, k: l.k, kd: H.kuadran(...z) }); }
      const gelap = document.documentElement.hasAttribute('data-gelap'); for (const t of T) { const k = H.ekor(t.q.r, p, sorot === t.q ? H.EKOR : 3).map((a) => di(a[0], a[1])), redam = sorot ? (sorot === t.q ? 1 : .15) : isiK.length > 14 && !t.q.m ? .5 : 1; g.strokeStyle = t.kd === 'weakening' && !gelap ? c.ink : c[WARNA[t.kd]]; g.lineWidth = sorot === t.q ? 2.5 : isiK.length > 14 ? 1.25 : 1.75; for (let a = 1; a < k.length; a++) { g.globalAlpha = redam * e * (gelap ? .2 + .7 * (a / (k.length - 1)) ** 1.6 : .06 + .74 * (a / (k.length - 1)) ** 1.6); g.beginPath(); g.moveTo(...k[a - 1]); g.lineTo(...k[a]); g.stroke(); } g.globalAlpha = 1; }
      const diam = !main && !seret && tuju == null && !lahir; if (!diam) rapi = false; else if (!rapi) { rapi = true; for (const t of T) t.k = -1; } /* begitu waktu berhenti, label kembali ke tempat terdekat */ const pos = H.label(T, [3, 3, w - 3, b - 3], lr), lj = hemat.matches ? 1 : 1 - Math.exp(-dt * 14);
      T.forEach((t, n) => { const l = t.l, u = pos[n], dx = u.x - t.x, dy = u.y - t.y; l.k = u.k; if (u.k >= 0) { if (l.a < .02 || l.dx == null) { l.dx = dx; l.dy = dy; } l.dx += (dx - l.dx) * lj; l.dy += (dy - l.dy) * lj; if (Math.abs(dx - l.dx) + Math.abs(dy - l.dy) > .4) gerak = true; } const A = u.k >= 0 ? 1 : 0; l.a += (A - l.a) * lj; if (Math.abs(A - l.a) > .02) gerak = true; else l.a = A; l.lx = t.x + (l.dx || 0); l.ly = t.y + (l.dy || 0);
        const redam = sorot && sorot !== t.q ? .3 : 1; if (l.k > 7 && l.a > .1) { g.globalAlpha = .85 * l.a * redam; g.strokeStyle = c.redup; g.lineWidth = 1; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(Math.max(l.lx, Math.min(l.lx + l.w, t.x)), Math.max(l.ly + 2, Math.min(l.ly + l.h - 2, t.y))); g.stroke(); } });
      for (const t of T) { const redam = sorot && sorot !== t.q ? .3 : 1; g.globalAlpha = redam; if (t.q.m) { g.fillStyle = c.ink; g.beginPath(); g.arc(t.x, t.y, 7.5, 0, 7); g.fill(); g.fillStyle = c.dasar; g.beginPath(); g.arc(t.x, t.y, 5.75, 0, 7); g.fill(); } else { g.fillStyle = c.dasar; g.beginPath(); g.arc(t.x, t.y, 6, 0, 7); g.fill(); } g.fillStyle = c[WARNA[t.kd]]; g.beginPath(); g.arc(t.x, t.y, 4.25, 0, 7); g.fill(); }
      g.textAlign = 'left'; for (const t of T) { const l = t.l; if (l.a < .02) continue; g.font = huruf(12.5, t.q.m ? 760 : 640); g.globalAlpha = l.a * (sorot && sorot !== t.q ? .3 : 1); g.lineWidth = 3; g.strokeStyle = c.dasar; g.strokeText(t.q.n, l.lx, l.ly + 11.5 * hu); g.fillStyle = c.ink; g.fillText(t.q.n, l.lx, l.ly + 11.5 * hu); } g.globalAlpha = 1; return gerak;
    }
    function daftar() { // daftar yang sama dengan grafik, ditulis ulang hanya saat waktu berhenti
      const e = $('#rr-l'); if (!e || !M) return; const k = i(), kunci = `${M.mk}|${pilih}|${k}`; if (kunci === tenang) return; tenang = kunci; const l = isiK.map((q) => ({ q, x: q.r.x[k], y: q.r.y[k], a: H.kuadran(q.r.x[k - H.EKOR], q.r.y[k - H.EKOR]), b: H.kuadran(q.r.x[k], q.r.y[k]) })), ada = l.filter((x) => x.b).sort((a, b) => URUT.indexOf(a.b) - URUT.indexOf(b.b) || b.x - a.x), tanpa = l.length - ada.length;
      e.innerHTML = `<div class="rr-jd"><span>8 minggu lalu → ${lalu() ? 'saat itu' : 'terakhir'}</span><span>Ratio</span><span>Mom.</span></div>${ada.map(({ q, x, y, a, b }) => `<button class="rr-b" ${pilih ? `data-open="${esc(q.id)}"` : `data-rsek="${esc(q.id)}"`}><b>${esc(q.id)}${q.m ? '<i class="cap">Posisi</i>' : ''}</b><span>${F1.format(x)}</span><span>${F1.format(y)}</span><small><i style="background:var(--${WARNA[b]})"></i>${a && a !== b ? `${NAMA[a]} → ` : ''}${NAMA[b]}</small></button>`).join('')}${tanpa ? `<p class="keterangan kecil" style="padding:.6rem var(--tepi)">${tanpa} saham belum punya riwayat 27 minggu.</p>` : ''}`;
    }
    const baca = () => openSheet(`<h2>Metode RRG</h2><p class="keterangan">Relative Rotation Graph: relative strength terhadap ${namaIndeks(M ? M.mk : 'id')}, data mingguan.</p><dl class="rinci" style="margin-top:.6rem"><dt>Leading<small>Ratio &gt; 100, momentum &gt; 100</small></dt><dd>Kuat, menguat</dd><dt>Weakening<small>Ratio &gt; 100, momentum &lt; 100</small></dt><dd>Kuat, melemah</dd><dt>Lagging<small>Ratio &lt; 100, momentum &lt; 100</small></dt><dd>Lemah, melemah</dd><dt>Improving<small>Ratio &lt; 100, momentum &gt; 100</small></dt><dd>Lemah, menguat</dd></dl><h2>Rumus</h2><ul class="butir"><li>RS = ln(harga / indeks).</li><li>RS-Ratio = 100 + z-score RS, 14 minggu.</li><li>RS-Momentum = 100 + z-score RS-Ratio, 14 minggu.</li><li>Indeks sektor bobot sama, tanpa dividen.</li></ul><p class="halus">Pendekatan, bukan rumus JdK asli. Dalam uji 5 tahun, sektor Leading unggul 1,5% atas Lagging dalam 4 minggu lalu berbalik dalam 12 minggu, dan belum signifikan setelah koreksi jumlah uji. Pakai sebagai peta, bukan sinyal.</p>`, { auto: true, label: 'Metode RRG', ulang: baca });
    return { tampil, gambar, daftar, masuk, baca, pilih: () => pilih, segar: () => { tenang = ''; } };
  })();
  const pilihan = (mk) => `<div class="rr-p ${DATA.us ? '' : 'satu'}">${seg('skt', [['daftar', 'Daftar'], ['rrg', 'RRG']], ui.skt)}${DATA.us ? seg('skm', [['id', 'Indonesia'], ['us', 'Amerika']], mk) : ''}</div>`;
  const sektor = (e, mk) => { if (ui.skt !== 'rrg') { delete e.dataset.mk; return false; } if (J) sinkron(); RR.tampil(e, mk); return true; };

  /* ---------- pemasangan ---------- */
  ui.skt = store.get('skt', 'daftar') === 'rrg' ? 'rrg' : 'daftar';
  // Dipanggil peta() tiap kali layar Pasar disusun ulang: data baru, pindah bagian, atau putar.json baru tiba
  function segar() {
    const d = $('#dok'); if (!d) return; if (J) sinkron(); const perlu = !['ringkas', 'dunia', 'movers'].includes(ui.petak) && !(ui.petak === 'sektor' && ui.skt !== 'rrg'); d.hidden = !perlu || gagal || (!!J && !M); $('#lebar').hidden = ui.petak !== 'lebar'; if (ui.petak !== 'peta' || !perlu) berhenti();
    const pi = $('#pi .skala'); if (pi && !$('#dk-lb')) pi.insertAdjacentHTML('afterend', keping()); if (ui.petak === 'lebar') LB2.isi(); if (ui.petak === 'sektor' && ui.skt === 'rrg' && !$('#rrg') && $('#sektor').firstChild) gambarSektor(); if (!M) { $('.petak').classList.remove('lalu'); return; } iLama = pLama = -1; kepingMasa(); tandai(); if (!d.hidden) gambarJalur(); minta();
  }
  function pasang() {
    const s = $('#dk-jalur'); geserWaktu(s, 0, false); s.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }[e.key], u = e.key === 'Home' ? M?.awal : e.key === 'End' ? M?.akhir : n && M ? Math.round(tuju ?? p) + n : null; if (u == null) return; e.preventDefault(); berhenti(); ke(u); });
    const v = $('#v-peta'), cek = () => { if (v.inert) { if (main || lalu()) { main = false; ikonMain(); if (M) ke(M.akhir, true); } } else muat(); }; new MutationObserver(cek).observe(v, { attributes: true, attributeFilter: ['inert'] }); if (!v.inert) cek(); // keluar dari Pasar selalu kembali ke kondisi terkini
    const ulang = () => { C = null; if (!M || !$('#dok')) return; gambarJalur(); if (ui.petak === 'lebar') LB2.isi(); iLama = pLama = -1; minta(); }; new MutationObserver(ulang).observe(document.documentElement, { attributes: true, attributeFilter: ['data-gelap', 'data-ukuran'] }); new ResizeObserver(ulang).observe(s); new ResizeObserver(() => { if (rrgTampil() || ui.petak === 'lebar') ulang(); }).observe(v); document.fonts?.ready.then(ulang);
  }
  const mulai = () => { if (!M) return; if (main) return berhenti(); if (i() >= M.akhir) p = Math.max(M.awal, M.akhir - 52); tuju = null; main = true; tl = 0; bingkai.j = 0; ikonMain(); buzz(6); minta(); };
  Object.assign(ACT, { putarwaktu: mulai, kekini: () => { berhenti(); buzz(5); if (M) ke(M.akhir); }, kelebar: tutupDulu(() => bukaPetak('lebar')), kerrg: tutupDulu(() => { ui.skt = 'rrg'; bukaPetak('sektor'); }), muatputar: () => { coba = 0; gagal = false; segar(); muat(); }, rrgsemua: () => RR.masuk(null), rrgposisi: () => RR.masuk('*'), rrgbaca: RR.baca, kesektor: () => { if (isOpen) closeSheet(); ui.skt = 'daftar'; bukaPetak('sektor'); } });
  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.rsek) RR.masuk(d.rsek); else if (d.pf) { if (d.pf === 'masa') masaLama = null; segar(); } else if (d.v && b.parentNode.dataset.seg === 'skt') { ui.skt = d.v; store.set('skt', d.v); gambarSektor(); $('#sektor').scrollTop = 0; segar(); } else if (d.v && b.parentNode.dataset.seg === 'skm') segar(); });
  return { kiniSaja, dok, pasang, segar, nilai, rata, isian, keping, sektor, pilihan, ke, muat, S: () => ({ p, i: M ? i() : null, akhir: M?.akhir, awal: M?.awal, main, lalu: lalu(), mk: M?.mk, t: M ? M.t[i()] : null }) };
})();
