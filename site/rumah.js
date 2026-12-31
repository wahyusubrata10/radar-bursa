/* Hari ini: satu kolom. Portofolio, satu tindakan terpenting, ex-date posisi, pasar, berita, lalu tiga baris. Saham yang lolos atau menunggu entry ada di Screener (susun.js). Hitungannya di rumah-hitung.js.
   Beranda tidak pernah meminta data per saham: grafik P/L memakai penutupan sebulan terakhir yang memang ada di latest.json untuk semua saham. */
'use strict';
const persenU = (x, d) => pct((x / (d || 1)) * 100);

/* ---------- portofolio ---------- */
// Dihitung ulang hanya kalau catatan, data, atau riwayatnya berganti; home() dipanggil dari banyak tempat
let garisR = { k: null, l: [] };
function garisRiil() { const k = [AS, DATA, RW]; if (!garisR.k || k.some((x, i) => x !== garisR.k[i])) { let l = []; try { l = RUMAH.garis(AS, bahan(), DATA.id.th); } catch (e) { console.error(e); } garisR = { k, l }; } return garisR.l; }
function riilRingkas() {
  if (!asliAda()) return null; muatRiwayat(); if (kurangRiwayat()) return { tahan: RWgagal ? 'gagal' : 'muat', P: [] };
  const { l, t } = ASLI.hitung(AS, bahan()), P = l.filter((x) => x.q > 0).map((x) => [x, ...statusRiil(x)]); return { P, t, garis: garisRiil(), tunggu: !RW && !RWgagal, tanpaHarga: P.filter(([x]) => !x.adaHarga).map(([x]) => x.s) };
}
function simRingkas() {
  if (!W.pos.length && !W.tx.length) return null; const nilai = W.cash + W.pos.reduce((a, x) => a + val(x), 0), h = hariData(), l = store.daftar('nilai').filter((x) => x && typeof x.d === 'string' && x.v > 0 && x.d < h).slice(-21).map((x) => [x.d, x.v - W.start]);
  return { t: { nilai, untung: nilai - W.start, beli: W.start }, garis: [...l, [h, nilai - W.start]] };
}
const bursaSebelum = (h) => { const th = DATA.id.th || [], i = th.indexOf(h); if (i > 0) return th[i - 1]; if (i < 0 && th.length && th.at(-1) < h) return th.at(-1); let t = Date.parse(h) - 864e5; while (!hariBursa(t)) t -= 864e5; return new Date(t).toISOString().slice(0, 10); };
// Garis P/L terhadap modal (nol). Rentangnya selalu memuat nol, jadi jaraknya ke modal terbaca apa adanya
function gambarPL(l) {
  const v = l.map((x) => x[1]), W0 = 1000, H = 100, a = Math.min(0, ...v), b = Math.max(0, ...v), p = (b - a) * .1 || 1, Y = (x) => 6 + (1 - (x - a + p) / (b - a + 2 * p)) * (H - 12), X = (i) => (i / (v.length - 1)) * W0, d = v.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x).toFixed(2)}`).join(''), n = Y(0), rugi = v.at(-1) < 0, w = rugi ? 'turun' : 'naik';
  // Tulisan Modal di sudut yang paling jauh dari garisnya: kiri atau kanan, di atas atau di bawah garis nol
  const tepi = (k) => v.map((x, i) => [X(i) / W0, Y(x)]).filter(([x]) => (k ? x > .74 : x < .26)).map(([, y]) => y), [, kn, bw] = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([k, c]) => { const y = n + (c ? 12 : -12); return [y < 11 || y > 89 ? -1 : Math.min(...tepi(k).map((z) => Math.abs(z - y))) - k * 3, k, c]; }).reduce((a, x) => (x[0] > a[0] ? x : a));
  return `<span class="rm-gr ${w}" role="img" aria-label="P/L sejak ${day(l[0][0])}, dari ${rp(v[0])} menjadi ${rp(v.at(-1))}"><svg viewBox="0 0 ${W0} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="alas" d="${d}L${W0} ${n}L0 ${n}Z"/><path class="nol" d="M0 ${n}H${W0}"/><path class="pl" d="${d}"/></svg><i style="top:${Y(v.at(-1)).toFixed(2)}%"></i><small style="top:${n.toFixed(2)}%" class="${kn ? 'kanan ' : ''}${bw ? 'bawah' : ''}">Modal</small></span>`;
}
function blokNilai(nama, k, x) {
  const { t, garis: l } = x, hr = l.length > 1 ? l.at(-1)[1] - l.at(-2)[1] : null, ada = l.length >= 3 && !x.tunggu;
  return `<button class="rm-nilai" data-act="kemode" data-k="${k}"><span class="rm-jd"><span>${nama}</span>${ada ? `<span>Grafik P/L sejak ${day(l[0][0])}</span>` : ''}</span><b class="rm-total">${rp(t.nilai)}</b><span class="rm-dua">${hr == null ? '' : `<span>${l.at(-2)[0] === bursaSebelum(l.at(-1)[0]) ? '1 hari' : `Sejak ${day(l.at(-2)[0])}`} <b class="${warnaUang(Math.round(hr))}">${plus(hr)}</b></span>`}<span>Total P/L <b class="${warnaUang(Math.round(t.untung))}">${plus(t.untung)} (${persenU(t.untung, t.beli)})</b></span></span>${ada ? gambarPL(l) : x.tunggu ? '<span class="rm-gr"></span>' : ''}</button>${x.tanpaHarga?.length ? `<p class="keterangan kecil rm-cat">Harga ${esc(x.tanpaHarga.join(', '))} tidak tersedia, dihitung sebesar cost basis.</p>` : ''}`;
}

