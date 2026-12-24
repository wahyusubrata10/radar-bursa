/* Alat teknikal: grafik besar, bacaan teknikal, tangga harga, uji aturan, tabel, sektor, dan risiko dompet. Rumusnya di teknikal.js. */
'use strict';
let TEK = null; // hasil uji aturan dan bacaan di semua saham, dari pipeline/panjang.cjs
const LP = Object.assign({ rencana: true, lantai: true, lilin: true, m20: true, m50: true, m200: false, bb: false, ramai: true, profil: false, rsi: true, macd: false, tanda: false }, store.get('lapis', null) || {});
const juta1 = (x) => `Rp${x >= 1 ? F2.format(x) + ' juta' : F0.format(Math.round(x * 1000)) + ' ribu'}`, tglT = (t, o = { day: 'numeric', month: 'short', year: '2-digit' }) => new Date(t * 864e5).toLocaleDateString('id-ID', { ...o, timeZone: 'UTC' });

/* ---------- grafik besar ---------- */
const tulisOHLC = (i, kej) => { const e = $('#ohlc'); if (!e || !G || !G.S.d) return; const d = G.S.d, k = i < 0 ? d.c.length - 1 : i; e.innerHTML = kej && kej.length ? `<b>${esc(kej[0])}</b>` : [['Buka', d.o], ['Tinggi', d.h], ['Rendah', d.l]].map(([n, a]) => `${n} <b>${num(a[k] / d.q)}</b>`).join(''); };
const tandaRentang = (n, semua) => { const N = hist ? hist.c.length : 510, p = panjang && panjang.s === cur?.s, r = semua ? (p ? 1260 : [22, 66, 250, 510].find((x) => x >= N - 1) || 510) : [22, 66, 250, 510].find((x) => Math.abs(n + 1 - x) <= (G && G.S.tf === 'M' ? 22 : G && G.S.tf === 'W' ? 6 : 2)); setSeg($('[data-seg=rg]'), r); };
let panjang = null;
// Riwayat lima tahun disambung di depan riwayat dua tahun, yang lebih segar
async function muatPanjang(s) {
  if (panjang && panjang.s === s.s) return panjang; const r = await fetch(`data/l/${encodeURIComponent(s.s)}.json`); if (!r.ok) throw new Error(r.status); const l = uraiLilin(await r.json()), h = hist; if (!h || cur !== s) return null; const k = h.q / l.q, n = l.t.findIndex((t) => t >= h.t[0]), pas = n < 0 ? 0 : n, o = { ...h, s: s.s };
  if (n >= 0 && Math.abs((l.c[n] * k) / h.c[l.t[n] === h.t[0] ? 0 : 1] - 1) > .1) return (panjang = o); // tidak sambung: jangan dipaksakan
  for (const f of ['t', 'o', 'h', 'l', 'c', 'vol']) o[f] = [...l[f].slice(0, pas).map((x) => ('ohlc'.includes(f) ? x * k : x)), ...h[f]]; return (panjang = o);
}
async function rentang(n) { if (n < 1260) return G.tampil(n); const s = cur; try { const d = await muatPanjang(s); if (!d || cur !== s || !G) return; if (G.S.asli.c.length !== d.c.length) G.ganti(d); G.tampil(1260); } catch (e) { toast('Riwayat lima tahun belum bisa dimuat'); G?.tampil(510); } }
// Garis gambaran sendiri disimpan per saham. Kalau sahamnya dipecah, harganya ikut dibagi
const ambilGaris = (s) => { const g = (store.get('garis', {}) || {})[s.s]; if (!g || !Array.isArray(g.l)) return []; const k = kaliPecah(s, g.t || 0); return g.l.filter((x) => x && (x.j === 'h' ? x.v > 0 : x.j === 't' && x.a?.[1] > 0 && x.b?.[1] > 0)).map((x) => (x.j === 'h' ? { j: 'h', v: x.v / k } : { j: 't', a: [x.a[0], x.a[1] / k], b: [x.b[0], x.b[1] / k] })); };
const tulisGaris = (s, l) => { const g = store.get('garis', {}) || {}; if (l.length) g[s.s] = { t: Date.now(), l: l.slice(-20) }; else delete g[s.s]; return store.set('garis', g); };
const tandaAlat = () => { for (const [i, a] of [['#gd', 'h'], ['#gm', 't']]) $(i)?.setAttribute('aria-pressed', !!G && G.S.alat === a); };
function simpanGaris(s, l, v) { const oke = tulisGaris(s, l); tandaAlat(); buzz(10); if (!oke) return toast(PENUH); if (v == null || v === s.p) return toast('Garis tersimpan'); toast(`Garis di ${num(v)} tersimpan`, 'Ingatkan juga', () => { const h = fraksi(s, v), t = Date.now(); if (!AL.some((a) => a.s === s.s && !a.kena && a.h === h)) { AL.unshift({ id: t.toString(36), s: s.s, j: h < s.p ? 'turun' : 'naik', h, at: t }); simpanAL(); dompet(); } toast(`Kamu dikabari kalau ${s.s} sampai ${num(h)}`); }); }
const pakaiAlat = (j) => { if (!G) return; const on = G.alat(j); tandaAlat(); gagangPos(); if (on) toast(j === 'h' ? 'Tahan grafik, geser ke harganya, lalu lepas' : 'Tandai titik pertama, lalu titik kedua'); };

