/* Susunan layar: tabel bacaan dan lembar Alat di halaman saham, Alat dan area entry di Screener, Tentang data di Pengaturan. Hanya pintu; isinya ada di berkas masing-masing */
'use strict';
const SUSUN = (() => {
  /* ---------- halaman saham, tab Grafik ---------- */
  // Bacaan saja, semuanya dengan bentuk yang sama: nama, nilai, warna. Yang menghitung sendiri ada di lembar Alat. Isi r-tek dan r-tangga datang dari pro.js
  const bacaan = (s) => `<h2 class="baca-j">Ringkasan teknikal</h2><div class="baca">${MFLOW.baris(s)}<details class="lipat" id="l-tek"><summary><b>Indikator teknikal</b><span id="r-tek"></span></summary><div id="tek-s"><p class="keterangan">Menghitung indikator</p></div></details><details class="lipat" id="l-tangga"><summary><b>Level harga</b><span id="r-tangga"></span></summary><div id="tangga-s"></div></details></div>
  <button class="baru" data-act="alatsaham" data-k="${s.s}"><span><b>Alat</b>${alat(s).map((x, i) => (i ? PENDEK(x[0]).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()) : PENDEK(x[0]))).join(', ')}.</span><i>Buka</i></button>`;
  const alat = (s) => [['Backtest strategi', '6 strategi teknikal, data 5 tahun.', `data-ujis="${s.s}"`], DCA.pintu(s), MUSIM.pintu(s.s), KALKULATOR.pintu(s), ['Compare', 'Return, Report Card, valuasi, sampai 4 saham.', `data-lawan="${s.s}"`]].filter(Boolean);
  const PENDEK = (t) => t.replace(/^Simulasi | strategi$/g, '');
  function alatSaham(code) { const s = BY[code]; if (s) openSheet(`<h2>Alat ${esc(code)}</h2>${alat(s).map(barisPintu).join('')}`, { label: 'Alat ' + code, ulang: () => alatSaham(code) }); }

  /* ---------- Screener ---------- */
  const pasar = () => (DATA.us ? [['id', 'Indonesia'], ['us', 'Amerika']].map(([k, t]) => `<button class="keping" data-mkc="${k}" aria-pressed="${ui.mk === k}">${t}</button>`).join('') + '<i class="sekat" aria-hidden="true"></i>' : '');
  function alatCari() {
    openSheet(`<h2>Tampilan dan alat</h2><div style="margin:.7rem 0 .5rem">${seg('lihat', [['daftar', 'Daftar'], ['tabel', 'Tabel']], ui.lihat)}</div>${[['Portfolio Builder', 'Bobot, risiko, dan backtest vs IHSG.', 'data-act="rakit"'], ['Tema dan grup usaha', 'Return Grup Barito, batu bara, nikel, dan lainnya vs IHSG.', 'data-act="tema"'], ['Goal planner', 'Setoran dan peluang mencapai target dana.', 'data-act="sasaran"'], ['Simulasi DCA', 'Setoran bulanan saham atau IHSG.', 'data-dca=""'], ['Chart Wall', 'Puluhan chart sekaligus, masing-masing vs IHSG.', 'data-act="dinding"'], ['Chart satu per satu', 'Geser chart mengikuti urutan daftar.', 'data-act="jalurcari"'], ['Earnings', 'Growth laba, turnaround, dan rekor laba semua emiten.', 'data-act="earnings"'], ['Multi-timeframe', 'Rating teknikal 1D, 1W, dan 1M: aligned, pullback, rebound.', 'data-act="mtf"'], ['Technical scan', 'Golden cross, MACD, Bollinger squeeze, gap, dan 21 sinyal lain.', 'data-act="scan"'], ['Chart dan candlestick pattern', 'Double bottom, triangle, engulfing, hammer, dan lainnya.', 'data-act="pola"'], ['Strategi investor', 'Kriteria Graham, Buffett, Lynch, CANSLIM, dan Minervini.', 'data-act="strategi"'], ['Skor fundamental', 'Piotroski F-Score, Altman Z-Score, dan peringkat Greenblatt.', 'data-act="skor"'], ['Compare', 'Return dan semua metrik, sampai 4 saham.', 'data-act="compare"'], ['Backtest', 'Strategi sendiri, satu atau semua saham.', 'data-act="racik"'], ['Scatter', 'Semua saham di dua sumbu.', 'data-act="sebar"'], ['Money flow', 'Akumulasi, distribusi, dan divergensi.', 'data-act="aruspasar"'], KALKULATOR.pintu(), MUSIM.pintu('IHSG')].filter(Boolean).map(barisPintu).join('')}`, { auto: true, label: 'Tampilan dan alat', ulang: alatCari });
  }
  // Saham Indonesia yang lolos kriteria (good) dan yang tinggal menunggu harga (wait). Yang sedang perlu tindakan tidak ikut
  const bahanE = () => { const id = DATA.stocks.filter((s) => s.mk === 'id'); return { id, good: id.filter((s) => layak(s)), wait: id.filter((s) => s.wait && s.plan && !bertugas(s.s)) }; };
  // Satu baris di atas daftar. Kriterianya untuk saham Indonesia, jadi tidak tampil di daftar Amerika
  function status() {
    const e = $('#cf'); if (!e) return; if (ui.mk !== 'id') { e.innerHTML = ''; return; } const { good, wait } = bahanE(), l = good.length ? good : wait;
    e.innerHTML = `<button class="rm-b" data-act="entry"><span><strong>${good.length ? `${good.length} lolos kriteria` : wait.length ? `${wait.length} menunggu area entry` : 'Belum ada yang lolos kriteria'}</strong>${l.length ? ` ${l.map((s) => s.s).join(', ')}` : ''}</span><b>Lihat</b></button>`;
  }
  const jarak = (s) => (s.wait === 'turun' ? s.p / rencana(s).hi - 1 : rencana(s).lo / s.p - 1) * 100;
  const barisE = (s) => `<button class="rm-e" data-open="${s.s}"><span><b class="kode">${s.s}</b><small>${esc(s.n)}</small></span>${s.plan && s.v !== 'hindari' ? garisan(rencana(s), s.p, { polos: true, belum: belumSah(s) }) : '<span></span>'}<span class="k"><b>${num(s.p)}</b><small>${s.wait ? `${s.wait === 'turun' ? 'Turun' : 'Naik'} ${F1.format(jarak(s))}%` : s.v === 'menarik' ? `R/R 1 : ${F1.format(s.plan.rr)}` : `Skor ${s.sc}`}</small></span></button>`;
  const alertE = (s) => { const a = AL.find((x) => x.s === s.s && !x.kena), h = s.wait === 'turun' ? rencana(s).hi : rencana(s).lo; return `<button class="rm-b" ${a ? `data-ingatkan="${s.s}"` : `data-act="alertentry" data-kode="${s.s}"`}><span>${a ? `Alert aktif di ${num(a.h)}` : `Area entry mulai ${num(h)}`}</span><b>${a ? 'Lihat alert' : 'Pasang alert'}</b></button>`; };
  function entry() {
    const { id, good, wait } = bahanE(), skor = good.length + wait.length ? [] : id.filter((s) => s.v === 'pantau' && !s.old && s.val >= 1e9).sort((a, b) => b.sc - a.sc).slice(0, 5), bagian = (t, k, l, f = barisE) => (l.length ? `<h2>${t}</h2><p class="keterangan">${k}</p><div class="sk-l">${l.map(f).join('')}</div>` : '');
    openSheet(`<h1>Area entry</h1>${bagian(`Lolos kriteria (${good.length})`, 'Semua kriteria terpenuhi dan harga di area entry. Risiko rugi tetap ada.', good)}${bagian(`Menunggu area entry (${wait.length})`, 'Kriteria lain lolos, harga belum di area entry.', wait, (s) => `<div>${barisE(s)}${alertE(s)}</div>`)}${bagian('Skor tertinggi, belum lolos', 'Belum ada saham yang lolos atau menunggu area entry.', skor)}
    <div class="sb-pintu"><button class="pil" data-act="syarat">Kriteria</button>${good.length + wait.length + skor.length > 1 ? '<button class="pil" data-act="jalur">Chart satu per satu</button>' : ''}</div><p class="halus">Saham Indonesia. Dalam backtest, saham yang lolos belum terbukti unggul dari pilihan acak.</p>`, { label: 'Area entry', ulang: entry });
  }

  /* ---------- Pengaturan ---------- */
  const barisJujur = () => { const u = UJI && UJI.rencana; return ['Track record', !u ? 'Sinyal live dan backtest.' : /^belum/.test(u.cap) ? 'Belum terbukti unggul dari acak.' : esc(u.cap.replace('asal pilih', 'pilihan acak').replace(/^./, (c) => c.toUpperCase())) + '.', 'data-act="jujur"']; };
  const tentang = () => `<h2>Tentang data</h2>${[['Metodologi dan sumber data', 'Skor, kriteria entry, dan asal data.', 'data-act="tentang"'], barisJujur()].map(barisPintu).join('')}`;
  function tentangSheet() {
    openSheet(`<h1>Tentang data</h1><h2>Skor</h2><p class="keterangan">Skor 0–100: tren 35%, akumulasi 20%, fundamental 20%, valuasi 15%, likuiditas 10%.</p>
    <h2>Lolos kriteria</h2><p class="keterangan">Skor min. ${minNilai()} hari ini, risk/reward memenuhi batas, dan harga di area entry. Risk/reward bukan win rate. Saat pasar bearish, kriteria lebih ketat.</p><button class="tautan" data-act="syarat">Kriteria lengkap</button>
    <h2>Backtest</h2><p class="keterangan">Dalam backtest beberapa tahun terakhir, metode ini belum signifikan mengungguli pilihan acak. Gunakan untuk screening dan risk management, bukan prediksi.</p><button class="tautan" data-act="jujur">Track record</button>
    <h2>Sumber data</h2><dl class="rinci"><dt>Harga dan laporan keuangan<small>Delay ±10 menit di jam bursa</small></dt><dd>Yahoo Finance</dd><dt>Harga cadangan BEI<small>${DATA.sb ? 'Sedang aktif' : 'Saat Yahoo tidak tersedia'}, tanpa volume dan dividen</small></dt><dd>CNBC Indonesia</dd><dt>Berita<small>Sentimen dinilai dari judul</small></dt><dd>Media, Google News</dd><dt>Libur bursa</dt><dd>BEI</dd><dt>Jadwal FOMC</dt><dd>Federal Reserve</dd></dl><p class="halus">${sejakData(DATA)}. Ex-date mendatang adalah estimasi dari tahun lalu.</p>`, { label: 'Tentang data', ulang: tentangSheet });
  }

  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mkc && b.dataset.mkc !== ui.mk) { ui.mk = b.dataset.mkc; buzz(5); listStocks(); $(`[data-mkc=${ui.mk}]`)?.focus({ preventScroll: true }); } else if (b.dataset.v && b.parentNode?.dataset.seg === 'lihat' && isOpen) closeSheet(); }); // tampilan berganti di belakang lembar, jadi lembarnya ditutup
  Object.assign(ACT, { alatsaham: (b) => alatSaham(b.dataset.k), alatcari: alatCari, entry, tentang: tentangSheet, jalurcari: () => bukaJalur([...new Set($$('#lst [data-open]').map((x) => x.dataset.open))].slice(0, 30)) });
  return { bacaan, pasar, status, tentang };
})();