/* ---------- tindakan ---------- */
// Butir: { s, d: 'riil' | 'sim' | '', j: jenis, t: judul, k: keterangan, a: kata tombol, o: atribut tombol }
function daftarTindakan(R) {
  const l = [], buka = (s) => `data-open="${s}"`;
  if (R?.tahan) l.push({ s: '', d: 'riil', j: 'tahan', t: R.tahan === 'gagal' ? 'Posisi riil belum bisa diperiksa' : 'Memeriksa posisi riil', k: R.tahan === 'gagal' ? 'Data historis belum bisa dimuat. Riwayat transaksi aman.' : 'Memuat data dividen dan stock split.', a: R.tahan === 'gagal' ? 'Coba lagi' : '', o: 'data-act="asliulang"' });
  for (const [x, st, p] of R ? R.P : []) { const o = `data-act="aslipos" data-kode="${x.s}"`; if (st === 'sell') l.push({ s: x.s, d: 'riil', j: 'stop', t: `${x.s} di bawah stop loss`, k: p, a: 'Lihat', o }); else if (st === 'kill') l.push({ s: x.s, d: 'riil', j: 'kill', t: `Kill Switch ${x.s}`, k: `${p.replace('Kill Switch. ', '')} Acuan jual tetap stop loss.`, a: 'Lihat', o }); else if (st === 'tanpa') l.push({ s: x.s, d: 'riil', j: 'tanpa', t: `${x.s} tanpa stop loss`, k: 'Posisi riil belum punya batas rugi.', a: 'Pasang', o: `data-act="stoplembar" data-kode="${x.s}"` }); else if (st === 'lain') l.push({ s: x.s, d: 'riil', j: 'lain', t: `${x.s}: ${p[0].toLowerCase()}${p.slice(1)}`, a: 'Lihat', o }); }
  for (const x of W.pos) { const [st, p] = advice(x), s = BY[x.s], o = `data-pos="${x.s}"`, u = hasilPos(x), n = s && st !== 'macet' ? ` ${u < 0 ? 'Rugi' : 'Untung'} berjalan ${rp(Math.abs(u))}, termasuk biaya.` : ''; if (st === 'macet') l.push({ s: x.s, d: 'sim', j: 'lain', t: `${x.s} (simulasi): tidak diperdagangkan`, a: 'Lihat', o }); else if (st) l.push({ s: x.s, d: 'sim', j: st === 'win' ? 'target' : 'stop', t: `${x.s} (simulasi): ${st === 'win' ? 'target tercapai' : x.plan && s.p < x.plan.cut ? 'di bawah stop loss' : 'exit'}`, k: p + n, surat: x.surat, a: 'Lihat', o }); else if (!x.plan) l.push({ s: x.s, d: 'sim', j: 'lain', t: `${x.s} (simulasi): tanpa stop loss`, a: 'Lihat', o }); }
  for (const a of AL) if (a.kena && !a.baca && BY[a.s]) l.push({ s: a.s, j: 'alert', t: `${a.s} ${a.j === 'turun' ? 'turun' : 'naik'} ke ${num(a.p)}`, k: `Alert di ${num(a.h)} terpicu.`, a: 'Lihat', o: buka(a.s) });
  for (const a of ALT) if (!a.baca && a.picu.length && BY[a.s]) { const d = a.picu.at(-1), x = angkaTek(BY[a.s], d); l.push({ s: a.s, j: 'alert', t: `${a.s}: ${AH.nama(a.k)}`, k: `Alert teknikal terpicu di closing ${day(d)}${x ? `. ${x}` : ''}.`, a: 'Lihat', o: buka(a.s) }); }
  return RUMAH.urut(l);
}
const barisT = (x) => `<button class="rm-b ${x.j}" ${x.o}><span>${esc(x.t)}</span><b>${x.a}</b></button>`;
const semuaTindakan = () => { const { utama, sisa } = tindakanKini(), l = [utama, ...sisa].filter((x) => x && x.a); openSheet(`<h2>Semua tindakan</h2><div style="margin-top:.4rem">${l.length ? l.map(barisT).join('') : '<p class="keterangan">Tidak ada tindakan.</p>'}</div>`, { label: 'Semua tindakan', ulang: semuaTindakan }); };
const tindakanKini = () => daftarTindakan(riilRingkas());
const WARNA_T = { stop: 'merah', target: 'hijau', alert: 'tanda', kill: 'tanda', tanpa: 'tanda' };
// Ex-date saham yang dipegang, mulai H-7. Tanggal dan jumlahnya sama dengan Kalender
const agendaPosisi = () => { const r = new Set(pegangRiil().map((x) => x.s)), l = RUMAH.agenda(acaraKu(false, 7), wib()); return `${l.slice(0, 3).map((x) => `<button class="rm-b" data-act="kalender"><span>Est. ex-date ${esc(x.s)}${r.has(x.s) ? '' : ' (simulasi)'} ${day(x.t)}, ±${rp(dividenNet(x))} net</span><b>Kalender</b></button>`).join('')}${l.length > 3 ? `<button class="rm-b" data-act="kalender"><span>${l.length - 3} ex-date lain</span><b>Kalender</b></button>` : ''}`; };
function blokTindakan({ utama: x, sisa }, R) {
  const nR = R ? R.P.length : 0, n = nR + W.pos.length, aman = (R ? R.P.filter((p) => !p[1]).length : 0) + W.pos.filter((p) => p.plan && !advice(p)[0]).length, satu = aman === 1 && [...(R ? R.P.filter((p) => !p[1]).map(([y]) => y.s) : []), ...W.pos.filter((p) => p.plan && !advice(p)[0]).map((p) => p.s)][0], sesuai = satu ? `${satu} ${nR ? '' : '(simulasi) '}di atas stop loss.` : aman ? `${aman === n && n > 1 ? `Semua ${n}` : aman} posisi ${nR ? '' : 'simulasi '}di atas stop loss.` : '', adaAlert = [x, ...sisa].some((y) => y && y.j === 'alert');
  // Harga yang tertinggal dari hari data lain tidak boleh terbaca sebagai "di atas stop loss" tanpa keterangan
  const basi = [...new Set([...(R ? R.P.filter((p) => !p[1]).map(([y]) => y.s) : []), ...W.pos.filter((p) => p.plan && !advice(p)[0]).map((p) => p.s)])].filter((k) => BY[k] && basiHarga(BY[k])), kataTua = basi.length ? ` Harga ${esc(daftarKata(basi.slice(0, 3)))} belum diperbarui${new Set(basi.map((k) => BY[k].day)).size === 1 ? `, terakhir ${day(BY[basi[0]].day)}` : ''}.` : '';
  const kartu = x ? `<div class="rm-ak ${WARNA_T[x.j] || ''}"><h1>${esc(x.t)}</h1><p>${esc(x.k)}${x.surat ? ` <q>${esc(x.surat)}</q>` : ''}</p>${['stop', 'target', 'alert'].includes(x.j) && kataTunda() ? `<p class="rm-tunda">${kataTunda()}</p>` : ''}${x.a ? `<button ${x.o}>${x.a}</button>` : ''}</div>`
    : `<div class="rm-ak"><h1>Tidak ada tindakan</h1>${sesuai || !n ? `<p>${sesuai ? sesuai + kataTua : 'Tidak ada posisi terbuka.'}</p>` : ''}</div>`;
  return `${kartu}${sisa.slice(0, 3).map(barisT).join('')}${sisa.length > 3 ? `<button class="rm-b" data-act="semuatindakan"><span>${sisa.length - 3} tindakan lain</span><b>Lihat semua</b></button>` : ''}${adaAlert ? '<button class="rm-b" data-act="tandaibaca"><span>Alert terpicu</span><b>Tandai dibaca</b></button>' : ''}${n ? agendaPosisi() : ''}${x && sesuai ? `<p class="keterangan kecil rm-cat">${sesuai}${kataTua}</p>` : ''}`;
}

