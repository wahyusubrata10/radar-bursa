/* Menyatu dengan HP: bilah status, layar pembuka, papan ketik, lencana ikon, dan versi baru.
   Dimuat di <head> sebelum isi digambar, supaya warna pilihan sudah benar sejak gambar pertama. Tidak membutuhkan berkas lain. */
'use strict';
const IOS = (() => {
  const akar = document.documentElement, nav = navigator, el = (id) => document.getElementById(id), simpanan = (k) => { try { return JSON.parse(localStorage.getItem('yh.' + k)); } catch (e) { return null; } };
  const hp = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1), terpasang = () => nav.standalone === true || matchMedia('(display-mode:standalone)').matches;
  if (hp) akar.dataset.hp = 'ios';

  // Satu skrip gagal diunduh (sinyal putus di kunjungan pertama): muat ulang satu kali, tidak dibiarkan macet setengah jadi
  // Sesudah dimuat ulang sekali masih ada berkas yang gagal: jangan berhenti di kerangka kosong tanpa penjelasan
  const belumLengkap = () => { const isi = () => { const k = document.querySelector('.isi.kerangka'); if (!k) return; k.classList.remove('kerangka'); k.innerHTML = '<section class="bagian"><h2>Aplikasi belum terunduh lengkap</h2><p class="keterangan" style="margin:.35rem 0 .9rem">Sebagian berkas belum termuat. Catatan Anda aman di perangkat ini.</p><button class="pil">Coba lagi</button></section>'; k.querySelector('button').onclick = () => location.reload(); }; if (document.readyState === 'complete') isi(); else addEventListener('load', isi); };
  let diulang = false;
  const ulangi = () => { if (diulang) return; diulang = true; try { if (sessionStorage.getItem('yh.ulang')) return belumLengkap(); sessionStorage.setItem('yh.ulang', '1'); } catch (x) { return; } setTimeout(() => location.reload(), 1200); };
  addEventListener('error', (e) => { if (e.target?.tagName === 'SCRIPT') ulangi(); }, true);
  // Naskah dari dua versi yang bercampur: terunduh semua, tetapi aplikasinya tidak jalan
  addEventListener('load', () => { if (!window.TEMAH && document.querySelector('.isi.kerangka')) ulangi(); });

  /* ---------- warna sejak gambar pertama ---------- */
  const t0 = simpanan('tema') || 'auto', u0 = simpanan('ukuran'); akar.toggleAttribute('data-gelap', t0 === 'dark' || (t0 === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches)); if (u0 === 'lega' || u0 === 'rapat') akar.dataset.ukuran = u0;
  { const n = (k, f) => ((simpanan(k) || {})[f] || []).length; if (n('asli', 'tx') || n('dompet', 'pos') || n('dompet', 'tx')) akar.dataset.porto = ''; const r = simpanan('rangka'); if (r && r.w === innerWidth) for (const k of ['a', 't']) if (r[k] > 0) akar.style.setProperty('--kr-' + k, r[k] + 'px'); } // tinggi bagian atas saat terakhir dibuka (rumah.js), jadi isinya datang di tempat yang sama. Kerangka pembuka mengikuti ada tidaknya portofolio

  /* ---------- bilah status satu warna dengan tepi atas layar ----------
     iOS 15 sampai 18 membaca meta theme-color. iOS 26 ke atas membaca warna latar unsur "fixed" selebar layar yang menempel di tepi (tinggi di atas 10 px),
     jadi ada pita tak terlihat di atas dan bawah yang selalu membawa warna yang sama. Aturannya dari kode WebKit: LocalFrameView::fixedContainerEdges. */
  const metas = [...document.querySelectorAll('meta[name=theme-color]')], meta = metas[0]; metas.slice(1).forEach((m) => m.remove()); meta?.removeAttribute('media');
  let atas = null, bawah = null, tirai = null, raf = 0, diam = 0, akhir = '', warnaTirai = [4, 16, 14];
  const rgb = (s) => { s = s.trim(); if (s[0] === '#') { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; } return (s.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number); };
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  let dK = '', dR = null, dL = null; const dasar = () => { const k = akar.hasAttribute('data-gelap') ? 'g' : 't'; if (k !== dK || !dR) { const s = getComputedStyle(akar).getPropertyValue('--dasar').trim(); if (!s) return rgb('#FFFFFF'); dK = k; dR = rgb(s); if (tirai) warnaTirai = rgb(getComputedStyle(tirai).backgroundColor); const l = el('lembar'); dL = l ? rgb(getComputedStyle(l).backgroundColor) : dR; } return dR; }; // dibaca sekali per tema: getComputedStyle tiap bingkai menahan animasi lembar
  function warna() { // warna yang benar-benar tampak di baris paling atas, termasuk gelapnya latar saat lembar terbuka atau ditarik
    const d = dasar(), a = !tirai || tirai.hidden ? 0 : Math.max(0, Math.min(1, +getComputedStyle(tirai).opacity || 0)), x = hex(d.map((v, i) => v + (warnaTirai[i] - v) * a));
    if (meta && meta.content !== x) meta.content = x; if (atas && atas.dataset.w !== x) { atas.dataset.w = x; atas.style.backgroundColor = x; } const b = hex(tirai && !tirai.hidden && dL ? dL : d); /* lembar menempel di tepi bawah dan di mode gelap warnanya setingkat lebih terang */ if (bawah && bawah.dataset.w !== b) { bawah.dataset.w = b; bawah.style.backgroundColor = b; }
    return x;
  }
  const ikuti = () => { diam = 0; if (raf) return; const f = () => { const x = warna(); diam = x === akhir ? diam + 1 : 0; akhir = x; raf = diam < 24 ? requestAnimationFrame(f) : 0; }; raf = requestAnimationFrame(f); }; // berhenti sendiri setelah warnanya tetap
  warna();
  // Data diminta sejak kepala halaman dibaca, tidak menunggu puluhan skrip. Dipakai sekali oleh load() di app.js
  let awal = fetch('data/latest.json', { cache: 'no-cache', signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined }); awal.catch(() => {}); const dataAwal = () => { const x = awal; awal = null; return x; };

  /* ---------- papan ketik ---------- */
  const ketik = () => { const v = visualViewport; if (!v || v.scale > 1.01) return; const kb = Math.round(innerHeight - v.height - v.offsetTop), on = kb > 80; akar.toggleAttribute('data-ketik', on); akar.style.setProperty('--ketik', (on ? kb : 0) + 'px'); };
  const isian = (e) => e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(range|checkbox|radio|file|button)$/.test(e.type)));

  /* ---------- lencana: jumlah pengingat yang kena dan belum dibuka ---------- */
  const izin = () => ('Notification' in window ? Notification.permission : 'tidak'), bisaLencana = () => 'setAppBadge' in nav;
  const lencana = () => { if (!bisaLencana() || (hp && izin() !== 'granted')) return; const n = ((simpanan('ingat') || []).filter?.((a) => a && a.kena && !a.baca).length || 0) + ((simpanan('alertteknikal') || []).filter?.((a) => a && a.baca === false).length || 0); try { (n ? nav.setAppBadge(n) : nav.clearAppBadge()).catch(() => {}); } catch (e) {} };
  function kotakLencana() { // disisipkan di bawah keterangan pengingat, hanya di iPhone
    if (!hp) return ''; const p = (t) => `<p class="keterangan" style="margin-top:.6rem">${t}</p>`;
    if (!terpasang()) return p('Jika dipasang di Layar Utama, ikon dapat menampilkan jumlah alert yang belum dibuka.');
    if (!bisaLencana()) return '';
    return { granted: p('Badge ikon menampilkan jumlah alert yang belum dibuka, diperbarui saat aplikasi dibuka.'), denied: p('Badge ikon nonaktif. Aktifkan lewat Pengaturan iPhone, Notifikasi, lalu Fin Sabana.'), default: p('Badge ikon dapat menampilkan jumlah alert yang belum dibuka.') + '<button class="pil lebar" data-act="lencana" style="margin-top:.7rem">Aktifkan badge ikon</button>' }[izin()] || '';
  }

  /* ---------- cara pasang ---------- */
  const adaCatatan = () => { const w = simpanan('dompet'); return !!((w && ((w.pos || []).length || (w.tx || []).length)) || (simpanan('pantau') || []).length || (simpanan('ingat') || []).length || (simpanan('alertteknikal') || []).length); };
  const caraPasang = () => `<h2>Pasang di iPhone</h2>${adaCatatan() ? '<p class="keterangan">Portofolio dan watchlist tidak pindah otomatis. Simpan cadangan, lalu pulihkan lewat Pengaturan di aplikasi terpasang.</p><button class="pil lebar" data-act="export" style="margin:.7rem 0 .9rem">Simpan cadangan</button>' : ''}<ul class="butir"><li>Buka halaman ini di Safari.</li><li>Tekan tombol Bagikan, kotak dengan panah ke atas. Jika tidak terlihat, tekan titik tiga dulu.</li><li>Pilih "Tambah ke Layar Utama", lalu "Tambah".</li></ul><p class="keterangan">Catatan di aplikasi yang terpasang lebih awet. Di Safari, iPhone bisa menghapusnya jika halaman ini lama tidak dibuka.</p>`;

  /* ---------- versi baru dipasang sendiri ----------
     Dicari saat dibuka, saat kembali dibuka, saat internet kembali, dan tiap 10 menit. Dipasang langsung kalau layarnya belum disentuh atau sedang ditinggal.
     Kalau sedang dipakai, cukup ditawarkan: layar tidak boleh berganti di bawah jari, dan isian yang belum disimpan tidak boleh hilang. */
  function versi() {
    const sw = nav.serviceWorker; if (!sw) return; let punya = !!sw.controller, baru = false, sentuh = false, tawar = 0, cek = Date.now();
    const sesi = (k, v) => { try { if (v === undefined) { const x = sessionStorage.getItem(k); return x; } if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; };
    const bebas = () => el('lembar')?.hidden !== false && !isian(document.activeElement);
    const muat = () => { sesi('ios.tab', document.querySelector('#tabs [aria-current]')?.dataset.tab || ''); sesi('ios.ganti', Date.now()); location.reload(); };
    const ganti = () => { if (!baru || !bebas() || Date.now() - (+sesi('ios.ganti') || 0) < 6e4) return false; muat(); return true; }; // paling sering semenit sekali, supaya tidak mungkin berputar-putar
    const tawarkan = () => { clearTimeout(tawar); if (!baru || document.hidden) return; if (!bebas()) { tawar = setTimeout(tawarkan, 3000); return; } if (typeof toast === 'function') toast('Versi baru siap', 'Pasang', muat); };
    const cari = (jeda) => { if (Date.now() - cek < jeda || nav.onLine === false) return; cek = Date.now(); sw.getRegistration().then((r) => r && r.update()).catch(() => {}); };
    for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { sentuh = true; }, { capture: true, passive: true });
    sw.addEventListener('controllerchange', () => { if (!punya) { punya = true; return; } baru = true; if (document.hidden || !sentuh) { if (!ganti()) tawarkan(); } else tawarkan(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { lencana(); ganti(); return; } sentuh = false; if (ganti()) return; tawarkan(); ikuti(); ketik(); cari(6e4); });
    addEventListener('online', () => cari(5000)); setInterval(() => { if (!document.hidden) cari(9 * 6e4); }, 10 * 6e4);
    const t = sesi('ios.tab'); sesi('ios.tab', null); if (t && t !== 'home') document.querySelector(`#tabs [data-tab="${t}"]`)?.click();
    // Sesudah berganti versi, sekali saja dikabari
    const v = versiKini(); if (v) { const l = simpanan('versi'); try { localStorage.setItem('yh.versi', JSON.stringify(v)); } catch (e) {} if (l && l !== v) { let n = 0; const kabar = () => { if (typeof DATA !== 'undefined' && DATA) toast('Fin Sabana sudah diperbarui'); else if (n++ < 20) setTimeout(kabar, 500); }; setTimeout(kabar, 900); } }
  }
  const versiKini = () => { const v = document.querySelector('meta[name=versi]')?.content || ''; return Number.isNaN(Date.parse(v)) ? '' : v; };
  const versiKata = () => { const v = versiKini(); return v ? `Versi ${new Date(v).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}. ` : ''; };

  document.addEventListener('DOMContentLoaded', () => {
    const pita = (id) => { const e = document.createElement('div'); e.id = id; e.setAttribute('aria-hidden', 'true'); document.body.append(e); return e; };
    tirai = el('tirai'); if (tirai) warnaTirai = rgb(getComputedStyle(tirai).backgroundColor); atas = pita('pita-atas'); bawah = pita('pita-bawah'); dR = null; warna();
    if (tirai) new MutationObserver(ikuti).observe(tirai, { attributes: true, attributeFilter: ['style', 'hidden'] });
    new MutationObserver(warna).observe(akar, { attributes: true, attributeFilter: ['data-gelap'] }); if (meta) new MutationObserver(warna).observe(meta, { attributes: true, attributeFilter: ['content'] });
    window.visualViewport?.addEventListener('resize', ketik); visualViewport?.addEventListener('scroll', ketik);
    // Tombol Cari atau Selesai menutup papan ketik, dan menggeser hasil pencarian juga menutupnya seperti di aplikasi asli
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && isian(e.target) && e.target.tagName !== 'TEXTAREA' && !e.target.form) e.target.blur(); });
    el('v-cari')?.addEventListener('touchmove', (e) => { const a = document.activeElement; if (isian(a) && !a.contains(e.target)) a.blur(); }, { passive: true });
    // Tekan lama pada tombol dan gambar tidak memunculkan menu; tulisan biasa dan isian tetap bisa disalin
    document.addEventListener('contextmenu', (e) => { if (e.target.closest?.('button,canvas,nav,.gr,#ptc,#gagang-lembar')) e.preventDefault(); });
    if (typeof ACT !== 'undefined') ACT.lencana = async () => { try { await Notification.requestPermission(); } catch (e) {} lencana(); if (typeof segarLatar === 'function') segarLatar(); };
    versi(); lencana();
  });
  return { dataAwal, hp, terpasang, warna, lencana, kotakLencana, caraPasang, versiKata };
})();
