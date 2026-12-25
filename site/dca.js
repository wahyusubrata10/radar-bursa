/* Simulasi DCA: layarnya. Hitungannya di dca-hitung.js dan seluruhnya dikerjakan di HP dari riwayat harga 5 tahun. */
'use strict';
const DCA = (() => {
  const SETOR = [1e5, 2e5, 3e5, 5e5, 75e4, 1e6, 15e5, 2e6, 3e6, 5e6, 75e5, 1e7, 15e6, 2e7, 3e7, 5e7], JANGKA = [12, 24, 36, 48, 60], N = 241, simpan = new Map(), IX = 'IHSG', bisa = (c) => c === IX || (BY[c] && BY[c].mk === 'id');
  const WARNA = { sekali: 'ungu', ihsg: 'air', deposito: 'matahari' }, jt = (x) => (x >= 1e9 ? `${F1.format(x / 1e9).replace(',0', '')} M` : x >= 1e6 ? `${F1.format(x / 1e6).replace(',0', '')} jt` : `${F0.format(x / 1e3)} rb`);
  let kode = IX, M = 1e6, H = 36, i = 0, lawan = 'ihsg', D = null, S = null, R = null, G = null, B = null, titik = -1, ke = 0, raf = 0, geserB = false;
  { const l = store.get('dca', null); if (l && typeof l === 'object') { if (typeof l.s === 'string') kode = l.s; if (SETOR.includes(l.m)) M = l.m; if (JANGKA.includes(l.h)) H = l.h; if (l.l === null || Object.keys(WARNA).includes(l.l)) lawan = l.l; } }
  const catat = () => store.set('dca', { s: kode, m: M, h: H, l: lawan });
  const nama = (c) => (c === IX ? 'Indeks Harga Saham Gabungan' : BY[c].n), tf = (o) => new Intl.DateTimeFormat('id-ID', { ...o, timeZone: 'UTC' }), FB = tf({ month: 'short', year: 'numeric' }), FH = tf({ day: 'numeric', month: 'short', year: 'numeric' }), FS = tf({ month: 'short' }), bln = (b) => FB.format(Date.UTC(Math.floor(b / 12), b % 12, 1)), hariT = (d) => FH.format(Math.floor(d) * 864e5);
  const NAMA = () => ({ dca: `DCA ${kode}`, sekali: 'Lump sum', ihsg: 'IHSG', deposito: 'Deposito 3% net' }), lawanAda = () => (kode === IX && lawan === 'ihsg' ? null : lawan);

  const tombol = (s) => (DATA.demo || s.mk !== 'id' ? '' : `<button class="lanjut dc-buka" data-dca="${s.s}"><b>Simulasi DCA</b><span>Setoran bulanan, 1–5 tahun</span></button>`);
  const kartu = () => (DATA.demo ? '' : `<section class="bagian lanjutan"><button class="lanjut" data-dca=""><b>Simulasi DCA</b><span>Setoran bulanan saham atau IHSG</span></button></section>`);

  function buka(c) {
    if (c && bisa(c)) kode = c; if (!bisa(kode)) kode = IX; catat(); berhenti(); const no = ++ke;
    openSheet(`<h2>Simulasi DCA</h2><button class="baru dc-saham" data-act="dcapilih" aria-label="Ganti saham, sekarang ${kode}"><span><b>${kode}</b>${esc(nama(kode))}</span><i>Ganti</i></button><div id="dc-isi"><p class="keterangan vb-tunggu" style="margin-top:1rem">Memuat riwayat 5 tahun</p></div>`, { label: 'Simulasi DCA', ulang: () => buka() }); muat(no);
  }
  async function muat(no) {
    let x = simpan.get(kode); const c = kode, e = $('#dc-isi', SB);
    if (!x || x.at !== DATA.at) try { const [h] = await Promise.all([c === IX ? null : fetch(`data/l/${encodeURIComponent(c)}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), muatRiwayat(RWgagal)]); if (!RW || (h && !Array.isArray(h.c))) throw new Error('riwayat'); x = { at: DATA.at, D: DCAH.siap(h, RW.d[c], RW.ihsg) }; simpan.set(c, x); if (simpan.size > 12) simpan.delete(simpan.keys().next().value); }
    catch (z) { if (no === ke && e.isConnected) e.innerHTML = '<div class="kosong" style="padding-inline:0;margin-top:1rem"><b>Data historis belum bisa dimuat</b>Periksa koneksi, lalu coba lagi.</div><button class="pil lebar" data-act="dcaulang" style="margin-top:.8rem">Coba lagi</button>'; return; }
    if (no !== ke || !e.isConnected) return; D = x.D; if (D.bln.length < 12) { e.innerHTML = '<div class="kosong" style="padding-inline:0;margin-top:1rem"><b>Riwayat harga di bawah 1 tahun</b>Pilih saham lain.</div>'; return; } gambar(e);
  }
  const maksH = () => JANGKA.filter((h) => h <= D.bln.length).at(-1);
  function gambar(e) {
    const Hx = Math.min(H, maksH()), ix = kode === IX, L = ['dca', 'sekali', ...(ix ? [] : ['ihsg']), 'deposito'], n = NAMA(), s = BY[kode]; hx = Hx; i = D.bln.length - Hx; titik = -1; tampil = null; bar = null;
    e.innerHTML = `<div class="dc-angka"><small id="dc-t"></small><b class="total" id="dc-v"></b><p><b id="dc-u"></b> <span id="dc-s"></span></p></div>
    <canvas id="dc-g" class="penuh kunci" role="img"></canvas>
    <div class="bg dc-ket"><div class="duaket"><span><i></i>DCA</span><span><i class="dc-setor"></i>Setoran</span><span id="dc-lw"></span></div></div>
    <div class="dc-atur"><label for="dc-m">Setoran per bulan</label><b id="dc-mt"></b><input type="range" id="dc-m" min="0" max="${SETOR.length - 1}" step="1" value="${SETOR.indexOf(M)}"></div>
    ${seg('dcah', JANGKA.map((h) => [h, `${h / 12} thn`]), Hx)}<p class="keterangan kecil dc-pesan" id="dc-p"></p>
    <h2>Perbandingan</h2><p class="keterangan kecil">Setoran dan periode sama, termasuk dividen. Ketuk untuk menampilkan di grafik.</p><div class="dc-banding">${L.map((k) => `<button data-dcal="${k}" ${k === 'dca' ? 'disabled' : `aria-pressed="${lawanAda() === k}"`}><b>${n[k]}</b><strong id="dc-n-${k}"></strong><span class="dc-bar" aria-hidden="true"><i id="dc-b-${k}" style="--w:var(--${k === 'dca' ? 'ink' : WARNA[k]})"></i></span><small id="dc-x-${k}"></small><small id="dc-r-${k}"></small></button>`).join('')}</div>
    <h2>Hasil per bulan mulai</h2><p class="keterangan" id="dc-sk"></p><canvas id="dc-d" class="penuh kunci" role="slider" tabindex="0" aria-label="Bulan mulai"></canvas><dl class="vb-baca" id="dc-rt"><div><dt>Terendah</dt><dd id="dc-lo"></dd></div><div><dt>Median</dt><dd id="dc-md"></dd></div><div><dt>Tertinggi</dt><dd id="dc-hi"></dd></div></dl>
    <details class="lipat"><summary><b>Rincian DCA</b><span id="dc-irr"></span></summary><dl class="rinci" id="dc-rc"></dl></details>
    <details class="lipat"><summary><b>Metodologi simulasi</b></summary><ul class="butir">${ix ? '<li>Dibeli di penutupan hari bursa pertama tiap bulan, tanpa lot dan tanpa fee.</li>' : '<li>Dibeli di penutupan hari bursa pertama tiap bulan, kelipatan 1 lot. Sisa kas dibawa ke bulan berikutnya.</li><li>Fee beli 0,15%, fee jual 0,25% di akhir periode.</li><li>Dividen dipotong pajak 10%, lalu dibelikan di pembelian berikutnya. Dihitung di ex-date, padahal dibayar beberapa minggu kemudian.</li><li>Stock split mengikuti jumlah lembar sebenarnya.</li>'}<li>Lump sum: seluruh setoran sudah tersedia dan dibelikan di bulan pertama.</li><li>IHSG: asumsi dividend yield 3,5% per tahun, dipotong pajak 10%, tanpa fee.</li><li>Deposito: asumsi bunga 3% per tahun setelah pajak, bunga majemuk.</li><li>Periode dengan bulan mulai berdekatan saling tumpang tindih, jadi bukan sampel terpisah.</li></ul></details>
    <p class="halus">${ix ? 'Hasil historis.' : 'Hasil historis. Saham delisting tidak termasuk, hasil cenderung terlalu tinggi.'}${s && s.old ? ` ${kode} sedang tidak diperdagangkan, dinilai di harga terakhir.` : ''}</p>`;
    for (const b of $$('[data-seg=dcah] button', e)) b.disabled = +b.dataset.v > D.bln.length;
    G = Kanvas($('#dc-g', e), lukisG); B = Kanvas($('#dc-d', e), lukisB); jariGrafik(G.cv, bacaG); jariGrafik(B.cv, bacaB, true); $('#dc-rc', e).parentNode.addEventListener('toggle', () => angka(false)); B.cv.addEventListener('keydown', (x) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[x.key]; if (d) { x.preventDefault(); pilihMulai(i + d); } }); segarkan('awal');
  }
  let hx = 36, tampil = null, dari = null, akhir = null, bar = null; const P = new Pegas(1), SK = new Pegas(0), ST_ = new Pegas(0), JB_ = new Pegas(0); // P: bentuk garis, SK: skala tegak, ST_: skala batang, JB_: jumlah batang, PT_: bentuk batang
  const berhenti = () => { cancelAnimationFrame(raf); G?.buang(); B?.buang(); G = B = null; };

  /* cara: 'awal' garis tumbuh, 'jari' mengikuti jari satu banding satu, selain itu bergerak ke bentuk baru */
  function segarkan(cara) {
    if (!D || !G) return; if (cara !== 'mulai') S = DCAH.sebar(D, hx, M); i = Math.max(0, Math.min(S.n - 1, i)); R = DCAH.deret(D, i, hx, M, N); const lw = lawanAda(), k = { dca: R.dca, setor: R.setor, lawan: lw ? R[lw] : R.setor }, langsung = cara === 'jari' || hemat.matches;
    const campur = (a, b, x) => a.map((v, n) => v + (b[n] - v) * x); if (tampil && !langsung) { dari = tampil; P.x0 = 0; P.jalan = false; P.menuju(1, { v: 0, resp: cara === 'mulai' ? .22 : .42 }); } else if (cara === 'awal' && !hemat.matches) { dari = { dca: R.setor, setor: R.setor, lawan: R.setor }; P.x0 = 0; P.jalan = false; P.menuju(1, { v: 0, resp: .7 }); } else { dari = null; P.x0 = 1; P.jalan = false; } akhir = { k, campur };
    // Skala tegak baru berubah kalau garisnya keluar dari bidang atau terlalu pendek, jadi saat nominal digeser garisnya sungguh naik
    const puncak = Math.max(...k.dca, ...k.setor, ...k.lawan) * 1.06, s0 = SK.ke; if (!(s0 > 0) || langsung && hemat.matches || cara === 'awal') { SK.x0 = SK.ke = puncak; SK.jalan = false; } else if (puncak > s0 || puncak < s0 * .62 || cara !== 'jari') SK.menuju(puncak, { resp: .4 });
    const r = Math.max(.05, ...S.l.map((x) => Math.abs(x.r))), kosong = Array(72).fill(0); bar = { dari: barKini() || kosong, ke: kosong.map((_, n) => (S.l[n] ? S.l[n].r : 0)) }; if (!(ST_.ke > 0) || hemat.matches || cara === 'awal') { ST_.x0 = ST_.ke = r; JB_.x0 = JB_.ke = S.n; ST_.jalan = JB_.jalan = false; } else { ST_.menuju(r, { resp: .4 }); JB_.menuju(S.n, { resp: .4 }); }
    PT_.x0 = langsung ? 1 : 0; PT_.jalan = false; if (!langsung) PT_.menuju(1, { v: 0, resp: .42 }); angka(cara !== 'jari' && cara !== 'awal'); putarL();
  }
  const PT_ = new Pegas(1), barKini = () => { if (!bar) return null; const x = Math.min(1, PT_.kini()[0]); return bar.ke.map((v, n) => (bar.dari[n] || 0) + (v - (bar.dari[n] || 0)) * x); };
  const putarL = () => { cancelAnimationFrame(raf); const s = [P, SK, ST_, JB_, PT_], f = () => { const t = performance.now(); let hidup = false; for (const p of s) if (p.jalan) { if ((t - p.t0) / 1000 > 12 / p.w) { p.x0 = p.ke; p.v0 = 0; p.jalan = false; } else hidup = true; } G?.minta(); B?.minta(); if (hidup && G) raf = requestAnimationFrame(f); }; f(); };

  /* ---------- angka ---------- */
  const pr = (r) => pct(r * 100), warna = (x) => (Math.abs(x) < .0005 ? 'diam' : x > 0 ? 'naik' : 'turun'), tulis = (id, t) => { const e = $(id, SB); if (e && e.textContent !== t) e.textContent = t; return e; };
  function kepala(halus) {
    const k = titik < 0 ? N - 1 : titik, v = R.dca[k], st = R.setor[k], u = v - st; tulis('#dc-t', titik < 0 ? `Nilai akhir, ${hariT(R.z)}` : `Nilai per ${hariT(R.t[k])}`); kejar($('#dc-v', SB), v, rp, !halus); const e = tulis('#dc-u', `${u > 0 ? '+' : ''}${rp(u)} (${pr(st ? u / st : 0)})`); if (e) e.className = warna(st ? u / st : 0); tulis('#dc-s', `dari setoran ${st >= 1e9 ? big(st) : rp(st)}`);
  }
  function angka(halus) {
    const x = S.l[i], n = NAMA(), mk = Math.max(x.dca, x.sekali, x.ihsg || 0, x.deposito), lw = lawanAda(); kepala(halus); tulis('#dc-mt', rp(M)); const sl = $('#dc-m', SB); if (sl) { sl.setAttribute('aria-valuetext', rp(M)); sl.style.setProperty('--n', `${(SETOR.indexOf(M) / (SETOR.length - 1)) * 100}%`); }
    const l = $('#dc-lw', SB); if (l.dataset.k !== String(lw)) l.innerHTML = lw ? `<i style="border-color:var(--${WARNA[lw]})"></i>${n[lw]}` : ''; l.hidden = !lw; l.dataset.k = String(lw);
    for (const k of ['dca', 'sekali', 'ihsg', 'deposito']) { const e = $(`#dc-n-${k}`, SB); if (!e) continue; kejar(e, x[k], rp, !halus); $(`#dc-b-${k}`, SB).style.transform = `scaleX(${(x[k] / mk).toFixed(4)})`; const r = x[k] / x.setor - 1, p = tulis(`#dc-r-${k}`, pr(r)); p.className = warna(r); tulis(`#dc-x-${k}`, k === 'dca' ? `Mulai ${bln(x.b)}` : S.n > 1 ? `DCA lebih tinggi di ${S.unggul[k]} dari ${S.n} periode` : ''); }
    const th = hx / 12, banyak = S.n > 1; const sk = banyak ? `<b>Rugi di ${S.rugi} dari ${S.n} periode ${th} tahun.</b> Geser untuk memilih bulan mulai.` : `Riwayat harga hanya memuat 1 periode ${th} tahun. Pilih jangka lebih pendek untuk melihat rentang hasil.`; if (angka.sk !== sk || !$('#dc-sk', SB).firstChild) $('#dc-sk', SB).innerHTML = angka.sk = sk; B.cv.hidden = $('#dc-rt', SB).hidden = !banyak; tulis('#dc-lo', pr(S.min)); tulis('#dc-md', pr(S.tengah)); tulis('#dc-hi', pr(S.maks));
    const c = B.cv; c.setAttribute('aria-valuemin', 0); c.setAttribute('aria-valuemax', S.n - 1); c.setAttribute('aria-valuenow', i); c.setAttribute('aria-valuetext', `Mulai ${bln(x.b)}, ${pr(x.r)}`); G.cv.setAttribute('aria-label', `Nilai DCA ${kode} mulai ${bln(x.b)}, ${th} tahun: ${rp(x.dca)} dari setoran ${rp(x.setor)}.`);
    const q = R.rinci, hr = DCAH.irrDari(D, i, hx, M, x.dca), ir = hr == null ? 'n/a' : pct(hr); tulis('#dc-irr', hr == null ? '' : `${ir}/thn`);
    tulis('#dc-p', q && !q.q ? 'Setoran belum cukup untuk 1 lot.' : q && q.beli < hx * .75 ? `Setoran di bawah harga 1 lot di sebagian bulan. Pembelian terjadi ${q.beli}x dalam ${hx} bulan.` : '');
    if (!$('#dc-rc', SB).parentNode.open) return; const b = (t, ket, v, k = '') => `<dt>${t}${ket ? `<small>${ket}</small>` : ''}</dt><dd class="${k}">${v}</dd>`; $('#dc-rc', SB).innerHTML = b('Return per tahun', 'XIRR, memperhitungkan tanggal tiap setoran', ir, hr == null ? '' : warna(hr / 100)) + b('Total setoran', `${hx} x ${rp(M)}`, rp(x.setor)) + (q ? b('Jumlah saham', '', q.q % 100 ? `${F0.format(q.q)} lembar` : `${F0.format(q.q / 100)} lot`) + (q.rata ? b('Harga rata-rata', 'Termasuk fee beli', num(Math.round(q.rata))) : '') + b('Nilai saham', 'Setelah fee jual 0,25%', rp(q.jual)) + b('Sisa kas', '', rp(q.kas)) + b('Dividen', 'Setelah pajak 10%, dibelikan ulang', rp(q.dividen)) + (q.hak ? b('Hak saham baru', 'Dianggap dijual di harga teoretis', rp(q.hak)) : '') + b('Total fee', 'Beli dan jual', rp(q.fee)) : '');
  }

  /* ---------- grafik nilai ---------- */
  const lane = () => 52 * G.hu, Xg = (k) => 12 + (k / (N - 1)) * (G.W - lane() - 16), kisi = (m) => { const p = 10 ** Math.floor(Math.log10(m / 3)), l = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => m / x <= 4.6); return l; };
  function bacaG(x) { const k = x == null ? -1 : Math.max(0, Math.min(N - 1, Math.round(((x - 12) / (G.W - lane() - 16)) * (N - 1)))); if (k === titik) return; const a = titik; titik = k; if (a >= 0 && k >= 0 && R.dca[a] < R.setor[a] !== R.dca[k] < R.setor[k]) buzz(5); kepala(false); G.minta(); }
  function lukisG({ g, W, H, w, hu, garis, jalur, huruf }) {
    if (!akhir) return; const x = Math.min(1, P.kini()[0]), k = dari ? Object.fromEntries(Object.keys(akhir.k).map((n) => [n, akhir.campur(dari[n], akhir.k[n], x)])) : akhir.k; tampil = k; const m = SK.kini()[0], bw = 24 * hu, dasar = H - bw, Y = (v) => dasar - (v / m) * (dasar - 8), kanan = W - lane(), st = kisi(SK.ke);
    huruf(12); g.textBaseline = 'middle'; g.textAlign = 'right'; for (let v = 0; v <= m; v += st) { garis(0, Y(v), kanan, Y(v), w.garis); g.fillStyle = w.redup; if (v && Y(v) > 6) g.fillText(jt(v), W - 12, Y(v)); }
    // Sumbu waktu: awal tahun, atau tiap tiga bulan kalau jangkanya setahun
    g.textAlign = 'left'; const a = new Date(R.a * 864e5), b0 = a.getUTCFullYear() * 12 + a.getUTCMonth(); for (let b = b0 + 1; ; b++) { const d = Date.UTC(Math.floor(b / 12), b % 12, 1) / 864e5; if (d >= R.z) break; if (hx === 12 ? b % 3 : b % 12) continue; const xx = Xg(((d - R.a) / (R.z - R.a)) * (N - 1)); garis(xx, 8, xx, dasar, w.garis); const t = b % 12 ? FS.format(d * 864e5) : String(Math.floor(b / 12)); if (xx < kanan - 32 * hu) g.fillText(t, xx + 2, H - bw / 2 + 2); }
    g.save(); g.beginPath(); g.rect(0, 0, kanan + 6, dasar + 1); g.clip(); jalur(N, Xg, (n) => Y(k.setor[n]), w.redup, 1.5, [5, 4]); const lw = lawanAda(); if (lw) jalur(N, Xg, (n) => Y(k.lawan[n]), w[WARNA[lw]], 2); jalur(N, Xg, (n) => Y(k.dca[n]), w.ink, 2.25); g.restore();
    const n = titik < 0 ? N - 1 : titik, xx = Xg(n); if (titik >= 0) garis(xx, 8, xx, dasar, w.ink); const kotak = (v, c) => { g.fillStyle = w.dasar; g.fillRect(xx - 6, Y(v) - 6, 12, 12); g.fillStyle = c; g.fillRect(xx - 4, Y(v) - 4, 8, 8); }; if (titik >= 0 && lw) kotak(k.lawan[n], w[WARNA[lw]]); kotak(k.dca[n], w.ink);
  }

  /* ---------- semua bulan mulai: satu batang tiap bulan ---------- */
  const lebarB = () => (B.W - 24 - 44 * B.hu) / JB_.kini()[0];
  function pilihMulai(n) { n = Math.max(0, Math.min(S.n - 1, n)); if (n === i) return; i = n; buzz(4); segarkan('mulai'); }
  function bacaB(x) { if (x != null && S.n > 1) pilihMulai(Math.floor((x - 12) / lebarB())); }
  function lukisB({ g, W, H, w, hu, garis, huruf }) {
    const v = barKini(); if (!v || !S) return; const r = ST_.kini()[0], lb = lebarB(), kanan = 12 + lb * JB_.kini()[0], bw = 24 * hu, atas = 26 * hu, puncak = Math.max(0, S.maks), dalam = Math.max(0, -S.min), bid = H - bw - atas - 4, skala = bid / Math.max(.06, puncak + dalam), nol = atas + puncak * skala, s = Math.min(1, r ? r / ST_.ke : 1);
    garis(0, nol, kanan, nol, w.redup); huruf(12); g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = w.redup; g.fillText('0%', W - 12, nol); if (dalam * skala > 18 * hu) g.fillText(pct(S.min * 100, 0), W - 12, nol + dalam * skala - 5); if (puncak * skala > 18 * hu) g.fillText(pct(S.maks * 100, 0), W - 12, atas + 5);
    v.forEach((y, n) => { const x = 12 + n * lb; if (x > kanan - lb * .4 || Math.abs(y) < 1e-6) return; const t = y * skala * s, tb = Math.max(1.5, Math.abs(t)); g.globalAlpha = n === i ? 1 : .62; g.fillStyle = document.documentElement.hasAttribute('data-gelap') ? (y < 0 ? w.turun : w.naik) : y < 0 ? w.m1 : w.h1; g.fillRect(x + Math.min(1, lb * .12), t < 0 ? nol : nol - tb, Math.max(1, lb - Math.min(2, lb * .24)), tb); }); g.globalAlpha = 1;
    // Tahun di bawah, dan bulan yang dipilih di atas batangnya
    g.textAlign = 'left'; g.fillStyle = w.redup; S.l.forEach((q, n) => { if (q.b % 12) return; const x = 12 + n * lb; garis(x, H - bw, x, H - bw + 6, w.redup); if (x < W - 60 * hu) g.fillText(Math.floor(q.b / 12), x + 3, H - bw / 2 + 4); });
    const x = 12 + (i + .5) * lb, t = `${bln(S.l[i].b)}  ${pr(S.l[i].r)}`; garis(x, atas - 6, x, H - bw, w.ink); huruf(12, 700); const lt = g.measureText(t).width / 2; g.textAlign = 'center'; g.fillStyle = w.ink; g.fillText(t, Math.max(12 + lt, Math.min(W - 12 - lt, x)), 10 * hu);
  }

  /* ---------- memilih saham ---------- */
  const barisP = (c) => `<button class="baris" data-dcas="${c}"><b>${c}</b><span class="diam kecil">${esc(nama(c))}</span><span class="kecil">${num(c === IX ? DATA.id.ix.p : BY[c].p)}</span></button>`;
  const cocok = (q) => { const id = DATA.stocks.filter((s) => s.mk === 'id'), t = q.trim().toLowerCase(), l = t ? id.filter((s) => `${s.s} ${s.n} ${s.k || ''}`.toLowerCase().includes(t)).sort((a, b) => b.s.toLowerCase().startsWith(t) - a.s.toLowerCase().startsWith(t)) : id.sort((a, b) => watch.includes(b.s) - watch.includes(a.s) || b.val - a.val); return [...(!t || 'ihsg indeks harga saham gabungan'.includes(t) ? [IX] : []), ...l.map((s) => s.s)]; };
  const daftar = (q) => cocok(q).map(barisP).join('') || '<div class="kosong"><b>Tidak ketemu</b>Coba kode seperti BBCA. Simulasi hanya untuk saham BEI.</div>';
  function pilih() { openSheet(`<h2>Pilih saham</h2><label class="kotak" style="margin:.7rem 0 .6rem">${ICON.cari}<input type="search" id="dc-q" placeholder="Kode atau nama" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Cari saham untuk simulasi"></label><div class="penuh" id="dc-dl">${daftar('')}</div>`, { label: 'Pilih saham DCA', ulang: pilih }); }

  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.dca != null) buka(d.dca || null); else if (d.dcas) { kode = d.dcas; catat(); buzz(5); history.back(); }
    else if (d.dcal) { lawan = lawanAda() === d.dcal ? null : d.dcal; catat(); buzz(5); $$('[data-dcal]', SB).forEach((x) => x.dataset.dcal !== 'dca' && x.setAttribute('aria-pressed', x.dataset.dcal === lawan)); segarkan('mulai'); }
    else if (d.v && b.parentNode.dataset.seg === 'dcah' && D && G) { const ujung = i === S.n - 1; H = hx = +d.v; catat(); if (ujung) i = D.bln.length - hx; titik = -1; segarkan(); } });
  document.addEventListener('input', (e) => { if (e.target.id === 'dc-q') $('#dc-dl', SB).innerHTML = daftar(e.target.value); else if (e.target.id === 'dc-m' && G) { const m = SETOR[+e.target.value]; if (m === M) return; M = m; buzz(4); segarkan('jari'); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'dc-m' && G) { catat(); segarkan(); } });
  Object.assign(ACT, { dcapilih: pilih, dcaulang: () => buka() }); return { tombol, kartu, buka };
})();