/* ---------- bacaan teknikal ---------- */
const BACAAN = {
  arah: ['Arah harga', {
    m20: [(u) => `Rata-rata 20 ${u}`, (v) => pct(v), 'Harga di atas rata-ratanya. Arah pendeknya naik.', 'Harga menempel di rata-ratanya.', 'Harga di bawah rata-ratanya. Arah pendeknya turun.'],
    m50: [(u) => `Rata-rata 50 ${u}`, (v) => pct(v), 'Arah menengahnya naik.', 'Harga menempel di rata-ratanya.', 'Arah menengahnya turun.'],
    m200: [(u) => `Rata-rata 200 ${u}`, (v) => pct(v), 'Arah panjangnya naik.', 'Harga menempel di rata-ratanya.', 'Arah panjangnya turun.'],
    silang: [() => 'Rata-rata 50 lawan 200', (v) => pct(v), 'Yang 50 di atas yang 200. Kenaikannya sudah bertahan.', 'Keduanya berimpit. Belum ada arah besar.', 'Yang 50 masih di bawah yang 200. Rata-ratanya belum berbalik naik.'],
    adx: [() => 'ADX, kuatnya tren', (v) => F0.format(v), 'Trennya kuat, dan arahnya naik.', 'Di bawah 20. Harganya belum punya tren yang jelas.', 'Trennya kuat, dan arahnya turun.'],
  }],
  tenaga: ['Tenaga', {
    macd: [() => 'MACD', () => '', 'Dorongan naiknya sedang menguat.', 'Dorongannya seimbang.', 'Dorongan naiknya sedang melemah.'],
    rsi: [() => 'RSI', (v) => F0.format(v), 'Pembeli lebih kuat, dan belum kepanasan.', (v) => (v >= 70 ? 'Naiknya sudah terlalu cepat. Rawan istirahat.' : v <= 30 ? 'Turunnya sudah terlalu cepat. Bisa memantul, bisa juga lanjut turun.' : 'Pembeli dan penjual seimbang.'), 'Penjual lebih kuat.'],
    stoch: [() => 'Stochastic', (v) => F0.format(v), 'Sedang berbalik naik.', (v) => (v > 80 ? 'Dekat harga tertinggi belakangan ini. Rawan istirahat.' : v < 20 ? 'Dekat harga terendah belakangan ini.' : 'Tidak condong ke mana-mana.'), 'Sedang berbalik turun.'],
    bb: [() => 'Bollinger', (v) => F0.format(v), 'Ada di separuh atas jalur biasanya.', (v) => (v > 100 ? 'Keluar di atas jalur biasanya. Geraknya tidak wajar.' : v < 0 ? 'Keluar di bawah jalur biasanya. Geraknya tidak wajar.' : 'Ada di tengah jalur biasanya.'), 'Ada di separuh bawah jalur biasanya.'],
  }],
  uang: ['Aliran uang', {
    mfi: [() => 'MFI', (v) => F0.format(v), 'Transaksi lebih banyak terjadi saat harga naik.', (v) => (v >= 80 ? 'Uang yang masuk sudah sangat ramai. Rawan istirahat.' : v <= 20 ? 'Uang yang keluar sudah sangat ramai.' : 'Uang masuk dan keluar seimbang.'), 'Transaksi lebih banyak terjadi saat harga turun.'],
    obv: [() => 'OBV', () => '', 'Uang yang masuk lebih banyak dari rata-ratanya.', 'Sama dengan rata-ratanya.', 'Uang yang keluar lebih banyak dari rata-ratanya.'],
  }],
};
const ARAHKATA = (x) => (x > 0 ? ['naik', 'Naik'] : x < 0 ? ['turun', 'Turun'] : ['diam', 'Netral']);
function gambarTeknikal() {
  const e = $('#tek-s'), s = cur; if (!e || !s || !hist) return; const w = ui.tkw === 'W', d = w ? TK.lipat(hist, 'W') : hist, u = w ? 'minggu' : 'hari', b = TK.baca(d), n = TK.jumlah(b), P = Object.fromEntries(b.map((x) => [x[0], x])), buka = $$('details[open][data-bc]', e).map((x) => x.dataset.bc), beda = n[0] - n[2];
  const kata = !b.length ? 'Riwayat harganya belum cukup panjang.' : beda >= 5 ? 'Hampir semuanya condong naik.' : beda >= 2 ? 'Lebih banyak yang condong naik.' : beda <= -5 ? 'Hampir semuanya condong turun.' : beda <= -2 ? 'Lebih banyak yang condong turun.' : 'Campur aduk, belum ada arah yang jelas.';
  const t = TEK && TEK.bacaan, bukti = t && t.naik && t.naik.untung != null ? `<p class="halus" style="margin-top:.7rem">Dulu, saham Indonesia yang bacaannya kuat naik berakhir untung ${t.naik.untung} dari 100 kali dalam sebulan. Semua saham: ${t.semua.untung}. ${Math.abs(t.naik.t || 0) >= 2.5 ? 'Bedanya nyata, tetapi kecil.' : 'Bedanya belum terbukti, jadi pakai ini untuk memahami keadaan, bukan menebak.'}</p>` : '';
  const kel = Object.entries(BACAAN).map(([k, [nm, isi]]) => { const l = Object.keys(isi).filter((x) => P[x]); if (!l.length) return ''; const j = TK.jumlah(l.map((x) => P[x])), [c, a] = ARAHKATA(j[0] - j[2]); return `<details data-bc="${k}" ${buka.includes(k) ? 'open' : ''}><summary><b>${nm}</b><span class="${c}">${a === 'Netral' ? 'Campur' : a}</span></summary><div>${l.map((x) => { const [, ar, v] = P[x], q = isi[x], [c2, a2] = ARAHKATA(ar), y = q[3 - ar], g = q[1](v); return `<div class="bc"><b>${q[0](u)}${g ? ` <i>${g}</i>` : ''}</b><strong class="${c2}">${a2}</strong><small>${typeof y === 'function' ? y(v) : y}</small></div>`; }).join('')}</div></details>`; }).join('');
  e.innerHTML = `<div style="margin:.2rem 0 .8rem">${seg('tkw', [['D', 'Harian'], ['W', 'Mingguan']], w ? 'W' : 'D')}</div>${b.length ? `<p style="font-weight:640">${kata}</p>${s.v === 'hindari' ? '<p class="halus" style="margin-top:.2rem">Ini hanya arah harganya. Sahamnya tetap masuk daftar hindari.</p>' : ''}<div style="margin-top:.6rem">${bagi(n, ['var(--h1)', 'var(--garis)', 'var(--m1)'])}</div><div class="ketb" style="margin-bottom:.8rem"><span class="naik">${n[0]} naik</span><span class="diam">${n[1]} netral</span><span class="turun">${n[2]} turun</span></div>${kel}${bukti}` : `<p class="keterangan">${kata}</p>`}`; if (!w && b.length) $('#r-tek').innerHTML = `<span class="${beda > 1 ? 'naik' : beda < -1 ? 'turun' : 'diam'}">${beda < 0 ? `${n[2]} dari ${b.length} turun` : `${n[0]} dari ${b.length} naik`}</span>`; $('#tangga-s').innerHTML = tangga(s);
}
// Semua harga penting satu saham, dari yang tertinggi ke yang terendah
function tangga(s) {
  const q = hist.q, n = hist.c.length, z = hist.z || [], p = s.v !== 'hindari' ? rencana(s) : null, f = n > 40 ? TK.profil(hist, Math.max(0, n - 120), n - 1) : null, o = [[s.p, 'Harga sekarang', 'ink']], tambah = (v, t, w) => { if (v > 0 && !o.some((x) => x[1] === t)) o.push([v, t, w]); }, tg = (x) => (x.lo + x.hi) / 2 / q;
  tambah(s.hi, 'Tertinggi setahun', 'redup'); tambah(s.lo, 'Terendah setahun', 'redup'); z.filter((x) => x.j === 'a').slice(0, 2).forEach((x, i) => tambah(tg(x), i ? 'Atap berikutnya' : 'Atap terdekat', 'air')); z.filter((x) => x.j === 'b').slice(0, 2).forEach((x, i) => tambah(tg(x), i ? 'Lantai berikutnya' : 'Lantai terdekat', 'air'));
  if (p) { tambah(p.t1, 'Target', 'h1'); tambah(p.hi, 'Batas atas area beli', 'matahari'); tambah(p.cut, 'Batas rugi', 'm1'); } if (f) tambah((f.ramai[0] + f.ramai[1]) / 2 / q, 'Transaksi teramai', 'ungu');
  o.sort((a, b) => b[0] - a[0] || (a[1] === 'Harga sekarang' ? -1 : 1)); { const at = o.filter((x) => /Atap/.test(x[1]) && x[0] > s.p).at(-1), lt = o.find((x) => /Lantai/.test(x[1]) && x[0] < s.p), y = at || lt; if (y) $('#r-tangga').textContent = `${at ? 'Atap' : 'Lantai'} ${num(fraksi(s, y[0]))}`; } return `<p class="keterangan">Harga yang layak diperhatikan, dan jaraknya dari harga sekarang. ${s.s} biasa bergerak ${F1.format(s.x.at)}% sehari.</p><div class="tangga">${o.map(([v, t, w]) => { const kini = t === 'Harga sekarang', x = fraksi(s, v); return `<div class="${kini ? 'kini' : ''}"><span><i style="--w:var(--${w})"></i>${t}</span><b>${num(kini ? s.p : x)}</b><span>${kini ? '' : pct((x / s.p - 1) * 100)}</span></div>`; }).join('')}</div>`;
}

