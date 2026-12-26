/* Tab Keuangan di halaman saham: laporan keuangan (tahunan, kuartal) dan fair value dari asumsi yang bisa diubah.
   data/k/<KODE>.json diminta hanya saat tab ini atau tab Analisis dibuka. Hitungannya di keuangan-hitung.js */
'use strict';
const KEU = (() => {
  const H = KEUH, simpan = new Map(), FV = new Map(); let ke = 0, lap = store.get('keulap', 'laba'), per = store.get('keuper', 'y'), baris = {}, T = null; if (!H.ISI[lap]) lap = 'laba'; if (per !== 'q') per = 'y';
  const SKN = { bear: 'Bear', base: 'Base', bull: 'Bull' }, wadah = () => '<div id="keu-s"></div><div id="sk-s"></div><div id="fv-s"></div>';
  // Satu permintaan per saham per data; dipakai bersama oleh tab Analisis. null: berkasnya tidak ada (belum ada laporan), melempar kalau koneksi gagal
  function ambil(s) {
    const a = simpan.get(s.s); if (a && a.at === DATA.at) return a.j; const j = fetch(`data/k/${encodeURIComponent(s.s)}.json`, { signal: batasWaktu(12e3) }).then((r) => { if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { if (d && !H.utuh(d)) throw new Error('format'); return d; }); simpan.set(s.s, { at: DATA.at, j }); j.catch(() => { if (simpan.get(s.s)?.j === j) simpan.delete(s.s); }); return j;
  }
  async function buka() {
    const e = $('#keu-s', SB), s = cur; if (!e || !s || e.dataset.siap === String(DATA.at)) return; const no = ++ke; if (!e.innerHTML) e.innerHTML = '<h2>Laporan keuangan</h2><p class="keterangan ku-tunggu">Memuat laporan</p>'; let j;
    const lain = pembanding(s); /* fair value memakai median sektor dan rata-rata PER, jadi menyusul setelah keduanya tiba */
    try { j = await ambil(s); } catch (x) { if (no === ke && cur === s) e.innerHTML = '<h2>Laporan keuangan</h2><p class="keterangan">Laporan belum bisa dimuat.</p><button class="tautan" data-act="keulang">Coba lagi</button>'; return; }
    if (no !== ke || cur !== s || !e.isConnected) return; e.dataset.siap = DATA.at; e.ku = j; if (!j) { e.innerHTML = '<h2>Laporan keuangan</h2><p class="keterangan">Laporan keuangan belum tersedia di sumber data.</p>'; return; }  gambar(e, s, j); SKOR.gambar(j); const f = $('#fv-s', SB); if (!f.innerHTML) f.innerHTML = '<h2>Fair value</h2><p class="keterangan">Menghitung</p>';
    const lengkap = await lain; if (no !== ke || cur !== s || !e.isConnected) return; if (lengkap) return fair(s, j); delete e.dataset.siap; /* tanpa pembanding angkanya bisa jauh berbeda: lebih baik tidak ada daripada salah, dan dicoba lagi saat tab dibuka lagi */ $('#fv-s', SB).innerHTML = '<h2>Fair value</h2><p class="keterangan">Data pembanding belum bisa dimuat.</p><button class="tautan" data-act="keulang">Coba lagi</button>';
  }
  // Median sektor (data/r) dan rata-rata PER (data/n). false: ada yang gagal dimuat. Berkas yang memang tidak ada (404) bukan kegagalan
  const pembanding = (s) => Promise.all([RAPOR.ambil(s), BAND.ambil(s)].map((p) => p.then(() => true, (x) => x.message === '404'))).then((l) => l.every(Boolean));

  /* ---------- laporan ---------- */
  const uang = (v, u) => { const x = Math.abs(v / u); return (v < 0 && x >= .005 ? '−' : '') + (x >= 100 ? F0 : x >= 10 ? F1 : F2).format(x); }, nilai = (v, jn, u) => (v == null ? '–' : jn === '%' ? `${v < 0 ? '−' : ''}${(Math.abs(v) >= 100 || (v <= -10 && innerWidth < 350) ? F0 : F1).format(Math.abs(v))}%` : uang(v, u));
  const kolomT = (t, i) => (T.ttm && i === T.t.length - 1 ? '12 bln' : per === 'y' ? (T.t.some((x, k) => k !== i && !(T.ttm && k === T.t.length - 1) && x.slice(0, 4) === t.slice(0, 4)) ? `${new Date(t).toLocaleDateString('id-ID', { month: 'short', timeZone: 'UTC' })} ${t.slice(2, 4)}` : t.slice(0, 4)) : `Q${Math.ceil(+t.slice(5, 7) / 3)} ${t.slice(2, 4)}`), mata = (j) => (j.cur === 'IDR' ? 'Rp' : j.cur);
  function gambar(e, s, j) {
    if (!(per === 'y' ? j.y : j.q).length) per = per === 'y' ? 'q' : 'y'; const ada = Object.keys(H.ISI).filter((k) => H.tabel(j, k, per).baris.length); if (!ada.includes(lap)) lap = ada[0];
    e.innerHTML = `<div class="ku-atas"><h2>Laporan keuangan</h2>${j.y.length && j.q.length ? seg('keuper', [['y', 'Tahunan'], ['q', 'Kuartal']], per) : ''}</div>${seg('keulap', ada.map((k) => [k, H.ISI[k].n]), lap)}<div id="ku-isi"></div>`; isi(j, true);
  }
  function isi(j, awal) {
    const e = $('#ku-isi', SB); if (!e) return; T = H.tabel(j, lap, per); const k = T.baris.some((b) => b[0] === baris[lap]) ? baris[lap] : T.baris[0][0]; baris[lap] = k; const n = T.t.length;
    e.style.setProperty('--n', n); e.innerHTML = `<div class="ku-g"><div class="ku-k" id="ku-k"></div><div class="ku-p" id="ku-p" aria-hidden="true"><i class="ku-0"></i>${T.t.map((_, i) => `<span><i class="${T.ttm && i === n - 1 ? 'ttm' : ''}"></i></span>`).join('')}</div></div>
    <div class="ku-t"><div class="ku-h"><span>${mata(j)} ${T.unit[1]}</span>${T.t.map((t, i) => `<b>${kolomT(t, i)}</b>`).join('')}</div>${T.baris.map(([b, nm, jn, v]) => `<button class="ku-b" data-ku="${b}" aria-pressed="${b === k}" aria-label="${nm}. ${v.map((x, i) => `${kolomT(T.t[i], i)} ${nilai(x, jn, T.unit[0])}`).join(', ')}"><span>${nm}</span>${v.map((x) => `<b class="${x < 0 ? 'turun' : ''}">${nilai(x, jn, T.unit[0])}</b>`).join('')}</button>`).join('')}</div>
    <p class="halus">${j.h && per === 'y' ? `12 bln: 12 bulan sampai ${bulanT(j.h)}${H.bedaTtm(j) ? ' menurut sumber data, berbeda dari jumlah empat kuartalnya' : ''}. ` : ''}${j.cur !== 'IDR' && cur.mk === 'id' ? `Laporan dalam ${j.cur}. ` : ''}Tanda – berarti tidak tersedia di sumber data.</p><button class="tautan" data-act="lbsektor" data-mk="${cur.mk}" data-k="${esc(cur.sec)}">Earnings sektor ${esc(cur.sec)}</button>`; lukis(j, awal);
  }
  // Batangnya persis di atas kolom tabelnya. Yang bergerak hanya skala dan posisi, jadi berganti baris terasa mengalir
  function lukis(j, awal) {
    const k = baris[lap], b = T.baris.find((x) => x[0] === k), v = b[3], a = Math.max(0, ...v.map((x) => x ?? 0)), z = Math.min(0, ...v.map((x) => x ?? 0)), r = a - z || 1, nol = a / r, p = $('#ku-p', SB), tulang = $$('span>i', p), jn = b[2], di = [...v].reverse().findIndex((x) => x != null), akhir = v.length - 1 - di;
    const pasang = () => { p.style.setProperty('--z', nol); tulang.forEach((el, i) => { const x = v[i]; el.style.setProperty('--s', x == null ? 0 : Math.max(.012, Math.abs(x) / r)); el.style.setProperty('--y', x < 0 ? 1 : -1); el.classList.toggle('minus', x < 0); }); };
    if (awal && !hemat.matches) { tulang.forEach((el) => el.style.setProperty('--s', 0)); p.style.setProperty('--z', nol); requestAnimationFrame(() => requestAnimationFrame(pasang)); } else pasang();
    const Y = jn === 'uang' ? H.yoy(j, k, per) : [], g = [...Y].reverse().find((x) => x != null), gi = Y.lastIndexOf(g), c = per === 'y' && jn === 'uang' ? H.cagr(j, k) : null, sebelum = v[akhir - 1];
    $('#ku-k', SB).innerHTML = `<span>${b[1]}</span><b>${v[akhir] == null ? '–' : jn === '%' ? nilai(v[akhir], jn) : `${uang(v[akhir], T.unit[0])}`}</b>${jn === '%' && sebelum != null ? `<small>${kolomT(T.t[akhir - 1], akhir - 1)} ${nilai(sebelum, jn)}</small>` : ''}${g != null ? `<small><em class="${k === 'debt' || k === 'cx' ? '' : kls(g)}">${pct(g)}</em> YoY ${kolomT(T.t[gi], gi)}</small>` : ''}${c != null ? `<small><em class="${k === 'debt' || k === 'cx' ? '' : kls(c)}">${pct(c)}</em> CAGR 3 thn</small>` : ''}`;
    $$('.ku-b', SB).forEach((x) => x.setAttribute('aria-pressed', x.dataset.ku === k));
  }

  /* ---------- fair value ---------- */
  function bahanFV(s, j) {
    if (!(s.f.pe > 0) || !(s.p > 0)) return null; const r = RAPOR.angka(s) || {}, b = BAND.pita(s), siklik = /^(Energi|Barang Baku|Bahan baku)$/.test(s.sec), ni = (j && j.d.ni ? j.d.ni[0] : []).filter((x) => x != null), eps = s.p / s.f.pe, rata0 = j && j.fx && j.sh && ni.length >= 3 ? (ni.reduce((a, x) => a + x, 0) / ni.length) * j.fx / j.sh : null;
    const z = (k) => { const v = j && j.d[k]; return v ? v[2] ?? v[0].at(-1) : null; }, rata = H.epsRata(eps, rata0, s.p), tolak = H.pagar({ pe: s.f.pe, old: s.old, keuangan: !!(j && j.bank) || s.sec === 'Keuangan', ni: z('ni'), op: z('op'), tahunan: j && j.d.ni ? j.d.ni[0] : [], luar: !!(LAPOR && LAPOR.d[s.s] && LAPOR.d[s.s].b.some((b) => b[0] === 'luar' && b[1])) });
    return { tolak, eps, rata, dipotong: rata0 > 1.5 * eps, siklik, x: { laba3: j ? H.cagr(j, 'ni') : null, rev3: j ? H.cagr(j, 'rev') : null, per: b, med: r.perS && r.perS[2] > 0 ? r.perS[2] : 10, payout: r.pay ? r.pay[1] : null, p: s.p, us: s.mk === 'us' }, riwayat: !!b };
  }
  function fair(s, j) {
    const e = $('#fv-s', SB); if (!e) return; const B = bahanFV(s, j); if (!B) { e.innerHTML = `<h2>Fair value</h2><p class="keterangan">${s.f.pe == null && j && j.d.ni && (j.d.ni[2] ?? j.d.ni[0].at(-1)) <= 0 ? 'Laba 12 bulan negatif, valuasi berbasis laba tidak bermakna.' : 'PER tidak tersedia, fair value tidak bisa dihitung.'}</p>`; return; }
    if (B.tolak) { e.innerHTML = `<h2>Fair value</h2><p class="keterangan">${B.tolak}</p>`; return; }
    let F = FV.get(s.s); if (F && F.at !== DATA.at && F.ubah) { /* data baru: EPS dan harga ikut data, asumsi yang sudah diubah tetap */ if (!B.rata) F.dasar = 'ttm'; const baru = susunSk(B, F.dasar); for (const k in baru) { const { g, pe, r, n } = F.sk[k]; baru[k] = { ...baru[k], g, pe, r, n }; } F.sk = baru; F.at = DATA.at; } if (!F || F.at !== DATA.at) { const dasar = B.siklik && B.rata ? 'rata' : 'ttm'; F = { at: DATA.at, dasar, k: 'base' }; F.sk = susunSk(B, dasar); FV.set(s.s, F); } F.B = B;
    e.innerHTML = `<div class="ku-atas"><h2>Fair value</h2><button class="tautan" data-act="fvulang" id="fv-u" hidden>Reset</button></div><div class="fv-atas"><b id="fv-v"></b><span id="fv-d"></span></div><p class="keterangan kecil">Simulasi dari asumsi growth, exit PER, dan required return. Bukan target harga.</p><div class="fv-g" id="fv-g" aria-hidden="true"></div>${seg('fvk', Object.entries(SKN), F.k)}
    <div class="fv-a">${geser('g', 'Growth laba per tahun', -10, 25, 1)}${geser('pe', 'Exit PER', 1, 50, .5)}${geser('r', 'Required return', 6, 20, 1)}</div>
    <div class="fv-p"><span>Periode</span>${seg('fvn', [[3, '3 thn'], [5, '5 thn'], [10, '10 thn']], F.sk[F.k].n)}</div>${B.rata ? `<div class="fv-p"><span>EPS dasar</span>${seg('fve', [['ttm', '12 bulan'], ['rata', `Rata-rata ${j.d.ni[0].filter((x) => x != null).length} thn`]], F.dasar)}</div>` : ''}
    <dl class="rinci" id="fv-r"></dl><p class="halus">Asumsi awal: growth separuh dari CAGR 3 tahun, exit PER antara PER sekarang dan ${B.riwayat ? 'rata-rata 3 tahun saham ini' : 'median sektor'}${B.siklik && B.rata ? `, EPS rata-rata${B.dipotong ? ' (maks. 1,5x EPS 12 bulan)' : ''} karena sektornya siklikal` : ''}. Dividen sebelum pajak.${B.riwayat ? '' : ' Riwayat PER saham ini belum cukup, akurasi rendah.'}${LAPOR ? '' : ' Pemeriksaan laba non-operasional belum termuat.'}${j && j.d.ni && j.d.ni[0].some((x) => x < 0) ? ' Emiten ini pernah rugi dalam 4 tahun terakhir, hasilnya sangat sensitif terhadap asumsi.' : ''}</p>`;
    hitungFV(s, true);
  }
  const susunSk = (B, dasar) => Object.fromEntries(H.skenario({ ...B.x, eps: dasar === 'rata' ? B.rata : B.eps }).map((a) => [a.k, a]));
  const geser = (k, n, a, b, st) => `<div class="dc-atur"><label for="fvs-${k}">${n}</label><b id="fvs-${k}t"></b><input type="range" id="fvs-${k}" data-fv="${k}" min="${a}" max="${b}" step="${st}"></div>`, hargaF = (s, v) => (s.mk === 'us' ? money(v, 'us') : money(Math.round(v / (v >= 1000 ? 10 : 1)) * (v >= 1000 ? 10 : 1), 'id'));
  function hitungFV(s, langsung) {
    const F = FV.get(s.s), a = F && F.sk[F.k]; if (!a || !$('#fv-v', SB)) return; const v = H.wajar(a), beda = (v / s.p - 1) * 100, r = H.hasil(s.p, a), g = H.tersirat(s.p, a), V = Object.fromEntries(Object.entries(F.sk).map(([k, x]) => [k, H.wajar(x)])), laba3 = F.B.x.laba3;
    for (const k of ['g', 'pe', 'r']) { const el = $('#fvs-' + k, SB); if (document.activeElement !== el || langsung) el.value = a[k]; const t = k === 'pe' ? `${F1.format(a.pe)}x` : pct(a[k], 0).replace('+', k === 'g' ? '+' : ''); $(`#fvs-${k}t`, SB).textContent = t; el.setAttribute('aria-valuetext', t); el.style.setProperty('--n', ((el.value - el.min) / (el.max - el.min)) * 100 + '%'); }
    kejar($('#fv-v', SB), v, (x) => hargaF(s, x), langsung); $('#fv-d', SB).innerHTML = `<em class="${kls(beda)}">${pct(beda, 0)}</em> dari harga ${money(s.p, s.mk)}`; $('#fv-u', SB).hidden = !F.ubah;
    // Tiga skenario dan harga sekarang pada satu garis
    const l = [...Object.values(V), s.p], lo = Math.min(...l) * .92, hi = Math.max(...l) * 1.08, X = (x) => (((x - lo) / (hi - lo)) * 100).toFixed(2) + '%', q = Object.values(V), kiri = Math.min(...q), kanan = Math.max(...q); $('#fv-g', SB).innerHTML = `<i class="fv-b" style="left:${X(kiri)};right:calc(100% - ${X(kanan)})"></i>${Object.entries(V).map(([k, x]) => `<i class="fv-t ${k === F.k ? 'on' : ''}" style="left:${X(x)}"></i>`).join('')}<i class="fv-h" style="left:${X(s.p)}"></i><span style="left:${X(s.p)}" class="${(s.p - lo) / (hi - lo) > .8 ? 'fv-kn' : (s.p - lo) / (hi - lo) < .2 ? 'fv-kr' : ''}">Last ${num(s.p)}</span>`;
    $('#fv-r', SB).innerHTML = `<dt>Return jika beli di harga sekarang<small>Per tahun, termasuk dividen payout ${F0.format(a.bagi)}%</small></dt><dd class="${kls(r)}">${r == null ? '–' : pct(r)}</dd><dt>Growth tersirat di harga sekarang<small>${g == null ? 'Tidak ada growth yang memenuhi asumsi ini' : `Agar return ${F0.format(a.r)}% per tahun tercapai${laba3 != null ? `. Realisasi CAGR 3 tahun ${pct(laba3)}` : ''}`}</small></dt><dd>${g == null ? '–' : pct(g)}</dd>${Object.entries(V).map(([k, x]) => `<dt>${SKN[k]}<small>Growth ${pct(F.sk[k].g, 0)}, exit PER ${F1.format(F.sk[k].pe)}x</small></dt><dd>${hargaF(s, x)}</dd>`).join('')}`;
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), w = $('#keu-s', SB); if (!b || !cur || !w) return; const sg = b.parentNode?.dataset?.seg, j = w.ku, F = FV.get(cur.s);
    if (b.dataset.ku && j) { baris[lap] = b.dataset.ku; buzz(4); lukis(j); } else if (sg === 'keulap' && j) { lap = b.dataset.v; store.set('keulap', lap); isi(j, true); } else if (sg === 'keuper' && j) { per = b.dataset.v; store.set('keuper', per); gambar(w, cur, j); $('[data-seg=keuper] [aria-pressed=true]', w)?.focus({ preventScroll: true }); }
    else if (F && sg === 'fvk') { F.k = b.dataset.v; setSeg($('[data-seg=fvn]', SB), F.sk[F.k].n); hitungFV(cur); } else if (F && sg === 'fvn') { for (const k in F.sk) F.sk[k].n = +b.dataset.v; F.ubah = F.ubah || +b.dataset.v !== 5; hitungFV(cur); } else if (F && sg === 'fve') { F.dasar = b.dataset.v; F.ubah = F.ubah || F.dasar !== (F.B.siklik && F.B.rata ? 'rata' : 'ttm'); const lama = F.sk; F.sk = susunSk(F.B, F.dasar); for (const k in F.sk) { F.sk[k].n = lama[k].n; F.sk[k].r = lama[k].r; } hitungFV(cur); }
  });
  document.addEventListener('input', (e) => { const k = e.target.dataset?.fv, F = cur && FV.get(cur.s); if (!k || !F) return; const v = +e.target.value; if (k === 'r') for (const x in F.sk) F.sk[x].r = v; else F.sk[F.k][k] = v; F.ubah = true; hitungFV(cur); });
  Object.assign(ACT, { keulang: () => { const e = $('#keu-s', SB); if (e) { e.innerHTML = ''; buka(); if ($('[data-act=bandulang]', SB)) ACT.bandulang(); } }, fvulang: () => { FV.delete(cur.s); buzz(6); fair(cur, $('#keu-s', SB).ku); } });
  return { wadah, buka, ambil, pembanding, bahan: bahanFV, nilai: (s, j) => { const B = bahanFV(s, j); return B && !B.tolak && susunSk(B, B.siklik && B.rata ? 'rata' : 'ttm'); } };
})();
