# Bebek Random

Pengundi nama dengan balapan bebek kartun. Berjalan sepenuhnya di browser, tanpa server atau dependensi produksi.

## Menjalankan

Jalankan server statis di direktori proyek, misalnya `python3 -m http.server 8000`, lalu buka `http://localhost:8000`. Fitur pengacakan memerlukan Web Crypto, yang tersedia di localhost dan HTTPS.

Masukkan 2–50 nama, satu per baris. Nama yang sama setelah spasi di awal/akhir dihapus dan huruf disamakan tidak diperbolehkan. Durasi berlaku untuk seluruh balapan. Hasil diacak sebelum animasi; posisi dan suara tidak memengaruhi hasil.

Suara bebek menggunakan dua rekaman suara bebek sungguhan, dikombinasikan dengan variasi nada dan tempo untuk setiap peserta. Ini bukan 50 rekaman bebek yang berbeda. Suara aktif setelah tombol mulai ditekan; gunakan kontrol suara untuk mengatur volume atau mematikannya. Pemenang diumumkan ketika bebek pertama finis sementara peserta lain melanjutkan balapan. Pengaturan sistem untuk mengurangi gerakan akan melewati animasi. Daftar dan pengaturan disimpan di browser perangkat yang digunakan, jika penyimpanan tersedia.

Suara `assets/duck-mari.wav` berasal dari [quack oleh Mari0411](https://freesound.org/people/Mari0411/sounds/791152/), diproses oleh [CursorDuck](https://github.com/forliHD/CursorDuck/blob/main/audio/SOURCES.md). `assets/duck-mikes.wav` berasal dari [single quack from a duck oleh Mikes-MultiMedia](https://freesound.org/people/Mikes-MultiMedia/sounds/418509/). Keduanya berlisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Deploy

Unggah isi proyek ke penyedia hosting statis yang mendukung HTTPS (misalnya Cloudflare Pages, Netlify, atau GitHub Pages jika tersedia untuk visibilitas dan paket repository Anda). Tidak perlu build: gunakan direktori root sebagai direktori publikasi. Hubungkan hostname sesuai petunjuk penyedia dan konfigurasikan DNS serta HTTPS di sana. Repository privat tidak otomatis menjadi situs publik.

## Pengujian

Dengan Node.js versi 18 atau lebih baru, jalankan `npm test`. Tidak perlu menginstal paket.
