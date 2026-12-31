/* Halaman saham: kalimat keputusan, baris posisi, dan lajur level di kanan grafik.
   Tinggi tiap blok di lajur = jarak harga yang sebenarnya, jadi risk/reward terlihat sebagai perbandingan luas.
   Kanvasnya milik grafik.js; berkas ini hanya menyusun isi lajur (isiLajur), menata tulisannya (tataLajur), dan melukisnya (lukisLajur). */
'use strict';
/* Menata tulisan tanpa tabrakan. grup: [{ y garisnya, dalam: 1 bila bloknya di bawah garis, -1 bila di atas, n jumlah baris, luar: utamakan sisi luar }].
   Tulisan yang tidak muat di dalam blok pindah utuh ke luar ujungnya; baru sesudah itu baris terakhir dibuang. Hasil: [{ y0, n }] */
function tataLajur({ top, bot, lh, plakat, grup, minN = 1 }) {
  const isi = plakat ? [plakat] : [], sela = (i, a) => { let u = a > 0 ? bot : top; const y = grup[i].y, b = [...isi.flat(), ...grup.filter((_, j) => j !== i).map((x) => x.y)]; for (const v of b) if (a > 0 ? v >= y && v < u : v <= y && v > u) u = v; return isi.some(([p, q]) => (a > 0 ? p <= y && q > y : q >= y && p < y)) ? 0 : Math.abs(u - y); };
  const hasil = grup.map((k, i) => {
    for (let n = k.n; n >= minN; n--) for (const luar of k.luar ? [1, 0] : [0, 1]) { const a = luar ? -k.dalam : k.dalam, r = sela(i, a), t = n * lh; if (r < t + (luar ? 4 : 6)) continue; const jarak = luar ? 2 : Math.max(3, Math.min(lh * 2.5, (r - t) / 2)), y0 = a > 0 ? k.y + jarak : k.y - jarak - t; isi.push([y0, y0 + t]); return { y0, n }; }
    let y0 = null; for (let y = top; y <= bot - lh; y++) if (!isi.some(([p, q]) => y < q && y + lh > p) && (y0 == null || Math.abs(y + lh / 2 - k.y) < Math.abs(y0 + lh / 2 - k.y))) y0 = y; // terjepit: satu baris di tempat kosong terdekat
    if (y0 == null) return { y0: 0, n: 0 }; isi.push([y0, y0 + lh]); return { y0, n: 1 }; });
  return hasil;
}
/* Harga yang harus tampak. lj memakai harga saham apa adanya; q mengubahnya ke satuan data grafik */
const hargaLajur = (lj) => (lj.j === 'plan' ? [lj.cut, lj.t1] : lj.j === 'posisi' ? [lj.avg, lj.cut, lj.t1].filter((v) => v > 0) : []);

