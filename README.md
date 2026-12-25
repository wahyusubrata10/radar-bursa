# Fin Sabana

Aplikasi HP untuk membantu memilih saham Indonesia dan Amerika dengan istilah pasar baku dan keterangan singkat. Berjalan di iPhone dan Android dari satu alamat web, gratis.

## Cara kerja

1. GitHub Actions mengambil harga dari Yahoo Finance pada jam bursa.
2. `engine/` menghitung analisisnya, `pipeline/plain.cjs` menulisnya dengan istilah pasar dan keterangan singkat.
3. Hasilnya diterbitkan ke GitHub Pages bersama tampilan di `site/`.

HP hanya menampilkan hasil jadi. Portofolio simulasi, portofolio riil, strategi, dan watchlist disimpan di HP, tidak dikirim ke mana pun.

Menu Pasar bisa diputar ke minggu mana pun dalam tiga tahun terakhir: heatmap, market breadth, dan RRG memakai satu penggeser waktu. Bahannya `data/putar.json` dari `pipeline/putar.cjs`.

## Memasang di HP

- iPhone: buka alamatnya di Safari, tekan Bagikan, pilih "Tambah ke Layar Utama".
- Android: buka di Chrome, tekan titik tiga, pilih "Tambahkan ke layar utama", lalu "Instal".

## Menyalakan pertama kali

Di repo ini buka Settings, Pages, lalu pada Source pilih "GitHub Actions". Setelah itu buka tab Actions dan jalankan "Perbarui data dan terbitkan".

## Pembaruan sendiri

Setiap perubahan di `main` membuat tanda versi baru. Aplikasi yang sudah terpasang mencarinya saat dibuka, saat kembali dibuka, dan tiap 10 menit, lalu memasangnya sendiri. Kalau sedang dipakai, muncul tawaran "Versi baru siap". Catatan di HP tidak tersentuh.

## Dividen

- Estimasi 12 bulan ke depan mengulang ex-date 12 bulan terakhir, setelah pajak 10%. Dividen tahun lalu yang ex-date-nya maju tahun ini tidak dihitung dua kali.
- Analisis ex-date butuh minimal empat ex-date. Membeli di cum-date demi dividen secara historis kalah dari saham lain, dan itu ditulis di layarnya.

## Alert teknikal

Syarat (breakout 55 hari, RVOL, RSI 14, tembus MA50/MA200) dinilai dari closing, saat menyeberang, satu kali per kejadian. `pipeline/alert.cjs` menyisipkan status 6 closing terakhir semua saham ke `latest.json`; HP dan `site/sw.js` mencocokkannya sendiri dengan `site/alert-hitung.js`, rumus yang sama dengan grafik riwayat pemicu di layar. Hari ex-date, stock split, dan hari tanpa transaksi tidak memicu.

## Money flow

Estimasi dari harga dan volume, bukan broker summary. Rumusnya di `site/arus-hitung.js`, dipakai bersama oleh pipeline dan HP:

- Tekanan harian: letak closing di antara high dan low, dengan closing kemarin (dikurangi dividen saat ex-date) ikut membatasi rentang. Money flow 20 hari adalah rata-ratanya, ditimbang nilai transaksi, dari −1 sampai +1.
- Fase: akumulasi mulai +0,15, distribusi mulai −0,15. Divergensi: flow minimal 0,10 yang berlawanan dengan return 20 hari.
- Intensity: nilai transaksi dibagi median 60 hari sebelumnya, tanpa arah. Lilin yang belum selesai tidak ikut.

`pipeline/build.cjs` menyisipkan angkanya ke `latest.json`. `pipeline/arus.cjs` menghitung rekam jejak tiap fase dari harga lima tahun: return 20 hari dibanding rata-rata saham lain di hari yang sama. Hasilnya ditulis di layar apa adanya: akumulasi belum signifikan, dan akumulasi saat harga tidak naik justru di bawah saham lain.

## Push notification

HP membuat kunci pengirimnya sendiri di Pengaturan, bagian Alert. Kode aktivasinya disimpan pemilik repo sebagai secret GitHub Actions bernama `NOTIF` (perangkat kedua `NOTIF2`). `pipeline/dorong.cjs` mengirim ringkasan pasar setelah sesi I dan setelah penutupan. Isinya hanya data pasar; alert dan portofolio dicocokkan di HP oleh `site/sw.js`. Tanpa secret, langkah ini tidak melakukan apa-apa.

## Mencoba di komputer

    node pipeline/build.cjs --demo --seed 2 --tilt 0.25
    python3 -m http.server -d site 8000

`--demo` memakai data contoh. Tanpa itu, data diambil dari Yahoo Finance.

## Menguji

    node --test tests/*.test.cjs

## Batasan

- Harga bisa terlambat sekitar 10 menit, dan jadwal GitHub kadang mundur.
- Yahoo Finance tidak punya layanan resmi untuk pemakaian seperti ini, jadi sumbernya bisa berubah sewaktu-waktu. Kalau gagal, data lama tetap tampil beserta tanggalnya.
- Saham yang sudah hilang dari bursa tidak ada di data, jadi hasil uji masa lalu sedikit terlalu bagus.
- Kalender libur bursa ditulis di `site/app.js` (`LIBUR`), dan jadwal The Fed di `site/cek-hitung.js` (`FED`), sampai akhir 2027. Perbarui tiap akhir tahun.
- Nilai saham dihitung dengan rumus dari data masa lalu, bukan jaminan.
