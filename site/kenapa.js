/* Kenapa bergerak (pipeline/gerak.cjs) dan "rasanya seperti berapa saham" (dihitung di HP dari riwayat saham yang dipegang) */
'use strict';
let GERAK = null; const gerakUtuh = (j) => Number.isInteger(j.hari) && j.d && typeof j.d === 'object' && Object.values(j.d).every((x) => x && Array.isArray(x.h) && x.h.length === 4 && x.h.every(Number.isFinite) && Array.isArray(x.k));
const gerakDari = (s) => { const g = GERAK && s.mk === 'id' && !s.old && GERAK.d[s.s]; return g && new Date(GERAK.hari * 864e5).toISOString().slice(0, 10) === s.day ? g : null; };
const naikTurun = (x) => `${x < 0 ? 'turun' : 'naik'} ${F1.format(Math.abs(x))}%`;
// Satu kalimat. "Ikut" berarti bergerak bersama, bukan disebabkan
function kalimatGerak(s, g = gerakDari(s)) {
  if (!g) return ''; const t = g.h[0], teman = g.k.map((k) => BY[k]).filter((x) => x && !x.old), searah = teman.filter((x) => x.d * t > 0 && Math.abs(x.d) >= 1), jarang = g.dari >= 200 && g.n <= g.dari * .06 ? ` Gerak sebesar ini jarang: ${g.n} dari ${g.dari} hari terakhir.` : g.dari >= 200 && Math.abs(t) >= 3 && g.n >= g.dari * .12 ? ` Untuk ${s.s} ini biasa: ${g.n} dari ${g.dari} hari terakhir bergerak sebesar ini.` : '';
  if (g.w === 'kecil') return `Geraknya kecil, tidak ada yang perlu dicari.`;
  if (g.w === 'pasar') return `Ikut pasar. Rata-rata saham lain juga ${naikTurun(GERAK.pasar)}.${jarang}`;
  if ((g.w === 'kembar' && searah.length) || (searah.length >= 2 && searah.length >= teman.length / 2)) { const beda = teman.filter((x) => x.d * t < 0 && Math.abs(x.d) >= 1); return `${searah.length < teman.length ? `${sebut(searah.length)} dari ${sebut(teman.length).toLowerCase()} saham yang biasanya searah juga ${t < 0 ? 'turun' : 'naik'}` : `Bergerak bersama saham yang biasanya searah`}: ${daftarKata(searah.map((x) => x.s))}.${beda.length ? ` ${daftarKata(beda.map((x) => x.s))} justru ${t < 0 ? 'naik' : 'turun'}.` : ''}${jarang}`; }
  if (g.w === 'campur') return `Sebagian ikut pasar, sebagian geraknya sendiri.${jarang}`;
  const lawan = teman.filter((x) => x.d * t < 0 && Math.abs(x.d) >= 1).length; return `${!teman.length ? `${t < 0 ? 'Turun' : 'Naik'} sendirian` : lawan > teman.length / 2 ? `${t < 0 ? 'Turun' : 'Naik'} sendirian. Saham yang biasanya searah justru ${t < 0 ? 'naik' : 'turun'}` : `${t < 0 ? 'Turun' : 'Naik'} sendirian. Saham yang biasanya searah tidak ikut`}.${jarang}`;
}
const daftarKata = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' dan ' + l.at(-1));
// Catatan jujur soal datanya, hanya muncul kalau memang ada yang perlu diketahui
function catatanData(s) {
  const j = s.jg; if (!j) return ''; const o = [];
  if (j.l) o.push(['Jual belinya tidak seperti saham biasa', `Sebulan ini ${j.l}% transaksinya terkumpul di beberapa waktu yang sama. Itu ciri papan pemantauan khusus: pesananmu hanya dicocokkan pada jam tertentu.`]);
  if (j.k) { const [t, k] = j.k[0]; o.push(['Harga lamanya sudah disesuaikan', `Sekitar ${day(t)} ada penerbitan saham baru. Supaya grafiknya tidak terlihat jatuh palsu, harga sebelum itu dikali ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(k)}.`]); }
  return o.map(([a, b]) => `<div class="catatan-data"><b>${a}</b><p>${b}</p></div>`).join('');
}
function kenapa(s) {
  const g = gerakDari(s); if (!g) return ''; const teman = g.k.map((k) => BY[k]).filter((x) => x && !x.old), baris = [[s.s, g.h[0], ''], ['Rata-rata pasar', GERAK.pasar, ''], ...teman.map((x) => [x.s, x.d, x.s])], m = Math.max(2, ...baris.map((x) => Math.abs(x[1])));
  const kb = BERITA ? kabarnya(s).filter((n) => !BUKAN.includes(n.j) && Date.parse(s.day) - n.d < 3 * 864e5).sort((a, b) => b.d - a.d)[0] : null;
  return `<h2 style="margin-top:1.3rem">${`Kenapa bergerak, ${day(s.day)}`}</h2><p class="keterangan">${kalimatGerak(s, g)}${g.x && s.x.rv >= 2 ? ` Transaksinya ${F1.format(s.x.rv)} kali biasanya.` : ''}</p>
  ${g.w === 'kecil' && !g.x ? '' : `<div class="kenapa">${baris.map(([n, v, k], i) => `<${k ? `button data-open="${k}"` : 'div'} class="kn ${i ? '' : 'inti'}"><span>${n}</span><i style="--a:${(50 + (Math.min(0, v) / m) * 50).toFixed(1)}%;--p:${((Math.abs(v) / m) * 50).toFixed(1)}%;--w:var(--${v < 0 ? 'm1' : 'h1'})"></i><b class="${v < 0 ? 'turun' : v > 0 ? 'naik' : 'diam'}">${pct(v)}</b></${k ? 'button' : 'div'}>`).join('')}</div>${teman.length ? '<p class="halus">Daftar di bawah pasar adalah saham yang setahun ini paling searah dengannya. Ini menjelaskan yang sudah lewat, bukan besok.</p>' : ''}`}
  ${Math.abs(g.h[0]) >= 3 ? (kb ? `<p class="keterangan" style="margin-top:.5rem">Kabar di hari-hari itu, belum tentu sebabnya: <button class="tautan" data-loncat="berita">${esc(kb.t.length > 90 ? kb.t.slice(0, 88).trim() + '…' : kb.t)}</button></p>` : BERITA ? '<p class="keterangan" style="margin-top:.5rem">Tidak ada kabar tentang saham ini di hari-hari itu.</p>' : '') : ''}`;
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
  const r = L.length > 1 ? taruhan(L) : null, h = hariTerburuk(L); const mirip = r && r.erat[0] >= .4 ? ` ${L[r.erat[1]].s} dan ${L[r.erat[2]].s} paling seirama.` : '';
  e.innerHTML = `${h ? `<p class="keterangan" style="margin-top:.7rem">Kalau hari seperti ${new Date(h[0] * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} terulang, dompetmu berkurang sekitar <b>${rp(Math.abs(h[1]))}</b> dalam sehari. Bisa juga lebih buruk.</p>` : ''}${r ? `<p class="keterangan" style="margin-top:.7rem"><b>${L.length} saham ini rasanya seperti ${F1.format(r.n)} saham.</b> ${r.n < r.polos * .75 ? `Sering naik dan turun bersama, jadi tidak saling menolong.${mirip}` : `Geraknya cukup berbeda-beda.${mirip}`}</p>` : ''}`;
}
if (typeof module === 'object') module.exports = { taruhan, hariTerburuk };