/* ---------- status bursa ---------- */
function bahanStatus() {
  const d = DATA, t = d.jalan || d.at, a = new Date(t + 7 * 36e5), h = hariData(), b = bukaLagi(), sama = a.toISOString().slice(0, 10) === h && h === wib();
  return [new Date(Date.now() + 7 * 36e5), { contoh: d.demo, luring: offline, telat: missed(h) > 0, buka: b && day(b), data: day(h), jam: sama ? jam(t).replace(' WIB', '') : '', menit: sama ? a.getUTCHours() * 60 + a.getUTCMinutes() : null, final: !d.jalan && d.at >= Date.parse(h + 'T09:00:00Z') }];
}
const statusBursa = () => RUMAH.status(...bahanStatus());
// Dipasang di kartu yang bergantung pada harga segar (stop loss, target, alert)
const kataTunda = () => { const n = RUMAH.tunda(...bahanStatus()); return n ? `Harga tertunda ${RUMAH.lama(n)}, bisa sudah berubah.` : ''; };
// Waktu data untuk semua tab: jam WIB, ditambah jam setempat bila HP memakai WITA atau WIT, lalu keadaan bursa
function terakhir() {
  if (!DATA) return ''; const t = DATA.jalan || DATA.at, z = { Makassar: ['WITA', 8], Ujung_Pandang: ['WITA', 8], Jayapura: ['WIT', 9] }[(Intl.DateTimeFormat().resolvedOptions().timeZone || '').split('/')[1]], u = new Date(t + 7 * 36e5).toISOString().slice(0, 10), hd = hariData(), j = (n) => new Date(t + n * 36e5).toISOString().slice(11, 16).replace(':', '.'), o = bahanStatus()[1], [s] = statusBursa();
  return `Last Updated ${day(u)}, ${j(7)} WIB${z ? ` (${j(z[1])} ${z[0]})` : ''}. ${u === hd ? '' : `Closing ${day(hd)}. `}${o.contoh ? 'Data contoh' : o.luring ? 'Offline, memakai cache' : o.buka ? 'Bursa libur' : /^Buka/.test(s) ? 'Bursa buka' : /^Istirahat/.test(s) ? 'Istirahat sesi' : /^Tutup/.test(s) ? 'Bursa tutup' : 'Data belum diperbarui'}.`;
}
const pasangStatus = () => { const e = $('#stt'); if (!e || !DATA) return; for (const x of $$('.lu')) x.textContent = terakhir(); const [t, p] = statusBursa(); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; e.classList.toggle('penting', p); };
setInterval(() => { if (!document.hidden) pasangStatus(); }, 6e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) pasangStatus(); });

