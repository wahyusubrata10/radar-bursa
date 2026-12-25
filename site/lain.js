/* Emiten BEI di luar saham yang dianalisis penuh (likuiditas rendah atau baru listing): bisa dicari, dibuka chart-nya, dipantau, dan dicatat di portofolio.
   Tidak punya skor, plan, atau putusan. Berkasnya satu untuk semua orang, jadi tidak membocorkan saham yang dipegang */
'use strict';
const LAIN = (() => {
  let L = [], M = {}, at = 0; const hari = (n) => `${n} dari 20 hari`;
  const utuh = (s) => s && /^[A-Z]{4}(\.JK)?$/.test(s.s) && typeof s.n === 'string' && s.p > 0 && Array.isArray(s.sp) && s.f && s.x && typeof s.day === 'string';
  const muda = (s) => s.um < 20 || (s.um <= 120 && s.val >= 1e9), tahun = (d) => (d.slice(0, 4) === wib().slice(0, 4) ? day(d) : `${day(d)} ${d.slice(0, 4)}`);
  // Baris dari server dilengkapi supaya layar lain bisa memakainya seperti saham biasa
  const lengkap = (s) => ({ ...s, tp: 1, mk: 'id', sc: null, v: 'tipis', rep: {}, why: [], kd: muda(s) ? 'baru' : 'likuid', warn: [...(s.old ? [`Tanpa transaksi sejak ${tahun(s.day)}.`] : []), ...(s.sepi && !s.old ? [`Tanpa transaksi ${hari(s.sepi)} terakhir.`] : []), ...(muda(s) || s.old ? [] : [`Median transaksi ${big(s.val)} per hari, bid-offer bisa lebar dan exit tertahan.`])] });
  const isi = (d) => { L = d.map(lengkap); M = Object.fromEntries(L.map((s) => [s.s, s])); };
  // Hanya kode dan nama; penyaring dan kalimat tidak pernah memasukkan emiten ini. penuh: kode yang sudah ada di daftar utama
  const cocok = (teks, n = 12) => { const q = teks.trim().toLowerCase().replace(/\s+/g, ' '); if (q.length < 2) return []; const k = q.split(' '), nilai = (s) => { const c = s.s.toLowerCase(); if (k.includes(c)) return 4; if (c.startsWith(q)) return 3; const t = `${s.n} ${s.k || ''}`.toLowerCase(); return t.startsWith(q) ? 2 : q.length > 2 && k.every((x) => ` ${t}`.includes(` ${x}`)) ? 1 : 0; }; return L.filter((s) => !DATA.stocks.some((x) => x.s === s.s)).map((s) => [nilai(s), s]).filter((x) => x[0]).sort((a, b) => b[0] - a[0] || b[1].val - a[1].val).slice(0, n).map((x) => x[1]); };
  const judul = (s) => (s.old ? ['netral', 'Tidak diperdagangkan', `Transaksi terakhir ${tahun(s.day)}.`] : muda(s) ? ['netral', 'Belum dianalisis', `Riwayat harga baru ${s.um} hari, minimal 120.`] : ['netral', 'Tidak likuid', `Median ${big(s.val)} per hari. Tanpa skor dan trading plan.`]);
  const kotak = (s) => { const x = s.f, r = [['Median transaksi 20 hari', big(s.val)], ['Hari bertransaksi', `${Math.min(20, s.um) - s.sepi} dari ${Math.min(20, s.um)} hari`], ['Order wajar per hari', s.val > 0 ? big(s.val * .1) : 'Tidak ada'], ['Range 52 minggu', `${num(s.lo)}–${num(s.hi)}`], ...(x.mc ? [['Market cap', big(x.mc)]] : [])]; return `<h2 style="margin-top:1.2rem">Likuiditas</h2><dl class="rinci">${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="halus">Order wajar: maks. 10% transaksi harian.</p>`; };
  async function muat() {
    const j = await kecil('lain', 1, (x) => Array.isArray(x.d)); if (!j || j.at === at) return; at = j.at; isi(j.d.filter(utuh)); if (!DATA) return;
    // Yang dipegang atau dipantau perlu digambar ulang; selain itu cukup peta kodenya
    const perlu = [...W.pos.map((x) => x.s), ...watch, ...(typeof AS === 'object' && AS && AS.tx ? AS.tx.map((x) => x.s) : [])].some((c) => M[c] && !DATA.stocks.some((s) => s.s === c)); if (perlu) use(DATA); else for (const s of L) BY[s.s] ??= s; if (ui.q.trim()) listStocks(); if (cur && cur.tp && isOpen) openStock(cur.s);
  }
  const tepat = (teks) => { const s = M[teks.trim().toUpperCase()]; return !!s && BY[s.s] === s; };
  return { muat, cocok, tepat, tahun, judul, kotak, isi, peta: () => M, semua: () => L, jumlah: () => L.filter((s) => !DATA.stocks.some((x) => x.s === s.s)).length };
})();
if (typeof module !== 'undefined') module.exports = LAIN;
