/* Dompet Asli: catatan saham sungguhan yang dibeli di aplikasi sekuritas. Hitungannya di asli-hitung.js.
   Hanya tersimpan di HP (yh.asli) dan di berkas cadangan. Tidak pernah dijumlah dengan dompet mainan, dan tidak pernah menyuruh jual atau beli. */
let AS = { v: 1, banding: null, tx: [] }, manaDompet = store.get('dompetmana', 'mainan') === 'asli' ? 'asli' : 'mainan', RW = null, RWat = 0, RWgagal = false, FA = null;
{ let m = null; try { m = localStorage.getItem('yh.asli'); } catch (e) {} if (m) { const b = ASLI.bersih(store.get('asli', null)); if (b) { AS = b; ASLI.aturFee(b.fee); } else { try { localStorage.setItem('yh.asli.rusak', m); } catch (e) {} setTimeout(() => toast('Data portofolio riil tidak terbaca. Salinannya disimpan.'), 4000); } } }
let asliPenuh = false;
const bacaAsli = () => { if (asliPenuh) return AS; const b = ASLI.bersih(store.get('asli', null)); if (b) { AS = b; ASLI.aturFee(b.fee); } return AS; }, tulisAsli = (j) => { AS = j; ASLI.aturFee(j.fee); asliPenuh = !store.set('asli', j); titipLatar(); return !asliPenuh; };
const asliAda = () => AS.tx.length > 0, cadangAsli = () => { const j = bacaAsli(); return j.tx.length || j.banding || j.fee ? j : undefined; };
// Fee broker sebagai tulisan. kurang: per 10.000, untuk merinci pajak dari fee jual
const feeKata = (k, kurang = 0) => `${F2.format((ASLI.fee()[k] - kurang) / 100)}%`;
// Cadangan yang tidak memuat catatan asli tidak menghapus catatan yang sudah ada
const pulihkanAsli = (j) => { const b = j && ASLI.bersih(j); return !b || (!b.tx.length && (!b.fee || asliAda())) || tulisAsli(b); };
addEventListener('storage', (e) => { if (e.key === 'yh.asli') { bacaAsli(); if (DATA) { segarAsli(); titipLatar(); if (isOpen && kini && kini.label.startsWith('Posisi asli ')) kini.ulang(); } } });
// Semua layar yang memuat posisi riil
const segarAsli = () => { dompet(); home(); if (cur) gambarMilik(); };

/* ---------- bahan ---------- */
const riwayatUtuh = (j) => typeof j.sampai === 'string' && Array.isArray(j.ihsg) && j.ihsg.length > 1 && j.ihsg.every((x) => ASLI.tglSah(x[0]) && x[1] > 0) && j.d && Object.values(j.d).every((x) => (x.p || []).every((p) => ASLI.tglSah(p[0]) && Number.isSafeInteger(p[1]) && Number.isSafeInteger(p[2]) && p[1] > 0 && p[2] > 0) && [...(x.v || []), ...(x.r || [])].every((p) => ASLI.tglSah(p[0]) && p[1] > 0));
let RWjanji = null; // yang memanggil belakangan ikut menunggu pemuatan yang sama
function muatRiwayat(paksa) { if (!DATA || (RWat === DATA.at && !paksa)) return RWjanji; RWat = DATA.at; return (RWjanji = ambilRiwayat()); }
async function ambilRiwayat() { const j = await kecil('asli', 1, riwayatUtuh); if (j) RW = j; RWgagal = !RW; if (manaDompet === 'asli') dompet(); STRES.riwayat(); TRAIL.riwayat(); if (asliAda()) { home(); if (cur) gambarMilik(); titipLatar(); } if (isOpen && kini && kini.label.startsWith('Posisi asli ')) kini.ulang(); }
const hariData = () => (typeof DATA.id.day === 'number' ? new Date(DATA.id.day).toISOString() : String(DATA.id.day)).slice(0, 10), bahan = () => ({ hari: hariData(), saham: BY, riwayat: RW, ihsg: RW && RW.sampai === hariData() ? RW.ihsg.at(-1)[1] : DATA.id.ix.p });
// Tanpa riwayat lima tahun, dividen dan pemecahan lama tidak diketahui. Angkanya ditahan, bukan ditampilkan salah
const kurangRiwayat = () => !RW && AS.tx.some((x) => Date.parse(x.t) < Date.parse(hariData()) - 360 * 864e5);
const tglPanjang = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lotKata = (q) => (q % 100 ? `${F0.format(q)} saham` : `${F0.format(q / 100)} lot`), hargaKata = (h) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(h / 100), plus = (x) => (x > 0 ? '+' : '') + rp(x), warnaUang = (x) => (x < 0 ? 'turun' : x > 0 ? 'naik' : '');
// Isian "9.275" atau "9.275,5" menjadi bilangan bulat perseratus. Dipakai untuk rupiah (jadi sen) dan lot (jadi lembar)
const seratus = (t) => { t = String(t).trim().replace(/\s|rp/gi, ''); if (/^\d+\.\d{1,2}$/.test(t)) t = t.replace('.', ','); if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{0,2})?$/.test(t)) return 0; const [a, b = ''] = t.replace(/\./g, '').split(','); const v = +(a + b.padEnd(2, '0')); return Number.isSafeInteger(v) ? v : 0; };

