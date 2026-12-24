/* Kenapa bergerak (pipeline/gerak.cjs) dan "rasanya seperti berapa saham" (dihitung di HP dari riwayat saham yang dipegang) */
'use strict';
let GERAK = null; const gerakUtuh = (j) => Number.isInteger(j.hari) && j.d && typeof j.d === 'object' && Object.values(j.d).every((x) => x && Array.isArray(x.h) && x.h.length === 4 && x.h.every(Number.isFinite) && Array.isArray(x.k));
const gerakDari = (s) => { const g = GERAK && s.mk === 'id' && !s.old && GERAK.d[s.s]; return g && new Date(GERAK.hari * 864e5).toISOString().slice(0, 10) === s.day ? g : null; };
const naikTurun = (x) => `${x < 0 ? 'turun' : 'naik'} ${F1.format(Math.abs(x))}%`;
// Satu kalimat. "Ikut" berarti bergerak bersama, bukan disebabkan
function kalimatGerak(s, g = gerakDari(s)) {
  if (!g) return ''; const t = g.h[0], teman = g.k.map((k) => BY[k]).filter((x) => x && !x.old), searah = teman.filter((x) => x.d * t > 0 && Math.abs(x.d) >= 1), jarang = g.dari >= 200 && g.n <= g.dari * .06 ? ` Pergerakan tidak biasa: ${g.n} dari ${g.dari} hari terakhir.` : g.dari >= 200 && Math.abs(t) >= 3 && g.n >= g.dari * .12 ? ` Normal untuk ${s.s}: ${g.n} dari ${g.dari} hari terakhir.` : '';
  if (g.w === 'kecil') return `Pergerakan kecil, dalam rentang normal.`;
  if (g.w === 'pasar') return `Faktor pasar. Rata-rata saham lain ${naikTurun(GERAK.pasar)}.${jarang}`;
  if ((g.w === 'kembar' && searah.length) || (searah.length >= 2 && searah.length >= teman.length / 2)) { const beda = teman.filter((x) => x.d * t < 0 && Math.abs(x.d) >= 1); return `${searah.length < teman.length ? `${sebut(searah.length)} dari ${sebut(teman.length).toLowerCase()} saham berkorelasi juga ${t < 0 ? 'turun' : 'naik'}` : `Faktor sektor, sejalan dengan saham berkorelasi`}: ${daftarKata(searah.map((x) => x.s))}.${beda.length ? ` ${daftarKata(beda.map((x) => x.s))} justru ${t < 0 ? 'naik' : 'turun'}.` : ''}${jarang}`; }
  if (g.w === 'campur') return `Campuran faktor pasar dan faktor spesifik emiten.${jarang}`;
  const lawan = teman.filter((x) => x.d * t < 0 && Math.abs(x.d) >= 1).length; return `${!teman.length ? `Faktor spesifik emiten` : lawan > teman.length / 2 ? `Faktor spesifik emiten. Saham berkorelasi justru ${t < 0 ? 'naik' : 'turun'}` : `Faktor spesifik emiten. Saham berkorelasi tidak ikut ${t < 0 ? 'turun' : 'naik'}`}.${jarang}`;
}
const daftarKata = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' dan ' + l.at(-1));
// Catatan jujur soal datanya, hanya muncul kalau memang ada yang perlu diketahui
function catatanData(s) {
  const j = s.jg; if (!j) return ''; const o = [];
  if (j.l) o.push(['Indikasi full call auction (FCA)', `${j.l}% transaksi sebulan terakhir terkonsentrasi di beberapa waktu yang sama, ciri papan pemantauan khusus.`]);
  if (j.k) { const [t, k] = j.k[0]; o.push(['Harga historis disesuaikan', `Rights issue sekitar ${day(t)}. Harga sebelumnya dikali faktor ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(k)}.`]); }
  return o.map(([a, b]) => `<div class="catatan-data"><b>${a}</b><p>${b}</p></div>`).join('');
}
function kenapa(s) {
  const g = gerakDari(s); if (!g) return ''; const teman = g.k.map((k) => BY[k]).filter((x) => x && !x.old), baris = [[s.s, g.h[0], ''], ['Pasar', GERAK.pasar, ''], ...teman.map((x) => [x.s, x.d, x.s])], m = Math.max(2, ...baris.map((x) => Math.abs(x[1])));
  const kb = BERITA ? kabarnya(s).filter((n) => !BUKAN.includes(n.j) && Date.parse(s.day) - n.d < 3 * 864e5).sort((a, b) => b.d - a.d)[0] : null;
  return `<h2 style="margin-top:1.3rem">${`Analisis pergerakan, ${day(s.day)}`}</h2><p class="keterangan">${kalimatGerak(s, g)}${g.x && s.x.rv >= 2 ? ` RVOL ${F1.format(s.x.rv)}x.` : ''}</p>
  ${g.w === 'kecil' && !g.x ? '' : `<div class="kenapa">${baris.map(([n, v, k], i) => `<${k ? `button data-open="${k}"` : 'div'} class="kn ${i ? '' : 'inti'}"><span>${n}</span><i style="--a:${(50 + (Math.min(0, v) / m) * 50).toFixed(1)}%;--p:${((Math.abs(v) / m) * 50).toFixed(1)}%;--w:var(--${v < 0 ? 'm1' : 'h1'})"></i><b class="${v < 0 ? 'turun' : v > 0 ? 'naik' : 'diam'}">${pct(v)}</b></${k ? 'button' : 'div'}>`).join('')}</div>${teman.length ? '<p class="halus">Pembanding: saham dengan korelasi tertinggi 1 tahun. Bersifat deskriptif, bukan prediksi.</p>' : ''}`}
  ${Math.abs(g.h[0]) >= 3 ? (kb ? `<p class="keterangan" style="margin-top:.5rem">Berita pada periode ini, belum tentu penyebab: <button class="tautan" data-loncat="berita">${esc(kb.t.length > 90 ? kb.t.slice(0, 88).trim() + '…' : kb.t)}</button></p>` : BERITA ? '<p class="keterangan" style="margin-top:.5rem">Tidak ada berita emiten pada periode ini.</p>' : '') : ''}`;
}

