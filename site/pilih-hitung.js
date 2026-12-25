/* Hitungan status saham, stock picker, dan dividen. Tanpa layar dan tanpa jaringan, supaya bisa diuji. Angka uang dalam rupiah. */
'use strict';
const PILIH = (() => {
  /* ---------- Status ---------- */
  // kode alasan: [judul, kalimat]. Yang judulnya memuat angka ditulis di app.js (JUDUL)
  const SEBAB = {
    downtrend: ['Downtrend', 'Struktur harga sedang menurun.'], setup: ['Belum ada setup teknikal', 'Level entry dan stop loss belum tersedia.'], likuid: ['Likuiditas rendah', 'Nilai transaksi harian di bawah minimum.'], target: ['Target terlalu dekat', 'Potensi profit habis untuk fee.'],
    sl: ['Di bawah stop loss', 'Trading plan tidak valid di harga ini.'], laporan: ['Laporan keuangan tidak lengkap', 'Fundamental belum bisa dinilai.'], suspensi: ['Tidak diperdagangkan', 'Suspensi atau tanpa transaksi.'], lain: ['Belum lolos kriteria', 'Belum memenuhi semua kriteria.'], rr: ['Risk/reward kurang', ''], skor: ['Skor kurang', ''],
    atrtb: ['Volatilitas di atas batas', 'ATR maks. 5% untuk emiten di luar 147 saham acuan backtest.'], atr: ['Hindari', 'Volatilitas tinggi, risiko drawdown besar.'], rugi: ['Hindari', 'Laba bersih negatif, risiko drawdown besar.'], utang: ['Hindari', 'Leverage tinggi, risiko drawdown besar.'], goreng: ['Hindari', 'Indikasi manipulasi harga (gorengan).'], fca: ['Hindari', 'Indikasi papan pemantauan khusus (FCA).'],
  };
  // Cadangan untuk data lama yang belum memuat kd: kalimatnya berasal dari pipeline/plain.cjs
  const LAMA = [[/^Tidak diperdagangkan/, 'suspensi'], [/pemantauan khusus/, 'fca'], [/gorengan/, 'goreng'], [/^Volatilitas/, 'atr'], [/^Laba bersih/, 'rugi'], [/^Leverage/, 'utang'], [/^Downtrend/, 'downtrend'], [/^Skor/, 'skor'], [/^Belum ada setup/, 'setup'], [/^Likuiditas/, 'likuid'], [/^Target/, 'target'], [/^Harga di bawah stop loss/, 'sl'], [/^Risk\/reward/, 'rr'], [/^Laporan/, 'laporan']];
  const kode = (s) => (s.v === 'menarik' ? '' : s.wait ? s.wait : SEBAB[s.kd] ? s.kd : s.old ? 'suspensi' : (LAMA.find(([r]) => r.test(s.no || '')) || [0, 'lain'])[1]);
  // Angka risk/reward yang tampil tidak boleh dibulatkan sampai sama dengan minimumnya, karena saham ini justru gagal di situ
  const angkaRR = (r, min) => { const b = Math.round(r * 10) / 10; return b >= min && r < min ? Math.floor(r * 10 + 1e-9) / 10 : b; };

  /* ---------- Ukuran posisi ---------- */
  // one: harga 1 lot termasuk fee. rugi1: rugi 1 lot bila stop loss kena. Dipakai Plan dan stock picker, jadi angkanya tidak bisa berbeda
  const lot = (one, rugi1, uang, risiko) => { const a = uang === Infinity ? Infinity : uang / one, b = risiko === Infinity ? Infinity : rugi1 > 0 ? risiko / rugi1 : 0, n = Math.floor(Math.min(a, b) + 1e-9); return one > 0 && Number.isFinite(n) && n > 0 ? n : 0; };
  // Batas per saham: modal dibagi rata, risiko 2% modal, dan total semua saham maks. 5% modal
  const jatah = (modal, n) => { const pct = Math.min(.02, .05 / n); return { uang: Math.floor(modal / n + 1e-9), risiko: Math.floor(modal * pct + 1e-9), pct: pct * 100 }; };
  // calon: [{sec, one, rugi1}] sudah urut dari yang paling cocok. Yang tidak cukup 1 lot dilewati; kalau kurang dari n saham, dibagi ulang untuk jumlah yang lebih sedikit
  function susun(calon, modal, maks = 3) {
    for (let n = Math.min(maks, calon.length); n > 0; n--) {
      const j = jatah(modal, n), sek = new Set(), l = []; for (const x of calon) { if (sek.has(x.sec)) continue; const k = lot(x.one, x.rugi1, j.uang, j.risiko); if (!k) continue; sek.add(x.sec); l.push({ ...x, n: k, ikat: lot(x.one, x.rugi1, Infinity, j.risiko) === k ? 'risiko' : 'uang' }); if (l.length === n) break; }
      if (l.length === n) { const total = Math.round(l.reduce((a, x) => a + x.n * x.one, 0)); return { l, jatah: j, total, sisa: modal - total }; }
    }
    return { l: [], jatah: jatah(modal, 1), total: 0, sisa: modal };
  }

  /* ---------- Dividen ---------- */
  const HR = 864e5;
  // dv: [[ex-date, per saham]] sekitar 2 tahun. rutin: ada pembayaran di 12 bulan terakhir (longgar 35 hari) dan setahun sebelumnya. spesial: yield di atas 15%, atau satu pembayaran 12 bulan terakhir lebih dari 2x median
  function dividen(s) {
    const y = s.f && s.f.div, l = (s.dv || []).filter((x) => x[1] > 0).map(([d, a]) => [(Date.parse(s.day) - Date.parse(d)) / HR, a]).filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0]); if (!(y > 0) && !l.length) return { rutin: false, spesial: false };
    const a = l.map((x) => x[1]).sort((p, q) => p - q), n = a.length, med = n ? (n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0;
    return { rutin: n > 1 && l[0][0] <= 400 && l.some((x) => x[0] - l[0][0] >= 300), spesial: y > 15 || l.some((x) => x[0] <= 365 && x[1] > 2 * med) };
  }
  const kelasDividen = (s) => { if (s.v === 'hindari') return 3; const d = dividen(s); return d.spesial ? 2 : d.rutin ? 0 : 1; };
  const hindariAkhir = (a, b) => (a.v === 'hindari') - (b.v === 'hindari');
  const urutDividen = (a, b) => kelasDividen(a) - kelasDividen(b) || (b.f.div || 0) - (a.f.div || 0);
  return { SEBAB, kode, angkaRR, lot, jatah, susun, dividen, kelasDividen, hindariAkhir, urutDividen };
})();
if (typeof module === 'object') module.exports = PILIH;
