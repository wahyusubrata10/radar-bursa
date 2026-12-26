/* Portfolio X-ray: kinerja terhadap dua pembanding, sumber return, eksposur, fundamental gabungan, dan rebalancing. Semuanya dihitung di HP ini dari data yang sudah termuat. */
'use strict';
const XRAY = (() => {
  const H = XRAYH, X = { cara: 'batas', w: 25, dana: '', ...(store.get('xray', null) || {}) }; if (!['batas', 'rata', 'dana'].includes(X.cara)) X.cara = 'batas'; if (![15, 20, 25, 30, 40].includes(X.w)) X.w = 25; X.dana = String(X.dana || '').slice(0, 20);
  const catat = () => store.set('xray', { cara: X.cara, w: X.w, dana: X.dana }), riil = () => manaDompet === 'asli', p0 = (v) => `${F1.format(v)}%`;
  // Posisi terbuka dari mode yang sedang dipakai, dengan harga rupiah per lembar
  const posisi = () => (riil() ? ASLI.hitung(AS, bahan()).l.filter((x) => x.q > 0 && !x.salah) : W.pos).map((x) => { const b = BY[x.s]; return { s: x.s, q: x.q, b, p: b ? idr(b) : 0, v: b ? x.q * idr(b) : 0, lot: b ? unit(b) : 100 }; }).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const siap = () => (riil() ? asliAda() && !kurangRiwayat() : W.pos.length > 0) && posisi().length > 0;
  const pintu = () => { const l = (DATA.demo || !siap() ? '' : '<button class="lanjut" data-act="xray"><b>Portfolio X-ray</b><span>Sumber return, eksposur, valuasi, rebalancing</span></button>') + JURNAL.baris(); return l && `<section class="bagian lanjutan">${l}</section>`; };

  /* Tiga batang: portofolio, IHSG termasuk dividen, deposito. Keduanya selalu tampil, jadi tidak ada yang bisa memilih pembanding yang paling enak dilihat */
  const NAMA = { porto: 'Portofolio', ihsg: 'IHSG + dividen', deposito: 'Deposito 3%' }, kini = () => H.kinerja(AS, bahan());
  const lawan = (k) => ['ihsg', 'deposito'].filter((n) => k[n]).map((n) => { const d = Math.round(k.porto.u - k[n].u); return `<b class="${warnaUang(d)}">${d < 0 ? '−' : '+'}${rp(Math.abs(d))}</b> vs ${n === 'ihsg' ? 'IHSG' : 'deposito'}`; }).join(', ');
  function banding() {
    const k = kini(); if (!k) return ''; const l = ['porto', 'ihsg', 'deposito'].filter((n) => k[n]), m = Math.max(...l.map((n) => k.beli + k[n].u), 1);
    return `<section class="bagian"><div class="kepala"><h2>Portofolio vs benchmark</h2></div><p class="keterangan">Total pembelian ${rp(k.beli)}, tanggal dan nominal yang sama.</p>${l.map((n) => { const v = k.beli + k[n].u; return `<div class="asli-bar"><b>${NAMA[n]}</b><b>${rp(v)}</b><i aria-hidden="true"><u style="width:${((Math.max(0, v) / m) * 100).toFixed(1)}%;background:var(--${n === 'porto' ? 'ink' : 'batu1'})"></u></i><small class="${kls(k[n].pct)}">${pct(k[n].pct)}</small></div>`; }).join('')}<p class="keterangan" style="margin-top:.7rem">${lawan(k)}.${k.ihsg ? ' Dividen IHSG diasumsikan 3,5% per tahun sebelum pajak.' : ''}</p>${k.ihsg ? '' : `<p class="keterangan">${RW ? 'IHSG tidak tersedia untuk tanggal pembelian pertama.' : 'Data historis IHSG belum bisa dimuat.'}</p>${RW ? '' : '<button class="pil" data-act="asliulang" style="margin-top:.6rem">Coba lagi</button>'}`}${k.hari < 365 ? '<p class="halus" style="margin-top:.4rem">Periode di bawah 1 tahun, belum representatif.</p>' : ''}</section>`;
  }

  function kinerja() {
    const k = kini(); if (!k) return ''; const x = k.porto.xirr != null, baris = (n) => (k[n] ? `<tr><th>${NAMA[n]}</th><td class="${warnaUang(k[n].u)}">${plus(k[n].u)}</td><td class="${kls(k[n].pct)}">${pct(k[n].pct)}</td>${x ? `<td class="${kls(k[n].xirr)}">${k[n].xirr == null ? 'n/a' : pct(k[n].xirr)}</td>` : ''}</tr>` : '');
    return `<h2>Kinerja</h2><table class="rapor-p xr-t"><thead><tr><th>Sejak ${tglPanjang(k.awal)}</th><th>P/L</th><th>Return</th>${x ? '<th>XIRR</th>' : ''}</tr></thead><tbody>${baris('porto')}${baris('ihsg')}${baris('deposito')}</tbody></table><p class="keterangan kecil xr-k">Tanggal dan nominal pembelian sama. Dividen IHSG diasumsikan 3,5% per tahun sebelum pajak, dibelikan ulang.${x ? ' XIRR: return per tahun menurut tanggal arus kas.' : ' XIRR tersedia setelah 1 tahun.'}</p>`;
  }
  function sumber() {
    const o = H.sumber(ASLI.hitung(AS, bahan()).l), m = Math.max(...o.saham.map((x) => Math.abs(x.u)), 1), dt = (n, v, k) => `<dt>${n}${k ? `<small>${k}</small>` : ''}</dt><dd class="${warnaUang(v)}">${plus(v)}</dd>`;
    return `<h2>Sumber return</h2><dl class="rinci">${dt('Perubahan harga', o.harga, 'Realized dan unrealized')}${dt('Dividen', o.dividen, 'Setelah pajak 10%')}${dt('Fee', -o.fee, 'Termasuk estimasi fee jual')}<dt><b>Total P/L</b></dt><dd class="${warnaUang(o.untung)}">${plus(o.untung)}</dd></dl>
    ${o.saham.length > 1 ? `<div class="xr-s" role="list">${o.saham.map((x) => `<div role="listitem"><button class="xr-b" data-act="aslipos" data-kode="${x.s}"><b>${x.s}</b><i aria-hidden="true"><u class="${x.u < 0 ? 'min' : ''}" style="width:${((Math.abs(x.u) / m) * 50).toFixed(1)}%"></u></i><span class="${warnaUang(x.u)}">${plus(x.u)}<small>${pct(x.pct)}</small></span></button></div>`).join('')}</div><p class="keterangan kecil xr-k">Persen: kontribusi ke return portofolio. Jumlahnya sama dengan return total.</p>` : ''}`;
  }
  function eksposur(L) {
    const S = H.porsi(L.map((x) => ({ v: x.v, g: x.b.sec }))), T = H.porsi(L.map((x) => ({ v: x.v, g: x.s }))), daftar = (l) => l.map((x) => `<div class="xr-e"><b>${esc(x.g)}</b><i aria-hidden="true"><u style="width:${x.w.toFixed(1)}%"></u></i><span>${p0(x.w)}</span></div>`).join('');
    const efektif = 1 / T.reduce((a, x) => a + (x.w / 100) ** 2, 0); return `<h2>Eksposur sektor</h2><div class="xr-l">${daftar(S)}</div><h2>Bobot per saham</h2><div class="xr-l">${daftar(T.slice(0, 8))}</div>${T.length > 8 ? `<p class="keterangan kecil xr-k">${T.length - 8} saham lain ${p0(T.slice(8).reduce((a, x) => a + x.w, 0))}.</p>` : ''}${T.length > 1 ? `<p class="keterangan kecil xr-k">Konsentrasi setara ${F1.format(efektif)} saham berbobot sama, dari ${T.length} saham.</p>` : ''}`;
  }
  const butir = (s, v) => ({ v, pe: s.f.pe, pb: s.f.pb, div: s.f.div < 25 ? s.f.div : null, rs: s.old ? null : s.x.rs, rc: RAPOR.persen(s) });
  function fundamental(L) {
    const G = H.gabung(L.map((x) => butir(x.b, x.v))), M = H.tengah(DATA.stocks.filter((s) => s.mk === 'id' && !s.tb && !s.tp).map((s) => butir(s, 1))), F = [['pe', 'PER', (v) => `${F1.format(v)}x`], ['pb', 'PBV', (v) => `${F2.format(v)}x`], ['div', 'Dividend yield', p0], ['rs', 'Relative strength', (v) => F0.format(v)], ['rc', 'Report Card lulus', (v) => `${F0.format(v)}%`]].filter(([k]) => G[k][0] != null), porsi = [...new Set(F.map(([k]) => F0.format(G[k][1] * 100)))], sebagian = porsi.length === 1 ? (porsi[0] === '100' ? '' : ` Mencakup ${porsi[0]}% nilai portofolio.`) : ` Cakupan nilai portofolio: ${F.filter(([k]) => G[k][1] < .995).map(([k, n]) => `${n} ${F0.format(G[k][1] * 100)}%`).join(', ')}.`;
    return !F.length ? '' : `<h2>Valuasi dan kualitas</h2><table class="rapor-p xr-t"><thead><tr><th>Rata-rata tertimbang</th><th>Portofolio</th><th>Median BEI</th></tr></thead><tbody>${F.map(([k, n, f]) => `<tr><th>${n}</th><td><b>${f(G[k][0])}</b></td><td>${M[k] == null ? 'n/a' : f(M[k])}</td></tr>`).join('')}</tbody></table><p class="keterangan kecil xr-k">Median BEI: 147 saham acuan.${sebagian}${L.some((x) => !x.b.old && !(x.b.f.pe > 0)) && G.pe[0] != null ? ' Emiten rugi atau tanpa data laba tidak masuk PER.' : ''}</p>`;
  }

  /* ---------- rebalancing ---------- */
  const tolakBeli = (s) => s.v === 'hindari' || !!s.tp, uang = () => seratus(X.dana) / 100;
  function hasil(L) {
    if (X.cara === 'dana' && !(uang() > 0)) return '<p class="keterangan">Isi dana untuk melihat pembagiannya dalam lot.</p>';
    const r = H.rebalance(L.map((x) => ({ s: x.s, q: x.q, p: x.p, lot: x.lot, beku: !!x.b.old, tolak: tolakBeli(x.b) })), { cara: X.cara, w: X.w, dana: X.cara === 'dana' ? uang() : 0, beli: FEE.b, jual: FEE.s }), kena = new Map(r.aksi.map((x) => [x.s, x])), beku = L.filter((x) => x.b.old).map((x) => x.s), diam = X.cara === 'batas' ? r.l.filter((x) => !kena.has(x.s) && !r.mustahil && x.dari > X.w + H.TOLERANSI) : [], tolak = X.cara === 'batas' && !r.aksi.length && !r.mustahil ? [] : L.filter((x) => tolakBeli(x.b) && !x.b.old && kena.get(x.s)?.a !== 'jual').map((x) => x.s), ket = [tolak.length ? `${daftarKata(tolak)} tidak ditambah: berstatus Hindari atau tidak likuid.` : '', diam.length ? `${daftarKata(diam.map((x) => `${x.s} ${F0.format(x.dari)}%`))} melewati batas, tetapi ${diam.every((x) => beku.includes(x.s)) ? 'tidak diperdagangkan' : 'tidak bisa dijual per lot'}.` : beku.length ? `${daftarKata(beku)} tidak diperdagangkan.` : ''].filter(Boolean).join(' ');
    const jumlah = (x) => { const s = BY[x.s]; return `${F0.format(x.lot)} ${s.mk === 'us' ? 'lembar' : 'lot'}`; };
    if (r.mustahil) return `<p class="keterangan"><b>Belum ditemukan susunan lot untuk ${X.cara === 'batas' ? `batas ${X.w}%` : 'bobot rata'}.</b> ${X.cara === 'batas' ? 'Naikkan batas atau tambah saham lain.' : 'Harga per lot terlalu besar dibanding nilai portofolio.'}</p>${ket ? `<p class="keterangan kecil">${ket}</p>` : ''}`;
    if (!r.aksi.length) return `<p class="keterangan"><b>${diam.length ? 'Tidak ada transaksi yang bisa dilakukan.' : X.cara === 'batas' ? `Tidak ada saham yang melewati batas ${X.w}%.` : X.cara === 'dana' ? 'Dana belum cukup untuk 1 lot yang dibutuhkan.' : r.seimbang ? 'Bobot sudah mendekati rata.' : 'Tidak ada transaksi yang bisa mendekatkan bobot ke rata.'}</b></p>${ket ? `<p class="keterangan kecil">${ket}</p>` : ''}`;
    return `<table class="rapor-p xr-t xr-r"><thead><tr><th>Saham</th><th>Transaksi</th><th>Bobot</th></tr></thead><tbody>${r.l.filter((x) => kena.has(x.s)).sort((a, b) => r.aksi.indexOf(kena.get(a.s)) - r.aksi.indexOf(kena.get(b.s))).map((x) => { const a = kena.get(x.s); return `<tr><th>${x.s}</th><td><b>${a.a === 'jual' ? 'Jual' : 'Beli'} ${jumlah(a)}</b><small>${rp(a.uang)}</small></td><td>${F0.format(x.dari)}% ke ${F0.format(x.jadi)}%</td></tr>`; }).join('')}</tbody></table>
    <dl class="rinci"><dt>Sisa uang</dt><dd>${rp(r.kas)}</dd><dt>Estimasi fee</dt><dd>${rp(r.fee)}</dd></dl>${ket ? `<p class="keterangan kecil">${ket}</p>` : ''}`;
  }
  const isian = () => (X.cara === 'batas' ? `<div class="xr-w">${seg('xrw', [15, 20, 25, 30, 40].map((w) => [w, `${w}%`]), X.w)}</div>` : X.cara === 'dana' ? `<label class="uang asli-isian"><span>Dana baru</span><input id="xr-d" inputmode="numeric" autocomplete="off" enterkeyhint="done" maxlength="20" placeholder="0" value="${esc(X.dana)}"></label>` : '');
  const KET = { batas: 'Kelebihan bobot dialihkan ke saham lain di bawah batas. Toleransi 1 poin, kas tidak dihitung.', rata: 'Jual dan beli menuju bobot yang sama, kas tidak dihitung.', dana: 'Tanpa menjual: dana baru dibagi ke bobot yang paling kecil.' };
  function gambarR(isi = true) { const e = $('#xr-h', SB); if (!e) return; if (isi) { $('#xr-i', SB).innerHTML = isian(); $('#xr-k', SB).textContent = KET[X.cara]; } e.innerHTML = hasil(posisi()); }

  function buka() {
    if (!siap()) return toast('Belum ada posisi terbuka'); const L = posisi();
    openSheet(`<h2>Portfolio X-ray</h2><p class="keterangan">${riil() ? 'Portofolio riil' : 'Simulasi'}, ${L.length} saham, ${rp(L.reduce((a, x) => a + x.v, 0))}.</p>${riil() ? kinerja() + sumber() : ''}${eksposur(L)}${fundamental(L)}
    <h2>Rebalancing</h2>${seg('xrc', [['batas', 'Batas bobot'], ['rata', 'Bobot rata'], ['dana', 'Dana baru']], X.cara)}<p class="keterangan kecil xr-k" id="xr-k">${KET[X.cara]}</p><div id="xr-i">${isian()}</div><div id="xr-h" aria-live="polite">${hasil(L)}</div><p class="halus" style="margin-top:.8rem">Simulasi alokasi, bukan rekomendasi. Harga last price, sebelum slippage.</p>`, { label: 'Portfolio X-ray', ulang: buka });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-seg=xrc] button,[data-seg=xrw] button'); if (!b) return; const g = b.parentNode.dataset.seg; if (g === 'xrc') X.cara = b.dataset.v; else X.w = +b.dataset.v; catat(); gambarR(g === 'xrc'); });
  document.addEventListener('input', (e) => { if (e.target.id !== 'xr-d') return; X.dana = e.target.value; catat(); gambarR(false); });
  ACT.xray = buka; return { pintu, siap: () => !DATA.demo && siap(), banding, buka };
})();
