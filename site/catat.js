/* Tempel transaksi ke portofolio riil. Pembacaannya di catat-hitung.js, pemeriksaannya sama dengan formulir biasa (ASLI). Teksnya tidak disimpan dan tidak dikirim ke mana pun */
'use strict';
const TEMPEL = (() => {
  let T = null, tunda = 0; // { teks, satuan, paksa, l }
  const CONTOH = 'beli BBCA 10 lot 9275 12 Des 2026\n2026-12-15, TLKM, Buy, 5, 2700\njual BBCA 3 lot @9500 kemarin';
  const sama = (x, y) => x.s === y.s && x.a === y.a && x.t === y.t && x.q === y.q && x.h === y.h;
  function baca() {
    const kode = new Set([...DATA.stocks, ...LAIN.semua()].filter((s) => s.mk === 'id').map((s) => s.s)), R = CATATH.baca(T.teks, { kode, hari: wib(), bawaan: bursaTerakhir(), satuan: T.satuan, paksa: T.paksa, harga: (s) => (BY[s] ? BY[s].p : 0) });
    T.satuan = R.satuan; T.kira = R.kira; T.l = R.l; const B = bahan(), sisa = [...bacaAsli().tx], awal = awalCatat(); let j = AS;
    // Yang sudah tercatat dilewati sebanyak yang ada, jadi dua transaksi kembar di teks tetap bisa masuk dua-duanya
    for (const x of T.l) { if (x.salah) continue; if (x.t < awal) { x.salah = `Paling awal ${tglPanjang(awal)}`; continue; } const i = sisa.findIndex((y) => sama(x, y)); if (i >= 0) { sisa.splice(i, 1); x.sudah = true; } }
    for (const x of T.l.filter((k) => !k.salah && !k.sudah).sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : (a.a === 'jual') - (b.a === 'jual')))) {
      const c = ASLI.pasang(j, { id: idBaru(), s: x.s, a: x.a, t: x.t, q: x.q, h: x.h }), salah = ASLI.bersih(c) ? ASLI.periksa(c, B, x.s) : { punya: 0 };
      if (salah && !ASLI.periksa(j, B, x.s)) x.salah = x.a === 'jual' ? (salah.punya ? `Melebihi saldo ${lotKata(salah.punya)}` : 'Tidak ada saldo di tanggal itu') : 'Nilai terlalu besar'; else if (!ASLI.bersih(c)) x.salah = 'Tidak ada saldo di tanggal itu'; else j = c;
    }
    T.jadi = j; T.masuk = T.l.filter((x) => !x.salah && !x.sudah);
  }
  const meragukan = (x) => !x.salah && !x.sudah && (x.jauh || x.lain), urutan = (x) => (x.salah ? 0 : meragukan(x) ? 1 : x.sudah ? 3 : 2);
  const baris = (x) => (x.salah ? `<div class="lapis tp-s"><b>${esc(x.teks.length > 60 ? x.teks.slice(0, 57) + '…' : x.teks)}</b><b></b><span class="pesan turun">${x.salah}.</span></div>` : `<div class="lapis ${x.sudah ? 'tp-d' : ''}"><b>${x.a === 'beli' ? 'Beli' : 'Jual'} ${x.s}, ${lotKata(x.q)}</b><b>${rp(x.a === 'beli' ? ASLI.bayar(x.q, x.h) : ASLI.terima(x.q, x.h))}</b><small>${tglPanjang(x.t)}${x.tanpaTgl ? ', tanggal tidak tertulis' : ''}</small><small>Rp${hargaKata(x.h)} per saham</small>${x.sudah ? '<span class="pesan">Sudah tercatat, dilewati.</span>' : x.jauh ? `<span class="pesan turun">Jauh dari harga sekarang Rp${num(BY[x.s].p)}. Periksa jumlah dan harganya.</span>` : x.lain ? `<span class="pesan turun">Ada angka lain, ${num(x.lain)}. Pastikan harganya Rp${hargaKata(x.h)}.</span>` : ''}</div>`);
  function hasil() {
    const e = $('#tp-h', SB), b = $('#tp-b', SB); if (!e || !b) return; const n = T.masuk ? T.masuk.length : 0, salah = T.l ? T.l.filter((x) => x.salah).length : 0, ragu = T.masuk ? T.masuk.filter(meragukan).length : 0; b.disabled = !n; b.textContent = n ? `Simpan ${n} transaksi` : 'Simpan';
    e.innerHTML = !T.l || !T.l.length ? `<p class="keterangan">Satu transaksi per baris: beli atau jual, kode, jumlah, harga, dan tanggal. Urutannya bebas, CSV juga bisa.</p>` : `${T.kira ? `<div class="tp-u"><span>Jumlah tanpa satuan</span>${seg('tpu', [['lot', 'Lot'], ['lembar', 'Lembar']], T.satuan)}</div>` : ''}<p class="keterangan">${n} siap disimpan${ragu ? `, ${ragu} di antaranya perlu dicek` : ''}${salah ? `, ${salah} perlu diperbaiki dan tidak ikut disimpan` : ''}.</p><div class="penuh asli-daftar">${[...T.l].sort((x, y) => urutan(x) - urutan(y)).map(baris).join('')}</div>`;
  }
  const segar = () => { if (T.teks.trim()) baca(); else T = { teks: '', satuan: 'lot', paksa: false }; hasil(); };
  function buka() {
    if (DATA.demo) return toast('Data belum dimuat'); bacaAsli(); muatRiwayat()?.then?.(() => { if (T && $('#tp-t', SB)) segar(); }); T ??= { teks: '', satuan: 'lot', paksa: false }; if (T.teks) baca();
    openSheet(`<h2>Tempel transaksi</h2><p class="keterangan">Salin riwayat transaksi dari sekuritas. Dibaca di HP ini saja.</p><textarea id="tp-t" class="tp-t" rows="5" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40000" placeholder="${CONTOH}" aria-label="Riwayat transaksi">${esc(T.teks)}</textarea><div id="tp-h" aria-live="polite"></div><button class="pil emas lebar" id="tp-b" data-act="tempelsimpan" style="margin-top:.9rem" disabled>Simpan</button>`, { label: 'Tempel transaksi', ulang: buka }); hasil();
  }
  function simpan() {
    clearTimeout(tunda); if (!T || !T.teks.trim()) return; baca(); const n = T.masuk.length; if (!n) return hasil(); if (!ASLI.bersih(T.jadi)) return toast('Transaksi belum bisa disimpan');
    const dulu = AS, oke = tulisAsli(T.jadi), sisa = []; let jd = null; for (const x of T.l) if (x.salah) { if (x.judul !== jd) { jd = x.judul; if (jd) sisa.push(jd); } sisa.push(x.teks); } const s = T.satuan; buzz(12); segarAsli();
    if (sisa.length) { T = { teks: sisa.join('\n'), satuan: s, paksa: T.paksa }; $('#tp-t', SB).value = T.teks; segar(); } else { T = null; closeSheet(); if (manaDompet !== 'asli') { manaDompet = 'asli'; store.set('dompetmana', 'asli'); dompet(); } go('dompet'); }
    toast(oke ? `${n} transaksi disimpan` : PENUH, 'Batalkan', batalAsli(dulu));
  }
  document.addEventListener('input', (e) => { if (e.target.id !== 'tp-t' || !T) return; T.teks = e.target.value; clearTimeout(tunda); tunda = setTimeout(segar, 180); });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-seg=tpu] button'); if (b && T) { T.satuan = b.dataset.v; T.paksa = true; segar(); } });
  Object.assign(ACT, { tempel: buka, tempelsimpan: simpan }); return { buka };
})();
