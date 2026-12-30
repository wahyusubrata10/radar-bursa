/* Chart Twin: 40 potongan chart paling mirip di riwayat BEI sejak 2005 ditumpuk di atas chart saham ini, lalu dibuka ke 60 hari sesudahnya.
   Ringkasan semua saham dari data/twin.json; data/t/KODE.json hanya diminta saat saham itu dibuka. Hitungannya di twin-hitung.js dan pipeline/twin.cjs */
'use strict';
const TWIN = (() => {
  const H = TWINH, simpan = new Map(), jalan = new Map(), LEBAR = [[20, '1 bulan'], [60, '3 bulan'], [120, '6 bulan']], URUT = [['med', 'Median'], ['naik', 'Naik'], ['sempit', 'Tersempit']];
  const st = { w: 60, u: 'med', q: '', n: 20, ...(store.get('twin', null) || {}) }; if (!LEBAR.some((x) => x[0] === st.w)) st.w = 60; if (!URUT.some((x) => x[0] === st.u)) st.u = 'med'; st.q = ''; st.n = 20;
  let J = null, at = 0, sedang = null, gagal = false, K = null, U = null, h = 60, pilih = -1, mulai = 0, semua = false;
  const tgl = (t) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), P1 = (x) => pct(x * 100, 0), harga = (s, x) => num(fraksi(s, (U.j.p || s.p) * (1 + x))), SYARAT = 'Syarat: transaksi min. Rp500 juta sehari, riwayat tiga bulan, dan harga bergerak di min. 60% hari bursa.';
  const utuh = (j) => j && j.d && j.uji && j.uji.w && Object.values(j.uji.w).every((x) => x && x.h60 && Array.isArray(x.h60.kal)) && Object.values(j.d).every((x) => Array.isArray(x) && x.length === 6 && x.every(Number.isFinite)), utuhT = (j) => j && j.w && j.w[60] && Object.values(j.w).every((x) => Array.isArray(x.q) && Array.isArray(x.t) && x.t.length === H.N && x.t.every((y) => Array.isArray(y.l) && y.l.length === x.q.length && Array.isArray(y.m) && y.m.length === H.MAJU / 2 && y.m.every(Number.isFinite)));
  function muat() { if (J && at === DATA.at || DATA.demo) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false; return (sedang = kecil('twin', 1, utuh).then((j) => { sedang = null; if (j) { J = j; at = t; } else gagal = !J; segar(); })); }
  function ambil(k) { const c = simpan.get(k); if (c && c.at === DATA.at) return Promise.resolve(c.j); if (jalan.has(k)) return jalan.get(k); const t = DATA.at, p = kecil(`t/${encodeURIComponent(k)}`, 1, utuhT).then((j) => { jalan.delete(k); if (j) { simpan.delete(k); simpan.set(k, { at: t, j }); if (simpan.size > 12) simpan.delete(simpan.keys().next().value); } return j || (c && c.j) || null; }); jalan.set(k, p); return p; }
  function segar() { const s = $('#tw-s', SB); if (s && cur) s.innerHTML = pintu(cur); if ($('#tw-l', SB)) daftar(); else if ($('#tw-full', SB)) isiPenuh(); }
  /* ---------- rentang satu baris: garis P10-P90, batang P25-P75, penanda median ---------- */
  const SK = 50, X = (v) => ((Math.max(-SK, Math.min(SK, v)) + SK) / (2 * SK)) * 100, rentang = (d) => `<i class="tw-r" aria-hidden="true"><u style="left:${X(d[0])}%;right:${100 - X(d[4])}%"></u><b class="${d[2] > 0 ? 'np' : 'tp'}" style="left:${X(d[1])}%;right:${100 - X(d[3])}%"></b><s style="left:${X(d[2])}%"></s></i>`;
  const pintu = (s) => { if (s.mk === 'us' || DATA.demo) return ''; muat(); const d = J && J.d[s.s]; return d ? `<button class="mj-r mj-i tw-i" data-twk="${s.s}" aria-label="Chart Twin: ${d[5]} dari ${H.N} chart termirip naik dalam 60 hari"><span><b>Chart Twin</b><small>${H.N} chart termirip</small></span>${rentang(d)}<em>${d[5]}/${H.N}<small>naik</small></em></button>` : ''; };

  /* ---------- satu saham ---------- */
  function saham(k) {
    const s = BY[k]; if (!s) return; if (!(U && U.k === k)) { U = { k, s, j: null }; pilih = -1; semua = false; } U.s = s; h = 60;
    openSheet(`<h2>${k}</h2><p class="keterangan">${H.N} chart BEI paling mirip sejak 2005</p><div id="tw-b" data-k="${k}"><div class="kosong">Memuat data</div></div>`, { label: `${k}, Chart Twin`, ulang: () => saham(k) });
    ambil(k).then((j) => { const e = $('#tw-b', SB); if (!e || e.dataset.k !== k) return; if (!j) { e.innerHTML = `<div class="kosong"><b>${J && !J.d[k] ? 'Belum bisa dihitung' : 'Belum bisa dimuat'}</b>${J && !J.d[k] ? SYARAT : `Periksa koneksi.<button class="pil" data-twk="${k}" style="margin-top:1rem">Coba lagi</button>`}</div>`; return; } U.j = j; isi(); });
  }
  const T = () => U.j.w[st.w], nilai = (x, a) => Math.exp(x.m[a / 2 - 1] / 1000) - 1;
  function isi() {
    const e = $('#tw-b', SB); if (!e) return; const ada = LEBAR.filter((x) => U.j.w[x[0]]); if (!U.j.w[st.w]) st.w = ada.at(-1)[0];
    e.innerHTML = `<div style="margin-top:.8rem">${seg('tww', ada, st.w)}</div><div class="tw-k"><b id="tw-a"></b><span id="tw-c"></span></div><canvas id="tw-cv" role="img"></canvas><div class="tw-x" aria-hidden="true"><span>${LEBAR.find((x) => x[0] === st.w)[1]} terakhir</span><span>60 hari bursa berikutnya</span></div><div id="tw-t"></div>`;
    K?.buang(); K = Kanvas($('#tw-cv'), lukis); jariGrafik(K.cv, (x) => { if (x == null) h = 60; else { const n = Math.max(2, Math.min(60, Math.round(((x - x0()) / (x1() - x0())) * 30) * 2)); if (x > x0()) h = n; } kata(); K.minta(); }); mulai = hemat.matches ? -1e9 : performance.now(); rincian(); kata();
  }
  function kata() {
    const t = T().t, s = U.s, r = H.ringkas(t, h), x = pilih >= 0 ? t[pilih] : null; $('#tw-a').textContent = x ? `${x.s}, ${tgl(x.d)}` : `${r.naik} dari ${H.N} naik`; $('#tw-c').innerHTML = x ? `<b class="${kls(Math.round(nilai(x, h) * 100))}">${P1(nilai(x, h))}</b> dalam ${h} hari` : `${h} hari, median <b class="${kls(Math.round(r.p50 * 100))}">${P1(r.p50)}</b>`;
    K.cv.setAttribute('aria-label', `${U.k} dan ${H.N} chart termirip. ${h} hari sesudahnya ${r.naik} naik, median ${P1(r.p50)}, P10 ${harga(s, r.p10)}, P90 ${harga(s, r.p90)}.`);
  }
  const x0 = () => Math.round((K.W - 46) * .5), x1 = () => K.W - 46, lepas = (p) => 1 - (1 - p) ** 3;
  function lukis({ g, W, H: Hh, w, garis, huruf }) {
    const D = T(), n = D.q.length, a = x0(), b = x1(), XL = (i) => (i / (n - 1)) * a, XM = (d) => a + (d / 60) * (b - a), u = D.t.flatMap((t) => [...t.l.filter((_, i) => i % 3 === 0), t.m[14], t.m[29]]).sort((x, y) => x - y), lo = Math.min(u[Math.floor(u.length * .035)], ...D.q), hi = Math.max(u[Math.floor(u.length * .965)], ...D.q), Y = (v) => 16 + ((hi - v) / (hi - lo || 1)) * (Hh - 32);
    const dt = performance.now() - mulai, p1 = Math.min(1, dt / 450), p2 = Math.max(0, Math.min(1, (dt - 420) / 950)); huruf(12, 640); g.textBaseline = 'middle';
    const q = (d, z) => H.kuantil(D.t.map((t) => (d ? t.m[d / 2 - 1] : 0)), z), pita = (z0, z1, al) => { g.globalAlpha = al; g.fillStyle = w.redup; g.beginPath(); g.moveTo(a, Y(0)); for (let d = 2; d <= 60; d += 2) g.lineTo(XM(d), Y(q(d, z1))); for (let d = 60; d >= 0; d -= 2) g.lineTo(XM(d), Y(q(d, z0))); g.fill(); g.globalAlpha = 1; };
    garis(0, Math.round(Y(0)) + .5, b, Math.round(Y(0)) + .5, w.garis); g.save(); g.beginPath(); g.rect(0, 0, a, Hh); g.clip(); g.lineJoin = 'round';
    const kiri = a * (1 - lepas(p1)); g.save(); g.beginPath(); g.rect(kiri, 0, a, Hh); g.clip(); D.t.forEach((t, i) => { if (i === pilih) return; g.globalAlpha = pilih >= 0 ? .1 : .22; K.jalur(n, XL, (j) => Y(t.l[j]), w.redup, 1); }); g.restore(); g.globalAlpha = 1; g.restore();
    if (p2 > 0) { g.save(); g.beginPath(); g.rect(a, 0, (b - a) * lepas(p2), Hh); g.clip(); pita(.1, .9, .1); pita(.25, .75, .14); D.t.forEach((t, i) => { if (i === pilih) return; g.globalAlpha = pilih >= 0 ? .12 : .4; K.jalur(31, (d) => XM(d * 2), (d) => Y(d ? t.m[d - 1] : 0), t.m[h / 2 - 1] > 0 ? w.h1 : w.m1, 1); }); g.globalAlpha = 1; if (pilih < 0) { const m = (d) => Y(d ? q(d * 2, .5) : 0); K.jalur(31, (d) => XM(d * 2), m, w.ink, 5); K.jalur(31, (d) => XM(d * 2), m, w.matahari, 2.5); } g.restore(); }
    if (pilih >= 0) { const t = D.t[pilih], c = t.m[h / 2 - 1] > 0 ? w.h1 : w.m1; K.jalur(n, XL, (j) => Y(t.l[j]), c, 2); K.jalur(31, (d) => XM(d * 2), (d) => Y(d ? t.m[d - 1] : 0), c, 2.5); }
    garis(a + .5, 0, a + .5, Hh, w.redup, 1, [3, 3]); K.jalur(n, XL, (j) => Y(D.q[j]), w.dasar, 6); K.jalur(n, XL, (j) => Y(D.q[j]), w.ink, 3); g.fillStyle = w.ink; g.fillRect(a - 5, Y(0) - 5, 10, 10); g.fillStyle = w.matahari; g.fillRect(a - 3, Y(0) - 3, 6, 6);
    if (p2 >= 1) { const r = H.ringkas(D.t, h), l = (pilih >= 0 ? [[nilai(D.t[pilih], h), w.ink]] : [[r.p90, w.redup], [r.p50, w.ink], [r.p10, w.redup]]).map(([v, c]) => [Math.max(8, Math.min(Hh - 8, Y(Math.log(1 + v) * 1000))), harga(U.s, v), c]); for (let i = 1; i < l.length; i++) l[i][0] = Math.max(l[i][0], l[i - 1][0] + 15); g.textAlign = 'right'; for (const [y, t, c] of l) { g.fillStyle = c; g.fillText(t, W, y); } if (h < 60) garis(XM(h), 0, XM(h), Hh, w.ink); }
    if (p2 < 1) K.minta();
  }
  /* ---------- angka, rekam jejak, dan daftar twin ---------- */
  function rincian() {
    const t = T().t, s = U.s, u = (J && J.uji.w[st.w]) || null, r60 = H.ringkas(t, 60), kp = u && H.kelompok(u.h60.kal, r60.naik / H.N), i = kp && u.h60.kal.indexOf(kp), nk = kp && (i === 0 ? 'di bawah 35%' : i === u.h60.kal.length - 1 ? 'minimal 65%' : `${Math.round(u.h60.kal[i - 1][0] * 100)}–${Math.round(kp[0] * 100)}%`);
    $('#tw-t', SB).innerHTML = `<p class="keterangan kecil" style="margin-top:.9rem">Dihitung dari closing ${tgl(U.j.day)}${U.j.p ? `, ${money(U.j.p, s.mk)}` : ''}.</p><table class="bg-w tw-w"><thead><tr><td>Hari bursa</td><th scope="col">Naik</th><th scope="col">P10</th><th scope="col">Median</th><th scope="col">P90</th></tr></thead><tbody>${[20, 40, 60].map((a) => { const r = H.ringkas(t, a), c = (x) => `<td><b>${harga(s, x)}</b><small class="${kls(Math.round(x * 100))}">${P1(x)}</small></td>`; return `<tr><th scope="row">${a}</th><td>${r.naik}/${H.N}</td>${c(r.p10)}${c(r.p50)}${c(r.p90)}</tr>`; }).join('')}</tbody></table>
      ${u ? `<h2 class="fg-h">Rekam jejak</h2><p class="keterangan" style="margin-top:.4rem"><b class="tw-n">Rentang: cukup akurat.</b> Harga 60 hari kemudian ada di antara P10 dan P90 di ${F0.format(100 - u.h60.bawah - u.h60.atas)}% dari ${F0.format(u.n)} uji sejak 2012, di saham di atas Rp50 yang bertransaksi min. Rp1 miliar sehari.</p><p class="keterangan" style="margin-top:.4rem"><b class="tw-n">Arah: lemah.</b> Saat ${nk} twin naik, sahamnya naik ${kp[2]}% waktu. Rata-rata semua saham ${F0.format(u.h60.naik)}%.</p>` : ''}
      <h2 class="fg-h">Twin termirip</h2><div class="tw-l"><div aria-hidden="true"><span>Tanggal</span><span></span><span>Mirip</span><span>60 hari</span></div>${t.slice(0, semua ? H.N : 8).map((x, q) => baris(x, q)).join('')}</div>${semua ? '' : `<button class="pil lebar" data-act="twsemua" style="margin-top:.8rem">Tampilkan ${H.N} twin</button>`}
      <p class="halus">Kemiripan: korelasi harga log yang diratakan. Skala tiap twin disamakan untuk masa lalunya, return sesudahnya apa adanya. Maksimal 3 twin dalam 20 hari bursa yang sama, supaya satu kejadian pasar tidak mendominasi. Saham delisting tidak ada di data.</p><div class="duo" style="margin-top:1rem"><button class="pil" data-act="twin">Saham lain</button><button class="pil gelap" data-open="${U.k}">Buka ${U.k}</button></div>`;
  }
  function baris(x, i) {
    const a = [...x.l, ...x.m], lo = Math.min(...a), hi = Math.max(...a), Y = (v) => (27 - ((v - lo) / (hi - lo || 1)) * 24).toFixed(1), n = x.l.length, XL = (j) => ((j / (n - 1)) * 50).toFixed(1), XM = (j) => (50 + ((j + 1) / 30) * 50).toFixed(1), v = nilai(x, 60);
    return `<button data-twt="${i}" aria-pressed="${pilih === i}" aria-label="${x.s}, ${tgl(x.d)}, kemiripan ${x.r}%, 60 hari sesudahnya ${P1(v)}"><span><b>${x.s}</b><small>${tgl(x.d)}</small></span><svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M${x.l.map((y, j) => `${XL(j)} ${Y(y)}`).join('L')}"/><path class="${v > 0 ? 'np' : 'tp'}" d="M50 ${Y(0)}L${x.m.map((y, j) => `${XM(j)} ${Y(y)}`).join('L')}"/></svg><em>${x.r}%</em><em class="${kls(Math.round(v * 100))}">${P1(v)}</em></button>`;
  }

  /* ---------- semua saham ---------- */
  function buka() {
    if (!J) { openSheet('<h2>Chart Twin</h2><div class="kosong" id="tw-full">Memuat data</div>', { label: 'Chart Twin', ulang: buka }); if (DATA.demo) isiPenuh(); else muat(); return; }
    openSheet(`<h2>Chart Twin</h2><p class="keterangan">Rentang 60 hari bursa menurut ${H.N} chart paling mirip sejak 2005.</p><label class="mj-c"><input id="tw-q" type="search" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Cari kode atau nama" aria-label="Cari saham" value="${esc(st.q)}"></label><div style="margin-top:.7rem">${seg('twu', URUT, st.u)}</div><div class="tw-s" aria-hidden="true"><span></span><i><span>−${SK}%</span><span>0</span><span>+${SK}%</span></i><span>Naik</span></div><div id="tw-l"></div><p class="halus">Garis: P10 sampai P90. Batang: P25 sampai P75. Penanda: median. Pola tiga bulan terakhir, closing ${tgl(J.day)}. Rentangnya cukup akurat, arahnya lemah: jangan dipakai sendirian untuk memilih saham.</p>`, { label: 'Chart Twin', ulang: buka }); daftar();
  }
  const isiPenuh = () => { const e = $('#tw-full', SB); if (!e) return; if (J) buka(); else if (gagal || DATA.demo) e.innerHTML = `<b>Belum bisa dimuat</b>Periksa koneksi.${DATA.demo ? '' : '<button class="pil" data-act="twin" style="margin-top:1rem">Coba lagi</button>'}`; };
  function daftar() {
    const q = st.q.trim().toLowerCase(), nl = { med: (d) => -d[2], naik: (d) => -d[5], sempit: (d) => d[4] - d[0] }[st.u], l = Object.keys(J.d).filter((k) => BY[k] && (!q || `${k} ${BY[k].n}`.toLowerCase().includes(q))).sort((a, b) => nl(J.d[a]) - nl(J.d[b]) || (a < b ? -1 : 1));
    $('#tw-l', SB).innerHTML = l.length ? l.slice(0, st.n).map((k) => { const d = J.d[k]; return `<button class="tw-s" data-twk="${k}" aria-label="${k}, ${esc(BY[k].n)}. ${d[5]} dari ${H.N} naik, median ${pct(d[2], 0)}, rentang ${pct(d[0], 0)} sampai ${pct(d[4], 0)}"><span><b>${k}</b><small class="${kls(Math.round(d[2]))}">${pct(d[2], 0)}</small></span>${rentang(d)}<em>${d[5]}/${H.N}</em></button>`; }).join('') + (l.length > st.n ? `<button class="pil lebar" data-act="twlagi" style="margin-top:.8rem">Tampilkan ${Math.min(20, l.length - st.n)} lagi</button>` : '') : '<div class="kosong"><b>Tidak ditemukan</b>' + SYARAT + '</div>';
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset, s = b.parentNode?.dataset?.seg; if (d.twk) { buzz(5); return saham(d.twk); }
    if (d.twt) { const i = +d.twt; pilih = pilih === i ? -1 : i; buzz(4); $$('[data-twt]', SB).forEach((x) => x.setAttribute('aria-pressed', +x.dataset.twt === pilih)); kata(); K.minta(); if (pilih >= 0) SB.scrollTo({ top: 0, behavior: hemat.matches ? 'auto' : 'smooth' }); return; }
    if (s === 'tww') { st.w = +d.v; pilih = -1; simpanSt(); buzz(4); isi(); $(`[data-seg=tww] [data-v="${st.w}"]`, SB)?.focus({ preventScroll: true }); } else if (s === 'twu') { st.u = d.v; st.n = 20; simpanSt(); daftar(); }
  });
  const simpanSt = () => store.set('twin', { w: st.w, u: st.u });
  document.addEventListener('input', (e) => { if (e.target.id === 'tw-q') { st.q = e.target.value; st.n = 20; daftar(); } });
  Object.assign(ACT, { twin: () => { st.q = ''; buka(); }, twlagi: () => { const a = st.n; st.n += 20; daftar(); $$('#tw-l [data-twk]', SB)[a]?.focus({ preventScroll: true }); }, twsemua: () => { semua = true; rincian(); $$('[data-twt]', SB)[8]?.focus({ preventScroll: true }); } });
  return { pintu, buka, saham, segar, uji: { st, J: () => J, U: () => U, hari: () => h } };
})();
