# Static Site QA Auditor

**v0.1.0 · Kandidat rilis 1 (RC1) · Windows x64 · [Lisensi MIT](LICENSE)**

Temukan gambar yang hilang, tautan lokal yang putus, dan bagian halaman yang tidak bisa dituju sebelum mengunggah situs. Auditor membaca HTML dan CSS dari **salinan folder lokal**. Setiap audit yang selesai menghasilkan ringkasan teks dan laporan JSON.

**Baru mencoba?** Cukup pilih menu **3** untuk memeriksa contoh bawaan. Anda tidak perlu menyiapkan situs sendiri, menempelkan perintah, atau memasang paket npm. [Petunjuk singkat untuk Notepad](PETUNJUK.txt)

## Mulai di Windows

Siapkan Windows x64, Windows PowerShell 5.1, dan **Node.js 26.14.0 x64**. Node.js terpisah dari paket ini. Peluncur memeriksa sidik berkas `node.exe` dan 21 berkas aplikasi. Versi atau hasil kompilasi lain dapat ditolak. Jangan menurunkan versi Node.js atau menonaktifkan perlindungan Windows demi menjalankan contoh.

1. Di File Explorer, klik kanan ZIP RC1 dan pilih **Extract All / Ekstrak Semua**. Gunakan folder lokal baru yang bisa Anda tulisi. Buka hasil ekstraksi sampai terlihat [MULAI.cmd](MULAI.cmd) dan folder `aplikasi`. Windows bisa menampilkan nama peluncur sebagai **MULAI**.
2. Pastikan kedua folder kerja di bawah ini ada. ZIP RC1 menyertakannya dalam keadaan kosong. Jika Anda memperoleh kode sumber tanpa kedua folder ini, buat folder yang belum ada. Peluncur memeriksa keduanya **sebelum** menampilkan menu.

   | Lokasi relatif terhadap `MULAI.cmd` | Fungsi |
   | --- | --- |
   | `laporan\` | Menampung hasil tiap audit. Letaknya sejajar dengan `aplikasi`. |
   | `aplikasi\masukan\situs\` | Menampung salinan situs Anda. Letaknya sejajar dengan `contoh`. |

3. Buka `MULAI.cmd` dengan akun biasa. Ketik **3** lalu tekan **Enter**. Tunggu sampai Notepad membuka `ringkasan.txt`.
4. Untuk [contoh bawaan](aplikasi/masukan/contoh/index.html), cocokkan dua baris berikut dengan hasil Anda.

```text
Contoh bawaan    |    1 berkas masukan
Audit selesai    |    0 temuan    |    Kode keluar 0
```

Jika kedua baris itu cocok, contoh selesai. Tulisan `LOKAL 058` pada judul laporan adalah penanda mesin Windows yang dipakai RC1. Buka kembali peluncur untuk audit berikutnya.

## Periksa salinan situs

1. Siapkan hasil build statis yang boleh Anda periksa, misalnya isi folder `dist`. Pisahkan kode sumber proyek, kredensial, data pelanggan, dan cadangan.
2. Pilih **1** untuk membuka folder `situs`. Gunakan folder kosong untuk setiap situs. Jika sudah ada data di sana, gunakan hasil ekstraksi baru agar salinan lama tetap utuh.
3. Salin **isi** folder hasil build. Misalnya, `dist\index.html` menjadi `situs\index.html` dan `dist\assets\logo.png` menjadi `situs\assets\logo.png`. Tunggu penyalinan selesai. Hentikan sementara proses build atau sinkronisasi yang menulis ke salinan itu.
4. Kembali ke menu, pilih **2**, lalu tekan **Enter**. Biarkan salinan tetap utuh sampai proses selesai. Perbaiki masalah di proyek asal, buat hasil build baru, lalu periksa salinan baru.

Menu **4** membuka folder laporan. Menu **0** menutup aplikasi. Pilihan **1** dan **4** hanya membuka folder.

### Latihan opsional dengan satu gambar hilang

Gunakan folder `situs` yang masih kosong. Salin `aplikasi\masukan\contoh\index.html` ke sana. Buka **salinannya** di Notepad. Tepat setelah baris `<h1>Ruang baca</h1>`, tambahkan satu baris berikut dan simpan sebagai UTF-8.

```html
<img src="poster.png" alt="Poster ruang baca">
```

Biarkan `poster.png` tidak tersedia. Pilih **2**. Anda seharusnya melihat satu temuan `MISSING_ASSET` pada `index.html`, baris 12, dengan kode keluar **1**. Hapus hanya baris yang Anda tambahkan pada salinan, simpan, lalu buka kembali peluncur dan pilih **2**. Hasil yang diharapkan kembali ke **0 temuan** dan **kode keluar 0**.

## Baca laporan

Setiap audit yang selesai membuat subfolder baru di `laporan\`. Nama subfolder diawali `contoh-` atau `situs-`. Jika Notepad tidak terbuka, pilih **4** dan cari subfolder yang ditampilkan peluncur.

- **`ringkasan.txt`** memuat jumlah berkas, jumlah temuan, kode keluar mesin, serta rincian hingga 500 temuan. Baca jumlah temuan bersama kode keluar.
- **`audit.json`** memuat laporan lengkap sesuai [skema laporan](aplikasi/schemas/report.schema.json). Daftar temuan ada di `result.findings`. Cocokkan `file` pada temuan dengan `id` di `result.files`. Nilai `path` bisa kosong. Ringkasan dapat mengenali nama lokal dari kecocokan isi SHA-256 yang unik. Jika beberapa berkas identik, lokasi bisa tetap tidak diketahui.

| Hasil di ringkasan | Artinya | Langkah selanjutnya |
| --- | --- | --- |
| Kode **0** | Tidak ada temuan `serious` atau `review`. | Baca juga `warning` dan `info` jika ada. |
| Kode **1** | Audit selesai dan menemukan setidaknya satu `serious` atau `review`. | Mulai dari temuan dan nomor baris yang dilaporkan. |
| `STOP APLIKASI` di jendela peluncur | Salah satu tahap peluncur terhenti. | Lihat `tahap` dan `jenis`. Periksa apakah laporan untuk percobaan ini sudah tersimpan. |

| Kode temuan | Yang perlu diperiksa |
| --- | --- |
| `MISSING_ASSET` | Periksa nama berkas, kapitalisasi, dan jalur gambar atau aset lain di hasil build. |
| `BROKEN_LINK` | Cocokkan tujuan tautan lokal dengan halaman atau berkas yang tersedia. |
| `MISSING_FRAGMENT` | Cocokkan bagian setelah `#` dengan `id` atau tujuan pada halaman terkait. |
| `ALT_MISSING` | Periksa atribut `alt` gambar. Gambar dekoratif dapat memakai `alt=""`. |
| `OVERFLOW_RISK` | Periksa tampilan secara manual pada lebar 390 px. Ini petunjuk dari CSS. |

