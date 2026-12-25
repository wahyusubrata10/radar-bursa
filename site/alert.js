/* Alert teknikal: pemasangan dengan riwayat pemicu, daftar semua alert, dan kartu di Hari ini. Rumusnya di alert-hitung.js, alert harga di fitur.js. */
'use strict';
let ALT = AH.bersih(store.get('alertteknikal', [])), jenisAL = 'harga'; // jenisAL: jenis yang sedang dibuka di lembar alert
const simpanALT = () => { const oke = store.set('alertteknikal', ALT); titipLatar(); return oke; }, bacaALT = () => { ALT = AH.bersih(store.get('alertteknikal', [])); };
const TEMPLAT_AL = { volume: ['Breakout + volume', { hi: AH.HIGH, rv: 2 }], oversold: ['RSI oversold', { rb: 30 }], ma200: ['Tembus MA200 turun', { m200: -1 }] };
const capAlert = (kena) => `<i class="cap${kena ? '' : ' belum'}">${kena ? 'Terpicu' : 'Belum terpicu'}</i>`;

/* ---------- pencocokan: dipanggil periksaAlarm tiap data baru. lat: yang sudah dicatat pekerja latar ---------- */
function periksaTeknikal(lat = {}) {
  bacaALT(); const baru = []; for (const a of ALT) { const d = [...AH.kejadian(a, BY[a.s], DATA).map((x) => x[0]), ...Object.keys(lat).filter((k) => k.startsWith(`k:${a.id}:`)).map((k) => k.slice(-10))].filter((x) => x > a.dari && !a.picu.includes(x)); if (!d.length) continue; a.picu = [...new Set([...a.picu, ...d])].sort().slice(-30); a.baca = false; baru.push(a); }
  if (!baru.length) return; simpanALT(); home(); dompet(); if (!isOpen) toast(baru.length > 1 ? `${baru.length} alert teknikal terpicu` : `${baru[0].s}: ${AH.nama(baru[0].k)}`);
}
const bacaTeknikal = (c) => { let u = 0; for (const a of ALT) if ((!c || a.s === c) && !a.baca) { a.baca = true; u = 1; } if (u) { simpanALT(); home(); } };
// Angka teknikal di satu tanggal closing, kalau masih ada di data terbaru
const angkaTek = (s, d) => { const x = AH.status(s, DATA), i = x ? (d ? x.hari.indexOf(d) : x.hari.length - 1) : -1; return i < 0 ? '' : [Number.isFinite(x.r[i]) && `RSI ${F1.format(x.r[i])}`, Number.isFinite(x.v[i]) && `RVOL ${F1.format(x.v[i])}x`].filter(Boolean).join(', '); };
function kartuTeknikal() {
  const l = ALT.filter((a) => !a.baca && a.picu.length && BY[a.s]); if (!l.length) return '';
  return `<section class="bagian" id="alert-h"><div class="kepala"><h2>Alert teknikal terpicu</h2><button class="tautan" data-act="altbaca">Tandai dibaca</button></div><div class="penuh">${l.map((a) => { const s = BY[a.s], d = a.picu.at(-1), x = angkaTek(s, d); return `<button class="al-kartu" data-open="${a.s}"><span><b class="kode">${a.s}</b> <b>${esc(AH.nama(a.k))}</b></span><span class="kecil diam">Closing ${day(d)}${x ? `. ${x}` : ''}.</span></button>`; }).join('')}</div></section>`;
}

