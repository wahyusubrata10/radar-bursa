/* Hitungan market movers dari latest.json: urutan saham dan estimasi kontribusi ke IHSG. Tanpa DOM, dipakai layar dan uji */
'use strict';
const MOVERSH = (() => {
  const ada = Number.isFinite, MIN = 1e9, ubah = (s, masa) => (masa === 'w' ? s.w : s.d), sah = (s) => s.mk === 'id' && !s.old;
  // nt: [nilai transaksi 1 hari, 5 hari]. Data lama belum punya, gantinya median harian 20 hari
  const nilai = (s, masa) => (Array.isArray(s.nt) ? s.nt[masa === 'w' ? 1 : 0] : s.val), punyaNilai = (l) => l.some((s) => sah(s) && Array.isArray(s.nt));
  // Saham yang harganya tidak bergerak ke arah yang diminta tidak masuk daftar
  const gerak = (l, arah, masa = 'd', n = 10) => l.filter((s) => sah(s) && s.val >= MIN && ada(ubah(s, masa)) && ubah(s, masa) * arah >= .05).sort((a, b) => (ubah(b, masa) - ubah(a, masa)) * arah).slice(0, n);
  const aktif = (l, masa = 'd', n = 10) => l.filter((s) => sah(s) && nilai(s, masa) > 0).sort((a, b) => nilai(b, masa) - nilai(a, masa)).slice(0, n);
  /* Estimasi: perubahan market cap tiap saham dibagi total market cap awal seluruh saham, dikali IHSG awal.
     IHSG yang sebenarnya memakai bobot free float, jadi jumlahnya dibandingkan dengan perubahan nyata */
  function kontribusi(l, ix, masa = 'd', n = 5) {
    const kini = ix && ix.p, awal = !ix ? null : masa === 'w' ? (ix.sp || []).at(-6) : ix.p / (1 + ix.d / 100); if (!(kini > 0 && awal > 0)) return null;
    let total = 0; const o = []; for (const s of l) { const x = ubah(s, masa), mc = s.f && s.f.mc; if (!sah(s) || !(mc > 0) || !ada(x) || x <= -100) continue; const a = mc / (1 + x / 100); total += a; o.push({ s, d: mc - a }); }
    if (!total) return null; for (const x of o) x.poin = (x.d / total) * awal; o.sort((a, b) => b.poin - a.poin);
    return { naik: o.filter((x) => x.poin >= .05).slice(0, n), turun: o.filter((x) => x.poin <= -.05).slice(-n).reverse(), jumlah: o.reduce((a, x) => a + x.poin, 0), nyata: kini - awal, saham: o.length };
  }
  // Saham di batas auto rejection pada hari bursa terakhir. null bila datanya belum ada
  const batas = (l, hari) => { const q = l.filter((s) => sah(s) && s.day === hari && ada(s.ar)); return q.length ? { ara: q.filter((s) => s.ar === 1), arb: q.filter((s) => s.ar === -1), n: q.length } : null; };
  return { MIN, gerak, aktif, nilai, punyaNilai, kontribusi, batas };
})();
if (typeof module !== 'undefined') module.exports = MOVERSH;
