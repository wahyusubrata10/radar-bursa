/* Hari ini: satu kolom. Portofolio, satu tindakan terpenting, pasar, menunggu area entry, berita, lalu sisanya. Hitungannya di rumah-hitung.js.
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
const jarakEntry = (s) => (s.wait === 'turun' ? s.p / rencana(s).hi - 1 : rencana(s).lo / s.p - 1) * 100;
function daftarTindakan(R, good, wait) {
  const l = [], buka = (s) => `data-open="${s}"`;
  if (R?.tahan) l.push({ s: '', d: 'riil', j: 'tahan', t: R.tahan === 'gagal' ? 'Posisi riil belum bisa diperiksa' : 'Memeriksa posisi riil', k: R.tahan === 'gagal' ? 'Data historis belum bisa dimuat. Riwayat transaksi aman.' : 'Memuat data dividen dan stock split.', a: R.tahan === 'gagal' ? 'Coba lagi' : '', o: 'data-act="asliulang"' });
  for (const [x, st, p] of R ? R.P : []) { const o = `data-act="aslipos" data-kode="${x.s}"`; if (st === 'sell') l.push({ s: x.s, d: 'riil', j: 'stop', t: `${x.s} di bawah stop loss`, k: p, a: 'Lihat', o }); else if (st === 'tanpa') l.push({ s: x.s, d: 'riil', j: 'tanpa', t: `${x.s} tanpa stop loss`, k: 'Posisi riil belum punya batas rugi.', a: 'Pasang', o: `data-act="stoplembar" data-kode="${x.s}"` }); else if (st === 'lain') l.push({ s: x.s, d: 'riil', j: 'lain', t: `${x.s}: ${p[0].toLowerCase()}${p.slice(1)}`, a: 'Lihat', o }); }
  for (const x of W.pos) { const [st, p] = advice(x), s = BY[x.s], o = `data-pos="${x.s}"`, u = hasilPos(x), n = s && st !== 'macet' ? ` ${u < 0 ? 'Rugi' : 'Untung'} berjalan ${rp(Math.abs(u))}, termasuk biaya.` : ''; if (st === 'macet') l.push({ s: x.s, d: 'sim', j: 'lain', t: `${x.s} (simulasi): tidak diperdagangkan`, a: 'Lihat', o }); else if (st) l.push({ s: x.s, d: 'sim', j: st === 'win' ? 'target' : 'stop', t: `${x.s} (simulasi): ${st === 'win' ? 'target tercapai' : x.plan && s.p < x.plan.cut ? 'di bawah stop loss' : 'exit'}`, k: p + n, surat: x.surat, a: 'Lihat', o }); else if (!x.plan) l.push({ s: x.s, d: 'sim', j: 'lain', t: `${x.s} (simulasi): tanpa stop loss`, a: 'Lihat', o }); }
  for (const a of AL) if (a.kena && !a.baca && BY[a.s]) l.push({ s: a.s, j: 'alert', t: `${a.s} ${a.j === 'turun' ? 'turun' : 'naik'} ke ${num(a.p)}`, k: `Alert di ${num(a.h)} terpicu.`, a: 'Lihat', o: buka(a.s) });
  for (const a of ALT) if (!a.baca && a.picu.length && BY[a.s]) { const d = a.picu.at(-1), x = angkaTek(BY[a.s], d); l.push({ s: a.s, j: 'alert', t: `${a.s}: ${AH.nama(a.k)}`, k: `Alert teknikal terpicu di closing ${day(d)}${x ? `. ${x}` : ''}.`, a: 'Lihat', o: buka(a.s) }); }
  const milik = new Set([...(R ? R.P.map(([x]) => x.s) : []), ...W.pos.map((x) => x.s)]); good = good.filter((s) => !milik.has(s.s)); // yang sudah dipegang tidak ditawarkan lagi
  if (good.length) l.push({ s: good[0].s, j: 'lolos', t: `${good[0].s} lolos kriteria`, k: `${money(good[0].p, good[0].mk)}, ${good[0].p >= good[0].plan.lo && good[0].p <= good[0].plan.hi ? 'di ' : ''}area entry ${rtg(good[0].plan.lo, good[0].plan.hi)}. Belum terbukti unggul dari acak.`, a: 'Lihat', o: buka(good[0].s) });
  // Yang alert-nya sudah terpasang tidak perlu tindakan lagi
  const w = wait.find((s) => !AL.some((a) => a.s === s.s && !a.kena)); if (w) l.push({ s: w.s, j: 'tunggu', t: `${w.s} menunggu area entry`, k: `${money(w.p, w.mk)}, ${F1.format(jarakEntry(w))}% di ${w.wait === 'turun' ? `atas ${num(rencana(w).hi)}` : `bawah ${num(rencana(w).lo)}`}.`, a: 'Pasang alert', o: `data-act="alertentry" data-kode="${w.s}"` });
  return RUMAH.urut(l);
}
const barisT = (x) => `<button class="rm-b ${x.j}" ${x.o}><span>${esc(x.t)}</span><b>${x.a}</b></button>`;
const semuaTindakan = () => { const { utama, sisa } = tindakanKini(), l = [utama, ...sisa].filter((x) => x && x.a); openSheet(`<h2>Semua tindakan</h2><div style="margin-top:.4rem">${l.length ? l.map(barisT).join('') : '<p class="keterangan">Tidak ada tindakan.</p>'}</div>`, { label: 'Semua tindakan', ulang: semuaTindakan }); };
const bahanT = () => { const id = DATA.stocks.filter((s) => s.mk === 'id'); return { id, good: id.filter((s) => layak(s)), wait: id.filter((s) => s.wait && s.plan && !bertugas(s.s)) }; };
const tindakanKini = () => { const { good, wait } = bahanT(); return daftarTindakan(riilRingkas(), good, wait); };
const WARNA_T = { stop: 'merah', target: 'hijau', lolos: 'tanda', alert: 'tanda', tanpa: 'tanda', tunggu: 'tanda' };
function blokTindakan({ utama: x, sisa }, R, wait) {
  const nR = R ? R.P.length : 0, n = nR + W.pos.length, aman = (R ? R.P.filter((p) => !p[1]).length : 0) + W.pos.filter((p) => p.plan && !advice(p)[0]).length, satu = aman === 1 && [...(R ? R.P.filter((p) => !p[1]).map(([y]) => y.s) : []), ...W.pos.filter((p) => p.plan && !advice(p)[0]).map((p) => p.s)][0], sesuai = satu ? `${satu} ${nR ? '' : '(simulasi) '}sesuai plan.` : aman ? `${aman === n && n > 1 ? `Semua ${n}` : aman} posisi ${nR ? '' : 'simulasi '}sesuai plan.` : '', adaAlert = [x, ...sisa].some((y) => y && y.j === 'alert');
  const kartu = x ? `<div class="rm-ak ${WARNA_T[x.j] || ''}"><h1>${esc(x.t)}</h1><p>${esc(x.k)}${x.surat ? ` <q>${esc(x.surat)}</q>` : ''}</p>${['stop', 'target', 'alert'].includes(x.j) && kataTunda() ? `<p class="rm-tunda">${kataTunda()}</p>` : ''}${x.a ? `<button ${x.o}>${x.a}</button>` : ''}</div>`
    : `<div class="rm-ak"><h1>Tidak ada tindakan</h1><p>${[sesuai, wait.length ? `${wait.length} saham menunggu area entry, alert aktif.` : 'Tidak ada sinyal entry baru.'].filter(Boolean).join(' ')}</p></div>`;
  return `${kartu}${sisa.slice(0, 3).map(barisT).join('')}${sisa.length > 3 ? `<button class="rm-b" data-act="semuatindakan"><span>${sisa.length - 3} tindakan lain</span><b>Lihat semua</b></button>` : ''}${adaAlert ? '<button class="rm-b" data-act="tandaibaca"><span>Alert terpicu</span><b>Tandai dibaca</b></button>' : ''}${x && sesuai ? `<p class="keterangan kecil rm-cat">${sesuai}</p>` : ''}`;
}

/* ---------- status bursa ---------- */
function bahanStatus() {
  const d = DATA, a = new Date(d.at + 7 * 36e5), h = hariData(), b = bukaLagi(), sama = a.toISOString().slice(0, 10) === h && h === wib();
  return [new Date(Date.now() + 7 * 36e5), { contoh: d.demo, luring: offline, telat: missed(h) > 0, buka: b && day(b), data: day(h), jam: sama ? jam(d.at).replace(' WIB', '') : '', menit: sama ? a.getUTCHours() * 60 + a.getUTCMinutes() : null, final: d.at >= Date.parse(h + 'T09:00:00Z') }];
}
const statusBursa = () => RUMAH.status(...bahanStatus());
// Dipasang di kartu yang bergantung pada harga segar (stop loss, target, alert)
const kataTunda = () => { const n = RUMAH.tunda(...bahanStatus()); return n ? `Harga tertunda ${RUMAH.lama(n)}, bisa sudah berubah.` : ''; };
const pasangStatus = () => { const e = $('#stt'); if (!e || !DATA) return; const [t, p] = statusBursa(); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; e.classList.toggle('penting', p); };
setInterval(() => { if (!document.hidden) pasangStatus(); }, 6e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) pasangStatus(); });

