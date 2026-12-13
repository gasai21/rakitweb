# Progres — RakitWeb

Catatan pengerjaan per tahap. Diperbarui setiap ada tahap selesai,
termasuk hasil verifikasi apa adanya (yang jalan dan yang belum).

## Tahap 0 — Fondasi Docker + bukti pipa Rust → Wasm

**13 Desember 2026.** Nama proyek dikunci jadi **RakitWeb**
(repo `rakitweb`, lisensi MIT) setelah sebelumnya bernama sementara
WasmSite Builder. Desain 4 layar sudah disetujui 12 Des 2026
(lihat `design.md`).

Yang dibuat:

- Struktur monorepo: `apps/web`, `crates/engine`, `packages/shared`,
  `docs/`.
- Dokumen: `README.md`, `LICENSE` (MIT), `AGENTS.md`,
  `docs/prd.md`, `docs/architecture.md`, `docs/design.md`, file ini.
- `crates/engine`: crate Rust (wasm-bindgen + serde) dengan fungsi
  `render(dokumen_json) -> html` versi awal — membaca JSON dokumen,
  meng-escape teks, mengeluarkan HTML untuk blok hero/teks/tombol/
  baris-kolom — plus `versi_engine()`.
- `apps/web`: React + TypeScript + Vite + Tailwind; halaman bukti
  yang memuat modul Wasm dan menampilkan HTML hasil render mesin.
