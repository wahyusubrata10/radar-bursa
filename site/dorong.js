/* Push notification. Kunci pengirim dibuat di HP ini, lalu ditaruh pemiliknya di GitHub Secrets. Pengirimnya pipeline/dorong.cjs, penerimanya sw.js. */
'use strict';
const REPO = 'https://github.com/wahyusubrata10/radar-bursa/settings/secrets/actions';
const DORONG = (() => {
  const bisa = () => !PRE && 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator && !!(window.crypto && crypto.subtle), b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  let ST = 'mati', kapan = 0; const simpan = () => store.get('dorong', null), langganan = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
  // mati | tunggu (kode belum dipasang di GitHub) | nyala | putus (alamat HP berubah atau dicabut sistem)
  async function cek() {
    if (!bisa()) return (ST = 'tidak'); const d = simpan(); if (!d) return (ST = 'mati'); if (Notification.permission !== 'granted') return (ST = 'putus');
    try { const l = await langganan(); if (!l || l.endpoint !== d.e) return (ST = 'putus'); } catch (e) { return (ST = 'putus'); }
    const t = await kotak('./dorong'); kapan = t && t.t > d.at ? t.t : 0; if (kapan && d.kode) store.set('dorong', { e: d.e, at: d.at }); return (ST = kapan ? 'nyala' : 'tunggu'); // kode rahasianya dihapus dari HP begitu push pertama tiba
  }
  async function buat() {
    let z = 'denied'; try { z = await Notification.requestPermission(); } catch (e) {} if (z !== 'granted') { toast('Izin notifikasi belum diberikan'); return segarLatar(); }
    try {
      const r = await navigator.serviceWorker.ready, lama = await r.pushManager.getSubscription(); if (lama) await lama.unsubscribe();
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), j = await crypto.subtle.exportKey('jwk', k.privateKey), l = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: await crypto.subtle.exportKey('raw', k.publicKey) });
      const kode = 'fs1.' + b64(new TextEncoder().encode(JSON.stringify({ v: 1, e: l.endpoint, k: b64(l.getKey('p256dh')), a: b64(l.getKey('auth')), x: j.x, y: j.y, d: j.d }))); if (!store.set('dorong', { e: l.endpoint, at: Date.now(), kode })) return toast(PENUH);
      store.set('notif', true); titipLatar(); await cek(); lembar();
    } catch (e) { console.error(e); toast('Push notification belum bisa diaktifkan di perangkat ini'); segarLatar(); }
  }
  async function mati() { try { const l = await langganan(); if (l) await l.unsubscribe(); } catch (e) {} try { localStorage.removeItem('yh.dorong'); } catch (e) {} await matikanNotif(); }
  function lembar() {
    const d = simpan(); if (!d || !d.kode) return; openSheet(`<h2>Aktivasi push notification</h2><p class="keterangan">Notifikasi dikirim oleh GitHub Actions milik repo ini. Kode aktivasi perlu disimpan sebagai secret, cukup sekali.</p>
    <ol class="tahap"><li><b>Salin kode aktivasi</b><button class="pil emas lebar" data-act="dorongsalin">Salin kode</button></li><li><b>Buka GitHub Secrets</b><a class="pil lebar" href="${REPO}/new" target="_blank" rel="noopener">Buka GitHub</a></li><li><b>Isi dan simpan</b><dl class="rinci"><dt>Name</dt><dd><code>NOTIF</code></dd><dt>Secret</dt><dd>Tempel kode</dd></dl><p class="keterangan kecil">Tekan Add secret. Perangkat kedua memakai nama NOTIF2.</p></li></ol>
    <p class="halus">Kode berisi kunci rahasia, jangan dibagikan. Notifikasi pertama datang pada pembaruan data berikutnya di hari kerja. Portofolio tidak ikut dikirim.</p>`, { label: 'Aktivasi push', ulang: lembar });
  }
  async function salin() { const d = simpan(); if (!d || !d.kode) return; try { await navigator.clipboard.writeText(d.kode); buzz(8); toast('Kode aktivasi disalin'); } catch (e) { const t = document.createElement('textarea'); t.value = d.kode; t.readOnly = true; t.setAttribute('aria-label', 'Kode aktivasi'); $('.tahap li')?.append(t); t.select(); toast('Salin kode dari kotak teks'); } }
  const T = { mati: () => ['Push notification nonaktif.', 'Ringkasan pasar dan alert, 2x sehari: setelah sesi I dan setelah penutupan. Berjalan saat aplikasi tertutup.', '<button class="pil emas lebar" data-act="dorongnyala">Aktifkan push notification</button>'], tunggu: () => ['Menunggu push pertama.', 'Kode aktivasi harus sudah tersimpan di GitHub Secrets. Notifikasi datang pada pembaruan data berikutnya di hari kerja.', '<button class="pil lebar" data-act="doronglembar">Lihat langkah aktivasi</button><button class="tautan" data-act="dorongmati">Batalkan</button>'], nyala: () => ['Push notification aktif.', `Terakhir diterima ${new Date(kapan).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}, ${jam(kapan)}.`, '<button class="pil lebar" data-act="dorongmati">Nonaktifkan</button>'], putus: () => ['Push notification terputus.', 'Izin dicabut atau alamat perangkat berubah. Buat kode baru, lalu perbarui secret NOTIF di GitHub.', '<button class="pil emas lebar" data-act="dorongnyala">Aktifkan ulang</button>'] };
  const kotakD = () => { const [a, b, c] = T[ST](); return `<p class="keterangan"><b>${a}</b> ${b}</p><div style="margin-top:.7rem">${c}</div>`; };
  Object.assign(ACT, { dorongnyala: buat, dorongmati: mati, doronglembar: lembar, dorongsalin: salin });
  return { bisa, cek, kotak: kotakD, st: () => ST };
})();
