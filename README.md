# Bebek Random

Pengundi nama dengan balapan bebek kartun. Berjalan sepenuhnya di browser, tanpa server atau dependensi produksi.

## Menjalankan

Jalankan server statis di direktori proyek, misalnya `python3 -m http.server 8000`, lalu buka `http://localhost:8000`. Fitur pengacakan memerlukan Web Crypto, yang tersedia di localhost dan HTTPS.

Masukkan 2–50 nama, satu per baris. Nama yang sama setelah spasi di awal/akhir dihapus dan huruf disamakan tidak diperbolehkan. Durasi berlaku untuk seluruh balapan. Hasil diacak sebelum animasi; posisi dan suara tidak memengaruhi hasil.

Suara bebek menggunakan rekaman kartun dengan variasi nada dan tempo, bukan suara individual yang direkam untuk tiap peserta. Suara aktif setelah tombol mulai ditekan; gunakan kontrol suara untuk mengatur volume atau mematikannya. Pengaturan sistem untuk mengurangi gerakan akan melewati animasi. Daftar dan pengaturan disimpan di browser perangkat yang digunakan, jika penyimpanan tersedia.

Suara `assets/duck-quack.wav` berasal dari [Cartoon - Duck Quack oleh Breviceps](https://freesound.org/people/Breviceps/sounds/445960/), lisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Berkas yang disertakan merupakan versi yang diproses oleh [Galinha-Guardia](https://github.com/lfalbaneze/Galinha-Guardia/blob/main/scripts/prepare-animal-audio-v3.py).

## Deploy

Unggah isi proyek ke penyedia hosting statis yang mendukung HTTPS (misalnya Cloudflare Pages, Netlify, atau GitHub Pages jika tersedia untuk visibilitas dan paket repository Anda). Tidak perlu build: gunakan direktori root sebagai direktori publikasi. Hubungkan hostname sesuai petunjuk penyedia dan konfigurasikan DNS serta HTTPS di sana. Repository privat tidak otomatis menjadi situs publik.

## Pengujian

Dengan Node.js versi 18 atau lebih baru, jalankan `npm test`. Tidak perlu menginstal paket.
