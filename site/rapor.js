/* Report Card: 6 aspek x 5 kriteria per emiten. Definisinya di rapor-hitung.js, angkanya dari pipeline/rapor.cjs.
   data/rapor.json (satu untuk semua orang) dipakai daftar, screener, dan peringkat; data/r/<KODE>.json diminta hanya saat tab Report Card dibuka */
'use strict';
const RAPOR = (() => {
  let K = {}, at = 0, buka1 = null, ke = 0; const simpan = new Map(), H = RAPORH, NAMA = Object.fromEntries(H.ASPEK.map(([k, n]) => [k, n]));
  const kode = (s) => K[s.s] || null, persen = (s) => H.persen(kode(s)), ringkas = (s) => { const k = kode(s); return k ? H.hitung(k) : null; };
  const TANDA = { 1: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8"/></svg>', 0: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>', '-': '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 8h7"/></svg>' }, KATA = { 1: 'lulus', 0: 'tidak lulus', '-': 'tanpa data' };
  const sel = (c) => `<i class="rc-${c === '-' ? 'n' : c}">${TANDA[c]}</i>`, urut = (k, i) => String(k).slice(i * 5, i * 5 + 5);
  // Peringkat di sektornya, dari emiten yang datanya cukup
  const peringkat = (s) => { const p = persen(s); if (p == null) return null; const l = Object.values(BY).filter((x) => x.mk === s.mk && x.sec === s.sec).map(persen).filter((x) => x != null); return l.length < 5 ? null : [l.filter((x) => x > p).length + 1, l.length]; };
  const tulis = (v, u, s) => (v == null ? '–' : u === 'x' ? `${v < 0 ? '−' : ''}${F2.format(Math.abs(v))}x` : u === '%' ? `${v < 0 ? '−' : ''}${F1.format(Math.abs(v))}%` : u === '±' ? pct(v) : u === 'rp' ? (v < 0 ? '−' : '') + big(Math.abs(v)) : u === 'thn' ? `${F0.format(v)} tahun` : /^dari/.test(u) ? `${F0.format(v)} ${u}` : F0.format(v));
  function batas(d, b, r, s) {
    if (d.k === 'fcf') return 'Harus positif'; if (d.k === 'rutin') return 'Min. 3 tahun'; if (d.k === 'cr' && d.u === 'dari 4') return 'Keempatnya positif'; if (d.k === 'naik') return 'Min. 2 dari 3 laporan tahunan terakhir'; if (d.k === 'm50' || d.k === 'm200') return `Di atas ${d.k.toUpperCase().replace('M', 'MA')}`; if (d.k === 'dps') return 'Tidak turun'; if (b == null) return ''; const t = tulis(b, d.u, s), a = d.r > 0 ? 'Min.' : 'Maks.';
    return d.b === 'median' ? `${a} ${t}, median ${r.luas ? 'saham acuan' : 'sektor'}` : d.b === 'pembayar' ? `${a} ${t}, median pembayar dividen` : d.b === 'rata' ? `${a} ${t}, rata-rata 3 tahun` : d.b === 'lalu' ? `${a} ${t}, setahun lalu` : `${a} ${t}`;
  }
  function kriteria(r, i, s) {
    const [h, v, b, p, a] = r.c[i], x = H.definisi(i, r.bank), d = { ...x, u: x.s }, c = h == null ? '-' : h, lewat = d.k === 'm50' || d.k === 'm200' || d.k === 'puncak', hl = p == null ? 0 : H.fraksi(p, s.mk, lewat), jarak = hl > 0 && s.p > 0 ? (hl / s.p - 1) * 100 : null;
    const harga = jarak == null || h == null ? '' : h ? `Batal di ${lewat ? 'bawah' : 'atas'} ${money(hl, s.mk)} (${pct(jarak)})` : `Lulus di ${lewat ? 'min.' : 'maks.'} ${money(hl, s.mk)} (${pct(jarak)})`;
    return `<li class="rc-k">${sel(String(c))}<div><span class="sr">${KATA[c]}: </span><b>${d.n}</b><small>${[a ? H.ALASAN[a] : '', a && h == null ? '' : batas(d, b, r, s)].filter(Boolean).join('. ')}</small>${harga ? `<small class="rc-h">${harga}</small>` : ''}</div><span>${tulis(v, d.u, s)}</span></li>`;
  }
  const baris = (k, i, on) => { const [a, n] = H.ASPEK[i], u = urut(k, i), y = u.split('1').length - 1, j = 5 - (u.split('-').length - 1); return `<button class="rc-b" data-aspek="${a}" aria-expanded="${on}" aria-label="${n}: ${y} dari ${j} kriteria lulus"><b>${n}</b><span class="rc-s" aria-hidden="true">${[...u].map(sel).join('')}</span><em>${j ? `${y}/${j}` : '–'}</em></button>`; };
  // Hal yang mengubah cara membaca angkanya, masing-masing satu kalimat
  const catatan = (t, s) => { if (!t) return ''; const c = Object.fromEntries(H.URUT.map((u, i) => [u[1], t.c[i]])), o = []; if (c.perS[4] === '!rugi') o.push('Laba 12 bulan terakhir negatif, sehingga beberapa kriteria gagal bersamaan.'); if (/^(Energi|Barang Baku|Bahan baku)$/.test(s.sec) && c.perS[0]) o.push('Sektor siklikal: PER rendah bisa terjadi di puncak siklus laba.'); if (c.yld[1] >= 15) o.push(`Dividend yield ${F0.format(c.yld[1])}% kemungkinan tidak berulang.`); return o.map((x) => `<p class="rc-c">${x}</p>`).join(''); };
  const wadah = () => '<div id="rapor-s"></div>';
  // Kerangka dari rapor.json langsung tampil; angkanya menyusul dari berkas emitennya
  function gambar(s) {
    const e = $('#rapor-s', SB), k = kode(s); if (!e) return; if (!k) { e.innerHTML = ''; return; } const fk = e.contains(document.activeElement) && document.activeElement.dataset.aspek; const h = H.hitung(k), r = simpan.get(s.s), q = peringkat(s), t = r && r.at === DATA.at ? r.d : null;
    e.innerHTML = `<h2>Report Card</h2><div class="rc-atas"><b>${h.lulus}<small>/${h.dari}</small></b><span>kriteria lulus${q ? `<br>Peringkat ${q[0]} dari ${q[1]}, ${esc(s.sec)}` : h.dari < H.N / 2 ? '<br>Data belum cukup untuk peringkat' : ''}</span></div>
    ${catatan(t, s)}<div class="rc">${H.ASPEK.map(([a], i) => { const on = buka1 === a; return baris(k, i, on) + (on ? `<ul class="rc-d" role="list">${t ? [0, 1, 2, 3, 4].map((j) => kriteria(t, i * 5 + j, s)).join('') : '<li class="rc-t">Memuat angka</li>'}</ul>` : ''); }).join('')}</div>
    <p class="halus rc-kaki">${t ? `${t.t ? `Laporan sampai ${bulanT(t.t)}. ` : ''}Pembanding: ${t.luas ? 'seluruh saham acuan' : `${t.n} saham acuan ${esc(s.sec)}`}. ` : ''}${BUKTI}</p>`;
    if (fk) $(`[data-aspek="${fk}"]`, e)?.focus({ preventScroll: true });
  }
  const BUKTI = 'Backtest 2023–2026, 147 saham acuan BEI: jumlah kriteria lulus tidak terbukti memprediksi return. Drawdown ≥30% lebih jarang pada kelompok teratas.';
  // Angka satu emiten; dipakai juga oleh tab Analisis dan Keuangan, jadi permintaan yang sama tidak dikirim dua kali
  const jalan = new Map();
  function ambil(s) {
    const r = simpan.get(s.s); if (r && r.at === DATA.at) return Promise.resolve(r.d); if (!kode(s)) return Promise.resolve(null); if (jalan.has(s.s)) return jalan.get(s.s); const at0 = DATA.at;
    const p = (async () => { const x = await fetch(`data/r/${encodeURIComponent(s.s)}.json`, { signal: batasWaktu(12e3) }); if (!x.ok) throw new Error(x.status); const d = await x.json(); if (d.v !== 1 || !Array.isArray(d.c) || d.c.length !== H.N || !d.c.every(Array.isArray)) throw new Error('format'); simpan.set(s.s, { at: at0, d }); return d; })().finally(() => jalan.delete(s.s)); jalan.set(s.s, p); return p;
  }
  const angka = (s) => { const r = simpan.get(s.s); return r && r.at === DATA.at ? Object.fromEntries(H.URUT.map((u, i) => [u[1], r.d.c[i]])) : null; };
  async function buka(s = cur) {
    if (!s || !kode(s)) return; gambar(s); const r = simpan.get(s.s); if (r && r.at === DATA.at) return; const no = ++ke, w = $('#rapor-s', SB);
    try { await ambil(s); if (no === ke && cur === s) gambar(s); }
    catch (z) { const t = $('.rc-t', SB); if (no === ke && t) t.textContent = 'Angka belum bisa dimuat. Periksa koneksi.'; } finally { if (no === ke && w) w.style.minHeight = ''; }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-aspek]'); if (!b || !cur) return; const a = b.dataset.aspek, y = b.getBoundingClientRect().top; buka1 = buka1 === a ? null : a; buzz(4); gambar(cur); const n = $(`[data-aspek="${a}"]`, SB); if (n) { SB.scrollTop += n.getBoundingClientRect().top - y; n.focus({ preventScroll: true }); } if (buka1) buka(); });
  async function muat() { const j = await kecil('rapor', 1, (x) => x.d && typeof x.d === 'object' && Object.values(x.d).every(H.utuh)); if (!j || j.at === at) return; const awal = !at, e = $('#rapor-s', SB); at = j.at; K = j.d; simpan.clear(); try { if (BRIEF.potret() && !isOpen && tab === 'home') home(); } catch (z) { console.error(z); }
    // Halaman yang dibuka sebelum berkas ini tiba (tautan langsung, notifikasi) disusun ulang; selain itu cukup isinya
    if (awal && isOpen && cur && kode(cur) && !LB.classList.contains('besar') && !/^(mod|srt)$/.test(document.activeElement?.id)) return openStock(cur.s);
    if (cur && kode(cur) && e && (e.innerHTML || SB.dataset.bag === 'usaha')) { e.style.minHeight = e.offsetHeight + 'px'; buka(); } const b = cur && $('#rc-baris', SB); if (b) b.innerHTML = isiPintu(cur); }
  // Satu baris di tab Grafik: enam kotak aspek, membuka tab Report Card
  const isiPintu = (s) => { const h = ringkas(s); return h ? `<button class="rc-p" data-loncat="usaha"><b>Report Card</b><span>${h.lulus}/${h.dari} lulus</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg><span class="rc-6">${H.ASPEK.map(([a, n], i) => { const u = urut(kode(s), i), [y, j] = h.aspek[a]; return `<span><small>${n}</small><em>${j ? `${y}/${j}` : '–'}</em><i aria-hidden="true">${[...u].sort((p, q) => '10-'.indexOf(p) - '10-'.indexOf(q)).map((v) => `<u class="${v === '1' ? 'ya' : v === '0' ? 'tdk' : ''}"></u>`).join('')}</i></span>`; }).join('')}</span></button>` : ''; }, pintu = (s) => `<div id="rc-baris">${isiPintu(s)}</div>`;
  // Dua emiten berdampingan, di lembar Bandingkan
  const adu = (a, b) => { const x = ringkas(a), y = ringkas(b); if (!x || !y) return ''; const pa = persen(a), pb = persen(b), beda = pa == null || pb == null ? 0 : pa - pb, n = (h, k) => (h.aspek[k][1] ? `${h.aspek[k][0]}/${h.aspek[k][1]}` : '–'), p = (h, k) => (h.aspek[k][1] ? h.aspek[k][0] / h.aspek[k][1] : -1); return `<h2>Report Card</h2><div class="kupu angka2">${H.ASPEK.map(([k, t]) => { const u = p(x, k), v = p(y, k), w = u < 0 || v < 0 ? 0 : u - v; return `<div><span class="${w > 0 ? 'menang' : ''}">${n(x, k)}</span><small>${t}</small><span class="${w < 0 ? 'menang' : ''}">${n(y, k)}</span></div>`; }).join('')}<div><span class="${beda > 0 ? 'menang' : ''}">${x.lulus}/${x.dari}</span><small>Total</small><span class="${beda < 0 ? 'menang' : ''}">${y.lulus}/${y.dari}</span></div></div>`; };
  return { muat, siap: () => at > 0, kode, ambil, angka, buka, wadah, pintu, adu, persen, ringkas, ada: (s) => !!kode(s), aspek: (s, k) => { const h = ringkas(s); return h && h.aspek[k] && h.aspek[k][1] >= 3 ? Math.round((h.aspek[k][0] / h.aspek[k][1]) * 100) : null; }, NAMA };
})();
