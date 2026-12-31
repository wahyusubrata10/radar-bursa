/* Hari ini: hitungan tanpa layar, supaya bisa diuji. Uangnya dihitung ASLI.hitung (asli-hitung.js); di sini tidak ada rumus uang baru. */
const RUMAH = (() => {
  const A = typeof ASLI === 'object' ? ASLI : require('./asli-hitung.js'), HARI = 864e5, ke = (t) => Math.round(Date.parse(t) / HARI);

  // Hari bursa sampai hari data: tanggal IHSG dari asli.json, disambung tanggal terakhir di latest.json (th). Kalau ada celah di antaranya, th saja
  function tanggal(ihsg, th, hari) {
    const a = (ihsg || []).map((x) => x[0]).filter((t) => t <= hari), b = [...new Set([...(th || []), hari])].filter((t) => t <= hari).sort(); if (!a.length || a.at(-1) < b[0]) return b;
    return [...a, ...b.filter((t) => t > a.at(-1))];
  }
  /* Harga penutupan rupiah saham x pada tanggal T[i], dari x.sp: penutupan sebulan terakhir di latest.json, yang terakhir pada x.day.
     sp sudah dibagi menurut pemecahan sesudahnya, jadi dikembalikan ke harga yang terjadi hari itu. f: fakta saham itu, r: butir asli.json */
  function riwayat(x, T, f, r) {
    const n = T.filter((t) => t <= x.day), k = Math.min(n.length, (x.sp || []).length), tgl = n.slice(-k), c = (x.sp || []).slice(-k); if (!k || !(x.p > 0) || Math.abs(c.at(-1) / x.p - 1) > .01) return () => null;
    const h = { t0: ke(tgl[0]), dt: tgl.slice(1).map((t, i) => ke(t) - ke(tgl[i])), c, q: 1 }, F = { p: f.pecah, r: (r && r.r) || [] }; return (t) => { if (t >= x.day) return x.p; const z = A.hargaHari(h, t, F); return z ? z.p : null; };
  }
  /* P/L total (berjalan, terealisasi, dan dividen, setelah fee) di tiap hari bursa. Garis nol = modal. Setoran dan pembelian baru tidak menaikkan garis;
     split dan dividen ditangani ASLI.hitung. Titik terakhir selalu sama dengan P/L di layar. Hari yang harganya tidak ada memotong garis di sebelah kirinya. */
  function garis(j, B, th, n = 22) {
    if (!j.tx.length) return []; const T = tanggal(B.riwayat && B.riwayat.ihsg, th, B.hari), kode = [...new Set(j.tx.map((x) => x.s))], P = {};
    for (const s of kode) { const x = B.saham[s]; if (x) P[s] = riwayat(x, T, A.faktaDari(B, s), B.riwayat && B.riwayat.d[s]); }
    return jalur(j, B, T, P, n);
  }
  /* Garis yang sama per minggu, dari data/minggu.json: M: { t: [nomor hari], d: { KODE: [minggu pertama, harga, selisih, ...] } }. Titik terakhir tetap hari data.
     Harganya dibagi menurut pemecahan sampai M.h; pemecahan dan rights sesudah berkas itu dibuat belum terhitung di dalamnya */
  function mingguan(j, B, M, n) {
    if (!j.tx.length || !M) return []; const P = {}, T = M.t.map((d) => new Date(d * HARI).toISOString().slice(0, 10)).filter((t) => t < B.hari); T.push(B.hari);
    for (const s of new Set(j.tx.map((x) => x.s))) { const x = B.saham[s], k = M.d[s]; if (!x) continue; if (!k) { P[s] = () => null; continue; } let p = 0; const c = k.slice(1).map((v) => (p = Math.round((p + v) * 100) / 100)), h = { t0: M.t[k[0]], dt: c.slice(1).map((_, i) => M.t[k[0] + i + 1] - M.t[k[0] + i]), c, q: 1 }, F = { p: A.faktaDari(B, s).pecah.filter(([w]) => !(w > (M.h || B.hari))), r: ((B.riwayat && B.riwayat.d[s] && B.riwayat.d[s].r) || []).filter(([w]) => !(w > (M.h || B.hari))) }; P[s] = (t) => { const z = A.hargaHari(h, t, F); return z ? z.p : null; }; }
    return jalur(j, B, T, P, n);
  }
  // T: tanggal naik, P: { KODE: (tanggal) -> harga rupiah hari itu atau null }, n: titik paling banyak
  function jalur(j, B, T, P, n) {
    const kode = [...new Set(j.tx.map((x) => x.s))], awal = j.tx.reduce((a, x) => (x.t < a ? x.t : a), '9'), S = { v: 1, banding: null };
    const o = []; let i = T.length - 1; for (; i >= 0 && o.length < n; i--) {
      const t = T[i], akhir = t === B.hari, saham = {}; for (const s of kode) if (P[s]) saham[s] = { ...B.saham[s], p: akhir ? B.saham[s].p : P[s](t) };
      const h = A.hitung({ ...S, tx: akhir ? j.tx : j.tx.filter((x) => x.t <= t) }, { ...B, hari: t, saham }); if (h.l.some((x) => x.q > 0 && !x.adaHarga && P[x.s])) break;
      o.push([t, h.t.untung]); if (t < awal) break; // satu titik nol sebelum pembelian pertama
    }
    return o.reverse();
  }

  /* Label status di kepala. w: waktu WIB sebagai Date yang dibaca lewat UTC. o: { contoh, luring, telat, buka: tanggal buka lagi bila hari ini libur, data: "23 Des", telat: ada hari bursa yang terlewat, kalimatnya ada di bawah kepala, jam: "10.15" bila datanya dari hari ini } */
  const SESI = (h) => (h === 5 ? [[540, 690], [840, 960]] : [[540, 720], [810, 960]]); // sesi reguler BEI, sampai penutupan 16.00
  // Menit sesi reguler antara dua waktu WIB di hari yang sama; istirahat siang tidak dihitung. Harga Yahoo sendiri sudah telat sekitar 10 menit
  const TUNDA = 60, menitSesi = (dari, ke, h) => SESI(h).reduce((a, [x, y]) => a + Math.max(0, Math.min(ke, y) - Math.max(dari, x)), 0);
  /* Berapa menit sesi yang lewat tanpa data baru. 0 kalau masih wajar (di bawah satu jam). o.menit: menit WIB waktu data bila datanya dari hari ini.
     Sesudah 17.20 harga penutupan seharusnya sudah masuk; kalau belum, dihitung tertunda juga */
  function tunda(w, o) {
    if (o.contoh || o.luring || o.telat || o.buka || o.final && o.menit != null) return 0; const m = w.getUTCHours() * 60 + w.getUTCMinutes(), n = menitSesi(o.menit == null ? 0 : o.menit, m, w.getUTCDay());
    return n >= TUNDA ? n : m >= 1040 && n > 0 ? Math.max(TUNDA, n) : 0;
  }
  const lama = (n) => (n < 120 ? `${Math.round(n / 60)} jam` : `${Math.floor(n / 60)} jam`);
  function status(w, o) {
    if (o.contoh) return ['Data contoh', true]; if (o.luring) return [`Offline, data ${o.data}`, true]; if (o.telat) return [`Data ${o.data}`, true]; if (o.buka) return [`Libur, buka ${o.buka}`, false];
    if (tunda(w, o)) return [`Telat, data ${o.jam || o.data}`, true]; const m = w.getUTCHours() * 60 + w.getUTCMinutes(), [a, b] = SESI(w.getUTCDay()), d = o.jam ? `data ${o.jam}` : `data ${o.data}`;
    if ((m >= a[0] && m < a[1]) || (m >= b[0] && m < b[1])) return [`Buka, ${d}`, false]; if (m >= a[1] && m < b[0]) return [`Istirahat, ${d}`, false]; return [`Tutup, ${o.final ? 'closing' : 'data'} ${o.data}`, false];
  }

  /* Tindakan diurutkan menurut u (kecil = mendesak). Yang pertama menjadi kartu, sisanya baris. u >= 9 hanya keterangan, tidak pernah menjadi kartu.
     Saham yang sama di dompet yang sama hanya sekali; alert tidak diulang untuk saham yang sudah disebut lebih mendesak. */
  // Uang riil selalu di depan simulasi
  const U = { stop: 1, tahan: 2, alert: 3, kill: 3.5, tanpa: 4, stopsim: 5, target: 6, lolos: 7, tunggu: 8, lain: 9 }, nilai = (x) => U[x.j === 'stop' && x.d === 'sim' ? 'stopsim' : x.j];
  function urut(l) {
    const a = l.map((x, i) => [x, i]).sort(([x, i], [y, j]) => nilai(x) - nilai(y) || i - j).map((x) => x[0]), lihat = new Set(), sebut = new Set(), o = [];
    for (const x of a) { const k = `${x.s}|${x.d || ''}`; if (lihat.has(k) || (x.j !== 'stop' && !x.d && sebut.has(x.s))) continue; lihat.add(k); sebut.add(x.s); o.push(x); }
    const utama = o[0] && U[o[0].j] < 9 ? o[0] : null; return { utama, sisa: o.filter((x) => x !== utama && U[x.j] !== U.lolos && U[x.j] !== U.tunggu) };
  }
  // Agenda posisi: ex-date saham yang dipegang (q > 0) dari hari ini sampai n hari lagi. l: keluaran CEK.kalender
  const agenda = (l, hari, n = 7) => l.filter((x) => { const j = ke(x.t) - ke(hari); return x.j === 'dividen' && x.q > 0 && j >= 0 && j <= n; }).sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  return { tanggal, riwayat, garis, mingguan, status, tunda, lama, urut, agenda };
})();
if (typeof module === 'object') module.exports = RUMAH;