/* ---------- satu taruhan: saham yang seirama sebenarnya satu taruhan ---------- */
// L: [{t,c,v}] v nilai rupiah sekarang. Jumlah saham "rasanya" = (jumlah bobot)^2 / jumlah semua keeratan; yang berlawanan dianggap nol
// Hari terburuk untuk isi dompet seperti sekarang, dari riwayat dua tahun: [tanggal, rupiah]. Saham yang belum tercatat hari itu dilewati, dan harinya dipakai hanya bila mayoritas nilainya ada
function hariTerburuk(L) {
  const u = new Map(), b = new Map(), tot = L.reduce((a, x) => a + x.v, 0); for (const x of L) for (let i = 1; i < x.c.length; i++) if (x.c[i - 1] > 0) { const t = x.t[i]; u.set(t, (u.get(t) || 0) + x.v * (x.c[i] / x.c[i - 1] - 1)); b.set(t, (b.get(t) || 0) + x.v); }
  let o = null; for (const [t, x] of u) if (b.get(t) >= tot * .8 && (!o || x < o[1])) o = [t, x]; return o && o[1] < 0 ? o : null;
}
function taruhan(L) {
  const M = L.map((x) => { const r = new Map(); for (let i = Math.max(1, x.c.length - 260); i < x.c.length; i++) if (x.c[i - 1] > 0) r.set(x.t[i], x.c[i] / x.c[i - 1] - 1); return r; }), hari = [...M[0].keys()].filter((t) => M.every((m) => m.has(t))); if (hari.length < 120) return null;
  const R = M.map((m) => hari.map((t) => m.get(t))), rt = R.map((r) => r.reduce((a, b) => a + b, 0) / r.length), sd = R.map((r, i) => Math.sqrt(r.reduce((a, b) => a + (b - rt[i]) ** 2, 0) / r.length)), tot = L.reduce((a, x) => a + x.v, 0), w = L.map((x) => x.v / tot); let bawah = 0, erat = [0, 0, 0];
  for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) { const e = i === j ? 1 : sd[i] && sd[j] ? Math.max(0, R[i].reduce((a, x, k) => a + (x - rt[i]) * (R[j][k] - rt[j]), 0) / R[i].length / sd[i] / sd[j]) : 0; bawah += w[i] * w[j] * e; if (i < j && e > erat[0]) erat = [e, i, j]; }
  const sama = 1 / w.reduce((a, x) => a + x * x, 0); return { n: 1 / bawah, polos: sama, erat, hari: hari.length };
}
let taruhanKe = 0;
async function gambarTaruhan() {
  const n = ++taruhanKe, x = W.pos.filter((p) => BY[p.s] && !BY[p.s].old).slice(0, 12); if (!$('#taruhan') || !x.length) return; const L = []; await Promise.all(x.map(async (p) => { try { const d = uraiLilin(await loadHist(p.s)); L.push({ s: p.s, t: d.t, c: d.c, v: val(p) }); } catch (e) {} })); const e = $('#taruhan'); if (n !== taruhanKe || !e || !L.length) return; const mk = new Set(L.map((q) => BY[q.s].mk)); if (mk.size > 1) return; // hari bursa Indonesia dan Amerika berbeda, jadi keeratannya tidak bisa dibandingkan
  const r = L.length > 1 ? taruhan(L) : null, h = hariTerburuk(L); const mirip = r && r.erat[0] >= .4 ? ` Korelasi tertinggi: ${L[r.erat[1]].s} dan ${L[r.erat[2]].s}.` : '';
  e.innerHTML = `${h ? `<p class="keterangan" style="margin-top:.7rem">Worst day 2 tahun terakhir (${new Date(h[0] * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}): potensi rugi <b>${rp(Math.abs(h[1]))}</b> dalam 1 hari untuk komposisi saat ini.</p>` : ''}${r ? `<p class="keterangan" style="margin-top:.7rem"><b>Diversifikasi efektif: ${F1.format(r.n)} dari ${L.length} saham.</b> ${r.n < r.polos * .75 ? `Korelasi antar posisi tinggi.${mirip}` : `Korelasi antar posisi rendah.${mirip}`}</p>` : ''}`;
}
if (typeof module === 'object') module.exports = { taruhan, hariTerburuk };
