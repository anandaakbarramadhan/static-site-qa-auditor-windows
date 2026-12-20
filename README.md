# Static Site QA Auditor

**v0.1.0 · Kandidat rilis 2 (RC2) · Windows x64 · [Lisensi MIT](LICENSE)**

Periksa salinan situs sebelum mengunggahnya. Auditor membaca HTML dan CSS untuk menemukan gambar yang hilang, tautan lokal yang putus, dan bagian halaman yang tidak bisa dituju. Hasil audit berupa ringkasan teks dan laporan JSON.

**Pertama kali mencoba?** Gunakan contoh bawaan lewat menu **3**. Anda bisa mencobanya tanpa situs sendiri, perintah terminal, atau paket npm. [Buka petunjuk singkat untuk Notepad](PETUNJUK.txt).

## Mulai di Windows

Gunakan Windows x64, Windows PowerShell 5.1, dan **Node.js 26.15.1 x64**. Node.js disediakan terpisah. Peluncur memeriksa SHA-256 `node.exe` dan 21 berkas aplikasi. Untuk versi Node.js lain, gunakan [pilihan portabel](#nodejs-portabel) di folder tersendiri. Pertahankan versi yang sudah terpasang dan pengaturan perlindungan perangkat.

1. Klik kanan `static-site-qa-auditor-v0.1.0-rc2-windows-x64.zip` dan pilih **Extract All / Ekstrak Semua**. Gunakan folder lokal baru yang bisa Anda tulisi. Biarkan salinan lama tetap utuh.
2. Buka hasil ekstraksi sampai terlihat [MULAI.cmd](MULAI.cmd) dan folder `aplikasi`. Pastikan dua folder kerja pada tabel di bawah tersedia. Jika Node.js 26.15.1 x64 belum tersedia, siapkan versi portabel lebih dahulu.
3. Klik dua kali **MULAI.cmd** sebagai pengguna biasa. Windows bisa menampilkan namanya sebagai **MULAI**. Pilih **3** lalu tekan **Enter**.
4. Saat Notepad membuka `ringkasan.txt`, cari ketiga baris berikut. Baris penanda paket ada di bagian bawah ringkasan.

```text
Contoh bawaan    |    1 berkas masukan
Audit selesai    |    0 temuan    |    Kode keluar 0
CONTOH RC2 LULUS | Node.js 26.15.1 x64
```

Penanda lulus hanya berlaku untuk [contoh bawaan](aplikasi/masukan/contoh/index.html). Judul `LOKAL 058` mengacu pada mesin audit. `RC2` mengacu pada paket Windows. Buka kembali peluncur untuk audit berikutnya.

### ZIP RC2 dan salinan kode sumber

ZIP RC2 menyertakan tiga folder kosong. Jika Anda menggunakan **Code → Download ZIP** dari GitHub, berkas **Source code** dari halaman rilis, atau hasil kloning Git, buat folder yang diperlukan bila belum ada. Kedua folder kerja harus tersedia sebelum menu muncul.

| Lokasi dari folder `MULAI.cmd` | Kapan diperlukan | Isi |
| --- | --- | --- |
| `laporan\` | Wajib | Satu subfolder baru untuk setiap laporan. |
| `aplikasi\masukan\situs\` | Wajib | Salinan hasil build yang ingin Anda periksa. |
| `node-portabel\` | Opsional | Kosong atau hanya `node.exe` resmi yang sesuai. |

### Node.js portabel

Pilihan ini memungkinkan Anda mencoba RC2 tanpa mengubah instalasi Node.js lain. Aplikasi tidak mengunduh atau memasang Node.js secara otomatis.

1. Buka [rilis resmi Node.js 26.15.1](https://nodejs.org/en/blog/release/v26.15.1) dan pilih [Windows 64-bit Binary](https://nodejs.org/dist/v26.15.1/win-x64/node.exe). Pilih berkas untuk **x64**.
2. Simpan berkas dengan nama `node.exe` di `node-portabel\`, sejajar dengan folder `aplikasi`. Pastikan susunannya menjadi `node-portabel\node.exe`. Folder itu hanya boleh berisi satu berkas. Biarkan `node.exe` tetap di situ selama audit. Anda tidak perlu membukanya sendiri.
3. Buka `MULAI.cmd` dan pilih **3**. Jika Windows memblokir unduhan atau peluncur, hentikan dan periksa sumber distribusi sesuai kebijakan perangkat.

Jika folder portabel terisi, peluncur hanya memeriksa pilihan itu. Jika folder tersebut kosong atau tidak ada, peluncur mencari `node.exe` yang cocok di `C:\Program Files\nodejs\` lalu `%LOCALAPPDATA%\Programs\nodejs\` pada profil standar. Peluncur tidak mencari program lewat `PATH`. Versi atau hasil kompilasi berbeda dapat memicu `NODE_26_15_1_X64`.

**Verifikasi opsional.** Cocokkan SHA-256 `win-x64/node.exe` di halaman resmi Node.js dengan nilai yang diterima RC2 berikut ini.

```text
b1ace379282a421fdd144e7b4b6870bec23daba268f8919e3405b307d7c5500e
```

Untuk memeriksa ZIP aplikasi sebelum ekstraksi, bandingkan SHA-256 unduhan dengan nilai untuk **ZIP RC2** dari sumber tepercaya. Di PowerShell, dari folder unduhan, perintah berikut hanya membaca ZIP.

```powershell
(Get-FileHash -LiteralPath '.\static-site-qa-auditor-v0.1.0-rc2-windows-x64.zip' -Algorithm SHA256).Hash
```

Gunakan nilai dari `.zip.sha256` khusus paket Windows RC2. Arsip sumber GitHub, ZIP aplikasi, dan `node.exe` memiliki isi dan SHA-256 yang berbeda. Jika nilai yang seharusnya sama berbeda, hentikan dan periksa sumber berkas.

## Periksa salinan situs

1. Siapkan hasil build statis yang boleh Anda periksa, misalnya isi folder `dist`. Jauhkan kode sumber proyek, kredensial, data pelanggan, dan cadangan.
2. Pilih **1** untuk membuka folder `situs`. Gunakan folder kosong. Jika sudah ada data, gunakan hasil ekstraksi baru agar salinan lama tetap utuh.
3. Salin **isi** hasil build. Misalnya, `dist\index.html` menjadi `situs\index.html` dan `dist\assets\logo.png` menjadi `situs\assets\logo.png`. Tunggu penyalinan selesai. Jeda proses build atau sinkronisasi yang menulis ke salinan itu.
4. Kembali ke menu, pilih **2**, lalu tekan **Enter**. Biarkan salinan tetap utuh sampai proses selesai. Perbaiki masalah di proyek asal, buat hasil build baru, lalu periksa salinan baru.

Menu **4** membuka folder laporan. Menu **0** menutup aplikasi. Pilihan **1** dan **4** hanya membuka folder.

### Latihan opsional dengan satu gambar hilang

Gunakan folder `situs` yang masih kosong. Salin `aplikasi\masukan\contoh\index.html` ke sana. Buka **salinannya** di Notepad. Tepat setelah baris `<h1>Ruang baca</h1>`, tambahkan satu baris berikut dan simpan sebagai UTF-8.

```html
<img src="poster.png" alt="Poster ruang baca">
```

Biarkan `poster.png` tidak tersedia. Pilih **2**. Hasil yang diharapkan adalah satu temuan `MISSING_ASSET` pada `index.html`, baris 12, dengan kode keluar **1**. Hapus hanya baris yang Anda tambahkan pada salinan, simpan, lalu buka kembali peluncur dan pilih **2**. Hasil yang diharapkan kembali ke **0 temuan** dan **kode keluar 0**.

## Baca laporan

Setiap audit yang selesai membuat subfolder baru di `laporan\`. Nama subfolder diawali `contoh-` atau `situs-`. Jika Notepad tidak terbuka, pilih **4** dan cari subfolder yang ditampilkan peluncur.

- **`ringkasan.txt`** memuat jumlah berkas, jumlah temuan, kode keluar mesin, dan rincian hingga 500 temuan. Baca jumlah temuan bersama kode keluar.
- **`audit.json`** memuat laporan lengkap sesuai [skema laporan](aplikasi/schemas/report.schema.json). Daftar temuan ada di `result.findings`. Cocokkan `file` pada temuan dengan `id` di `result.files`. Nilai `path` bisa kosong. Ringkasan dapat mengenali nama lokal dari kecocokan isi SHA-256 yang unik. Jika beberapa berkas identik, lokasi bisa tetap tidak diketahui.

| Hasil | Artinya | Langkah selanjutnya |
| --- | --- | --- |
| Kode **0** | Tidak ada temuan `serious` atau `review`. | Baca juga `warning` dan `info` jika ada. |
| Kode **1** | Audit selesai dan menemukan setidaknya satu `serious` atau `review`. | Mulai dari temuan dan nomor baris yang dilaporkan. |
| `CONTOH RC2 PERIKSA` | Audit contoh selesai dengan hasil yang berbeda dari acuan. | Catat jumlah berkas, temuan, dan kode keluar. |
| `STOP APLIKASI` | Salah satu tahap peluncur terhenti. | Lihat `tahap` dan `jenis`. Periksa apakah laporan percobaan ini sudah tersimpan. |

| Kode temuan | Yang perlu diperiksa |
| --- | --- |
| `MISSING_ASSET` | Nama berkas, kapitalisasi, dan jalur gambar atau aset lain. |
| `BROKEN_LINK` | Tujuan tautan lokal dan keberadaan halaman atau berkas yang dituju. |
| `MISSING_FRAGMENT` | Bagian setelah `#` dan `id` atau tujuan pada halaman terkait. |
| `ALT_MISSING` | Atribut `alt` pada gambar. Gambar dekoratif dapat memakai `alt=""`. |
| `OVERFLOW_RISK` | Tampilan halaman pada lebar 390 px. Petunjuk ini berasal dari CSS. |

## Masukan dan batas pemeriksaan

- Gunakan satu folder lokal yang stabil dan berisi minimal satu `.html` atau `.htm`. Simpan HTML dan CSS dalam UTF-8. Ekstrak situs terlebih dahulu bila Anda menerima arsip.
- Jenis berkas yang dikenali meliputi HTML, HTM, CSS, JS, MJS, PNG, JPG, JPEG, WebP, ICO, WOFF2, TXT, JSON, dan `sitemap.xml`. Beberapa nama konfigurasi dan rahasia ditolak. `_headers` dan `_redirects` dihitung tanpa menjalankan aturannya. SVG, PDF, dan ZIP di folder masukan dapat menghentikan audit.
- Gunakan nama sederhana dengan huruf Latin tanpa aksen, angka, spasi di tengah, garis bawah, tanda hubung, tanda kurung, atau titik di tengah. Hindari nama yang hanya berbeda kapitalisasi. Hindari symlink, junction, hardlink, dan folder jaringan.
- Batas mesin meliputi **1.800 berkas**, **2.000 entri** termasuk folder, **200 halaman HTML**, **2 MiB per HTML**, **16 MiB per berkas**, dan **128 MiB total**. Batas jalur relatif adalah 240 byte dan 16 segmen. Lihat [aturan dan batas lengkap](aplikasi/src/policy.mjs).
- Mesin membaca sumber HTML dan CSS. JavaScript situs tidak dijalankan. Tautan eksternal dihitung tanpa diakses. Uji tampilan, klik, pengiriman formulir, dan layanan daring secara terpisah. Hasil tanpa temuan hanya berlaku untuk pemeriksaan statis yang dilakukan.

## Jika proses terhenti

| Gejala atau jenis | Tindakan |
| --- | --- |
| Windows memblokir peluncur atau Node.js | Berhenti. Periksa asal berkas dan ikuti kebijakan perangkat. Pertahankan pengaturan keamanan. |
| `LOKASI` atau `TAUTAN` | Gunakan folder lokal biasa. Pastikan kedua folder kerja tersedia dan jalurnya bebas tautan. |
| `NODE_26_15_1_X64` | Periksa versi dan lokasi. Folder portabel yang terisi didahulukan. Lihat [Node.js portabel](#nodejs-portabel). |
| `NODE_PORTABEL` | Gunakan folder kosong atau hanya satu `node.exe` sesuai petunjuk. Jangan menimpa berkas lama. |
| `KONFIG_NODE` | Peluncur mendeteksi `NODE_OPTIONS` atau `NODE_PATH`. Minta bantuan pengelola perangkat jika konfigurasi itu diperlukan. |
| `KOSONG` atau `TANPA_HTML` | Pilih **1** dan periksa apakah salinan memuat halaman HTML. |
| `PERIKSA_BAHAN`, `FILE_TYPE`, atau `KELUAR_2` | Periksa jenis, nama, ukuran, dan jumlah berkas. |
| `INTEGRITAS`, `ISI`, atau `NODE_BERUBAH` | Pertahankan salinan lama dan periksa asal paket. Gunakan ekstraksi baru yang belum diedit. Perubahan akhir baris juga dapat mengubah sidik berkas. |
| `PERM0002` di laporan | Node.js memperingatkan bahwa peluncur mengizinkan proses anak. Gunakan kode tepercaya. Lihat status dan kode keluar untuk menentukan hasil audit. |

## Cakupan uji

| Pemeriksaan | Cakupan |
| --- | --- |
| RC2 di Windows x64 | Pada 20 Desember 2026, penguji melaporkan bahwa menu 3 dengan Node.js 26.15.1 x64 menghasilkan satu berkas masukan, nol temuan, kode keluar 0, dan penanda `CONTOH RC2 LULUS`. Uji ini terbatas pada contoh bawaan. |
| RC2 di Linux dengan Node.js 24.24.0 | Sebanyak 11 skenario sintetis melewati pembacaan awal, audit CLI, dan pembacaan akhir sesuai harapan. Lima kondisi lain ditolak sesuai rancangan. |
| RC1 di Windows | Penguji melaporkan satu berkas masukan, nol temuan, dan kode keluar 0 untuk contoh bawaan RC1. RC2 memiliki peluncur dan target Node.js yang berbeda. |

## Kontribusi dan privasi

Untuk masalah biasa, sebutkan versi Windows dan Node.js, nomor menu, langkah singkat, serta hasil yang diharapkan dan aktual. Gunakan contoh buatan. Bila terjadi `STOP`, sertakan hanya baris `STOP APLIKASI` yang sudah diperiksa. Simpan situs, laporan, alamat email, jalur pribadi, dan token di luar kiriman. Laporan bisa memuat nama berkas dan sidik isi.

**Masalah keamanan.** Gunakan menu **Security → Report a vulnerability** jika tersedia di repositori. Jika pilihan itu belum tersedia, mintalah saluran privat kepada pengelola tanpa mengungkap detail sensitif dalam diskusi publik.

Untuk meninjau kode, mulai dari [peluncur Windows](MULAI.cmd), [pembaca laporan](aplikasi/bin/lokal.mjs), [pemetaan lokasi](aplikasi/bin/lokasi.mjs), [mesin audit](aplikasi/src/audit.mjs), dan [aturan temuan](aplikasi/src/rules.mjs). Peluncur memeriksa integritas aplikasi sebelum audit. Pertahankan akhir baris sesuai [aturan Git](.gitattributes). Uji perubahan pada salinan terpisah dan sebutkan lingkungan yang benar-benar Anda uji. Jauhkan `node.exe`, isi situs, dan laporan dari commit atau paket yang dibagikan.

Proyek ini dikembangkan dengan bantuan AI. Versi aplikasi di [metadata paket](aplikasi/package.json) tetap `0.1.0`. Lihat [LICENSE](LICENSE) untuk pemberitahuan hak cipta dan ketentuan MIT.
