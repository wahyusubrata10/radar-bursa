/* Watchlist: strip di beranda, dan satu lembar dengan beberapa daftar serta kolom yang sama dengan tabel Screener. Semuanya hanya tersimpan di HP. Hitungannya di daftar-hitung.js */
'use strict';
const DAFTAR = (() => {
  const H = DAFTARH; let D = H.bersih(store.get('daftar', [])), pilih = '', st = Object.assign({ k: 'harga', i: -2, a: 1 }, store.get('daftark', null) || {}); if (!KOLOM[st.k] || !(st.i >= -2 && st.i < 4)) st = { k: 'harga', i: -2, a: 1 };
  const simpan = () => { const o = store.set('daftar', D); if (!o) toast(PENUH); return o; }, saham = (d) => H.isi(d, watch).map((c) => BY[c]).filter(Boolean), kini1 = () => D.find((x) => x.id === pilih) || null;
  /* ---------- beranda dan portofolio ---------- */
  function strip() {
    const l = saham(null); if (!l.length) return ''; return `<div class="kepala"><h2>Watchlist</h2><button class="tautan" data-act="watchlist">${l.length > 1 ? `Semua ${l.length}` : 'Buka'}</button></div><div class="geser dw-s">${l.slice(0, 20).map((s) => `<button data-open="${s.s}"><b>${s.s}</b><span>${num(s.p)}</span><em class="${kls(s.d)}">${s.old ? 'Beku' : arah(s.d)}</em></button>`).join('')}</div>`;
  }
  const kartu = () => { const l = saham(null); return `<div class="kepala"><h2>Watchlist</h2>${l.length ? '<button class="tautan" data-act="watchlist">Buka tabel</button>' : ''}</div>${l.length ? `<div class="penuh">${l.slice(0, 5).map(row).join('')}</div>${l.length > 5 ? `<button class="rm-b" data-act="watchlist"><span>${l.length - 5} saham lain</span><b>Lihat semua</b></button>` : ''}` : '<p class="keterangan">Tekan bintang di halaman saham untuk menambahkan.</p>'}`; };

  /* ---------- lembar ---------- */
  function layar(id) {
    if (id !== undefined) pilih = id; if (!kini1()) pilih = '';
    openSheet(`<div class="sb-kpl"><h2>Watchlist</h2>${pilih ? '<button class="tautan" data-act="dwatur">Atur daftar</button>' : ''}</div><div id="dw"></div>`, { label: 'Watchlist', ulang: () => layar() }); isi();
  }
  function isi() {
    const e = $('#dw', SB); if (!e) return; const d = kini1(), l0 = saham(d), K = KOLOM[st.k][1], ix = DATA.id.ix.d, r = H.ringkas(l0, ix), l = st.i === -2 ? (st.a > 0 ? l0 : l0.slice().reverse()) : H.urut(l0, st.i < 0 ? (s) => s.s : K[st.i][1], st.a), y = $$('.geser', e).map((g) => g.scrollLeft);
    const jd = (i, t) => { const on = st.i === i; return `<button data-dwu="${i}" aria-pressed="${on}" ${on ? `aria-label="${t}, urut ${st.a < 0 ? 'turun' : 'naik'}"` : ''}>${t}${on ? (st.a < 0 ? ' ↓' : ' ↑') : ''}</button>`; };
    e.innerHTML = `<div class="geser dw-d"><button class="keping" data-dwd="" aria-pressed="${!d}">Semua ${watch.filter((c) => BY[c]).length}</button>${D.map((x) => `<button class="keping" data-dwd="${x.id}" aria-pressed="${d === x}">${esc(x.n)} ${H.isi(x, watch).filter((c) => BY[c]).length}</button>`).join('')}${watch.length && D.length < H.MAKS ? '<button class="keping" data-act="dwbaru">+ Daftar</button>' : ''}</div>
    ${l0.length ? `<dl class="dw-r"><div><dt>Rata-rata 1 hari</dt><dd class="${kls(r.rata)}">${pct(r.rata)}</dd></div><div><dt>${r.us && r.beda != null ? 'BEI vs IHSG' : 'vs IHSG'}</dt><dd class="${kls(r.beda)}">${r.beda == null ? '–' : `${pct(r.beda)}`}</dd></div><div><dt>Naik, turun</dt><dd>${r.naik}, ${r.turun}</dd></div></dl>
    <div class="geser dw-k">${Object.entries(KOLOM).map(([k, x]) => `<button class="keping" data-dwk="${k}" aria-pressed="${st.k === k}">${x[0]}</button>`).join('')}</div>
    <div class="tabel dw-t"><div class="jd">${jd(-1, 'Saham')}${K.map((c, i) => jd(i, c[0])).join('')}</div>${l.map((s) => `<button class="tb" data-open="${s.s}"><span><b>${s.s}</b><small>${esc(s.n)}</small></span>${K.map((c) => c[2](c[1](s))).join('')}</button>`).join('')}</div>${st.i === -2 ? '' : '<button class="tautan" data-act="dwasal" style="margin-top:.6rem">Kembalikan ke urutan ditambahkan</button>'}${l0.length > 1 ? DINDING.pintu(d ? d.n : 'Watchlist') : ''}`
      : `<p class="keterangan" style="margin:1rem 0 .8rem">${d ? 'Daftar ini masih kosong.' : 'Tekan bintang di halaman saham untuk menambahkan.'}</p>${d ? '<button class="pil lebar" data-act="dwatur">Pilih saham</button>' : '<button class="pil lebar" data-act="kecari">Cari saham</button>'}`}`;
    $$('.geser', e).forEach((g, i) => { if (y[i] != null) g.scrollLeft = y[i]; });
  }
  // Nama, isi, dan penghapusan satu daftar. Bintang sahamnya tidak berubah
  function atur() {
    const d = kini1(); if (!d) return; openSheet(`<h2>Atur daftar</h2><label class="dw-n"><span>Nama</span><input id="dw-n" maxlength="24" value="${esc(d.n)}" autocomplete="off" enterkeyhint="done"></label><p class="keterangan kecil" id="dw-g" role="alert"></p><h2>Saham di daftar ini</h2><div class="dw-c">${watch.filter((c) => BY[c]).map((c) => centang(d.s.includes(c), 'data-dwc="' + c + '"', c, BY[c].n)).join('') || '<p class="keterangan">Watchlist masih kosong.</p>'}</div><button class="pil lebar" data-act="dwhapus" style="margin-top:1.1rem">Hapus daftar</button><p class="halus">Menghapus daftar tidak mengeluarkan sahamnya dari watchlist.</p>`, { label: 'Atur daftar', ulang: atur });
  }
  const centang = (on, o, a, b) => `<button class="dw-b" role="checkbox" aria-checked="${on}" ${o}><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></i><b>${esc(a)}</b><span>${esc(b)}</span></button>`;
  function baru(c) { openSheet(`<h2>Daftar baru</h2><label class="dw-n"><span>Nama</span><input id="dw-b" maxlength="24" placeholder="Contoh: Dividen" autocomplete="off" enterkeyhint="done"></label><p class="keterangan kecil" id="dw-g" role="alert"></p><button class="pil emas lebar" data-act="dwbuat" data-k="${c || ''}" style="margin-top:.8rem">Buat daftar</button>`, { auto: true, label: 'Daftar baru', ulang: () => baru(c) }); if (!ios) $('#dw-b')?.focus({ preventScroll: true }); }
  // Dari halaman saham: masuk ke daftar mana
  function untuk(c) { if (!D.length) return baru(c); openSheet(`<h2>${esc(c)} di daftar</h2><div class="dw-c" style="margin-top:.4rem">${D.map((x) => centang(x.s.includes(c), `data-dwi="${x.id}" data-c="${c}"`, x.n, `${H.isi(x, watch).length} saham`)).join('')}</div>${D.length < H.MAKS ? `<button class="tautan" data-act="dwbaru" data-k="${c}">Daftar baru</button>` : ''}`, { auto: true, label: `${c} di daftar`, ulang: () => untuk(c) }); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), d = b && b.dataset; if (!b) return; if (d.dwd != null) { pilih = d.dwd; buzz(4); layar(); } else if (d.dwk) { st = { k: d.dwk, i: -2, a: 1 }; store.set('daftark', st); buzz(4); isi(); $(`[data-dwk=${d.dwk}]`, SB)?.focus({ preventScroll: true }); } else if (d.dwu) { const i = +d.dwu; st.a = st.i === i ? -st.a : i < 0 ? 1 : -1; st.i = i; store.set('daftark', st); buzz(4); isi(); $(`[data-dwu="${i}"]`, SB)?.focus({ preventScroll: true }); }
    else if (d.dwc || d.dwi) { D = H.alih(D, d.dwi || pilih, d.dwc || d.c); simpan(); buzz(5); b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); }
  });
  document.addEventListener('change', (e) => { if (e.target.id !== 'dw-n') return; const g = H.bisa(D, e.target.value, pilih); $('#dw-g').textContent = g || ''; if (g) { e.target.value = kini1().n; return; } D = D.map((x) => (x.id === pilih ? { ...x, n: H.nama(e.target.value) } : x)); simpan(); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !/^dw-[nb]$/.test(e.target.id)) return; e.preventDefault(); if (e.target.id === 'dw-b') $('[data-act=dwbuat]', SB)?.click(); else e.target.blur(); });
  Object.assign(ACT, { watchlist: () => layar(''), dwbaru: (b) => baru(b.dataset.k), dwatur: atur, dwasal: () => { st.i = -2; st.a = 1; store.set('daftark', st); isi(); }, dwdaftar: (b) => untuk(b.dataset.k),
    dwbuat: (b) => { const v = $('#dw-b').value, g = H.bisa(D, v); if (g) { $('#dw-g').textContent = g; return; } const [l, id] = H.buat(D, v, b.dataset.k ? [b.dataset.k] : []); D = l; simpan(); buzz(8); pilih = id; if (b.dataset.k) { closeSheet(); toast(`${b.dataset.k} masuk ${H.nama(v)}`); } else layar(id); },
    dwhapus: () => { const d = kini1(), lama = D; D = D.filter((x) => x !== d); simpan(); pilih = ''; layar(''); toast(`Daftar ${d.n} dihapus`, 'Batalkan', () => { D = lama; simpan(); if ($('#dw', SB)) layar(d.id); toast('Daftar dikembalikan'); }); } });
  addEventListener('storage', (e) => { if (e.key === 'yh.daftar') { D = H.bersih(store.get('daftar', [])); isi(); } });
  return { strip, kartu, layar, untuk, ada: () => D.length, semua: () => D, pulihkan: (l) => { D = H.bersih(l); simpan(); } };
})();