/* ---------- semua alert di satu tempat ---------- */
const barisTeknikal = (a) => { const s = BY[a.s], n = a.picu.length, x = !n && angkaTek(s); return `<div class="baris alarm"><button data-open="${a.s}" ${s ? '' : 'disabled'}><b>${a.s}</b>${capAlert(n)}<span>${esc(AH.nama(a.k))}</span><span>${n ? `Terakhir ${day(a.picu.at(-1))}${n > 1 ? `, ${n}x sejak dipasang` : ''}. Tetap aktif.` : x ? `Sekarang ${x}` : s && s.old ? 'Saham tidak ditransaksikan, belum dinilai.' : s && !AH.status(s, DATA) ? 'Menunggu data closing berikutnya.' : 'Dinilai tiap closing.'}</span></button><button class="ikon" data-hapusteknikal="${esc(a.id)}" aria-label="Hapus alert teknikal ${a.s}">${ICON.x}</button></div>`; };
const daftarBaris = (saham) => [...AL.map((a) => [a.s, !!a.kena, a.kena || a.at, () => barisAlarm(a)]), ...ALT.map((a) => [a.s, a.picu.length > 0, a.picu.length ? Date.parse(a.picu.at(-1)) : a.at, () => barisTeknikal(a)])].filter((x) => !saham || x[0] === saham).sort((a, b) => b[1] - a[1] || b[2] - a[2]).map((x) => x[3]());
const daftarAlarm = () => { const l = daftarBaris(); return l.length ? `<div class="penuh">${l.slice(0, 6).join('')}</div>${l.length > 6 ? `<button class="tautan" data-act="semuaalert">Semua alert (${l.length})</button>` : ''}` : '<p class="keterangan">Belum ada alert harga atau teknikal. Pasang dari halaman saham.</p>'; };
const semuaAL = () => { const l = daftarBaris(); return l.length ? `<div class="penuh">${l.join('')}</div>` : '<p class="keterangan">Belum ada alert. Pasang dari halaman saham.</p>'; };
const semuaAlert = () => openSheet(`<h2>Semua alert</h2><p class="keterangan">Alert harga berhenti setelah terpicu. Alert teknikal dinilai tiap closing dan tetap aktif.</p><div id="al-semua" style="margin-top:.6rem">${semuaAL()}</div>`, { label: 'Semua alert', ulang: semuaAlert });
const daftarAL = () => { const l = daftarBaris(IS), n = AL.length + ALT.length; return `${l.length ? `<h2>Terpasang di ${esc(IS)}</h2><div class="penuh">${l.join('')}</div>` : ''}${n > l.length ? `<button class="tautan" data-act="semuaalert">Semua alert (${n})</button>` : ''}`; };
function segarDaftar() { if (!isOpen) return; const a = $('#al-daftar', SB), b = $('#al-semua', SB); if (a) a.innerHTML = daftarAL(); if (b) b.innerHTML = semuaAL(); if ($('#ih', SB)) kataIngat(); if ($('#at-b', SB)) hitungTek(); }
function hapusTeknikal(id) { const dulu = ALT.slice(), segar = () => { simpanALT(); dompet(); home(); segarDaftar(); }; ALT = ALT.filter((a) => a.id !== id); segar(); toast('Alert dihapus', 'Batalkan', () => { ALT = dulu; segar(); }); }

