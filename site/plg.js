/* Grafik P/L portofolio riil di tab Portofolio: 1 bulan harian, selebihnya mingguan sampai 2 tahun. Disentuh untuk membaca angkanya.
   Harganya dari minggu.json, satu berkas untuk semua emiten, jadi daftar saham yang dimiliki tidak keluar dari HP. Hitungannya di rumah-hitung.js */
'use strict';
const PLG = (() => {
  const RENTANG = [[1, '1 bln', 22], [13, '3 bln'], [26, '6 bln'], [52, '1 thn'], [104, '2 thn']]; let M = null, sedang = null, mAt = 0, gagal = 0, L = [], pilih = store.get('plrentang', 13), simpan = { k: null, l: {} };
  const muat = () => { if (M && mAt === DATA.at) return; if (sedang) return; const at = DATA.at; sedang = kecil('minggu', 1, (x) => Array.isArray(x.t) && x.t.length > 10 && x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) { gagal = at; return gambar(); } mAt = at; gagal = 0; M = j; gambar(); }); };
  const hariPertama = () => AS.tx.reduce((a, x) => (x.t < a ? x.t : a), '9'), minggu = () => (Date.parse(hariData()) - Date.parse(hariPertama())) / (7 * 864e5);
  // Rentang yang lebih panjang dari umur portofolio tidak ditawarkan
  const tersedia = () => { const n = minggu(); return RENTANG.filter((r, i) => i === 0 || n > (i === 1 ? 4 : RENTANG[i - 1][0])); };
  function deret(r) { const k = [AS, DATA, RW, M]; if (!simpan.k || k.some((x, i) => x !== simpan.k[i])) simpan = { k, l: {} }; return (simpan.l[r] ||= r === 1 ? garisRiil() : RUMAH.mingguan(AS, bahan(), M, r + 1)); }
  const wadah = () => '<div id="plg"></div>';
  function gambar() {
    const e = $('#plg'); if (!e || !asliAda() || kurangRiwayat() || !RW) return; const tanpa = !M && gagal === DATA.at, ada = tanpa ? RENTANG.slice(0, 1) : tersedia(), r = (ada.find((x) => x[0] === pilih) || ada.at(-1))[0]; if (r > 1 && !M) { if (!e.innerHTML) e.innerHTML = '<div class="pg-t"></div><span class="rm-gr pg"></span>'; return; }
    try { L = deret(r); } catch (x) { console.error(x); L = []; } if (L.length < 3) { e.innerHTML = ''; return; }
    e.innerHTML = `<div class="pg-t" id="pg-t"></div><div class="pg-w" id="pg-w">${gambarPL(L).replace('class="rm-gr', 'class="pg rm-gr')}<i class="pg-k" hidden></i></div>${ada.length > 1 ? `<div class="alatgr pg-r">${seg('plrentang', ada.map((x) => [x[0], x[1]]), r)}</div>` : ''}`; tulis(-1);
  }
  function tulis(i) {
    const t = $('#pg-t'), k = $('.pg-k'); if (!t) return; if (i < 0) { const u = L.at(-1)[1] - L[0][1]; t.innerHTML = `<span>P/L sejak ${tglPanjang(L[0][0])}</span><b class="${warnaUang(Math.round(u))}">${plus(u)}</b>`; k.hidden = true; return; }
    const [h, v] = L[i]; t.innerHTML = `<span>${tglPanjang(h)}, total P/L</span><b class="${warnaUang(Math.round(v))}">${plus(v)}</b>`; k.hidden = false; k.style.left = (i / (L.length - 1)) * 100 + '%';
  }
  const baca = (e) => { const w = e.target.closest?.('#pg-w'); if (!w) return; const b = w.getBoundingClientRect(), i = Math.max(0, Math.min(L.length - 1, Math.round(((e.clientX - b.left) / b.width) * (L.length - 1)))); if (baca.i !== i) { baca.i = i; tulis(i); if (e.pointerType === 'touch') buzz(2); } }, lepas = () => { if (baca.i != null) { baca.i = null; tulis(-1); } };
  document.addEventListener('pointerdown', baca); document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.target.closest?.('#pg-w')) return lepas(); if (e.pointerType === 'mouse' || baca.i != null) baca(e); }); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, lepas);
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-seg=plrentang] button'); if (!b) return; pilih = +b.dataset.v; store.set('plrentang', pilih); buzz(4); gambar(); });
  return { wadah, pasang: () => { if (!$('#plg')) return; muat(); gambar(); } };
})();