/* ---------- uji aturan ---------- */
const ATURAN_T = {
  silang: ['Rata-rata bersilang', 'Beli saat rata-rata 20 hari naik ke atas rata-rata 50 hari. Jual saat turun lagi ke bawahnya.'], m200: ['Di atas rata-rata 200', 'Pegang selama harganya di atas rata-rata 200 hari. Jual saat jatuh ke bawahnya.'], tembus: ['Tembus tertinggi', 'Beli saat menembus harga tertinggi 20 hari. Jual saat jebol harga terendah 10 hari.'],
  macd: ['Ikut MACD', 'Beli saat MACD berbalik naik. Jual saat berbalik turun.'], rsi: ['Beli saat jatuh, RSI', 'Beli saat RSI naik lagi dari bawah 30. Jual saat RSI sampai 55.'], bb: ['Beli saat jatuh, Bollinger', 'Beli saat harga keluar di bawah jalur Bollinger. Jual saat kembali ke tengah.'],
};
let AT = 'silang'; const bukaUji = () => { const s = cur; if (!s || !hist) return; muatPanjang(s).catch(() => { if (hist && cur === s) panjang = { ...hist, s: s.s, pendek: 1 }; }).then(() => cur === s && gambarUji()); };
const jarang = (a, n = 130) => (a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round((i / (n - 1)) * (a.length - 1))]));
function gambarUji() {
  const e = $('#uji-s'), s = cur, d = panjang; if (!e || !s || !d || d.s !== s.s) return; const biaya = { beli: FEE.b, jual: FEE.s }, r = d.r || (d.r = TK.deret(d)), h = TK.uji(d, AT, { ...biaya, r }), geser = $('.geser', e)?.scrollLeft || 0, T = TEK && TEK.aturan && TEK.aturan[AT], terbuka = !!$('details[open]', e);
  if (!h) { e.innerHTML = '<p class="keterangan">Riwayat harganya belum cukup panjang untuk diuji.</p>'; return; }
  const L = h.tx.slice().reverse(), sejak = tglT(d.t[h.mulai], { month: 'long', year: 'numeric' });
  e.innerHTML = `<p class="keterangan">Kalau satu aturan diikuti terus di ${s.s} sejak ${sejak}, hasilnya bagaimana?</p><div class="geser" style="margin:.5rem calc(var(--tepi)*-1) .3rem;padding-inline:var(--tepi)">${Object.entries(ATURAN_T).map(([k, x]) => `<button class="keping" data-aturan="${k}" aria-pressed="${k === AT}">${x[0]}</button>`).join('')}</div><p class="keterangan kecil">${ATURAN_T[AT][1]}</p>
  ${h.tx.length ? `<div style="margin:.8rem 0 0">${garisHarga(jarang(h.kurva), 120, jarang(h.kurvaDiam))}</div><div class="bg"><div class="duaket"><span><i></i><b>Ikut aturan</b> ${juta1(h.akhir)}</span><span><i class="g2"></i><b>Didiamkan</b> ${juta1(h.diam)}</span></div></div><p class="keterangan kecil" style="margin-top:.4rem">Mulai dari Rp1 juta. Sudah dipotong biaya beli dan jual, belum termasuk dividen.</p>
  <div class="hasiluji"><div><small>Penjualan yang untung</small><b>${h.n ? `${h.untung} dari ${h.n}` : 'Belum ada'}</b></div><div><small>Lama memegang saham</small><b>${F0.format(h.pegang * 100)} dari 100 hari</b></div><div><small>Turun paling dalam</small><b class="turun">${pct(h.turun * 100, 0)}</b></div><div><small>Kalau didiamkan</small><b class="turun">${pct(h.turunDiam * 100, 0)}</b></div></div>
  <details class="lipat" style="margin-top:.6rem" ${terbuka ? 'open' : ''}><summary><b>Daftar jual belinya</b><span>${h.tx.length}</span></summary><div class="penuh">${L.slice(0, 30).map((x) => `<div class="baris"><span class="kecil" style="grid-column:1/3">${tglT(d.t[x[0]])} di ${num(fraksi(s, x[2] / d.q))}, ${x[1] == null ? 'masih dipegang' : `dijual di ${num(fraksi(s, x[3] / d.q))}`}</span><b class="${x[4] < 0 ? 'turun' : 'naik'}">${pct(x[4] * 100)}</b></div>`).join('')}</div>${L.length > 30 ? `<p class="keterangan kecil" style="margin-top:.4rem">Ditampilkan 30 yang terakhir.</p>` : ''}</details>` : '<p class="keterangan" style="margin-top:.7rem">Aturan ini tidak pernah menyuruh beli di masa itu.</p>'}
  ${T && T.saham && s.mk === 'id' ? `<p class="halus">Di ${T.saham} saham Indonesia, aturan ini berakhir untung di ${T.untung} saham. Hasil tengahnya, Rp1 juta menjadi ${juta1(T.akhir)}, sedangkan kalau didiamkan ${juta1(T.diam)}. ${T.akhir < 1 ? (T.akhir > T.diam ? 'Ruginya lebih kecil daripada didiamkan, tetapi tetap rugi.' : 'Jadi hasilnya lebih buruk daripada didiamkan.') : 'Hasil masa lalu belum tentu terulang.'} Mencoba enam aturan lalu memilih yang terbaik bisa jadi hanya kebetulan.</p>` : '<p class="halus">Hasil di masa lalu belum tentu terulang.</p>'}<button class="pil lebar" data-act="racik" data-k="${s.s}" style="margin-top:.8rem">Racik aturan sendiri</button>`; $('.geser', e).scrollLeft = geser;
}

