/* Saring (saring sendiri) dan Pilihkan (dibantu memilih). Hitungan ringan, semuanya di HP. */
'use strict';
const D100 = (t) => `skor min. ${t}`, juta = (x) => (x >= 1e6 ? `Rp${F1.format(x / 1e6).replace(',0', '')} juta` : `Rp${F0.format(x / 1e3)} ribu`);
// k: nilai saham; a: batas longgar, sedang, ketat; kecil: makin kecil makin ketat; kosong: data kosong tetap lolos
const SYARAT = {
  rapor: { n: 'Report Card', k: (s) => RAPOR.persen(s), a: [50, 60, 75], t: (v) => `min. ${v}% lulus`, q: 'Kriteria lulus dari 30: valuasi, profitabilitas, growth, kesehatan, dividen, teknikal.' },
  fskor: { n: 'Piotroski F-Score', k: (s) => (s.sk ? s.sk[0] : null), a: [5, 7, 8], t: (v) => `min. ${v} dari 9`, q: 'Sembilan kriteria laba, neraca, dan efisiensi. Tidak berlaku untuk bank.' },
  zskor: { n: 'Altman Z-Score', k: (s) => (s.sk ? s.sk[2] : null), a: [1.1, 2.6, 5], t: (v) => `min. ${F1.format(v)}`, q: 'Risiko gagal bayar. Di atas 2,6 aman, tanpa sektor keuangan.' },
  usaha: { n: 'Fundamental', k: (s) => s.rep.usaha, a: [40, 60, 75], t: D100, q: 'Skor profitabilitas, leverage, dan growth, 0–100.' },
  kuat: { n: 'Relative strength (RS)', k: (s) => s.x.rs, a: [40, 60, 85], t: (v) => `RS min. ${v}`, q: 'Peringkat kinerja harga terhadap saham acuan di bursa yang sama, 0–100.' },
  wajar: { n: 'Valuasi', k: (s) => s.rep.wajar, a: [45, 60, 75], t: D100, q: 'Skor PER dan PBV relatif terhadap sektornya. Tinggi berarti murah.' },
  modal: { n: 'Harga per lot', k: (s) => idr(s) * unit(s), a: [2e6, 1e6, 5e5], kecil: 1, t: (v) => `maks. ${juta(v)}`, q: '1 lot = 100 saham. Saham AS dihitung per saham.' },
  arah: { n: 'Tren', k: (s) => s.rep.arah, a: [45, 60, 75], t: D100, q: 'Skor MA, momentum, dan struktur harga, 0–100.' },
  cair: { n: 'Likuiditas', k: (s) => s.val, a: [1e9, 1e10, 5e10], t: (v) => `min. ${big(v)}/hari`.replace(',0', ''), q: 'Median nilai transaksi 20 hari.' },
  dividen: { n: 'Dividend yield', k: (s) => (s.f.div < 25 ? s.f.div : null), a: [2, 4, 6], t: (v) => `min. ${v}%`, q: 'Dividen 12 bulan terakhir dibagi harga.' },
  utang: { n: 'DER', k: (s) => (s.sec === 'Keuangan' ? 0 : s.f.der), a: [150, 100, 50], kecil: 1, t: (v) => `maks. ${v}%`, q: 'Debt to equity ratio. Sektor keuangan dikecualikan.' },
  laba: { n: 'EPS growth', k: (s) => s.f.eps, a: [0, 10, 25], t: (v) => `min. ${v}% YoY`, q: 'Pertumbuhan laba terhadap tahun sebelumnya.' },
  tenang: { n: 'Volatilitas (ATR)', k: (s) => s.x.at, a: [5, 3.5, 2.5], kecil: 1, t: (v) => `maks. ${F1.format(v).replace(',0', '')}%`, q: 'Rata-rata rentang gerak harian terhadap harga.' },
  lantai: { n: 'Jarak ke support', k: (s) => s.x.lt, a: [8, 5, 2.5], kecil: 1, t: (v) => `maks. ${F1.format(v).replace(',0', '')}%`, q: 'Support: area yang pernah menahan penurunan.' },
  atap: { n: 'Jarak ke resistance', k: (s) => (s.x.ap == null ? 999 : s.x.ap), a: [4, 7, 12], t: (v) => `min. ${v}%`, q: 'Resistance: area yang pernah menahan kenaikan.' },
  rsi: { n: 'RSI (14)', k: (s) => s.x.ri, a: [70, 60, 45], kecil: 1, t: (v) => `maks. ${v}`, q: 'Di atas 70 overbought, di bawah 30 oversold.' },
  panjang: { n: 'Harga vs MA200', k: (s) => s.x.d2, a: [0, 5, 15], t: (v) => (v ? `min. +${v}%` : 'di atas MA200'), q: 'Filter tren jangka panjang.' },
  meledak: { n: 'Relative volume (RVOL)', k: (s) => s.x.rv, a: [1.2, 1.7, 2.5], t: (v) => `min. ${F1.format(v)}x`, q: 'Volume terakhir dibanding rata-ratanya.' },
  bacaan: { n: 'Rating teknikal', k: (s) => (s.x.tk ? s.x.tk[0] : null), a: [5, 7, 9], t: (v) => `min. ${v} dari 11 bullish`, q: 'Gabungan 11 indikator: MA, MACD, RSI, ADX, dan lainnya.' },
  diskon: { n: 'Drawdown 52W high', k: (s) => (s.hi ? (1 - s.p / s.hi) * 100 : null), a: [15, 30, 45], t: (v) => `min. ${v}%`, q: 'Penurunan dari harga tertinggi 52 minggu.' },
};
const KATA = ['semua', 'longgar', 'sedang', 'ketat'], PINTAS = {
  kuat: { n: 'Momentum', s: { kuat: 3, arah: 3, cair: 1 } }, murah: { n: 'Value', s: { usaha: 2, wajar: 2, cair: 1 } }, dividen: { n: 'Dividend', s: { dividen: 2, usaha: 1, tenang: 2, cair: 1 } }, lantai: { n: 'Near support', s: { lantai: 2, atap: 1, cair: 1 } },
};
let SR = Object.assign({ usaha: 1, kuat: 1, wajar: 0, modal: 0 }, store.get('saring', null) || {}); for (const k in SR) if (!SYARAT[k] || !(SR[k] >= 0 && SR[k] <= 3)) delete SR[k];
/* Sinyal teknikal. Rumusnya di pipeline/sinyal.cjs; di sini hanya nama, arti, dan angka yang ditunjukkan. */
const kali = (s) => (s.x.rv ? `RVOL ${F1.format(s.x.rv)}x` : '');
const SINYAL = {
  tembus: { n: 'Breakout', q: 'Close di atas resistance, RVOL min. 1,5x.', r: kali },
  siap: { n: 'Konsolidasi', q: 'Range menyempit, maks. 4% di bawah resistance.', r: (s) => { const r = s.x.dr ?? s.x.ap; return r == null ? '' : `${F1.format(r)}% ke resistance`; } },
  bertahan: { n: 'Breakout retest', q: 'Pullback ke level breakout dan bertahan di atasnya.', r: (s) => (s.x.lt == null ? '' : `${F1.format(s.x.lt)}% di atas support`) },
  kumpul: { n: 'Akumulasi', q: 'Estimasi dari harga dan volume, bukan broker summary.', r: (s) => `Skor akumulasi ${s.x.ak}` },
  puncak: { n: '52-week high', q: 'New high setahun, RVOL min. 1,3x.', r: kali },
  ramai: { n: 'Volume spike', q: 'Harga naik dengan RVOL min. 3x.', r: kali },
  istirahat: { n: 'Pullback uptrend', q: 'Uptrend, harga kembali ke EMA20, RSI 40–62.', r: (s) => `1 bulan ${pct(s.m)}` },
  balik: { n: 'Oversold reversal', q: 'RSI maks. 35 dengan divergence atau stochastic cross.', r: (s) => `1 bulan ${pct(s.m)}` },
  jebol: { n: 'Breakdown', q: 'Close di bawah support, RVOL min. 1,5x.', r: kali, awas: 1 },
  lepas: { n: 'Distribusi', q: 'Estimasi dari harga dan volume, bukan broker summary.', r: (s) => `Skor distribusi ${s.x.ds}`, awas: 1 },
  // Money flow (arus-hitung.js): satu ukuran saja, sedangkan Akumulasi di atas skor gabungan volume, OBV, CMF, dan absorption. mf: kunci rekam jejaknya
  arus: { n: 'Money flow positif', q: 'Money flow 20 hari min. +0,15. Estimasi, bukan broker summary.', r: (s) => (s.mf ? `Money flow ${MFLOW.fl(s.mf[0])}, ${s.mf[3]} hari` : ''), mf: 'a' },
  intens: { n: 'Intensity ≥3x', q: 'Nilai transaksi min. 3x median 60 hari. Tidak menunjukkan arah.', r: (s) => (s.mf ? `Intensity ${MFLOW.kaliI(s.mf[1])}` : ''), mf: 'i' },
};
const punyaSinyal = (s, k) => (s.sg || []).includes(k); let SG = (store.get('sinyal', null) || []); if (!Array.isArray(SG)) SG = []; SG = SG.filter((k) => SINYAL[k]);
// Rekam jejak apa adanya: sinyal yang belum terbukti tidak boleh terdengar menjanjikan
const jejak = (k) => { if (SINYAL[k].mf) return MFLOW.jejak(SINYAL[k].mf); const u = UJI && UJI.sinyal && UJI.sinyal[k]; if (!u || u.untungPct == null || u.n < 30) return ''; const a = F0.format(u.untungPct), b = F0.format(u.acakPct); return `Backtest BEI, 20 hari: win rate ${a}%, pilihan acak ${b}%. ${/^belum/.test(u.cap) ? 'Belum signifikan.' : /buruk/.test(u.cap) ? 'Signifikan lebih buruk.' : 'Ada indikasi positif.'}`; };
// Satu baris di lembar Filter untuk sinyal yang terakhir ditekan
const kataSinyal = (k) => { const e = $('#sgk'), u = UJI && UJI.sinyal && UJI.sinyal[k]; if (!e) return; e.hidden = !k; e.textContent = k ? `${SINYAL[k].q}${SINYAL[k].mf ? ' ' + jejak(k) : u && u.untungPct != null && u.n >= 30 ? ` Win rate ${F0.format(u.untungPct)}%, acak ${F0.format(u.acakPct)}%${/^belum/.test(u.cap) ? ', belum signifikan' : ''}.` : ''}` : ''; };
function sinyalHasil(k) {
  const c = SINYAL[k], u = (t) => (t ? t[0].toUpperCase() + t.slice(1) : ''), l = semesta().filter((s) => punyaSinyal(s, k)).sort((a, b) => (b.v === 'menarik') - (a.v === 'menarik') || (a.v === 'hindari') - (b.v === 'hindari') || b.sc - a.sc);
  openSheet(`<div class="kepala"><h2>${c.n}</h2><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><p class="keterangan">${c.q}</p><p class="keterangan" style="margin-top:.4rem">${jejak(k)}</p><button class="pil" data-act="gabung" data-k="${k}" style="margin:.8rem 0">Tambah filter</button><div style="margin:0 calc(var(--tepi)*-1)">${l.map((s) => row(s, u(c.r(s)) || s.n)).join('') || '<div class="kosong"><b>Tidak ada saham hari ini</b></div>'}</div>`, { label: c.n, ulang: () => sinyalHasil(k) });
}
const lolos = (s, k, lv) => { if (!lv) return true; const c = SYARAT[k], v = c.k(s); if (v == null || !isFinite(v)) return false; return c.kecil ? v <= c.a[lv - 1] : v >= c.a[lv - 1]; };
const semesta = () => DATA.stocks.filter((s) => s.mk === ui.mk && !s.old);
const cocok = (sr = SR, sg = SG) => semesta().filter((s) => sg.every((k) => punyaSinyal(s, k)) && Object.keys(sr).every((k) => lolos(s, k, Math.round(sr[k]))));
// Posisi tiap saham di sepanjang geseran (0–3,6); batas longgar, sedang, ketat tepat di 1, 2, 3
const letak = (k, l) => { const c = SYARAT[k], sg = c.kecil ? -1 : 1, v = l.map((s) => c.k(s)).filter((x) => x != null && isFinite(x)).map((x) => x * sg).sort((a, b) => a - b); if (!v.length) return []; const A = c.a.map((x) => x * sg), lo = Math.min(v[Math.floor(v.length * .03)], A[0] - 1e-9), hi = Math.max(v[Math.floor(v.length * .97)], A[2] + 1e-9), P = [lo, ...A, hi], T = [0, 1, 2, 3, 3.6]; return v.map((x) => { x = Math.max(lo, Math.min(hi, x)); let i = 0; while (i < 3 && x > P[i + 1]) i++; return T[i] + ((x - P[i]) / (P[i + 1] - P[i] || 1)) * (T[i + 1] - T[i]); }); };
// Batang lurus: berapa saham di tiap rentang nilai
const lereng = (k, l) => { const p = letak(k, l), N = 24, h = Array(N).fill(0); for (const x of p) h[Math.min(N - 1, Math.floor((x / 3.6) * N))]++; const m = Math.max(...h, 1), w = 100 / N; return h.map((v, i) => { const t = v ? Math.max(3, (v / m) * 37) : 0; return t ? `M${(i * w + .35).toFixed(2)} 40V${(40 - t).toFixed(1)}H${((i + 1) * w - .35).toFixed(2)}V40Z` : ''; }).join('') || 'M0 40H100'; };
let kawan = null;
function saring() {
  const l = semesta(), n = (k) => l.filter((s) => punyaSinyal(s, k)).length; const baris = (k) => { const c = SYARAT[k], lv = SR[k]; return `<div class="syarat" data-sy="${k}"><div><b id="ls-${k}">${c.n}</b><span id="ks-${k}"></span><small>${c.q}</small></div><div class="lereng"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="cp-${k}"><rect x="0" y="0" width="100" height="40"/></clipPath></defs><path d="${lereng(k, l)}" fill="var(--garis)"/><path d="${lereng(k, l)}" fill="var(--h1)" clip-path="url(#cp-${k})"/></svg><input type="range" min="0" max="3.6" step="0.01" value="${lv}" data-geser="${k}" aria-labelledby="ls-${k}"></div></div>`; };
  const lain = Object.keys(SYARAT).filter((k) => !(k in SR));
  openSheet(`<div class="hitung kunci"><div style="display:flex;justify-content:space-between;align-items:start"><div><strong id="jml">0</strong><p id="jmlk"></p></div><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><canvas id="kawanan" aria-hidden="true"></canvas></div>
  ${DATA.us ? `<div style="margin-top:.9rem">${seg('mk2', [['id', 'Indonesia'], ['us', 'Amerika']], ui.mk)}</div>` : ''}
  <div class="geser" style="margin:.9rem calc(var(--tepi)*-1) 0;padding-inline:var(--tepi)">${Object.entries(PINTAS).map(([k, x]) => `<button class="keping" data-pintas="${k}" aria-pressed="false">${x.n}</button>`).join('')}</div>
  <p class="keterangan kecil" id="ujip" style="margin-top:.6rem"></p>
  <h2 style="margin-top:1rem">Sinyal teknikal</h2><div class="geser" id="sgr" style="margin:.4rem calc(var(--tepi)*-1) .4rem;padding-inline:var(--tepi)">${Object.entries(SINYAL).map(([k, x]) => `<button class="keping" data-sg="${k}" aria-pressed="${SG.includes(k)}" ${n(k) || SG.includes(k) ? '' : 'disabled'}>${x.n} ${n(k)}</button>`).join('')}</div><p class="keterangan kecil" id="sgk" aria-live="polite"></p>
  ${Object.keys(SR).map(baris).join('')}
  ${lain.length ? `<h2>Tambah filter</h2><div class="pilihan" style="margin-top:.6rem">${lain.map((k) => `<button class="keping" data-tambah="${k}">+ ${SYARAT[k].n}</button>`).join('')}</div>` : ''}
  <div class="bilah"><button class="pil emas lebar" data-act="hasil" id="lihat"></button></div>`, { label: 'Filter', ulang: saring });
  kawan = Kawanan($('#kawanan'), l); for (const k in SR) kataSyarat(k); kataSinyal(SG.at(-1)); hitung();
}
function kataSyarat(k) { const lv = Math.round(Math.min(3, SR[k])), c = SYARAT[k], el = $('#ks-' + k); if (!el) return; el.textContent = lv ? c.t(c.a[lv - 1]) : 'semua'; const i = $(`[data-geser="${k}"]`); i.setAttribute('aria-valuetext', lv ? `${KATA[lv]}, ${c.t(c.a[lv - 1])}` : 'semua'); $(`#cp-${k} rect`).setAttribute('x', lv ? (Math.min(3, SR[k]) / 3.6) * 100 : 0); }
function hitung() {
  const l = semesta(), c = cocok(), set = new Set(c.map((s) => s.s)); kejar($('#jml'), c.length, (x) => String(Math.round(x))); const ya = c.filter((s) => s.v === 'menarik').length;
  let kosong = 0; for (const s of l) if (Object.keys(SR).some((k) => SR[k] >= .5 && (SYARAT[k].k(s) == null || !isFinite(SYARAT[k].k(s))))) kosong++;
  $('#jmlk').textContent = `dari ${l.length} saham lolos filter${kosong ? `. ${kosong} tanpa data lengkap` : ''}`; kawan && kawan.set(set);
  // Filter skor tanpa datanya: bukan "tidak ada yang cocok"
  if ((SR.fskor >= .5 || SR.zskor >= .5) && !SKOR.siap()) { $('#jmlk').textContent = SKOR.gagal() ? 'Skor fundamental belum bisa dimuat' : 'Memuat skor fundamental'; const t = $('#lihat'); t.textContent = SKOR.gagal() ? 'Coba lagi' : 'Memuat'; t.dataset.act = 'skormuat'; return 0; }
  const b = $('#lihat'); if (c.length) { b.textContent = `Lihat ${c.length} saham`; b.dataset.act = 'hasil'; } else { let m = null; const n0 = SG.length ? cocok(SR, []).length : 0; if (n0) { b.textContent = `Hapus sinyal (${n0} saham)`; b.dataset.act = 'lepassinyal'; } else for (const k in SR) if (SR[k] >= .5) for (let v = Math.round(SR[k]) - 1; v >= 0; v--) { const n = cocok({ ...SR, [k]: v }).length; if (n && (!m || n > m.n)) { m = { k, v, n }; break; } if (n) break; } if (n0) { /* tombol sudah diisi */ } else if (m) { b.textContent = `${m.v ? 'Longgarkan' : 'Hapus'} ${SYARAT[m.k].n} (${m.n} saham)`; b.dataset.act = 'longgar'; b.dataset.k = m.k; b.dataset.n = m.v; } else { b.textContent = 'Tidak ada hasil. Reset filter'; b.dataset.act = 'bebas'; } }
  const P = !SG.length && Object.entries(PINTAS).find(([, x]) => Object.keys(x.s).length === Object.keys(SR).filter((k) => SR[k] >= .5).length && Object.keys(x.s).every((k) => Math.round(SR[k] || 0) === x.s[k])); $$('[data-pintas]').forEach((x) => x.setAttribute('aria-pressed', !!P && x.dataset.pintas === P[0])); $('#ujip').textContent = P ? kataUji() : ''; return ya;
}
const kataUji = () => 'Backtest: preset ini belum signifikan mengungguli pilihan acak.';
// Angka yang dicari orangnya, ditulis di bawah kode saham: tanpa ini daftar hasil tidak bisa dibandingkan
const RINGKAS = { rapor: (v) => `Report Card ${F0.format(v)}%`, fskor: (v) => `F-Score ${v}`, zskor: (v) => `Z-Score ${SKOR.x1(v)}`, usaha: (v) => `fundamental ${v}`, kuat: (v) => `RS ${v}`, wajar: (v) => `valuasi ${v}`, modal: (v) => `${juta(v)}/lot`, arah: (v) => `tren ${v}`, cair: (v) => `${big(v)}/hari`, dividen: (v, s) => `yield ${F1.format(v)}%${PILIH.dividen(s).spesial ? ', termasuk dividen spesial' : ''}`, utang: (v) => `DER ${F0.format(v)}%`, laba: (v) => `EPS ${pct(v, 0)}`, tenang: (v) => `ATR ${F1.format(v)}%`, lantai: (v) => `${F1.format(v)}% dari support`, rsi: (v) => `RSI ${F0.format(v)}`, panjang: (v) => `${pct(v)} vs MA200`, meledak: (v) => `RVOL ${F1.format(v)}x`, bacaan: (v) => `${v} dari 11 bullish`, atap: (v) => (v >= 999 ? 'tanpa resistance' : `${F1.format(v)}% ke resistance`), diskon: (v) => `${F0.format(v)}% dari 52W high` };
const ringkas = (s) => { const g = SG.map((x) => SINYAL[x].r(s)).filter(Boolean).slice(0, 1); const k = Object.keys(SR).filter((x) => SR[x] >= .5 && !(x === 'utang' && s.sec === 'Keuangan')).sort((a, b) => ['dividen', 'wajar', 'diskon', 'lantai', 'atap', 'laba'].includes(b) - ['dividen', 'wajar', 'diskon', 'lantai', 'atap', 'laba'].includes(a)).slice(0, 2 - g.length); const t = [...g, ...k.map((x) => RINGKAS[x](SYARAT[x].k(s), s))].join(', '); return t ? t[0].toUpperCase() + t.slice(1) : s.n; };
function hasil() {
  // Hindari selalu di bawah. Dengan filter dividen, yang rutin membayar lebih dulu dan dividen spesial terakhir
  const c = cocok(), dv = SR.dividen >= .5, ya = c.filter((s) => s.v === 'menarik'), l = c.sort((a, b) => PILIH.hindariAkhir(a, b) || (dv ? PILIH.kelasDividen(a) - PILIH.kelasDividen(b) : 0) || (b.v === 'menarik') - (a.v === 'menarik') || (dv ? PILIH.urutDividen(a, b) : 0) || b.sc - a.sc);
  if (!l.length) return openSheet('<div class="kosong" style="padding-inline:0"><b>Tidak ada saham yang cocok</b></div><button class="pil lebar" data-act="bebas">Hapus filter</button>', { label: 'Hasil filter', ulang: hasil });
  openSheet(`<h2>${c.length} saham lolos filter</h2><p class="keterangan">${ya.length ? `${ya.length} juga lolos kriteria entry hari ini.` : 'Belum ada yang lolos kriteria entry hari ini.'}</p><div class="sb-pintu"><button class="pil" data-act="saring">Ubah filter</button>${l.length > 1 ? '<button class="pil" data-act="sebar" data-k="filter">Scatter</button>' : ''}</div>${l.length > 1 ? '<button class="tautan" data-act="jalur">Lihat chart satu per satu</button>' : ''}<div style="margin:0 calc(var(--tepi)*-1)">${l.map((s) => { const t = ringkas(s); return row(s, t, /spesial/.test(t)); }).join('')}</div>`, { label: 'Hasil filter', ulang: hasil });
}
/* Satu kotak satu saham. Yang gugur memudar saat digeser. */
function Kawanan(cv, l) {
  const g = cv.getContext('2d'), al = new Float32Array(l.length).fill(1), ke = new Float32Array(l.length).fill(1); let raf = 0, w1 = '', w2 = '';
  const lukis = () => { raf = 0; const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); } if (!w1) { const c = getComputedStyle(cv); w1 = c.getPropertyValue('--ink').trim(); w2 = c.getPropertyValue('--h1').trim(); } let bar = 1; while (Math.ceil(l.length / bar) * (H / bar) > W) bar++; const kol = Math.ceil(l.length / bar), u = Math.min(W / kol, H / bar); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); let lagi = 0;
    l.forEach((s, i) => { const d = ke[i] - al[i]; if (Math.abs(d) > .02 && !hemat.matches) { al[i] += d * .24; lagi = 1; } else al[i] = ke[i]; const x = (i % kol) * u, y = Math.floor(i / kol) * u, z = u - Math.max(1.5, u * .16); g.globalAlpha = .13 + .87 * al[i]; g.fillStyle = s.v === 'menarik' && ke[i] ? w2 : w1; g.fillRect(Math.round(x * r) / r, Math.round(y * r) / r, z, z); }); if (lagi) raf = requestAnimationFrame(lukis); };
  const minta = () => { raf ||= requestAnimationFrame(lukis); }; minta(); return { set(q) { l.forEach((s, i) => (ke[i] = q.has(s.s) ? 1 : 0)); minta(); } };
}

