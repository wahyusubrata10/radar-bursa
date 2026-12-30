/* Goal planner: hitungan tanpa layar. Return bulanan 20 tahun IHSG dan S&P 500 (data/m/IHSG.json, data/m/SPX.json) diacak per blok 12 bulan menjadi seribu jalur.
   Dana di satu jalur = dana awal x G + setoran x F, jadi setoran yang dibutuhkan bisa dihitung langsung untuk tiap jalur tanpa mencoba-coba.
   Setoran masuk di awal bulan. Porsi saham dan deposito dikembalikan ke porsinya tiap bulan */
(function (akar, buat) { const m = buat(); if (typeof module === 'object' && module.exports) module.exports = m; else akar.SASARANH = m; })(this, () => {
  'use strict';
  const JALUR = 1000, BLOK = 12, MAKS = 40, MIN = 120, BATAS = 1e13, YAKIN = .8, ada = Number.isFinite;
  /* Asumsi per tahun yang tidak ada di data harga, semuanya setelah pajak. Dividen IHSG sama dengan Simulasi DCA */
  const ASUMSI = { divId: .035 * .9, divUs: .013 * .85, deposito: .03, inflasi: .03 };
  const PASAR = { id: 'IHSG', us: 'S&P 500', dua: 'Keduanya' }, bulanan = (r) => (1 + r) ** (1 / 12) - 1;
  const acak = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* Return bulanan sahamnya: dua indeks disejajarkan di bulan yang sama, supaya krisis 2008 terjadi di keduanya. Hasil null bila riwayatnya di bawah 10 tahun */
  function bahan(id, us, pasar) {
    const pakai = pasar === 'dua' ? [[id, ASUMSI.divId], [us, ASUMSI.divUs]] : [pasar === 'us' ? [us, ASUMSI.divUs] : [id, ASUMSI.divId]]; if (pakai.some(([j]) => !j)) return null;
    const a = Math.max(...pakai.map(([j]) => j.b0)), z = Math.min(...pakai.map(([j]) => j.b0 + j.r.length)), r = []; for (let b = a; b < z; b++) { const v = pakai.map(([j, d]) => (ada(j.r[b - j.b0]) ? j.r[b - j.b0] / 1000 + bulanan(d) : null)); r.push(v.some((x) => x == null) ? 0 : v.reduce((p, q) => p + q, 0) / v.length); }
    return r.length >= MIN ? { r, b0: a, cagr: r.reduce((p, x) => p * (1 + x), 1) ** (12 / r.length) - 1 } : null;
  }
  /* Seribu jalur sampai 40 tahun, dicatat tiap akhir tahun. G[t][j]: pertumbuhan dana awal, F[t][j]: nilai dari setoran 1 per bulan. saham: porsi 0 sampai 1 */
  function jalur(r, saham, { n = JALUR, benih = 11 } = {}) {
    const u = acak(benih), N = r.length, aman = bulanan(ASUMSI.deposito), G = Array.from({ length: MAKS + 1 }, () => new Float64Array(n)), F = Array.from({ length: MAKS + 1 }, () => new Float64Array(n)); G[0].fill(1);
    for (let j = 0; j < n; j++) { let g = 1, f = 0; for (let t = 1; t <= MAKS; t++) { const k = Math.floor(u() * N); for (let i = 0; i < BLOK; i++) { const x = 1 + saham * r[(k + i) % N] + (1 - saham) * aman; g *= x; f = (f + 1) * x; } G[t][j] = g; F[t][j] = f; } }
    return { G, F, n };
  }
  const kuantil = (l, p) => { const i = (l.length - 1) * p, a = Math.floor(i); return l[a] + (l[Math.min(l.length - 1, a + 1)] - l[a]) * (i - a); }, urut = (l) => Float64Array.from(l).sort();
  const nilai = (P, t, awal, setor) => { const o = new Float64Array(P.n); for (let j = 0; j < P.n; j++) o[j] = awal * P.G[t][j] + setor * P.F[t][j]; return o; };
  const nominal = (target, th, inflasi) => target * (inflasi ? (1 + ASUMSI.inflasi) ** th : 1);
  const peluang = (P, x) => { const T = nominal(x.target, x.th, x.inflasi), W = nilai(P, x.th, x.awal, x.setor); let n = 0; for (const w of W) if (w >= T * (1 - 1e-9)) n++; return n / P.n; };
  // Kipas per tahun: 10%, 50%, 90% jalur, bersama total uang yang disetor
  function kipas(P, x) { const o = []; for (let t = 0; t <= x.th; t++) { const W = urut(nilai(P, t, x.awal, x.setor)); o.push({ t, lo: kuantil(W, .1), md: kuantil(W, .5), hi: kuantil(W, .9), modal: x.awal + x.setor * 12 * t }); } return o; }
  // Setoran per bulan supaya p dari semua jalur mencapai target. 0 berarti dana awal saja sudah cukup
  function perluSetor(P, x, p = YAKIN) { const T = nominal(x.target, x.th, x.inflasi), l = new Float64Array(P.n); for (let j = 0; j < P.n; j++) l[j] = Math.max(0, (T - x.awal * P.G[x.th][j]) / P.F[x.th][j]); return kuantil(l.sort(), p); }
  // Jangka waktu terpendek yang peluangnya p; null bila 40 tahun pun belum cukup
  function perluWaktu(P, x, p = YAKIN) { for (let t = 1; t <= MAKS; t++) if (peluang(P, { ...x, th: t }) >= p) return t; return null; }
  // Target tertinggi dengan peluang p, dalam nilai uang yang sama dengan isian target
  const cukupTarget = (P, x, p = YAKIN) => kuantil(urut(nilai(P, x.th, x.awal, x.setor)), 1 - p) / nominal(1, x.th, x.inflasi);
  // Pembulatan yang enak dibaca: setoran ke atas, target ke bawah, dua angka penting
  const bulat = (v, arah = 1) => { if (!(v > 0)) return 0; const s = 10 ** Math.max(3, Math.floor(Math.log10(v)) - 1); return (arah > 0 ? Math.ceil(v / s - 1e-9) : Math.floor(v / s + 1e-9)) * s; };
  /* Rencana tersimpan. at: tanggal disimpan, sd: tenggatnya. sah: isian yang rusak menghasilkan null, tidak diganti rencana bawaan */
  const uang = (v) => ada(v) && v >= 0 && v <= BATAS, tambah = (ms, th) => { const d = new Date(ms); d.setUTCFullYear(d.getUTCFullYear() + th); return +d; }, TAHUN = 365.25 * 864e5;
  function sah(x, kini) {
    if (!x || typeof x !== 'object' || typeof x.n !== 'string' || !x.n.trim() || !uang(x.target) || !(x.target > 0) || !uang(x.awal) || !uang(x.setor) || !Number.isInteger(x.th) || x.th < 1 || x.th > MAKS) return null;
    const at = ada(x.at) && x.at > 1.7e12 && x.at < kini + 2 * 864e5 ? x.at : kini, habis = tambah(at, x.th); return { at, sd: ada(x.sd) && Math.abs(x.sd - habis) < TAHUN ? x.sd : habis };
  }
  /* Keadaan rencana hari ini: tenggatnya tetap, jadi sisa waktunya berkurang dan target dalam uang hari ini ikut naik. lama: sudah berjalan setengah tahun, dana awalnya perlu diperbarui */
  function lanjut(x, kini) { const th = Math.round((x.sd - kini) / TAHUN), lama = th < x.th; return { th, lama, habis: kini >= x.sd, dekat: kini < x.sd && th < 1, bulan: Math.max(1, Math.round((x.sd - kini) / TAHUN * 12)), target: lama && x.inflasi ? Math.round(nominal(x.target, x.th - th, true) / 1e5) * 1e5 : x.target }; }
  /* Isian uang selagi diketik: titik ribuan dipasang, kursor tetap di angka yang sama. w: { v: isi kolom sekarang, i: kursor, jenis: inputType, lalu: angka sebelumnya }.
     Hapus di samping titik ribuan menghapus angkanya, bukan titiknya. Tempelan boleh memuat desimal atau satuan */
  const KALI = { ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9, milyar: 1e9, m: 1e9, triliun: 1e12, t: 1e12 };
  function tempel(t) {
    const m = /([\d.,]+)\s*(ribu|rb|juta|jt|miliar|milyar|m|triliun|t)\b/i.exec(t); if (m) { const a = m[1].replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return ada(+a) ? String(Math.round(+a * KALI[m[2].toLowerCase()])) : ''; }
    return t.trim().replace(/[.,]\d{1,2}$/, '').replace(/\D/g, '');
  }
  // Tempelan yang memuat satuan atau minimal empat digit menggantikan isi kolom; selain itu null, disisipkan seperti biasa. Yang melewati batas ditolak: NaN
  const ganti = (t) => { const d = tempel(String(t)), ada4 = d.length >= 4; return !ada4 ? null : +d <= BATAS ? +d : NaN; };
  function ketik({ v, i, jenis = '', lalu = 0 }, tulis) {
    const kiri = v.slice(0, i).replace(/\D/g, '').length; let d = v.replace(/\D/g, ''), kanan = d.length - kiri;
    if (jenis === 'insertFromPaste') { d = tempel(v); kanan = Math.min(kanan, d.length); } else if (d && +d === lalu && jenis === 'deleteContentBackward' && kiri) d = d.slice(0, kiri - 1) + d.slice(kiri); else if (d && +d === lalu && jenis === 'deleteContentForward' && kanan) { d = d.slice(0, kiri) + d.slice(kiri + 1); kanan--; }
    d = d.slice(0, 13); const n = +d || 0, o = n ? tulis(n) : ''; let p = o.length, c = 0; while (p > 0 && c < kanan) if (/\d/.test(o[--p])) c++; if (o[p - 1] === '.') p--; return { n, v: o, i: p };
  }
  // Persen dibulatkan ke bawah: 79,9% belum 80%
  const persen = (p) => Math.floor(p * 100 + 1e-9);
  const status = (p) => (p >= YAKIN ? 'cukup' : p >= .5 ? 'tipis' : 'kurang');
  return { JALUR, MAKS, MIN, YAKIN, ASUMSI, PASAR, bahan, jalur, kipas, nominal, peluang, perluSetor, perluWaktu, cukupTarget, bulat, sah, lanjut, ketik, ganti, tambah, persen, BATAS, status, kuantil, nilai };
});
