/* Setup swing 1 sampai 4 minggu di Screener: Smart Money Concepts, VWAP 20, EMA, RSI, SuperTrend, volume spike, dan batas likuiditas. Dihitung di pipeline/swing.cjs; rumusnya di swing-hitung.js */
'use strict';
const SWING = (() => {
  const H = SWINGH, UTUH = (x) => x.d && typeof x.d === 'object' && x.vs && typeof x.vs === 'object', BATAS = [[0, 'Semua'], [1e9, 'Rp1 M'], [5e9, 'Rp5 M'], [1e10, 'Rp10 M'], [5e10, 'Rp50 M']], PENDEK = { fvg: 'FVG', vol: 'Vol spike' }, GRUP = { smc: 'Smart Money Concepts', tren: 'Tren dan momentum', vol: 'Volume' };
  let D = null, VS = {}, VT = {}, RK = {}, at = 0, sedang = null, gagal = false, coba = [0, 0]; const simpan0 = store.get('swing', null) || {}, st = { p: (Array.isArray(simpan0.p) ? simpan0.p : []).filter((k) => H.JENIS[k]), m: BATAS.some((x) => x[0] === simpan0.m) ? simpan0.m : 5e9 };
  const simpan = () => store.set('swing', { p: st.p, m: st.m }), angka = (l) => Array.isArray(l) && l.every(Number.isFinite), utuhR = (r) => r && r.dari > 0 && r.d && Object.values(r.d).every((x) => Array.isArray(x) && x.length === 4 && x.slice(1).every((y) => angka(y) && y.length === 4));
  // Berkas yang ditolak tidak diminta lagi untuk data yang sama selama 30 detik; tanpa jeda ini panel dan muat() saling memanggil
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; if (coba[0] === t && Date.now() - coba[1] < 3e4) return Promise.resolve(); coba = [t, Date.now()]; gagal = false;
    return (sedang = kecil('swing', 1, UTUH).then((j) => { sedang = null; if (!j) { gagal = !D; panel(); return; } at = t; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1])).map(([k, l]) => [k, Object.fromEntries(l.map(([n, u, ...v]) => [H.KUNCI[n], [u, ...v]]))])); VT = j.vt || {}; VS = Object.fromEntries(Object.entries(j.vs).filter((x) => angka(x[1]) && x[1].length === 4)); for (const [k, [r, p]] of Object.entries(VS)) if (p >= H.NAIK) (D[k] ||= {}).vol = [0, r, p, VS[k][3]]; RK = Object.fromEntries(Object.entries(j.rk || {}).filter((x) => utuhR(x[1]))); if ($('#cnt') && !ui.q.trim()) listStocks(); const e = $('#sw-s', SB); if (e && cur) e.innerHTML = isiSaham(cur); home(); }));
  }
  const punya = (s) => (D && !s.old && D[s.s]) || null, spike = (s) => (s && !s.old && VS[s.s]) || null, sendiri = () => st.p.length > 0, aktif = () => sendiri() || EDGE.aktif();
  // Batas likuiditas berlaku untuk seluruh daftar Indonesia. Saham AS semuanya likuid, dan nilai transaksinya tidak setara
  const cair = (s) => s.mk !== 'id' || !st.m || s.val >= st.m, lolos = (s) => cair(s) && EDGE.lolos(s) && st.p.every((k) => punya(s)?.[k]);
  // Emiten di luar daftar utama ikut dicari begitu ada preset yang dipilih
  const semesta = () => { if (!aktif()) return DATA.stocks; const ada = new Set(DATA.stocks.map((s) => s.s)); return [...DATA.stocks, ...LAIN.semua().filter((s) => !ada.has(s.s))]; };
  const nm = (k) => PENDEK[k] || H.JENIS[k][1], kapan = (u) => (u ? `${u} hari lalu` : 'hari ini'), hrg = (x) => (x >= 1000 ? F0.format(x) : num(x));
  const nilai = (k, x) => (k === 'fvg' || k === 'ob' ? `${nm(k)} ${x[1] === x[2] ? hrg(x[1]) : `${hrg(x[1])}–${hrg(x[2])}`}` : k === 'vol' ? `RVOL ${F1.format(x[1])}x, harga ${pct(x[2])}${x[3] ? ', masih berjalan' : ''}` : k === 'rsi' ? `RSI ${F0.format(x[1])}` : `${nm(k)} ${hrg(x[1])}`);
  const ket = (s) => { const x = punya(s); return [sendiri() && x ? st.p.map((k) => `${nilai(k, x[k])}, ${kapan(x[k][0])}`).join('. ') : '', EDGE.ket(s)].filter(Boolean).join('. ') || null; };

  /* ---------- panel di Screener ---------- */
  const kunci = (p) => { const l = H.KUNCI.filter((k) => p.includes(k)); return l.length < 3 ? l.join('+') : ''; }, rekam = (p) => RK[ui.mk]?.d[kunci(p)] || null, poin = (v) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${F1.format(Math.abs(v))}`;
  const kalimat = () => {
    if (!sendiri()) return EDGE.kalimat(); if (EDGE.aktif()) return 'Rekam jejak gabungan ini belum tersedia.'; const r = rekam(st.p), q = st.p.length === 1 ? H.JENIS[st.p[0]][3] + '. ' : ''; if (st.p.length > 2) return `${q}Rekam jejak tersedia untuk satu atau dua preset.`; if (!r) return `${q}Sampel terlalu sedikit untuk rekam jejak.`;
    const [n, , b] = r; return `${q}Win rate 10 hari ${b[1]}%, saham lain ${b[2]}%, dari ${F0.format(n)} kejadian. ${b[3] > 0 ? 'Signifikan unggul.' : b[3] < 0 ? 'Signifikan lebih buruk.' : 'Belum terbukti unggul.'}`;
  };
  function panel() {
    const e = $('#sw'); if (!e) return; if (!D && !gagal) muat(); if (D && at !== DATA.at) muat(); const id = ui.mk === 'id', l = [...new Map([...DATA.stocks, ...LAIN.semua()].map((s) => [s.s, s])).values()].filter((s) => s.mk === ui.mk && cair(s)), n = (k) => l.filter((s) => EDGE.lolos(s) && punya(s)).filter((s) => [...new Set([...st.p, k])].every((q) => punya(s)[q])).length;
    const fokus = document.activeElement?.dataset?.swp;
    e.innerHTML = `<div class="sw-j"><h2>Setup swing 1–4 minggu</h2>${id ? EDGE.pilihLik('sw-m') : ''}</div>
    ${gagal ? '<p class="keterangan kecil">Setup swing belum bisa dimuat. <button class="tautan" data-act="swulang">Coba lagi</button></p>' : `<div class="sw-g" role="group" aria-label="Preset setup">${H.KUNCI.map((k) => { const v = D ? n(k) : null, on = st.p.includes(k); return `<button data-swp="${k}" aria-pressed="${on}" aria-label="${H.JENIS[k][1]}, ${v ?? 0} saham" ${D && !v && !on ? 'disabled' : ''}><b>${v ?? '–'}</b>${nm(k)}</button>`; }).join('')}${id ? EDGE.kisi(l.filter((s) => st.p.every((k) => punya(s)?.[k]))) : ''}</div>`}${id ? EDGE.saring(semesta().filter((s) => s.mk === 'id' && cair(s) && st.p.every((k) => punya(s)?.[k]))) : ''}
    ${aktif() ? `<p class="keterangan kecil sw-r">${kalimat()}</p><div class="sw-k"><button class="tautan" data-act="${sendiri() ? 'swrekam' : 'edrekam'}">Rekam jejak</button><button class="tautan" data-act="cwini" data-di="#lst" data-n="${[...st.p.map(nm), ...(EDGE.aktif() ? EDGE.preset() : [])].join(' + ')}">Chart Wall</button><button class="tautan" data-act="swhapus">Reset</button></div>` : ''}`;
    if (fokus) $(`[data-swp="${fokus}"]`, e)?.focus({ preventScroll: true });
  }
  const kosong = () => `<div class="kosong"><b>Tidak ada saham</b>${aktif() ? 'Belum ada yang memenuhi semua preset. Kurangi preset atau turunkan batas transaksi.' : 'Turunkan batas transaksi harian.'}</div>`;

  /* ---------- rekam jejak ---------- */
  function lembar() {
    const r = RK[ui.mk]; if (!r) return openSheet('<h2>Rekam jejak setup swing</h2><p class="keterangan">Rekam jejak belum tersedia.</p>', { label: 'Rekam jejak setup swing', ulang: lembar }); const ini = kunci(st.p), urut = (a, b) => b[1][2][0] - a[1][2][0], E = Object.entries(r.d), br = ([k, x]) => `<tr${k === ini ? ' class="kini" aria-current="true"' : ''}><th scope="row">${k.split('+').map(nm).join(' + ')}<small>${F0.format(x[0])} kejadian</small></th>${x.slice(1).map((y) => `<td class="${y[3] ? kls(y[0]) : ''}">${poin(y[0])}<small>${y[1]} / ${y[2]}%</small></td>`).join('')}</tr>`, tabel = (l) => `<table class="sw-t"><thead><tr><th scope="col">Preset</th><th scope="col">5 hari</th><th scope="col">10 hari</th><th scope="col">20 hari</th></tr></thead><tbody>${l.map(br).join('')}</tbody></table>`, ada = E.filter(([, x]) => x.slice(1).some((y) => y[3] > 0));
    openSheet(`<h2>Rekam jejak setup swing</h2><p class="keterangan">${ada.length ? `Terbukti unggul: ${ada.map(([k]) => k.split('+').map(nm).join(' + ')).join(', ')}.` : 'Belum ada preset yang terbukti unggul atas saham lain, sendiri maupun berdua. Pakai untuk menyaring kandidat, bukan sebagai sinyal beli.'}</p>${tabel(E.filter(([k]) => !k.includes('+')).sort(urut))}<h2 class="fg-h">Dua preset dalam 5 hari</h2>${tabel(E.filter(([k]) => k.includes('+')).sort(urut))}<p class="halus">Angka besar: return dikurangi rata-rata saham lain di hari yang sama, dalam poin persen. Angka kecil: win rate preset / win rate saham lain. ${r.saham} saham inti ${ui.mk === 'id' ? 'BEI' : 'AS'} yang masih tercatat, dihitung dari hari setup muncul sejak ${new Date(r.dari * 864e5).getUTCFullYear()}, termasuk dividen, belum dipotong fee. Daftar di atas juga memuat saham di luar itu dan setup sampai 4 hari lalu.</p>`, { label: 'Rekam jejak setup swing', ulang: lembar });
  }

  /* ---------- halaman saham ---------- */
  const isiSaham = (s) => { const x = punya(s); if (!x) return ''; const l = H.KUNCI.filter((k) => x[k]).sort((a, b) => x[a][0] - x[b][0]); return `<h2>Setup swing aktif</h2><div class="sw-l">${l.map((k) => `<div><span><b>${H.JENIS[k][1]}</b><small>${H.JENIS[k][3]}</small></span><em>${nilai(k, x[k]).replace(new RegExp(`^${nm(k)} `), '')}<small>${kapan(x[k][0])}</small></em></div>`).join('')}</div><button class="tautan" data-act="swchart">Zona di chart</button>`; };
  const wadah = (s) => `<div id="sw-s">${isiSaham(s)}</div>`;

  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-swp]'); if (!b) return; const k = b.dataset.swp; st.p = st.p.includes(k) ? st.p.filter((x) => x !== k) : [...st.p, k]; simpan(); buzz(5); listStocks(); });
  const atur = (v) => { if (BATAS.some((x) => x[0] === v)) { st.m = v; simpan(); } }, kosongkan = () => { st.p = []; simpan(); };
  const ulangi = () => { gagal = false; coba = [0, 0]; };
  Object.assign(ACT, { swulang: () => { ulangi(); panel(); }, swrekam: lembar, swchart: () => { if (!G || !cur) return; if (G.S.kosong) return toast('Data historis belum dimuat'); LP.smc = true; store.set('lapis', LP); SB.scrollTop = 0; if (!G.S.pan) besar(true); }, swhapus: () => { kosongkan(); EDGE.bersihkan(); listStocks(); } });
  return { muat, panel, lolos, semesta, ket, aktif, kosong, wadah, punya, spike, vt: (m) => VT[m] || '', bahan: () => ({ v: 1, vs: VS, vt: VT }), siap: () => !!D, gagal: () => gagal, ulangi, batas: () => st.m, BATAS, atur, kosongkan };
})();
