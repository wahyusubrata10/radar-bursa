# Fin Sabana

Aplikasi HP untuk membantu memilih saham Indonesia dan Amerika dengan istilah pasar baku dan keterangan singkat. Berjalan di iPhone dan Android dari satu alamat web, gratis.

## Cara kerja

1. GitHub Actions mengambil harga dari Yahoo Finance pada jam bursa. Kalau Yahoo mati atau macet, harga BEI diambil dari CNBC Indonesia (`pipeline/cadangan.cjs`).
2. `engine/` menghitung analisisnya, `pipeline/plain.cjs` menulisnya dengan istilah pasar dan keterangan singkat.
3. Hasilnya diterbitkan ke GitHub Pages bersama tampilan di `site/`.

HP hanya menampilkan hasil jadi. Portofolio simulasi, portofolio riil, strategi, dan watchlist disimpan di HP, tidak dikirim ke mana pun.

Menu Pasar bisa diputar ke minggu mana pun dalam tiga tahun terakhir: heatmap, market breadth, dan RRG memakai satu penggeser waktu. Bahannya `data/putar.json` dari `pipeline/putar.cjs`.

## Susunan layar

- Hari ini: portofolio, tindakan, ex-date posisi mulai H-7, pasar, berita, lalu Ringkasan mingguan, Verifikasi klaim, dan Kalender. Saham yang lolos kriteria atau menunggu area entry ada di Screener.
- Screener: Stock picker, Filter, dan Alat (tampilan tabel, chart satu per satu, Backtest, Scatter, Money flow, Kalkulator, Seasonality IHSG).
- Halaman saham, tab Grafik: ringkasan teknikal, lalu Alat (Backtest strategi, Simulasi DCA, Seasonality, Kalkulator, Bandingkan).
- Pengaturan, bagian Tentang data: metodologi, sumber data, dan Track record.

Pintunya dikumpulkan di `site/susun.js`. Alat baru didaftarkan di sana, bukan sebagai baris baru di layar.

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

## Seasonality

`pipeline/musim.cjs` menulis return per bulan sampai 20 tahun ke `data/m/<KODE>.json`, diunduh HP hanya saat lembarnya dibuka. Harga bulanan diminta ke Yahoo sekali sebulan, lima tahun terakhir memakai simpanan harga harian. Bulan berjalan tidak masuk statistik. Tiap pembaruan menguji apakah bulan terbaik di paruh pertama tetap unggul di paruh kedua, dan hasilnya ditulis di lembar.

## Market movers

Menu Pasar, bagian Movers. Kontribusi poin per saham ke IHSG tidak ditampilkan: IHSG memakai bobot free float yang tidak tersedia, dan dengan market cap penuh urutan penyumbangnya sering keliru. Nilai transaksi dan status ARA/ARB dihitung `pipeline/movers.cjs` dengan aturan `engine/analysis.js`.

## Kalkulator saham

ARA/ARB, average, P/L net, position size, recovery, dan rights issue. Hitungannya di `site/kalku-hitung.js`, memakai fee, fraksi harga, dan jumlah lot dari berkas hitungan lain. ARB 7% berlaku sampai 30 Juni 2027: sesudah itu ubah `ARB` dan `SAMPAI` di sana serta `A.arPct` di `engine/analysis.js`. Ujinya gagal bila keduanya berbeda.

## Cek sebelum beli

Di halaman saham dan di formulir Catat pembelian: bobot saham, bobot sektor, jumlah saham, dan rugi di stop loss, sebelum dan sesudah pembelian. Hitungannya di `site/cekbeli-hitung.js`, seluruhnya memakai `site/asli-hitung.js`, jadi angka "sesudah" sama dengan Portofolio bila pembelian itu dicatat. Kas tidak tercatat, jadi bobot dihitung dari nilai saham saja.

Korelasi antar saham dihitung `pipeline/korelasi.cjs` ke `data/kor.json`: return harian 250 hari bursa, satu berkas untuk semua saham supaya HP tidak perlu menyebut saham yang dipegang. Hari tanpa transaksi tidak dihitung, dan saham yang jarang ditransaksikan atau harganya lebih sering diam dilewati. Di luar sampel, 250 hari lebih bertahan daripada 120 hari, tetapi untuk BEI tetap petunjuk kasar: kaitannya dengan korelasi 120 hari berikutnya sekitar 0,35.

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
- Jadwal bawaan GitHub tidak bisa diandalkan, jadi `jaga.yml` (`pipeline/jadwal.cjs`) berantai di hari bursa (05.00 WIB sampai data penutupan masuk) dan memicu `update.yml` tiap 25 menit, plus satu kali sesudah closing BEI dan AS. Tiap giliran paling lama sekitar 10 menit di runner kecil; di luar jam itu langsung selesai. Kalau data tetap telat satu jam sesi atau lebih, aplikasi menulis "Telat" di kepala dan di kartu stop loss.
- Yahoo Finance tidak punya layanan resmi untuk pemakaian seperti ini, jadi sumbernya bisa berubah sewaktu-waktu. Kalau gagal, riwayat simpanan (`.cache/harian.json`) disambung dengan harga hari itu dari halaman saham CNBC Indonesia. Volume dan dividennya tidak ada, jadi skor dan plan tetap dari closing terakhir yang lengkap, dan tidak ada saham "Lolos kriteria" bila sudah lebih dari satu sesi. Saham AS dan komoditas memakai closing terakhir. Kalau dua-duanya gagal, situs lama tetap tayang dan aplikasi menulis "Telat".
- Saham yang sudah hilang dari bursa tidak ada di data, jadi hasil uji masa lalu sedikit terlalu bagus.
- Kalender libur bursa ditulis di `site/app.js` (`LIBUR`), dan jadwal The Fed di `site/cek-hitung.js` (`FED`), sampai akhir 2027. Perbarui tiap akhir tahun.
- Nilai saham dihitung dengan rumus dari data masa lalu, bukan jaminan.
