/* Technical scan: 25 kejadian teknikal semua emiten, digabung sesuka hati, dan rekam jejaknya. Dihitung di pipeline/scan.cjs; rumusnya di scan-hitung.js */
'use strict';
const SCAN = (() => {
  const H = SCANH; let D = null, HARI = {}, RK = {}, at = 0, sedang = null, gagal = false, n = 30, st = { mk: 'id', bag: 'sinyal', h: 1, p: [], u: 'val' };
  const pasang = () => { if (D) for (const s of [...DATA.stocks, ...LAIN.semua()]) if (D[s.s]) s.scn = D[s.s]; };
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('scan', 1, (x) => x.d && typeof x.d === 'object' && x.hari && ['id', 'us'].every((m) => Array.isArray(x.hari[m]) && x.hari[m].every(Number.isInteger))).then((j) => { sedang = null; if (!j) { gagal = !D; return; } at = t; HARI = j.hari; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1])).map(([k, x]) => [k, H.peta(x)])); RK = Object.fromEntries(Object.entries(j.rk || {}).filter((x) => x[1] && x[1].dari > 0 && x[1].d && Object.entries(x[1].d).every(([k, v]) => Object.hasOwn(H.JENIS, k) && v && [v.n, v.beda, v.setara, v.kena, v.acak, v.cap].every(Number.isFinite)))); pasang(); if (ui.q.trim()) listStocks(); if (cur && $('#scan-s', SB)) $('#scan-s', SB).innerHTML = bagian(cur); if (isOpen) isi(); }));
  }
  const punya = (s) => (D && !s.old && D[s.s]) || null, hari = (mk, i) => { const t = HARI[mk]?.[i]; return t ? new Date(t * 864e5).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : ''; };
  const nada = (k) => (H.JENIS[k][2] > 0 ? 'naik' : H.JENIS[k][2] < 0 ? 'turun' : 'diam'), nm = (k) => H.JENIS[k][1], p1 = (v) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${F1.format(Math.abs(v))}`, tahun = (mk) => new Date(RK[mk].dari * 864e5).getUTCFullYear();
  const panah = (k) => `<svg class="sc-a ${nada(k)}" viewBox="0 0 12 12" aria-hidden="true"><path d="${H.JENIS[k][2] > 0 ? 'M6 2l5 8H1z' : H.JENIS[k][2] < 0 ? 'M6 10L1 2h10z' : 'M2 4.5h8v3H2z'}"/></svg>`, arahT = (k) => (H.JENIS[k][2] > 0 ? 'bullish' : H.JENIS[k][2] < 0 ? 'bearish' : 'netral');
  const catatan = (mk, k) => { const x = RK[mk]?.d[k]; return x ? `${num(x.n)} kejadian sejak ${tahun(mk)}. Return 10 hari ${p1(x.beda)} poin vs saham lain dan ${p1(x.setara)} poin vs saham dengan tren serupa, ${x.cap ? 'signifikan' : 'tidak signifikan'}.` : ''; };

  /* ---------- halaman saham, tab Grafik ---------- */
  function bagian(s) {
    const x = punya(s); if (!x) return ''; const l = H.KUNCI.filter((k) => k in x).sort((a, b) => x[a] - x[b]);
    const b = l.map((k) => `<button class="sinyal sc-b" data-scs="${k}">${panah(k)}<span><b>${nm(k)}</b><small>${H.JENIS[k][4]}</small></span><em>${hari(s.mk, x[k])}</em></button>`); return `<h2>Technical scan, 5 hari terakhir</h2>${b.slice(0, 4).join('')}${b.length > 4 ? `<div id="sc-sisa" hidden>${b.slice(4).join('')}</div><button class="tautan" data-act="scansisa">${b.length - 4} sinyal lagi</button>` : ''}`;
  }
  const wadah = (s) => `<div id="scan-s">${bagian(s)}</div>`;

  /* ---------- lembar ---------- */
  const kena = (x) => Object.keys(x).filter((k) => x[k] < st.h); // sinyal dalam rentang hari yang dipilih
  const calon = () => { const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) if (s.mk === st.mk && !m.has(s.s) && BY[s.s] === s && punya(s)) { const k = kena(punya(s)); if (k.length) m.set(s.s, { s, k, j: H.jumlah(k) }); } return [...m.values()]; };
  const cocok = (l) => l.filter(({ k }) => st.p.every((p) => k.includes(p))).sort((a, b) => (st.u === 'naik' ? b.j.bersih - a.j.bersih : st.u === 'turun' ? a.j.bersih - b.j.bersih : 0) || (b.s.val || 0) - (a.s.val || 0));
  const hitung = (l) => { const c = {}; for (const { k } of l) for (const x of k) c[x] = (c[x] || 0) + 1; return c; };
  function sinyal(S) {
    const c = hitung(S), grup = [...new Set(H.DAFTAR.map((x) => x[3]))];
    return grup.map((g) => `<h2>${g}</h2>${H.DAFTAR.filter((x) => x[3] === g).map(([k, t, , , q]) => `<button class="sinyal sc-b" data-scp="${k}" aria-label="${t}, ${arahT(k)}, ${c[k] || 0} saham" ${c[k] ? '' : 'disabled'}>${panah(k)}<span><b>${t}</b><small>${q}</small></span><strong>${c[k] || 0}</strong></button>`).join('')}`).join('');
  }
  function saham(S) {
    const l = cocok(S), c = hitung(l), lain = H.KUNCI.filter((k) => c[k] && !st.p.includes(k) && c[k] < l.length).sort((a, b) => c[b] - c[a]);
    const satu = st.p.length === 1 ? st.p[0] : null;
    return `${st.p.length ? `<div class="sc-p">${st.p.map((k) => `<button class="keping lepas" data-scx="${k}" aria-label="Hapus ${nm(k)}">${nm(k)}${ICON.x}</button>`).join('')}</div>` : ''}${lain.length && st.p.length < 4 ? `<div class="geser er-j" aria-label="Gabungkan sinyal">${lain.map((k) => `<button class="keping" data-sct="${k}">+ ${nm(k)}, ${c[k]}</button>`).join('')}</div>` : ''}${satu ? `<p class="keterangan kecil" style="margin-top:.7rem">${H.JENIS[satu][4]}. ${catatan(st.mk, satu)}</p>` : ''}
    <div class="sc-u"><b>${F0.format(l.length)} saham</b>${seg('scurut', [['val', 'Transaksi'], ['naik', 'Bullish'], ['turun', 'Bearish']], st.u)}</div>${st.u === 'val' ? '' : '<p class="keterangan kecil" style="margin-top:.5rem">Urut selisih sinyal bullish dan bearish. Jumlah sinyal bukan ukuran peluang.</p>'}
    ${l.length ? `<div class="pl-d sc-d">${l.slice(0, n).map(({ s, k, j }) => `<button data-scc="${s.s}">${sp(s.sp)}<span><b>${s.s}<i class="${j.bersih > 0 ? 'naik' : j.bersih < 0 ? 'turun' : 'diam'}">${j.naik} bullish, ${j.turun} bearish</i></b><small>${H.KUNCI.filter((x) => k.includes(x) && !st.p.includes(x)).map(nm).join(', ') || nm(k[0])}</small></span><em>${num(s.p)}<small class="${kls(s.d)}">${pct(s.d)}</small></em></button>`).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="scanlagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}` : `<p class="keterangan" style="margin-top:.8rem">Tidak ada saham dengan semua sinyal ini. Perpanjang rentang hari atau hapus satu sinyal.</p>`}`;
  }
  function tabel() {
    const r = RK[st.mk]; if (!r) return '<p class="keterangan" style="margin-top:.8rem">Rekam jejak belum tersedia.</p>'; const l = Object.entries(r.d).sort((a, b) => b[1].beda - a[1].beda), baik = l.filter(([k, x]) => x.cap && x.cap * (H.JENIS[k][2] || 1) > 0), buruk = l.filter(([k, x]) => x.cap && x.cap * (H.JENIS[k][2] || 1) < 0), nk = (z) => z.map(([k, x]) => `${nm(k)} (${p1(x.beda)} poin)`).join(', ');
    return `<p class="keterangan">${baik.length ? `Unggul juga atas saham dengan tren serupa: ${nk(baik)}.` : 'Belum ada sinyal yang terbukti unggul atas saham lain dengan tren serupa.'}${buruk.length ? ` Berlawanan dengan arahnya: ${nk(buruk)}.` : ''} Belum dipotong biaya transaksi.</p><div class="tabel er-t pl-t"><div class="jd"><b>${num(r.n)} kejadian</b><b>Sesuai arah</b><b>vs saham lain</b></div>${l.map(([k, x]) => `<div class="tb"><span><b>${nm(k)}</b><small>${num(x.n)} kali, ${arahT(k)}</small></span><span>${x.kena}%<small>acak ${x.acak}%</small></span><span class="${x.cap ? kls(x.beda) : ''}">${p1(x.beda)}<small>${x.cap ? 'signifikan' : 'tidak signifikan'}</small></span></div>`).join('')}</div><p class="halus">Return 10 hari dari close hari sinyal, termasuk dividen, sejak ${tahun(st.mk)}, dari ${r.saham} emiten yang masih tercatat sekarang. Sesuai arah: naik untuk bullish dan netral, turun untuk bearish. Acak: persentase saham lain di hari yang sama. Kolom terakhir dalam poin persen; untuk bearish, minus berarti sesuai arah. Signifikan: juga unggul atas 10 saham dengan tren paling mirip.</p>`;
  }
  function isi() {
    const e = $('#sc-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Technical scan belum bisa dimuat.</p><button class="tautan" data-act="scanulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat technical scan</p>'; return; }
    const y = $('.er-j', e)?.scrollLeft || 0, r = st.bag === 'rekam'; $('#sc-h', SB).hidden = r;
    const k = $('#sc-k', SB); k.textContent = r ? '' : `Candle selesai sampai ${hari(st.mk, 0)}.`; k.hidden = r; e.innerHTML = r ? tabel() : st.bag === 'saham' ? saham(calon()) : sinyal(calon()); const g = $('.er-j', e); if (g) g.scrollLeft = y;
  }
  const muatIsi = () => { isi(); if (!D || at !== DATA.at) muat().then(isi); };
  function layar(o = {}, tetap) { st = { ...st, ...o }; if (!tetap) n = 30; openSheet(`<h2>Technical scan</h2>${DATA.us ? `<div class="er-p">${seg('scpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<div class="er-p">${seg('scbag', [['sinyal', 'Sinyal'], ['saham', 'Saham'], ['rekam', 'Rekam jejak']], st.bag)}</div><div class="er-p" id="sc-h">${seg('schari', [[1, '1 hari'], [3, '3 hari'], [5, '5 hari']], st.h)}</div><p class="keterangan kecil" id="sc-k"></p><div id="sc-i"></div>`, { label: 'Technical scan', ulang: () => layar({}, true) }); muatIsi(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen) return; const d = b.dataset; if (d.scs && cur) { buzz(4); return layar({ mk: cur.mk, bag: 'saham', h: 5, p: [d.scs], u: 'val' }); } if (!$('#sc-i', SB)) return;
    const s = b.parentNode?.dataset?.seg, ganti = (o, q) => { Object.assign(st, o); n = 30; buzz(4); isi(); if (q) $(q, SB)?.focus({ preventScroll: true }); }, keSaham = (p) => { setSeg($('[data-seg=scbag]', SB), 'saham'); ganti({ bag: 'saham', p }); SB.scrollTop = 0; $('[data-scx]', SB)?.focus({ preventScroll: true }); };
    if (s === 'scpas') ganti({ mk: d.v }); else if (s === 'scbag') ganti({ bag: d.v, p: d.v === 'saham' ? st.p : [] }); else if (s === 'schari') ganti({ h: +d.v }); else if (s === 'scurut') ganti({ u: d.v }, `[data-seg=scurut] [data-v=${d.v}]`);
    else if (d.scp) keSaham([d.scp]); else if (d.sct) ganti({ p: [...st.p, d.sct] }, `[data-scx="${d.sct}"]`); else if (d.scx) ganti({ p: st.p.filter((k) => k !== d.scx) }, '[data-scx],[data-sct]');
    else if (d.scc) { SEBELAH.isi(cocok(calon()).map((x) => x.s.s), d.scc); BAG[d.scc] = 'grafik'; BAG._ = null; openStock(d.scc); }
  });
  Object.assign(ACT, { scan: () => layar({ bag: 'sinyal', p: [], ...(cur ? { mk: cur.mk } : {}) }), scanulang: () => { isi(); muat().then(isi); }, scansisa: () => { const e = $('#sc-sisa', SB); if (!e) return; e.hidden = false; $('[data-act=scansisa]', SB)?.remove(); $('button', e)?.focus({ preventScroll: true }); }, scanlagi: () => { const a = n; n += 30; isi(); $$('[data-scc]', SB)[a]?.focus({ preventScroll: true }); } });
  return { siap: () => !!D, muat, pasang, punya, wadah, layar };
})();