/* ---------- bagian halaman saham: isinya sungguh berganti, jadi halamannya pendek ---------- */
function pilihBagian(k, diam) {
  const b = $$('.loncat [data-loncat]', SB), l = b.map((x) => x.dataset.loncat), dari = l.indexOf(SB.dataset.bag), ke = l.indexOf(k); if (ke < 0) return; SB.dataset.bag = k; if (cur) BAG[cur.s] = k;
  b.forEach((x, i) => { x.setAttribute('aria-selected', i === ke); x.tabIndex = i === ke ? 0 : -1; }); for (const e of SB.children) if (e.dataset.p) { e.hidden = e.dataset.p !== k; if (!diam && !e.hidden && !hemat.matches && !e.matches('.gr')) { e.classList.remove('masuk'); void e.offsetWidth; e.style.setProperty('--arah', ke < dari ? -1 : 1); e.classList.add('masuk'); } }
  if (!diam) { const n = $('.loncat', SB), y = n.previousElementSibling.offsetTop + n.previousElementSibling.offsetHeight + parseFloat(getComputedStyle(n).marginTop) - 44; if (SB.scrollTop > y) SB.scrollTop = y; } if (k === 'rencana') uang(); if (k === 'grafik') { gagangPos(); G?.minta(); } gambarAksi();
}
SB.addEventListener('keydown', (e) => { if (e.target.getAttribute('role') !== 'tab' || !/^Arrow(Left|Right)$/.test(e.key)) return; const b = $$('.loncat [data-loncat]', SB), i = (b.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1) + b.length) % b.length; pilihBagian(b[i].dataset.loncat); b[i].focus(); });

