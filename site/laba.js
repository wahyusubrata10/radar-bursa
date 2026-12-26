/* Layar Earnings: kinerja laba semua emiten dalam satu tempat. data/laba.json diminta hanya saat layar ini dibuka dan sama untuk semua orang. Hitungannya di laba-hitung.js */
'use strict';
const LABA = (() => {
  const H = LABAH; let D = null, at = 0, sedang = null, gagal = false, st = { mk: 'id', d: 't', j: 'tumbuh', v: 'emiten', sek: '' }, n = 30;
  const muat = () => { if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false; return (sedang = kecil('laba', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) { gagal = !D; return; } at = t; D = Object.fromEntries(Object.entries(j.d).filter(([, b]) => H.utuh(b))); })); };
  const uang = (v) => { const a = Math.abs(v), [b, u] = a >= 1e6 ? [1e6, 'T'] : a >= 1e3 ? [1e3, 'M'] : [1, 'jt'], x = a / b; return `${v < 0 ? '−' : ''}${(x >= 100 || Number.isInteger(x) ? F0 : F1).format(x)} ${u}`; };
  const kuartal = (t) => `Q${Math.ceil(+t.slice(5, 7) / 3)} ${t.slice(0, 4)}`, bln = (t) => new Date(t + 'T00:00:00Z').toLocaleDateString('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }), nama = (t) => (st.d === 'q' ? kuartal(t) : bln(t));
  const persenG = (x) => (x.st === 'balik' ? '<span class="naik">Laba</span>' : x.g == null ? '<span class="diam">–</span>' : x.n < 0 ? '<span class="turun">Rugi</span>' : `<span class="${kls(x.g)}">${x.g > 999 ? '>999%' : pct(x.g, Math.abs(x.g) >= 100 ? 0 : 1)}</span>`), rev = (v) => `<span class="${kls(v)}">${v == null ? '–' : v > 999 ? '>999%' : pct(v, Math.abs(v) >= 100 ? 0 : 1)}</span>`;
  const daftar = () => H.baris(D, [...DATA.stocks, ...LAIN.semua().filter((s) => BY[s.s] === s)], st.mk, st.d), milik = () => new Set([...pegangRiil().map((x) => x.s), ...W.pos.map((x) => x.s), ...watch]);
  const barisE = (x, p) => `<button class="tb" data-lbs="${x.s.s}"><span><b>${x.s.s}</b><small>${x.t !== p ? nama(x.t) : esc(x.s.n)}</small></span><span class="${x.n < 0 ? 'turun' : ''}">${uang(x.n)}</span>${persenG(x)}${rev(x.gr)}<span>${x.nm == null || Math.abs(x.nm) > 999 ? '–' : `${x.nm < 0 ? '−' : ''}${F0.format(Math.abs(x.nm))}%`}</span></button>`;
  const barisS = (x) => `<button class="er-s" data-lbk="${esc(x.n)}"><span><b>${esc(x.n)}</b><small>${x.jml} emiten</small></span><i aria-hidden="true"><u style="width:${x.pn.toFixed(1)}%"></u></i><span class="k"><b>${F0.format(x.pn)}%</b><small>${x.med == null ? '' : `Median ${pct(x.med, 0)}`}</small></span></button>`;
  function isi() {
    const e = $('#er-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Data laporan belum bisa dimuat.</p><button class="tautan" data-act="lbulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat laporan</p>'; return; }
    const semua = daftar(), l0 = st.sek ? semua.filter((x) => x.s.sec === st.sek) : semua, r = H.ringkas(l0), p = H.periode(semua), J = Object.entries(H.JENIS).filter(([k]) => k !== 'milik' || l0.some((x) => milik().has(x.s.s))); if (!J.some(([k]) => k === st.j)) st.j = 'tumbuh';
    const l = H.pilih(l0, st.j, st.mk, st.d, milik()), min = H.DASAR[st.mk] * (st.d === 'q' ? 1 : 4), mata = st.mk === 'us' ? 'US$' : 'Rp', w = (v) => ((v / (r.n || 1)) * 100).toFixed(2) + '%';
    e.innerHTML = `<p class="keterangan">${p ? `${st.d === 'q' ? `${kuartal(p)} terhadap ${kuartal(`${+p.slice(0, 4) - 1}${p.slice(4)}`)}` : `12 bulan sampai ${bln(p)} terhadap tahun buku sebelumnya`}, ${r.n} emiten${st.sek ? ` ${esc(st.sek)}` : ''}.` : 'Belum ada laporan.'}</p>
    ${st.sek ? `<button class="keping lepas" data-lbk="" style="margin-top:.5rem">${esc(st.sek)}${ICON.x}</button>` : ''}
    <div class="er-r"><div class="er-a"><span><small>Total laba</small><b>${mata}${uang(r.total)}</b></span><span><small>Growth total</small><b class="${kls(r.g)}">${r.g == null ? '–' : pct(r.g)}</b></span><span><small>Median growth</small><b class="${kls(r.med)}">${r.med == null ? '–' : pct(r.med)}</b></span></div>
    <div class="er-b" role="img" aria-label="${r.naik} emiten labanya naik, ${r.turun} turun, ${r.rugi} rugi"><i class="a" style="width:${w(r.naik)}"></i><i class="b" style="width:${w(r.turun)}"></i><i class="c" style="width:${w(r.rugi)}"></i></div><div class="er-l"><span><i class="a"></i>Naik <b>${r.naik}</b></span><span><i class="b"></i>Turun <b>${r.turun}</b></span><span><i class="c"></i>Rugi <b>${r.rugi}</b></span></div></div>
    ${st.sek ? '' : seg('lbv', [['emiten', 'Emiten'], ['sektor', 'Sektor']], st.v)}
    ${!st.sek && st.v === 'sektor' ? `<p class="keterangan kecil er-c">Porsi emiten yang labanya naik. Ketuk untuk melihat emitennya.</p><div class="penuh">${H.sektor(semua).map(barisS).join('')}</div>`
      : `<div class="geser er-j">${J.map(([k, x]) => `<button class="keping" data-lbj="${k}" aria-pressed="${st.j === k}">${x[0]}</button>`).join('')}</div>${H.JENIS[st.j][1] ? `<p class="keterangan kecil er-c">${H.JENIS[st.j][1].replace('%', mata + uang(min))}.</p>` : ''}
      ${l.length ? `<div class="tabel er-t"><div class="jd"><b>Emiten</b><b>Laba bersih</b><b>Growth laba</b><b>Growth revenue</b><b>Net margin</b></div>${l.slice(0, n).map((x) => barisE(x, p)).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="lblagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi dari ${l.length}</button>` : ''}` : '<p class="keterangan" style="margin-top:.8rem">Tidak ada emiten yang cocok.</p>'}`}
    <p class="halus">T triliun, M miliar, jt juta. ${st.mk === 'us' ? 'Laba menurut standar akuntansi laporan.' : 'Laporan dalam dolar dikonversi dengan kurs sekarang.'} Sumber: Yahoo Finance, sebagian emiten tidak punya kuartal pembanding.</p>`;
    { const g = $('.er-j', e), b = g && $('[aria-pressed=true]', g); if (b) g.scrollLeft = Math.max(0, b.offsetLeft - 80); }
  }
  function layar(o) {
    if (o) { st = { ...st, ...o }; n = 30; } openSheet(`<h2>Earnings</h2><div class="er-p">${DATA.us ? seg('lbmk', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk) : ''}${seg('lbd', [['q', 'Kuartal YoY'], ['t', '12 bulan']], st.d)}</div><div id="er-i"></div>`, { label: 'Earnings', ulang: () => layar() }); isi(); if (!D || at !== DATA.at) muat().then(isi);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !$('#er-i', SB)) return; const g = b.parentNode?.dataset?.seg, d = b.dataset, ganti = (o) => { Object.assign(st, o); n = 30; buzz(4); isi(); };
    if (g === 'lbmk') ganti({ mk: d.v, sek: '' }); else if (g === 'lbd') ganti({ d: d.v }); else if (g === 'lbv') { ganti({ v: d.v }); $(`[data-seg=lbv] [data-v=${d.v}]`, SB)?.focus({ preventScroll: true }); } else if (d.lbj) { ganti({ j: d.lbj }); $(`[data-lbj=${d.lbj}]`, SB)?.focus({ preventScroll: true }); } else if (d.lbk != null) ganti({ sek: d.lbk, v: d.lbk ? 'emiten' : 'sektor' }); else if (d.lbs) { BAG[d.lbs] = 'keuangan'; BAG._ = { k: 'keuangan', at: Date.now() }; openStock(d.lbs); }
  });
  Object.assign(ACT, { earnings: () => layar(), lbulang: () => { isi(); muat().then(isi); }, lblagi: () => { n += 30; isi(); }, lbsektor: (b) => layar({ mk: b.dataset.mk, sek: b.dataset.k, v: 'emiten' }) });
  return { layar };
})();