/* ---------- layar ---------- */
const sakelarDompet = () => `<div class="asli-pilih">${seg('dompet', [['mainan', 'Simulasi'], ['asli', 'Riil']], manaDompet)}</div>`;
function dompetAsli() {
  muatRiwayat(); const ada = asliAda(), tahan = ada && kurangRiwayat(), { l, t } = ASLI.hitung(AS, bahan()), pegang = l.filter((x) => x.q > 0), habis = l.filter((x) => !x.q), LR = pegang.map((x) => ({ s: x.s, q: x.q, v: x.nilai, cut: x.sl ? x.sl.h / 100 : null })), tanpa = pegang.filter((x) => !x.adaHarga).map((x) => x.s), lama = pegang.filter((x) => BY[x.s] && BY[x.s].old).map((x) => x.s);
  const tombol = `<div class="duo" style="margin-top:.9rem"><button class="pil emas" style="padding-inline:.4rem" data-act="aslibeli">Catat pembelian</button>${pegang.length ? '<button class="pil" style="padding-inline:.4rem" data-act="aslijual">Catat penjualan</button>' : ''}</div>`, baris = (x) => { const [k, p] = x.q ? statusRiil(x) : ['', ''], pl = POSISI.PL(x); return `<button class="lapis ${k === 'sell' || k === 'kill' ? 'sell' : ''}" data-act="aslipos" data-kode="${x.s}"><b>${x.s}</b><b>${x.q ? rp(x.nilai) : ''}</b><small>${x.q ? [lotKata(x.q), t.nilai > 0 && pegang.length > 1 ? `${pct((x.nilai / t.nilai) * 100, 0).replace('+', '')} alokasi` : '', AS.ts?.[x.s]].filter(Boolean).join(', ') : 'Posisi ditutup'}</small>${pl ? `<small class="${warnaUang(pl.u)}">${plus(pl.u)} (${pct(pl.pct)})</small>` : '<small>P/L tidak ada</small>'}${x.salah ? '<span class="pesan turun">Penjualan melebihi jumlah saham. Ketuk untuk koreksi.</span>' : ''}${!x.q ? '' : p ? `<span class="pesan">${p}</span>` : garisan({ cut: x.sl.h / 100 }, BY[x.s].p)}</button>`; };
  $('#v-dompet').innerHTML = `<header class="atas"><h1>Portofolio</h1>${TEMUKAN.tombol}<button class="ikon" data-act="settings" aria-label="Pengaturan">${ICON.gear}</button></header><div class="isi">${sakelarDompet()}
  ${!ada ? '<section class="bagian"><h2>Belum ada transaksi</h2><p class="keterangan" style="margin-top:.35rem">Catat saham, lot, dan tanggal transaksi dari sekuritas. Tersimpan di HP ini saja.</p><button class="pil emas lebar" data-act="aslibeli" style="margin-top:.9rem">Catat pembelian</button><button class="tautan" data-act="tempel" style="margin-top:.3rem">Tempel riwayat transaksi</button></section>'
    : tahan ? `<section class="bagian"><h2>${RWgagal ? 'Data historis belum bisa dimuat' : 'Memuat data historis'}</h2><p class="keterangan" style="margin-top:.35rem">Nilai ditampilkan setelah data dividen dan stock split termuat. Riwayat transaksi aman.</p>${RWgagal ? '<button class="pil" data-act="asliulang" style="margin-top:.8rem">Coba lagi</button>' : ''}</section>`
      : `<section class="bagian"><p class="kecil diam">Market value</p><div class="total">${rp(t.nilai)}</div><p style="margin-top:.25rem"><b class="${warnaUang(t.untung)}">${t.untung < 0 ? 'Rugi' : 'Untung'} ${rp(Math.abs(t.untung))} (${pct(t.pct)})</b></p>${PLG.wadah()}${tombol}<details class="lipat"><summary><b>Rincian nilai</b></summary><dl class="rinci"><dt>Cost basis<small>Termasuk fee beli ${feeKata('b')}</small></dt><dd>${rp(t.modal)}</dd><dt>Market value<small>Setelah fee jual ${feeKata('s')}</small></dt><dd>${rp(t.nilai)}</dd><dt>Dividen<small>Estimasi setelah pajak 10%</small></dt><dd>${rp(t.dividen)}</dd>${t.jual ? `<dt>Realized P/L</dt><dd class="${warnaUang(t.terjual)}">${plus(t.terjual)}</dd>` : ''}<dt>Total P/L${t.jual ? `<small>Terhadap total pembelian ${rp(t.beli)}</small>` : ''}</dt><dd class="${warnaUang(t.untung)}">${plus(t.untung)}</dd></dl>${tanpa.length ? `<p class="halus" style="margin-top:0">Harga ${tanpa.join(', ')} tidak tersedia, dihitung sebesar cost basis.</p>` : ''}${lama.length ? `<p class="halus" style="margin-top:0">${lama.join(', ')} tidak diperdagangkan, memakai harga terakhir.</p>` : ''}</details></section>`}
  ${XRAY.pintu()}${!tahan && pegang.length ? `<section class="bagian"><div class="kepala"><h2>Posisi terbuka</h2>${pegang.length > 1 && pegang.some((x) => x.sl) ? '<span class="kecil diam">Terdekat ke stop loss</span>' : ''}</div><div class="penuh">${POSISI.urutan(pegang, BY).map(baris).join('')}</div></section>${risikoDompet(LR, t.nilai)}` : ''}
  ${ada && !tahan ? DIVIDEN.bagian(l) : ''}
  ${ada && !tahan ? XRAY.banding() : ''}
  ${!tahan && habis.length ? `<section class="bagian"><div class="kepala"><h2>Posisi ditutup</h2></div><div class="penuh">${habis.map(baris).join('')}</div></section>` : ''}
  ${pantauDompet()}${dataPorto()}</div>`; EDGE.muat(); if (!tahan) gambarRisiko(LR, t.nilai); DIVIDEN.pasang(); PLG.pasang();
}
/* Hanya stop loss (invalidation price) yang dipasang sendiri, dan Kill Switch dari closing terakhir, yang memicu tindakan. Hasil: [sell | kill | tanpa | lain | '', kalimat]
   sell: di bawah invalidation price. kill: di bawah Anchored Accumulation Cost dengan volume jual, atau Trap Risk High (edge.js) */