/* ---------- Pilihkan ---------- */
const PIL = {
  uang: { o: [[5e5, 'Rp500 ribu'], [1e6, 'Rp1 juta'], [5e6, 'Rp5 juta'], [1e7, 'Rp10 juta'], [5e7, 'Rp50 juta']] }, mk: { o: [['id', 'Indonesia'], ['us', 'Amerika']] },
  gaya: { o: [['kuat', 'Momentum'], ['sehat', 'Quality'], ['murah', 'Value'], ['dividen', 'Dividend']] }, sifat: { o: [['cair', 'Likuiditas tinggi'], ['tenang', 'Volatilitas rendah'], ['bebas', 'Semua']] },
};
const BOBOT = { kuat: { kuat: 50, arah: 30, usaha: 10, minat: 10 }, sehat: { usaha: 60, wajar: 15, kuat: 15, tenang: 10 }, murah: { wajar: 50, usaha: 35, arah: 15 }, dividen: { dividen: 50, usaha: 30, tenang: 20 } };
const NILAI = { kuat: (s) => s.x.rs, arah: (s) => s.rep.arah, usaha: (s) => s.rep.usaha, wajar: (s) => s.rep.wajar, minat: (s) => s.rep.minat, tenang: (s) => -s.x.at, dividen: (s) => (PILIH.dividen(s).spesial ? Math.min(3, s.f.div) : s.f.div), cair: (s) => s.val }; // dividen spesial tidak boleh menaikkan peringkat
let PK = Object.assign({ uang: 1e6, mk: 'id', gaya: 'sehat', sifat: 'cair' }, store.get('pilih', null) || {}), pkBuka = null; for (const k in PIL) if (!PIL[k].o.some((x) => x[0] === PK[k])) PK[k] = PIL[k].o[0][0];
function cariCocok() {
  const semua = DATA.stocks.filter((s) => s.mk === PK.mk && !s.old && s.val >= 1e9 && !bertugas(s.s)); const w = { ...BOBOT[PK.gaya] }; if (PK.sifat !== 'bebas') w[PK.sifat] = (w[PK.sifat] || 0) + 25;
  const pr = {}; for (const k in w) { const a = semua.map(NILAI[k]).filter((x) => x != null && isFinite(x)).sort((p, q) => p - q); pr[k] = (s) => { const v = NILAI[k](s); if (v == null || !isFinite(v)) return null; let i = 0; while (i < a.length && a[i] < v) i++; return a.length > 1 ? (i / (a.length - 1)) * 100 : 50; }; }
  const l = semua.filter((s) => s.v !== 'hindari' && (PK.gaya !== 'dividen' || s.f.div >= 3) && (PK.sifat !== 'tenang' || s.x.at <= 3.5)).map((s) => { let a = 0, t = 0, k0 = 0; for (const k in w) { const v = pr[k](s); t += w[k]; if (v == null) { a += 25 * w[k]; k0 += w[k]; } else a += v * w[k]; } return { s, c: a / t, bolong: k0 / t }; }).filter((x) => x.bolong <= .3 && x.c >= 60).sort((a, b) => (PK.gaya === 'dividen' ? PILIH.kelasDividen(a.s) - PILIH.kelasDividen(b.s) : 0) || b.c - a.c).map((x) => x.s);
  // Lolos kriteria dihitung lotnya; yang menunggu harga hanya ditampilkan bila 1 lot masih terjangkau
  const ya = l.filter((s) => s.v === 'menarik'); return { ada: ya.length, ...PILIH.susun(ya.map((s) => ({ s, sec: s.sec, ...satuLot(s, s.p) })), PK.uang), tunggu: l.filter((s) => s.wait && satuLot(s, s.p).one <= PK.uang) };
}
function pilihkan() {
  const w = (k) => `<button data-kata="${k}" aria-expanded="${pkBuka === k}">${PIL[k].o.find((x) => x[0] === PK[k])[1]}</button>`; if (!DATA.us) PK.mk = 'id';
  openSheet(`<div class="hitung" style="position:relative"><div style="display:flex;justify-content:flex-end;margin-bottom:-2.1rem"><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><p class="kalimat"><i class="sela"></i>Modal ${w('uang')}, pasar ${DATA.us ? w('mk') : 'Indonesia'}, strategi ${w('gaya')}, profil ${w('sifat')}.</p><div class="pilihan" id="opsi">${pkBuka ? PIL[pkBuka].o.map(([v, t]) => `<button class="keping" data-opsi="${v}" aria-pressed="${PK[pkBuka] === v}">${t}</button>`).join('') : ''}</div></div><div id="usul"></div>`, { label: 'Stock picker', ulang: pilihkan }); usulkan();
}
function usulkan() {
  const r = cariCocok(), n = r.l.length, satuan = (s, q) => `${F0.format(q)} ${s.mk === 'us' ? 'lembar' : 'lot'}`, spes = (s) => (PK.gaya === 'dividen' && PILIH.dividen(s).spesial ? ` Yield ${F1.format(s.f.div)}%, termasuk dividen spesial.` : '');
  // ikat: batas yang menentukan jumlah lot. Plan dibuka dengan batas yang sama, jadi lotnya sama
  const kartu = (x) => { const h = hitungUang(x.s, x.s.p, x.n * x.one * (1 + 1e-9)); x.h = h; return calon(x.s, `<b>${satuan(x.s, h.n)}, ${rp(h.bayar)}. Risiko ${rp(-h.rugi)}.</b>${spes(x.s)}`).replace('<button ', `<button data-ikat="${x.ikat === 'risiko' ? 'rugi' : 'uang'}" data-isi="${x.ikat === 'risiko' ? r.jatah.risiko : r.jatah.uang}" `); }, K = r.l.map(kartu), jml = (k) => r.l.reduce((a, x) => a + x.h[k], 0), bagian = (v) => pct((v / PK.uang) * 100).replace(/^[+−]/, '');
  const kepala = (j, q) => `<div style="padding-top:1rem"><h2>${j}</h2><p class="keterangan" style="margin-top:.3rem">${q}</p></div>`;
  $('#usul').innerHTML = n ? `${kepala(`${n} saham terpilih`, `Maks. ${n > 1 ? `1/${n} modal dan ` : ''}${F1.format(r.jatah.pct).replace(',0', '')}% risiko per saham, termasuk slippage.`)}<div class="usul">${K.join('')}</div>
  <dl class="rinci"><dt>Total pembelian</dt><dd>${rp(jml('bayar'))}</dd><dt>Sisa kas</dt><dd>${rp(PK.uang - Math.round(jml('bayar')))}</dd><dt>${n > 1 ? 'Rugi jika semua stop loss kena' : 'Rugi jika stop loss kena'}<small>Dengan slippage ${rp(jml('apes'))} (${bagian(jml('apes'))})</small></dt><dd class="turun">${rp(jml('rugi'))} (${bagian(jml('rugi'))})</dd></dl>`
    : r.ada ? kepala('Modal belum cukup', `Modal ${juta(PK.uang)} belum cukup untuk 1 lot dengan risiko maks. 2%.`)
      : r.tunggu.length ? `${kepala('Belum ada yang lolos kriteria', `Kas tetap 100%. ${r.tunggu.length} saham menunggu area entry.`)}<div class="usul">${r.tunggu.map((s) => calon(s, `${judulTunggu(s)}.${spes(s)}`)).join('')}</div>`
        : kepala('Belum ada yang lolos kriteria', 'Kas tetap 100%. Ubah strategi atau cek lagi setelah penutupan bursa.');
  $('#usul').insertAdjacentHTML('beforeend', '<p class="halus">Peringkat berdasarkan kesesuaian profil, bukan prediksi harga. Dalam backtest, metode ini belum signifikan mengungguli pilihan acak.</p>');
}