/* ---------- halaman ---------- */
const bagianR = (x, k = '', o = '') => (x ? `<section class="bagian ${k}" ${o}>${x}</section>` : '');
function home() {
  const d = DATA, m = d.mood, ix = d.id.ix, reg = d.id.reg, R = riilRingkas(), S = simRingkas(), T = daftarTindakan(R);
  const kb = kabar(), ins = !standalone() && !store.get('hidePasang', false) && !PRE, pekan = akhirPekan(), pasar = { cerah: 'Pasar bullish', ragu: 'Pasar netral', lesu: 'Pasar bearish' }[m.m], [st, penting] = statusBursa();
  // Riil didahulukan. Simulasi menjadi blok utama hanya kalau tidak ada posisi riil yang terbuka
  const riil = R && (R.tahan || R.P.length || !S), nilai = riil ? (R.tahan ? `<div class="rm-nilai"><span class="rm-jd"><span>Portofolio riil</span></span><b class="rm-total">${R.tahan === 'muat' ? '<span class="kr" style="width:12rem;height:1.6rem"></span>' : '–'}</b><span class="rm-dua">Nilai tampil setelah data historis termuat.</span></div>` : blokNilai('Portofolio riil', 'asli', R)) : S ? blokNilai('Portofolio simulasi', 'mainan', S) : '', adaT = T.utama || T.sisa.length, tindakan = nilai || adaT ? blokTindakan(T, R) : '';
  const kosong = `<div class="rm-ak"><${tindakan ? 'h2' : 'h1'}>Belum ada posisi</${tindakan ? 'h2' : 'h1'}><p>Catat transaksi untuk memantau P/L dan stop loss.</p></div><button class="pil emas lebar" data-act="aslibeli" style="margin-top:.6rem">Catat pembelian</button>`;
  $('#v-home').innerHTML = `
  <header class="atas"><span class="merek"><img src="icons/icon-192.png" alt="" width="26" height="26" decoding="sync">Fin Sabana</span><button class="segar ${penting ? 'penting' : ''}" id="stt" data-act="refresh" aria-label="Perbarui data. ${sejakData(d)}"><span>${st}</span></button>${TEMUKAN.tombol}<button class="ikon" data-act="settings" aria-label="Pengaturan">${ICON.gear}</button></header>
  <div class="isi rumah"><p class="lu">${terakhir()}</p>
    ${missed(hariData()) > 0 && !d.demo ? bagianR(`<p class="contoh">Data terakhir ${day(d.id.day)}, jangan dipakai untuk keputusan hari ini.</p>`, 'jawab') : ''}
    ${nilai ? bagianR(nilai, 'jawab rm-atas') + bagianR(tindakan, 'rm-t') : tindakan ? bagianR(tindakan, 'jawab') + bagianR(kosong, 'rm-t') : bagianR(kosong, 'jawab rm-t')}
    ${MEJA.strip()}
    ${bagianR(DAFTAR.strip(), 'dw-h')}
    ${bagianR(SPIKE.strip(), 'vs-h')}
    ${EDGE.strip()}
    ${BRIEF.pintu()}
    ${bagianR(`<div class="rm-dd"><h2>${pasar}</h2><span class="k"><small>IHSG</small> <b>${num(ix.p)}</b> <b class="${kls(ix.d)}">${pct(ix.d)}</b></span></div><div class="meter"><span class="jalur"><i></i><i></i><i></i><b style="--x:${home.x ?? reg}"></b></span></div><div class="rm-dd kecil"><button data-act="why" aria-label="Skor pasar ${reg} dari 100. Lihat komponennya">Skor <b>${reg}</b>/100</button><span class="k">${day(d.id.day)}: <b>${d.id.adv}</b> naik, <b>${d.id.dec}</b> turun</span></div>`, 'rm-p')}
    ${pekan ? bagianR(`<button class="baru" data-act="minggu"><span><b>Ringkasan mingguan</b>IHSG ${pct(CEK.ubah(ix.sp, 5))} dalam 5 hari bursa. Kinerja portofolio dan fokus minggu depan.</span><i>Buka</i></button>`) : ''}
    <section class="bagian" id="berita-h">${beritaHome()}</section>
    ${kb.length ? bagianR(`<div class="kepala"><h2>Perubahan sejak terakhir dibuka</h2></div><div class="penuh kabar">${kb.map((k) => `<button class="${k[2]}" ${k[3] ? 'data-pos' : 'data-open'}="${k[0]}"><b>${k[0]}</b><span>${esc(k[1])}</span></button>`).join('')}</div>`, '', 'id="kabar"') : ''}
    ${bagianR(`${lanjut('Market Canvas', 'Semua emiten BEI sejak 2005', 'kanvas')}${BRIEF.baris()}${pekan ? '' : lanjut('Ringkasan mingguan', `IHSG ${pct(CEK.ubah(ix.sp, 5))} 5 hari`, 'minggu')}${lanjut('Fear &amp; Greed', 'Sentimen IHSG dan S&amp;P 500, skor 0–100', 'fg')}${lanjut('Earnings', 'Growth laba semua emiten', 'earnings')}${lanjut('Verifikasi klaim', 'Periksa pesan rekomendasi', 'klaim')}${lanjut('Kalender', esc(acaraDekat()) || 'Agenda bursa dan dividen', 'kalender')}`, 'lanjutan')}
    ${ins ? bagianR('<div class="kepala"><h2>Pasang di HP</h2></div><p class="keterangan">Layar penuh dan bisa dibuka offline.</p><div class="duo" style="margin-top:.8rem"><button class="pil" data-act="noinstall">Nanti saja</button><button class="pil emas" data-act="install">Cara pasang</button></div>') : ''}
  </div>`;
  { const e = $('#berita-h'); e.hidden = !e.innerHTML; } home.x = reg; BRIEF.potret(); clearTimeout(home.t); home.t = setTimeout(ingatRangka, 1500);
}
const ingatRangka = () => { const t = (q) => $(`#v-home>.rumah>${q}`)?.offsetHeight || 0, x = { w: innerWidth, a: t('.rm-atas'), t: t('.rm-t') }, l = store.get('rangka', null); if (x.t && (!l || ['w', 'a', 't'].some((k) => l[k] !== x[k]))) store.set('rangka', x); };
// Belum ada data sama sekali: kepala tetap ada, satu sebab, satu tombol
function homeGagal() {
  const putus = navigator.onLine === false;
  $('#v-home').innerHTML = `<header class="atas"><span class="merek"><img src="icons/icon-192.png" alt="" width="26" height="26">Fin Sabana</span>${putus ? '<span class="segar penting" id="stt"><span>Offline</span></span>' : ''}</header><div class="isi rumah"><section class="bagian jawab"><h1>Data belum bisa dimuat</h1><p class="keterangan" style="margin:.35rem 0 .9rem">${putus ? 'HP sedang offline dan' : 'Server tidak menjawab dan'} belum ada data tersimpan di perangkat ini.</p><button class="pil emas lebar" data-act="refresh">Coba lagi</button></section></div>`;
}
addEventListener('online', () => { if (!DATA) load(); });
Object.assign(ACT, { alertentry: (b) => { jenisAL = 'harga'; ingatSheet(b.dataset.kode); }, semuatindakan: semuaTindakan, tandaibaca: () => { for (const a of AL) if (a.kena) a.baca = true; simpanAL(); bacaTeknikal(); home(); buzz(4); } });
