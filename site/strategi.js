/* Strategi investor: daftar strategi, emiten yang lolos, dan kecocokan tiap saham di tab Analisis. Kriterianya di strategi-hitung.js, dinilai di pipeline/strategi.cjs.
   Daftar memakai data/strategi.json (satu untuk semua orang); rincian per saham ikut di data/r/<KODE>.json yang sudah dimuat Report Card */
'use strict';
const STRATEGI = (() => {
  const H = STRATEGIH; let D = null, IX = {}, at = 0, sedang = null, gagal = false, st = { mk: 'id', k: null, cair: true, m: null }, n = 30, luas = null, R = null;
  // Pencarian kalimat memakai s.guru; objek saham dibuat ulang tiap data dimuat, jadi ditempel lagi di use()
  const pasang = () => { if (D) for (const s of [...DATA.stocks, ...LAIN.semua()]) if (D[s.s]) s.guru = D[s.s]; };
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('strategi', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) { gagal = !D; return; } at = t; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1]))); IX = j.ix || {}; pasang(); if (ui.q.trim()) listStocks(); }));
  }
  const semesta = () => { const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) if (s.mk === st.mk && !s.old && D[s.s] && !m.has(s.s) && BY[s.s] === s && (!st.cair || s.mk === 'us' || s.val >= 1e9)) m.set(s.s, { s, r: D[s.s] }); return [...m.values()]; };
  const ruas = (a, k) => `<i class="sg-r" style="--n:${k}" aria-hidden="true">${Array.from({ length: k }, (_, i) => `<u class="${i < a ? 'ya' : ''}"></u>`).join('')}</i>`;

  /* ---------- angka kriteria ---------- */
  const d1 = (v) => `${v < 0 ? '−' : ''}${(Math.abs(v) >= 100 ? F0 : F1).format(Math.abs(v))}`, besar = (v, mk) => { const [a, t] = Math.abs(v) >= 1e12 ? [1e12, mk === 'us' ? ' triliun' : ' T'] : [1e9, mk === 'us' ? ' miliar' : ' M']; return `${v < 0 ? '−' : ''}${mk === 'us' ? 'US$' : 'Rp'}${(Math.abs(v / a) >= 100 ? F0 : F1).format(Math.abs(v / a))}${t}`; };
  const tulis = (v, u, mk) => (u === 'mc' ? besar(v, mk) : u === 'uang' ? (v > 0 ? 'positif' : 'negatif') : u === '%' ? `${d1(v)}%` : u === 'x' ? `${d1(v)}x` : u === 'thn' ? `${F0.format(v)} tahun` : u === 'kali' ? `${F0.format(v)} dari 3` : d1(v));
  function syarat([, , op, b0, u], mk, sektor) {
    const b = b0 === 'sektor' ? sektor : H.batas(b0, mk); if (b0 === 'sektor' && b == null) return 'Di bawah median sektor'; if (u === 'uang') return 'Positif'; if (op === '>+') return 'Di atas 0%'; if (op === 'r') return `${b[0]}–${b[1]}%`; if (op === '<' && b === 0) return 'Tidak ada'; if (u === 'kali') return `Min. ${b} dari 3`;
    return `${op === '<' ? 'Maks.' : 'Min.'} ${u === '' ? (Number.isInteger(b) ? b : F1.format(b)) : tulis(b, u, mk).replace(/,0(?=\D|$)/, '')}`;
  }
  const butir = (x, c, mk) => `<li class="rc-k">${RAPOR.tanda(c[0] == null ? '-' : c[0])}<div><span class="sr">${c[0] === 1 ? 'Lulus' : c[0] === 0 ? 'Gagal' : 'Tanpa data'}: </span><b>${x[1]}</b><small>${syarat(x, mk, c[2])}</small></div><span class="sk-v">${c[0] == null ? '–' : c[1] == null ? 'n/a' : tulis(c[1], x[4], mk)}</span></li>`;

  /* ---------- tab Analisis di halaman saham ---------- */
  function bagian(s, r) {
    if (!r || !H.utuhRinci(r.g)) return ''; R = r; const keu = s.sec === 'Keuangan', q = H.ringkas(r.g, keu), l = H.KUNCI.map((k, i) => [k, q[i * 3], q[i * 3 + 2]]).filter((x) => x[2]).sort((a, b) => b[1] / b[2] - a[1] / a[2]); if (!l.length) return '';
    return `<h2>Strategi investor</h2><div class="sg">${l.map(([k, a, m]) => { const x = H.S[k], on = luas === k; return `<button class="sg-b" data-sgk="${k}" aria-expanded="${on}"><span><b>${x.n}</b><small>${x.j}</small></span>${ruas(a, m)}<em>${a}<small>/${m}</small></em></button>${on ? `<div class="sk-d"><ul class="rc-d" role="list">${x.k.map((y, i) => (H.berlaku(k, i, keu) ? butir(y, r.g[k][i], s.mk) : '')).join('')}</ul>${catat(k, s, r.g)}<p class="halus">${x.b}. ${x.c}</p><button class="tautan" data-sgbuka="${k}">Peringkat semua emiten</button></div>` : ''}`; }).join('')}</div>`;
  }
  // Hal yang mengubah arti angka di atas untuk saham ini
  const catat = (k, s, g) => { const l = []; if (g.luar) l.push(k === 'minervini' ? 'Laba 12 bulan terdistorsi pos non-operasional. Strategi ini hanya menilai harga.' : 'Laba 12 bulan terdistorsi pos non-operasional, jadi kriteria berbasis laba tidak diluluskan.'); if (k === 'dividen' && g.dividen[0][1] >= 15) l.push('Yield di atas 15% kemungkinan tidak berulang.'); if (k === 'minervini' && s.mk === 'id') l.push(H.S.minervini.uji); return l.length ? `<p class="keterangan kecil">${l.join(' ')}</p>` : ''; };
  const isiSaham = (s, r) => { const e = $('#an-g', SB); if (e) { luas = null; e.innerHTML = bagian(s, r); } };

  /* ---------- daftar strategi ---------- */
  const lolos = (i, S) => H.urut(S, i);
  function isi() {
    const e = $('#sg-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Data strategi belum bisa dimuat.</p><button class="tautan" data-act="strategiulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat strategi</p>'; return; }
    const S = semesta(); if (!st.k) {
      e.innerHTML = `<div class="sg sg-d">${H.KUNCI.map((k, i) => { const x = H.S[k], l = lolos(i, S), p = l.filter((y) => y.a === y.n), h = l.filter((y) => y.n - y.a === 1).length, c = (p.length ? p : l).slice(0, 4).map((y) => y.s.s); return `<button data-sgbuka="${k}"><span><b>${x.n}</b><small>${x.j}</small></span><em>${p.length}<small>lolos semua</small></em><p>${x.d}</p><span class="sg-c">${c.map((y) => `<i>${y}</i>`).join('')}</span><small>${p.length ? `${h} kurang 1` : `Tertinggi ${l[0] ? `${l[0].a}/${l[0].n}` : '–'}`}</small></button>`; }).join('')}</div><p class="halus">Kriteria diambil dari bukunya dan disesuaikan dengan data yang tersedia. Lolos kriteria bukan prediksi harga. Selain Minervini, belum dibacktest di BEI.</p>`; return;
    }
    const i = H.KUNCI.indexOf(st.k), x = H.S[st.k], semua = lolos(i, S), tanpa = S.length - semua.length, lemah = st.k === 'canslim' && IX[st.mk] < 0, kur = [0, 1, 2].map((m) => semua.filter((y) => y.n - y.a === m).length), l = st.m == null ? semua : semua.filter((y) => y.n - y.a === st.m);
    e.innerHTML = `<p class="keterangan" style="margin-top:.6rem">${x.j}. ${x.d}</p><details class="lipat sg-l"><summary><b>${x.k.length} kriteria</b><span>Lihat</span></summary><dl class="rinci">${x.k.map((y) => `<dt>${y[1]}</dt><dd>${syarat(y, st.mk)}</dd>`).join('')}</dl><p class="halus">${x.b}. ${x.c}</p></details>${lemah ? `<p class="keterangan sg-w">${st.mk === 'us' ? 'S&amp;P 500' : 'IHSG'} ${d1(Math.abs(IX[st.mk]))}% di bawah MA50. CANSLIM menunggu pasar kembali uptrend.</p>` : ''}${x.uji && st.mk === 'id' ? `<p class="keterangan sg-w">${x.uji}</p>` : ''}
    <div class="geser er-j">${[['Lolos semua', 0], ['Kurang 1', 1], ['Kurang 2', 2]].map(([t, m]) => `<button class="keping" data-sgm="${m}" aria-pressed="${st.m === m}" ${kur[m] ? '' : 'disabled'}>${t}, ${kur[m]}</button>`).join('')}${st.mk === 'id' ? `<button class="keping" data-sgc="1" aria-pressed="${st.cair}">Transaksi min. Rp1 M/hari</button>` : ''}</div>
    ${l.length ? `<div class="tabel er-t sg-t"><div class="jd"><b>${l.length} emiten</b><b>Kriteria</b><b>1 bln</b></div>${l.slice(0, n).map((y) => `<button class="tb" data-sgs="${y.s.s}"><span><b>${y.s.s}</b><small>${esc(y.s.n)}</small></span><span class="sg-n">${ruas(y.a, y.n)}<b>${y.a}/${y.n}</b></span><span class="${kls(y.s.m)}">${y.s.m == null ? '–' : pct(y.s.m)}</span></button>`).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="strategilagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}` : '<p class="keterangan" style="margin-top:.8rem">Tidak ada emiten yang cocok.</p>'}<p class="halus">${tanpa ? `${tanpa} emiten tidak dinilai: ${st.k === 'canslim' ? 'laba kuartal yang sama tahun lalu tidak tersedia' : st.k === 'minervini' ? 'riwayat harga kurang dari setahun atau jarang diperdagangkan' : 'data intinya tidak lengkap'}${x.tk ? ', atau sektor keuangan' : ''}. ` : ''}Bukan rekomendasi.</p>`;
  }
  const muatIsi = () => { isi(); if (!D || at !== DATA.at) muat().then(isi); };
  function layar(k = null, o = {}) {
    st = { ...st, m: null, ...o, k }; n = 30; const x = k && H.S[k];
    openSheet(`<h2>${x ? `${x.n}` : 'Strategi investor'}</h2>${DATA.us ? `<div class="er-p">${seg('sgpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<div id="sg-i"></div>`, { label: x ? `Strategi ${x.n}` : 'Strategi investor', ulang: () => layar(k, { m: st.k === k ? st.m : null }) }); muatIsi();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen) return; const d = b.dataset, ganti = (o, q) => { Object.assign(st, o); n = 30; buzz(4); isi(); if (q) $(q, SB)?.focus({ preventScroll: true }); };
    if (d.sgk && cur && R) { luas = luas === d.sgk ? null : d.sgk; buzz(4); const y = b.getBoundingClientRect().top; $('#an-g', SB).innerHTML = bagian(cur, R); const k = $(`[data-sgk=${d.sgk}]`, SB); if (k) { SB.scrollTop += k.getBoundingClientRect().top - y; k.focus({ preventScroll: true }); } }
    else if (d.sgbuka) layar(d.sgbuka, cur ? { mk: cur.mk } : {}); else if (!$('#sg-i', SB)) return;
    else if (b.parentNode?.dataset?.seg === 'sgpas') ganti({ mk: d.v, m: null }); else if (d.sgm != null) ganti({ m: st.m === +d.sgm ? null : +d.sgm }, `[data-sgm="${d.sgm}"]`); else if (d.sgc) ganti({ cair: !st.cair, m: null }, '[data-sgc]');
    else if (d.sgs) { BAG[d.sgs] = 'usaha'; BAG._ = { k: 'usaha', at: Date.now() }; const l = lolos(H.KUNCI.indexOf(st.k), semesta()).filter((y) => st.m == null || y.n - y.a === st.m); SEBELAH.isi(l.map((y) => y.s.s), d.sgs); openStock(d.sgs); }
  });
  Object.assign(ACT, { strategi: () => layar(null, cur ? { mk: cur.mk } : {}), strategiulang: () => { isi(); muat().then(isi); }, strategilagi: () => { n += 30; isi(); } });
  return { isiSaham, layar, muat, pasang, siap: () => !!D };
})();