/* g: kanvas; x, w: tepi kiri dan lebar; Y: harga saham ke piksel; c: warna token; hu: skala huruf; zona: [{ lo, hi, t, s }] */
function lukisLajur({ g, x, w, Y, lj, c, hu, now, atas, bot, H, zona }) {
  const PX = 9, LH = 16 * hu, hf = (b, z) => `${b} ${z * hu}px ${FONT}`, y = (v) => Math.max(atas - 4, Math.min(bot, Y(v))), blok = (a, b, k) => { g.fillStyle = c[k]; g.fillRect(x, Math.min(a, b), w, Math.max(2, Math.abs(b - a))); }, garis = (v, k) => { g.fillStyle = c[k]; g.fillRect(x, Math.round(v) - 1, w, 2); };
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const tulis = (y0, l) => l.forEach(([t, k, b, z], i) => { g.font = hf(b, z); const p = Array.isArray(t) ? t : [t]; g.fillStyle = c[k]; g.fillText(p.find((q) => g.measureText(q).width <= w - PX - 3) || p[p.length - 1], x + PX, y0 + 12 * hu + i * LH); });
  const teks = (nm, v, u, k, ket) => [[[`${nm} ${num(v)}`, nm === 'Stop loss' ? `SL ${num(v)}` : num(v)], 'ink', 680, 12.5], ...(u ? [[u, k, 740, 13.5]] : []), ...(ket ? [[ket, 'redup', 500, 12]] : [])], tag = [];
  const plakat = (m, tinggi, t, bg, fg, tepi) => { const h = Math.max(22 * hu, tinggi), a = Math.max(0, Math.min(bot - h, m - h / 2)); g.fillStyle = c[bg]; g.fillRect(x, a, w, h); if (tepi) { g.strokeStyle = c[tepi]; g.lineWidth = 1.5; g.strokeRect(x + .75, a + .75, w + 3, h - 1.5); } tulis(a + h / 2 - 7.8 * hu, [[t, fg, 700, 12.5]]); return [a, a + h]; };
  const pasang = (pl, l) => { // l: [{ y, dalam, luar, isi }]
    const susun = (m) => tataLajur({ top: 1, bot, lh: LH, plakat: pl, grup: l.map((k) => ({ y: k.y, dalam: k.dalam, luar: k.luar, n: Math.min(m, k.isi.length) })) }); let r = susun(3); if (r.some((k, i) => k.n < Math.min(3, l[i].isi.length))) r = susun(2); // probabilitas untuk kedua sisi atau tidak sama sekali
    r.forEach((k, i) => { if (!k.n) return; tulis(k.y0, l[i].isi.slice(0, k.n)); tag.push({ t: l[i].nm, y: k.y0, h: k.n * LH, y0: l[i].y, n: k.n }); }); };
  let kaki = lj.kaki || [], tengah = null;
  if (lj.j === 'plan') {
    const T = y(lj.t1), S = y(lj.cut), a = y(lj.hi), b = y(lj.lo), e = lj.e ? y(lj.e) : null, m = e ?? (a + b) / 2, sah = !lj.belum; blok(T, Math.max(T, e ?? a), sah ? 'naik-muda' : 'naung'); blok(Math.min(S, e ?? b), S, 'turun-muda'); garis(T, 'h1'); garis(S, 'm1');
    const pl = plakat(m, e == null ? b - a : 0, lj.e ? [`Entry ${num(lj.e)}`, num(lj.e)] : [`Entry ${rtg(lj.lo, lj.hi)}`, rtg(lj.lo, lj.hi)], sah ? 'matahari' : 'emas-muda', sah ? 'di-matahari' : 'ink', sah ? '' : 'matahari'); tengah = (pl[0] + pl[1]) / 2; tag.push({ t: 'Entry', y: pl[0], h: pl[1] - pl[0], y0: m, n: 1 });
    pasang(pl, [{ nm: 'Target', y: T, dalam: 1, isi: teks('Target', lj.t1, lj.uT, sah && lj.nT > 0 ? 'naik' : 'redup', lj.pT) }, { nm: 'Stop loss', y: S, dalam: -1, isi: teks('Stop loss', lj.cut, lj.uC, 'turun', lj.pC) }]);
  } else if (lj.j === 'posisi') {
    const A = y(lj.avg), T = lj.t1 ? y(lj.t1) : 0, S = lj.cut ? y(lj.cut) : 0, luar = Y(lj.avg) < atas - 4 ? ' ↑' : Y(lj.avg) > bot ? ' ↓' : ''; if (lj.t1) { blok(T, A, 'naik-muda'); garis(T, 'h1'); } if (lj.cut) { if (lj.kena) blok(S, Math.max(S + 4, y(now)), 'turun-muda'); else blok(A, S, lj.nC < 0 ? 'turun-muda' : 'naik-muda'); garis(S, 'm1'); }
    const pl = plakat(A, 0, [`Avg ${num(lj.avg)}${luar}`, num(lj.avg) + luar], 'ink', 'dasar'); tag.push({ t: 'Avg', y: pl[0], h: pl[1] - pl[0], y0: A, n: 1 });
    pasang(pl, [...(lj.t1 ? [{ nm: 'Target', y: T, dalam: 1, isi: teks('Target', lj.t1, lj.uT, 'naik') }] : []), lj.cut ? { nm: 'Stop loss', y: S, dalam: S > A ? -1 : 1, luar: lj.kena, isi: teks('Stop loss', lj.cut, lj.kena ? 'Kena' : lj.uC, lj.kena || lj.nC < 0 ? 'turun' : 'naik') } : { nm: 'Tanpa stop loss', y: pl[1] > bot - LH - 6 ? pl[0] : pl[1], dalam: pl[1] > bot - LH - 6 ? -1 : 1, isi: [[['Tanpa stop loss', 'Tanpa SL'], 'turun', 680, 12.5]] }]);
  } else if (zona) {
    const h = 24 + LH, it = zona.map((z) => ({ z, y: (Y(z.lo) + Y(z.hi)) / 2 })).sort((a, b) => a.y - b.y); if (it.length > 1 && it[1].y - it[0].y < h + 6) { const d = (h + 6 - it[1].y + it[0].y) / 2; it[0].y -= d; it[1].y += d; } it.forEach((k, i) => { k.y = Math.max(h / 2 + 1 + i * (h + 6), Math.min(bot - h / 2 - 2 - (it.length - 1 - i) * (h + 6), k.y)); });
    for (const { z, y: m } of it) { g.fillStyle = c.naung; g.fillRect(x, m - h / 2, w, h); g.fillStyle = c.air; g.fillRect(x, m - h / 2, 3, h); tulis(m - LH, [[z.t, 'redup', 500, 12], [z.s, 'ink', 680, 12.5]]); tag.push({ t: z.t, y: m - h / 2, h, y0: (Y(z.lo) + Y(z.hi)) / 2, n: 2 }); }
  }
  const yn = Y(now); if (yn > 0 && yn < bot) { g.fillStyle = c.ink; g.beginPath(); g.moveTo(x - 1, yn); g.lineTo(x - 8, yn - 5); g.lineTo(x - 8, yn + 5); g.fill(); } // harga terakhir; angkanya di kepala halaman
  g.font = hf(500, 12); kaki = kaki.find((t) => g.measureText(t).width <= w - PX - 2); if (kaki) { g.fillStyle = c.redup; g.fillText(kaki, x + PX, H - 6); }
  return { tag, tengah };
}