function statusRiil(x) {
  const b = BY[x.s]; if (!b) return ['lain', 'Harga tidak tersedia']; if (b.old) return ['lain', 'Tidak diperdagangkan']; const h = x.sl ? x.sl.h / 100 : 0; if (!h || b.p >= h) { const k = EDGE.kill(x.s); return k.length ? ['kill', `Kill Switch. ${k.join('. ')}.`] : h ? ['', ''] : ['tanpa', 'Tanpa stop loss']; }
  return ['sell', final(b) ? `Kill Switch. Closing ${num(b.p)}, stop loss ${num(h)}. ${kataExit(b)}` : `Last ${num(b.p)}, stop loss ${num(h)}. ${kataTunggu(b)}`];
}
const posisiRiil = (s) => (asliAda() && !kurangRiwayat() && AS.tx.some((t) => t.s === s) ? ASLI.hitung(AS, bahan()).l.find((x) => x.s === s && x.q > 0) || null : null);
// Waktu harga di belakang kesimpulan. Hari bursa yang terlewat disebut, supaya harga lama tidak terbaca sebagai harga hari ini
const waktuHarga = (b) => { const n = missed(b.day); return `${final(b) ? `Closing ${day(b.day)}` : `Last ${day(b.day)}, ${jam((b.sb && DATA.jalan) || DATA.at)}`}: ${rp(b.p)}${n > 0 ? `. Tertinggal ${n} hari bursa` : ''}.`; };
// Bagian atas lembar: kesimpulan, tindakan, penggaris. st: jenis dari statusRiil
function putusPosisi(x, b, st) {
  const sl = x.sl ? `stop\u00a0loss\u00a0${num(x.sl.h / 100)}` : '', kata = !b ? ['netral', 'Harga tidak tersedia.', 'Nilai dihitung sebesar cost basis.'] : b.old ? ['netral', 'Tidak diperdagangkan.', `Harga terakhir ${tglPanjang(b.day)}: ${rp(b.p)}.`]
    : st === 'sell' ? ['hindari', `Di bawah ${sl}. ${final(b) ? kataExit(b) : kataTunggu(b)}`, waktuHarga(b)] : st === 'kill' ? ['pantau', 'Kill Switch aktif.', `${EDGE.kill(x.s).join('. ')}.${EDGE.hari() === hariData() ? ` Closing ${tglPanjang(EDGE.hari())}.` : ''}`] : st === 'tanpa' ? ['hindari', 'Tanpa stop loss.', waktuHarga(b)] : [POSISI.rugiBesar(x) ? 'pantau' : 'menarik', POSISI.rugiBesar(x) ? `Di atas ${sl}.` : `Sesuai plan, di atas ${sl}.`, waktuHarga(b)];
  const jual = st === 'kill' ? `<div class="duo pos-aksi"><button class="pil emas" data-act="stoplembar" data-kode="${x.s}">${x.sl ? 'Ubah' : 'Pasang'} stop loss</button><button class="pil" data-act="aslijual" data-kode="${x.s}">Catat penjualan</button></div><p class="keterangan kecil">${EDGE.killKet()}</p>` : st === 'sell' ? `<div class="duo pos-aksi"><button class="pil emas" data-act="aslijual" data-kode="${x.s}">Catat penjualan</button><button class="pil" data-act="stoplembar" data-kode="${x.s}">Ubah stop loss</button></div><p class="keterangan kecil">Hanya mencatat. Order jual tetap lewat aplikasi sekuritas.</p>` : st === 'tanpa' ? `<button class="pil emas lebar pos-aksi" data-act="stoplembar" data-kode="${x.s}">Pasang stop loss</button>` : '';
  return `<p class="putus pos-putus ${kata[0]}"><b>${kata[1]}</b> ${kata[2]}</p>${jual}${b ? garisPosisi(x, b, st) : ''}`;
}
// Tulisannya berurutan seperti titiknya di garis, dalam kolom sendiri, jadi tidak pernah bertabrakan walau harganya berdekatan
function garisPosisi(x, b, st) {
  const avg = x.modal / x.q, cut = x.sl ? x.sl.h / 100 : null, t1 = b.old || st === 'sell' ? 0 : targetMilik(b, avg), l = [['bt', 'Stop loss', cut], ['av', 'Average', avg], ['', 'Last', b.p], ['tg', 'Target (plan)', t1]].filter((k) => k[2] > 0).sort((p, q) => p[2] - q[2]);
  return `<div class="pos-garis">${garisan({ cut, t1: t1 || null }, b.p, { polos: true, avg })}<div class="pos-ket">${l.map(([w, n, v]) => `<span><i class="${w}"></i>${n}<strong>${num(n === 'Average' ? Math.round(v) : v)}</strong></span>`).join('')}</div></div>`;
}
function angkaPosisi(x, b, st) {
  const { u } = POSISI.PL(x) || {}, kata = (v) => (v < 0 ? 'Rugi' : 'Untung'), baris = (n, v, m, k) => `<div><dt>${n}</dt><dd class="${warnaUang(v)}">${plus(v)} (${pct((v / (m || 1)) * 100)})</dd><dd class="ket">${k}</dd></div>`, isi = [x.dividen ? 'dividen' : '', x.jual ? 'realized' : ''].filter(Boolean).join(' dan ');
  const total = x.q ? (isi ? baris('Total P/L', x.untung, x.beli, `Termasuk ${isi}, dari total pembelian ${rp(x.beli)}`) : '') : baris('Total P/L', x.untung, x.beli, `Dari total pembelian ${rp(x.beli)}, setelah fee`); if (!x.q) return total; if (u == null) return '<div><dt>P/L berjalan</dt><dd>Tidak ada</dd></div>';
  const h = x.sl && b && !b.old && st !== 'sell' ? POSISI.hasil(x, x.sl.h) : null, j = h && POSISI.jarak(x.sl.h, b.p);
  return `${baris(`${kata(u)} berjalan`, u, x.modal, `Dari modal ${rp(x.modal)}, setelah fee`)}${h ? baris(`${kata(h.u)} jika kena stop`, h.u, x.modal, `Dari modal, sebelum slippage. Jarak ${F1.format(j)}%${b.x && b.x.at > 0 ? `, ${F1.format(j / b.x.at)}x ATR` : ''}`) : ''}${total}`;
}
function barisSejak(s) {
  const r = POSISI.sejakBeli(AS, bahan(), s); if (!r) return ''; const k = [r.tahap ? 'IHSG dengan tanggal dan nominal transaksi yang sama' : '', r.jual ? 'termasuk yang sudah dijual' : '', r.dividen ? 'di luar dividen' : ''].filter(Boolean).join(', ');
  return `<p class="pos-sejak">Sejak beli ${tglPanjang(r.t)}: <b class="${kls(r.saham)}">${pct(r.saham)}</b>, IHSG&nbsp;<b class="${kls(r.ihsg)}">${pct(r.ihsg)}</b>${k ? `<small>${k[0].toUpperCase()}${k.slice(1)}.</small>` : ''}</p>`;
}
function posAsli(s) {
  bacaAsli(); const { l } = ASLI.hitung(AS, bahan()), x = l.find((z) => z.s === s); if (!x) { openSheet.mundur = openSheet.kiri = false; return closeSheet(); } const b = BY[s], tx = AS.tx.filter((t) => t.s === s).sort((a, c) => (a.t < c.t ? 1 : a.t > c.t ? -1 : 0)), terbit = ((RW && RW.d[s] && RW.d[s].r) || []).map((z) => z[0]).filter((d) => tx.length && d > tx.at(-1).t && x.q).at(-1), tahan = kurangRiwayat(), st = x.q ? statusRiil(x)[0] : '';
  openSheet(`<h2>${esc(s)}</h2><p class="keterangan">${b ? `${esc(b.n)}. ` : ''}${x.q ? lotKata(x.q) : 'Posisi ditutup'}</p>
  ${tahan ? '<p class="keterangan" style="margin-top:.8rem">Data historis belum termuat.</p>' : `${x.q ? putusPosisi(x, b, st) : ''}<dl class="pos-angka">${angkaPosisi(x, b, st)}</dl>${x.q ? barisSejak(s) : ''}${x.q && b && x.sl && st !== 'sell' && st !== 'kill' ? `<button class="tautan" data-act="stoplembar" data-kode="${s}">Ubah stop loss</button>` : ''}${x.q ? pilihTesis('pa-ts', AS.ts?.[s] || '', s) : ''}<details class="lipat" style="margin-top:.8rem"><summary><b>Rincian nilai</b></summary><dl class="rinci">${x.q ? `<dt>Cost basis<small>Average ${rp(x.modal / x.q)}, termasuk fee</small></dt><dd>${rp(x.modal)}</dd><dt>Market value<small>Setelah fee jual</small></dt><dd>${rp(x.nilai)}</dd>` : ''}${x.sl ? `<dt>Invalidation price (stop loss)<small>${x.sl.ubah ? 'Disesuaikan stock split atau dividen' : `Dipasang ${tglPanjang(x.sl.at)}`}</small></dt><dd>${num(x.sl.h / 100)}</dd>` : ''}${x.jual ? `<dt>Realized P/L</dt><dd>${plus(x.terjual)}</dd>` : ''}<dt>Dividen<small>Estimasi setelah pajak 10%</small></dt><dd>${rp(x.dividen)}</dd></dl></details>`}
  ${x.q && b && !tahan ? analisisPosisi(s, { u: x.nilai - x.modal }) : ''}
  <h2>Riwayat transaksi</h2><p class="keterangan kecil">Ketuk untuk mengubah atau menghapus.</p><div class="penuh asli-daftar">${tx.map((t) => `<button class="lapis" data-act="asliubah" data-id="${t.id}"><b>${t.a === 'beli' ? 'Beli' : 'Jual'} ${lotKata(t.q)}</b><b>${rp(t.a === 'beli' ? ASLI.bayar(t.q, t.h) : ASLI.terima(t.q, t.h))}</b><small>${tglPanjang(t.t)}</small><small>Rp${hargaKata(t.h)} per saham</small>${x.salah && x.salah.id === t.id ? `<span class="pesan turun">Saldo tanggal itu ${lotKata(x.salah.punya)}. Transaksi ini tidak dihitung.</span>` : ''}</button>`).join('')}</div>
  ${x.pecah.length ? `<h2>Stock split</h2><div class="asli-daftar">${x.pecah.map((p) => `<p class="keterangan">${tglPanjang(p.t)}: ${F0.format(p.dari)} menjadi ${F0.format(p.jadi)} saham.</p>`).join('')}</div>` : ''}
  ${terbit ? `<h2>Rights issue</h2><p class="keterangan">${tglPanjang(terbit)}: ${s} rights issue. Jika ditebus, catat sebagai pembelian. Hasil penjualan HMETD belum dihitung.</p>` : ''}
  ${x.dvl.length ? `<details class="lipat"><summary><b>Dividen diterima</b></summary><p class="keterangan">Dihitung per ex-date. Pembayaran umumnya beberapa minggu kemudian.</p><div class="penuh asli-daftar">${x.dvl.slice().reverse().map((d) => `<div class="lapis"><b>${tglPanjang(d.t)}</b><b>${rp(d.b)}</b><small>${lotKata(d.q)}</small><small>Rp${hargaKata(Math.round(d.rp * 100))} per saham</small></div>`).join('')}</div></details>` : ''}
  <div class="duo" style="margin-top:1.1rem"><button class="pil" data-act="aslibeli" data-kode="${s}">Catat pembelian</button>${x.q && (tahan || (st !== 'sell' && st !== 'kill')) ? `<button class="pil" data-act="aslijual" data-kode="${s}">Catat penjualan</button>` : ''}</div>${b ? `<button class="tautan" data-open="${s}" style="margin-top:.5rem">Lihat halaman ${s}</button>` : ''}`, { label: 'Posisi asli ' + s, ulang: () => posAsli(s) });
}