/* ---------- pemasangan ---------- */
// uTek: pilihan di layar. Ambang dan arahnya diingat walaupun syaratnya sedang dimatikan
const awalTek = () => ({ rsi: { on: false, v: -1, a: { '-1': 30, 1: 70 } }, m50: { on: false, v: 1 }, m200: { on: false, v: -1 }, hi: { on: false }, rv: { on: false, x: 2 } });
let uTek = awalTek(), dTek = null, gTek = null, hTek = null; // dTek: {s, D} deret riwayat, gTek: grafiknya, hTek: hasil terakhir
const kTek = () => ({ ...(uTek.hi.on ? { hi: AH.HIGH } : {}), ...(uTek.m50.on ? { m50: uTek.m50.v } : {}), ...(uTek.m200.on ? { m200: uTek.m200.v } : {}), ...(uTek.rsi.on ? { [uTek.rsi.v < 0 ? 'rb' : 'ra']: uTek.rsi.a[uTek.rsi.v] } : {}), ...(uTek.rv.on ? { rv: uTek.rv.x } : {}) });
const pakaiTek = (k) => { uTek.hi.on = !!k.hi; for (const m of ['m50', 'm200']) { uTek[m].on = !!k[m]; if (k[m]) uTek[m].v = k[m]; } uTek.rsi.on = k.rb != null || k.ra != null; if (uTek.rsi.on) { uTek.rsi.v = k.rb != null ? -1 : 1; uTek.rsi.a[uTek.rsi.v] = k.rb ?? k.ra; } uTek.rv.on = k.rv != null; if (uTek.rv.on) uTek.rv.x = k.rv; };
const barisSyarat = (k, n, atur) => `<div class="al-syarat" data-sya="${k}"><button role="switch" aria-checked="false" data-nyala="${k}"><span><b>${n}</b><small id="al-k-${k}">&nbsp;</small></span><i aria-hidden="true"></i></button>${atur ? `<div class="al-atur"><div>${atur}</div></div>` : ''}</div>`;
const geserTek = (k, n, min, max, step) => `<div class="al-geser"><label for="al-${k}">${n}</label><b id="al-v-${k}"></b><input type="range" id="al-${k}" data-ambang="${k}" min="${min}" max="${max}" step="${step}"></div>`;
const isiTeknikal = () => `<div class="geser al-templat" role="group" aria-label="Templat">${Object.entries(TEMPLAT_AL).map(([k, x]) => `<button class="keping" data-templat="${k}" aria-pressed="false">${x[0]}</button>`).join('')}</div>
  <div class="al-tetap"><p class="al-jml"><b id="al-n">Memuat riwayat</b> <span id="al-lama"></span></p><p class="kecil diam" id="al-ket">&nbsp;</p><canvas id="al-cv" class="kunci" role="img" aria-label="Riwayat pemicu"></canvas><button class="tautan" id="al-ulang" data-act="ulangtek" hidden>Coba lagi</button></div>
  <h2>Syarat</h2><p class="kecil diam">Semua harus terpenuhi di closing yang sama.</p>
  ${barisSyarat('hi', `Breakout ${AH.HIGH} hari`)}${barisSyarat('rv', 'RVOL', geserTek('rv', 'Di atas', 1, 5, .1))}${barisSyarat('rsi', 'RSI 14', `${seg('al-rsi', [['-1', 'Di bawah'], ['1', 'Di atas']], uTek.rsi.v)}${geserTek('rsi', 'Ambang', 10, 90, 1)}`)}${barisSyarat('m50', 'Close menembus MA50', seg('al-m50', [['1', 'Ke atas'], ['-1', 'Ke bawah']], uTek.m50.v))}${barisSyarat('m200', 'Close menembus MA200', seg('al-m200', [['1', 'Ke atas'], ['-1', 'Ke bawah']], uTek.m200.v))}
  <div class="al-hasil"><h2>Return median 20 hari</h2><dl class="rinci al-med"><dt>Sesudah pemicu<small id="al-smp">&nbsp;</small></dt><dd id="al-med">–</dd><dt>Semua hari<small>Saham dan periode yang sama</small></dt><dd id="al-sem">–</dd></dl><p class="keterangan kecil">Dihitung dari closing esoknya. Sampel kecil dan tumpang tindih, selisih bisa kebetulan.</p></div>
  <button class="pil emas lebar" id="at-b" data-act="pasangteknikal">Pasang alert</button><p class="kecil diam" id="al-b-ket" style="margin-top:.6rem" aria-live="polite"></p>
  <p class="halus">Alert menandai kondisi, bukan sinyal beli. Setelah biaya tidak terbukti unggul. Pemicu di hari ex-date atau stock split dilewati.</p>`;