/* ---------- tabel ---------- */
const persen = (v) => `<span class="${kls(v)}">${v == null ? '–' : pct(v)}</span>`, polos = (f) => (v) => `<span>${v == null ? '–' : f(v)}</span>`, KOLOM = {
  harga: ['Harga', [['Harga', (s) => s.p, polos(num)], ['Sehari', (s) => s.d, persen], ['Seminggu', (s) => s.w, persen], ['Sebulan', (s) => s.m, persen]]],
  lama: ['Jangka panjang', [['3 bulan', (s) => s.x.m3, persen], ['Setahun', (s) => s.y, persen], ['Dari puncak', (s) => (s.hi ? (s.p / s.hi - 1) * 100 : null), persen], ['Kuatnya', (s) => s.x.rs, polos(F0.format)]]],
  teknikal: ['Teknikal', [['RSI', (s) => s.x.ri, polos(F0.format)], ['Ramainya', (s) => s.x.rv, polos((v) => F1.format(v) + 'x')], ['Dari rata‑rata 200', (s) => s.x.d2, persen], ['Bacaan naik', (s) => (s.x.tk ? s.x.tk[0] : null), polos(F0.format)]]],
  usaha: ['Usaha', [['PER', (s) => s.f.pe, polos((v) => (v > 0 ? F1.format(v) + 'x' : 'rugi'))], ['PBV', (s) => s.f.pb, polos((v) => F1.format(v) + 'x')], ['ROE', (s) => s.f.roe, polos((v) => (v < -99 ? 'rugi' : F0.format(v) + '%'))], ['Dividen', (s) => s.f.div, polos((v) => F1.format(v) + '%')]]],
};
const TB = Object.assign({ k: 'harga', i: 1, a: -1 }, store.get('tabel', null) || {}); if (!KOLOM[TB.k] || !(TB.i >= -1 && TB.i < 4)) Object.assign(TB, { k: 'harga', i: 1, a: -1 });
const barisTabel = (s) => `<button class="tb" data-open="${s.s}"><span><b>${s.s}</b></span>${KOLOM[TB.k][1].map((c) => c[2](c[1](s))).join('')}</button>`;
function gambarTabel(l) {
  const K = KOLOM[TB.k][1], v = (s) => (TB.i < 0 ? null : K[TB.i][1](s)); l = TB.i < 0 ? l.slice().sort((a, b) => TB.a * (a.s < b.s ? -1 : 1)) : l.slice().sort((a, b) => { const x = v(a), y = v(b); return (x == null) - (y == null) || TB.a * (x - y); });
  $('#urut').innerHTML = Object.entries(KOLOM).map(([k, x]) => `<button class="keping" data-kolom="${k}" aria-pressed="${TB.k === k}">${x[0]}</button>`).join(''); const jd = (i, t) => { const on = TB.i === i; return `<button data-urutkol="${i}" aria-pressed="${on}" ${on ? `aria-label="${t}, urut dari yang ${TB.a < 0 ? 'terbesar' : 'terkecil'}"` : ''}>${t}${on ? (TB.a < 0 ? ' ↓' : ' ↑') : ''}</button>`; };
  const el = $('#lst'); el.innerHTML = `<div class="tabel"><div class="jd">${jd(-1, 'Saham')}${K.map((c, i) => jd(i, c[0])).join('')}</div><div id="tbi">${l.slice(0, 40).map(barisTabel).join('')}</div></div>`; clearTimeout(listStocks.t); const susul = (i) => { if (i >= l.length || !$('#tbi')) return; $('#tbi').insertAdjacentHTML('beforeend', l.slice(i, i + 50).map(barisTabel).join('')); listStocks.t = setTimeout(susul, 32, i + 50); }; if (l.length > 40) listStocks.t = setTimeout(susul, 60, 40);
}

