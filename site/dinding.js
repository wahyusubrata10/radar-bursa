/* Chart Wall: banyak grafik kecil sekaligus, masing-masing dengan indeks dari titik awal yang sama. Hitungannya di dinding-hitung.js.
   Datanya satu berkas per pasar, jadi daftar saham yang dilihat tidak keluar dari HP */
'use strict';
const DINDING = (() => {
  const H = DINDINGH, IX = { id: 'IHSG', us: 'S&P 500' }, BERKAS = { id: 'minggu', us: 'mingguus' }, BANYAK = 24, simpanan = store.get('dinding', null) || {};
  const st = { sumber: 'aktif', mk: 'id', masa: Object.hasOwn(H.MASA, simpanan.masa) ? simpanan.masa : 'y', urut: ['asal', 'naik', 'turun'].includes(simpanan.urut) ? simpanan.urut : 'asal', dari: null, n: BANYAK }, J = {}, sedang = {}, gagal = {};
  function muat(mk) { if (J[mk] && J[mk].untuk === DATA.at) return Promise.resolve(); if (sedang[mk]) return sedang[mk]; const at = DATA.at; gagal[mk] = false; return (sedang[mk] = kecil(BERKAS[mk], 1, H.utuh).then((j) => { sedang[mk] = null; if (!j) { gagal[mk] = !J[mk]; return; } J[mk] = { ...j, untuk: at }; })); }

  /* ---------- sumber daftar ---------- */
  const pantau = () => watch.filter((c) => BY[c]), pasar = (s) => s.mk === st.mk && !s.old, teratas = (f, l = DATA.stocks) => l.filter(pasar).sort((a, b) => f(b) - f(a)).slice(0, 60).map((s) => s.s), sektor = () => [...new Set(DATA.stocks.filter(pasar).map((s) => s.sec))].sort();
  const sumber = () => [...(st.dari ? [['dari', st.dari.n]] : []), ...(pantau().length > 1 ? [['pantau', 'Watchlist']] : []), ['aktif', 'Teraktif'], ['besar', 'Market cap'], ['skor', 'Skor'], ...sektor().map((s) => ['s:' + s, s])];
  function kode() { const k = st.sumber; if (k === 'dari' && st.dari) return st.dari.l; if (k === 'pantau') return pantau(); if (k === 'besar') return teratas((s) => s.f.mc || 0); if (k === 'skor') return teratas((s) => s.sc || 0); if (k.startsWith('s:')) return teratas((s) => s.f.mc || 0, DATA.stocks.filter((s) => s.sec === k.slice(2))); return teratas((s) => s.val || 0); }
  const campur = () => st.sumber === 'dari' || st.sumber === 'pantau'; // dua pasar bisa bercampur: pilihan pasar disembunyikan

  /* ---------- layar ---------- */
  function layar(dari) {
    if (dari) { st.dari = dari; st.sumber = 'dari'; st.n = BANYAK; } if (!DATA.us) st.mk = 'id'; if (!sumber().some((x) => x[0] === st.sumber)) st.sumber = 'aktif';
    openSheet(`<h2>Chart Wall</h2><div id="cw"></div>`, { label: 'Chart Wall', ulang: () => layar() }); isi(); lengkapi();
  }
  const pasarnya = () => [...new Set(kode().map((c) => BY[c] && BY[c].mk).filter(Boolean))];
  const lengkapi = () => { for (const mk of pasarnya()) if (!J[mk] || J[mk].untuk !== DATA.at) muat(mk).then(() => { if ($('#cw', SB)) kotak(); }); };
  function isi() {
    const e = $('#cw', SB); if (!e) return; const y = $('.cw-s', e)?.scrollLeft || 0;
    e.innerHTML = `${DATA.us ? `<div id="cw-mk" ${campur() ? 'hidden' : ''}>${seg('cwmk', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<div class="geser cw-s" role="group" aria-label="Daftar">${sumber().map(([k, t]) => `<button class="keping" data-cws="${esc(k)}" aria-pressed="${st.sumber === k}">${esc(t)}</button>`).join('')}</div>${seg('cwm', Object.entries(H.MASA).map(([k, x]) => [k, x[0]]), st.masa)}<div class="cw-r"><p id="cw-r"></p><button class="tautan" data-act="cwurut" id="cw-u"></button></div><div id="cw-g"></div>`;
    $('.cw-s', e).scrollLeft = y; kotak();
  }
  const URUT = { asal: 'Urutan daftar', naik: 'Return tertinggi', turun: 'Return terendah' };
  function kotak() {
    const g = $('#cw-g', SB); if (!g) return; $('#cw-u', SB).textContent = URUT[st.urut]; const K = kode().map((c) => BY[c]).filter(Boolean), mks = pasarnya(), kurang = mks.filter((mk) => !J[mk]);
    if (kurang.length) { const x = kurang.some((mk) => gagal[mk]); $('#cw-r', SB).textContent = ''; g.innerHTML = x ? '<p class="keterangan">Riwayat mingguan belum bisa dimuat.</p><button class="tautan" data-act="cwulang">Coba lagi</button>' : `<div class="cw">${K.slice(0, 8).map((s) => `<div class="cw-k"><b>${s.s}</b><i class="cw-t"></i></div>`).join('')}</div>`; return; }
    const l = K.map((s) => ({ s, k: H.kartu(J[s.mk], s.s, st.masa, s.p, DATA[s.mk]?.ix?.p) })), ok = l.filter((x) => x.k), nol = l.filter((x) => !x.k); if (st.urut !== 'asal') ok.sort((a, b) => (st.urut === 'naik' ? b.k.r - a.k.r : a.k.r - b.k.r)); const r = H.rekap(ok.map((x) => x.k)), nm = mks.length === 1 ? IX[mks[0]] : 'indeksnya';
    $('#cw-r', SB).innerHTML = ok.length ? r.ix ? `<b>${r.unggul} dari ${r.ix}</b> di atas ${nm}, ${r.naik} naik` : `<b>${r.naik} dari ${ok.length}</b> naik` : '';
    g.innerHTML = ok.length ? `<div class="cw">${ok.slice(0, st.n).map(kartu).join('')}</div>${ok.length > st.n ? `<button class="pil lebar" data-act="cwlagi" style="margin-top:1rem">Tampilkan ${Math.min(BANYAK, ok.length - st.n)} lagi</button>` : ''}<p class="halus">Closing mingguan, tanpa dividen.${r.ix ? ` Poin: selisih return dengan indeks. Garis tipis: ${mks.length === 1 ? IX[mks[0]] : 'IHSG atau S&P 500'} dari titik awal yang sama.` : ''}${ok.some((x) => !x.k.penuh) ? ' Bertanda *: tercatat setelah awal periode.' : ''}${nol.length ? ` Riwayat belum cukup: ${daftarKata(nol.slice(0, 6).map((x) => x.s.s))}${nol.length > 6 ? ` dan ${nol.length - 6} lainnya` : ''}.` : ''}</p>` : '<p class="keterangan">Belum ada saham dengan riwayat mingguan di daftar ini.</p>';
  }
  function kartu({ s, k }) {
    const p = H.gambar(k, 160, 64), a = k.x == null ? null : k.r - k.x;
    return `<button class="cw-k" data-open="${s.s}" aria-label="${s.s}, ${pct(k.r)}${a == null ? '' : `, ${IX[s.mk]} ${pct(k.x)}`}"><b>${s.s}${k.penuh ? '' : '*'}</b><em class="${kls(k.r)}">${pct(k.r, Math.abs(k.r) >= 100 ? 0 : 1)}</em><svg viewBox="0 0 160 64" preserveAspectRatio="none" aria-hidden="true"><path class="nol" d="M0 ${p.nol}H160"/>${p.b ? `<path class="ix" d="${p.b}"/>` : ''}<path class="${k.r < 0 ? 'm' : 'p'}" d="${p.v}"/></svg><small>${money(s.p, s.mk)}</small><small>${a == null ? '' : `<span class="${kls(a)}">${pct(a, Math.abs(a) >= 100 ? 0 : 1).replace('%', '')}</span> poin`}</small></button>`;
  }

  // Dari layar lain: semua saham yang sedang tampil di lembar itu, dengan nama lembarnya
  const dariIni = (b) => { const w = b.closest('[data-cwdari]') || (b.dataset.di ? $(b.dataset.di) : SB), l = [...new Set($$('[data-open],[data-kode]', w).map((x) => x.dataset.open || x.dataset.kode))].filter((c) => BY[c]); if (l.length < 2) return toast('Butuh minimal 2 saham'); buzz(5); layar({ n: b.dataset.n || 'Daftar tadi', l: l.slice(0, 400) }); };
  const pintu = (n) => `<button class="rm-b" data-act="cwini" data-n="${esc(n)}"><span>Lihat semua chart sekaligus</span><b>Chart Wall</b></button>`;
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), d = b && b.dataset; if (!b) return; const sg = b.parentNode?.dataset?.seg;
    if (d.cws) { st.sumber = d.cws; st.n = BANYAK; buzz(4); isi(); lengkapi(); $(`[data-cws="${CSS.escape(d.cws)}"]`, SB)?.focus({ preventScroll: true }); } else if (sg === 'cwm') { st.masa = d.v; store.set('dinding', { masa: st.masa, urut: st.urut }); buzz(4); kotak(); } else if (sg === 'cwmk') { st.mk = d.v; st.n = BANYAK; if (st.sumber.startsWith('s:')) st.sumber = 'aktif'; buzz(4); isi(); lengkapi(); }
  });
  Object.assign(ACT, { dinding: () => layar(), cwini: dariIni, cwulang: () => { for (const k in gagal) gagal[k] = false; kotak(); lengkapi(); }, cwlagi: () => { st.n += BANYAK; buzz(4); kotak(); }, cwurut: () => { const u = Object.keys(URUT); st.urut = u[(u.indexOf(st.urut) + 1) % u.length]; store.set('dinding', { masa: st.masa, urut: st.urut }); buzz(4); kotak(); } });
  const segar = () => { if ($('#cw', SB)) { const y = SB.scrollTop; kotak(); lengkapi(); SB.scrollTop = y; } }; // data baru: harga terakhir dan daftar dihitung ulang
  return { layar, pintu, segar };
})();
