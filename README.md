# Fin Sabana

Aplikasi HP untuk membantu memilih saham Indonesia dan Amerika dengan bahasa sehari-hari. Berjalan di iPhone dan Android dari satu alamat web, gratis.

## Cara kerja

1. GitHub Actions mengambil harga dari Yahoo Finance pada jam bursa.
2. `engine/` menghitung analisisnya, `pipeline/plain.cjs` menerjemahkannya ke bahasa awam.
3. Hasilnya diterbitkan ke GitHub Pages bersama tampilan di `site/`.

HP hanya menampilkan hasil jadi. Dompet mainan, catatan saham asli, racikan, dan daftar pantauan disimpan di HP, tidak dikirim ke mana pun.

## Memasang di HP

- iPhone: buka alamatnya di Safari, tekan Bagikan, pilih "Tambah ke Layar Utama".
- Android: buka di Chrome, tekan titik tiga, pilih "Tambahkan ke layar utama", lalu "Instal".

## Menyalakan pertama kali

Di repo ini buka Settings, Pages, lalu pada Source pilih "GitHub Actions". Setelah itu buka tab Actions dan jalankan "Perbarui data dan terbitkan".

## Pembaruan sendiri

Setiap perubahan di `main` membuat tanda versi baru. Aplikasi yang sudah terpasang mencarinya saat dibuka, saat kembali dibuka, dan tiap 10 menit, lalu memasangnya sendiri. Kalau sedang dipakai, muncul tawaran "Versi baru siap". Catatan di HP tidak tersentuh.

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
- Kalender libur bursa ditulis di `site/app.js` (`LIBUR`) sampai akhir 2027. Perbarui tiap akhir tahun.
- Nilai saham dihitung dengan rumus dari data masa lalu, bukan jaminan.
