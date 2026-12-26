/* Valuation band 3 tahun di tab Fundamental. Hitungannya di band-hitung.js dan pipeline/band.cjs. */
'use strict';
/* Kanvas kecil yang dipakai bersama valuation band dan simulasi DCA: tajam di layar HP, ikut warna dan ukuran tampilan, dan hanya melukis kalau diminta */
const Kanvas = (cv, lukis) => {
  const g = cv.getContext('2d'), K = { cv, g, W: 0, H: 0, hu: 1, w: {}, raf: 0 }, cat = () => { const c = getComputedStyle(cv); for (const k of ['ink', 'redup', 'garis', 'naung', 'bidang', 'matahari', 'h1', 'm1', 'naik', 'turun', 'air', 'ungu', 'dasar', 'garis-sd']) K.w[k] = c.getPropertyValue('--' + k).trim(); K.hu = Math.min(1.3, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16); };
  K.minta = () => { K.raf ||= requestAnimationFrame(() => { K.raf = 0; if (!cv.isConnected) return; const k = Math.min(3, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); } K.W = W; K.H = H; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); lukis(K); }); };
  K.huruf = (px, tebal = 560) => { g.font = `${tebal} ${Math.max(12, px * K.hu)}px Mona, system-ui, sans-serif`; };
  K.garis = (x0, y0, x1, y1, warna, tebal = 1, putus = []) => { g.strokeStyle = warna; g.lineWidth = tebal; g.setLineDash(putus); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
  K.jalur = (n, X, Y, warna, tebal = 2, putus = []) => { g.strokeStyle = warna; g.lineWidth = tebal; g.lineJoin = 'round'; g.lineCap = 'butt'; g.setLineDash(putus); g.beginPath(); let on = false; for (let i = 0; i < n; i++) { const y = Y(i); if (y == null) { on = false; continue; } if (on) g.lineTo(X(i), y); else g.moveTo(X(i), y); on = true; } g.stroke(); g.setLineDash([]); };
  const amati = [new ResizeObserver(() => K.minta()), new MutationObserver(() => { cat(); K.minta(); })]; amati[0].observe(cv); amati[1].observe(document.documentElement, { attributes: true, attributeFilter: ['data-gelap', 'data-ukuran'] }); K.buang = () => { amati.forEach((x) => x.disconnect()); cancelAnimationFrame(K.raf); };
  cat(); document.fonts?.ready.then(() => K.minta()); return K;
};
/* Jari di atas grafik: x dikirim selama ditekan, null saat dilepas. Geser tegak tetap menggulir halaman.
   ubah: geserannya mengubah pilihan, jadi baru dipakai setelah jelas mendatar atau berupa ketukan, supaya menggulir halaman tidak ikut mengubahnya */
