/* Dividend income dan analisis ex-date: hitungan murni, tanpa layar dan tanpa jaringan.
   Uang dividen (pajak 10%, pembulatan) selalu dihitung oleh ASLI.jalan di asli-hitung.js, tidak ada rumus kedua di sini. */
const DIVH = (() => {
  const HR = 864e5, A = typeof ASLI === 'undefined' ? require('./asli-hitung.js') : ASLI, iso = (d) => new Date(d).toISOString().slice(0, 10);
  const tambahBulan = (b, n) => { const [y, m] = b.split('-').map(Number), i = y * 12 + m - 1 + n; return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`; };
  // Tanggal yang sama setahun kemudian (n = -1: setahun sebelumnya). 29 Februari menjadi 28 Februari
  const setahun = (t, n = 1) => { const y = +t.slice(0, 4) + n, s = `${y}${t.slice(4)}`; return A.tglSah(s) ? s : `${y}-02-28`; };
  const tengah = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : s[n / 2 - 1] === s[n / 2] ? s[n / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };

  /* Dividen setahun tanpa hitungan dobel: ex-date yang maju membuat dividen tahun lalu dan tahun ini sama-sama jatuh dalam 12 bulan terakhir (ADRO: 30 Des 2025 dan 9 Des 2026).
     Yang lama dibuang bila penggantinya sudah ada di sekitar tanggal yang sama tahun ini. l: [[tanggal, ...]] dalam 12 bulan terakhir; jendela menyempit untuk yang sering membayar */
  const tanpaDobel = (l) => { const w = Math.min(45, 365 / l.length / 2) * 864e5; return l.filter(([d]) => { const e = Date.parse(d) + 364 * 864e5; return !l.some(([y]) => y > d && Math.abs(Date.parse(y) - e) < w); }); };
  /* Perkiraan 12 bulan ke depan untuk q lembar: semua ex-date 12 bulan terakhir diulang di tanggal yang sama tahun depan, per lembar sesudah stock split.
     f: ASLI.fakta. Hasil: [{ t, q, rp, b (net), dari (ex-date asalnya) }] */
  function estimasi(f, q, hari) {
    if (!(q > 0)) return []; const batas = setahun(hari, -1), dv = tanpaDobel(f.dv.filter(([d]) => d > batas && d <= hari)).map(([d, rp]) => [setahun(d), f.pecah.reduce((a, [w, n, k]) => (w > d ? (a * k) / n : a), rp), d]); if (!dv.length) return [];
    const o = A.jalan([{ id: 'maju', s: 'X', a: 'beli', t: hari, q, h: 1 }], { pecah: [], dv }, setahun(hari), 0, null); let i = 0; return o.dvl.map((x) => ({ ...x, dari: dv[i++][2] }));
  }

  /* l: butir ASLI.hitung(j, B).l. fakta(s): ASLI.faktaDari. spesial(s): dividen 12 bulan terakhir memuat yang jauh di atas biasanya.
     bulan: 24 batang, 11 bulan lalu sampai 12 bulan ke depan; bulan berjalan bisa berisi keduanya */
  function ringkas(l, fakta, hari, spesial = () => false) {
    const b0 = hari.slice(0, 7), bulan = Array.from({ length: 24 }, (_, i) => ({ b: tambahBulan(b0, i - 11), nyata: 0, kira: 0, isi: [] })), ke = new Map(bulan.map((x) => [x.b, x])), batas = setahun(hari, -1), saham = []; let modal = 0, nilai = 0, kira = 0, terima = 0, setahunIni = 0;
    for (const x of l) {
      const e = estimasi(fakta(x.s), x.q, hari), k = e.reduce((a, y) => a + y.b, 0); terima += x.dividen; if (x.q) { modal += x.modal; nilai += x.nilai; kira += k; }
      for (const d of x.dvl) { if (d.t > batas) setahunIni += d.b; const m = ke.get(d.t.slice(0, 7)); if (m) { m.nyata += d.b; m.isi.push({ s: x.s, t: d.t, b: d.b, q: d.q, rp: d.rp, kira: false }); } }
      for (const d of e) { const m = ke.get(d.t.slice(0, 7)); if (m) { m.kira += d.b; m.isi.push({ s: x.s, t: d.t, b: d.b, q: d.q, rp: d.rp, kira: true }); } }
      if (x.q || x.dividen) saham.push({ s: x.s, q: x.q, terima: x.dividen, kira: k, yoc: x.q && x.modal ? (k / x.modal) * 100 : null, lanjut: e.length ? e.reduce((a, y) => (y.t < a ? y.t : a), '9') : null, spesial: k > 0 && !!spesial(x.s) });
    }
    for (const m of bulan) m.isi.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : b.b - a.b)); saham.sort((a, b) => b.kira - a.kira || b.terima - a.terima || (a.s < b.s ? -1 : 1));
    return { bulan, kini: 11, terima, setahun: setahunIni, kira, yoc: modal ? (kira / modal) * 100 : null, hasil: nilai ? (kira / nilai) * 100 : null, saham };
  }

  /* ---------- ex-date ---------- */
  const MIN = 4, LAMA = 60, AWAL = 10, YMIN = 1; // sampel minimum, hari bursa yang diikuti, hari sebelum ex-date, yield minimum (%)
  /* t: hari (hitungan hari sejak 1970), c: closing yang sudah disesuaikan stock split dan saham baru, dv: ASLI.fakta().dv (rupiah per lembar di hari itu), pecah: [[tgl, n, k]], kali: [[tgl, pengali]].
     Acuannya closing terakhir sebelum ex-date (cum-date). Hanya ex-date yang 60 hari bursa sesudahnya sudah lengkap, supaya yang belum sempat kembali tidak menghilang dari hitungan.
     Dividen di bawah 1% harga tidak dihitung: penurunannya tenggelam di gerak harian biasa */
  function exdate(t, c, dv, pecah = [], kali = []) {
    const l = [], lewat = { kecil: 0, baru: 0, luar: 0 };
    for (const [d, rp] of dv) {
      const h = Math.round(Date.parse(d) / HR); let i = 0; while (i < t.length && t[i] < h) i++; if (i < 1 || i >= t.length || t[i] - h > 6 || h - t[i - 1] > 12) { lewat.luar++; continue; }
      const x = kali.reduce((a, [w, k]) => (w > d ? a * k : a), pecah.reduce((a, [w, n, k]) => (w > d ? (a * k) / n : a), rp)), p = c[i - 1], y = (x / p) * 100; if (y < YMIN) { lewat.kecil++; continue; } if (i + LAMA - 1 >= t.length) { lewat.baru++; continue; }
      let pulih = null; for (let j = i; j < i + LAMA; j++) if (c[j] >= p) { pulih = j - i + 1; break; } // 1: sudah kembali di closing ex-date
      const jejak = []; for (let j = i - 1 - AWAL; j < i + LAMA; j++) jejak.push(j < 0 ? null : (c[j] / p - 1) * 100); // indeks AWAL: cum-date
      l.push({ d, yield: y, turun: (1 - c[i] / p) * 100, rasio: (p - c[i]) / x, pulih, jejak });
    }
    const n = l.length; if (n < MIN) return { cukup: false, n, l, lewat };
    const jejak = l[0].jejak.map((_, k) => { const a = l.map((x) => x.jejak[k]).filter((v) => v != null); return a.length * 2 > n ? tengah(a) : null; }), m = tengah(l.map((x) => x.pulih ?? Infinity));
    return { cukup: true, n, l, lewat, jejak, yield: tengah(l.map((x) => x.yield)), turun: tengah(l.map((x) => x.turun)), rasio: tengah(l.map((x) => x.rasio)), pulih: Number.isFinite(m) ? Math.round(m) : null, belum: l.filter((x) => x.pulih == null).length };
  }
  return { tanpaDobel, estimasi, ringkas, exdate, setahun, tambahBulan, tengah, iso, MIN, LAMA, AWAL, YMIN };
})();
if (typeof module === 'object') module.exports = DIVH;
