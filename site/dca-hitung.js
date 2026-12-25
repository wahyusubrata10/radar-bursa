/* Simulasi DCA: hitungan tanpa layar, supaya bisa diuji. Rupiah bulat; biaya, pajak, dan pembulatannya memakai fungsi yang sama dengan portofolio riil (asli-hitung.js).
   Pembelian dihitung seperti sungguh terjadi: harga dan jumlah lembar hari itu. Stock split menambah lembar, dividen net masuk kas lalu dibelikan di pembelian berikutnya.
   Berkas harga sudah dibagi menurut split sesudahnya, jadi dikalikan kembali lebih dulu. */
'use strict';
const DCAH = ((ASLI) => {
  const HARI = 864e5, LOT = 100, DIV_IHSG = .035, PAJAK = .1, NET_IHSG = DIV_IHSG * (1 - PAJAK); // dividen IHSG: asumsi 3,5% per tahun (saham BEI di aplikasi 3,3 sampai 4,3% pada 2023 sampai 2026), dibelikan ulang sesudah pajak 10%
  const ke = (t) => Math.floor(Date.parse(t) / HARI), tgl = (d) => new Date(d * HARI).toISOString().slice(0, 10), bulanKe = (d) => { const x = new Date(d * HARI); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }, awalBulan = (b) => Date.UTC(Math.floor(b / 12), b % 12, 1) / HARI;
  const tik = (p) => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25);
  const cari = (t, h) => { let a = 0, b = t.length - 1, k = -1; while (a <= b) { const m = (a + b) >> 1; if (t[m] <= h) { k = m; a = m + 1; } else b = m - 1; } return k; }; // hari terakhir pada atau sebelum h

  /* Bulan yang bisa dipakai: riwayatnya sudah ada sejak awal bulan. t: hari yang ada harganya */
  const bulanSah = (t) => { const a = bulanKe(t[0]), z = bulanKe(t.at(-1)), o = []; for (let b = t[0] <= awalBulan(a) + 6 ? a : a + 1; b <= z; b++) o.push(b); return o; };

  /* Dividen yang jelas salah catat dibuang: tercatat dua kali dalam seminggu, atau lebih dari seperempat harga tanpa harganya ikut turun. harga(i): sen */
  function saring(v, t, sen, F) {
    const o = []; for (const [w, rp] of v) { const h = ke(w), i = cari(t, h - 1), a = o.at(-1); if (a && h - a[0] <= 7 && Math.abs(rp / a[1] - 1) < .01) continue; if (i >= 0 && i + 1 < t.length) { const p = (sen[i] / 100) * (F(t[i]) === F(t[i + 1]) ? 1 : F(t[i + 1]) / F(t[i])), d = rp / p, turun = 1 - sen[i + 1] / 100 / p; if (d > .25 && turun < .5 * d) continue; } o.push([h, rp]); } return o;
  }

  /* h: berkas data/l, r: butir saham itu di asli.json, ih: asli.json.ihsg. Hasilnya bahan simulasi untuk satu saham; h null berarti IHSG */
  function siap(h, r, ih) {
    const it = ih.map((x) => ke(x[0])), iv = ih.map((x) => x[1]), g = it.map((d, i) => iv[i] * (1 + NET_IHSG) ** ((d - it[0]) / 365)), ix = { t: it, g };
    if (!h) { const bln = bulanSah(it); return { ix, t: it, saham: false, bln, beli: bln.map((b) => it.findIndex((d) => d >= awalBulan(b))) }; }
    const t = [h.t0]; for (const x of h.dt) t.push(t.at(-1) + x); const p = ((r && r.p) || []).map(([w, a, b]) => [ke(w), a, b]), hak = ((r && r.r) || []).map(([w, k]) => [ke(w), k]);
    const F = (d) => p.reduce((a, [w, n, k]) => (w > d ? (a * n) / k : a), 1), R = (d) => hak.reduce((a, [w, k]) => (w > d ? a / k : a), 1);
    // Harga penutupan yang sungguh terjadi, dalam sen. Yang hampir tepat di fraksi harga dibulatkan ke fraksinya
    const sen = t.map((d, i) => { const f = F(d) * R(d), x = (h.c[i] / (h.q || 1)) * f, z = Math.round(x / tik(x)) * tik(x); return Math.round((Math.abs(x - z) <= Math.max(.02, .012 * f, R(d) !== 1 ? x * 1e-4 : 0) ? z : x) * 100); });
    const bln = bulanSah(t), awal = t[0], akhir = t.at(-1), ac = []; // peristiwa menurut hari: split, saham baru, dividen, setoran, pembelian
    for (const [w, n, k] of p) if (w > awal && w <= akhir) ac.push([w, 0, n, k]); for (const [w, k] of hak) if (w > awal && w <= akhir) ac.push([w, 1, k]);
    for (const [w, rp] of saring((r && r.v) || [], t, sen, F)) if (w > awal && w <= akhir) ac.push([w, 2, Math.round(rp * 1e4)]);
    const vol = h.vol || []; for (const b of bln) { const a = awalBulan(b), z = awalBulan(b + 1); let i = cari(t, a - 1) + 1, m = cari(it, a - 1) + 1; const hs = it[m] < z ? it[m] : t[i] < z ? t[i] : a; while (i < t.length && t[i] < z && !(vol.length ? vol[i] > 0 : true)) i++; ac.push([hs, 3, b]); if (t[i] < z) ac.push([Math.max(hs, t[i]), 4, i]); } // setoran di hari bursa pertama; pembelian di hari pertama sahamnya diperdagangkan
    ac.sort((x, y) => x[0] - y[0] || x[1] - y[1]); return { ix, t, sen, saham: true, bln, ac };
  }
  // Hari dan pembanding yang dipakai berulang disimpan di bahan, supaya layar tetap lancar saat nominal digeser
  const ingat = (D, k, f) => { const m = (D.ingat ||= new Map()); let v = m.get(k); if (v === undefined) m.set(k, (v = f())); return v; };
  const hariSetor = (D, b) => ingat(D, b, () => { const i = cari(D.ix.t, awalBulan(b) - 1) + 1; return D.ix.t[Math.min(i, D.ix.t.length - 1)]; });
  // Hari penilaian: hari bursa terakhir di bulan ke-H, atau hari data terakhir
  const hariAkhir = (D, i, H) => ingat(D, `z${i + H}`, () => { const z = awalBulan(D.bln[i + H - 1] + 1) - 1, a = D.ix.t[cari(D.ix.t, z)]; return D.saham ? Math.max(a, D.t[Math.max(0, cari(D.t, z))]) : a; });

  /* Satu jalan pembelian saham. i: urutan bulan mulai di D.bln, H: jumlah bulan, M: setoran per bulan. sekali: seluruh M x H disetor di bulan pertama.
     langkah: catat [hari, lembar, kas] tiap kali berubah, untuk grafik */
  function saham(D, i, H, M, sekali, langkah) {
    const b0 = D.bln[i], b1 = D.bln[i + H - 1], a = awalBulan(b0), z = hariAkhir(D, i, H), o = { setor: M * H, q: 0, kas: 0, fee: 0, dividen: 0, beli: 0, bayar: 0, hak: 0, lbeli: 0 }, L = langkah ? [] : null; let lo = 0, hi = D.ac.length; while (lo < hi) { const m = (lo + hi) >> 1; if (D.ac[m][0] < a) lo = m + 1; else hi = m; }
    for (let n = lo; n < D.ac.length; n++) {
      const e = D.ac[n]; if (e[0] > z) break;
      if (e[1] === 0) { o.q = Math.floor((o.q * e[2]) / e[3]); o.lbeli = (o.lbeli * e[2]) / e[3]; } // pecahan selembar tidak dibagikan
      else if (e[1] === 1) { const k = cari(D.t, e[0] - 1), uang = o.q ? Math.round((o.q * D.sen[k] * (1 - e[2])) / 100) : 0; o.kas += uang; o.hak += uang; } // hak saham baru dianggap dijual di harga teoretis
      else if (e[1] === 2) { if (o.q) { const k = ASLI.kali(o.q, e[2], 1e4), b = k - ASLI.kali(k, 1000, 10000); o.kas += b; o.dividen += b; } }
      else if (e[1] === 3) { if (e[2] > b1) continue; if (!sekali) o.kas += M; else if (e[2] === b0) o.kas += M * H; }
      else { const h = D.sen[e[2]]; if (o.kas > h) { let q = Math.floor(o.kas / ASLI.bayar(LOT, h)) * LOT; while (ASLI.bayar(q + LOT, h) <= o.kas) q += LOT; while (q > 0 && ASLI.bayar(q, h) > o.kas) q -= LOT; if (q > 0) { const b = ASLI.bayar(q, h); o.kas -= b; o.q += q; o.bayar += b; o.fee += b - ASLI.kotor(q, h); o.beli++; o.lbeli += q; } } }
      if (L) { const x = L.at(-1); if (x && x[0] === e[0]) { x[1] = o.q; x[2] = o.kas; } else L.push([e[0], o.q, o.kas]); }
    }
    const h = D.sen[Math.max(0, cari(D.t, z))]; o.pasar = ASLI.kotor(o.q, h); o.jual = o.q ? ASLI.terima(o.q, h) : 0; o.fee += o.pasar - o.jual; o.nilai = o.jual + o.kas; o.rata = o.lbeli ? o.bayar / o.lbeli : null; o.akhir = z; if (L) o.langkah = L; return o;
  }
  /* Pembanding yang tidak mengenal lot: IHSG + dividen dan deposito. tumbuh(hari): nilai satu rupiah yang disetor di hari pertama data */
  const tumbuhIx = (D) => (d) => D.ix.g[Math.max(0, cari(D.ix.t, d))], tumbuhDep = (d) => (1 + ASLI.BUNGA) ** (d / 365);
  const kaliSetor = (D, i, H, f, sekali) => { const z = f(hariAkhir(D, i, H)); if (sekali) return (H * z) / f(hariSetor(D, D.bln[i])); let u = 0; for (let k = 0; k < H; k++) u += z / f(hariSetor(D, D.bln[i + k])); return u; }; // nilai akhir per satu rupiah setoran bulanan
  const banding = (D, i, H, M, f, sekali) => Math.round(M * ingat(D, `${f === tumbuhDep ? 'd' : 'x'}${i},${H}${sekali ? 's' : ''}`, () => kaliSetor(D, i, H, f, sekali)));

  /* Semua cara untuk satu bulan mulai */
  function hitung(D, i, H, M) { const ti = tumbuhIx(D), dca = D.saham ? saham(D, i, H, M).nilai : banding(D, i, H, M, ti), sekali = D.saham ? saham(D, i, H, M, true).nilai : banding(D, i, H, M, ti, true); return { b: D.bln[i], setor: M * H, dca, sekali, ihsg: D.saham ? banding(D, i, H, M, ti) : null, deposito: banding(D, i, H, M, tumbuhDep) }; }
  // Semua bulan mulai yang mungkin. Periodenya saling tumpang tindih, jadi bukan sampel yang saling lepas
  function sebar(D, H, M) {
    const l = []; for (let i = 0; i + H <= D.bln.length; i++) { const x = hitung(D, i, H, M); x.r = x.dca / x.setor - 1; l.push(x); } if (!l.length) return null;
    const s = l.map((x) => x.r).sort((a, b) => a - b), n = s.length, atas = (k) => (l[0][k] == null ? null : l.filter((x) => x.dca > x[k]).length); return { l, n, rugi: s.filter((x) => x < 0).length, min: s[0], maks: s[n - 1], tengah: n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2, unggul: { sekali: atas('sekali'), ihsg: atas('ihsg'), deposito: atas('deposito') } };
  }
  /* Deret untuk grafik: N titik yang berjarak sama menurut waktu. Titik terakhirnya sama dengan angka hasil */
  function deret(D, i, H, M, N = 241) {
    const a = hariSetor(D, D.bln[i]), z = hariAkhir(D, i, H), ti = tumbuhIx(D), t = Array.from({ length: N }, (_, k) => a + ((z - a) * k) / (N - 1)), setoran = D.bln.slice(i, i + H).map((b) => hariSetor(D, b)), o = { t, a, z, setor: t.map((d) => M * setoran.filter((h) => h <= d).length) };
    let hs = null; const hariT = () => (hs ||= t.map((d) => D.sen[Math.max(0, cari(D.t, d))])); const jalur = (sekali) => { const x = saham(D, i, H, M, sekali, true), L = x.langkah; let k = -1; const sen = hariT(), v = t.map((d, n) => { while (k + 1 < L.length && L[k + 1][0] <= d) k++; const [, q, kas] = L[Math.max(0, k)]; return (q * sen[n] * (1 - 25 / 10000)) / 100 + kas; }); v[N - 1] = x.nilai; return [v, x]; };
    const garis = (f, sekali) => { const beli = setoran.map((s) => M / f(s)); let n = 0, u = 0; const v = t.map((d) => { const h = Math.floor(d); while (n < beli.length && setoran[n] <= d) u += beli[n++]; return (sekali ? (M * H) / f(setoran[0]) : u) * f(h); }); v[N - 1] = banding(D, i, H, M, f, sekali); return v; };
    if (D.saham) { [o.dca, o.rinci] = jalur(false); [o.sekali] = jalur(true); o.ihsg = garis(ti); } else { o.dca = garis(ti); o.sekali = garis(ti, true); } o.deposito = garis(tumbuhDep); return o;
  }
  /* Return per tahun yang memperhitungkan kapan tiap setoran masuk (XIRR), persen. null bila tidak ada jawabannya */
  function irr(hariMasuk, M, hariAkhir_, nilai) {
    const f = (r) => hariMasuk.reduce((a, d) => a + M * (1 + r) ** ((hariAkhir_ - d) / 365), 0) - nilai; let a = -.9999, b = 10; if (!(nilai > 0) || f(a) > 0 || f(b) < 0) return null; for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return ((a + b) / 2) * 100;
  }
  const irrDari = (D, i, H, M, nilai) => irr(D.bln.slice(i, i + H).map((b) => hariSetor(D, b)), M, hariAkhir(D, i, H), nilai);
  return { siap, hitung, sebar, deret, saham, irr, irrDari, bulanSah, hariSetor, hariAkhir, cari, ke, tgl, DIV_IHSG, NET_IHSG, LOT };
})(typeof ASLI === 'object' ? ASLI : require('./asli-hitung.js'));
if (typeof module === 'object') module.exports = DCAH;
