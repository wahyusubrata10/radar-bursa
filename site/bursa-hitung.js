/* Market Canvas: membaca riwayat bulanan dan menata letak setiap emiten. Tanpa layar, supaya bisa diuji.
   p: letak waktu dalam bulan sejak m0, boleh pecahan. Semua return dihitung dari ln harga, tanpa dividen */
const BURSAH = (() => {
  const utuh = (j) => !!j && j.v === 1 && Number.isInteger(j.m0) && j.n > 24 && Array.isArray(j.ix) && j.ix.length > 24 && !!j.s && Object.keys(j.s).length >= 100;
  const urai = (b, n) => { const l = new Float32Array(n).fill(NaN); let x = 0; for (let i = 1; i < b.length && b[0] + i - 1 < n; i++) { x += b[i]; l[b[0] + i - 1] = x / 100; } return { a: b[0], z: Math.min(n, b[0] + b.length - 1) - 1, l }; }; // a dan z: bulan pertama dan terakhir yang ada harganya
  // ln harga pada letak p; NaN: belum tercatat
  const di = (d, p) => { const i = Math.floor(p), f = p - i, x = d.l[i]; return f < 1e-6 || i + 1 > d.z ? x : x + (d.l[i + 1] - x) * f; };
  /* Return menurut jendela w: jumlah bulan ke belakang, atau 'kini' dari p sampai bulan terakhir. Hasilnya ln, NaN bila riwayatnya tidak cukup.
     Bulan pertama tercatat tidak dipakai sebagai awal jendela tetap yang belum penuh */
  const hasil = (d, p, w) => (w === 'kini' ? d.l[d.l.length - 1] - di(d, p) : p - w < d.a ? NaN : di(d, p) - di(d, p - w));
  const persen = (x) => (Math.exp(x) - 1) * 100;
  const vol = (d, p) => { const i = Math.round(p); if (i - 12 < d.a) return NaN; let s = 0, q = 0; for (let k = i - 11; k <= i; k++) { const r = d.l[k] - d.l[k - 1]; s += r; q += r * r; } return Math.sqrt(Math.max(0, (q - (s * s) / 12) / 11) * 12); };
  const median = (a) => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
  const ringkas = (r) => { const a = r.filter((x) => !Number.isNaN(x)); return { n: a.length, naik: a.filter((x) => x > .0005).length, med: a.length ? persen(median(a)) : null }; };
  // Penurunan IHSG dari puncak pada setiap bulan, dan masa yang turunnya melewati batas: [[puncak, dasar, pulih atau akhir, turun %]]
  const susut = (l, batas = .2) => { let m = -1e9, im = 0, lo = 0, il = 0; const dd = [], e = []; const tutup = (i) => { if (Math.exp(lo) - 1 <= -batas) e.push([im, il, i, persen(lo)]); }; for (let i = 0; i < l.length; i++) { const x = l[i]; if (Number.isNaN(x)) { dd.push(0); continue; } if (x >= m) { tutup(i); m = x; im = il = i; lo = 0; } dd.push(x - m); if (x - m < lo) { lo = x - m; il = i; } } tutup(l.length - 1); return { dd, e }; };

  /* ---------- letak ---------- */
  /* Petak persegi sama besar, dikelompokkan per sektor selebar layar. L: [{ n: sektor, l: [kode] }]; kepala: tinggi judul sektor; kiri: lebar kolom judul.
     Judul di atas petaknya. Di layar pendek judul pindah ke kolom kiri bila itu memberi petak yang jelas lebih besar */
  function petak(L, W, Hh, kepala, sela = 4, kiri = 0) {
    const atas = (k, c) => L.reduce((a, g) => a + kepala + Math.ceil(g.l.length / k) * c + sela, -sela), ks = Math.min(kepala, (Hh - sela * (L.length - 1)) / L.length), samping = (k, c) => L.reduce((a, g) => a + Math.max(ks, Math.ceil(g.l.length / k) * c) + sela, -sela), cari = (w, f) => { let k = Math.max(1, Math.floor(w / 60)); while (f(k, w / k) > Hh + .01 && k < w) k++; return [k, w / k]; };
    let [k, c] = cari(W, atas), sp = false; if (kiri) { const [k2, c2] = cari(W - kiri, samping); if (c < 7 && c2 > c * 1.15) { k = k2; c = c2; sp = true; } } const o = new Map(), j = [], x0 = sp ? kiri : 0; let y = 0;
    for (const g of L) { const t = Math.ceil(g.l.length / k) * c, y0 = y + (sp ? 0 : kepala); j.push({ n: g.n, y, t: sp ? Math.max(ks, t) : kepala }); g.l.forEach((s, i) => o.set(s, [x0 + (i % k) * c + c / 2, y0 + Math.floor(i / k) * c + c / 2])); y += (sp ? Math.max(ks, t) : kepala + t) + sela; } return { c, o, j, H: y - sela, samping: sp };
  }
  // Rentang sumbu return dalam ln menurut jendela, dan angka yang ditulis di sumbunya (persen)
  const SUMBU = { 1: { a: Math.log(.55), b: Math.log(1.82), t: [-40, -20, 0, 25, 60] }, 12: { a: Math.log(.14), b: Math.log(7), t: [-80, -50, 0, 100, 400] }, kini: { a: Math.log(.02), b: Math.log(160), t: [-90, 0, 900, 9900] } };
  const NB = 27, kolom = (x, s) => Math.max(0, Math.min(NB - 1, Math.floor(((x - s.a) / (s.b - s.a)) * NB)));
  /* Distribusi: tiap emiten satu petak, ditumpuk di kolom return-nya. r: [ln return] sejajar urutan tetap. k: petak sejajar per kolom yang sedang dipakai.
     Petaknya sebesar mungkin; jumlah sejajarnya baru berganti bila hasilnya jelas lebih besar, supaya tidak berkedip saat waktu berjalan */
  function tumpuk(r, w, W, Hh, k0 = 0) {
    const s = SUMBU[w], b = W / NB, h = new Uint16Array(NB), i = r.map((x) => (Number.isNaN(x) ? -1 : kolom(x, s))); for (const x of i) if (x >= 0) h[x]++; const maks = Math.max(1, ...h), besar = (k) => Math.min(b / k, Hh / Math.ceil((maks * 1.06) / k));
    let k = k0 || 1; for (let q = 1; q <= 8; q++) if (besar(q) > besar(k) * (k0 ? 1.18 : 1)) k = q; const c = besar(k), sisa = (b - k * c) / 2; h.fill(0);
    return { c, k, o: i.map((x) => { if (x < 0) return null; const j = h[x]++; return [x * b + sisa + (j % k) * c + c / 2, Hh - Math.floor(j / k) * c - c / 2]; }) };
  }
  const nisbah = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  /* Pegas teredam kritis yang bisa disela: [letak, kecepatan] sesudah dt detik menuju k. h: waktu terasa */
  const pegas = (x, v, k, h, dt) => { const w = 4 / h, e = Math.exp(-w * dt), a = x - k, b = (v + w * a) * dt; return [k + (a + b) * e, (v - w * b) * e]; };
  // Titik di bawah jari tetap di bawah jari, dan bidang tidak lepas dari layar
  // Saat diperbesar banyak, tepi bidang boleh sampai tengah layar supaya petak di pinggir pun bisa dilihat di tengah
  const jepit = (K, W, Hh, zM) => { const z = Math.max(1, Math.min(zM, K.z)), m = .5 * Math.max(0, 1 - 3 / z); return { z, x: Math.min(W * m, Math.max(W - W * z - W * m, K.x)), y: Math.min(Hh * m, Math.max(Hh - Hh * z - Hh * m, K.y)) }; };
  const zoomDi = (K, z, x, y, W, Hh, zM) => { const q = Math.max(1, Math.min(zM, z)); return jepit({ z: q, x: x - ((x - K.x) * q) / K.z, y: y - ((y - K.y) * q) / K.z }, W, Hh, zM); };
  return { utuh, urai, di, hasil, persen, vol, median, ringkas, susut, petak, SUMBU, NB, tumpuk, nisbah, pegas, jepit, zoomDi };
})();
if (typeof module !== 'undefined') module.exports = BURSAH;
