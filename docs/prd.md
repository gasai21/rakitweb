# PRD — RakitWeb

> Dokumen kebutuhan produk. Dokumen ini berasal dari spesifikasi awal
> tertanggal 12 Desember 2026 dengan nama sementara "WasmSite Builder",
> kemudian ditetapkan dengan nama **RakitWeb** pada 13 Desember 2026.

## 1. Ringkasan

RakitWeb adalah website builder drag-and-drop yang berjalan
sepenuhnya di browser, dengan mesin render/ekspor WebAssembly
(Rust → Wasm). Pengguna menyusun halaman web dari blok siap pakai,
mengatur isi dan warnanya, melihat pratinjau langsung, lalu
mengekspor hasilnya menjadi satu file HTML mandiri yang ringan dan
dapat dibuka pada berbagai perangkat.

Seluruh proses penyuntingan berjalan di browser pengguna — tanpa
server, tanpa akun, dan dapat digunakan secara offline setelah akses
pertama. Proyek tersimpan secara lokal di browser; hasil ekspor
terunduh ke perangkat pengguna.

Template utama adalah **Portofolio Developer**: halaman portofolio
yang dibuat menggunakan RakitWeb itu sendiri.

## 2. Target pengguna

- Developer dan pelajar yang memerlukan halaman portofolio secara cepat
  tanpa menulis HTML dari awal, serta ingin mempelajari penerapan
  WebAssembly pada aplikasi nyata.
- Pengguna awam yang memerlukan halaman profil atau landing page
  sederhana tanpa berlangganan layanan website builder berbayar.
- Kontributor open source yang ingin mempelajari Rust, WebAssembly,
  dan React dalam satu proyek nyata.

## 3. Fitur MVP

1. **Dashboard proyek** — daftar proyek, pembuatan proyek baru, pembukaan, dan penghapusan
   proyek. Data tersimpan di browser.
2. **Editor tiga panel** — panel blok di kiri, kanvas di tengah,
   panel pengaturan di kanan (isi teks, warna, ukuran huruf, jarak).
   Drag-and-drop untuk menambah, menghapus, dan mengurutkan blok.
3. **Blok dasar** — Hero (nama + foto + tombol), Teks, Gambar,
   Tombol, Kartu Proyek, Skill, Kontak, Footer.
4. **Baris & kolom (row/col)** — blok Baris berisi 2, 3, atau 4
   kolom; setiap kolom dapat diisi blok lain; lebar kolom dapat diatur
   (misalnya 60:40). Pada layar ponsel, kolom ditampilkan bertumpuk
   secara vertikal.
   Strukturnya bersarang: halaman → baris → kolom → blok.
5. **Background & efek** — dari panel pengaturan, tanpa menulis CSS:
   - Background: warna solid, gradasi, gambar, lapisan gelap/terang
     di atas gambar, pola halus (titik/garis).
   - Efek: bayangan, sudut melengkung, animasi muncul saat
     di-scroll, efek hover, kaca buram (glassmorphism).
   Mesin WebAssembly menerjemahkan pilihan tersebut menjadi CSS pada
   saat render dan ekspor.
6. **Parallax** — toggle di blok ber-background gambar, kecepatan
   pelan/sedang/cepat. Implementasi menggunakan `transform` dan `requestAnimationFrame`,
   dengan intensitas yang dikurangi pada ponsel, serta menghormati
   `prefers-reduced-motion`. *Status: dijadwalkan pada tahap poles.*
7. **Template "Portofolio Developer"** — halaman siap pakai berisi Hero, Proyek, Skill, Kontak, dan Footer,
   yang isinya dapat disesuaikan oleh pengguna. Ditambah
   galeri template lain (Landing Page Produk, Profil Bisnis, Blog
   Pribadi).
8. **Pratinjau langsung** — diperbarui secara langsung; tampilan dapat dialihkan antara ponsel,
   tablet, dan desktop.
9. **Tema siap pakai** — palet warna dan pasangan font yang dapat diterapkan dalam satu klik.
10. **Ekspor HTML** — satu file HTML mandiri dengan CSS tertanam, dihasilkan oleh mesin
    WebAssembly, identik dengan pratinjau, dan dapat dibuka secara
    offline.
11. **Simpan otomatis** — penyimpanan berlangsung otomatis tanpa tombol simpan; proyek tetap
    tersedia setelah tab ditutup dan dibuka kembali.

## 4. Di luar cakupan MVP

- Login dan penyimpanan cloud (opsi pengembangan lanjutan: Supabase).
- Publish langsung ke hosting dari dalam aplikasi.
- Kolaborasi multi-pengguna.
- Editor posisi bebas setara Figma (penempatan piksel bebas).
- Domain kustom, analitik, formulir dengan backend.

## 5. Kriteria selesai MVP

- [ ] Pengguna dapat membuat halaman dari template, mengubah teks dan
      warna, serta melihat pratinjau diperbarui tanpa bergantung pada
      server.
- [ ] Blok dapat ditambahkan, dihapus, dan diurutkan ulang melalui
      drag-and-drop.
- [ ] Baris 2–4 kolom dapat diisi blok lain, lebarnya dapat diatur, dan
      pada tampilan ponsel kolom ditampilkan bertumpuk secara vertikal.
- [ ] Background dan efek yang dipilih di panel tampil sama di
      pratinjau dan hasil ekspor.
- [ ] Parallax bergerak halus saat halaman digulir dan nonaktif apabila
      pengguna mengaktifkan pengaturan pengurangan gerakan.
- [ ] Ekspor menghasilkan satu file HTML yang identik dengan pratinjau
      dan dapat dibuka secara offline.
- [ ] Proyek tetap tersedia setelah tab ditutup dan dibuka kembali.
- [ ] Mesin render dan ekspor dibangun dengan Rust yang dikompilasi ke
      WebAssembly, dengan muatan pertama yang ringan dan modul
      WebAssembly yang tersimpan dalam cache setelahnya.

## 6. Tahapan

- **Tahap 0** — fondasi Docker + bukti pipa Rust → Wasm → React.
- **Tahap 1** — editor + blok dasar + pratinjau dari mesin Wasm.
- **Tahap 2** — tema, simpan otomatis, dashboard proyek.
- **Tahap 3** — ekspor HTML + template Portofolio Developer + poles
  (termasuk parallax).
- **Tahap 4** — publish demo (Cloudflare Pages) + dokumentasi.

Detail status setiap tahap dicatat di `progress.md`.