/* ---------- Berita ---------- */
// Arah dinilai dari judul dengan aturan kata di pipeline/nilai-berita.cjs. Layar hanya menampilkan, dan mengaku bila arahnya belum jelas.
let BS = 'kejadian'; const BUKAN = ['harga', 'pendapat', 'lain'], BERAT = ['gagalbayar', 'suspensi', 'uma', 'hukum', 'balikrugi'];
const arahKabar = (n) => (n > 0 ? ['baik', 'Positif'] : n < 0 ? ['buruk', 'Negatif'] : ['jelas', 'Netral']);
const umurKabar = (d) => { const m = Math.max(1, Math.round((Date.now() - d) / 6e4)); return m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : m < 2880 ? 'kemarin' : `${Math.floor(m / 1440)} hari lalu`; };
// Kabar dan harga dinilai terpisah: kabarnya buruk tetapi harganya malah naik (atau sebaliknya) diberi tanda netral, tidak dipaksa jadi satu
const BALIK = /(?:malah|justru|tapi|tetapi|namun)\s[^,]{0,25}?(?:(menguat|naik|melesat|melonjak|rebound|hijau)|(turun|melemah|anjlok|merosot|ambles|merah))/i;
const melawan = (q, p, t) => { if (!q[1]) return false; const m = String(t || '').match(BALIK), j = m ? (m[1] ? 1 : -1) : 0; return (j === -q[1] && !(q[2] * q[1] > 1)) || (q[2] != null && q[1] * (q[2] - (p || 0)) <= -2); };
const nadaKabar = (x) => { const n = new Set(x.s.map((q) => q[1])); return n.size > 1 ? null : x.s[0][1]; };
const milikku = () => new Set([...W.pos.map((x) => x.s), ...watch]);
const barisKabar = (x, kode) => { const i = BERITA.items.indexOf(x), q = kode ? x.s.find((y) => y[0] === kode) : x.s.length === 1 ? x.s[0] : null, n = q ? q[1] : nadaKabar(x), [k, t] = q && melawan(q, x.p, x.t) ? ['jelas', `${n > 0 ? 'Positif' : 'Negatif'}, harga ${n > 0 ? 'turun' : 'naik'}`] : n == null ? ['jelas', 'Campuran'] : arahKabar(n), l = x.s.slice(0, 4); return `<button class="brt" data-kabar="${i}"><span class="nada ${k}">${t}</span><small>${esc(x.m)}, ${umurKabar(x.d)}</small><b>${esc(x.t)}</b>${kode ? '' : `<span class="kena">${l.map(([s, , r]) => `<i>${esc(s)}${r == null ? '' : ` <span class="${kls(r)}">${pct(r)}</span>`}</i>`).join('')}${l.some((y) => y[2] != null) ? '<i class="diam">sejak berita</i>' : ''}${x.s.length > 4 ? `<i>+${x.s.length - 4}</i>` : ''}</span>`}</button>`; };
const kabarPenting = () => { const m = milikku(), bobot = (x) => (x.s.some((q) => m.has(q[0])) ? 4 : 0) + (BERAT.includes(x.j) ? 1.5 : 0) + Math.min(3, x.n * .5) + (x.r || x.q ? -1 : 0) - (Date.now() - x.d) / 864e5 * .6; return BERITA.items.filter((x) => !BUKAN.includes(x.j) && x.s.some((q) => q[1]) && (x.mk === 'id' || x.s.some((q) => m.has(q[0])))).sort((a, b) => bobot(b) - bobot(a)); };
function beritaHome() { if (!BERITA) return ''; const l = kabarPenting().slice(0, 3); if (!l.length) return ''; return `<div class="kepala"><h2>Berita emiten</h2></div>${l.map((x) => barisKabar(x)).join('')}<button data-act="berita" class="tautan">Lihat semua berita</button>`; }
const kabarnya = (s) => (BERITA ? BERITA.items.filter((x) => x.s.some((q) => q[0] === s.s)) : []);
const beritaBerat = (s) => kabarnya(s).filter((x) => BERAT.includes(x.j) && !x.q && x.s.some((q) => q[0] === s.s && q[1] < 0)).slice(0, 1).map((x) => `Sentimen negatif ${umurKabar(x.d)}: ${x.k.toLowerCase()}.`);
function beritaSaham(s) { if (!BERITA) return ''; const l = kabarnya(s).sort((a, b) => BUKAN.includes(a.j) - BUKAN.includes(b.j) || b.d - a.d).slice(0, 4); return `<h2>Berita</h2>${l.length ? l.map((x) => barisKabar(x, s.s)).join('') : '<p class="keterangan" style="margin-top:.3rem">Tidak ada berita dalam 14 hari terakhir.</p>'}`; }
function beritaSheet(ganti) {
  if (!BERITA) return; const m = milikku(), P = { kejadian: ['Material', (x) => !BUKAN.includes(x.j)], baik: ['Positif', (x) => x.s.some((q) => q[1] > 0 && !melawan(q, x.p, x.t))], buruk: ['Negatif', (x) => x.s.some((q) => q[1] < 0 && !melawan(q, x.p, x.t))], sahamku: ['Portofolio', (x) => x.s.some((q) => m.has(q[0]))], semua: ['Semua', () => true] }; if (!P[BS]) BS = 'kejadian';
  const l = BERITA.items.filter((x) => x.mk === ui.mk || (ui.mk === 'id' && x.z)).filter(P[BS][1]).slice(0, 60), geser = ganti ? $('#bsg')?.scrollLeft || 0 : 0;
  openSheet(`<div class="kepala"><h2>Berita saham</h2><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div>${DATA.us ? seg('mk4', [['id', 'Indonesia'], ['us', 'Amerika']], ui.mk) : ''}<div class="geser" id="bsg" style="margin:.6rem calc(var(--tepi)*-1) .2rem;padding-inline:var(--tepi)">${Object.entries(P).map(([k, x]) => `<button class="keping" data-saringkabar="${k}" aria-pressed="${BS === k}">${x[0]}</button>`).join('')}</div>${l.length ? l.map((x) => barisKabar(x)).join('') : `<div class="kosong"><b>${BS === 'sahamku' && !m.size ? 'Watchlist masih kosong' : 'Tidak ada berita'}</b>${BS === 'sahamku' ? 'Tekan bintang di halaman saham untuk menambah watchlist.' : 'Tidak ada berita kategori ini dalam 14 hari terakhir.'}</div>`}<p class="halus">Sentimen diklasifikasi otomatis dari judul, akurasi 83% pada 219 judul uji. Menilai isi berita, bukan arah harga. Diperbarui pukul ${jam(BERITA.at)}.</p>`, { label: 'Berita saham', ulang: beritaSheet }); if ($('#bsg')) $('#bsg').scrollLeft = geser;
}
// Kalimat penting untuk pemula: berita bagus yang harganya sudah naik duluan bukan lagi kesempatan
const reaksi = (n, r, p) => { if (r == null) return 'Belum ada perdagangan setelah berita.'; const b = r - (p || 0); return Math.abs(b) < 2 ? 'Sejalan dengan pasar, reaksi harga minim.' : n > 0 ? (b > 0 ? 'Outperform pasar, sebagian sudah priced in.' : 'Underperform pasar meski sentimen positif.') : n < 0 ? (b < 0 ? 'Underperform pasar, sebagian sudah priced in.' : 'Outperform pasar meski sentimen negatif.') : `${b > 0 ? 'Outperform' : 'Underperform'} pasar.`; };
function kabarSheet(i) {
  const x = BERITA && BERITA.items[i]; if (!x) return; const satu = x.s.length === 1, n = nadaKabar(x), [k, t] = satu && melawan(x.s[0], x.p, x.t) ? ['jelas', `${n > 0 ? 'Positif' : 'Negatif'}, harga ${n > 0 ? 'turun' : 'naik'}`] : n == null ? ['jelas', 'Campuran'] : arahKabar(n);
  openSheet(`<div class="kepala"><span class="nada ${k}">${t}</span><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><h2 class="judul-kabar">${esc(x.t)}</h2><p class="keterangan">${esc(x.m)}, ${umurKabar(x.d)}${x.n > 1 ? `. Ditulis ${x.n} media` : ''}</p>
  ${x.r || x.q ? `<p class="contoh" style="margin-top:.7rem">${x.q ? 'Belum terkonfirmasi.' : 'Masih rencana atau estimasi.'}</p>` : ''}
  <h2>${esc(x.k)}</h2><p class="keterangan">${esc(x.a)}</p><h2>Perlu dicek</h2><p class="keterangan">${esc(x.c)}</p>
  <h2>${satu ? 'Emiten terkait' : `${x.s.length} emiten terkait`}</h2><p class="keterangan">Return sejak sebelum berita${x.p == null ? '' : `. Rata-rata pasar ${pct(x.p)}`}.</p>
  <div class="kena-daftar">${x.s.map(([s, m, r, al]) => `<button data-open="${esc(s)}" ${BY[s] ? '' : 'disabled'}><span><b>${esc(s)}</b> <i class="${m > 0 ? 'naik' : m < 0 ? 'turun' : 'diam'}">${m > 0 ? 'positif' : m < 0 ? 'negatif' : 'netral'}</i><small>${al ? esc(al[0].toUpperCase() + al.slice(1)) + '. ' : ''}${reaksi(m, r, x.p)}${buktiTema(x.k, s)}</small></span><strong class="${r > 0 ? 'naik' : r < 0 ? 'turun' : ''}">${r == null ? '–' : pct(r)}</strong></button>`).join('')}</div>
  <a class="pil gelap lebar" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer" style="margin-top:1rem">Baca di ${esc(x.m)}</a><p class="halus">Klasifikasi dari judul, bukan isi berita. Bukan rekomendasi beli atau jual.</p>`, { label: x.t, ulang: () => kabarSheet(i) });
}