/* ---------- stop loss: pengingat di HP ini, bukan order ---------- */
let ST = null; // { s, l: usulan, lama: stop loss yang berlaku (sen) atau 0 }
function stopLembar(s) {
  bacaAsli(); const x = posisiRiil(s), b = BY[s]; if (!x || !b) return toast(kurangRiwayat() ? 'Data historis belum termuat' : 'Posisi ini sudah ditutup'); $('#toast').classList.remove('on');
  const plan = b.plan && b.v !== 'hindari' ? b.plan.cut : 0, h = riwayatStop[s]?.at === DATA.at ? riwayatStop[s] : null; const avg = POSISI.impas(x), lantai = ASLI.lantaiRugi(avg), lewat = x.sl && x.sl.h >= b.p * 100, batas = POSISI.lewatBatas(x, b.p); ST = { s, plan, avg, dv: x.dvSisa > 0, l: ASLI.usulStop(b.p, { plan, avg, dv: x.dvSisa > 0, lantai: h ? h.lantai : 0 }), lama: x.sl ? x.sl.h : 0 };
  // Usulan yang jaraknya kurang dari 1 ATR hampir pasti kena besok, jadi tidak diisikan
  const usul = ST.l.find((u) => u.awal), awal = lewat || batas && !x.sl ? 0 : x.sl ? fraksi(b, x.sl.h / 100) : usul && (1 - usul.h / b.p) * 100 >= ((b.x && b.x.at) || 0) ? usul.h : 0;
  const mepet = !awal && !batas && !lewat && !!usul, kepala = batas ? 'Batas rugi 15% sudah lewat.' : lewat ? `Stop loss ${num(x.sl.h / 100)} sudah tembus.` : '', dv = avg < x.modal / x.q - .5;
  openSheet(`<h2>Stop loss ${esc(s)}</h2><p class="keterangan">Last price ${rp(b.p)}. Average ${rp(x.modal / x.q)}${dv ? `, ${rp(avg)} setelah dividen` : ''}.</p>${kepala ? `<p class="putus hindari" style="margin-top:.8rem"><b>${kepala}</b> ${!batas ? 'Exit, reduce, atau pasang stop loss baru.' : lantai < b.p ? `Exit, reduce, atau hold dengan stop loss minimal ${num(lantai)}, rugi 20%.` : 'Exit, reduce, atau hold.'}</p><button class="pil lebar" data-act="aslijual" data-kode="${esc(s)}" style="margin-top:.6rem">Catat penjualan</button>` : ''}<div class="sl-u" id="slp"></div>
  <label class="uang" style="margin-top:.8rem">Rp<input id="slh" inputmode="decimal" autocomplete="off" aria-label="Harga stop loss" aria-describedby="slk" value="${awal ? F0.format(awal) : ''}"></label><p class="keterangan" id="slk" style="margin-top:.6rem" aria-live="polite"></p><button class="pil emas lebar" id="slb" data-act="stopsimpan" style="margin-top:.8rem">Simpan stop loss</button>${x.sl ? '<button class="tautan" data-act="stophapus" style="margin-top:.3rem">Hapus stop loss</button>' : ''}
  <p class="halus">Stop loss membatasi rugi, tidak menambah return. Harga jual bisa di bawah level.</p><p class="halus" style="margin-top:.4rem">Pengingat saja, tidak ada order ke sekuritas.</p>`, { label: 'Stop loss ' + s, ulang: () => stopLembar(s) }); ST.mepet = mepet; kepingStop(!h); kataStop(); if (!h) lantaiStop(s);
}
// Support dibaca dari riwayat harga, jadi menyusul. Tempatnya disediakan supaya tombol di bawahnya tidak bergeser
const riwayatStop = {};
async function lantaiStop(s) { const at = DATA.at; let lantai = 0; try { const h = await loadHist(s), z = (h.z || []).find((x) => x.j === 'b'); lantai = z ? z.lo / (h.q || 1) : 0; riwayatStop[s] = { at, lantai }; } catch (e) {} if (!ST || ST.s !== s || !$('#slp')) return; ST.l = ASLI.usulStop(BY[s].p, { plan: ST.plan, avg: ST.avg, dv: ST.dv, lantai }); kepingStop(); kataStop(); }
// Tiap pilihan memuat hasilnya terhadap modal, karena persen di namanya dihitung dari harga sekarang
const dariLast = (u) => /%$/.test(u.n);
const kepingStop = (tunggu) => { const x = posisiRiil(ST.s); $('#slp').innerHTML = `${ST.l.length || tunggu ? '<p><span>Usulan</span><span>Harga</span><span>P/L dari modal</span></p>' : ''}${ST.l.map((u) => { const r = x && POSISI.hasil(x, u.h * 100); return `<button data-act="stopusul" data-h="${u.h}" aria-pressed="false"><span>${u.n}${dariLast(u) ? ' dari last' : ''}</span><b>${num(u.h)}</b><b class="${r ? warnaUang(r.u) : ''}">${r ? pct(r.pct) : '–'}</b></button>`; }).join('')}${tunggu ? '<button disabled><span>Support</span><b>–</b><b>–</b></button>' : ''}`; };
function kataStop() {
  const e = $('#slk'), x = ST && posisiRiil(ST.s), b = ST && BY[ST.s]; if (!e || !x || !b) return null; const h = seratus($('#slh').value), c = ASLI.cekStop(h, b.p); $$('#slp [data-h]').forEach((k) => k.setAttribute('aria-pressed', +k.dataset.h * 100 === h)); $('#slb').disabled = !!c.salah; if (ST.yakin !== h) { ST.yakin = 0; $('#slb').textContent = 'Simpan stop loss'; }
  if (c.salah) { e.textContent = { kosong: ST.mepet ? 'Jarak usulan kurang dari 1 ATR, isi harga sendiri.' : 'Isi harga stop loss.', atas: `Harus di bawah last price ${num(b.p)}.`, fraksi: `Tidak sesuai fraksi harga. Terdekat ${num(c.dekat)}.` }[c.salah]; return null; }
  const { u: r, pct: persen } = POSISI.hasil(x, h), u = !ST.lama && ST.l.find((k) => k.h * 100 === h), turun = ST.lama > h && ASLI.terima(x.q, ST.lama) - ASLI.terima(x.q, h);
  e.textContent = `${u ? `Usulan ${u.n}, belum tersimpan. ` : ''}Jarak ${F1.format(c.jarak)}%. ${r < 0 ? 'Rugi' : 'Untung'} jika kena: ${rp(Math.abs(r))} (${pct(persen)} dari modal), belum termasuk slippage.${dalam(h) ? ' Melewati batas rugi 20%.' : ''}${turun ? ` Turun dari ${num(ST.lama / 100)}. Potensi rugi bertambah ${rp(turun)}.` : ''}`; return h;
}
// Stop loss di bawah batas rugi 20%
const dalam = (h) => h < ASLI.lantaiRugi(ST.avg) * 100;
// Hanya medan saham itu yang ditulis; catatan yang berubah di jendela lain tetap utuh
function tulisStop(s, x, kata) {
  bacaAsli(); const dulu = AS.sl && AS.sl[s], pasang = (v) => { bacaAsli(); const oke = tulisAsli(ASLI.pasangStop(AS, s, v)); segarAsli(); return oke; }, oke = pasang(x); buzz(12); ST = null; if (tumpuk.length) history.back(); else closeSheet();
  toast(oke ? kata : PENUH, 'Batalkan', () => { pasang(dulu); if (isOpen && kini && kini.label.startsWith('Posisi asli ')) kini.ulang(); toast('Perubahan dibatalkan'); });
}
// Tanggalnya hari data, karena usulannya dari harga hari itu. Posisi yang dibuka sesudahnya memakai tanggal bukanya
function stopSimpan() { const h = kataStop(); if (!h) return; if ((ST.lama > h || dalam(h)) && (ST.yakin !== h || Date.now() - ST.kapan < 500)) { if (ST.yakin !== h) { ST.yakin = h; ST.kapan = Date.now(); $('#slb').textContent = ST.lama > h ? 'Konfirmasi, turunkan stop loss' : 'Konfirmasi, rugi di atas 20%'; buzz(20); } return; } const s = ST.s, x = posisiRiil(s), d = hariData(); tulisStop(s, { h, at: d > x.buka ? d : x.buka }, `Stop loss ${s} di ${num(h / 100)} tersimpan`); }

