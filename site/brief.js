/* Daily Brief: beberapa kartu geser setelah closing BEI, tentang posisi sendiri. Setiap kalimat berasal dari aturan dan angka yang bisa dibuka.
   Portofolio tidak keluar dari HP: hanya memakai berkas yang sudah termuat untuk semua orang. Hitungannya di brief-hitung.js */
'use strict';
const BRIEF = (() => {
  const H = BRIEFH, NAMA = RAPORH.URUT.map((u) => u[2]), KATA = { menarik: 'Lolos kriteria', pantau: 'Pantau', netral: 'Netral', hindari: 'Hindari' }; let i = 0, n = 0;
  // Hanya setelah harga closing final. Selama sesi angkanya masih bergerak
  const boleh = () => !!DATA && !DATA.demo && !DATA.jalan && DATA.at >= Date.parse(hariData() + 'T09:20:00Z') && missed(hariData()) === 0 && !(asliAda() && kurangRiwayat());
  // Riil didahulukan; simulasi hanya bila tidak ada posisi riil
  const milik = () => { const r = pegangRiil(); return r.length ? { riil: true, l: r.map((x) => ({ s: x.s, cut: x.sl ? x.sl.h / 100 : 0 })) } : { riil: false, l: W.pos.filter((x) => BY[x.s]).map((x) => ({ s: x.s, cut: x.plan ? x.plan.cut : 0, t1: x.plan ? x.plan.t1 : 0 })) }; };
  const semua = () => [...new Set([...pegangRiil().map((x) => x.s), ...W.pos.map((x) => x.s), ...watch])].filter((s) => BY[s]);
  function potret() { if (!boleh() || !RAPOR.siap()) return; const l = store.get('brief', {}) || {}, s = Object.fromEntries(semua().map((c) => [c, [BY[c].v, RAPOR.kode(BY[c])]])); const p = H.potret(l.p, hariData(), s); if (JSON.stringify(p) !== JSON.stringify(l.p)) store.set('brief', { ...l, p }); }
  const dibaca = () => (store.get('brief', {}) || {}).b === hariData();

  // Perubahan 1 hari dari dua closing terakhir, bukan dari persen yang sudah dibulatkan, supaya rupiahnya sama dengan beranda
  const sehari = (s) => { if (s.old || (s.mk === 'id' && s.day < hariData())) return 0; const [a, b] = (s.sp || []).slice(-2), t = a > 0 && b === s.p ? (b / a - 1) * 100 : null; return t != null && Math.abs(t - s.d) < .011 ? t : s.d; };
  const hitung = (M) => { const X = kontribusi((s) => sebelum(BY[s]), sehari); return M.riil ? X.R : X.M; };

  /* ---------- isi kartu: [judul, isi] atau null ---------- */
  const sebelum = (s) => { if (s.mk === 'id') return bursaSebelum(s.day); let t = Date.parse(s.day) - 864e5; while ([0, 6].includes(new Date(t).getUTCDay())) t -= 864e5; return new Date(t).toISOString().slice(0, 10); };
  const batang = (l, f) => { const m = Math.max(...l.map((x) => Math.abs(x.u)), 1e-9); return l.map((x) => `<button class="xr-b" data-open="${x.s}"><b>${x.s}</b><i aria-hidden="true"><u class="${x.u < 0 ? 'min' : ''}" style="width:${((Math.abs(x.u) / m) * 50).toFixed(1)}%"></u></i>${f(x)}</button>`).join(''); };
  function porto(K, M) {
    if (M.l.length && K.baris.length) { const b = K.baris.slice().sort((x, y) => Math.abs(y.u) - Math.abs(x.u)), l = b.slice(0, 6), beda = K.pct - DATA.id.ix.d; return [M.riil ? 'Portofolio riil' : 'Portofolio simulasi', `<p class="br-ang"><b class="${warnaUang(Math.round(K.u))}">${plus(K.u)}</b><span class="${kls(K.pct)}">${pct(K.pct)}</span></p><p class="keterangan">${Math.abs(beda) < .05 ? 'Setara IHSG' : `${beda > 0 ? 'Outperform' : 'Underperform'} IHSG ${F1.format(Math.abs(beda))} poin`} (${pct(DATA.id.ix.d)}).</p><h3>Kontribusi per saham</h3><div class="xr-s">${batang(l, (x) => `<span class="${warnaUang(x.u)}">${plus(x.u)}<small>${pct(x.p)}</small></span>`)}</div>${b.length > l.length ? `<p class="keterangan kecil">${b.length - l.length} saham lain ${plus(b.slice(6).reduce((a, x) => a + x.u, 0))}.</p>` : ''}${l.some((x) => BY[x.s].mk === 'us') ? '<p class="halus">Saham AS: sesi terakhir, tanpa efek kurs.</p>' : ''}`]; }
    const w = watch.map((c) => BY[c]).filter((s) => s && !s.old && s.d != null).sort((a, b) => b.d - a.d); if (!w.length) return null; const l = w.length > 6 ? [...w.slice(0, 3), ...w.slice(-3)] : w;
    return ['Watchlist', `<p class="keterangan">${w.filter((s) => s.d > 0).length} dari ${w.length} saham naik. IHSG ${pct(DATA.id.ix.d)}.</p><div class="xr-s">${batang(l.map((s) => ({ s: s.s, u: s.d })), (x) => `<span class="${kls(x.u)}">${pct(x.u)}<small>${money(BY[x.s].p, BY[x.s].mk)}</small></span>`)}</div>`];
  }
  function gerakan(K, M) {
    const u = Object.fromEntries(K.baris.map((x) => [x.s, x.u])), dari = (l) => H.sorot(l.map((c) => BY[c]).filter((s) => s && gerakDari(s)).map((s) => ({ s: s.s, d: s.d, at: s.x.at, u: u[s.s] || 0 }))), x = dari(M.l.map((y) => y.s)) || dari(watch); if (!x) return null; const s = BY[x.s];
    return ['Pergerakan terbesar', `<button class="br-sh" data-open="${s.s}"><b>${s.s}</b><span>${esc(s.n)}</span><strong class="${kls(s.d)}">${pct(s.d)}</strong></button>${kenapa(s, true)}`];
  }
  function risiko(M) {
    const l = H.jarak(M.l.filter((x) => !BY[x.s].old).map((x) => ({ s: x.s, p: BY[x.s].p, cut: x.cut, at: BY[x.s].x.at }))); const ber = l.filter((x) => x.j != null); if (!ber.length) return null; /* tanpa stop loss sama sekali sudah ditagih di beranda */ const t = l.length - ber.length, kena = ber.filter((x) => x.j < 0).length, dekat = ber.filter((x) => x.j >= 0 && x.n != null && x.n < 1).length, m = Math.max(...ber.map((x) => Math.abs(x.j)), 1), o = (x) => (M.riil ? `data-act="aslipos" data-kode="${x.s}"` : `data-pos="${x.s}"`);
    return ['Jarak ke stop loss', `<p class="keterangan">${[kena ? `${kena} posisi di bawah stop loss.` : '', dekat ? `${dekat} posisi kurang dari 1 ATR.` : '', t ? `${t} posisi tanpa stop loss.` : ''].filter(Boolean).join(' ') || 'Semua posisi lebih dari 1 ATR di atas stop loss.'}</p><div class="xr-s">${l.slice(0, 7).map((x) => `<button class="xr-b br-j" ${o(x)}><b>${x.s}</b><i aria-hidden="true">${x.j == null ? '' : `<u class="${x.j < 0 ? 'min' : x.n != null && x.n < 1 ? 'dekat' : ''}" style="width:${((Math.abs(x.j) / m) * 100).toFixed(1)}%"></u>`}</i><span class="${x.j != null && x.j < 0 ? 'turun' : ''}">${x.j == null ? 'Belum ada' : x.j < 0 ? `−${F1.format(-x.j)}%` : `${F1.format(x.j)}%`}<small>${x.j == null ? 'stop loss' : x.j < 0 ? 'di bawah stop' : x.n == null ? `stop ${num(x.cut)}` : `${F1.format(x.n)} ATR`}</small></span></button>`).join('')}</div>`];
  }
  function status() {
    const P = (store.get('brief', {}) || {}).p, l = H.berubah(P, NAMA).filter((x) => BY[x.s]); if (!l.length) return null; const kr = (a, k) => (a.length ? `<small>${k}: ${a.slice(0, 3).join(', ')}${a.length > 3 ? `, +${a.length - 3}` : ''}</small>` : '');
    return ['Perubahan status', `<p class="keterangan">Dibanding closing ${day(P.lalu.h)}, saham di portofolio dan watchlist.</p><div class="br-l">${l.slice(0, 5).map((x) => `<button data-open="${x.s}"><b>${x.s}</b><span>${x.ubah ? `<strong>${KATA[x.dari] || 'Tidak likuid'} ke ${KATA[x.ke] || 'Tidak likuid'}</strong>` : ''}${kr(x.naik, 'Lulus')}${kr(x.turun, 'Tidak lulus')}</span></button>`).join('')}</div>`];
  }
  function pasar() {
    const d = DATA, k = sektor('id', 'd').filter((x) => x.l.length >= 3), sp = d.us && d.us.ix, w = (d.world || []).filter((x) => ['GCF', 'BZF', 'CLF', 'MTFF'].includes(x.id)).slice(0, 2), b = (n, k2, v) => `<dt>${n}${k2 ? `<small>${k2}</small>` : ''}</dt><dd class="${kls(v)}">${pct(v)}</dd>`;
    return ['Pasar', `<p class="br-ang"><b>${num(d.id.ix.p)}</b><span class="${kls(d.id.ix.d)}">${pct(d.id.ix.d)}</span></p>${breadth(d.id)}<dl class="rinci">${k.length > 1 ? b('Sektor terkuat', esc(k[0].n), k[0].v) + b('Sektor terlemah', esc(k.at(-1).n), k.at(-1).v) : ''}${sp ? b('S&amp;P 500', num(sp.p), sp.d) : ''}${w.map((x) => b(esc(x.n), `${num(x.p)} ${esc(x.u)}`, x.d)).join('')}</dl><button class="lanjut" data-act="why"><b>Skor pasar</b><span>${d.id.reg}/100</span></button>`];
  }
  function agenda() {
    const l = []; let t = Date.parse(hariData()) + 864e5; while (!hariBursa(t)) t += 864e5; const besok = new Date(t).toISOString().slice(0, 10), o = (b, k, a) => l.push(`<button ${a}><b>${b}</b><span>${k}</span></button>`);
    for (const a of AL.filter((x) => !x.kena && BY[x.s] && !BY[x.s].old).map((x) => [x, Math.abs(x.h / BY[x.s].p - 1) * 100]).filter((x) => x[1] <= 3).sort((a, b) => a[1] - b[1]).slice(0, 2)) o(a[0].s, `<strong>Alert ${num(a[0].h)}</strong><small>${F1.format(a[1])}% dari harga sekarang</small>`, `data-open="${a[0].s}"`);
    for (const s of watch.map((c) => BY[c]).filter((s) => s && s.plan && !s.old && s.v !== 'hindari' && s.p <= s.plan.hi && s.p >= s.plan.lo).slice(0, 3)) o(s.s, `<strong>Di area entry ${num(s.plan.lo)}–${num(s.plan.hi)}</strong><small>${layak(s) ? 'Lolos kriteria' : s.wait ? 'Menunggu konfirmasi' : 'Belum lolos kriteria'}</small>`, `data-open="${s.s}"`);
    for (const a of acaraKu(false, 8).slice(0, 4)) { const [j, k] = acaraTeks(a); o(day(a.t), `<strong>${esc(j)}</strong><small>${esc(k)}</small>`, 'data-act="kalender"'); }
    return ['Berikutnya', `<p class="keterangan">Bursa buka ${new Date(t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}${missed(besok) > 0 ? '' : ', 09.00 WIB'}.</p>${l.length ? `<div class="br-l">${l.join('')}</div>` : '<p class="keterangan">Tidak ada alert dekat, ex-date, atau agenda dalam 7 hari.</p>'}`];
  }
  function susun() { const M = milik(), K = hitung(M); return [porto(K, M), gerakan(K, M), risiko(M), status(), pasar(), agenda()].filter(Boolean); }

  /* ---------- layar ---------- */
  function buka(ke = 0) {
    if (!boleh()) return toast('Daily Brief tersedia setelah closing'); potret(); const l = susun(); n = l.length; i = Math.min(ke, n - 1);
    openSheet(`<div class="br"><header><h2>Daily Brief</h2><span>${new Date(Date.parse(hariData())).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}</span><button class="ikon tutup" data-act="close" aria-label="Tutup">${ICON.x}</button></header><div class="br-n" aria-hidden="true">${l.map(() => '<i></i>').join('')}</div><div class="br-g" tabindex="-1">${l.map(([t, x], k) => `<section role="group" aria-roledescription="kartu" aria-label="${k + 1} dari ${n}: ${t}"><h2>${t}</h2>${x}</section>`).join('')}</div><footer class="duo"><button class="pil" data-br="-1">Kembali</button><button class="pil emas" data-br="1">Lanjut</button></footer></div>`, { label: 'Daily Brief', ulang: () => buka(i) });
    const g = $('.br-g', SB); g.scrollLeft = i * g.clientWidth; g.addEventListener('scroll', () => { const k = Math.round(g.scrollLeft / (g.clientWidth || 1)); if (k !== i) { i = k; tanda(); buzz(3); } }, { passive: true }); tanda();
  }
  function tanda() { $$('.br-n i', SB).forEach((e, k) => e.classList.toggle('on', k <= i)); const [a, b] = $$('[data-br]', SB); if (!a) return; a.disabled = i === 0; b.textContent = i === n - 1 ? 'Selesai' : 'Lanjut'; if (i === n - 1 && !dibaca()) store.set('brief', { ...(store.get('brief', {}) || {}), b: hariData() }); }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-br]'); if (!b) return; const k = i + +b.dataset.br, g = $('.br-g', SB); if (k >= n) { closeSheet(); home(); return; } g.scrollTo({ left: k * g.clientWidth, behavior: hemat.matches ? 'auto' : 'smooth' }); });
  // Di beranda: menonjol sampai dibaca, sesudah itu menjadi satu baris di bawah
  const ringkas = () => { const M = milik(); if (!M.l.length) return `IHSG ${pct(DATA.id.ix.d)}. ${watch.length ? `${watch.length} saham watchlist.` : 'Pasar dan agenda.'}`; const K = hitung(M); return `${M.riil ? 'Portofolio' : 'Simulasi'} ${pct(K.pct)}, IHSG ${pct(DATA.id.ix.d)}.`; };
  const pintu = () => (boleh() && !dibaca() ? `<section class="bagian"><button class="baru" data-act="brief"><span><b>Daily Brief, ${day(hariData())}</b>${ringkas()}</span><i>Buka</i></button></section>` : ''), baris = () => (boleh() && dibaca() ? lanjut('Daily Brief', `Closing ${day(hariData())}`, 'brief') : '');
  ACT.brief = () => buka(0); return { pintu, baris, buka, potret, boleh, susun };
})();
