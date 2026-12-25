/* Seasonality: return per bulan per tahun untuk saham, IHSG, dan S&P 500. Hitungannya di musim-hitung.js, bahannya data/m/<KODE>.json dari pipeline/musim.cjs,
   diminta hanya saat lembarnya dibuka. Bulan berjalan tampil di tabel tetapi tidak masuk statistik */
'use strict';
const MUSIM = (() => {
  const H = MUSIMH, IX = { IHSG: ['IHSG', 'id'], SPX: ['S&P 500', 'us'] }, simpan = new Map(); let kode = 'IHSG', asal = 'IHSG', ke = 0;
  const pilihan = () => (IX[asal] ? Object.keys(IX).filter((k) => DATA[IX[k][1]]).map((k) => [k, IX[k][0]]) : [[asal, asal], BY[asal]?.mk === 'us' ? ['SPX', 'S&P 500'] : ['IHSG', 'IHSG']]);
  const tombol = (s) => (DATA.demo ? '' : `<button class="lanjut dc-buka" data-musim="${s.s}"><b>Seasonality</b><span>Return per bulan, maks. 20 tahun</span></button>`);
  const tombolIndeks = () => (DATA.demo ? '' : '<div style="margin-top:1rem"><button class="lanjut dc-buka ms-ix" data-musim="IHSG"><b>Seasonality IHSG</b><span>Return per bulan, 20 tahun</span></button></div>');
  const nama = (k) => (IX[k] ? IX[k][0] : k);

  function buka(c) {
    if (c) { asal = kode = IX[c] || BY[c] ? c : 'IHSG'; }
    openSheet(`<h2>Seasonality</h2><div style="margin:.7rem 0 .2rem">${seg('msk', pilihan(), kode)}</div><div id="ms-isi"></div>`, { label: 'Seasonality', ulang: () => buka() }); muat();
  }
  async function muat() {
    const e = $('#ms-isi', SB), no = ++ke, k = kode; if (!e) return; let x = simpan.get(k);
    if (!x || x.at !== DATA.at) { e.innerHTML = '<p class="keterangan ms-tunggu">Memuat riwayat bulanan</p>';
      try { const r = await fetch(`data/m/${encodeURIComponent(k)}.json`); if (r.status === 404) x = { at: DATA.at, j: null }; else { if (!r.ok) throw new Error(r.status); const j = await r.json(); if (!H.utuh(j)) throw new Error('format'); x = { at: DATA.at, j }; simpan.set(k, x); } }
      catch (z) { if (no === ke && e.isConnected) e.innerHTML = '<div class="kosong" style="padding-inline:0;margin-top:1rem"><b>Riwayat bulanan belum bisa dimuat</b>Periksa koneksi, lalu coba lagi.</div><button class="pil lebar" data-act="musimulang" style="margin-top:.8rem">Coba lagi</button>'; return; } }
    if (no === ke && e.isConnected) gambar(e, x.j, k);
  }
  // Kelas warna mengikuti heatmap: di bawah 1% netral, 8% ke atas pekat
  const warna = (r) => { const a = Math.abs(r); return a < 1 ? '0' : `${r < 0 ? '-' : ''}${a >= 8 ? 2 : 1}`; }, bulat = (r) => F0.format(Math.round(r)).replace('-', '−').replace(/^−0$/, '0');
  const uji = (u) => (!u ? 'Pola musiman bisa kebetulan.' : u.p < .05 && u.lebih > 0 ? `Uji ${u.n} saham BEI: bulan terbaik di paruh pertama unggul rata-rata ${F1.format(u.lebih)} poin di paruh kedua.` : `Uji ${u.n} saham BEI: bulan terbaik di paruh pertama unggul di ${u.menang}% saham pada paruh kedua, ${u.menang <= 55 ? 'setara kebetulan' : 'belum signifikan'}.`);
  function gambar(e, j, k) {
    if (!j) { e.innerHTML = `<div class="kosong" style="padding-inline:0;margin-top:1rem"><b>Riwayat bulanan belum tersedia</b>${esc(nama(k))} belum punya riwayat yang cukup.</div>`; return; }
    const s = BY[k], m = IX[k] && DATA[IX[k][1]], hr = IX[k] ? m && m.day : s.day, jalan = hr && !(s && s.old) ? H.berjalan(j, IX[k] ? m && m.ix.p : s.p, hr, s && s.pecah) : null, kini = H.bulanDari(wib()) % 12, T = H.tabel(j, jalan), S = H.statistik(j), tkb = (i) => (i === kini ? ' class="ini"' : '');
    e.innerHTML = `<p class="keterangan kecil">Return harga per bulan dalam %, tanpa dividen.${jalan ? ` ${H.NAMA[jalan.b % 12]} ${Math.floor(jalan.b / 12)} masih berjalan${S.cukup ? ', tidak masuk statistik' : ''}.` : ''}</p>
    <table class="ms-p"><thead><tr><th scope="col"><span class="sr">Tahun</span></th>${H.NAMA.map((n, i) => `<th scope="col"${tkb(i)} aria-label="${n}"><span>${n[0]}</span><b>${n}</b></th>`).join('')}</tr></thead><tbody>${T.map((x) => `<tr><th scope="row">${x.t}</th>${x.m.map((r, i) => (r == null ? '<td></td>' : `<td class="w${warna(r)}${i === x.jalan ? ' jalan' : ''}">${bulat(r)}</td>`)).join('')}</tr>`).join('')}</tbody></table>
    ${S.cukup ? `<h2>Statistik per bulan</h2><p class="keterangan">${uji(k === 'IHSG' || !s || s.mk === 'us' ? null : j.u)}</p><table class="ex-t ms-s"><thead><tr><th scope="col">Bulan</th><th scope="col">Median</th><th scope="col">Naik</th><th scope="col">Tahun</th></tr></thead><tbody>${S.bulan.map((b) => `<tr${tkb(b.m)}><td>${H.NAMA[b.m]}${b.m === kini ? '<i class="cap">Kini</i>' : ''}</td><td class="${kls(b.med)}">${pct(b.med)}</td><td>${F0.format(b.naik)}%</td><td>${b.n}</td></tr>`).join('')}</tbody></table>` : `<div class="kosong" style="padding-inline:0;margin-top:1rem"><b>Riwayat &lt; ${H.MIN} tahun</b>Median dan persentase bulan naik belum dihitung.</div>`}`;
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.musim) buka(b.dataset.musim); else if (b.dataset.v && b.parentNode?.dataset.seg === 'msk' && b.dataset.v !== kode) { kode = b.dataset.v; muat(); } });
  Object.assign(ACT, { musimulang: muat }); return { tombol, tombolIndeks, buka };
})();