function isiJenis() {
  const s = BY[IS], e = $('#al-isi', SB); if (!s || !e) return; gTek?.buang(); gTek = null; $('#al-daftar').innerHTML = daftarAL();
  if (jenisAL === 'harga') { e.innerHTML = formHarga(s); return kataIngat(); }
  if (!dTek || dTek.s !== IS) { uTek = awalTek(); pakaiTek(TEMPLAT_AL.volume[1]); } e.innerHTML = isiTeknikal(); gTek = GrafikAlert($('#al-cv'), bacaHariTek); hitungTek(true); muatTek(s);
}
// Riwayat dua tahun sudah diminta halaman saham. Riwayat lima tahun hanya untuk mengisi MA200 sejak awal; kalau tidak datang dalam 1,5 detik, yang ada ditampilkan dulu
async function muatTek(s) {
  if (dTek && dTek.s === s.s && dTek.at === DATA.at) return hitungTek(true); const kode = s.s, masih = () => IS === kode && jenisAL === 'teknikal' && !!$('#al-cv', SB), pakai = (h) => { if (!masih()) return; $('#al-cv').hidden = false; $('#al-ulang').hidden = true; dTek = { s: kode, at: DATA.at, q: h.q, D: AH.deret(h, [...(s.dv || []), ...(s.pecah || [])].map((x) => x[0])) }; hitungTek(true); };
  try {
    const lama = fetch(`data/l/${encodeURIComponent(kode)}.json`).then((r) => (r.ok ? r.json() : null)).then((j) => j && uraiLilin(j)).catch(() => null), h = hist && hist.s === kode ? hist : uraiLilin(await loadHist(kode)), l = await Promise.race([lama, new Promise((r) => setTimeout(r, 1500, 0))]); pakai(AH.sambung(h, l)); if (l === 0) lama.then((x) => x && pakai(AH.sambung(h, x)));
  } catch (e) { if (!masih()) return; $('#al-n').textContent = 'Riwayat belum bisa dimuat'; $('#al-ket').textContent = 'Periksa koneksi. Alert tetap bisa dipasang.'; $('#al-cv').hidden = true; $('#al-ulang').hidden = false; for (const x of ['hi', 'm50', 'm200']) $('#al-k-' + x).textContent = ''; }
}
const tahunTek = (b) => (b >= 23 ? '2 tahun' : `${b} bulan`), seringTek = (n, b) => (n / b >= .95 ? `±${F0.format(n / b)}x per bulan` : `±1x per ${F0.format(b / n)} bulan`), tulisTek = (x, y) => { if (x && x.textContent !== y) x.textContent = y; };
// Satu jalur untuk semua perubahan: syarat dinyalakan, ambang digeser, templat dipilih
function hitungTek(langsung) {
  if (!$('#at-b', SB)) return; const k = kTek(), sah = AH.syarat(k), D = dTek && dTek.s === IS ? dTek.D : null, s = BY[IS];
  for (const x of ['hi', 'rv', 'rsi', 'm50', 'm200']) { const e = $(`[data-sya="${x}"]`, SB); $('[role=switch]', e).setAttribute('aria-checked', uTek[x].on); e.classList.toggle('on', uTek[x].on); const a = $('.al-atur', e); if (a) a.inert = !uTek[x].on; }
  for (const b of $$('[data-templat]', SB)) b.setAttribute('aria-pressed', !!sah && AH.sama(k, TEMPLAT_AL[b.dataset.templat][1])); setSeg($('[data-seg="al-rsi"]', SB), uTek.rsi.v); setSeg($('[data-seg="al-m50"]', SB), uTek.m50.v); setSeg($('[data-seg="al-m200"]', SB), uTek.m200.v);
  if (!D) { const x = AH.status(s, DATA), i = x ? x.hari.length - 1 : 0; tulisTek($('#al-k-rsi'), x && Number.isFinite(x.r[i]) ? `Closing terakhir ${F1.format(x.r[i])}` : ''); tulisTek($('#al-k-rv'), x && Number.isFinite(x.v[i]) ? `Closing terakhir ${F1.format(x.v[i])}x rata-rata` : ''); }
  const r = $('#al-rsi'), v = $('#al-rv'), th = uTek.rsi.a[uTek.rsi.v]; if (+r.value !== th) r.value = th; if (+v.value !== uTek.rv.x) v.value = uTek.rv.x; r.style.setProperty('--n', `${(th - 10) / .8}%`); v.style.setProperty('--n', `${(uTek.rv.x - 1) * 25}%`); tulisTek($('#al-v-rsi'), F0.format(th)); tulisTek($('#al-v-rv'), `${F1.format(uTek.rv.x)}x`);
  const h = (hTek = sah && D && D.c.length ? AH.riwayat(k, D) : null), n = h ? h.n : 0;
  if (D) {
    const N = D.c.length - 1, jauh = (m) => { const x = (D.c[N] / m[N] - 1) * 100; return Number.isFinite(x) ? `${F1.format(Math.abs(x))}% di ${x < 0 ? 'bawah' : 'atas'}` : ''; }, tulis = (x, t) => tulisTek($('#al-k-' + x), t || 'Riwayat belum cukup'), a = jauh(D.atap), b = jauh(D.m50), c = jauh(D.m200);
    tulis('hi', a && `Kini ${a} high closing 55 hari`); tulis('rv', Number.isFinite(D.v[N]) && `Closing terakhir ${F1.format(D.v[N])}x rata-rata`); tulis('rsi', Number.isFinite(D.r[N]) && `Closing terakhir ${F1.format(D.r[N])}`); tulis('m50', b && `Kini ${b} MA50`); tulis('m200', c && `Kini ${c} MA200`);
    if (!sah) { tulisTek($('#al-n'), 'Nyalakan minimal satu syarat'); tulisTek($('#al-lama'), ''); tulisTek($('#al-ket'), ' '); }
    else if (!h.bulan) { tulisTek($('#al-n'), 'Riwayat belum cukup'); tulisTek($('#al-lama'), ''); tulisTek($('#al-ket'), 'Saham ini belum lama listing. Alert tetap bisa dipasang.'); }
    else { tulisTek($('#al-n'), `Terpicu ${n}x`); tulisTek($('#al-lama'), `dalam ${tahunTek(h.bulan)}`); ketTek(); }
    tulisTek($('#al-med'), h && h.med != null ? pct(h.med) : '–'); $('#al-med').className = h && h.med != null ? '' : 'diam'; tulisTek($('#al-sem'), h && h.med != null ? pct(h.semua) : '–'); $('#al-sem').className = h && h.med != null ? '' : 'diam'; tulisTek($('#al-smp'), h && h.med != null ? `${h.sampel} sampel, tanpa dividen dan biaya` : `Sampel ${h ? h.sampel : 0}, minimal ${AH.MIN}`);
    $('#al-cv').setAttribute('aria-label', h ? `Riwayat pemicu ${IS}: ${n} kali dalam ${tahunTek(h.bulan)}.` : 'Riwayat pemicu'); gTek?.isi(D, k, h, langsung);
  }
  r.setAttribute('aria-valuetext', `RSI ${uTek.rsi.v < 0 ? 'di bawah' : 'di atas'} ${th}${h ? `, terpicu ${n} kali` : ''}`); v.setAttribute('aria-valuetext', `RVOL di atas ${F1.format(uTek.rv.x)} kali${h ? `, terpicu ${n} kali` : ''}`);
  const b = $('#at-b'), ada = sah && ALT.some((x) => x.s === IS && AH.sama(x.k, k)), N = D ? D.c.length - 1 : -1; b.disabled = !sah || ada; tulisTek(b, ada ? 'Alert ini sudah aktif' : 'Pasang alert');
  tulisTek($('#al-b-ket'), !sah || ada ? '' : D && AH.nilai(k, D.r[N], D.v[N], D.b[N]) ? 'Syarat sudah terpenuhi di closing terakhir. Alert terpicu saat syaratnya terbentuk lagi.' : s.old ? 'Saham ini sedang tidak ditransaksikan. Alert dinilai lagi setelah datanya kembali terbaru.' : !AH.status(s, DATA) ? 'Status teknikal belum ada di data ini. Alert mulai dinilai setelah pembaruan berikutnya.' : ''); return n;
}
const ketTek = () => { const h = hTek; if (h) tulisTek($('#al-ket'), h.n ? `${seringTek(h.n, h.bulan)}. Terakhir ${tglT(dTek.D.t[h.i.at(-1)])}.` : 'Longgarkan ambang atau kurangi syarat.'); };
// Jari di grafik: baca satu hari
const bacaHariTek = (i) => { if (i < 0 || !dTek) return ketTek(); const { D, q } = dTek; tulisTek($('#al-ket'), `${tglT(D.t[i])}: closing ${num(D.c[i] / q)}, RSI ${Number.isFinite(D.r[i]) ? F0.format(D.r[i]) : '–'}, RVOL ${Number.isFinite(D.v[i]) ? F1.format(D.v[i]) : '–'}x`); };
function pasangTeknikal() {
  const k = AH.syarat(kTek()), s = BY[IS]; if (!k || !s) return; bacaALT(); if (ALT.some((x) => x.s === IS && AH.sama(x.k, k))) return hitungTek(); if (ALT.length >= 40) return toast('Maksimum 40 alert teknikal. Hapus sebagian dulu.');
  const t = Date.now(), x = AH.status(s, DATA), D = dTek && dTek.s === IS && dTek.D; ALT.unshift({ id: t.toString(36), s: IS, k, dari: x ? x.hari.at(-1) : D ? AH.tgl(D.t.at(-1)) : s.day, at: t, picu: [], baca: true }); const oke = simpanALT(); buzz(10); dompet(); segarDaftar(); toast(oke ? `Alert ${IS} aktif: ${AH.nama(k)}` : PENUH);
}