/* ---------- sektor ---------- */
const MASA = { d: ['Sehari', (s) => s.d], w: ['Seminggu', (s) => s.w], m: ['Sebulan', (s) => s.m], m3: ['3 bulan', (s) => s.x.m3] }, MASAK = { d: 'sehari', w: 'seminggu', m: 'sebulan', m3: 'tiga bulan' };
// Rata-rata yang sama dengan di peta: saham yang lebih ramai dihitung lebih besar, tetapi dibatasi supaya satu saham tidak menguasai sektornya
const rataSektor = (l, f) => { let a = 0, b = 0; for (const s of l) { const v = f(s); if (v == null) continue; const w = Math.max(3, Math.min(30, Math.sqrt((s.val || 0) / 1e9))) + 2; a += v * w; b += w; } return b ? a / b : null; };
function sektor(mk, masa) {
  const g = {}, f = MASA[masa][1]; for (const s of DATA.stocks) if (s.mk === mk && f(s) != null) (g[s.sec] ??= []).push(s); const o = Object.entries(g).map(([n, l]) => ({ n, l, v: rataSektor(l, f), naik: l.filter((s) => f(s) > 0).length })).sort((a, b) => b.v - a.v); o.maks = Math.max(.5, ...o.map((x) => Math.abs(x.v))); return o;
}
const barisSektor = (x, mk, masa, maks) => `<button class="sek" data-sektor="${esc(x.n)}" data-mk="${mk}" data-masa="${masa}"><b>${esc(x.n)}</b><strong class="${kls(x.v)}">${pct(x.v)}</strong><span class="btg" aria-hidden="true"><i class="${x.v >= 0 ? 'p' : 'm'}" style="--h:${((Math.abs(x.v) / maks) * 50).toFixed(1)}"></i></span><small>${x.naik} dari ${x.l.length} saham naik</small></button>`;
function gambarSektor() {
  const e = $('#sektor'); if (!e) return; const mk = DATA.us ? ui.skm || 'id' : 'id', w = ui.skw || 'd', l = sektor(mk, w), y = e.scrollTop;
  e.innerHTML = `<div class="isi" style="padding-bottom:0"><section class="bagian">${DATA.us ? `<div style="margin-bottom:.5rem">${seg('skm', [['id', 'Indonesia'], ['us', 'Amerika']], mk)}</div>` : ''}${seg('skw', Object.entries(MASA).map(([k, x]) => [k, x[0]]), w)}<p class="keterangan kecil" style="margin-top:.7rem">Rata-rata tiap sektor. Saham yang lebih ramai dihitung lebih besar.</p></section><div class="penuh" style="border-top:1px solid var(--garis)">${l.map((x) => barisSektor(x, mk, w, l.maks)).join('')}</div></div>`; e.scrollTop = y;
}
function sektorSheet(n, mk, w) { const x = sektor(mk, w).find((q) => q.n === n), f = MASA[w][1]; if (!x) return; const l = x.l.slice().sort((a, b) => f(b) - f(a)); openSheet(`<h2>${esc(n)}</h2><p class="keterangan">${x.naik} dari ${l.length} saham naik ${MASAK[w]}. Diurutkan dari yang paling kuat.</p><div class="penuh" style="margin-top:.6rem">${l.map((s) => row(s, w === 'd' ? s.n : `${pct(f(s))} ${MASAK[w]}`)).join('')}</div>`, { label: 'Sektor ' + n, ulang: () => sektorSheet(n, mk, w) }); }