/* ---------- isian ---------- */
const bursaTerakhir = () => { let t = Date.parse(wib()) - (new Date(Date.now() + 7 * 36e5).getUTCHours() < 9 ? 864e5 : 0); while (!hariBursa(t)) t -= 864e5; return new Date(t).toISOString().slice(0, 10); }; // sebelum jam 9 WIB hari ini belum ada transaksi
const riwayatHarga = {}, idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
async function ambilHarga(s) { if (riwayatHarga[s]?.at === DATA.at) return riwayatHarga[s].h; let h = null; try { const r = await fetch(`data/l/${encodeURIComponent(s)}.json`); if (r.ok) h = await r.json(); } catch (e) {} if (!h || !Array.isArray(h.c)) try { h = await loadHist(s); } catch (e) { h = null; } if (h) riwayatHarga[s] = { at: DATA.at, h }; return h; }
const awalCatat = () => (RW ? RW.ihsg[0][0] : new Date(Date.parse(hariData()) - 350 * 864e5).toISOString().slice(0, 10));
function mulaiIsi(a, s, x) { bacaAsli(); muatRiwayat(); FA = x ? { id: x.id, lama: true, a: x.a, s: x.s, lot: hargaKata(x.q), t: x.t, h: hargaKata(x.h), tangan: true } : { id: idBaru(), a, s: s || '', lot: '', t: bursaTerakhir(), h: '', tangan: false }; isiAsli(); if (FA.s) isiHarga(); }
// Thesis tag. s: kode saham bila langsung disimpan (di lembar posisi), kosong di formulir pembelian
const pilihTesis = (id, v, s = '') => `<label class="uang asli-isian ed-ts"><span>Thesis</span><select id="${id}" ${s ? `data-tesis="${esc(s)}"` : ''}><option value="">Belum diisi</option>${ASLI.TESIS.map((t) => `<option${t === v ? ' selected' : ''}>${t}</option>`).join('')}</select><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2.500 4.500 3.500 3.500 3.500-3.500"/></svg></label>`;
function isiAsli() {
  const f = FA; if (!f) return closeSheet(); f.inv ??= ''; f.sl = !!(f.s && posisiRiil(f.s)?.sl); if (f.s && f.tsk !== f.s) { f.tsk = f.s; f.ts = AS.ts?.[f.s] || ''; } $('#toast').classList.remove('on'); const beli = f.a === 'beli', b = BY[f.s], label = `${f.lama ? 'Ubah' : 'Catat'} ${beli ? 'pembelian' : 'penjualan'} asli`;
  const pegang = beli ? [] : ASLI.hitung(AS, bahan()).l.filter((x) => x.q);
  openSheet(`<h2>${f.lama ? 'Ubah' : 'Catat'} ${beli ? 'pembelian' : 'penjualan'}</h2><p class="keterangan">Sesuai konfirmasi transaksi dari sekuritas. Tidak ada order yang dikirim.</p>
  ${f.s ? `<div class="asli-saham"><span><b class="kode">${esc(f.s)}</b><small>${esc(b ? b.n : '')}</small></span>${f.lama ? '' : '<button class="tautan" data-act="asliganti">Ganti</button>'}</div>
    <label class="uang asli-isian"><span>Jumlah lot</span><input id="fa-lot" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(f.lot)}"></label>${beli ? '' : '<div class="pilihan" id="fa-punya"></div>'}
    <label class="uang asli-isian"><span>Tanggal ${beli ? 'beli' : 'jual'}</span><input id="fa-tgl" type="date" min="${awalCatat()}" max="${wib()}" value="${f.t}"></label>
    <label class="uang asli-isian"><span>Harga per saham</span><input id="fa-h" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(f.h)}"></label>
    <p class="keterangan kecil" id="fa-asal" style="margin-top:.5rem"></p>${beli && !f.lama ? `${f.sl ? '' : `<label class="uang asli-isian"><span>Invalidation price</span><input id="fa-inv" inputmode="decimal" autocomplete="off" placeholder="Opsional" value="${esc(f.inv)}"></label>`}${pilihTesis('fa-ts', f.ts)}` : ''}<p class="keterangan" id="fa-ket" aria-live="polite" style="margin-top:.6rem"></p>${beli ? '<div id="cb-f"></div>' : ''}
    <button class="pil emas lebar" data-act="aslisimpan" style="margin-top:.8rem">Simpan</button>${f.lama ? '<button class="pil lebar" data-act="aslihapus" style="margin-top:.5rem">Hapus transaksi</button>' : ''}`
    : beli ? `<label class="kotak" style="margin-top:.9rem">${ICON.cari}<input id="fa-q" type="search" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Kode atau nama saham" aria-label="Cari saham yang dibeli"></label><button class="tautan" data-act="tempel">Tempel beberapa transaksi sekaligus</button><div class="penuh asli-daftar" id="fa-hasil"></div>`
      : `<div class="penuh asli-daftar">${pegang.map((x) => `<button class="lapis" data-act="aslikode" data-kode="${x.s}"><b>${x.s}</b><b>${lotKata(x.q)}</b><small>${esc(BY[x.s] ? BY[x.s].n : '')}</small><small></small></button>`).join('')}</div>`}`, { label, ulang: isiAsli });
  if (!f.s) hasilAsli(); else { asalHarga(); kataAsli(); }
}
function hasilAsli() {
  const e = $('#fa-hasil'); if (!e) return; const q = $('#fa-q').value.trim().toLowerCase(), l = [...DATA.stocks, ...LAIN.semua()].filter((s, i, a) => s.mk === 'id' && BY[s.s] === s && (!q || s.s.toLowerCase().startsWith(q) || s.n.toLowerCase().includes(q))).sort((a, b) => (q ? b.s.toLowerCase().startsWith(q) - a.s.toLowerCase().startsWith(q) : 0) || b.val - a.val).slice(0, q ? 8 : 6);
  e.innerHTML = l.length ? l.map((s) => `<button class="lapis" data-act="aslikode" data-kode="${s.s}"><b>${s.s}</b><b>${num(s.p)}</b><small>${esc(s.n)}</small><small></small></button>`).join('') : `<p class="keterangan" style="padding:.7rem var(--tepi)">Tidak ditemukan. Cakupan: ${DATA.stocks.filter((s) => s.mk === 'id').length + LAIN.jumlah()} emiten BEI.</p>`;
}
// Harga penutupan tanggal itu mengisi sendiri, kecuali kamu sudah menulis harganya
async function isiHarga() {
  const f = FA, s = f.s, h = await ambilHarga(s); await muatRiwayat(); if (FA !== f || f.s !== s) return; const b = BY[s]; f.tutup = null;
  if (ASLI.tglSah(f.t)) { if (b && f.t >= b.day) f.tutup = { t: b.day, p: b.p, pas: true, kini: true }; else if (RW || !h) f.tutup = ASLI.hargaHari(h, f.t, RW && RW.d[s]); else if (Date.parse(f.t) >= Date.parse(hariData()) - 360 * 864e5) f.tutup = ASLI.hargaHari(h, f.t, { p: ((b && b.pecah) || []).map(([d, k]) => [d, k, 1]) }); }
  if (!f.tangan) { f.h = f.tutup ? F0.format(f.tutup.p) : ''; const e = $('#fa-h'); if (e) e.value = f.h; } asalHarga(); kataAsli();
}
function asalHarga() {
  const e = $('#fa-asal'), f = FA; if (!e || !f) return; const u = f.tutup, sesudah = f.s && ASLI.tglSah(f.t) ? ASLI.faktaDari(bahan(), f.s).pecah.filter(([d]) => d > f.t) : [];
  e.innerHTML = `${!u ? 'Harga tanggal itu tidak tersedia, isi dari konfirmasi sekuritas.' : `${u.kini ? 'Harga terakhir' : 'Closing'} ${tglPanjang(u.t)}: Rp${F0.format(u.p)}.${!u.kini && u.t !== f.t ? ' Bursa libur di tanggal terpilih.' : ''}${u.pas ? '' : ' Estimasi, cocokkan dengan konfirmasi sekuritas.'} Ubah jika harga eksekusi berbeda.`}${sesudah.length ? `<br><b>Stock split ${sesudah.map(([d]) => tglPanjang(d)).join(' dan ')}.</b> Isi lot dan harga sebelum split, penyesuaian otomatis.` : ''}`;
  const p = $('#fa-punya'); if (p) { const n = ASLI.tglSah(f.t) ? ASLI.punya(AS, bahan(), f.s, f.t, f.id) : 0; p.innerHTML = n ? `<button class="keping" data-act="aslisemua" data-n="${n}">Semua, ${lotKata(n)}</button>` : '<span class="keterangan kecil">Tidak ada saldo di tanggal itu.</span>'; }
}
const bacaIsi = () => ({ id: FA.id, s: FA.s, a: FA.a, t: FA.t, q: seratus(FA.lot), h: seratus(FA.h) });
function kataAsli(galat) {
  CEKBELI.formulir(); const e = $('#fa-ket'); if (!e || !FA) return; e.classList.toggle('turun', !!galat); if (galat) { e.textContent = galat; return; } const x = bacaIsi(); if (!x.q || !x.h || !Number.isSafeInteger(x.q * x.h) || (x.q * x.h) / 100 > 1e15) { e.textContent = ''; return; }
  const k = ASLI.kotor(x.q, x.h), n = x.a === 'beli' ? ASLI.bayar(x.q, x.h) : ASLI.terima(x.q, x.h); e.innerHTML = `${x.a === 'beli' ? 'Total bayar' : 'Total terima'} <b>${rp(n)}</b>, termasuk fee ${x.a} ${feeKata(x.a === 'beli' ? 'b' : 's')} (${rp(Math.abs(n - k))}).`;
}
const selesaiAsli = (s) => { const ada = AS.tx.some((x) => x.s === s); FA = null; if (ada && tumpuk.length) history.back(); else closeSheet(); segarAsli(); };
const batalAsli = (dulu) => () => { tulisAsli(dulu); if (isOpen && kini && kini.label.startsWith('Posisi asli ')) kini.ulang(); segarAsli(); toast('Perubahan dibatalkan'); };
function simpanAsli() {
  const f = FA; if (!f) return; const x = bacaIsi(), tolak = (t) => { kataAsli(t); buzz(20); }, sah = ASLI.tglSah(x.t);
  if (!x.q) return tolak('Isi jumlah lot.'); if (!sah || x.t > wib()) return tolak('Tanggal tidak valid, maksimum hari ini.'); if (x.t < awalCatat()) return tolak(`Tanggal paling awal ${tglPanjang(awalCatat())}.`); if (!x.h) return tolak('Isi harga per saham.');
  // Invalidation price: di bawah harga beli dan sesuai fraksi harga BEI. Boleh sudah di atas harga sekarang; Kill Switch langsung aktif
  const inv = x.a === 'beli' && !f.lama && !f.sl && String(f.inv).trim() ? seratus(f.inv) : null; if (inv != null) { const c = ASLI.cekStop(inv, x.h / 100); if (c.salah) return tolak({ kosong: 'Invalidation price tidak valid.', atas: `Invalidation price harus di bawah harga beli ${hargaKata(x.h)}.`, fraksi: `Invalidation price tidak sesuai fraksi harga. Terdekat ${num(c.dekat)}.` }[c.salah]); }
  bacaAsli(); let baru = ASLI.pasang(AS, x); // posisi lama sudah habis dijual: invalidation price-nya tidak diwariskan ke pembelian baru di hari yang sama
  if (x.a === 'beli' && !f.lama && !inv && AS.sl?.[x.s] && !kurangRiwayat() && !posisiRiil(x.s)) baru = ASLI.pasangStop(baru, x.s, null); if (inv) baru = ASLI.pasangStop(baru, x.s, { h: inv, at: x.t }); if (x.a === 'beli' && !f.lama) baru = ASLI.pasangTesis(baru, x.s, f.ts); const kunci = JSON.stringify(x); if (!ASLI.bersih(baru)) return tolak(x.a === 'jual' ? 'Tidak ada saldo saham di tanggal itu.' : asliAda() && AS.tx.some((t) => t.id === x.id) ? 'Ada penjualan sebelum tanggal ini.' : 'Nilai terlalu besar.');
  const salah = ASLI.periksa(baru, bahan(), x.s); if (salah && !(ASLI.periksa(AS, bahan(), x.s) && salah.id !== x.id)) return tolak(salah.id === x.id ? (salah.punya ? `Saldo di tanggal itu ${lotKata(salah.punya)}.` : 'Tidak ada saldo saham di tanggal itu.') : `Penjualan ${tglPanjang(salah.t)} menjadi melebihi saldo. Koreksi transaksi itu lebih dulu.`);
  // Dua hal yang sering keliru ditanyakan sekali, tidak dilarang
  if (f.yakin !== kunci) { const p = f.tutup && f.tutup.p * 100; if (p && Math.abs(x.h / p - 1) > .1) { f.yakin = kunci; return tolak(`Harga ${F0.format(Math.abs(x.h / p - 1) * 100)}% ${x.h > p ? 'di atas' : 'di bawah'} closing Rp${F0.format(f.tutup.p)}. Tekan Simpan lagi untuk konfirmasi.`); } if (AS.tx.some((t) => t.id !== x.id && t.s === x.s && t.a === x.a && t.t === x.t && t.q === x.q && t.h === x.h)) { f.yakin = kunci; return tolak('Transaksi identik sudah ada. Tekan Simpan lagi untuk konfirmasi.'); } }
  const dulu = AS, oke = tulisAsli(baru); buzz(12); selesaiAsli(x.s); const p = oke && !f.lama && x.a === 'beli' && BY[x.s] && !BY[x.s].old && posisiRiil(x.s); toast(oke ? (f.lama ? 'Transaksi diubah' : `${x.a === 'beli' ? 'Pembelian' : 'Penjualan'} ${x.s} dicatat`) : PENUH, ...(p && !p.sl ? ['Pasang stop loss', () => stopLembar(x.s)] : []), 'Batalkan', batalAsli(dulu));
}
function hapusAsli(b) {
  const f = FA; if (!f) return; bacaAsli(); const x = AS.tx.find((t) => t.id === f.id); if (!x) return selesaiAsli(f.s); const baru = ASLI.buang(AS, f.id);
  if (!ASLI.bersih(baru) || (ASLI.periksa(baru, bahan(), x.s) && !ASLI.periksa(AS, bahan(), x.s))) return kataAsli('Saham dari transaksi ini sudah terjual. Ubah penjualannya lebih dulu.');
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tekan lagi untuk menghapus'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Hapus transaksi'; } }, 3000); return; }
  const dulu = AS, oke = tulisAsli(baru); buzz(12); selesaiAsli(x.s); toast(oke ? 'Transaksi dihapus' : PENUH, 'Batalkan', batalAsli(dulu));
}

Object.assign(ACT, {
  aslibeli: (b) => mulaiIsi('beli', b.dataset.kode), aslijual: (b) => mulaiIsi('jual', b.dataset.kode), aslipos: (b) => posAsli(b.dataset.kode), asliubah: (b) => { const x = bacaAsli().tx.find((t) => t.id === b.dataset.id); if (x) mulaiIsi(x.a, x.s, x); },
  aslikode: (b) => { FA.s = b.dataset.kode; FA.tangan = false; FA.h = ''; isiAsli(); isiHarga(); }, asliganti: () => { FA.s = ''; isiAsli(); $('#fa-q')?.focus({ preventScroll: true }); }, aslisemua: (b) => { FA.lot = $('#fa-lot').value = hargaKata(+b.dataset.n); kataAsli(); buzz(5); }, aslisimpan: simpanAsli, aslihapus: hapusAsli, asliulang: () => muatRiwayat(true),
  stoplembar: (b) => stopLembar(b.dataset.kode), stopusul: (b) => { $('#slh').value = F0.format(+b.dataset.h); kataStop(); buzz(4); }, stopsimpan: stopSimpan, stophapus: () => tulisStop(ST.s, null, `Stop loss ${ST.s} dihapus`),
  kemode: (b) => { const k = b.dataset.k; go('dompet'); setTimeout(() => $(`[data-seg=dompet] [data-v=${k}]`)?.click(), 60); },
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-seg=dompet] button'); if (!b || b.dataset.v === manaDompet) return; const i = +(manaDompet === 'asli'); manaDompet = b.dataset.v; store.set('dompetmana', manaDompet); dompet(); $('#v-dompet').scrollTop = 0; const s = $('[data-seg=dompet]'); s.style.setProperty('--i', i); s.offsetWidth; s.style.setProperty('--i', 1 - i); $(`[data-v=${manaDompet}]`, s).focus({ preventScroll: true }); });
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'fa-q') return hasilAsli(); if (t.id === 'slh') return kataStop(); if (!FA) return; if (t.id === 'fa-lot') FA.lot = t.value; else if (t.id === 'fa-h') { FA.h = t.value; FA.tangan = !!t.value.trim(); } else if (t.id === 'fa-tgl') { FA.t = t.value; isiHarga(); return; } else if (t.id === 'fa-inv') { FA.inv = t.value; return; } else if (t.id === 'fa-ts') { FA.ts = t.value; return; } else return; kataAsli(); });
// Thesis di lembar posisi langsung tersimpan
document.addEventListener('change', (e) => { const s = e.target.dataset?.tesis; if (!s) return; bacaAsli(); const oke = tulisAsli(ASLI.pasangTesis(AS, s, e.target.value)); buzz(5); segarAsli(); toast(oke ? 'Thesis tersimpan' : PENUH); });

/* ---------- fee broker, cadangan, dan reset ---------- */
const dataPorto = () => `<section class="bagian" id="pf-data"><h2>Data portofolio</h2><p class="keterangan kecil">Tersimpan di perangkat ini saja.${statusCadangan().ada ? ` Export: <span class="cad-k">${kataCadangan()}</span>.` : ''}</p>${PRE ? '' : '<div class="duo" style="margin-top:.7rem"><button class="pil" data-act="export">Export JSON</button><button class="pil" data-act="import">Import JSON</button></div>'}<button class="lanjut" data-act="feeatur" style="margin-top:.5rem"><b>Fee broker</b><span>Beli ${feeKata('b')}, jual ${feeKata('s')}</span></button>${asliAda() ? '<button class="tautan" data-act="aslireset">Reset portofolio riil</button>' : ''}</section>`;
function feeLembar() {
  bacaAsli(); const f = ASLI.fee(), isian = (id, n, v) => `<label class="uang asli-isian"><span>${n}</span><input id="${id}" inputmode="decimal" autocomplete="off" value="${F2.format(v / 100)}"></label>`;
  openSheet(`<h2>Fee broker</h2><p class="keterangan">Persen dari nilai transaksi. Fee jual termasuk pajak final 0,1%. Dibulatkan ke 2 desimal.</p>${isian('fe-b', 'Fee beli (%)', f.b)}${isian('fe-s', 'Fee jual (%)', f.s)}<p class="keterangan turun" id="fe-k" aria-live="polite" style="margin-top:.6rem"></p><button class="pil emas lebar" data-act="feesimpan" style="margin-top:.4rem">Simpan</button><button class="tautan" data-act="feedefault">Pakai default 0,15% dan 0,25%</button><p class="halus">Berlaku untuk semua transaksi riil, kalkulator, dan simulasi DCA. Portofolio simulasi tetap memakai default.</p>`, { label: 'Fee broker', ulang: feeLembar });
}
const pasangFeeBaru = (f) => { bacaAsli(); const oke = tulisAsli(ASLI.pasangFee(AS, f)); buzz(8); closeSheet(); segarAsli(); toast(oke ? `Fee broker: beli ${feeKata('b')}, jual ${feeKata('s')}` : PENUH); };
Object.assign(ACT, {
  feeatur: feeLembar, feedefault: () => pasangFeeBaru(null), feesimpan: () => { const p = (q) => { const t = $(q).value.trim().replace(/\s|%/g, '').replace(',', '.'); return /^\d+(\.\d*)?$/.test(t) ? Math.round(+t * 100) : -1; }, f = ASLI.feeSah({ b: p('#fe-b'), s: p('#fe-s') }); if (!f) { $('#fe-k').textContent = 'Fee beli 0% sampai 2%, fee jual 0,1% sampai 2%.'; buzz(20); return; } pasangFeeBaru(f); },
  aslireset: (b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tekan lagi, semua transaksi riil terhapus'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Reset portofolio riil'; } }, 4000); return; } bacaAsli(); const dulu = AS, oke = tulisAsli({ v: 1, banding: AS.banding, tx: [], ...(AS.fee ? { fee: AS.fee } : {}) }); buzz(12); segarAsli(); toast(oke ? 'Portofolio riil dikosongkan' : PENUH, 'Batalkan', batalAsli(dulu)); },
});
