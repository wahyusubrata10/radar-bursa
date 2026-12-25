/* Hitungan market movers dari latest.json: urutan saham dan status auto rejection. Tanpa DOM, dipakai layar dan uji */
'use strict';
const MOVERSH = (() => {
  const ada = Number.isFinite, MIN = 1e9, ubah = (s, masa) => (masa === 'w' ? s.w : s.d), sah = (s) => s.mk === 'id' && !s.old;
  // nt: [nilai transaksi 1 hari, 5 hari]. Data lama belum punya, gantinya median harian 20 hari
  const nilai = (s, masa) => (Array.isArray(s.nt) ? s.nt[masa === 'w' ? 1 : 0] : s.val), punyaNilai = (l) => l.some((s) => sah(s) && Array.isArray(s.nt));
  // Saham yang harganya tidak bergerak ke arah yang diminta tidak masuk daftar
  const gerak = (l, arah, masa = 'd', n = 10) => l.filter((s) => sah(s) && s.val >= MIN && ada(ubah(s, masa)) && ubah(s, masa) * arah >= .05).sort((a, b) => (ubah(b, masa) - ubah(a, masa)) * arah).slice(0, n);
  const aktif = (l, masa = 'd', n = 10) => l.filter((s) => sah(s) && nilai(s, masa) > 0).sort((a, b) => nilai(b, masa) - nilai(a, masa)).slice(0, n);
  // Poin kontribusi ke IHSG sengaja tidak dihitung: IHSG berbobot free float, dan dengan market cap penuh urutan penyumbangnya sering keliru
  const besar = (l, n = 10) => l.filter((s) => sah(s) && s.f && s.f.mc > 0).sort((a, b) => b.f.mc - a.f.mc).slice(0, n);
  // Saham di batas auto rejection pada hari bursa terakhir. null bila datanya belum ada
  const batas = (l, hari) => { const q = l.filter((s) => sah(s) && s.day === hari && ada(s.ar)); return q.length ? { ara: q.filter((s) => s.ar === 1), arb: q.filter((s) => s.ar === -1), n: q.length } : null; };
  return { MIN, gerak, aktif, nilai, punyaNilai, besar, batas };
})();
if (typeof module !== 'undefined') module.exports = MOVERSH;
