/* Dividend income di portofolio riil dan analisis ex-date di tab Fundamental. Hitungannya di dividen-hitung.js.
   Isi portofolio tidak pernah menjadi alamat permintaan: dividen dibaca dari data/asli.json (satu berkas untuk semua saham). Riwayat harga hanya diminta untuk saham yang halamannya sedang dibuka. */
'use strict';
const DIVIDEN = (() => {
  const BT = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' }), B1 = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }), bln = (b) => BT.format(Date.parse(b + '-01')), persen = (x) => `${F1.format(x)}%`;
  const NOTA = 'Estimasi dari 12 bulan terakhir, bukan pengumuman. Aktual per saham umumnya 0,3–2x estimasi.', spesial = (s) => !!BY[s] && PILIH.dividen(BY[s]).spesial;
  let R = null, K = null, pilih = -1, mulai = 0, tumbuh = false; // pilih: bulan yang dibaca, mulai: saat batang mulai tumbuh
  const olah = (l) => { const b = bahan(); return DIVH.ringkas(l, (s) => ASLI.faktaDari(b, s), b.hari, spesial); };

  /* ---------- portofolio ---------- */
  function bagian(l) {
    R = olah(l); if (!R.terima && !R.kira) return `<section class="bagian"><h2>Dividend income</h2><p class="keterangan" style="margin-top:.35rem">Belum ada dividen${R.saham.length ? ', dan saham yang dipegang tidak membagikannya dalam 12 bulan terakhir' : ''}.</p></section>`;
    if (!(pilih >= 0 && R.bulan[pilih].isi.length)) { pilih = R.bulan.findIndex((m, i) => i >= R.kini && m.kira > 0); if (pilih < 0) pilih = R.bulan.findLastIndex ? R.bulan.findLastIndex((m) => m.nyata > 0) : 23 - [...R.bulan].reverse().findIndex((m) => m.nyata > 0); } const sp = R.saham.filter((x) => x.spesial).map((x) => x.s);
    return `<section class="bagian"><div class="kepala"><h2>Dividend income</h2><button class="tautan" data-act="divrinci">Per saham</button></div>
    ${R.kira ? `<div class="dv-atas"><div><small>12 bulan ke depan, net</small><b>±${rp(R.kira)}</b></div><div><small>Yield on cost, net</small><b>${persen(R.yoc)}</b></div></div>` : '<p class="keterangan">Tidak ada estimasi: saham yang dipegang tidak membagikan dividen dalam 12 bulan terakhir.</p>'}
    <canvas id="dv-g" class="penuh kunci" role="img" aria-label="Dividen per bulan. ${R.setahun ? `Diterima 12 bulan terakhir ${rp(R.setahun)}. ` : ''}${R.kira ? `Estimasi 12 bulan ke depan ${rp(R.kira)}.` : ''}"></canvas><p class="dv-baca" id="dv-b" aria-live="polite"></p>
    <p class="keterangan kecil">${R.kira ? `${NOTA} ` : ''}Net pajak 10%, dicatat per ex-date.${sp.length ? ` Termasuk dividen spesial ${sp.join(', ')}, belum tentu berulang.` : ''}</p></section>`;
  }
  function pasang() {
    K?.buang(); K = null; const cv = $('#dv-g'); if (!cv || !R) return; K = Kanvas(cv, lukis); baca(); if (!tumbuh && !hemat.matches) { mulai = 0; const io = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; io.disconnect(); tumbuh = true; mulai = performance.now(); K?.minta(); }, { threshold: .4 }); io.observe(cv); } else { tumbuh = true; mulai = -1e9; }
    jariGrafik(cv, (x) => { if (x == null) return; const i = Math.max(0, Math.min(23, Math.floor((x - kiri()) / lebar()))); let j = i; for (const d of [0, 1, -1, 2, -2]) if (R.bulan[i + d]?.isi.length) { j = i + d; break; } if (j === pilih || !R.bulan[j].isi.length) return; pilih = j; buzz(4); baca(); K.minta(); }, true);
  }
  const kiri = () => 20, lebar = () => (K.W - 66 * K.hu) / 24, singkat = (v) => (v >= 1e9 ? `${F1.format(v / 1e9)} M` : v >= 1e6 ? `${F1.format(v / 1e6)} jt` : v >= 1e3 ? `${F1.format(v / 1e3)} rb` : F0.format(v)).replace(',0', '');
  function baca() {
    const e = $('#dv-b'), m = R && R.bulan[pilih]; if (!e || !m) return; const p = new Map(); for (const x of m.isi) p.set(x.s, (p.get(x.s) || 0) + x.b); const a = [...p].sort((x, y) => y[1] - x[1]), t = [m.nyata ? `diterima ${rp(m.nyata)}` : '', m.kira ? `estimasi ${rp(m.kira)}` : ''].filter(Boolean).join(', ');
    e.innerHTML = `<b>${bln(m.b)}: ${t}</b><span>${a.slice(0, 3).map(([s, b]) => (a.length > 1 ? `${s} ${rp(b)}` : s)).join(', ')}${a.length > 3 ? `, +${a.length - 3} saham` : ''}</span>`;
  }
  // Terisi: sudah lewat ex-date. Berarsir garis miring: estimasi
  function lukis({ g, W, H, w, hu, garis, huruf }) {
    const M = R.bulan, mx = Math.max(...M.map((m) => m.nyata + m.kira), 1), dasar = H - 22 * hu, atas = 22 * hu, L = lebar(), x0 = kiri(), q = !mulai ? 0 : Math.min(1, (performance.now() - mulai) / 620), lagi = mulai && q < 1; huruf(12); g.textBaseline = 'middle';
    const s = SEBARH.langkah(mx, 2); for (let v = s; v <= mx * 1.001; v += s) { const y = Math.round(dasar - (v / mx) * (dasar - atas)) + .5; garis(x0, y, W - 46 * hu, y, w.garis); g.fillStyle = w.redup; g.textAlign = 'right'; g.fillText(singkat(v), W - 8, y); } let ujung = -99;
    const xk = Math.round(x0 + (R.kini + 1) * L) + .5; garis(xk, 4, xk, dasar, w.redup, 1, [3, 3]); g.fillStyle = w.redup; g.textAlign = 'right'; g.fillText('Diterima', xk - 6, 8 * hu); g.textAlign = 'left'; g.fillText('Estimasi', xk + 6, 8 * hu);
    M.forEach((m, i) => {
      const e = 1 - (1 - Math.max(0, Math.min(1, q * 1.7 - (i / 24) * .7))) ** 3, x = Math.round(x0 + i * L + 1.5), l = Math.max(3, Math.round(L - 3)), hn = ((m.nyata / mx) * (dasar - atas)) * e, hk = ((m.kira / mx) * (dasar - atas)) * e, on = i === pilih;
      if (m.nyata) { g.fillStyle = on ? w.ink : w.h1; const t = Math.max(2 * e, hn); g.fillRect(x, dasar - t, l, t); }
      if (m.kira) { const t = Math.max(3 * e, hk), y = dasar - hn - t; g.save(); g.beginPath(); g.rect(x, y, l, t); g.clip(); g.strokeStyle = on ? w.ink : w.naik; g.globalAlpha = on ? .75 : .6; g.lineWidth = 1.4; g.beginPath(); for (let k = Math.floor((y - l) / 5) * 5; k < dasar + l; k += 5) { g.moveTo(x, k + l); g.lineTo(x + l, k); } g.stroke(); g.restore(); if (t > 3) { g.strokeStyle = on ? w.ink : w.naik; g.lineWidth = 1.4; g.strokeRect(x + .7, y + .7, l - 1.4, t - 1.4); } }
      const [y, b] = m.b.split('-'); if ((+b - 1) % 3 === 0) { const jan = b === '01'; g.fillStyle = on ? w.ink : w.redup; g.textAlign = 'center'; const t = jan ? y : B1.format(Date.parse(m.b + '-01')), z = g.measureText(t).width / 2, xt = Math.max(x0 + z, Math.min(W - 52 * hu, x + l / 2)); if (xt - z > ujung + 5) { g.fillText(t, xt, H - 8 * hu); ujung = xt + z; } }
    }); garis(x0, Math.round(dasar) + .5, W - 46 * hu, Math.round(dasar) + .5, w.redup); if (lagi) requestAnimationFrame(() => K?.minta());
  }
  function rinci() {
    bacaAsli(); if (kurangRiwayat() || !asliAda()) return; const r = olah(ASLI.hitung(AS, bahan()).l), maju = r.bulan.flatMap((m) => m.isi.filter((x) => x.kira)).sort((a, b) => (a.t < b.t ? -1 : 1)), buka = r.saham.filter((x) => x.q), tutup = r.saham.filter((x) => !x.q);
    const baris = (x) => `<button class="lapis" data-act="aslipos" data-kode="${x.s}"><b>${x.s}</b><b>${x.q ? (x.kira ? `±${rp(x.kira)}` : 'Tidak ada') : rp(x.terima)}</b><small>${x.q ? (x.lanjut ? `Ex-date sekitar ${bln(x.lanjut.slice(0, 7))}` : 'Tanpa dividen 12 bulan') : 'Posisi ditutup'}</small><small>${x.q ? (x.yoc ? `Yield on cost ${persen(x.yoc)}` : '') : 'diterima'}</small>${x.q && (x.terima || x.spesial) ? `<span class="pesan">${[x.terima ? `Diterima ${rp(x.terima)}.` : '', x.spesial ? 'Termasuk dividen spesial, belum tentu berulang.' : ''].filter(Boolean).join(' ')}</span>` : ''}</button>`;
    openSheet(`<h2>Dividend income</h2><p class="keterangan">${NOTA}</p><dl class="rinci"><dt>Estimasi 12 bulan ke depan<small>Setelah pajak 10%</small></dt><dd>±${rp(r.kira)}</dd>${r.yoc != null ? `<dt>Yield on cost<small>Net, terhadap cost basis posisi terbuka</small></dt><dd>${persen(r.yoc)}</dd><dt>Yield on market value<small>Net, terhadap nilai sekarang</small></dt><dd>${persen(r.hasil)}</dd>` : ''}<dt>Diterima 12 bulan terakhir</dt><dd>${rp(r.setahun)}</dd><dt>Diterima sejak awal</dt><dd>${rp(r.terima)}</dd></dl>
    ${buka.length ? `<h2>Per saham</h2><div class="penuh asli-daftar">${buka.map(baris).join('')}</div>` : ''}${tutup.length ? `<h2>Dari posisi ditutup</h2><div class="penuh asli-daftar">${tutup.map(baris).join('')}</div>` : ''}
    ${maju.length ? `<h2>Kalender estimasi</h2><p class="keterangan">Jumlah dan tanggal bisa berubah atau tidak dibagikan.</p><div class="penuh asli-daftar">${maju.map((x) => `<div class="lapis"><b>${x.s}</b><b>±${rp(x.b)}</b><small>${bln(x.t.slice(0, 7))}</small><small>${lotKata(x.q)} × Rp${hargaKata(Math.round(x.rp * 100))}</small></div>`).join('')}</div>` : ''}`, { label: 'Dividend income', ulang: rinci });
  }

  /* ---------- ex-date ---------- */
  let X = null, KX = null, ke = 0, titik = -1; // X: { s, r }
  const exdate = (s) => ((s.dv || []).length ? `<details class="lipat" id="exd"><summary><b>Analisis ex-date</b><span id="exd-r">${s.mk === 'us' ? 2 : 5} tahun</span></summary><div id="exd-s"></div></details>` : '');
  async function bukaX() {
    const e = $('#exd-s', SB), s = cur; if (!e || !s) return; if (X && X.s === s.s && X.at === DATA.at && X.rw === !!RW && e.dataset.siap) return KX?.minta(); const no = ++ke; e.dataset.siap = 1; e.innerHTML = '<p class="keterangan dv-tunggu">Memuat riwayat harga</p>';
    const [h] = await Promise.all([ambilHarga(s.s), RW ? null : muatRiwayat(RWgagal)]); if (no !== ke || cur !== s || !e.isConnected) return; if (!h) { delete e.dataset.siap; e.innerHTML = '<p class="keterangan">Riwayat harga belum bisa dimuat.</p><button class="tautan" data-act="exulang">Coba lagi</button>'; return; }
    const u = uraiLilin(h), f = ASLI.faktaDari(bahan(), s.s); X = { s: s.s, at: DATA.at, rw: !!RW, r: DIVH.exdate(u.t, u.c.map((x) => x / (h.q || 1)), f.dv, f.pecah, (RW && RW.d[s.s] && RW.d[s.s].r) || []) }; if (!RW) $('#exd-r', SB).textContent = '2 tahun'; gambarX(e, X.r);
  }
  const kembali = (p) => (p == null ? `>${DIVH.LAMA} hari` : p === 1 ? 'Hari itu' : `${p} hari`);
  function gambarX(e, r) {
    KX?.buang(); KX = null; titik = -1; const kecil = r.lewat.kecil ? ` ${r.lewat.kecil} ex-date lain di bawah 1%, tidak dihitung.` : '', baris = r.l.slice().reverse().map((x) => `<tr><td>${tglPanjang(x.d)}</td><td>${persen(x.yield)}</td><td class="${kls(-x.turun)}">${pct(-x.turun)}</td><td>${kembali(x.pulih)}</td></tr>`).join(''), tabel = r.n ? `<table class="ex-t"><thead><tr><th>Ex-date</th><th>Dividen</th><th>Harga</th><th>Kembali</th></tr></thead><tbody>${baris}</tbody></table>` : '';
    if (!r.cukup) { e.innerHTML = `<p class="keterangan">Tidak cukup data: ${r.n} ex-date dengan dividen min. 1% dari harga, perlu ${DIVH.MIN}.${kecil}</p>${tabel}`; return; }
    e.innerHTML = `<dl class="vb-baca ex-m"><div><dt>Dividen</dt><dd>${persen(r.yield)}</dd></div><div><dt>Harga di ex-date</dt><dd class="${kls(-r.turun)}">${pct(-r.turun)}</dd></div><div><dt>Pertama kembali</dt><dd>${kembali(r.pulih)}</dd></div></dl>
    <canvas id="ex-g" class="penuh kunci" role="img" aria-label="Median pergerakan harga dari 10 hari sebelum sampai 60 hari setelah ex-date"></canvas><p class="keterangan kecil" id="ex-b" aria-live="polite"></p>
    <p class="keterangan">Median ${r.n} ex-date. Rasio penurunan terhadap dividen ${F0.format(Math.max(0, r.rasio) * 100)}%. ${r.belum ? `${r.belum} dari ${r.n} belum kembali dalam ${DIVH.LAMA} hari bursa.` : `Semua kembali dalam ${DIVH.LAMA} hari bursa.`}</p>${tabel}<p class="halus">Dari closing sebelum ex-date, belum dikoreksi pergerakan IHSG.${kecil} Sampel kecil, bukan prediksi.</p><p class="keterangan"><b>Beli di cum-date demi dividen:</b> historis kalah ±1% dari saham lain dalam 5 hari.</p>`;
    KX = Kanvas($('#ex-g', e), lukisX); bacaX(); jariGrafik(KX.cv, (x) => { const n = r.jejak.length - 1, i = x == null ? -1 : Math.max(0, Math.min(n, Math.round(((x - 20) / (KX.W - 80 * KX.hu)) * n))); if (i === titik) return; if (i === DIVH.AWAL + 1) buzz(4); titik = i; bacaX(); KX.minta(); });
  }
  function bacaX() {
    const e = $('#ex-b', SB); if (!e || !X) return; const r = X.r, i = titik < 0 ? r.jejak.length - 1 : titik, h = i - DIVH.AWAL, a = r.l.map((x) => x.jejak[i]).filter((v) => v != null), v = r.jejak[i];
    e.innerHTML = `<b>${h < 0 ? `${-h} hari sebelum cum-date` : h === 0 ? 'Cum-date' : h === 1 ? 'Ex-date' : `Hari ke-${h}`}: ${v == null ? 'n/a' : pct(v)}</b>${h > 0 ? `. ${a.filter((y) => y >= 0).length} dari ${a.length} di atas harga cum-date` : ''}${h > 0 ? '. Belum termasuk dividen' : ''}`;
  }
  function lukisX({ g, W, H, w, hu, garis, jalur, huruf }) {
    const r = X.r, n = r.jejak.length, R0 = W - 60 * hu, xa = (i) => 20 + (i / (n - 1)) * (R0 - 20), semua = r.l.flatMap((x) => x.jejak).filter((v) => v != null).sort((a, b) => a - b), lo = Math.min(-r.yield * 1.3, SEBARH.kuantil(semua, .04)), hi = Math.max(1, SEBARH.kuantil(semua, .96)), bw = 20 * hu, Y = (v) => 6 + ((hi - v) / (hi - lo)) * (H - bw - 12); huruf(12); g.textBaseline = 'middle';
    garis(20, Y(0), R0, Y(0), w.redup); garis(xa(DIVH.AWAL + 1), 4, xa(DIVH.AWAL + 1), H - bw, w.matahari, 1.5); garis(xa(DIVH.AWAL + 1), Y(-r.yield), R0, Y(-r.yield), w.redup, 1, [4, 4]);
    g.save(); g.beginPath(); g.rect(20, 2, R0 - 20, H - bw - 2); g.clip(); g.globalAlpha = .38; for (const x of r.l) jalur(n, xa, (i) => (x.jejak[i] == null ? null : Y(x.jejak[i])), w.redup, 1); g.globalAlpha = 1; jalur(n, xa, (i) => (r.jejak[i] == null ? null : Y(r.jejak[i])), w.ink, 2.2); g.restore();
    g.textAlign = 'left'; g.fillStyle = w.redup; const y0 = Y(0), y1 = Math.max(y0 + 15 * hu, Y(-r.yield)); g.fillText('Cum', R0 + 6, y0); g.fillText('Dividen', R0 + 6, y1); g.fillText('Ex-date', xa(DIVH.AWAL + 1), H - 8 * hu); g.textAlign = 'right'; g.fillText('60 hari', R0, H - 8 * hu);
    if (titik >= 0) { garis(xa(titik), 4, xa(titik), H - bw, w.ink); const v = r.jejak[titik]; if (v != null) { g.fillStyle = w.dasar; g.fillRect(xa(titik) - 6, Y(v) - 6, 12, 12); g.fillStyle = w.ink; g.fillRect(xa(titik) - 4, Y(v) - 4, 8, 8); } }
  }
  document.addEventListener('toggle', (e) => { if (e.target.id === 'exd' && e.target.open) bukaX(); }, true);
  Object.assign(ACT, { divrinci: rinci, exulang: bukaX }); return { bagian, pasang, exdate, get R() { return R; } };
})();