const jariGrafik = (cv, pakai, ubah) => { let on = false, x0 = null; cv.style.touchAction = 'pan-y'; cv.addEventListener('pointerdown', (e) => { if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} x0 = e.offsetX; on = !ubah; if (on) pakai(x0); }); cv.addEventListener('pointermove', (e) => { if (ubah && x0 != null && Math.abs(e.offsetX - x0) > 5) on = true; if (on || (!ubah && e.pointerType === 'mouse')) pakai(e.offsetX); }); cv.addEventListener('pointerup', () => { if (ubah && !on && x0 != null) pakai(x0); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(t, () => { on = false; x0 = null; pakai(null); }); };

const BAND = (() => {
  const NAMA = { pe: ['PER', 'EPS 12 bulan', 'EPS'], pb: ['PBV', 'Nilai buku/lembar', 'Nilai buku'] }, simpan = new Map(), LV = [2, 1, 0, -1, -2], sd = (z) => `${Math.abs(z) < .05 ? '' : z > 0 ? '+' : '−'}${F1.format(Math.abs(z))} SD`, kaliX = (v) => `${num(v)}x`;
  const SEBAB = { rugi: (p) => `Laba 12 bulan negatif di ${p}% periode, PER tidak bermakna.`, ekuitas: (p) => `Ekuitas negatif di ${p}% periode, PBV tidak bermakna.`, riwayat: (p) => `Riwayat harga dan laporan baru mencakup ${p}% dari 3 tahun.`, saham: () => 'Jumlah saham di sumber data tidak konsisten, rasio tidak ditampilkan.', terbit: () => 'Ada saham baru yang belum tercatat di laporan terakhir. Band tampil lagi setelah laporan berikutnya.', valuta: () => 'Laporan memakai mata uang yang tidak punya data kurs harian.', laporan: () => 'Laporan keuangan tidak lengkap atau sudah terlalu lama.' };
  const alasan = (d) => (SEBAB[d.x] || SEBAB.laporan)(d.p);
  let U = null, K = null, m = store.get('band', 'pe') === 'pb' ? 'pb' : 'pe', titik = -1, tampil = null, dari = null, dulu = null, ke = 0, raf = 0; const P = new Pegas(1), B = new Pegas(1); // P: pindah PER ke PBV, B: garis tumbuh saat pertama dibuka
  const wadah = () => (DATA.demo ? '' : '<div id="band-s"></div>'), tf = (o) => new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC', ...o }), FH = tf({ day: 'numeric' }), FB = tf(), tglB = (d) => FH.format(d * 864e5), bln = (t) => FB.format(Date.parse(t));

  /* Dipanggil saat tab Fundamental dibuka: hanya saham yang sedang dilihat yang diminta */
  // Berkas satu saham; dipakai juga oleh fair value dan tab Analisis. Yang sedang diminta tidak diminta dua kali
  const jalan = new Map();
  function ambil(s) {
    const j = simpan.get(s.s); if (j && j.at === DATA.at) return Promise.resolve(j.d); if (jalan.has(s.s)) return jalan.get(s.s); const at = DATA.at;
    const p = (async () => { const r = await fetch(`data/n/${encodeURIComponent(s.s)}.json`, { signal: batasWaktu(15e3) }); if (!r.ok) throw new Error(r.status); const d = await r.json(); if (!BANDH.utuh(d)) throw new Error('format'); simpan.set(s.s, { at, d }); return d; })().finally(() => jalan.delete(s.s)); jalan.set(s.s, p); return p;
  }
  const pita = (s, k = 'pe') => { const j = simpan.get(s.s), p = j && j.at === DATA.at && j.d[k]; return p && p.m > 0 && p.sd > 0 ? { m: p.m, sd: p.sd } : null; };
  async function buka() {
    const e = $('#band-s', SB), s = cur; if (!e || !s) return; if (e.dataset.siap) return K && K.minta(); const no = ++ke; e.dataset.siap = 1; m = store.get('band', 'pe') === 'pb' ? 'pb' : 'pe'; let j = simpan.get(s.s); if (!j || j.at !== DATA.at) { e.innerHTML = '<h2>Valuation band 3 tahun</h2><p class="keterangan vb-tunggu">Memuat riwayat valuasi</p>';
      try { j = { at: DATA.at, d: await ambil(s) }; } catch (x) { if (no === ke && e.isConnected) { delete e.dataset.siap; e.innerHTML = '<h2>Valuation band 3 tahun</h2><p class="keterangan">Riwayat valuasi belum bisa dimuat.</p><button class="tautan" data-act="bandulang">Coba lagi</button>'; } return; } }
    if (no !== ke || cur !== s || !e.isConnected) return; U = BANDH.urai(j.d, { p: s.p, day: s.day, usd: DATA.usd }); gambar(e, s);
  }
  function gambar(e, s) {
    K?.buang(); K = null; titik = -1; if (!U[m].ada && U[m === 'pe' ? 'pb' : 'pe'].ada) m = m === 'pe' ? 'pb' : 'pe'; const judul = '<h2>Valuation band 3 tahun</h2>';
    if (!U[m].ada) { e.innerHTML = `${judul}<p class="keterangan">${alasan(U.pe.x === 'rugi' ? U.pb : U.pe)}</p>`; return; }
    e.innerHTML = `${judul}${seg('bandm', [['pe', 'PER'], ['pb', 'PBV']], m)}<div id="vb-isi"><div class="vb-kini"><b id="vb-v"></b><span id="vb-z"></span><small id="vb-t"></small></div><dl class="vb-baca"><div><dt>Harga</dt><dd id="vb-p"></dd></div><div><dt id="vb-en"></dt><dd id="vb-e"></dd></div><div><dt>Laporan</dt><dd id="vb-l"></dd></div></dl>
    <canvas id="vb-g" class="penuh kunci" role="img"></canvas><p class="keterangan kecil" id="vb-k"></p></div><p class="keterangan" id="vb-x" hidden></p>
    <details class="lipat"><summary><b>Harga pada tiap level</b></summary><p class="keterangan">Kelipatan dikali <span id="vb-hn"></span> sekarang. Bukan target harga.</p><dl class="rinci" id="vb-hr"></dl></details><details class="lipat"><summary><b>Metodologi band</b></summary><ul class="butir"><li>Mean dan SD dari logaritma nilai harian 3 tahun.</li><li>Laporan dianggap terbit 60 hari setelah akhir kuartal${s.mk === 'us' ? '' : ', 100 hari untuk laporan tahunan'}. Kotak kecil di bawah grafik menandai laporan baru.</li><li>PER memakai laba bersih 12 bulan. Garis terputus saat laba negatif.</li>${U.k ? '<li>Laporan dalam USD dikonversi dengan kurs hari itu.</li>' : ''}</ul></details>`;
    K = Kanvas($('#vb-g', e), lukis); jariGrafik(K.cv, geser); pasang(false, s); B.x0 = hemat.matches ? 1 : 0; B.jalan = false; if (!hemat.matches) { B.menuju(1, { resp: .7 }); putarLukis(); }
  }
  const putarLukis = () => { cancelAnimationFrame(raf); const f = () => { K?.minta(); const t = performance.now(); if ((P.jalan && t - P.t0 < 700) || (B.jalan && t - B.t0 < 1100)) raf = requestAnimationFrame(f); else { P.henti(); B.henti(); P.x0 = B.x0 = 1; K?.minta(); } }; f(); };
  // Ganti PER ke PBV: garis level tetap di tempatnya karena sumbunya SD, garis datanya bergerak ke posisi baru
  function pasang(gerak) {
    const d = U[m], isi = $('#vb-isi', SB), x = $('#vb-x', SB); isi.hidden = !d.ada; x.hidden = d.ada; if (!d.ada) { x.textContent = alasan(d); return; }
    dari = gerak && tampil ? tampil.slice() : null; dulu = gerak && dulu ? dulu : null; P.x0 = 1; P.jalan = false; if (dari && !hemat.matches) { P.x0 = 0; P.menuju(1, { v: 0, resp: .42 }); putarLukis(); } else { dari = null; K.minta(); }
    $('#vb-en', SB).textContent = NAMA[m][1]; const y = BANDH.setahun(U, d); $('#vb-k', SB).innerHTML = `${y != null && y <= -10 ? `<b>${NAMA[m][2]} ${pct(y, 0)} YoY.</b> ` : ''}Band 3 tahun dari ${d.n} laporan. Di bawah −1 SD bukan berarti undervalued.`;
    $('#vb-hn', SB).textContent = NAMA[m][1].replace('Nilai', 'nilai'); $('#vb-hr', SB).innerHTML = LV.map((z) => `<dt>${z ? `${z > 0 ? '+' : '−'}${Math.abs(z)} SD` : 'Mean'}<small>${kaliX(BANDH.tingkat(d, z))}</small></dt><dd>${harga(cur, z)}</dd>`).join(''); const n = d.v.length - 1, s = cur; K.cv.setAttribute('aria-label', `${NAMA[m][0]} 3 tahun. ${d.v[n] ? `Sekarang ${kaliX(d.v[n])}, ${sd(d.z[n])} dari mean ${kaliX(d.m)}. Harga di mean ${harga(s, 0)}, di −1 SD ${harga(s, -1)}, di +1 SD ${harga(s, 1)}.` : `Sekarang tidak tersedia, mean ${kaliX(d.m)}.`}`); baca(-1, gerak);
  }
  const harga = (s, z) => { const h = BANDH.harga(U[m], z); return h == null ? '–' : hargaB(s, h); }, hargaB = (s, x) => (s.mk === 'us' ? F2.format(x) : num(Math.round(x)));
  function baca(i, halus) {
    const d = U[m], s = cur, k = i < 0 ? d.v.length - 1 : i, v = d.v[k], per = d.per[k], id = s.mk !== 'us'; if (!$('#vb-v', SB)) return;
    if (v) kejar($('#vb-v', SB), v, kaliX, !halus); else { const e = $('#vb-v', SB); cancelAnimationFrame(e.raf_); e.peg_ = null; e.textContent = 'n/a'; }
    $('#vb-z', SB).textContent = v ? `${sd(d.z[k])} dari mean ${kaliX(d.m)}` : m === 'pe' ? 'Laba 12 bulan negatif' : 'Ekuitas negatif'; $('#vb-t', SB).textContent = tglB(U.t[k]); $('#vb-p', SB).textContent = hargaB(s, U.c[k]); $('#vb-e', SB).textContent = per == null ? '–' : id && Math.abs(per) >= 100 ? num(Math.round(per)) : F2.format(per); $('#vb-l', SB).textContent = d.buku[k] ? bln(d.buku[k]) : '–';
  }
  const lane = () => 70 * K.hu, X = (i) => 12 + (i / (U.t.length - 1)) * (K.W - lane() - 18);
  function geser(x) {
    if (x == null) { if (titik >= 0) { titik = -1; baca(-1); K.minta(); } return; } const n = U.t.length - 1, i = Math.max(0, Math.min(n, Math.round(((x - 12) / (K.W - lane() - 18)) * n))); if (i === titik) return;
    const d = U[m], a = titik; titik = i; if (a >= 0 && (d.lap.some(([k]) => (a < k) !== (i < k)) || LV.some((z) => d.z[a] != null && d.z[i] != null && (d.z[a] < z) !== (d.z[i] < z)))) buzz(4); baca(i); K.minta();
  }
  function lukis({ g, W, H, w, hu, garis, jalur, huruf }) {
    const d = U && U[m]; if (!d || !d.ada || !cur) return; const x = Math.min(1, P.kini()[0]), n = U.t.length, z = d.z.map((v, i) => { const a = dari && dari[i]; return v == null ? null : a == null ? v : a + (v - a) * x; }); tampil = z;
    const ada = z.filter((v) => v != null), lo = Math.min(-2.35, Math.min(...ada) - .3), hi = Math.max(2.35, Math.max(...ada) + .3), bw = 24 * hu, atas = 4, Y = (v) => atas + ((hi - v) / (hi - lo)) * (H - bw - atas), R = W - lane(), jarak = Y(0) - Y(1);
    g.fillStyle = w.naung; g.fillRect(0, Y(1), R, Y(-1) - Y(1));
    // Tahun baru
    huruf(12); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = w.redup; U.t.forEach((t, i) => { if (!i) return; const a = new Date(U.t[i - 1] * 864e5).getUTCFullYear(), b = new Date(t * 864e5).getUTCFullYear(); if (a === b) return; garis(X(i), atas, X(i), H - bw, w.garis); if (X(i) < R - 34 * hu) g.fillText(b, X(i) + 2, H - bw / 2 + 3); });
    for (const v of LV) garis(0, Y(v), R, Y(v), v ? w['garis-sd'] || w.garis : w.redup, v ? 1 : 1.5, Math.abs(v) === 2 ? [4, 4] : []);
    // Nama level dan harga padanannya
    g.textAlign = 'right'; const rapat = jarak < 31 * hu; for (const v of LV) { const y = Y(v), h = kaliX(BANDH.tingkat(d, v)); g.globalAlpha = dari ? x : 1; huruf(12, 700); g.fillStyle = w.ink; g.fillText(h, W - 12, rapat ? y : y + 7.5 * hu); g.globalAlpha = 1; if (!rapat) { huruf(12); g.fillStyle = w.redup; g.fillText(v ? `${v > 0 ? '+' : '−'}${Math.abs(v)} SD` : 'Mean', W - 12, y - 7.5 * hu); } }
    garis(0, H - bw, R, H - bw, w.garis);
    g.save(); const tb = Math.min(1, B.kini()[0]); if (tb < 1) { g.beginPath(); g.rect(0, 0, 12 + (R - 6) * tb, H); g.clip(); }
    for (const [i] of d.lap) { g.fillStyle = titik >= 0 && d.buku[titik] === d.buku[i] ? w.ink : w.redup; g.fillRect(Math.round(X(i)) - 3, H - bw - 3, 6, 6); }
    jalur(n, X, (i) => (z[i] == null ? null : Y(z[i])), w.ink, 2); g.restore();
    const i = titik < 0 ? n - 1 : titik; if (titik >= 0) garis(X(i), atas, X(i), H - bw, w.ink, 1); if (z[i] != null && tb > .98) { g.fillStyle = w.dasar; g.fillRect(X(i) - 6, Y(z[i]) - 6, 12, 12); g.fillStyle = w.ink; g.fillRect(X(i) - 4, Y(z[i]) - 4, 8, 8); }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-seg=bandm] button'); if (!b || !U || b.dataset.v === m || !$('#vb-isi', SB)) return; const ada = U[m].ada; m = b.dataset.v; store.set('band', m); titik = -1; pasang(ada); });
  Object.assign(ACT, { bandulang: buka }); return { wadah, buka, ambil, pita };
})();
