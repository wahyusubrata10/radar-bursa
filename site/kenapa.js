/* Kenapa bergerak (pipeline/gerak.cjs) dan risiko portofolio (dihitung di HP dari riwayat saham yang dipegang) */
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

/* ---------- risiko portofolio ---------- */
// Tidak memakai korelasi: diuji di 889 saham BEI 2004-2026, bobot x volatilitas menebak penyumbang risiko terbesar sama baiknya
const HARI_R = 250, MIN_R = 120, imbal = (c) => { const r = []; for (let i = 1; i < c.length; i++) if (c[i - 1] > 0 && c[i] > 0) r.push(c[i] / c[i - 1] - 1); return r; }, rataR = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const volHarian = (c) => { const r = imbal(c.slice(-HARI_R - 1)); if (r.length < MIN_R) return null; const m = rataR(r); return Math.sqrt(r.reduce((a, x) => a + (x - m) ** 2, 0) / r.length); };
// Beta terhadap IHSG di hari yang sama, disusutkan separuh ke 1 karena beta mentah berlebihan. x, ix: {t: [hari], c: [harga]}
function betaSusut(x, ix) {
  const p = new Map(ix.t.map((t, i) => [t, ix.c[i]])), H = []; x.t.forEach((t, i) => { const k = p.get(t); if (x.c[i] > 0 && k > 0) H.push([x.c[i], k]); }); const L = H.slice(-HARI_R - 1); if (L.length <= MIN_R) return null;
  const a = imbal(L.map((z) => z[0])), b = imbal(L.map((z) => z[1])), ma = rataR(a), mb = rataR(b), v = b.reduce((s, y) => s + (y - mb) ** 2, 0); return v > 0 ? .5 + (.5 * b.reduce((s, y, i) => s + (y - mb) * (a[i] - ma), 0)) / v : null;
}
// L: [{s, v: nilai rupiah, beta}]. Yang betanya tidak ada dilewati. Hasil: perkiraan rugi rupiah (positif berarti rugi)
const turunPasar = (L, x = .05) => { const l = L.filter((z) => z.beta != null); return l.length ? { rugi: l.reduce((a, z) => a + z.v * z.beta * x, 0), tanpa: L.filter((z) => z.beta == null).map((z) => z.s) } : null; };
// L: [{s, v, vol}]. Porsi risiko = bobot x volatilitas, dinormalkan ke 100%. Lima terbesar, sisanya digabung
function bagiRisiko(L, maks = 5) {
  const tot = L.reduce((a, x) => a + x.v, 0), R = L.reduce((a, x) => a + x.v * (x.vol || 0), 0); if (L.length < 2 || !(tot > 0) || !(R > 0) || L.filter((x) => x.vol != null).length < 2) return null;
  const b = L.map((x) => ({ s: x.s, w: (x.v / tot) * 100, r: x.vol == null ? null : ((x.v * x.vol) / R) * 100 })).sort((x, y) => (x.r == null) - (y.r == null) || y.r - x.r || y.w - x.w); if (b.length <= maks) return b;
  const s = b.slice(maks), ada = s.filter((x) => x.r != null); return [...b.slice(0, maks), { s: 'Lainnya', w: s.reduce((a, x) => a + x.w, 0), r: ada.length ? ada.reduce((a, x) => a + x.r, 0) : null }];
}
const RIS = { at: 0, m: new Map() }; let risikoKe = 0;
const riwayatR = async (s) => { if (RIS.at !== DATA.at) { RIS.at = DATA.at; RIS.m.clear(); } if (!RIS.m.has(s)) { const at = DATA.at, d = uraiLilin(await loadHist(s)); if (at === DATA.at) RIS.m.set(s, { t: d.t, c: d.c, vol: volHarian(d.c) }); } };
// L: [{s, v}] saham yang dipegang, tot: pembagi persennya. Bagian yang menunggu riwayat diisi menyusul
async function gambarRisiko(L, tot) {
  const ke = ++risikoKe; if (!$('#rsk') || !L.length) return; const siap = RIS.at === DATA.at && (RW || RWgagal) && L.every((x) => RIS.m.has(x.s)); if (!siap) await Promise.all([muatRiwayat(), ...L.map((x) => riwayatR(x.s).catch(() => {}))]);
  const e = $('#rsk'); if (ke !== risikoKe || !e) return; const M = L.map((x) => { const h = BY[x.s] && !BY[x.s].old && RIS.m.get(x.s); return { ...x, id: BY[x.s]?.mk === 'id', h, vol: h ? h.vol : null }; });
  const ix = RW && { t: RW.ihsg.map((x) => Date.parse(x[0]) / 864e5), c: RW.ihsg.map((x) => x[1]) }, bei = M.filter((x) => x.id), u = ix && turunPasar(bei.map((x) => ({ s: x.s, v: x.v, beta: x.h ? betaSusut(x.h, ix) : null }))), b = bagiRisiko(M), p0 = (x) => (x == null ? 'n/a' : F0.format(x) + '%');
  e.innerHTML = !u && !b ? `<p class="keterangan">${!ix || M.some((x) => !x.h) ? 'Belum bisa dihitung, data historis belum dimuat.' : 'Data historis belum cukup.'}</p>` : `${u ? `<dl class="rinci" style="margin-bottom:0"><dt>IHSG turun 5%</dt><dd>${rp(-u.rugi)} (${F1.format((Math.abs(u.rugi) / tot) * 100)}%)</dd></dl><p class="keterangan kecil">Estimasi kasar dari beta 250 hari. Kejadian nyata umumnya 0 sampai 2x angka ini.${bei.length < M.length ? ' Hanya saham BEI.' : ''}${u.tanpa.length ? ` Tanpa ${daftarKata(u.tanpa)}, data kurang.` : ''}</p>` : ''}${b ? `<table class="rapor-p"><thead><tr><th>Saham</th><th>Bobot</th><th>Risiko</th></tr></thead><tbody>${b.map((x) => `<tr><th>${x.s}</th><td>${p0(x.w)}</td><td>${p0(x.r)}</td></tr>`).join('')}</tbody></table><p class="keterangan kecil" style="margin-top:.4rem">Risiko: bobot dikali volatilitas 250 hari.</p>` : ''}`;
}
if (typeof module === 'object') module.exports = { volHarian, betaSusut, turunPasar, bagiRisiko };
