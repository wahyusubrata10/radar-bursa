/* Skor fundamental: F-Score, Z-Score, EV/EBIT, dan ROIC. Bagian di tab Keuangan memakai data/k/<KODE>.json yang sudah dimuat tab itu;
   layar peringkat dan filter memakai data/skor.json (satu untuk semua orang). Definisinya di skor-hitung.js */
'use strict';
const SKOR = (() => {
  const H = SKORH, KZ = { aman: ['Zona aman', 'naik'], abu: ['Zona abu-abu', 'diam'], bahaya: ['Zona distress', 'turun'] }; let D = null, at = 0, sedang = null, gagal = false, buka1 = null, st = { mk: 'id', j: 'f', f: null, cair: true }, n = 30;
  const x1 = (v) => `${v < 0 ? '−' : ''}${(Math.abs(v) >= 100 ? F0 : F1).format(Math.abs(v))}`, x2 = (v) => `${v < 0 ? '−' : ''}${F2.format(Math.abs(v))}`;
  // Objek saham dibuat ulang tiap data dimuat; skor yang sudah ada langsung ditempel lagi
  const pasang = () => { if (D) for (const s of [...DATA.stocks, ...LAIN.semua()]) if (D[s.s]) s.sk = D[s.s]; };
  const segarkan = () => { if (ui.q.trim()) listStocks(); if (isOpen && $('#jml')) hitung(); };
  function muat() {
    if (D && at === DATA.at) return Promise.resolve(); if (sedang) return sedang; const t = DATA.at; gagal = false;
    return (sedang = kecil('skor', 1, (x) => x.d && typeof x.d === 'object').then((j) => { sedang = null; if (!j) { gagal = !D; segarkan(); return; } at = t; D = Object.fromEntries(Object.entries(j.d).filter((x) => H.utuh(x[1]))); pasang(); segarkan(); }));
  }

  /* ---------- bagian di tab Keuangan ---------- */
  const tulis = (v, u) => (v == null ? '–' : u === '%' ? `${x1(v)}%` : u === 'jt' ? `${v >= 1000 ? F1.format(v / 1000) + ' M' : F0.format(v) + ' jt'}` : x2(v) + 'x');
  function butir(x, i) { const [, nama, u, syarat] = H.F[i], c = x[0] == null ? 'n' : x[0], k = i === 3 ? (x[1] == null ? '' : tulis(x[1], 'x')) : `${tulis(x[1], u)}${x[2] == null ? '' : `<small>${tulis(x[2], u)}</small>`}`; return `<li class="rc-k">${RAPOR.tanda(c === 'n' ? '-' : c)}<div><span class="sr">${{ 1: 'Lulus', 0: 'Gagal', n: 'Tanpa data' }[c]}: </span><b>${nama}</b><small>${x[0] == null ? 'Data tidak tersedia' : i === 3 && x[1] == null ? `${syarat}. Laba bersih negatif` : syarat}</small></div><span class="sk-v">${k}</span></li>`; }
  const isiF = (f) => H.GRUP.map(([n, a, b]) => `<h3 class="sk-h">${n}</h3><ul class="rc-d" role="list">${f.f.slice(a, b).map((x, i) => butir(x, a + i)).join('')}</ul>`).join('') + `<p class="halus">Tahun buku sampai ${bulanT(f.t)} terhadap tahun sebelumnya (angka kecil). Utang memakai total utang.</p>`;
  const isiZ = (f) => `<dl class="rinci">${[['Modal kerja / aset', 6.56], ['Laba ditahan / aset', 3.26], ['EBIT / aset', 6.72], ['Ekuitas / liabilitas', 1.05]].map(([t, b], i) => `<dt>${t}<small>${x2(f.x[i])} × ${F2.format(b)}</small></dt><dd>${x2(f.x[i] * b)}</dd>`).join('')}</dl><p class="halus">Z''-Score untuk perusahaan non-manufaktur. Di atas ${F1.format(H.ZONA[0])} aman, di bawah ${F1.format(H.ZONA[1])} zona distress. Buyback besar, utilitas, dan akumulasi rugi lama menurunkan skor.</p>`;
  const posisi = (z) => Math.max(1.5, Math.min(98.5, ((z + 2) / 9) * 100)); // skala −2 sampai 7
  function bagian(j) {
    const f = j && j.f && Array.isArray(j.f.f) && j.f.f.length === H.F.length ? j.f : null; if (j && (j.bank || BY[j.s]?.sec === 'Keuangan')) return '<h2>Skor fundamental</h2><p class="keterangan">F-Score dan Z-Score tidak dirancang untuk sektor keuangan. Gunakan Report Card.</p>'; if (!f) return ''; const z = H.zona(f.z), b = (k, isi, d) => `<button class="sk-b" data-sk="${k}" aria-expanded="${buka1 === k}">${isi}</button>${buka1 === k ? `<div class="sk-d">${d()}</div>` : ''}`;
    return `<h2>Skor fundamental</h2><div class="sk">${f.F == null ? '' : b('f', `<span><b>Piotroski F-Score</b><small>${f.F >= 7 && f.rugi ? 'Membaik, masih rugi' : f.F >= 7 ? 'Kuat' : f.F >= 4 ? 'Sedang' : 'Lemah'}${f.n < 9 ? `, ${f.n} kriteria ada datanya` : ''}</small></span><em>${f.F}<small>/${f.n}</small></em><i class="sk-9" aria-hidden="true">${f.f.map((x) => `<u class="${x[0] === 1 ? 'ya' : x[0] === 0 ? 'tdk' : ''}"></u>`).join('')}</i>`, () => isiF(f))}
    ${f.z == null ? '' : b('z', `<span><b>Altman Z-Score</b><small class="${KZ[z][1]}">${KZ[z][0]}</small></span><em>${x2(f.z)}</em><i class="sk-z" aria-hidden="true"><u></u><u></u><u></u><s style="left:${posisi(f.z).toFixed(1)}%"></s></i>`, () => isiZ(f))}</div>
    ${f.nci ? '<p class="halus" style="margin-top:.7rem">Kepentingan non-pengendali besar dan nilainya tidak tersedia, jadi EV/EBIT dan ROIC tidak dihitung.</p>' : f.ev == null && f.ic == null && !f.en ? '' : `<dl class="rinci"><dt>EV/EBIT<small>${f.en ? 'Kas melebihi market cap dan utang' : 'Market cap, utang, dan NCI (nilai buku), dikurangi kas'}</small></dt><dd>${f.ev == null ? 'n/a' : x1(f.ev) + 'x'}</dd><dt>ROIC sebelum pajak<small>EBIT terhadap ekuitas, utang, dan NCI, tanpa kas</small></dt><dd>${f.ic == null ? 'n/a' : x1(f.ic) + '%'}</dd></dl>`}<button class="tautan" data-act="skor">Peringkat semua emiten</button>`;
  }
  const gambar = (j) => { const e = $('#sk-s', SB); if (e) { e.sk = j; e.innerHTML = bagian(j); } };

  /* ---------- peringkat ---------- */
  const JNS = { f: ['F-Score', 'Sembilan kriteria laba, neraca, dan efisiensi. 8 dan 9 berarti membaik hampir di semua sisi.'], g: ['Greenblatt', 'Gabungan peringkat EV/EBIT terendah dan ROIC tertinggi. Tanpa sektor keuangan.'], z: ['Distress', 'Z-Score di zona distress, dari yang terendah. Bukan kepastian gagal bayar: buyback besar, utilitas, dan akumulasi rugi lama juga menurunkan skor.'] };
  const semesta = () => { const m = new Map(); for (const s of [...DATA.stocks, ...LAIN.semua()]) if (s.mk === st.mk && !s.old && D[s.s] && !m.has(s.s) && BY[s.s] === s) m.set(s.s, { s, F: D[s.s][0], n: D[s.s][1], z: D[s.s][2], ev: D[s.s][3], ic: D[s.s][4], rugi: D[s.s][5] }); return [...m.values()].filter((x) => !st.cair || st.mk === 'us' || x.s.val >= 1e9); };
  function daftar(S) {
    if (st.j === 'g') return H.greenblatt(S); if (st.j === 'z') return S.filter((x) => H.zona(x.z) === 'bahaya').sort((a, b) => a.z - b.z);
    return S.filter((x) => x.F != null && (st.f == null || x.F === st.f)).sort((a, b) => b.F - a.F || (a.ev ?? 1e9) - (b.ev ?? 1e9));
  }
  const baris = (x, i) => `<button class="tb" data-skb="${x.s.s}"><span><b>${x.s.s}</b><small>${st.j === 'g' ? `#${i + 1}, ` : ''}${esc(x.s.n)}</small></span><span class="${x.F >= 7 && !x.rugi ? 'naik' : x.F != null && x.F <= 3 ? 'turun' : ''}">${x.F == null ? '–' : `${x.F}/${x.n}`}</span><span class="${x.z == null ? '' : KZ[H.zona(x.z)][1].replace('diam', '')}">${x.z == null ? '–' : x1(x.z)}</span><span>${x.ev == null ? '–' : x1(x.ev) + 'x'}</span><span>${x.ic == null ? '–' : (x.ic > 999 ? '>999' : (x.ic <= -.5 ? '−' : '') + F0.format(Math.abs(x.ic))) + '%'}</span></button>`;
  function isi() {
    const e = $('#sk-i', SB); if (!e) return; if (!D) { e.innerHTML = gagal ? '<p class="keterangan" style="margin-top:1rem">Skor belum bisa dimuat.</p><button class="tautan" data-act="skorulang">Coba lagi</button>' : '<p class="keterangan er-tunggu">Memuat skor</p>'; return; }
    const S = semesta(), l = daftar(S), F = S.filter((x) => x.F != null), H9 = Array(10).fill(0); for (const x of F) H9[x.F]++; const m = Math.max(...H9, 1);
    e.innerHTML = `${seg('skj', Object.entries(JNS).map(([k, x]) => [k, x[0]]), st.j)}<p class="keterangan sk-k">${JNS[st.j][1]}</p>
    ${st.j === 'f' ? `<div class="sk-g" role="group" aria-label="Jumlah emiten per F-Score">${H9.map((v, i) => `<button data-skf="${i}" aria-pressed="${st.f === i}" ${v ? '' : 'disabled'} aria-label="F-Score ${i}: ${v} emiten"><span>${v || ''}</span><i class="${i >= 7 ? 'ya' : i <= 3 ? 'tdk' : ''}" style="height:${((v / m) * 100).toFixed(1)}%"></i><b>${i}</b></button>`).join('')}</div>` : ''}
    ${st.mk === 'id' ? `<div class="geser er-j"><button class="keping" data-skc="1" aria-pressed="${st.cair}">Transaksi min. Rp1 M/hari</button>${st.f != null && st.j === 'f' ? `<button class="keping lepas" data-skf="${st.f}">F-Score ${st.f}${ICON.x}</button>` : ''}</div>` : ''}
    ${l.length ? `<div class="tabel er-t sk-t"><div class="jd"><b>${l.length} emiten</b><b>F-Score</b><b>Z-Score</b><b>EV/ EBIT</b><b>ROIC</b></div>${l.slice(0, n).map(baris).join('')}</div>${l.length > n ? `<button class="pil lebar" data-act="skorlagi" style="margin-top:.8rem">Tampilkan ${Math.min(30, l.length - n)} lagi</button>` : ''}` : '<p class="keterangan" style="margin-top:.8rem">Tidak ada emiten yang cocok.</p>'}
    <p class="halus">Dari laporan tahunan terakhir dan 12 bulan terakhir. Belum dibacktest di BEI, bukan rekomendasi.</p>`;
  }
  function layar(o) { if (o) { st = { ...st, ...o }; n = 30; } openSheet(`<h2>Skor fundamental</h2>${DATA.us ? `<div class="er-p">${seg('skpas', [['id', 'Indonesia'], ['us', 'Amerika']], st.mk)}</div>` : ''}<div id="sk-i"></div>`, { label: 'Skor fundamental', ulang: () => layar() }); isi(); if (!D || at !== DATA.at) muat().then(isi); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b || !isOpen) return; const d = b.dataset, g = b.parentNode?.dataset?.seg;
    if (d.sk && $('#sk-s', SB)) { buka1 = buka1 === d.sk ? null : d.sk; const y = b.getBoundingClientRect().top; buzz(4); gambar($('#sk-s', SB).sk); const k = $(`[data-sk=${d.sk}]`, SB); if (k) { SB.scrollTop += k.getBoundingClientRect().top - y; k.focus({ preventScroll: true }); } return; }
    if (!$('#sk-i', SB)) return; const ganti = (o) => { Object.assign(st, o); n = 30; buzz(4); isi(); };
    if (g === 'skpas') ganti({ mk: d.v, f: null }); else if (g === 'skj') { ganti({ j: d.v }); $(`[data-seg=skj] [data-v=${d.v}]`, SB)?.focus({ preventScroll: true }); } else if (d.skf != null) ganti({ f: st.f === +d.skf ? null : +d.skf }); else if (d.skc) ganti({ cair: !st.cair }); else if (d.skb) { BAG[d.skb] = 'keuangan'; BAG._ = { k: 'keuangan', at: Date.now() }; SEBELAH.isi(daftar(semesta()).map((x) => x.s.s), d.skb); openStock(d.skb); }
  });
  Object.assign(ACT, { skor: () => layar(cur ? { mk: cur.mk } : null), skormuat: () => { muat().then(segarkan); segarkan(); }, skorulang: () => { isi(); muat().then(isi); }, skorlagi: () => { n += 30; isi(); } });
  return { muat, gambar, layar, pasang, x1, siap: () => !!D, gagal: () => gagal };
})();