## Masukan dan batas pemeriksaan

- Pilih satu folder lokal yang stabil, berisi minimal satu `.html` atau `.htm`. Simpan HTML dan CSS dalam UTF-8. ZIP digunakan untuk membagikan aplikasi. Ekstrak situs terlebih dahulu jika Anda menerima arsip.
- Jenis berkas yang dikenali meliputi HTML, HTM, CSS, JS, MJS, PNG, JPG, JPEG, WebP, ICO, WOFF2, TXT, JSON, dan `sitemap.xml`. Beberapa nama konfigurasi dan rahasia ditolak. `_headers` dan `_redirects` dihitung tanpa menjalankan aturannya. SVG, PDF, dan ZIP di folder masukan dapat menghentikan audit.
- Gunakan nama sederhana dengan huruf Latin tanpa aksen, angka, spasi di tengah, garis bawah, tanda hubung, tanda kurung, atau titik di tengah. Hindari nama yang hanya berbeda kapitalisasi. Hindari symlink, junction, hardlink, dan folder jaringan.
- Batas mesin meliputi **1.800 berkas**, **2.000 entri** termasuk folder, **200 halaman HTML**, **2 MiB per HTML**, **16 MiB per berkas**, dan **128 MiB total**. Batas jalur relatif adalah 240 byte dan 16 segmen. Lihat [aturan dan batas lengkap](aplikasi/src/policy.mjs).
- Mesin membaca sumber HTML dan CSS. JavaScript situs tidak dijalankan. Tautan eksternal dihitung tanpa diakses. Uji tampilan, klik, pengiriman formulir, dan layanan daring secara terpisah. Hasil tanpa temuan hanya berlaku untuk pemeriksaan statis yang dilakukan.