/* ---------- isi dari data saham dan dompet ---------- */
const singkat = (x) => { const a = Math.abs(x), t = a >= 999.5e6 ? `${F2.format(a / 1e9)} M` : a >= 999.5e3 ? `${F1.format(a / 1e6)} jt` : `${F0.format(Math.round(a / 1e3))} rb`; return `${x < 0 ? '−' : '+'}Rp${t}`; };
const simulasi = (s) => { const x = posisi(s.s); return x && !s.old ? x : null; }, jualSim = (x, s, h) => x.q * idr(s, h) * (1 - FEE.s) - x.cost;
// Risiko utama: berita berat, lalu laporan usang, lalu peringatan lain. Yang sudah menjadi judul status tidak diulang
function risikoUtama(s) {
  if (s.tp) return beritaBerat(s)[0] ? `Risiko: ${pokok(beritaBerat(s)[0], 90)}` : '';
  const sama = SAMA[PILIH.kode(s)], usang = s.warn.filter((x) => /^Laporan .+ belum tersedia/.test(x)), tk = s.x.tk, w = [...beritaBerat(s), ...usang, ...s.warn].filter((x) => !(sama && sama.test(x)))[0] || (tk && tk[2] >= 8 && PILIH.kode(s) !== 'setup' ? `${tk[2]} dari ${tk[0] + tk[1] + tk[2]} indikator teknikal bearish.` : s.mk === 'id' && DATA.mood.m === 'lesu' ? 'Pasar bearish.' : `ATR ${F1.format(s.x.at)}% per hari.`);
  return `Risiko: ${pokok(w, 90).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()).replace(/\.?$/, '.')}`;
}
// Target yang sangat dekat hampir selalu tercapai, tetapi untungnya lebih kecil dari ruginya. Tanpa kalimat ini, prob. ±85% terbaca sebagai peluang bagus
const dekatSaja = (s) => { const p = s.v !== 'hindari' && rencana(s); if (!p || beritaBerat(s).length) return false; const b = acuan(s), h = hitungP(s, b, p.t1, p.cut), t = tiapJuta(s, b); return !!h && h.target >= 60 && t.untung < -t.rugi; };
// [warna, judul, kalimat]. Angka level tidak diulang di sini; tempatnya di lajur
function putusan(s) {
  const r = posisiRiil(s.s), [k] = r ? statusRiil(r) : [], x = simulasi(s), a = x ? advice(x) : ['', ''], rk = risikoUtama(s), jarak = (h) => `Jarak ke stop loss ${F1.format(POSISI.jarak(h * 100, s.p))}%.`, lain = s.v === 'hindari' ? `Status Hindari: ${alasan(s)[1].replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}` : rk;
  if (k === 'sell') return ['hindari', 'Stop loss riil kena', final(s) ? `Closing di bawah stop loss. ${kataExit(s)}` : `Last di bawah stop loss. ${kataTunggu(s)}`];
  if (k === 'kill') return ['pantau', 'Kill Switch aktif', `${EDGE.kill(s.s).join('. ')}. ${EDGE.killKet()}`];
  if (k === 'tanpa') return ['hindari', 'Posisi tanpa stop loss', lain]; if (k === '') return [POSISI.rugiBesar(r) ? 'pantau' : 'menarik', POSISI.rugiBesar(r) ? 'Di atas stop loss' : 'Posisi sesuai plan', `${jarak(r.sl.h / 100)} ${lain}`];
  if (a[0]) return ['pantau', 'Tahan pembelian', a[1]]; if (x && x.plan && !r) return ['menarik', 'Simulasi sesuai plan', `${jarak(x.plan.cut)} ${rk}`];
  const [w, j, t] = JUDUL(s, ''); if (s.v === 'menarik') return [w, 'Lolos kriteria', `Harga di area entry. ${rk}`]; if (s.wait) return [w, s.wait === 'turun' ? 'Tunggu pullback' : 'Tunggu konfirmasi', `${t.replace(' Kriteria lain lolos.', '')} ${rk}`]; if (PILIH.kode(s) === 'rr') return [w, 'Belum layak entry', `${j}, ${String(t).replace(/^M/, 'm')} ${dekatSaja(s) ? 'Prob. tinggi karena target dekat.' : rk}`]; return [w, j, `${t || ''} ${rk}`.trim()];
}
const isiPutus = (s, coba) => { const [w, j, t] = putusan(s); return [w, coba ? `<b>Simulasi entry ${num(beli)}</b><span>${esc(coba)}</span><button class="tautan" data-act="kini">Reset</button>` : `<b>${j}</b><span>${esc(t)}</span>`]; };
function gambarPutus(coba) { const e = $('.putus', SB); if (!e || !cur) return; const [w, h] = isiPutus(cur, coba); e.className = `putus ${coba ? 'pantau coba' : w}`; if (e.isi !== h) e.innerHTML = e.isi = h; }
const PANAH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
// Riil dan simulasi berdampingan dalam satu baris; satu saja memakai seluruh lebar
function barisPosisi(s) {
  const l = [], r = posisiRiil(s.s), x = posisi(s.s), t = (j, u, p, at, ket, k = '') => `<button class="milik ${k}" ${at}><b>${j}</b><span class="${u < 0 ? 'turun' : u > 0 ? 'naik' : ''}">${ket || `${u > 0 ? '+' : ''}${rp(u)} <i>(${pct(p)})</i>`}${PANAH}</span></button>`;
  if (r) { const [k, p] = statusRiil(r), pl = POSISI.PL(r) || { u: 0, pct: 0 }; l.push(t(`Riil ${lotKata(r.q)}`, pl.u, pl.pct, `data-act="aslipos" data-kode="${s.s}"`, k === 'lain' ? p : '', k === 'sell' || k === 'kill' ? 'sell' : '')); }
  if (x) { const g = hasilPos(x), a = advice(x)[0]; l.push(t(`Simulasi ${sebutan(x, s)}`, g, (g / x.cost) * 100, `data-pos="${s.s}"`, r && a ? { sell: s.sb && x.plan && s.p < x.plan.cut ? 'Cek ex-date' : 'Exit', win: 'Take profit', macet: 'Tidak diperdagangkan' }[a] : '', a)); }
  return l.length ? `<div class="miliks n${l.length}">${l.join('')}</div>` : '';
}
// Target trading plan untuk saham yang dipegang: hanya bila masih di atas harga sekarang dan harga rata-rata
const targetMilik = (s, avg) => (rencana(s) && s.v !== 'hindari' && s.plan.t1 > s.p && s.plan.t1 > avg ? s.plan.t1 : 0);
// Isi lajur: posisi riil, lalu posisi simulasi, lalu plan, lalu support dan resistance. Di tab Plan selalu plan-nya, karena di sana entry baru dihitung
function susunLajur(s) {
  const p = rencana(s), ada = p && s.v !== 'hindari', r = posisiRiil(s.s), x = r ? null : simulasi(s), bisa = ada && bertugas(s.s) !== 'sell', t1 = (avg) => targetMilik(s, avg);
  if ((r || x) && !(bisa && SB.dataset.bag === 'rencana') && !dicoba) {
    const avg = r ? r.modal / r.q : x.cost / x.q / idr(s, 1), cut = r ? (r.sl ? r.sl.h / 100 : 0) : x.plan ? x.plan.cut : 0, kena = cut > 0 && s.p < cut, t = kena ? 0 : r ? t1(avg) : x.plan && x.plan.t1 > avg && x.plan.t1 > s.p ? x.plan.t1 : 0, un = (h) => (r ? ASLI.hasilDi(r, Math.round(h * 100)) : jualSim(x, s, h)), nC = cut ? un(cut) : 0;
    return { j: 'posisi', avg: s.mk === 'us' ? Math.round(avg * 100) / 100 : Math.round(avg), cut, t1: t, kena, nC, uC: cut ? singkat(nC) : '', uT: t ? singkat(un(t)) : '', kaki: t || (cut && !kena) ? ['seluruh posisi, net', 'net'] : [] };
  }
  if (!ada) return { j: 'zona' };
  const b = acuan(s), t = tiapJuta(s, b), h = hitungP(s, b, p.t1, p.cut), kali = (v) => (v < 10 ? 'prob. <10%' : `prob. ±${v}%`);
  return { j: 'plan', lo: p.lo, hi: p.hi, cut: p.cut, t1: p.t1, e: dicoba ? beli : 0, belum: belumSah(s), nT: t.untung, uT: t.untung > 0 ? singkat(t.untung) : 'Tidak profit', uC: t.rugi < 0 ? singkat(t.rugi) : 'Batal', pT: h ? kali(h.target) : '', pC: h ? kali(h.batas) : '', kaki: h ? ['Rp1 jt net, prob. 20 hari', 'Rp1 jt, prob. 20 hari', 'net, prob. 20 hari', 'net, 20 hari'] : [`Rp1 jt di ${num(b)}, net`, 'per Rp1 juta, net'] };
}
function isiLajur() {
  const s = cur, e = $('#cv', SB); if (!s || !e || !G) return; const l = susunLajur(s); G.lajur(l); const n = (t, v, u, p) => (v ? `${t} ${num(v)}${u ? `, ${u}` : ''}${p ? `, ${p.replace('prob.', 'probabilitas')}` : ''}.` : '');
  e.setAttribute('aria-label', `Grafik harga ${s.s}. ${l.j === 'plan' ? `${n('Target', l.t1, l.uT, l.pT)} ${l.e ? `Entry simulasi ${num(l.e)}.` : `Area entry ${rtg(l.lo, l.hi)}.`} ${n('Stop loss', l.cut, l.uC, l.pC)} Per Rp1 juta setelah biaya, entry ${num(acuan(s))}.` : l.j === 'posisi' ? `${n('Target', l.t1, l.uT)} Harga rata-rata ${num(l.avg)}. ${l.cut ? n('Stop loss', l.cut, l.kena ? 'kena' : l.uC) : 'Tanpa stop loss.'}` : 'Support dan resistance terdekat.'}`);
}
if (typeof module === 'object') module.exports = { tataLajur, hargaLajur };
