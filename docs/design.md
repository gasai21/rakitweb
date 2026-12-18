# Desain — RakitWeb

Dokumen ini merupakan acuan visual aplikasi. Desain awal dibuat di
Stitch pada 12 Desember 2026 dan disetujui pemilik proyek, sebagai
proyek
["Cylla · WasmSite Builder"](https://stitch.withgoogle.com/projects/10816530583686989851)
Nama yang tercantum pada desain adalah nama sementara
"WasmSite Builder"; nama final proyek adalah **RakitWeb**. Teks pada
layar disesuaikan pada saat implementasi editor tanpa memerlukan
desain ulang. Status verifikasi kanvas Stitch: pemeriksaan duplikasi
layar Dashboard dijadwalkan pada tahap dokumentasi lanjutan.

## Identitas visual

| Elemen | Nilai |
|---|---|
| Warna utama | Indigo `#6366F1` |
| Warna aksen | Kuning hangat `#F59E0B`, digunakan secara terbatas |
| Latar | Terang, bersih (putih / abu sangat muda) |
| Font | Plus Jakarta Sans |
| Bahasa antarmuka | Bahasa Indonesia yang jelas dan mudah dipahami |
| Ukuran layar acuan | Desktop 1440 × 900 |

## Empat layar utama

1. **Dashboard** — header "RakitWeb" + tombol "Buat Website Baru",
   grid kartu proyek (thumbnail, nama, "Terakhir diubah"), badge kecil
   "Ditenagai WebAssembly". Contoh data: "Portofolio Xenoo",
   "Landing Page Kopi", "Profil Toko".
2. **Editor** (layar utama) — tiga panel:
   - **Kiri:** daftar blok yang dapat diseret (drag-and-drop) — Baris/Kolom, Hero,
     Teks, Gambar, Tombol, Kartu, Galeri, Footer (dengan ikon).
   - **Tengah:** kanvas halaman yang sedang disusun (contoh: hero
     "Xenoo — Developer", baris 2 kolom teks+gambar, tiga kartu
     proyek sejajar, footer).
   - **Kanan:** pengaturan blok terpilih — background gradasi,
     bayangan, toggle Parallax + pilihan kecepatan.
   - **Toolbar atas:** nama proyek, undo/redo, toggle pratinjau
     HP/Tablet/Desktop, tombol "Ekspor HTML".
3. **Galeri Template** — grid template siap pakai: "Portofolio
   Developer" (unggulan), "Landing Page Produk", "Profil Bisnis",
   "Blog Pribadi"; setiap template dilengkapi thumbnail dan tombol
   "Pakai Template".
4. **Pratinjau & Ekspor** — halaman final ditampilkan dalam bingkai browser,
   pilihan ukuran layar, tombol "Unduh HTML", serta keterangan
   "Satu file HTML, siap dibuka di mana saja".

Data contoh konsisten antarlayar: proyek "Portofolio Xenoo" muncul di
Dashboard, Editor, dan Pratinjau.

## Prinsip desain

- **Konfigurasi visual tanpa kode.** Background, efek, dan parallax
  dipilih melalui panel pengaturan; pengguna tidak perlu menulis CSS.
- **Konsistensi pratinjau dan ekspor.** Pratinjau dan ekspor berasal
  dari fungsi render yang sama (lihat `architecture.md`).
- **Ringan dan responsif.** Drag-and-drop berjalan secara lokal,
  pratinjau diperbarui secara langsung, dan modul WebAssembly
  tersimpan dalam cache setelah muatan pertama.
- **Ramah pemula.** Istilah antarmuka menggunakan Bahasa Indonesia
  yang mudah dipahami ("Buat Website Baru", "Unduh HTML") dan
  menghindari jargon teknis yang tidak perlu.

## Template undangan dan acuan ukuran laptop 14 inci

**18 Desember 2026.** Galeri memperoleh tiga template Undangan
Pernikahan bertema terang — Putih Emas, Hijau Sage, dan Pastel
Pink — dengan judul serif, section berlatar selang-seling menyatu
tema, dan blok Hitung Mundur berisi empat kotak Hari, Jam, Menit,
Detik. Acuan ukuran tampilan halaman disesuaikan untuk laptop 14
inci: lebar maksimum konten 1200 piksel dengan proporsi huruf,
padding, dan gambar yang mengikuti lebar wadah; pada ponsel
susunan tetap menumpuk dan menyusut secara responsif.

Verifikasi: tes mesin Rust 26/26 lulus, `wasm-pack build` dan
`npm run build` berhasil. Tampilan pada perangkat sungguhan
diverifikasi pada tahap rilis berikutnya oleh pemilik proyek.
