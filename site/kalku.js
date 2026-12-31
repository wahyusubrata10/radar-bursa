/* Kalkulator saham: layarnya. Hitungannya di kalku-hitung.js. Hasil berubah saat angka diketik; isian terakhir disimpan di HP (yh.kalku) dan tidak dikirim ke mana pun. */
'use strict';
const KALKULATOR = (() => {
  const NAMA = { ara: 'ARA/ARB', average: 'Average', pl: 'P/L net', ukuran: 'Position size', pulih: 'Recovery', rights: 'Rights issue' };
  // [kunci, label, jenis]. rp: harga, boleh desimal. bulat: tanpa desimal. fraksi diperiksa untuk harga order saja
  const M = { tutup: ['Harga penutupan', 'bulat'], q: ['Lot sekarang', 'lot'], a: ['Average sekarang (tanpa fee)', 'rp'], h: ['Harga beli', 'bulat'], n: ['Beli lagi (lot)', 'bulat'], t: ['Target average', 'rp'], beli: ['Harga beli', 'rp'], jual: ['Harga jual', 'bulat'], pq: ['Jumlah lot', 'lot'], modal: ['Modal (Rp)', 'bulat'], risiko: ['Risiko (% modal)', 'rp'], entry: ['Entry', 'bulat'], sl: ['Stop loss', 'bulat'], rugi: ['Rugi (%)', 'rp'], lama: ['Rasio saham lama', 'bulat'], baru: ['Rasio saham baru', 'bulat'], cum: ['Harga cum', 'bulat'], tebus: ['Harga tebus', 'rp'], rq: ['Lot dimiliki', 'lot'], ra: ['Average sekarang (tanpa fee)', 'rp'] };
  const ISI = { ara: () => ['tutup'], average: () => ['q', 'a', 'h', S.cara === 'target' ? 't' : 'n'], pl: () => ['beli', 'jual', 'pq'], ukuran: () => ['modal', 'risiko', 'entry', 'sl'], pulih: () => ['rugi'], rights: () => ['lama', 'baru', 'cum', 'tebus', 'rq', 'ra'] };
  const LEBAR = ['tutup', 'pq', 'rugi'], ORDER = ['tutup', 'h', 'jual', 'entry', 'sl', 'cum'];
  let S = KALKU.bersih(store.get('kalku', null)); const simpan = () => store.set('kalku', S), v = (k) => KALKU.baca(S.i[k], M[k][1] === 'bulat'), bulat = (k) => v(k) / 100;
  const persen = (x, d = 1) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: d }).format(Math.abs(x))}%`, harga = (h) => KALKU.tulis(h), F = (x) => F0.format(x), lot = (q) => lotKata(q);

  /* ---------- hasil ---------- */
  // Tiap kalkulator mengembalikan { u: [[label, nilai, warna, kecil]], s: satu baris, r: [[label, ket, nilai, warna]], x: tabel }
  const KOSONG = '–', tabel = (kepala, baris) => `<table class="ex-t kk-t"><thead><tr>${kepala.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${baris.map((b) => `<tr>${b.join('')}</tr>`).join('')}</tbody></table>`;
  const HITUNG = {
    ara() {
      const kh = S.papan === 'khusus', l = KALKU.beruntun(bulat('tutup'), kh), x = l[0], b = BY[S.s], jalan = b && S.d === b.day && !final(b) && b.p === bulat('tutup'), ket = kh ? 'Batas 10% dua arah. Harga sampai Rp10: Rp1.' : { habis: 'Aturan ARB 7% berakhir 30 Juni 2027. Periksa aturan terbaru di idx.co.id.', lewat: 'Sebagian hari di tabel melewati 30 Juni 2027, akhir masa ARB 7%. Periksa idx.co.id.' }[KALKU.masa(wib(), hariBursa)] || `ARB ${KALKU.ARB}% berlaku sampai 30 Juni 2027. Harga sampai Rp14: ARB Rp1.`;
      return { u: [['ARA berikutnya', x ? F(x.ara) : KOSONG, x ? 'naik' : '', x ? pct(x.naik) : ''], ['ARB berikutnya', x ? F(x.arb) : KOSONG, x ? 'turun' : '', x ? pct(x.turun) : '']], s: !x ? (v('tutup') ? 'Angka terlalu besar.' : 'Isi harga penutupan. IPO hari pertama: harga IPO.') : jalan ? 'Harga masih berjalan. Hitung ulang setelah closing.' : ket, x: l.length ? `<h2>Beruntun 5 hari</h2>${tabel(['Hari', 'ARA', '', 'ARB', ''], l.map((y) => [`<td>${y.n}</td>`, `<td>${F(y.ara)}</td>`, `<td class="naik">${pct(y.naik)}</td>`, `<td>${F(y.arb)}</td>`, `<td class="turun">${pct(y.turun)}</td>`]))}<p class="halus">Persen terhadap harga penutupan awal. Tiap hari dibulatkan ke fraksi harga.</p>` : '' };
    },
    average() {
      const q = v('q'), a = v('a'), h = v('h'), tg = S.cara === 'target', x = tg ? KALKU.target(q, a, h, v('t')) : KALKU.average(q, a, v('n'), h), ok = x && !x.salah, r = ok ? [['Dana tambahan', `Termasuk fee beli ${feeKata('b')}`, rp(x.tambah)], ['Modal total', 'Termasuk fee beli', rp(x.modal)], ['Total posisi', '', lot(x.q)], ...(tg ? [['BEP', '', F(x.bep)]] : [])] : [], ubah = ok ? (x.a / a - 1) * 100 : 0;
      const pesan = !q || !a ? 'Isi posisi sekarang.' : !h ? 'Isi harga beli.' : !x ? (tg ? 'Isi target average.' : S.i.n ? 'Angka terlalu besar.' : 'Isi jumlah lot.') : x.salah === 'mustahil' ? (h === a ? 'Mustahil: harga beli sama dengan average.' : `Mustahil: target harus di antara ${harga(Math.min(a, h))} dan ${harga(Math.max(a, h))}.`) : x.salah === 'sama' ? 'Target sama dengan average sekarang.' : x.salah ? 'Perlu lot terlalu banyak, target terlalu dekat ke harga beli.' : `Average ${ubah < 0 ? 'turun' : ubah > 0 ? 'naik' : 'tetap'}${ubah ? ` ${persen(Math.abs(ubah), 2).slice(1)}` : ''}, tanpa fee. BEP setelah fee dan pajak.`;
      return { u: tg ? [['Perlu beli', ok ? `${F(x.lot)} lot` : KOSONG, '', ''], ['Average baru', ok ? harga(x.a) : KOSONG, '', '']] : [['Average baru', ok ? harga(x.a) : KOSONG, '', ''], ['BEP', ok ? F(x.bep) : KOSONG, '', '']], s: pesan, r };
    },
    pl() {
      const x = KALKU.hasil(v('pq'), v('beli'), v('jual')), w = x ? warnaUang(x.untung) : '';
      return { u: [[!x ? 'P/L net' : x.untung < 0 ? 'Loss net' : 'Profit net', x ? plus(x.untung) : KOSONG, w, ''], ['BEP', x ? F(x.bep) : KOSONG, '', '']], s: x ? `${persen(x.pct, 2)} dari modal, setelah fee dan pajak. Belum termasuk dividen.` : !v('beli') || !v('jual') ? 'Isi harga beli dan harga jual.' : !v('pq') ? 'Isi jumlah lot.' : 'Angka terlalu besar.', r: x ? [['Total bayar', `Fee beli ${feeKata('b')}: ${rp(x.feeBeli)}`, rp(x.modal)], ['Total terima', `Fee jual ${feeKata('s', 10)}: ${rp(x.feeJual)}, pajak 0,1%: ${rp(x.pajak)}`, rp(x.terima)]] : [] };
    },
    ukuran() {
      const m = bulat('modal'), x = KALKU.ukuran(m, v('risiko'), v('entry'), v('sl')), ok = x && !x.salah;
      return { u: [['Position size', ok ? `${F(x.lot)} lot` : KOSONG, '', ''], ['Rugi maksimum', ok ? rp(x.rugi) : KOSONG, ok ? 'turun' : '', '']], s: ok ? (x.ikat === 'modal' ? 'Dibatasi modal. Rugi belum termasuk slippage.' : `${persen(x.rugiPct, 2).slice(1)} dari modal, belum termasuk slippage.`) : !m || !v('risiko') ? 'Isi modal dan risiko.' : v('risiko') > 1e4 ? 'Risiko maksimal 100%.' : !v('entry') || !v('sl') ? 'Isi entry dan stop loss.' : !x ? 'Angka terlalu besar.' : x.salah === 'sl' ? 'Stop loss harus di bawah entry.' : x.salah === 'kecil' ? `Belum cukup untuk 1 lot. Perlu modal ${rp(x.perlu)}.` : 'Angka terlalu besar.', r: ok ? [['Nilai posisi', `Termasuk fee beli, ${persen(x.porsi).slice(1)} dari modal`, rp(x.bayar)], ['Jumlah saham', '', `${F(x.q)} lembar`], ['Jarak stop loss', '', persen(-x.jarak, 2)], ['Batas risiko', '', rp(x.maks)]] : [] };
    },
    pulih() {
      const r = v('rugi'), x = KALKU.pulih(r); return { u: [['Perlu naik untuk impas', x != null ? pct(x) : KOSONG, x != null ? 'naik' : '', '']], s: x != null ? `Dari rugi ${persen(r / 100, 2).slice(1)}, belum termasuk fee.` : r >= 1e4 ? 'Rugi harus di bawah 100%.' : 'Isi persentase rugi.', x: `<h2>Acuan</h2>${tabel(['Rugi', 'Perlu naik'], [10, 20, 30, 50, 70, 90].map((y) => [`<td>${y}%</td>`, `<td>${pct(KALKU.pulih(y * 100))}</td>`]))}` };
    },
    rights() {
      const x = KALKU.rights(bulat('lama'), bulat('baru'), v('cum'), v('tebus'), v('rq'), v('ra')), a = v('ra');
      return { u: [['Harga teoretis', x ? F(x.bulat) : KOSONG, '', ''], ['Nilai HMETD', x ? `Rp${harga(x.hmetd) || 0}` : KOSONG, '', '']], s: !x ? (!v('lama') || !v('baru') ? 'Isi rasio, misalnya 4 saham lama : 1 saham baru.' : 'Isi harga cum dan harga tebus.') : !x.untung ? 'Harga tebus tidak di bawah harga cum, HMETD tidak bernilai.' : `Sebelum dibulatkan ${harga(x.teori)}, ${persen((x.kali - 1) * 100, 2)} dari harga cum.`, r: x ? [...(x.n ? [['HMETD diterima', 'Pecahan tidak dihitung', `${F(x.n)} lembar`], ['Nilai HMETD total', 'Nilai teoretis', rp(x.nilai)], ['Dana untuk tebus', 'Belum termasuk fee sekuritas', rp(x.dana)]] : x.n === 0 ? [['HMETD diterima', 'Kepemilikan di bawah rasio', '0 lembar']] : []), ...(x.a && x.n ? [['Average setelah tebus', `Dari ${harga(a)}, tanpa fee`, harga(x.a)]] : []), ['Dilusi', 'Jika tidak ditebus', persen(x.dilusi, 2).slice(1)]] : [] };
    },
  };

  /* ---------- layar ---------- */
  const medan = (k) => `<label class="kk-m${LEBAR.includes(k) ? ' lebar' : ''}"><span>${M[k][0]}</span><input data-kki="${k}" inputmode="${M[k][1] === 'bulat' ? 'numeric' : 'decimal'}" autocomplete="off" enterkeyhint="done" placeholder="0" maxlength="20" value="${esc(S.i[k] || '')}"></label>`;
  const atas = () => (S.k === 'ara' ? seg('kkpapan', [['reguler', 'Reguler'], ['khusus', 'FCA / Akselerasi']], S.papan) : S.k === 'average' ? seg('kkcara', [['lot', 'Beli lagi'], ['target', 'Target average']], S.cara) : '');
  const sumber = () => (S.s ? `Terisi dari ${S.s}, ${S.d ? `${day(S.d)}, ` : ''}Rp${num(S.p)}` : `Fee beli ${feeKata('b')}, jual ${feeKata('s')}`);
  function buka(s) {
    S = KALKU.bersih(store.get('kalku', null)); if (s) isiDari(s, true); else if (S.s && BY[S.s]) isiDari(BY[S.s], false); // dari menu: harga dan posisi yang terisi otomatis tetap mengikuti data
    openSheet(`<div class="kk"><div class="sb-kpl"><div><h2>Kalkulator saham</h2><small id="kk-s">${esc(sumber())}</small></div><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div>
    <div class="kk-pilih" role="group" aria-label="Jenis kalkulator">${KALKU.PILIHAN.map((k) => `<button class="keping" data-kk="${k}" aria-pressed="${S.k === k}">${NAMA[k]}</button>`).join('')}</div>
    <div class="kk-hasil" id="kk-h" role="status"></div><div id="kk-i"></div><p class="keterangan kecil" id="kk-f"></p><p class="keterangan kecil" id="kk-n" aria-live="polite"></p><div id="kk-r"></div><button class="tautan" data-act="kkkosong" id="kk-k">Kosongkan isian</button><div class="kk-ruang" aria-hidden="true"></div></div>`, { label: 'Kalkulator saham', ulang: () => buka() }); isian();
  }
  function isian() { const e = $('#kk-i', SB); if (!e) return; e.innerHTML = `${atas()}<div class="kk-isi">${ISI[S.k]().map(medan).join('')}</div>`; hitung(); }
  const besar = ([t, n, w, k]) => `<div><small>${t}</small><b class="${w}${n.length > 13 ? ' pjg' : n.length > 10 ? ' sdg' : ''}">${n}</b>${k ? `<span class="${w}">${k}</span>` : ''}</div>`;
  function hitung() {
    const h = $('#kk-h', SB); if (!h) return; const x = HITUNG[S.k](), tulis = (e, t) => { if (e.dataset.t !== t) { e.innerHTML = t; e.dataset.t = t; } }; tulis(h, `<div class="kk-u" style="--n:${x.u.length}">${x.u.map(besar).join('')}</div><p>${esc(x.s)}</p>`);
    tulis($('#kk-r', SB), (x.r && x.r.length ? `<dl class="rinci">${x.r.map(([t, k, n, w = '']) => `<dt>${t}${k ? `<small>${k}</small>` : ''}</dt><dd class="${w}">${n}</dd>`).join('')}</dl>` : '') + (x.x || ''));
    const f = ISI[S.k]().filter((k) => ORDER.includes(k)).map((k) => [k, KALKU.fraksi(v(k))]).find((y) => y[1]); $('#kk-n', SB).textContent = f ? `${M[f[0]][0]} ${S.i[f[0]]} tidak sesuai fraksi harga, terdekat ${F(f[1])}.` : ''; const ps = KALKU.posisi(S), riil = ps && ISI[S.k]().some((k) => ['a', 'ra', 'beli'].includes(k) && v(k) === ps.a); $('#kk-f', SB).textContent = riil ? `Average dari portofolio ${rp(ps.modal / ps.q)} termasuk fee.` : ''; $('#kk-k', SB).hidden = !ISI[S.k]().some((k) => S.i[k]);
  }

  /* ---------- isian dari halaman saham ---------- */
  // Aturannya di KALKU.isiDari. Posisi yang riwayatnya belum termuat tidak dianggap habis
  function isiDari(s, kosong) { const p = rencana(s), x = posisiRiil(s.s), dulu = JSON.stringify(S); S = KALKU.isiDari(S, { s: s.s, p: s.p, d: s.day, cut: p && s.v !== 'hindari' ? p.cut : 0, khusus: !!(s.jg && s.jg.l), pos: x ? { q: x.q, modal: x.modal } : asliAda() && kurangRiwayat() ? undefined : null }, kosong); if (JSON.stringify(S) !== dulu) simpan(); }
  const pintu = (s) => (s && s.mk !== 'id' ? null : ['Kalkulator', 'ARA/ARB, average, P/L net, dan lot.', `data-act="kalku"${s ? ` data-k="${s.s}"` : ''}`]);

  /* ---------- peristiwa ---------- */
  document.addEventListener('input', (e) => {
    const t = e.target, k = t.dataset && t.dataset.kki; if (!k) return; const dulu = S.i[k] || ''; if (KALKU.kabur(t.value) && (!e.inputType || /Paste|Drop|Replacement/.test(e.inputType))) { const x = t.value.trim(); t.value = dulu; $('#kk-n', SB).textContent = `${x} bisa berarti ribuan atau desimal. Ketik ulang, titik untuk ribuan.`; return; } const kanan = t.value.slice(t.selectionEnd).replace(/[^\d,]/g, '').length, b = /^delete/.test(e.inputType || '') ? false : e.data == null || /[.,]/.test(e.data), n = KALKU.rapikan(t.value, dulu, M[k][1] === 'bulat', b); t.value = n; let i = n.length, j = 0; while (i > 0 && j < kanan) if (/[\d,]/.test(n[--i])) j++; try { t.setSelectionRange(i, i); } catch (x) {} if (n) S.i[k] = n; else delete S.i[k]; simpan(); hitung();
  });
  document.addEventListener('change', (e) => { const t = e.target, k = t.dataset && t.dataset.kki; if (!k) return; const n = KALKU.tulis(KALKU.baca(t.value, M[k][1] === 'bulat')); t.value = n; if (n) S.i[k] = n; else delete S.i[k]; simpan(); hitung(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.kki) e.target.blur(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const sg = b.parentNode?.dataset && b.parentNode?.dataset.seg;
    if (b.dataset.kk && b.dataset.kk !== S.k) { S.k = b.dataset.kk; simpan(); buzz(5); $$('[data-kk]', SB).forEach((x) => x.setAttribute('aria-pressed', x === b)); SB.scrollTop = 0; isian(); }
    else if (sg === 'kkpapan') { S.papan = b.dataset.v; simpan(); hitung(); } else if (sg === 'kkcara' && S.cara !== b.dataset.v) { S.cara = b.dataset.v; simpan(); $('.kk-isi', SB).innerHTML = ISI.average().map(medan).join(''); hitung(); }
  });
  // Isian yang diketik digeser ke atas papan ketik; hasil utama menempel di atasnya
  const terlihat = () => { const t = document.activeElement; if (!t || !t.dataset || !t.dataset.kki) return; const w = window.visualViewport, bawah = w && innerHeight - w.height > 80 ? w.height + w.offsetTop : innerHeight * .54, g = t.getBoundingClientRect().bottom + 10 - bawah; if (g > 0) SB.scrollTop += g; };
  document.addEventListener('focusin', (e) => { if (!e.target.dataset || !e.target.dataset.kki) return; $('.kk', SB)?.classList.add('ketik'); if (matchMedia('(pointer:coarse)').matches) terlihat(); });
  document.addEventListener('focusout', (e) => { if (e.target.dataset && e.target.dataset.kki) setTimeout(() => { if (!document.activeElement?.dataset?.kki) $('.kk', SB)?.classList.remove('ketik'); }, 0); });
  window.visualViewport?.addEventListener('resize', terlihat);
  Object.assign(ACT, { kalku: (b) => buka(b && BY[b.dataset.k]), kkkosong: () => { const dulu = JSON.stringify(S); for (const k of ISI[S.k]()) delete S.i[k]; S.s = ''; delete S.p; delete S.d; delete S.c; delete S.pos; simpan(); buzz(5); $('#kk-s', SB).textContent = sumber(); isian(); toast('Isian dikosongkan', 'Batalkan', () => { S = KALKU.bersih(JSON.parse(dulu)); simpan(); const e = $('#kk-s', SB); if (e) buka(); }); } });
  return { buka, pintu, hitung };
})();
