/* Jurnal trading: statistik penjualan dari catatan portofolio, riil atau simulasi. Hitungannya di jurnal-hitung.js. Tidak ada yang keluar dari HP */
'use strict';
const JURNAL = (() => {
  const H = JURNALH, J = { n: 12, k: null, banyak: 15 }, riil = () => manaDompet === 'asli', BLNP = (m) => new Date(Date.UTC(2020, m, 1)).toLocaleDateString('id-ID', { month: 'short', timeZone: 'UTC' });
  const harga = (s) => (BY[s] && !BY[s].old ? BY[s].p : null);
  function semua() {
    if (riil()) { if (!asliAda() || kurangRiwayat()) return []; const B = bahan(); return H.riil(ASLI.hitung(AS, B).l, (s) => ASLI.faktaDari(B, s).pecah, harga); }
    return H.simulasi(W.tx, (s) => ((BY[s] && BY[s].pecah) || []).map(([d, k]) => [d, k, 1]), harga);
  }
  const ada = () => !DATA.demo && semua().length > 0, baris = () => (ada() ? '<button class="lanjut" data-act="jurnal"><b>Jurnal trading</b><span>Win rate, profit factor, evaluasi exit</span></button>' : '');
  const ringkasRp = (v) => { const a = Math.abs(v), [b, u] = a >= 1e9 ? [1e9, ' M'] : a >= 1e6 ? [1e6, ' jt'] : [1e3, ' rb'], x = a / b; return a < 1 ? '0' : `${v < 0 ? '−' : ''}${(x >= 100 ? F0 : F1).format(x)}${u}`; };
  const namaB = (b) => (b.langkah === 1 ? `${BLNP(b.m)} ${b.y}` : b.langkah === 3 ? `Kuartal ${b.m / 3 + 1} ${b.y}` : `${b.y}`), pendek = (b, i, l) => (b.langkah === 12 ? b.y : b.langkah === 3 ? (b.m === 0 || i === 0 ? `'${String(b.y).slice(2)}` : '') : l.length > 6 && (l.length - 1 - i) % 2 ? '' : BLNP(b.m));
  const kali = (v) => `${(v >= 100 ? F0 : F2).format(v)}x`, hr = (v) => `${F0.format(v)} hari`;

  function grafik(B) {
    const at = Math.max(0, ...B.map((b) => b.u)), bw = Math.max(0, ...B.map((b) => -b.u)), t = at + bw || 1, nol = (at / t) * 100;
    return `<div class="jr-g" style="--n:${B.length};--nol:${nol.toFixed(2)}%" role="group" aria-label="P/L per periode">${B.map((b) => `<button data-jr="${b.k}" aria-pressed="${b.k === J.k}" ${b.n ? '' : 'disabled'} aria-label="${namaB(b)}: ${b.n ? `${plus(b.u)}, ${b.n} penjualan` : 'tidak ada penjualan'}"><i class="${b.u < 0 ? 'min' : ''}" style="height:${((Math.abs(b.u) / t) * 100).toFixed(2)}%"></i></button>`).join('')}</div><div class="jr-x" style="--n:${B.length}" aria-hidden="true">${B.map((b, i, l) => `<span>${pendek(b, i, l)}</span>`).join('')}</div>`;
  }
  const kotak = (n, v, k, w = '') => `<div><dt>${n}</dt><dd class="${w}">${v}</dd><dd class="k">${k}</dd></div>`;
  function angka(r) {
    const tak = 'Belum ada'; return `<dl class="jr-a">${kotak('Win rate', `${F0.format(r.win)}%`, r.impas != null ? `Break-even ${F0.format(r.impas)}%` : `${r.w} dari ${r.n}`)}${kotak('Profit factor', r.pf == null ? 'n/a' : kali(r.pf), r.pf == null ? 'Belum ada rugi' : 'Total untung / total rugi')}
    ${kotak('Rata-rata untung', r.aw == null ? 'n/a' : `+${ringkasRp(r.aw)}`, r.aw == null ? tak : pct(r.awp), r.aw == null ? '' : 'naik')}${kotak('Rata-rata rugi', r.ar == null ? 'n/a' : ringkasRp(-r.ar), r.ar == null ? tak : pct(r.arp), r.ar == null ? '' : 'turun')}
    ${kotak('Payoff ratio', r.payoff == null ? 'n/a' : kali(r.payoff), 'Rata-rata untung / rugi')}${kotak('Expectancy', `${r.harap > 0 ? '+' : ''}${ringkasRp(r.harap)}`, 'Per penjualan', warnaUang(r.harap))}
    ${kotak('Holding, untung', r.lw == null ? 'n/a' : hr(r.lw), 'Median')}${kotak('Holding, rugi', r.lr == null ? 'n/a' : hr(r.lr), 'Median')}</dl>`;
  }
  function exit(r) {
    const b = (n, x, t) => (x ? `<dt>${n}<small>${t}</small></dt><dd class="${kls(x.v)}">${pct(x.v)}</dd>` : ''); if (!r.sw && !r.sr) return '';
    return `<h2 class="jr-d">Harga setelah exit</h2><dl class="rinci">${b('Dijual untung', r.sw, r.sw && r.sw.v > 0 ? 'Harga lanjut naik setelah dijual' : 'Harga tidak lebih tinggi setelah dijual')}${b('Dijual rugi', r.sr, r.sr && r.sr.v > 0 ? 'Harga pulih setelah dijual' : 'Rugi lebih besar jika ditahan')}</dl><p class="keterangan kecil">Median harga sekarang terhadap harga jual, belum termasuk dividen.</p>`;
  }
  const butir = (x) => `<button class="lapis" ${riil() ? `data-act="aslipos" data-kode="${x.s}"` : BY[x.s] ? `data-open="${x.s}"` : 'disabled'}><b>${x.s}</b><b class="${warnaUang(x.u)}">${plus(x.u)}</b><small>${tglPanjang(x.t)}${x.buka ? `, ${F0.format(H.hari(x.buka, x.t))} hari` : ''}</small><small class="${warnaUang(x.u)}">${x.dasar > 0 ? pct((x.u / x.dasar) * 100) : ''}</small>${x.kini == null ? '' : `<span class="pesan">Sejak dijual ${pct(x.kini)}</span>`}</button>`;
  function isi() {
    const S = semua(), h = hariData(), l = H.saring(S, h > wib() ? h : wib(), J.n); if (!l.length) return '<p class="keterangan jr-0">Tidak ada penjualan di periode ini.</p>';
    const r = H.ringkas(l), B = H.batang(l, h > wib() ? h : wib(), J.n), p = B.find((b) => b.k === J.k && b.n), L = p ? l.filter((x) => H.dalam(p, x.t)) : l, t = H.temuan(r); if (!p) J.k = null;
    return `<p class="jr-t"><b class="${warnaUang(p ? p.u : r.u)}">${plus(p ? p.u : r.u)}</b><span>${p ? `${namaB(p)}, ${p.n} penjualan` : `${pct(r.pct)} dari cost basis, ${r.n} penjualan`}</span></p>${grafik(B)}
    <div class="kepala jr-d"><h2>Statistik</h2><span class="kecil diam">${r.n} penjualan</span></div>${t ? `<p class="jr-n"><b>${t[0]}.</b> ${t[1]}</p>` : ''}${angka(r)}${r.n < 30 ? '<p class="keterangan kecil">Di bawah 30 penjualan, statistiknya masih mudah berubah.</p>' : ''}${exit(r)}
    <div class="kepala jr-d"><h2>${p ? namaB(p) : 'Penjualan'}</h2>${p ? '<button class="tautan" data-act="jrsemua">Tampilkan semua</button>' : ''}</div><div class="penuh asli-daftar">${L.slice(0, J.banyak).map(butir).join('')}</div>${L.length > J.banyak ? `<button class="tautan" data-act="jrlagi">Tampilkan ${Math.min(15, L.length - J.banyak)} lagi</button>` : ''}`;
  }
  const gambar = () => { const e = $('#jr', SB); if (e) e.innerHTML = isi(); };
  function buka() {
    if (!ada()) return toast('Belum ada penjualan tercatat');
    openSheet(`<h2>Jurnal trading</h2><p class="keterangan">Realized P/L ${riil() ? 'portofolio riil' : 'simulasi'} setelah fee, belum termasuk dividen.</p><div class="jr-s">${seg('jrn', [[6, '6 bln'], [12, '1 thn'], [0, 'Semua']], J.n)}</div><div id="jr" aria-live="polite">${isi()}</div>`, { label: 'Jurnal trading', ulang: buka });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-seg=jrn] button,[data-jr]'); if (!b) return; if (b.dataset.jr) { const k = +b.dataset.jr; J.k = J.k === k ? null : k; buzz(4); } else { J.n = +b.dataset.v; J.k = null; } J.banyak = 15; gambar(); });
  Object.assign(ACT, { jurnal: buka, jrsemua: () => { J.k = null; J.banyak = 15; gambar(); }, jrlagi: () => { J.banyak += 15; gambar(); } });
  return { baris, ada, buka };
})();
