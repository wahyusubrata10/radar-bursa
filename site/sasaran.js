/* Goal planner: target dana, jangka waktu, setoran, lalu peluang tercapai dari seribu simulasi. Hitungannya di sasaran-hitung.js.
   Yang diunduh hanya riwayat IHSG dan S&P 500. Isian dan rencana tersimpan hanya di HP ini */
'use strict';
const SASARAN = (() => {
  const H = SASARANH, NAMA = ['Rumah', 'Pendidikan', 'Pensiun', 'Dana darurat', 'Lainnya'], PORSI = [0, .25, .5, .75, 1], JS = 8, AWAL = { n: 'Rumah', target: 3e8, awal: 0, setor: 3e6, th: 10, saham: .5, pasar: 'id', inflasi: true };
  const uangOk = (v, d) => (Number.isFinite(v) && v >= 0 && v <= H.BATAS ? Math.round(v) : d);
  const bersih = (x) => { x = x && typeof x === 'object' ? x : {}; return { n: typeof x.n === 'string' && x.n.trim() ? x.n.slice(0, 24) : AWAL.n, target: uangOk(x.target, AWAL.target), awal: uangOk(x.awal, AWAL.awal), setor: uangOk(x.setor, AWAL.setor), th: Number.isInteger(x.th) && x.th >= 1 && x.th <= H.MAKS ? x.th : AWAL.th, saham: PORSI.includes(x.saham) ? x.saham : AWAL.saham, pasar: Object.hasOwn(H.PASAR, x.pasar) ? x.pasar : AWAL.pasar, inflasi: x.inflasi !== false }; };
  const dulu = store.get('sasaran', null) || {}, X = bersih(dulu.x); const rencana = (l) => (Array.isArray(l) ? l : []).map((x) => { const w = H.sah(x, Date.now()); return w && { ...bersih(x), ...w }; }).filter(Boolean); let L = rencana(dulu.l).slice(0, JS), SD = 0, buka = null; // SD: tenggat rencana yang sedang dibuka, buka: rencana lama yang sedang diperbarui
  const catat = () => { const o = store.set('sasaran', { x: X, l: L }); if (!o) toast(PENUH); return o; };
  const J = {}, jalur = new Map(); let sedang = null, gagal = false, P = null, K = null, titik = -1, raf = 0;
  const TB = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }), sd = () => SD || H.tambah(Date.now(), X.th), bln = (ms) => TB.format(ms), jt = (v) => big(v).replace(/,0(?= )/, '').replace(/(\d{3}),\d(?= )/, '$1').replace(' triliun', ' T').replace(' miliar', ' M').replace(' juta', ' jt'), persen = (p) => (p > .99 ? '>99%' : p > 0 && p < .01 ? '<1%' : `${H.persen(p)}%`);

  function muat() {
    if (J.id && J.at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const at = DATA.at, satu = async (k) => { try { const r = await fetch(`data/m/${k}.json`, { signal: batasWaktu(3e4) }); if (!r.ok) return null; const j = await r.json(); return MUSIMH.utuh(j) ? j : null; } catch (e) { return null; } }; gagal = false;
    return (sedang = Promise.all([satu('IHSG'), satu('SPX')]).then(([id, us]) => { sedang = null; if (!id) { gagal = !J.id; return; } Object.assign(J, { id, us: us || J.us || null, at }); jalur.clear(); }));
  }
  const pasar = () => Object.entries(H.PASAR).filter(([k]) => k === 'id' || J.us), efektif = (x) => (J.us ? x : { ...x, pasar: 'id' });
  function siap(x) { x = efektif(x); const k = `${x.pasar}|${x.saham}`; if (!jalur.has(k)) { const b = H.bahan(J.id, J.us, x.pasar); if (!b) return null; if (jalur.size > 8) jalur.delete(jalur.keys().next().value); jalur.set(k, { ...H.jalur(b.r, x.saham), cagr: b.cagr, b0: b.b0, n1: b.r.length }); } return jalur.get(k); }

  /* ---------- layar ---------- */
  const KATA = { cukup: ['naik', 'Rencana ini cukup'], tipis: ['', 'Masih berisiko meleset'], kurang: ['turun', 'Belum cukup'] };
  const porto = () => Math.round(XRAY.posisi().reduce((a, x) => a + x.v, 0));
  const kolom = (id, n, v, ket = '') => `<label class="uang asli-isian"><span>${n}, Rp</span><input id="${id}" inputmode="numeric" autocomplete="off" enterkeyhint="done" maxlength="18" placeholder="0" value="${v ? F0.format(v) : ''}"></label>${ket}`;
  function layar() { openSheet(`<div class="sb-kpl"><h2>Goal planner</h2><button class="tautan" data-act="sasaransimpan" id="sr-sv" hidden>Simpan</button></div><div id="sr-isi"></div>`, { label: 'Goal planner', ulang: layar }); isi(); if (!J.id || J.at !== DATA.at) muat().then(isi); }
  function isi() {
    const e = $('#sr-isi', SB); if (!e) return; $('#sr-sv', SB).hidden = !J.id; if (!J.id) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:.6rem">Riwayat indeks belum bisa dimuat.</p><button class="tautan" data-act="sasaranulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat riwayat 20 tahun</p>'; return; }
    const p = porto(), fokus = document.activeElement?.id?.startsWith('sr-') ? [document.activeElement.id, document.activeElement.selectionStart, document.activeElement.selectionEnd] : null, y = SB.scrollTop;
    e.innerHTML = `<div class="geser sr-n" role="group" aria-label="Tujuan">${[...new Set([...NAMA, X.n])].map((n) => `<button class="keping" data-srn="${esc(n)}" aria-pressed="${X.n === n}">${esc(n)}</button>`).join('')}</div>
    <div id="sr-h" aria-live="polite"></div><div id="sr-g"></div>
    <h2>Rencana</h2>${kolom('sr-target', 'Target', X.target)}<div class="al-syarat ${X.inflasi ? 'on' : ''} sr-inf"><button role="switch" aria-checked="${X.inflasi}" data-act="sasaraninflasi"><span><b>Sesuaikan inflasi</b><small id="sr-nom"></small></span><i aria-hidden="true"></i></button></div>
    ${kolom('sr-setor', 'Setoran per bulan', X.setor)}${kolom('sr-awal', 'Dana awal', X.awal, p > 0 && p !== X.awal ? `<button class="tautan" data-act="sasaranporto">Pakai nilai portofolio, ${jt(p)}</button>` : '')}<p class="keterangan kecil" id="sr-lama" hidden></p>
    <div class="dc-atur"><label for="sr-th">Jangka waktu</label><b id="sr-tt"></b><input type="range" id="sr-th" min="1" max="30" step="1" value="${Math.min(30, X.th)}"></div>
    <h2>Alokasi</h2><p class="keterangan kecil" id="sr-al"></p>${seg('srs', PORSI.map((v) => [v, `${v * 100}%`]), X.saham)}${pasar().length > 1 ? `<div id="sr-ps" style="margin-top:.6rem">${seg('srp', pasar(), efektif(X).pasar)}</div>` : ''}
    <div id="sr-s"></div><div id="sr-l"></div>
    <p class="halus">1.000 simulasi dari return bulanan ${tahunData()} tahun, diacak per 12 bulan. Asumsi setelah pajak: dividen IHSG 3,2% dan S&P 500 1,1%, deposito 3%, inflasi 3% per tahun. Setoran tetap, tidak naik mengikuti inflasi. Tanpa fee, kurs, dan pajak penjualan. Pasar bisa lebih buruk dari 20 tahun terakhir.</p>`;
    if (fokus) { const f = $('#' + fokus[0], SB); if (f) { f.focus({ preventScroll: true }); if (fokus[1] != null) f.setSelectionRange(fokus[1], fokus[2]); } } hitung(); SB.scrollTop = y;
  }
  const tahunData = () => { const s = siap(X); return s ? Math.round(s.n1 / 12) : 20; };
  function hitung() {
    const h = $('#sr-h', SB); if (!h) return; P = siap(X); const g = $('#sr-g', SB), s = $('#sr-s', SB), t = $('#sr-th', SB); $('#sr-tt', SB).textContent = `${X.th} tahun, ${bln(sd())}`; t.style.setProperty('--n', `${((Math.min(30, X.th) - 1) / 29) * 100}%`);
    $('#sr-nom', SB).textContent = X.target ? `${rp(X.target)} hari ini setara ${jt(H.nominal(X.target, X.th, true))} di ${bln(sd())}` : 'Inflasi 3% per tahun'; const ps = efektif(X).pasar;
    $('#sr-al', SB).textContent = X.saham ? `Saham ${X.saham * 100}%${X.saham < 1 ? `, deposito ${100 - X.saham * 100}%` : ''}. ${H.PASAR[ps] === 'Keduanya' ? 'IHSG dan S&P 500' : H.PASAR[ps]} ${pct(P.cagr * 100).replace('+', '')} per tahun, termasuk dividen.` : 'Seluruhnya deposito, tanpa risiko pasar.'; const q = $('#sr-ps', SB); if (q) q.hidden = !X.saham;
    const q2 = $('#sr-lama', SB); q2.hidden = !buka; if (buka) q2.textContent = `Rencana dari ${bln(buka.at)}. Isi dana awal dengan saldo sekarang${buka.inflasi && buka.target !== X.target ? `; target ${jt(buka.target)} sudah disesuaikan inflasi` : ''}${SD || X.th !== 1 ? '' : `. Tenggat lama ${bln(buka.sd)}, yang baru ${bln(sd())}`}.`;
    if (!X.target) { h.innerHTML = '<p class="keterangan" style="margin-top:1rem">Isi target dana.</p>'; g.innerHTML = s.innerHTML = ''; tersimpan(); return; }
    const p = H.peluang(P, X), k = KATA[H.status(p)]; K = H.kipas(P, X); titik = -1;
    h.innerHTML = `<div class="sr-p"><b class="${k[0]}">${persen(p)}</b><span><b>Peluang tercapai</b><small>${k[1]}. ${kata(p)}</small></span></div>`; grafik(g); solusi(s, p); tersimpan();
  }
  const kata = (p) => { return `${p > .99 ? 'Hampir semua simulasi sampai' : p < .01 ? 'Hampir tidak ada simulasi yang sampai' : `${H.persen(p)} dari 100 simulasi sampai`}, bila ${X.saham ? `return ${tahunData()} tahun terakhir berulang` : 'bunga deposito tetap 3%'}.`; };

  // Kipas: 10 sampai 90 persen simulasi, median, uang yang disetor, dan garis target
  function grafik(e) {
    const T = H.nominal(X.target, X.th, X.inflasi), n = X.th, W = 1000, Tg = 220, atas = Math.max(T * 1.08, K[n].hi, K[n].modal) * 1.04, x = (t) => +((t / n) * W).toFixed(1), y = (v) => +((1 - v / atas) * Tg).toFixed(1), jalurG = (f) => K.map((k, i) => `${i ? 'L' : 'M'}${x(k.t)} ${y(f(k))}`).join(''), skala = COMPAREH.kisi(0, atas / 1e6).filter((v) => v > 0 && v * 1e6 < atas * .97), yT = (y(T) / Tg) * 100;
    e.innerHTML = `<div class="sr-ket"><span><i style="--w:var(--ink)"></i>Median</span><span><i class="k"></i>80% simulasi</span><span><i style="--w:var(--redup)"></i>Setoran</span><span><i style="--w:var(--matahari)"></i>Target</span></div><div class="cp-w sr-w" id="sr-w"><div class="cp-v"><svg viewBox="0 0 ${W} ${Tg}" preserveAspectRatio="none" role="img" aria-label="Proyeksi ${n} tahun: median ${jt(K[n].md)}, 10% terburuk ${jt(K[n].lo)}, target ${jt(T)}">${skala.map((v) => `<path class="kisi" d="M0 ${y(v * 1e6)}H${W}"/>`).join('')}<path class="nol" d="M0 ${Tg}H${W}"/><path class="sr-k" d="${jalurG((k) => k.hi)}${K.slice().reverse().map((k) => `L${x(k.t)} ${y(k.lo)}`).join('')}Z"/><path class="sr-m" d="${jalurG((k) => k.modal)}"/><path class="sr-t" d="M0 ${y(T)}H${W}"/><path style="stroke:var(--ink)" d="${jalurG((k) => k.md)}"/></svg>${skala.filter((v) => Math.abs((y(v * 1e6) / Tg) * 100 - yT) > 7).map((v) => `<span class="cp-y" style="top:${((y(v * 1e6) / Tg) * 100).toFixed(2)}%">${jt(v * 1e6).replace('Rp', '')}</span>`).join('')}<i class="cp-s" id="sr-c" hidden></i></div><div class="cp-x"><span>${bln(Date.now())}</span><span>${bln(sd())}</span></div></div><div class="pf-h sr-b" id="sr-b"></div><p class="halus sr-nm">Nilai nominal, belum dikurangi inflasi.</p>`; baca(-1);
  }
  function baca(i) {
    const e = $('#sr-b', SB); if (!e || !K) return; const k = K[i < 0 ? K.length - 1 : i], c = $('#sr-c', SB); titik = i;
    e.innerHTML = `<div><small>10% terburuk, ${k.t ? new Date(sd()).getUTCFullYear() - (X.th - k.t) : 'kini'}</small><b>${jt(k.lo)}</b></div><div><small>Median</small><b>${jt(k.md)}</b></div><div><small>10% terbaik</small><b>${jt(k.hi)}</b></div>`; c.hidden = i < 0; if (i >= 0) c.style.left = `${(i / (K.length - 1)) * 100}%`;
  }
  const sentuh = (e) => { const w = e.target.closest?.('#sr-w'); if (!w || !K) return; const r = $('.cp-v', w).getBoundingClientRect(); baca(Math.max(0, Math.min(K.length - 1, Math.round(((e.clientX - r.left) / r.width) * (K.length - 1))))); }, lepas = () => { if (titik >= 0 && $('#sr-c', SB)) baca(-1); };
  SB.addEventListener('pointerdown', sentuh); SB.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) sentuh(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) SB.addEventListener(k, lepas);

  // Tiga cara supaya peluangnya 80%: tambah setoran, perpanjang waktu, atau turunkan target. Ketuk untuk memakainya
  function solusi(e, p) {
    const s = H.bulat(H.perluSetor(P, X)), w = H.perluWaktu(P, X), t = H.bulat(H.cukupTarget(P, X), -1), baris = (n, v, ket, a) => `<button class="sr-o" ${a}><span><b>${n}</b><small>${ket}</small></span><strong>${v}</strong></button>`, lebih = p >= H.YAKIN;
    const l = [...((lebih ? s < X.setor : s > X.setor) && s <= H.BATAS ? [baris(lebih ? 'Setoran minimum' : 'Tambah setoran', `${jt(s)}/bln`, lebih ? `Sekarang ${jt(X.setor)}` : `${X.setor ? `Naik ${jt(s - X.setor)} dari sekarang` : 'Belum ada setoran'}`, `data-srk="setor" data-n="${s}"`)] : []), ...(w && (lebih ? w < X.th : w > X.th) && w <= 30 ? [baris(lebih ? 'Bisa lebih cepat' : 'Perpanjang waktu', `${w} tahun`, `Sampai ${bln(H.tambah(Date.now(), w))}`, `data-srk="th" data-n="${w}"`)] : []), ...(t > 0 && (lebih ? t > X.target : t < X.target) && t <= H.BATAS ? [baris(lebih ? 'Target maksimum' : 'Turunkan target', jt(t), X.inflasi ? 'Nilai uang hari ini' : `Nominal di ${bln(sd())}`, `data-srk="target" data-n="${t}"`)] : [])];
    e.innerHTML = l.length ? `<h2>${lebih ? 'Ruang gerak di peluang 80%' : 'Agar peluangnya 80%'}</h2><div class="sr-ol">${l.join('')}</div>` : '';
  }
  // Rencana tersimpan dihitung ulang dengan data terbaru setiap dibuka
  function tersimpan() {
    const e = $('#sr-l', SB); if (!e) return; e.innerHTML = L.length ? `<h2>Tersimpan</h2><div class="pf-s">${L.map((x, i) => { const z = H.lanjut(x, Date.now()), S = z.lama ? null : siap(x), p = S ? H.peluang(S, x) : null, ket = z.habis ? 'jatuh tempo' : z.dekat ? `tinggal ${z.bulan} bulan` : z.lama ? 'perbarui dana awal' : x.pasar !== 'id' && x.saham && !J.us ? 'data S&P 500 belum dimuat' : p == null ? '' : `peluang ${persen(p)}`; return `<div><button data-srbuka="${i}"><b>${esc(x.n)} ${jt(x.target)}</b><small>${bln(x.sd)}, ${jt(x.setor)}/bln${ket ? `, ${ket}` : ''}</small></button><button class="ikon" data-srhapus="${i}" aria-label="Hapus ${esc(x.n)}">${ICON.x}</button></div>`; }).join('')}</div>` : '';
  }
  const KOLOM = { 'sr-target': 'target', 'sr-setor': 'setor', 'sr-awal': 'awal' }, nanti = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { hitung(); catat(); }); };
  document.addEventListener('paste', (e) => { const k = KOLOM[e.target.id], n = k && H.ganti(e.clipboardData?.getData('text') || ''); if (n == null || !k) return; e.preventDefault(); if (!Number.isFinite(n)) return toast('Angkanya terlalu besar'); X[k] = n; e.target.value = F0.format(n); nanti(); });
  // Titik ribuan ditulis selagi mengetik, kursor tetap di angka yang sama dihitung dari kanan
  document.addEventListener('input', (e) => {
    const k = KOLOM[e.target.id]; if (e.target.id === 'sr-th') { SD = 0; X.th = +e.target.value; nanti(); return; } if (!k) return;
    const t = e.target, w = H.ketik({ v: t.value, i: t.selectionStart, jenis: e.inputType, lalu: X[k] }, F0.format); X[k] = w.n; if (t.value !== w.v) { t.value = w.v; t.setSelectionRange(w.i, w.i); } nanti();
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), d = b && b.dataset; if (!b) return; const g = b.parentNode?.dataset?.seg;
    if (d.srn) { X.n = d.srn; for (const x of $$('[data-srn]', SB)) x.setAttribute('aria-pressed', x === b); buzz(4); catat(); } else if (g === 'srs') { X.saham = +d.v; buzz(4); nanti(); } else if (g === 'srp') { X.pasar = d.v; buzz(4); nanti(); }
    else if (d.srk) { if (d.srk === 'th') SD = 0; X[d.srk] = +d.n; buzz(6); catat(); isi(); } else if (d.srbuka) { const x = L[+d.srbuka]; if (!x) return; const { at, sd: akhir, ...y } = x, z = H.lanjut(x, Date.now()); Object.assign(X, y, { th: Math.max(1, z.th), target: z.target }); SD = z.habis || z.dekat ? 0 : akhir; buka = z.lama ? x : null; buzz(5); catat(); isi(); SB.scrollTop = 0; }
    else if (d.srhapus) { const i = +d.srhapus, x = L[i]; if (!x) return; L.splice(i, 1); catat(); tersimpan(); toast(`${x.n} dihapus`, 'Batalkan', () => { L.splice(i, 0, x); catat(); tersimpan(); }); }
  });
  Object.assign(ACT, {
    sasaran: () => { SD = 0; buka = null; layar(); }, sasaranulang: () => { gagal = false; isi(); muat().then(isi); }, sasaraninflasi: () => { X.inflasi = !X.inflasi; const a = $('.sr-inf', SB); a.classList.toggle('on', X.inflasi); $('button', a).setAttribute('aria-checked', X.inflasi); buzz(5); nanti(); },
    sasaranporto: () => { X.awal = porto(); buzz(5); catat(); isi(); },
    sasaransimpan: () => { if (!X.target) return toast('Isi target dana'); const lama = L.indexOf(buka), i = lama >= 0 ? lama : L.findIndex((x) => x.n === X.n && x.target === X.target); if (i < 0 && L.length >= JS) return toast(`Maksimal ${JS} rencana`); const o = { ...X, at: Date.now(), sd: sd() }; buka = null; if (i >= 0) L[i] = o; else L.push(o); if (!catat()) return; buzz(8); hitung(); toast(i >= 0 ? 'Rencana diperbarui' : 'Rencana disimpan'); },
  });
  // Untuk berkas cadangan: yang rusak dibuang. pasang mengembalikan jumlah rencana yang tidak muat
  const semua = () => ({ x: { ...X }, l: L.map((x) => ({ ...x })) }), pasang = (o) => { if (!o || typeof o !== 'object' || !Array.isArray(o.l)) return 0; let sisa = 0; const ada = new Set(L.map((x) => `${x.n}|${x.target}`)); for (const y of rencana(o.l)) if (!ada.has(`${y.n}|${y.target}`)) { if (L.length < JS) L.push(y); else sisa++; } if (o.x && !dulu.x) Object.assign(X, bersih(o.x)); catat(); return sisa; };
  // Data baru selagi mengetik: isiannya tidak diganti, cukup hasilnya
  const segar = () => { if ($('#sr-isi', SB)) muat().then(() => (J.id && $('#sr-h', SB) && document.activeElement?.matches('#sr-isi input') ? hitung() : isi())); };
  return { layar, semua, pasang, segar };
})();