/* ---------- risiko dompet ---------- */
function catatNilai() { // satu titik tiap hari bursa, supaya terlihat perjalanan dompetnya
  if (!W.pos.length && !W.tx.length) return; const l = (store.get('nilai', []) || []).filter((x) => x && typeof x.d === 'string' && x.v > 0 && x.i > 0), p = { d: String(DATA.id.day), v: Math.round(W.cash + W.pos.reduce((a, x) => a + val(x), 0)), i: DATA.id.ix.p }, k = l.at(-1); if (k && k.d === p.d) l[l.length - 1] = p; else if (!k || k.d < p.d) l.push(p); store.set('nilai', l.slice(-500));
}
function risikoDompet(nilai, tot) {
  const l = (store.get('nilai', []) || []).filter((x) => x && x.v > 0 && x.i > 0), jalan = l.length >= 5 ? `<section class="bagian"><div class="kepala"><h2>Perjalanan dompet</h2></div>${garisHarga(jarang(l.map((x) => x.v / l[0].v)), 110, jarang(l.map((x) => x.i / l[0].i)))}<div class="bg"><div class="duaket"><span><i></i><b>Dompetmu</b> ${pct((l.at(-1).v / l[0].v - 1) * 100)}</span><span><i class="g2"></i><b>IHSG</b> ${pct((l.at(-1).i / l[0].i - 1) * 100)}</span></div></div></section>` : ''; if (!nilai.length) return jalan;
  let rugi = 0, apes = 0, tanpa = 0; for (const [x, v] of nilai) { const s = BY[x.s]; if (!s || !x.plan) { tanpa++; continue; } rugi += Math.max(0, v - x.q * idr(s, Math.min(x.plan.cut, s.p)) * (1 - FEE.s)); apes += Math.max(0, v - x.q * idr(s, hargaApes(s, Math.min(x.plan.cut, s.p))) * (1 - FEE.s)); } const saham = nilai.reduce((a, x) => a + x[1], 0), sek = {}; for (const [x, v] of nilai) { const k = BY[x.s] ? BY[x.s].sec : 'Lainnya'; sek[k] = (sek[k] || 0) + v; }
  const S = Object.entries(sek).sort((a, b) => b[1] - a[1]), p = (rugi / tot) * 100, besar = (nilai[0][1] / tot) * 100, w = (i) => `var(--${WARNA_BAGIAN[Math.min(5, i)]})`;
  const pesan = [p > 10 ? 'Itu besar untuk sekali salah. Kurangi salah satu, atau jangan tambah dulu.' : '', nilai.length > 1 && S[0][1] / saham > .6 ? `Lebih dari separuh sahammu ada di ${S[0][0]}. Kalau sektor itu jatuh, semuanya ikut.` : '', besar > 40 ? `${nilai[0][0].s} memakan ${F0.format(besar)}% dompetmu.` : '', tanpa ? `${tanpa} saham tidak punya batas rugi, jadi belum dihitung.` : ''].filter(Boolean);
  return `<section class="bagian" id="risiko"><div class="kepala"><h2>Kalau semuanya salah</h2></div><p class="keterangan">Kalau semua batas rugi kena, dompetmu berkurang sekitar <b>${rp(rugi)}</b>, atau ${F1.format(p)}%.${apes > rugi * 1.02 ? ` Kalau apes, harganya sudah jatuh saat bursa buka dan berkurangnya <b>${rp(apes)}</b>.` : ''}</p>${pesan.length ? `<ul class="butir awas" style="margin-top:.4rem">${pesan.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  <div id="taruhan"></div>${S.length > 1 ? `<div class="porsi" aria-hidden="true">${S.map(([, v], i) => `<i style="flex:${v};background:${w(i)}"></i>`).join('')}</div><div class="duaket">${S.map(([n, v], i) => `<span><i class="kw" style="background:${w(i)}"></i>${esc(n)} <b>${F0.format((v / saham) * 100)}%</b></span>`).join('')}</div>` : ''}<p class="keterangan kecil" style="margin-top:.6rem">Batas rugi hanya terlihat kalau kamu membuka aplikasi. Saham tidak terjual sendiri.</p></section>${jalan}`;
}

const tutupDulu = (f) => () => { if (isOpen) closeSheet(); f(); };
Object.assign(ACT, { gdatar: () => pakaiAlat('h'), gmiring: () => pakaiAlat('t'), ghapus: () => { if (!G || !G.S.gambar.length) return toast('Belum ada garis yang kamu gambar'); const x = G.S.gambar.pop(), s = cur; tulisGaris(s, G.S.gambar); G.minta(); toast('Garis dihapus', 'Batalkan', () => { if (cur === s && G) { G.S.gambar.push(x); tulisGaris(s, G.S.gambar); G.minta(); } }); }, kedunia: tutupDulu(() => bukaPetak('dunia')), kesektor: tutupDulu(() => bukaPetak('sektor')), kedompet: tutupDulu(() => go('dompet')), ketabel: tutupDulu(() => { ui.lihat = 'tabel'; store.set('lihatdaftar', 'tabel'); $('#q').value = ui.q = ''; setSeg($('[data-seg=lihat]'), 'tabel'); listStocks(); go('cari'); }) });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.kolom) { Object.assign(TB, { k: d.kolom, i: d.kolom === 'harga' ? 1 : 0, a: -1 }); store.set('tabel', TB); buzz(4); listStocks(); } else if (d.urutkol) { const i = +d.urutkol; TB.a = TB.i === i ? -TB.a : i < 0 ? 1 : -1; TB.i = i; store.set('tabel', TB); buzz(4); listStocks(); $(`[data-urutkol="${i}"]`)?.focus({ preventScroll: true }); }
  else if (d.sektor) sektorSheet(d.sektor, d.mk, d.masa); else if (d.aturan) { AT = d.aturan; buzz(4); gambarUji(); $(`[data-aturan="${AT}"]`)?.focus({ preventScroll: true }); }
  else if (d.loncat) { buzz(4); pilihBagian(d.loncat); } });
