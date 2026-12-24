/* Memasang Jalur ke aplikasi: tombol "Lihat satu per satu" membuka daftar yang sedang dilihat, urutannya sama. Dimuat sesudah app.js dan jalur.js. */
'use strict';
let JL = null;
const saatJalur = (k) => { const s = BY[k], p0 = s.v === 'hindari' ? null : rencana(s), b = p0 && Math.min(s.p, p0.hi), t = p0 && b > p0.cut && tiapJuta(s, b), p = t && t.untung > -t.rugi / 2 ? p0 : null, [j, judul, sebab] = JUDUL(s, bertugas(k)), sah = !belumSah(s);
  return { kode: k, nama: s.n, harga: money(s.p, s.mk), ubah: `${arah(s.d)} ${hari(s.day)}`, kelas: { menarik: 'beli', hindari: 'jangan' }[j] || (s.wait ? 'tunggu' : ''), warna: s.v === 'menarik' ? 'hijau' : s.v === 'hindari' ? 'merah' : s.wait ? 'emas' : '', kata: teksPolos(judul), sebab: teksPolos(s.wait ? sebab : pokok(sebab)), kini: s.p, plan: p, belum: !sah, tulis: num, rugi: t ? ribu(t.rugi) : '', untung: t ? (t.untung > 0 ? ribu(t.untung) : 'Tidak untung') : '' }; };
const teksPolos = (h) => new DOMParser().parseFromString(h, 'text/html').body.textContent;
const bawahJalur = async (k, el) => { el.innerHTML = '<p class="jl-tiap">Harga tiga bulan</p><div class="jl-gr"></div>'; const s = BY[k]; try { const h = saatJalur.h[k] ||= await loadHist(k); if (el.isConnected) el.lastChild.innerHTML = garisHarga(h.c.slice(-66).map((x) => x / h.q), 150); } catch (e) { if (el.isConnected) el.lastChild.innerHTML = garisHarga(s.sp, 150); } }; // riwayat gagal dimuat: pakai harga sebulan yang sudah ada
saatJalur.h = {};
function bukaJalur(daftar, mulai = 0) {
  daftar = daftar.filter((k) => BY[k]); if (!daftar.length) return; JL?.buang(); JL = null;
  openSheet(`<div class="dt pegang"><div><b>Satu per satu</b></div><button class="ikon" data-act="close" aria-label="Tutup">${ICON.x}</button></div><div id="jl"></div><div class="aksi"><div id="jl-p"></div><button class="pil lebar" id="jl-b"></button></div>`, { label: 'Saham satu per satu', ulang: () => bukaJalur(daftar, bukaJalur.i) });
  const tulis = (k, i) => { bukaJalur.i = i; const b = $('#jl-b', SB); if (b) { b.dataset.open = k; b.textContent = `Buka ${k}`; } };
  JL = Jalur($('#jl', SB), { daftar, mulai, saat: saatJalur, bawah: bawahJalur, pindah: tulis, getar: buzz, boleh: () => !SL.p.jalan && !PI.p.jalan }); $('#jl-p', SB).append(JL.pita); tulis(daftar[mulai], mulai);
}
ACT.jalur = (b) => bukaJalur([...new Set([...b.closest('section,.view,#isi').querySelectorAll('[data-open]')].map((x) => x.dataset.open))].slice(0, 30)); // 30 kotak masih bisa disapu jari