/* ---------- halaman ---------- */
const barisEntry = (s) => { const j = s.wait ? `${s.wait === 'turun' ? 'Turun' : 'Naik'} ${F1.format(jarakEntry(s))}%` : s.v === 'menarik' ? `R/R 1 : ${F1.format(s.plan.rr)}` : `Skor ${s.sc}`; return `<button class="rm-e" data-open="${s.s}"><span><b class="kode">${s.s}</b><small>${esc(s.n)}</small></span>${s.plan && s.v !== 'hindari' ? garisan(rencana(s), s.p, { polos: true, belum: belumSah(s) }) : '<span></span>'}<span class="k"><b>${num(s.p)}</b><small>${j}</small></span></button>`; };
const bagianR = (x, k = '', o = '') => (x ? `<section class="bagian ${k}" ${o}>${x}</section>` : '');
function home() {
  const d = DATA, m = d.mood, ix = d.id.ix, reg = d.id.reg, R = riilRingkas(), S = simRingkas(), { id, good, wait } = bahanT(), T = daftarTindakan(R, good, wait), sudah = T.utama && (T.utama.j === 'lolos' || T.utama.j === 'tunggu') ? T.utama.s : '';
  // Saham yang sudah menjadi kartu tindakan tidak diulang di daftar
  const g = good.filter((s) => s.s !== sudah), t = wait.filter((s) => s.s !== sudah), jenis = g.length ? 'lolos' : t.length ? 'tunggu' : 'skor', L = g.length ? g.slice(0, 4) : t.length ? t.slice(0, 3) : id.filter((s) => s.v === 'pantau' && !s.old && !s.wait && s.val >= 1e9).slice(0, 3), sisa = g.length - 4;
  const kb = kabar(), ins = !standalone() && !store.get('hidePasang', false) && !PRE, sk = sektor('id', 'd'), nk = movers('naik')[0], em = d.world.find((w) => w.id === 'GCF'), mi = d.world.find((w) => w.id === 'BZF'), u = UJI && UJI.rencana, pekan = akhirPekan(), pasar = { cerah: 'Pasar bullish', ragu: 'Pasar netral', lesu: 'Pasar bearish' }[m.m], [st, penting] = statusBursa();
  // Riil didahulukan. Simulasi menjadi blok utama hanya kalau tidak ada posisi riil yang terbuka
  const riil = R && (R.tahan || R.P.length || !S), nilai = riil ? (R.tahan ? `<div class="rm-nilai"><span class="rm-jd"><span>Portofolio riil</span></span><b class="rm-total">${R.tahan === 'muat' ? '<span class="kr" style="width:12rem;height:1.6rem"></span>' : '–'}</b><span class="rm-dua">Nilai tampil setelah data historis termuat.</span></div>` : blokNilai('Portofolio riil', 'asli', R)) : S ? blokNilai('Portofolio simulasi', 'mainan', S) : '', tindakan = blokTindakan(T, R, wait);
  const kosong = '<div class="kepala"><h2>Belum ada portofolio</h2></div><p class="keterangan">Catat transaksi untuk memantau P/L dan stop loss.</p><button class="pil lebar" data-act="aslibeli" style="margin-top:.8rem">Catat pembelian</button>';
  $('#v-home').innerHTML = `
  <header class="atas"><span class="merek"><img src="icons/icon-192.png" alt="" width="26" height="26" decoding="sync">Fin Sabana</span><button class="segar ${penting ? 'penting' : ''}" id="stt" data-act="refresh" aria-label="Perbarui data. ${sejakData(d)}"><span>${st}</span></button><button class="ikon" data-act="settings" aria-label="Pengaturan">${ICON.gear}</button></header>
  <div class="isi rumah">
    ${missed(hariData()) > 0 && !d.demo ? bagianR(`<p class="contoh">Data terakhir ${day(d.id.day)}, jangan dipakai untuk keputusan hari ini.</p>`, 'jawab') : ''}
    ${nilai ? bagianR(nilai, 'jawab rm-atas') + bagianR(tindakan, 'rm-t') : bagianR(tindakan, 'jawab rm-t') + bagianR(kosong)}
    ${bagianR(`<div class="rm-dd"><h2>${pasar}</h2><span class="k"><small>IHSG</small> <b>${num(ix.p)}</b> <b class="${kls(ix.d)}">${pct(ix.d)}</b></span></div><div class="meter"><span class="jalur"><i></i><i></i><i></i><b style="--x:${home.x ?? reg}"></b></span></div><div class="rm-dd kecil"><button data-act="why" aria-label="Skor pasar ${reg} dari 100. Lihat komponennya">Skor <b>${reg}</b>/100</button><span class="k">${day(d.id.day)}: <b>${d.id.adv}</b> naik, <b>${d.id.dec}</b> turun</span></div>`, 'rm-p')}
    ${bagianR(`<div class="kepala dekat"><h2>${{ lolos: 'Lolos kriteria', tunggu: 'Menunggu area entry', skor: 'Skor tertinggi, belum lolos' }[jenis]}</h2><button class="tautan" data-act="syarat">Kriteria</button></div>${L.map(barisEntry).join('')}${sisa > 0 ? `<button class="tautan" data-act="semuaya">Lihat ${sisa} saham lagi</button>` : ''}${wait.length > (jenis === 'tunggu' ? L.length + (sudah ? 1 : 0) : 0) && !(jenis === 'skor' && sudah) ? `<button class="tautan" data-act="tunggu">${wait.length} saham menunggu area entry</button>` : ''}${L.length > 1 ? '<button class="tautan" data-act="jalur">Lihat chart satu per satu</button>' : ''}`, '', 'id="calon"')}
    ${pekan ? bagianR(`<button class="baru" data-act="minggu"><span><b>Ringkasan mingguan</b>IHSG ${pct(CEK.ubah(ix.sp, 5))} dalam 5 hari bursa. Kinerja portofolio dan fokus minggu depan.</span><i>Buka</i></button>`) : ''}
    <section class="bagian" id="berita-h">${beritaHome()}</section>
    ${kb.length ? bagianR(`<div class="kepala"><h2>Perubahan sejak terakhir dibuka</h2></div><div class="penuh kabar">${kb.map((k) => `<button class="${k[2]}" ${k[3] ? 'data-pos' : 'data-open'}="${k[0]}"><b>${k[0]}</b><span>${esc(k[1])}</span></button>`).join('')}</div>`, '', 'id="kabar"') : ''}
    ${[[riil && S ? `<button class="lanjut" data-act="kemode" data-k="mainan"><b>Portofolio simulasi</b><span>${rp(S.t.nilai)}, ${persenU(S.t.untung, S.t.beli)}</span></button>` : '', sk.length ? lanjut('Sektor terkuat', `${esc(sk[0].n)}, ${pct(sk[0].v)}`, 'kesektor') : '', nk ? lanjut('Top gainer', `${nk.s}, ${pct(nk.d)}`, 'penggerak') : '', em && mi ? lanjut('Global', `Emas ${pct(em.d)}, minyak ${pct(mi.d)}`, 'kedunia') : ''], [pekan ? '' : lanjut('Ringkasan mingguan', `IHSG ${pct(CEK.ubah(ix.sp, 5))} 5 hari`, 'minggu'), lanjut('Kalender', esc(acaraDekat()) || 'Agenda bursa dan dividen', 'kalender')], [lanjut('Verifikasi klaim', 'Periksa pesan rekomendasi', 'klaim'), lanjut('Kalkulator saham', 'ARA/ARB, average, P/L net', 'kalku'), u ? lanjut('Track record', /^belum/.test(u.cap) ? 'Belum terbukti unggul dari acak' : esc(u.cap.replace('asal pilih', 'pilihan acak').replace(/^./, (c) => c.toUpperCase())), 'jujur') : '']].map((x) => bagianR(x.join(''), 'lanjutan')).join('')}
    ${ins ? bagianR('<div class="kepala"><h2>Pasang di HP</h2></div><p class="keterangan">Layar penuh dan bisa dibuka offline.</p><div class="duo" style="margin-top:.8rem"><button class="pil" data-act="noinstall">Nanti saja</button><button class="pil emas" data-act="install">Cara pasang</button></div>') : ''}
  </div>`;
  { const e = $('#berita-h'); e.hidden = !e.innerHTML; } home.x = reg; clearTimeout(home.t); home.t = setTimeout(ingatRangka, 1500);
}
const ingatRangka = () => { const t = (q) => $(`#v-home>.rumah>${q}`)?.offsetHeight || 0, x = { w: innerWidth, a: t('.rm-atas'), t: t('.rm-t') }, l = store.get('rangka', null); if (x.t && (!l || ['w', 'a', 't'].some((k) => l[k] !== x[k]))) store.set('rangka', x); };
// Belum ada data sama sekali: kepala tetap ada, satu sebab, satu tombol
function homeGagal() {
  const putus = navigator.onLine === false;
  $('#v-home').innerHTML = `<header class="atas"><span class="merek"><img src="icons/icon-192.png" alt="" width="26" height="26">Fin Sabana</span>${putus ? '<span class="segar penting" id="stt"><span>Offline</span></span>' : ''}</header><div class="isi rumah"><section class="bagian jawab"><h1>Data belum bisa dimuat</h1><p class="keterangan" style="margin:.35rem 0 .9rem">${putus ? 'HP sedang offline dan' : 'Server tidak menjawab dan'} belum ada data tersimpan di perangkat ini.</p><button class="pil emas lebar" data-act="refresh">Coba lagi</button></section></div>`;
}
addEventListener('online', () => { if (!DATA) load(); });
Object.assign(ACT, { alertentry: (b) => { jenisAL = 'harga'; ingatSheet(b.dataset.kode); }, semuatindakan: semuaTindakan, tandaibaca: () => { for (const a of AL) if (a.kena) a.baca = true; simpanAL(); bacaTeknikal(); home(); buzz(4); } });