- `packages/shared`: tipe blok & dokumen dasar (sumber kebenaran).
- `Dockerfile` multi-stage (Rust+wasm-pack → Node → nginx statis,
  versi terpin) dan `docker-compose.yml` untuk development
  (`docker compose up` → http://localhost:5173).

Verifikasi (13 Des 2026, di VM pengembangan — **Docker tidak tersedia
di VM ini**, jadi image belum terverifikasi; pipa dibuktikan dengan
alat native):

- `cargo test` di `crates/engine`: **3/3 lulus** (render hero+teks
  dengan escaping, baris dua kolom 60:40, JSON rusak tidak panik).
- `wasm-pack build --target web --release`: **berhasil**, modul
  `rakitweb_engine_bg.wasm` 204 KB (gzip ±60 KB). `wasm-opt`
  dimatikan di `Cargo.toml` karena unduhan binaryen gagal di
  lingkungan ini.
- Modul Wasm dijalankan di Node: `versi_engine()` →
  `rakitweb-engine 0.1.0`; `render(JSON)` mengembalikan HTML hero
  indigo + teks ter-escape dengan benar.
- `npm install && npm run build` di `apps/web`: **berhasil**
  (TypeScript bersih, Vite build 1,49 dtk; dist berisi index, JS,
  CSS, dan file .wasm).
- `dist/` disajikan statis dan dicek: index **200** dengan judul
  "RakitWeb — rakit web sendiri dari blok", aset .wasm **200**
  (204.018 byte).
- Belum terverifikasi: `docker compose up` dan `docker build`
  (Docker tidak ada di VM ini) serta tampilan visual di browser.
  Versi native yang dipakai verifikasi: Rust stable 1.100.1,
  wasm-pack 0.13.1, Node 24 — Dockerfile mematok Rust 1.85 +
  Node 22, jadi build container perlu dicek sekali di mesin yang
  punya Docker.

Berikutnya: **Tahap 1** — editor drag-and-drop tiga panel + blok
dasar + pratinjau dari mesin Wasm. *(Selesai 13 Des 2026, lihat di bawah.)*

## Tahap 1 — Editor tiga panel + blok dasar + pratinjau dari mesin

**13 Desember 2026.** Editor beneran menggantikan halaman bukti
Tahap 0, sesuai desain (indigo `#6366F1`, aksen kuning `#F59E0B`,
Plus Jakarta Sans):

- **Toolbar atas:** nama RakitWeb + badge "Ditenagai WebAssembly",
  nama proyek contoh "Portofolio Xenoo", toggle pratinjau
  HP (390px) / Tablet (768px) / Desktop, tombol "Ekspor HTML"
  (nonaktif, ditandai menyusul Tahap 3).
- **Panel kiri:** tambah blok Hero, Teks, Tombol, Baris/Kolom
  (2 kolom), Kartu, Footer dengan klik; daftar "Susunan Halaman"
  untuk memilih blok serta tombol naik/turun/hapus.
  *Drag-and-drop penuh (dnd-kit) belum — menyusul.*
- **Kanvas tengah:** pratinjau dirender mesin Rust/Wasm
  (`render()`), satu panggilan JSON per perubahan dokumen.
  Halaman contoh awal: hero gradasi + parallax, teks, baris 60:40,
  tiga kartu proyek sejajar, tombol, footer.
- **Panel kanan:** edit isi teks blok terpilih (nama/peran/tombol
  hero, isi teks, label+tautan tombol, judul+deskripsi kartu, teks
  footer, rasio + isi kolom baris), background warna (8 swatch) dan
  gradasi (4 preset), toggle parallax + kecepatan.
  *Parallax baru tersimpan di data dan keluar sebagai atribut
  `data-parallax` — efek visualnya tahap polish.*
- **Mesin (`crates/engine`):** blok Kartu (`proyek`) dan Footer
  baru, background warna/gradasi/gambar untuk semua blok (warna
  divalidasi hex, URL gambar hanya http(s) aman), teks tetap
  selalu di-escape. Definisi blok di `packages/shared` tidak
  berubah bentuk — editor sekarang benar-benar mengimpornya
  (`@rakitweb/shared`).
- Blok bersarang di dalam kolom (mis. kartu di baris 3 kolom contoh)
  belum bisa dipilih/diedit langsung dari panel; baris berkolom teks
  bisa diedit isinya.

Verifikasi (13 Des 2026, VM yang sama — Docker tetap tidak tersedia
di sini):

- `cargo test`: **6/6 lulus** (3 lama + kartu/footer, gradasi +
  parallax, warna jahat ditolak). `cargo fmt` tidak terpasang di
  toolchain VM ini, jadi format dicek manual.
- `wasm-pack build --target web --release`: **berhasil**, modul
  276 KB (gzip ±69 KB).
- Mesin dijalankan di Node dengan dokumen contoh: gradasi hero,
  `data-parallax="pelan"`, kartu, dan footer semua keluar benar.
- `npm install && npm run build`: **berhasil** (TypeScript strict
  bersih). `dist/` disajikan statis: index **200**, aset .wasm
  **200** (276.388 byte).
- Belum terverifikasi: tampilan visual editor di browser,
  `docker compose up` / `docker build` (Docker tidak ada di VM ini).

Berikutnya: **Tahap 2** — drag-and-drop penuh (dnd-kit) +
simpan otomatis. *(Selesai 13 Des 2026, lihat di bawah.)*

## Tahap 2 — Drag-and-drop beneran + autosave

**13 Desember 2026.** Editor sekarang benar-benar drag-and-drop
pakai **dnd-kit** (`@dnd-kit/core`, `@dnd-kit/sortable`,
`@dnd-kit/utilities`):

- **Blok dari panel kiri bisa di-drag** ke daftar susunan (jatuh di
  atas blok = sisip sebelum blok itu) atau ke kanvas pratinjau
  (tambah di akhir). Klik tetap bekerja sebagai jalan pintas
  (jarak aktivasi drag 4px). Area jatuhan menyala indigo putus-putus
  saat drag melayang di atasnya, dan blok yang sedang di-drag
  tampil terangkat mengikuti kursor (DragOverlay).
- **Blok di susunan bisa di-drag untuk mengubah urutan** lewat
  pegangan ⠿ (sortable), dengan garis indikator posisi jatuh;
  tombol naik/turun tetap ada sebagai pendamping. Drag juga bisa
  pakai keyboard (sensor keyboard dnd-kit).
- **Pratinjau tetap satu jalur:** setiap perubahan urutan/isi,
  dokumen JSON dikirim sekali ke mesin Rust/Wasm `render()` —
  tidak ada render React terpisah.
- **Autosave:** susunan + isi proyek tersimpan otomatis ke
  `localStorage` browser setiap perubahan; muat ulang halaman =
  susunan terakhir kembali. Ada tombol "Atur ulang ke contoh awal".
  Ini satu proyek dulu — dashboard multi-proyek dan pindah ke
  IndexedDB menyusul. Data tetap hanya di perangkat pengguna.

Verifikasi (13 Des 2026, VM yang sama — Docker tetap tidak tersedia
di sini):

- `cargo test`: **6/6 lulus** (mesin tidak berubah di tahap ini,
  jadi wasm-pack tidak perlu di-build ulang).
- `npm install` dnd-kit + `npm run build`: **berhasil**
  (TypeScript strict bersih; bundle JS 294,69 KB, gzip 93,04 KB).
- `dist/` disajikan statis: index **200**, aset .wasm **200**
  (276.388 byte).
- Belum terverifikasi: interaksi drag secara visual di browser
  sungguhan dan `docker compose up` / `docker build` (Docker
  tidak ada di VM ini).

Berikutnya: **Tahap 3** — ekspor HTML satu file + template
Portofolio Developer + poles (termasuk efek visual parallax).
Yang juga masih antre: edit blok bersarang di kolom, dashboard
multi-proyek, galeri template, tema siap pakai.

## Tahap berikutnya (rencana)

- **Tahap 1** — editor + blok dasar + baris/kolom + pratinjau. ✅
- **Tahap 2** — drag-and-drop penuh + autosave localStorage. ✅
- **Tahap 3** — ekspor HTML satu file, template Portofolio
  Developer, poles termasuk parallax visual.
- **Tahap 4** — dashboard multi-proyek (IndexedDB), galeri
  template, tema siap pakai, edit blok bersarang di kolom.
- **Tahap 5** — publish demo ke Cloudflare Pages + dokumentasi.