## Jika proses terhenti

| Gejala atau jenis | Tindakan |
| --- | --- |
| Windows memblokir peluncur | Berhenti. Periksa asal paket dan ikuti kebijakan perangkat. Pertahankan pengaturan keamanan. |
| `LOKASI` atau `TAUTAN` sebelum menu | Buka hasil ekstraksi di folder lokal biasa. Pastikan kedua folder kerja tersedia dan jalurnya bebas tautan. |
| `NODE_26_14_0_X64` | Peluncur mencari `node.exe` di `C:\Program Files\nodejs\` atau `%LOCALAPPDATA%\Programs\nodejs\`. Periksa versi, arsitektur, dan lokasi instalasi tepercaya. |
| `KOSONG` atau `TANPA_HTML` | Pilih **1** dan periksa apakah salinan memuat halaman HTML. |
| `PERIKSA_BAHAN`, `FILE_TYPE`, atau `KELUAR_2` | Tinjau jenis, nama, ukuran, dan jumlah berkas. Pastikan yang disalin hanya hasil build yang sesuai. |
| `INTEGRITAS`, `ISI`, atau `BERUBAH` | Pertahankan salinan lama. Periksa sumber paket dan gunakan ekstraksi baru yang belum diedit. Perubahan akhir baris juga dapat mengubah sidik berkas. |
| `PERM0002` di laporan | Node.js memperingatkan bahwa peluncur mengizinkan proses anak. Gunakan kode tepercaya. Baca status audit dan kode keluar untuk menentukan hasil. |

## Cakupan uji RC1

| Pemeriksaan | Hasil |
| --- | --- |
| Paket ZIP | 27 berkas dan dua folder kerja kosong. Sidik 21 berkas aplikasi sesuai dengan daftar di peluncur. |
| Modul JavaScript pada Linux dengan Node.js 24.24.0 | Enam skenario sintetis lulus. Cakupan meliputi contoh bawaan, gambar hilang, pemulihan contoh, tautan putus, fragmen hilang, dan peringatan bahasa halaman dengan kode 0. |
| Peluncur Windows | Mesin dan peluncur yang sama pernah menyelesaikan contoh bawaan di Windows. ZIP RC1 ini belum diuji langsung di Windows. |

Pengujian modul menggunakan data buatan. Untuk memakai menu Windows, tetap ikuti persyaratan Node.js 26.14.0 x64 di atas.

## Kontribusi dan privasi

Untuk melaporkan masalah, sebutkan versi Windows dan Node.js, nomor menu, langkah singkat, hasil yang diharapkan, serta hasil aktual. Gunakan contoh buatan. Bila terjadi `STOP`, sertakan hanya baris `STOP APLIKASI` yang sudah diperiksa. Simpan situs, laporan, alamat email, jalur pribadi, dan token di luar kiriman. Laporan bisa memuat nama berkas serta sidik isi.

Untuk meninjau kode, mulai dari [peluncur Windows](MULAI.cmd), [pembaca laporan](aplikasi/bin/lokal.mjs), [pemetaan lokasi](aplikasi/bin/lokasi.mjs), [mesin audit](aplikasi/src/audit.mjs), dan [aturan temuan](aplikasi/src/rules.mjs). Peluncur memeriksa integritas aplikasi sebelum audit. Pertahankan akhir baris sesuai [aturan Git](.gitattributes). Uji perubahan pada salinan terpisah dan sebutkan lingkungan yang benar-benar Anda uji.

Proyek ini dikembangkan dengan bantuan AI. RC1 memakai versi aplikasi `0.1.0` dalam [metadata paket](aplikasi/package.json). Lihat [LICENSE](LICENSE) untuk pemberitahuan hak cipta dan ketentuan MIT.
