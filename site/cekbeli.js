/* Cek sebelum beli: lembar dari halaman saham, dan bagian yang sama di formulir Catat pembelian. Hitungannya di cekbeli-hitung.js.
   Hanya membaca portofolio riil di HP ini. Tidak menyimpan apa pun, tidak memblokir, dan tidak meminta berkas per saham. */
'use strict';
const CEKBELI = (() => {
  let KOR = null, korAt = 0, janji = null, dicari = null; // data/kor.json; dicari: formulir yang sudah memintanya
  let S = null; // { s, lot, h: teks isian, tangan: harganya diketik, stop: stop loss yang dipilih atau null, lantai }
  const B = () => ({ ...bahan(), usd: DATA.usd }), F = (x) => `${F1.format(x)}%`, us = (s) => s.mk === 'us', satuan = (s) => (us(s) ? 'lembar' : 'lot'), harga = (s, h) => (us(s) ? money(h, 'us') : num(h));
  const lembar = (s, t) => { const q = seratus(t); return us(s) ? (q % 100 ? 0 : q / 100) : q; }, sen = (s, h) => Math.round(h * 100 * CEKBH.kurs(s, DATA.usd));
  const plan = (s) => (s.plan && s.v !== 'hindari' ? s.plan.cut : 0), terpasang = (s) => { const r = posisiRiil(s.s); return r && r.sl ? r.sl.h / 100 : 0; };

  const rugiKini = (s) => { const r = us(s) ? null : posisiRiil(s.s); return !!r && POSISI.lewatBatas(r, s.p); };

  /* ---------- isi bersama ---------- */
  // Hasil CEKBH.cek menjadi [tabel sebelum dan sesudah, catatan di bawahnya]. st: { n, h } stop loss yang dipakai
  function isi(s, x, st) {
    const j = bacaAsli(); if (kurangRiwayat()) return [`<p class="keterangan" style="margin-top:.6rem">${RWgagal ? 'Data dividen dan stock split belum bisa dimuat, bobot belum bisa dihitung.' : 'Memuat data dividen dan stock split.'}</p>${RWgagal ? '<button class="tautan" data-act="cbmuat">Coba lagi</button>' : ''}`, ''];
    const b = B(), c = CEKBH.cek(j, b, x, st ? sen(s, st.h) : 0), a = c.sblm, z = c.ssdh, ada = a.n > 0, k = CEKBH.tertinggi(KOR, s.s, a.l.map((y) => y.s)), p = (o, v) => (o && o.nilai > 0 ? F(v) : '–');
    const ringkas = (v) => (Math.abs(v) < 1e8 ? rp(v) : (v < 0 ? '−' : '') + big(Math.abs(v))); // seratus juta ke atas disingkat supaya dua kolom muat di layar sempit
    const rugi = (o) => (!o || o.hasil == null ? '–' : `<span class="${warnaUang(o.hasil)}">${o.hasil > 0 ? '+' : ''}${ringkas(o.hasil)}</span><small>${F(Math.abs(o.hasilPct))}</small>`);
    const baris = [[`Bobot ${esc(s.s)}`, p(a, a.bobot), p(z, z && z.bobot)], [`Sektor ${esc(s.sec)}`, p(a, a.sektor), p(z, z && z.sektor)], ['Jumlah saham', a.n, z ? z.n : '–']];
    const stop = st ? `<tr><th scope="row" colspan="3">${[a, z].some((o) => o && o.hasil > 0) ? 'P/L' : 'Rugi'} di stop loss ${harga(s, st.h)}, % portofolio</th></tr><tr class="cb-l"><td><small>${st.n === 'Terpasang' ? st.n : `Usulan ${st.n}`}</small></td><td>${rugi(a)}</td><td><b>${rugi(z)}</b></td></tr>` : '';
    const dibawah = st && st.n === 'Terpasang' && CEKBH.dibawah(b, x, st.h), nama = (l) => esc(l.join(', '));
    const kaki = ['Bobot dari nilai saham di last price, kas tidak tercatat.', us(s) ? `Kurs Rp${F0.format(DATA.usd)} per US$.` : '', c.tanpa.length ? `Harga dan sektor ${nama(c.tanpa)} tidak tersedia: nilainya memakai cost basis, tidak masuk bobot sektor.` : '', c.lama.length ? `${nama(c.lama)} tidak diperdagangkan, memakai harga terakhir.` : '', c.salah ? 'Ada transaksi yang perlu dikoreksi di Portofolio.' : ''].filter(Boolean).join(' ');
    return [`<table class="rapor-p cb-t"><thead><tr><th></th><th>Sebelum</th><th>Sesudah</th></tr></thead><tbody>${baris.map(([t, u, v]) => `<tr><th scope="row">${t}</th><td>${u}</td><td><b>${v}</b></td></tr>`).join('')}${stop}${k ? `<tr><th scope="row" colspan="2">Korelasi tertinggi${k.s ? ` dengan ${esc(k.s)}` : ''}<small>${k.s ? `Return harian ${k.w} hari bursa${k.nyata ? '' : ', tidak signifikan'}${k.tanpa.length ? `, tanpa ${nama(k.tanpa)}` : ''}` : sebabKosong(k.tanpa, x.s)}</small></th><td><b>${k.s ? F2.format(k.r).replace('-', '−') : 'n/a'}</b></td></tr>` : ''}</tbody></table>`, `${rugiKini(s) ? `<div class="catatan-data"><b>Posisi ${esc(s.s)} sudah rugi 15% atau lebih</b><p>Pembelian ini menambah potensi rugi dalam rupiah.</p></div>` : ''}${dibawah ? `<div class="catatan-data"><b>Harga beli di bawah stop loss ${harga(s, st.h)}</b><p>Stop loss yang terpasang sudah terlewati di harga itu.</p></div>` : ''}${c.awas.bobot || c.awas.n ? `<div class="catatan-data"><b>${[c.awas.bobot ? `Bobot ${esc(s.s)} ${F(z.bobot)}` : '', c.awas.n ? `${c.awas.bobot ? 'p' : 'P'}ortofolio berisi ${z.n} saham` : ''].filter(Boolean).join(', ')}</b>${c.awas.n ? `<p>Kasus rugi di atas 30% dalam 1 tahun: ${CEKBH.UJI.map(([n, v]) => `${n} saham ${v}%`).join(', ')}. Portofolio acak BEI 2006–2026, saham delisting tidak ikut.</p>` : ''}</div>` : ''}
    <p class="halus" style="margin-top:.7rem">${ada ? '' : 'Portofolio riil masih kosong. '}${kaki}</p>`];
  }

  /* ---------- lembar ---------- */
  // Korelasi n/a: semua posisi lain di bursa yang berbeda, atau salah satu sahamnya jarang ditransaksikan
  const sebabKosong = (l, s) => (l.every((k) => BY[k] && BY[s] && BY[k].mk !== BY[s].mk) ? 'Posisi lain di bursa berbeda' : 'Data transaksi kurang');
  const tombol = (s) => `<button class="lanjut dc-buka cb-buka" data-act="cekbeli" data-k="${esc(s.s)}"><b>Cek sebelum beli</b><span>Bobot, stop loss, korelasi</span></button>`;
  const hargaAwal = (s) => (us(s) ? F2 : F0).format(s.p);
  function buka(b) {
    const s = BY[b && b.dataset.k]; if (!s) return; const z = hist && cur === s ? (hist.z || []).find((x) => x.j === 'b') : null; // support dari berkas saham yang memang sedang dibuka
    S = { s: s.s, lot: '', h: hargaAwal(s), tangan: false, stop: null, lantai: z ? z.lo / (hist.q || 1) : 0 }; lembarnya(); tunggu(); muatKor();
  }
  // Satu berkas untuk semua saham, diminta saat lembar atau formulir dibuka. Tidak ada atau rusak: baris korelasinya tidak tampil
  function muatKor() { if (janji || (KOR && korAt === DATA.at)) return; const at = DATA.at; janji = kecil('kor', 1, CEKBH.korUtuh).then((j) => { janji = null; if (!j) return; KOR = j; korAt = at; segar(); }); }
  // Riwayat dividen dan stock split dimuat sekali, satu berkas untuk semua saham
  const tunggu = (paksa) => Promise.resolve(muatRiwayat(paksa)).then(segar), segar = () => { gambar(); formulir(); };
  function lembarnya() {
    const s = S && BY[S.s]; if (!s) return closeSheet(); $('#toast').classList.remove('on');
    openSheet(`<h2>Cek sebelum beli ${esc(s.s)}</h2><p class="keterangan">${s.old ? 'Harga terakhir' : 'Last price'} ${money(s.p, s.mk)}, ${day(s.day)}.</p>
    <label class="uang asli-isian"><span>Jumlah ${satuan(s)}</span><input id="cb-lot" inputmode="${us(s) ? 'numeric' : 'decimal'}" autocomplete="off" enterkeyhint="done" maxlength="16" placeholder="0" value="${esc(S.lot)}"></label>
    <label class="uang asli-isian"><span>Harga per saham${us(s) ? ', US$' : ''}</span><input id="cb-h" inputmode="decimal" autocomplete="off" enterkeyhint="done" maxlength="16" placeholder="0" value="${esc(S.h)}"></label>
    <p class="keterangan" id="cb-k" aria-live="polite" style="margin-top:.7rem"></p><div id="cb-i"></div>
    <p class="keterangan kecil" style="margin-top:.8rem" id="cb-sl">Level stop loss</p><div class="pilihan" id="cb-p" role="group" aria-labelledby="cb-sl"></div><div id="cb-c"></div>
    ${us(s) ? '<p class="halus" style="margin-top:.4rem">Portofolio riil hanya mencatat saham BEI.</p>' : '<button class="pil lebar" data-act="cbcatat" style="margin-top:1rem">Lanjut ke Catat pembelian</button>'}`, { label: 'Cek sebelum beli ' + s.s, ulang: lembarnya }); gambar();
  }
  // Average sesudah pembelian ini kalau sahamnya sudah dimiliki, supaya stop loss averaging down tidak dihitung dari last price
  const berDividen = (s) => { const x = us(s) ? null : posisiRiil(s.s); return !!x && x.dvSisa > 0; };
  const rerata = (s, q, h) => { const x = us(s) ? null : posisiRiil(s.s); return x ? (POSISI.impas(x) * x.q + (q && h ? ASLI.bayar(q, h) : 0)) / (x.q + (q && h ? q : 0)) : 0; };
  function gambar() {
    const e = $('#cb-i', SB), s = S && BY[S.s]; if (!e || !s) return; const h = seratus(S.h), q = lembar(s, S.lot), x = { s: s.s, q, h }, l = CEKBH.stop(s, h / 100, { plan: plan(s), dv: berDividen(s), avg: rerata(s, q, h), lantai: S.lantai, pasang: terpasang(s) });
    const st = l.find((k) => k.n === S.stop) || l.find((k) => k.awal) || l[0] || null, bisa = !!CEKBH.beli(B(), x);
    $('#cb-p', SB).innerHTML = l.map((k) => `<button class="keping" data-cbstop="${esc(k.n)}" aria-pressed="${k === st}">${esc(k.n)} ${harga(s, k.h)}</button>`).join(''); $('#cb-sl', SB).hidden = !l.length;
    $('#cb-k', SB).innerHTML = bisa ? `Total bayar <b>${rp(CEKBH.cek(bacaAsli(), B(), x, 0).bayar)}</b>, termasuk fee beli ${feeKata('b')}.` : us(s) && seratus(S.lot) % 100 ? 'Jumlah lembar harus bilangan bulat.' : q && h ? 'Nilai terlalu besar.' : q ? 'Isi harga per saham.' : `Isi jumlah ${satuan(s)}.`; [e.innerHTML, $('#cb-c', SB).innerHTML] = isi(s, x, st);
  }
  // Formulir menggantikan lembar ini di tumpukan: sesudah disimpan kembalinya ke halaman saham, bukan ke cek dengan isian lama
  function catat() {
    const x = S; if (!x || !BY[x.s]) return; mulaiIsi('beli', x.s); if (tumpuk.at(-1)?.label === 'Cek sebelum beli ' + x.s) tumpuk.pop(); FA.lot = $('#fa-lot').value = x.lot; if (x.tangan && seratus(x.h)) { FA.tangan = true; FA.h = $('#fa-h').value = x.h; } kataAsli();
  }

  /* ---------- di formulir Catat pembelian (asli.js), dipanggil tiap isiannya berubah ---------- */
  function formulir() {
    const e = $('#cb-f', SB), f = FA, s = e && f && BY[f.s]; if (!e) return; if (!s || f.a !== 'beli' || f.lama) { e.innerHTML = ''; return; }
    if (dicari !== f) { dicari = f; muatKor(); }
    const h = seratus(f.h), l = CEKBH.stop(s, f.t >= s.day ? h / 100 : 0, { plan: plan(s), dv: berDividen(s), avg: rerata(s, seratus(f.lot), h), pasang: terpasang(s) }), t = isi(s, { s: s.s, q: seratus(f.lot), h, t: f.t }, l.find((k) => k.awal) || l[0] || null).join(''); if (e.isi !== t) e.innerHTML = e.isi = t;
  }
  document.addEventListener('input', (e) => { const t = e.target; if (!S || (t.id !== 'cb-lot' && t.id !== 'cb-h')) return; if (t.id === 'cb-lot') S.lot = t.value; else { S.h = t.value; S.tangan = true; } gambar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && /^cb-(lot|h)$/.test(e.target.id)) e.target.blur(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-cbstop]'); if (!b || !S) return; S.stop = b.dataset.cbstop; buzz(4); gambar(); $(`[data-cbstop="${CSS.escape(S.stop)}"]`, SB)?.focus({ preventScroll: true }); });
  Object.assign(ACT, { cekbeli: buka, cbcatat: catat, cbmuat: () => tunggu(true) });
  return { tombol, formulir };
})();
