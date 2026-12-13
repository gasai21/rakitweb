# Desain — RakitWeb

Acuan visual aplikasi. Desain awal dibuat di Stitch (12 Des 2026,
disetujui pemilik proyek) sebagai proyek
["Cylla · WasmSite Builder"](https://stitch.withgoogle.com/projects/10816530583686989851)
— catatan: nama di dalam desain masih nama sementara
"WasmSite Builder"; nama finalnya **RakitWeb**, teks di layar tinggal
diganti saat editor dibangun, tidak perlu desain ulang. (Catatan
kecil: layar Dashboard sempat timeout sekali lalu dibuat ulang, jadi
mungkin ada satu Dashboard duplikat di kanvas Stitch — belum dicek.)

## Identitas visual

| Elemen | Nilai |
|---|---|
| Warna utama | Indigo `#6366F1` (kesan teknologi WebAssembly) |
| Warna aksen | Kuning hangat `#F59E0B`, secukupnya |
| Latar | Terang, bersih (putih / abu sangat muda) |
| Font | Plus Jakarta Sans |
| Bahasa antarmuka | Bahasa Indonesia santai |
| Ukuran layar acuan | Desktop 1440 × 900 |

## Empat layar utama

1. **Dashboard** — header "RakitWeb" + tombol "Buat Website Baru",
   grid kartu proyek (thumbnail, nama, "Terakhir diubah"), badge kecil
   "Ditenagai WebAssembly". Contoh data: "Portofolio Xenoo",
   "Landing Page Kopi", "Profil Toko".
2. **Editor** (layar terpenting) — tiga panel:
   - **Kiri:** daftar blok yang bisa di-drag — Baris/Kolom, Hero,
     Teks, Gambar, Tombol, Kartu, Galeri, Footer (dengan ikon).
   - **Tengah:** kanvas halaman yang sedang dibangun (contoh: hero
     "Xenoo — Developer", baris 2 kolom teks+gambar, tiga kartu
     proyek sejajar, footer).
   - **Kanan:** pengaturan blok terpilih — background gradasi,
     bayangan, toggle Parallax + pilihan kecepatan.
   - **Toolbar atas:** nama proyek, undo/redo, toggle pratinjau
     HP/Tablet/Desktop, tombol "Ekspor HTML".
3. **Galeri Template** — grid template siap pakai: "Portofolio
   Developer" (unggulan), "Landing Page Produk", "Profil Bisnis",
   "Blog Pribadi"; tiap template ada thumbnail + tombol
   "Pakai Template".
4. **Pratinjau & Ekspor** — halaman jadi di dalam bingkai browser,
   pilihan ukuran layar, tombol besar "Unduh HTML", catatan
   "Satu file HTML, siap dibuka di mana saja".

Data contoh konsisten antarlayar: proyek "Portofolio Xenoo" muncul di
Dashboard, Editor, dan Pratinjau.

## Prinsip desain

- **Klik-klik, bukan kode.** Background, efek, dan parallax dipilih
  dari panel pengaturan; pengguna tidak pernah menulis CSS.
- **Yang dilihat = yang diunduh.** Pratinjau dan ekspor berasal dari
  fungsi render yang sama (lihat `architecture.md`).
- **Ringan dan cepat terasa.** Drag-and-drop lokal, pratinjau
  berubah saat itu juga, modul Wasm ter-cache setelah muatan pertama.
- **Ramah pemula.** Istilah antarmuka Bahasa Indonesia yang akrab
  ("Buat Website Baru", "Unduh HTML"), bukan jargon teknis.
