/* Tema dan grup usaha: peringkat return per tema, lalu rincian anggota. Hitungannya di tema-hitung.js, dari data yang sudah ada di HP dan data/bulan.json (sama dengan Portfolio Builder) */
'use strict';
const TEMATIK = (() => {
  const H = TEMAH, IX = { id: ['IHSG', 'IHSG'], us: ['SPX', 'S&P 500'] }, KATA = { d: '1 hari', w: '1 minggu', m: '1 bulan', m3: '3 bulan', y: '1 tahun' }; let st = { j: 'id', k: 'm' }, J = null, I = null, no = 0;
  const cari = (c) => BY[c], ang = (t) => H.anggota(t, cari), acuan = (mk) => (DATA[mk] ? H.acuan(DATA[mk].ix, st.k) : null);
  const TB = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }), bln = (b) => TB.format(Date.UTC(Math.floor(b / 12), b % 12, 1));
  const masa = () => seg('tek', Object.entries(H.MASA).map(([k, x]) => [k, x[0]]), st.k), batang = (v, mx) => `<span class="btg" aria-hidden="true">${v == null ? '' : `<i class="${v >= 0 ? 'p' : 'm'}" style="--h:${((Math.abs(v) / mx) * 50).toFixed(1)}"></i>`}</span>`;

  /* ---------- peringkat ---------- */
  function daftar() {
    const mk = st.j === 'us' ? 'us' : 'id', x0 = acuan(mk), l = H.SEMUA.filter((t) => t.j === st.j).map((t) => { const L = ang(t); return { t, L, ...H.ringkas(L, st.k) }; }).filter((x) => x.L.length);
    const isi = [...l, ...(x0 == null ? [] : [{ ix: IX[mk][1], r: x0 }])].sort((a, b) => (b.r ?? -1e9) - (a.r ?? -1e9)), mx = Math.max(.5, ...isi.map((x) => Math.abs(x.r ?? 0))), unggul = x0 == null ? 0 : l.filter((x) => x.r != null && x.r > x0).length, n = l.filter((x) => x.r != null).length;
    const baris = (x) => (x.ix ? `<div class="sek te-ix"><b>${x.ix}</b><strong class="${kls(x.r)}">${pct(x.r)}</strong>${batang(x.r, mx)}</div>` : `<button class="sek" data-te="${x.t.id}"><b>${x.t.n}</b><strong class="${kls(x.r)}">${x.r == null ? 'n/a' : pct(x.r)}</strong>${batang(x.r, mx)}<small>${x.r == null ? `${x.L.length} dari ${x.t.a.length} emiten diperdagangkan, data belum cukup` : `${x.naik} dari ${x.n} saham naik`}</small></button>`);
    return `<p class="keterangan">${x0 == null ? `Return rata-rata anggota, bobot sama, ${KATA[st.k]}.` : `<b>${unggul} dari ${n}</b> di atas ${IX[mk][1]} dalam ${KATA[st.k]}. Return rata-rata anggota, bobot sama.`}</p><div class="penuh te-l">${isi.map(baris).join('')}</div>${st.j === 'grup' ? '<p class="halus">Keanggotaan grup dari pemberitaan sampai Desember 2026.</p>' : ''}`;
  }
  const isiL = () => { const e = $('#te-i', SB); if (e) e.innerHTML = daftar(); };
  const ambil = () => RAKIT.data().then((x) => { J = x; });
  function layar(j) {
    if (H.D[j]) st.j = j; if (!DATA.us && st.j === 'us') st.j = 'id';
    openSheet(`<h2>Tema dan grup usaha</h2><div class="er-p">${seg('tej', [['id', 'Tema'], ['grup', 'Grup'], ...(DATA.us ? [['us', 'Amerika']] : [])], st.j)}${masa()}</div><div id="te-i"></div>`, { label: 'Tema dan grup usaha', ulang: () => layar() });
    isiL(); LAIN.muat?.()?.then?.(isiL);
  }

  /* ---------- satu tema ---------- */
  function angka(t, L) {
    const f = H.fundamental(L), us = t.mk === 'us', v = (x, u) => (x == null ? 'n/a' : F1.format(x) + u), T = f.mc / (us ? DATA.usd : 1) / 1e12;
    return `<div class="te-a">${t.j === 'grup' ? '' : `<div><small>Market cap</small><b>${us ? 'US$' : ''}${(T >= 100 ? F0 : F1).format(T)} T</b></div>`}<div><small>Median PER</small><b>${v(f.pe, 'x')}</b></div><div><small>Median PBV</small><b>${v(f.pb, 'x')}</b></div><div><small>Median yield</small><b>${v(f.div, '%')}</b></div></div>`;
  }
  function anggota(t) {
    const L = ang(t); if (!L.length) return '<p class="keterangan">Data emitennya belum termuat.</p>';
    const f = H.MASA[st.k][1], x = H.ringkas(L, st.k), l = L.slice().sort((a, b) => (f(b) ?? -1e9) - (f(a) ?? -1e9)), kurang = t.a.length - L.length;
    return `<div class="pf-h"><div><small>Rata-rata</small><b class="${kls(x.r)}">${x.r == null ? 'n/a' : pct(x.r)}</b></div><div><small>${IX[t.mk][1]}</small><b>${pct(acuan(t.mk))}</b></div><div><small>Naik</small><b>${x.naik} dari ${x.n}</b></div></div><div class="penuh" style="margin-top:.7rem">${l.map((s) => row(s, st.k === 'd' ? s.n : `${pct(f(s))} ${KATA[st.k]}`)).join('')}</div>${kurang ? `<p class="halus">${kurang} dari ${t.a.length} anggota tidak diperdagangkan atau datanya belum ada, tidak dihitung.</p>` : ''}`;
  }
  function grafik(t) {
    const e = $('#te-g', SB); if (!e) return; if (!J) { e.innerHTML = '<p class="keterangan">Riwayat bulanan belum bisa dimuat.</p><button class="tautan" data-act="temaulang">Coba lagi</button>'; return; }
    I = H.indeks(J, ang(t).map((s) => s.s), IX[t.mk][0]); if (!I) { e.innerHTML = ''; e.style.minHeight = '0'; return; }
    const { V, B } = I, a = [...V, ...B], lo = Math.min(1, ...a), hi = Math.max(1, ...a), W = 1000, T = 200, p = (hi - lo) * .06 || .1, x = (i) => ((i / (V.length - 1)) * W).toFixed(1), y = (v) => ((1 - (v - lo + p) / (hi - lo + 2 * p)) * T).toFixed(1), jalur = (l) => l.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(''), K = COMPAREH.kisi((lo - 1) * 100, (hi - 1) * 100), nm = IX[t.mk][1], n = V.length - 1;
    e.innerHTML = `<h2>Return ${n >= 60 ? '5 tahun' : `${n} bulan`}</h2><div class="pf-h" id="te-h"></div><div class="cp-w" id="te-w"><div class="cp-v"><svg viewBox="0 0 ${W} ${T}" preserveAspectRatio="none" role="img" aria-label="Return sejak ${bln(I.b0)}: ${t.n} ${pct((V.at(-1) - 1) * 100)}, ${nm} ${pct((B.at(-1) - 1) * 100)}">${K.map((k) => `<path class="${k ? 'kisi' : 'nol'}" d="M0 ${y(1 + k / 100)}H${W}"/>`).join('')}<path style="stroke:var(--air)" d="${jalur(B)}"/><path style="stroke:var(--ink)" d="${jalur(V)}"/></svg>${K.map((k) => `<span class="cp-y" style="top:${((y(1 + k / 100) / T) * 100).toFixed(2)}%">${k ? pct(k, 0) : '0%'}</span>`).join('')}<i class="cp-s" id="te-s" hidden></i></div><div class="cp-x"><span>${bln(I.b0)}</span><span>${bln(J.e)}</span></div></div>
    <p class="halus">Bobot sama tiap bulan, tanpa fee dan dividen. ${I.mula < I.n ? `Mulai dengan ${I.mula} saham, kini ${I.n}. ` : ''}Anggotanya dipilih hari ini, jadi return masa lalunya cenderung terlalu bagus.</p>`; baca(-1);
  }
  function baca(i) {
    const e = $('#te-h', SB); if (!e || !I) return; const t = H.KODE[e.closest('[data-tema]').dataset.tema], n = I.V.length - 1, k = i < 0 ? n : i, g = $('#te-s', SB);
    e.innerHTML = `<div><small><i class="kotakwarna" style="--w:var(--ink)"></i>${t.j === 'grup' ? 'Grup' : 'Tema'}</small><b class="${kls((I.V[k] - 1) * 100)}">${pct((I.V[k] - 1) * 100)}</b></div><div><small><i class="kotakwarna" style="--w:var(--air)"></i>${IX[t.mk][1]}</small><b>${pct((I.B[k] - 1) * 100)}</b></div><div><small>s.d.</small><b>${bln(I.b0 + k)}</b></div>`;
    g.hidden = i < 0; if (i >= 0) g.style.left = `${(i / n) * 100}%`;
  }
  const sentuh = (e) => { const w = e.target.closest?.('#te-w'); if (!w || !I) return; const r = $('.cp-v', w).getBoundingClientRect(), n = I.V.length - 1; baca(Math.max(0, Math.min(n, Math.round(((e.clientX - r.left) / r.width) * n)))); }, lepas = () => { const g = $('#te-s', SB); if (g && !g.hidden) baca(-1); };
  SB.addEventListener('pointerdown', sentuh); SB.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) sentuh(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) SB.addEventListener(k, lepas);
  function buka(id) {
    const t = H.KODE[id]; if (!t) return; const n = ++no; I = null;
    openSheet(`<h2>${t.n}</h2><p class="keterangan">${t.k}.</p><div data-tema="${id}"><div style="margin:.7rem 0">${masa()}</div><div data-cwdari><div id="te-m">${anggota(t)}</div>${ang(t).length > 1 ? DINDING.pintu(t.n) : ''}</div><div id="te-f">${angka(t, ang(t))}</div><div id="te-g" style="min-height:22rem"></div><button class="pil lebar" data-tesusun="${id}" style="margin-top:1rem">Backtest di Portfolio Builder</button></div>`, { label: t.n, ulang: () => buka(id) });
    ambil().then(() => { if (n !== no || !$(`[data-tema="${id}"]`, SB)) return; grafik(t); $('#te-m', SB).innerHTML = anggota(t); });
  }
  // Data baru atau emiten yang datang belakangan: isi yang sedang terbuka dihitung ulang, gulirnya tetap
  function segar() { const x = $('[data-tema]', SB), y = SB.scrollTop; if (x) { const t = H.KODE[x.dataset.tema]; $('#te-m', SB).innerHTML = anggota(t); $('#te-f', SB).innerHTML = angka(t, ang(t)); if (J) grafik(t); } else if ($('#te-i', SB)) isiL(); else return; SB.scrollTop = y; }
  const chip = (s) => { const l = H.milik(s.s).filter((t) => t.mk === s.mk && ang(t).length >= H.MIN); return l.length ? `<h2>Tema dan grup</h2><div class="pilihan">${l.map((t) => `<button class="keping" data-te="${t.id}">${t.n}</button>`).join('')}</div>` : ''; };

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset, g = b.parentNode?.dataset?.seg;
    if (d.te) return buka(d.te); if (d.tesusun) { buzz(5); return RAKIT.susun(H.KODE[d.tesusun].a); }
    if (g === 'tej') { st.j = d.v; buzz(4); isiL(); }
    else if (g === 'tek') { st.k = d.v; buzz(4); const x = $('[data-tema]', SB), ulang = () => { if (!x) isiL(); else $('#te-m', SB).innerHTML = anggota(H.KODE[x.dataset.tema]); }; ulang(); }
  });
  Object.assign(ACT, { tema: () => layar(), temaulang: () => { const x = $('[data-tema]', SB); if (x) ambil().then(() => grafik(H.KODE[x.dataset.tema])); } });
  return { layar, buka, chip, segar };
})();
