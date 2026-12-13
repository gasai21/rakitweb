# PRD — RakitWeb

> Dokumen kebutuhan produk. Berasal dari spec awal (12 Des 2026, nama
> sementara "WasmSite Builder"), dikunci dan diganti nama jadi
> **RakitWeb** pada 13 Des 2026.

## 1. Ringkasan

RakitWeb adalah website builder drag-and-drop yang berjalan
sepenuhnya di browser, dengan mesin render/ekspor WebAssembly
(Rust → Wasm). Pengguna menyusun halaman web dari blok siap pakai,
mengatur isi dan warnanya, melihat pratinjau langsung, lalu
mengekspor hasilnya jadi satu file HTML mandiri yang ringan dan bisa
dibuka di mana saja.

Semua proses edit jalan di browser pengguna sendiri — tanpa server,
tanpa akun, bisa offline setelah pertama kali dibuka. Proyek
tersimpan lokal di browser; hasil ekspor terunduh ke perangkat
pengguna.

Template andalannya **Portofolio Developer**: web buat bikin web
portofolio, yang sendirinya jadi portofolio.

## 2. Target pengguna

- Developer/pelajar yang ingin halaman portofolio cepat tanpa menulis
  HTML dari nol — dan ingin melihat contoh nyata WebAssembly bekerja.
- Pengguna awam yang ingin halaman profil/landing sederhana tanpa
  berlangganan layanan builder berbayar.
- Kontributor open source yang ingin belajar Rust → Wasm + React
  dalam satu proyek nyata.

## 3. Fitur MVP

1. **Dashboard proyek** — daftar halaman yang pernah dibuat, buat
   baru, buka, hapus. Tersimpan di browser (IndexedDB).
2. **Editor tiga panel** — panel blok di kiri, kanvas di tengah,
   panel pengaturan di kanan (isi teks, warna, ukuran huruf, jarak).
   Drag-and-drop untuk menambah, menghapus, dan mengurutkan blok.
3. **Blok dasar** — Hero (nama + foto + tombol), Teks, Gambar,
   Tombol, Kartu Proyek, Skill, Kontak, Footer.
4. **Baris & kolom (row/col)** — blok Baris berisi 2, 3, atau 4
   kolom; tiap kolom bisa diisi blok lain; lebar kolom bisa diatur
   (mis. 60:40). Di layar HP kolom otomatis menumpuk ke bawah.
   Strukturnya bersarang: halaman → baris → kolom → blok.
5. **Background & efek** — dari panel pengaturan, tanpa menulis CSS:
   - Background: warna solid, gradasi, gambar, lapisan gelap/terang
     di atas gambar, pola halus (titik/garis).
   - Efek: bayangan, sudut melengkung, animasi muncul saat
     di-scroll, efek hover, kaca buram (glassmorphism).
   Mesin Wasm yang mengubah pilihan jadi CSS asli saat render/ekspor.
6. **Parallax** — toggle di blok ber-background gambar, kecepatan
   pelan/sedang/cepat. Implementasi ringan (`transform` +
   `requestAnimationFrame`), lebih halus di HP, dan menghormati
   `prefers-reduced-motion`. *Penempatan: tahap poles, bukan hari
   pertama.*
7. **Template "Portofolio Developer"** — halaman jadi berisi Hero →
   Proyek → Skill → Kontak → Footer, tinggal ganti isinya. Ditambah
   galeri template lain (Landing Page Produk, Profil Bisnis, Blog
   Pribadi).
8. **Pratinjau langsung** — berubah saat itu juga; bisa ganti
   tampilan HP / tablet / desktop.
9. **Tema siap pakai** — palet warna + pasangan font, sekali klik.
10. **Ekspor HTML** — satu file HTML mandiri (CSS menyatu di
    dalamnya), hasil mesin Wasm, tampil sama persis dengan pratinjau,
    bisa dibuka offline.
11. **Simpan otomatis** — tidak ada tombol simpan; tutup tab, buka
    lagi, proyek masih ada.

## 4. Di luar cakupan MVP

- Login dan simpan ke cloud (opsi nanti: Supabase).
- Publish langsung ke hosting dari dalam aplikasi.
- Kolaborasi multi-pengguna.
- Editor bebas seperti Figma (posisi piksel bebas).
- Domain kustom, analitik, formulir dengan backend.

## 5. Kriteria selesai MVP

- [ ] Pengguna bisa membuat halaman dari template, mengganti teks dan
      warna, dan melihat pratinjau berubah tanpa menunggu server.
- [ ] Blok bisa ditambah, dihapus, dan diurutkan ulang dengan drag.
- [ ] Baris 2–4 kolom bisa diisi blok lain, lebarnya bisa diatur,
      dan di tampilan HP kolomnya menumpuk rapi ke bawah.
- [ ] Background dan efek yang dipilih di panel tampil sama di
      pratinjau dan hasil ekspor.
- [ ] Parallax halus saat di-scroll dan diam saat pengguna
      mengaktifkan "kurangi gerakan".
- [ ] Ekspor menghasilkan satu file HTML yang tampil sama persis
      dengan pratinjau dan bisa dibuka offline.
- [ ] Proyek tetap ada setelah tab ditutup dan dibuka lagi.
- [ ] Mesin render/ekspor benar-benar Rust → Wasm, dan muatan
      pertama tetap ringan (modul Wasm ter-cache setelahnya).

## 6. Tahapan

- **Tahap 0** — fondasi Docker + bukti pipa Rust → Wasm → React.
- **Tahap 1** — editor + blok dasar + pratinjau dari mesin Wasm.
- **Tahap 2** — tema, simpan otomatis, dashboard proyek.
- **Tahap 3** — ekspor HTML + template Portofolio Developer + poles
  (termasuk parallax).
- **Tahap 4** — publish demo (Cloudflare Pages) + dokumentasi.

Ritme fokus sekitar seminggu; detail progres di `progress.md`.