/* ---------- grafik riwayat: harga, MA dan level breakout yang dipakai, lalu lajur RSI dan RVOL. Kotak kuning: hari terpicu ---------- */
function GrafikAlert(cv, baca) {
  const g = cv.getContext('2d'), TP = 6, w = {}, HL = { rsi: 62, rv: 40 }; let D = null, K = {}, a0 = 0, raf = 0, t0 = 0, W = 0, H = 0, C = null, M = null, kena = new Set(), th = { rsi: 30, rv: 2 }, jari = -1, mati = false, atasR = false;
  const warna = () => { const c = getComputedStyle(cv); C = {}; for (const k of ['ink', 'redup', 'garis', 'dasar', 'matahari', 'air', 'ungu']) C[k] = c.getPropertyValue('--' + k).trim(); C.f = `560 ${Math.max(12, .75 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16))}px Mona, system-ui, sans-serif`; };
  const minta = () => { raf ||= requestAnimationFrame(lukis); };
  const ro = 'ResizeObserver' in window ? new ResizeObserver(minta) : null, mo = new MutationObserver(() => { C = null; minta(); }); ro?.observe(cv); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-gelap', 'data-ukuran'] });
  function lukis(t) {
    raf = 0; if (mati || !D) return; if (!C) warna(); const dt = Math.min(48, t - t0) || 16, q = hemat.matches ? 1 : 1 - Math.exp(-dt / 70); t0 = t; let lagi = false;
    const dekat = (k, ke) => { const x = w[k] ?? 0; if (x === ke) return x; let y = x + (ke - x) * q; if (Math.abs(ke - y) < .004 * Math.max(1, Math.abs(ke))) y = ke; else lagi = true; return (w[k] = y); };
    const r = Math.min(3, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); } g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
    const pR = dekat('pr', K.rb != null || K.ra != null ? 1 : 0), pV = dekat('pv', K.rv != null ? 1 : 0), kanan = 34, L = W - kanan, N = D.c.length - 1, X = (i) => TP + ((i - a0) / (N - a0 || 1)) * (L - 2 * TP), dasar = H - 18, hR = Math.min(HL.rsi, H * .3) * pR, hV = Math.min(HL.rv, H * .2) * pV, bawah = dasar - (hR + 8 * pR) - (hV + 8 * pV), atas = 8, y1 = bawah - 8;
    let lo = Infinity, hi = -Infinity; for (let i = a0; i <= N; i++) { if (D.c[i] < lo) lo = D.c[i]; if (D.c[i] > hi) hi = D.c[i]; } const Y = (v) => atas + (1 - (v - lo) / (hi - lo || 1)) * (y1 - atas), px = 1 / r;
    g.font = C.f; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    // kisi: awal tiap kuartal
    { let k0 = null, xa = -99; for (let i = a0; i <= N; i++) { const d = new Date(D.t[i] * 864e5), k = d.getUTCFullYear() * 4 + Math.floor(d.getUTCMonth() / 3); if (k0 != null && k !== k0) { const x = Math.round(X(i)) + px / 2; g.strokeStyle = C.garis; g.lineWidth = 1; g.beginPath(); g.moveTo(x, atas - 4); g.lineTo(x, dasar); g.stroke(); const s = TGL.bt.format(d), l = g.measureText(s).width; if (x - xa > l + 14 && x + l < W) { g.fillStyle = C.redup; g.textAlign = 'left'; g.fillText(s, x, H - 3); xa = x + 0; } } k0 = k; } }
    const garis = (a, warnaG, tebal, al, y, putus) => { if (al < .02) return; g.globalAlpha = al; g.strokeStyle = warnaG; g.lineWidth = tebal; if (putus) g.setLineDash(putus); g.beginPath(); let on = false; for (let i = a0; i <= N; i++) { const v = a[i]; if (!Number.isFinite(v)) { on = false; continue; } const x = X(i), z = y(v); if (on) g.lineTo(x, z); else g.moveTo(x, z); on = true; } g.stroke(); g.setLineDash([]); g.globalAlpha = 1; };
    // harga
    g.save(); g.beginPath(); g.rect(0, 0, L, bawah); g.clip(); garis(D.atap, C.redup, 1, dekat('hi', K.hi ? .8 : 0), Y, [3, 3]); garis(D.m50, C.air, 1.5, dekat('m50', K.m50 ? 1 : 0), Y); garis(D.m200, C.ungu, 1.5, dekat('m200', K.m200 ? 1 : 0), Y); g.restore(); garis(D.c, C.ink, 1.6, 1, Y);
    g.textAlign = 'left'; g.globalAlpha = 1;
    // lajur RSI: garis ambang dan bagian yang melewatinya
    if (pR > .02) { const y0 = bawah + 8 * pR, y = (v) => y0 + (1 - (Math.max(12, Math.min(88, v)) - 12) / 76) * hR, T = dekat('trsi', th.rsi), yt = y(T); garis(D.r, C.redup, 1.1, pR * .75, y); g.save(); g.beginPath(); if (atasR) g.rect(0, y0 - 2, L, Math.max(0, yt - y0 + 2)); else g.rect(0, yt, L, y0 + hR - yt + 4); g.clip(); garis(D.r, C.ink, 2, pR, y); g.restore(); ambang(yt, pR, F0.format(th.rsi)); }
    if (pV > .02) { const y0 = dasar - hV, mx = 5.5, y = (v) => y0 + (1 - Math.min(v, mx) / mx) * hV, T = dekat('trv', th.rv), yt = y(T), lb = Math.max(1, ((L - 2 * TP) / (N - a0 || 1)) * .7); for (let i = a0; i <= N; i++) { const v = D.v[i]; if (!Number.isFinite(v)) continue; const z = y(v), on = v > th.rv; g.globalAlpha = pV * (on ? 1 : .38); g.fillStyle = on ? C.ink : C.redup; g.fillRect(X(i) - lb / 2, z, on ? Math.max(1.6, lb) : lb, dasar - z); } g.globalAlpha = 1; ambang(yt, pV, F1.format(th.rv) + 'x'); }
    const besar = dekat('mk', kena.size > 18 ? 5 : 8); // banyak pemicu: tandanya mengecil supaya garis harganya tetap terbaca
    // pemicu: tumbuh dan menyusut saat ambang digeser
    for (let i = a0; i <= N; i++) { const ke = kena.has(i) ? 1 : 0; let m = M[i]; if (m !== ke) { m += (ke - m) * q; if (Math.abs(ke - m) < .02) m = ke; else lagi = true; M[i] = m; } if (!m) continue; const x = X(i), y = Y(D.c[i]), s = besar * m; g.globalAlpha = (besar > 7 ? .55 : .35) * m; g.strokeStyle = C.matahari; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, dasar); g.stroke(); g.globalAlpha = 1; g.fillStyle = C.dasar; g.fillRect(x - s / 2 - 1.5, y - s / 2 - 1.5, s + 3, s + 3); g.fillStyle = C.ink; g.fillRect(x - s / 2 - .5, y - s / 2 - .5, s + 1, s + 1); g.fillStyle = C.matahari; g.fillRect(x - s / 2 + .5, y - s / 2 + .5, Math.max(0, s - 1), Math.max(0, s - 1)); }
    if (jari >= 0) { const x = Math.round(X(jari)) + .5; g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, dasar); g.stroke(); }
    if (lagi) minta();
    function ambang(y, al, s) { g.globalAlpha = al; g.strokeStyle = C.matahari; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke(); g.fillStyle = C.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, L + 6, y + .5); g.textBaseline = 'alphabetic'; g.globalAlpha = 1; }
  }
  const tunjuk = (e) => { if (!D) return; const N = D.c.length - 1, L = W - 34, i = Math.max(a0, Math.min(N, Math.round(a0 + ((e.offsetX - TP) / (L - 2 * TP)) * (N - a0)))); let j = i, dk = 9; for (const x of kena) { const p = Math.abs(((x - a0) / (N - a0 || 1)) * (L - 2 * TP) + TP - e.offsetX); if (p < dk) { dk = p; j = x; } } if (j !== jari) { if (kena.has(j)) buzz(4); jari = j; baca(j); minta(); } }, lepas = () => { if (jari >= 0) { jari = -1; baca(-1); minta(); } };
  let tahan = false; cv.addEventListener('pointerdown', (e) => { tahan = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} tunjuk(e); }); cv.addEventListener('pointermove', (e) => { if (tahan || e.pointerType === 'mouse') tunjuk(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(k, () => { tahan = false; lepas(); });
  return { isi(d, k, h, langsung) { if (d !== D) { D = d; M = new Float32Array(d.c.length); const akhir = d.t[d.c.length - 1]; a0 = 0; while (a0 < d.c.length - 2 && d.t[a0] <= akhir - 730) a0++; } K = k; kena = new Set(h ? h.i : []); if (k.rb != null || k.ra != null) { th.rsi = k.rb ?? k.ra; atasR = k.ra != null; } if (k.rv != null) th.rv = k.rv; if (langsung || w.trsi == null) { w.trsi = th.rsi; w.trv = th.rv; w.pr = k.rb != null || k.ra != null ? 1 : 0; w.pv = k.rv != null ? 1 : 0; } minta(); }, buang() { mati = true; cancelAnimationFrame(raf); ro?.disconnect(); mo.disconnect(); } };
}

/* ---------- sambungan ---------- */
Object.assign(ACT, { semuaalert: semuaAlert, altbaca: () => { bacaTeknikal(); buzz(4); }, pasangteknikal: pasangTeknikal, ulangtek: () => { $('#al-n').textContent = 'Memuat riwayat'; muatTek(BY[IS]); } });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, sg = d.v && b.parentNode.dataset.seg;
  if (d.hapusteknikal) hapusTeknikal(d.hapusteknikal); else if (d.nyala) { uTek[d.nyala].on = !uTek[d.nyala].on; buzz(8); hitungTek(); } else if (d.templat) { pakaiTek(TEMPLAT_AL[d.templat][1]); buzz(6); hitungTek(); }
  else if (sg === 'jenisalert') { if (jenisAL !== d.v) { jenisAL = d.v; isiJenis(); } } else if (sg === 'al-rsi') { uTek.rsi.v = +d.v; hitungTek(); } else if (sg === 'al-m50' || sg === 'al-m200') { uTek[sg.slice(3)].v = +d.v; hitungTek(); } });
{ let raf = 0, nA = -1; document.addEventListener('input', (e) => { const k = e.target.dataset.ambang; if (!k) return; if (k === 'rsi') uTek.rsi.a[uTek.rsi.v] = +e.target.value; else uTek.rv.x = Math.round(+e.target.value * 10) / 10; raf ||= requestAnimationFrame(() => { raf = 0; const n = hitungTek(); if (n !== nA) { nA = n; buzz(4); } }); }); }
addEventListener('storage', (e) => { if (e.key !== 'yh.alertteknikal') return; bacaALT(); if (DATA) { home(); dompet(); segarDaftar(); } });
