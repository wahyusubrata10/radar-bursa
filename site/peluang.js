/* Penggaris Peluang: dari 100 kejadian serupa, berapa yang sampai target dulu, berapa yang kena batas rugi dulu, dan berapa yang belum keduanya dalam 20 hari bursa.
   jalan.json berisi 1.500 jalan harga 20 hari yang sungguh terjadi (889 saham Indonesia, 2005-2026), dibagi gejolak sahamnya. HP mengalikannya dengan gejolak saham yang dibuka.
   Aturan kena sama dengan aturan aplikasi: target cukup tersentuh, batas rugi dihitung saat bursa TUTUP di bawahnya. Sudah diperiksa stock-professor. */
'use strict';
const HARI_PELUANG = 20, HARI_TAWAR = 5;
// c: harga tutup, vol: transaksi. Gejolak harian yang diperkirakan untuk 20 hari ke depan, atau null bila riwayatnya kurang atau sahamnya sepi
function gejolakDepan(c, vol, koef) {
  const n = c.length; if (n < 251) return null; let ramai = 0; for (let i = n - 60; i < n; i++) if (!vol || vol[i] > 0) ramai++; if (ramai < 48) return null;
  const g = (m) => { let a = 0; for (let i = n - m; i < n; i++) a += Math.log(c[i] / c[i - 1]) ** 2; return Math.max(.004, Math.sqrt(a / m)); }, x = Math.exp(koef[0] + koef[1] * Math.log(g(20)) + koef[2] * Math.log(g(60)) + koef[3] * Math.log(g(250))); return Number.isFinite(x) ? x : null;
}
// J: {n, skala, h, c, l} dengan h dan c n x 20, l n x 5 (bilangan bulat). a dan b: jarak target dan batas dalam log
function peluangGaris(J, g, a, b) {
  const x = a / g / J.skala, y = b / g / J.skala; let t = 0, r = 0;
  for (let i = 0; i < J.n; i++) for (let k = i * HARI_PELUANG, z = k + HARI_PELUANG; k < z; k++) { if (J.h[k] >= x) { t++; break; } if (J.c[k] < y) { r++; break; } }
  return { target: (100 * t) / J.n, batas: (100 * r) / J.n };
}
// Peluang pesanan beli di bawah harga kebagian dalam 5 hari: harganya harus LEWAT di bawah tawaran, bukan sekadar menyentuh
function peluangTawar(J, g, d) { const x = d / g / J.skala; let n = 0; for (let i = 0; i < J.n; i++) for (let k = i * HARI_TAWAR, z = k + HARI_TAWAR; k < z; k++) if (J.l[k] < x) { n++; break; } return (100 * n) / J.n; }
// Dibulatkan ke 5 supaya tidak terlihat lebih teliti daripada kenyataannya; ketiganya selalu berjumlah 100
function bulat5(p) { const t = Math.round(p.target / 5) * 5, r = Math.min(100 - t, Math.round(p.batas / 5) * 5); return { target: t, batas: r, belum: 100 - t - r }; }
let JALAN = null, jalanJanji = null, GP = null, pgr = null, gagalP = false;
const buka64 = (s) => { const b = atob(s), o = new Int8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i) << 24 >> 24; return o; };
const ambilJalan = () => (jalanJanji ||= fetch('jalan.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => { const o = { ...j, h: buka64(j.h), c: buka64(j.c), l: buka64(j.l) }; if (o.h.length !== o.n * 20 || o.c.length !== o.n * 20 || o.l.length !== o.n * 5) throw new Error('pustaka rusak'); return (JALAN = o); }).catch((e) => { jalanJanji = null; throw e; }));
const kataP = (x) => (x < 10 ? 'kurang dari 10' : `sekitar ${x}`);
// Dipanggil sesudah riwayat harga saham datang
async function siapkanPeluang(s, h) { GP = null; if (s.mk !== 'id' || s.old || (s.jg && s.jg.l)) { gambarPenggaris(); return; } try { await ambilJalan(); } catch (e) { if (cur === s) { gagalP = true; gambarPenggaris(); } return; } gagalP = false; if (cur !== s) return; const g = gejolakDepan(h.c, h.vol, JALAN.koef); if (g) GP = { s: s.s, g }; gambarTiap(); gambarPenggaris(true); }
const hitungP = (s, beli, target, batas) => (GP && GP.s === s.s && JALAN && target > beli && batas < beli ? bulat5(peluangGaris(JALAN, GP.g, Math.log(target / beli), Math.log(batas / beli))) : null);
// 20 kotak lurus, satu kotak = 5 kejadian
const kotak20 = (p) => `<div class="kotak20" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i class="${i < p.batas / 5 ? 'r' : i >= 20 - p.target / 5 ? 't' : ''}"></i>`).join('')}</div>`;
const langkahH = (s, x, n) => { let v = x; for (let i = 0; i < Math.abs(n); i++) { const t = v < 200 || (n < 0 && v <= 200) ? 1 : v < 500 || (n < 0 && v <= 500) ? 2 : v < 2000 || (n < 0 && v <= 2000) ? 5 : v < 5000 || (n < 0 && v <= 5000) ? 10 : 25; v += Math.sign(n) * t; } return fraksi(s, v); };
function gambarPenggaris(baru) {
  const e = $('#penggaris', SB), s = cur; if (!e || !s) return; const p = rencana(s); if (!p) return;
  if (s.mk !== 'id') { e.innerHTML = ''; return; } if (!GP || GP.s !== s.s) { e.innerHTML = gagalP ? '<h2>Seberapa sering sampai?</h2><p class="keterangan">Belum bisa dimuat. Periksa internet, lalu buka saham ini lagi.</p>' : JALAN && hist ? '<h2>Seberapa sering sampai?</h2><p class="keterangan">Belum bisa dihitung. Riwayat harganya kurang dari setahun, atau transaksinya terlalu jarang.</p>' : ''; return; }
  if (p.t1 <= acuan(s) || p.cut >= acuan(s)) { e.innerHTML = `<h2>Seberapa sering sampai?</h2><p class="keterangan">${p.t1 <= acuan(s) ? 'Harganya sudah sampai target, jadi tidak ada lagi yang dihitung.' : 'Harganya sudah di bawah batas rugi. Rencana ini batal.'}</p>`; return; }
  if (baru || !pgr || pgr.s !== s.s) pgr = { s: s.s, t: p.t1, b: p.cut };
  const beliDi = acuan(s), atas = fraksi(s, beliDi * Math.exp(Math.max(3.2 * GP.g * Math.sqrt(20), Math.log(p.t1 / beliDi) * 1.15))), bawah = fraksi(s, beliDi * Math.exp(Math.min(-2.6 * GP.g * Math.sqrt(20), Math.log(p.cut / beliDi) * 1.15)));
  if (!$('.kotak20', e)) {
    e.innerHTML = `<div class="kepala" style="margin-top:1.4rem"><h2>Seberapa sering sampai?</h2><button class="tautan" data-act="peluang">Seberapa tepat?</button></div><p class="keterangan"><b>Tidak ada letak garis yang pasti untung.</b> Sesudah biaya, rata-ratanya sedikit rugi di mana pun garisnya.</p><p class="keterangan" id="pg-ket" style="margin-top:.5rem"></p><div id="pg-kotak"></div><div class="pg-jawab" id="pg-jawab" aria-live="polite"></div>${[['t', 'Target'], ['b', 'Batas rugi']].map(([k, n]) => `<div class="pg-geser ${k}"><label for="pg-${k}">${n}</label><button class="ikon" data-pg="${k}-" aria-label="${n} turun satu langkah">−</button><b id="pgv-${k}"></b><button class="ikon" data-pg="${k}+" aria-label="${n} naik satu langkah">+</button><input type="range" id="pg-${k}" min="0" max="1000"></div>`).join('')}<button class="tautan" data-act="pgawal" id="pg-awal" hidden>Kembali ke rencana</button><div id="pg-tawar"></div><p class="halus">Ini seberapa sering, bukan ramalan arah. Di tahun jatuh, batas rugi kena 10 sampai 15 kejadian lebih banyak dari 100.</p>`;
    if (!e.pasang) e.pasang = e.addEventListener('input', (v) => { const k = v.target.id.slice(3); if (k !== 't' && k !== 'b') return; const R = e.rentang[k]; const x = fraksi(cur, R[0] * Math.pow(R[1] / R[0], v.target.value / 1000)); if (x !== pgr[k]) { pgr[k] = k === 't' ? Math.max(x, langkahH(cur, acuan(cur), 1)) : Math.min(x, langkahH(cur, acuan(cur), -1)); buzz(3); gambarPenggaris(); } }) || 1;
  }
  e.rentang = { t: [beliDi, atas], b: [bawah, beliDi] }; if (pgr.t <= beliDi) pgr.t = p.t1; if (pgr.b >= beliDi) pgr.b = p.cut;
  const h = hitungP(s, beliDi, pgr.t, pgr.b), juta = (x) => ((x * (1 - FEE.s)) / (beliDi * (1 + FEE.b)) - 1) * 1e6; if (!h) { $('#pg-kotak').innerHTML = ''; $('#pg-jawab').innerHTML = '<p class="keterangan">Harga belinya sudah di luar garis.</p>'; return; }
  $('#pg-ket').textContent = `Dari 100 kejadian serupa, dibeli di ${num(beliDi)} dan ditunggu 20 hari bursa. Uangnya untuk tiap Rp1 juta:`; $('#pg-kotak').innerHTML = kotak20(h);
  $('#pg-jawab').innerHTML = `<div class="r"><b>${h.batas < 10 ? '<10' : h.batas}</b><span>batas rugi dulu</span><small>${ribu(juta(pgr.b))}</small></div><div><b>${h.belum}</b><span>belum keduanya</span></div><div class="t"><b>${h.target < 10 ? '<10' : h.target}</b><span>target dulu</span><small>${ribu(juta(pgr.t))}</small></div>`;
  for (const k of ['t', 'b']) { const R = e.rentang[k], i = $(`#pg-${k}`), x = Math.round((1000 * Math.log(pgr[k] / R[0])) / Math.log(R[1] / R[0])); if (document.activeElement !== i || Math.abs(+i.value - x) > 40) i.value = x; i.style.setProperty('--n', `${Math.max(0, Math.min(100, x / 10))}%`); $(`#pgv-${k}`).innerHTML = `${num(pgr[k])} <small>${pct((pgr[k] / beliDi - 1) * 100)}</small>`; i.setAttribute('aria-valuetext', `${num(pgr[k])}`); }
  $('#pg-awal').hidden = pgr.t === p.t1 && pgr.b === p.cut;
  const w = beliDi < s.p ? peluangTawar(JALAN, GP.g, Math.log(beliDi / s.p)) : null; $('#pg-tawar').innerHTML = w == null ? '' : `<p class="keterangan pg-tw"><b>Pasang beli di ${num(beliDi)}: ${kataP(Math.round(w / 5) * 5)} dari 100 kebagian dalam 5 hari.</b> Menawar lebih rendah rata-rata tidak lebih murah. Kalau tidak kebagian, harganya biasanya sudah naik.</p>`;
}
if (typeof module === 'object') module.exports = { gejolakDepan, peluangGaris, peluangTawar, bulat5 };
else {
document.addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (!b || !cur || !pgr) return; const k = b.dataset.pg[0], n = b.dataset.pg[1] === '+' ? 1 : -1, d = acuan(cur), x = langkahH(cur, pgr[k], n); if (k === 't' ? x > d : x < d && x > 0) { pgr[k] = x; buzz(4); gambarPenggaris(); } });
Object.assign(ACT, {
  pgawal: () => { pgr = null; gambarPenggaris(true); },
  peluang: () => openSheet(`<h2>Seberapa tepat angka ini?</h2><p class="keterangan">Kami menebak tiap tahun hanya dengan data sebelum tahun itu, lalu mencocokkannya dengan yang terjadi. Contohnya target 10% di atas dan batas rugi 7% di bawah harga beli.</p><table class="rapor-p"><thead><tr><th>Tahun</th><th colspan="2">Target dulu</th><th colspan="2">Batas rugi dulu</th></tr><tr><th></th><th>ditebak</th><th>nyatanya</th><th>ditebak</th><th>nyatanya</th></tr></thead><tbody>${(JALAN ? [...JALAN.rapor].reverse() : []).map((r) => `<tr class="${Math.abs(r[4] - r[3]) >= 9 || Math.abs(r[2] - r[1]) >= 9 ? 'meleset' : ''}"><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join('')}</tbody></table><p class="keterangan" style="margin-top:.8rem">Yang tebal meleset 9 atau lebih, dan itu terjadi di tahun pasar jatuh. Saham yang sudah hilang dari bursa tidak ikut dihitung, jadi risiko sebenarnya sedikit lebih buruk.</p>`, { auto: true, label: 'Seberapa tepat', ulang: ACT.peluang }),
});
}
