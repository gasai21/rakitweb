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

Berikutnya: **Tahap 3** — ekspor HTML satu file + efek visual
parallax. *(Selesai 13 Des 2026, lihat di bawah.)*

## Tahap 3 — Ekspor HTML satu file + parallax visual

**13 Desember 2026.** Tombol "Ekspor HTML" sekarang hidup, dan
parallax benar-benar bergerak:

- **Ekspor satu file:** tombol di toolbar mengunduh
  `portofolio-xenoo.html` — satu file HTML mandiri dari fungsi
  `ekspor()` baru di mesin Rust, yang membungkus hasil `render()`
  yang sama persis dengan pratinjau (satu jalur render, AGENTS.md
  #3). Isinya: `<html lang="id">`, judul dari nama proyek, meta
  viewport, CSS tertanam (wadah maks 960px, kolom menumpuk di HP
  lewat flex-wrap + media query), dan script parallax tertanam
  hanya kalau ada blok parallax aktif.
- **Tanpa CDN:** file ekspor tidak memuat apa pun dari internet.
  Font memakai font tema kalau tersedia di perangkat pembuka;
  kalau tidak, jatuh ke font sistem. (Plus Jakarta Sans tidak
  ditanam sebagai file font supaya ekspor tetap ringan.)
- **Parallax visual:** blok `data-parallax` kini background-nya
  bergeser halus mengikuti scroll (`background-position` +
  `requestAnimationFrame`, kecepatan pelan/sedang/cepat), di
  pratinjau editor maupun di file ekspor — logika yang sama di
  kedua tempat. Menghormati `prefers-reduced-motion`, dan di layar
  sempit (<640px) geraknya dilembutkan separuh.

Verifikasi (13 Des 2026, VM yang sama — Docker tetap tidak tersedia
di sini):

- `cargo test`: **8/8 lulus** (6 lama + ekspor dokumen utuh dengan
  judul ter-escape/script parallax/tanpa CDN, ekspor tanpa
  parallax tanpa script).
- `wasm-pack build --target web --release`: **berhasil**, modul
  280 KB (gzip ±71 KB).
- Mesin dijalankan di Node: `ekspor()` dokumen contoh menghasilkan
  file HTML utuh 2.987 byte — doctype, `lang="id"`, viewport,
  judul, CSS tertanam, isi blok ter-escape, identik memuat hasil
  `render()`, script parallax + `prefers-reduced-motion` ada,
  tanpa CDN. Semua cek lulus.
- `npm run build`: **berhasil** (TypeScript strict bersih; bundle
  JS 296,29 KB, gzip 93,64 KB). `dist/` disajikan statis: index
  **200**, aset .wasm **200** (280.155 byte).
- Belum terverifikasi: unduhan file di browser sungguhan, rasa
  gerak parallax secara visual, dan `docker compose up` /
  `docker build` (Docker tidak ada di VM ini).

Berikutnya: **Tahap 4** — dashboard multi-proyek, galeri template
(termasuk Portofolio Developer), tema siap pakai. *(Selesai 13 Des
2026, lihat di bawah.)*

## Tahap 4 — Dashboard multi-proyek, galeri template, tema

**13 Desember 2026.** Aplikasi sekarang punya tiga tampilan
(dashboard ↔ galeri template ↔ editor, navigasi sederhana di dalam
aplikasi tanpa router eksternal):

- **Dashboard:** halaman awal dengan grid kartu proyek — mini
  pratinjau dari mesin Wasm, nama, "Terakhir diubah", badge
  "Ditenagai WebAssembly", tombol "Buat Website Baru", buka proyek
  masuk editor, hapus proyek dengan konfirmasi. Nama proyek bisa
  diganti langsung di toolbar editor.
- **Penyimpanan multi-proyek:** daftar proyek + isi blok + tema tiap
  proyek di `localStorage` (`rakitweb:proyek-semua`); autosave
  editor sekarang per proyek. Autosave satu proyek Tahap 2–3
  dimigrasi otomatis jadi proyek awal "Portofolio Xenoo". Pindah ke
  IndexedDB menyusul. Data tetap hanya di perangkat pengguna.
- **Galeri Template:** 4 template susunan blok nyata yang langsung
  bisa diedit — Portofolio Developer (unggulan), Landing Page
  Produk, Profil Bisnis, Blog Pribadi. "Pakai Template" membuat
  proyek baru dari salinan template.
- **Tema:** 4 tema per proyek, tersimpan — Indigo Modern (bawaan),
  Hijau Segar, Hangat Krem (font Georgia), Gelap Elegan. Tema masuk
  JSON dokumen (`warnaUtama/warnaLatar/warnaTeks/warnaAksen/font` di
  `packages/shared`, field baru opsional) dan mesin menerapkannya
  sebagai variabel CSS `--rakitweb-*` di pratinjau plus warna
  latar/teks/font yang sama di CSS file ekspor — konsisten satu
  jalur render. Warna/font tema divalidasi di mesin.

Verifikasi (13 Des 2026, VM yang sama — Docker tetap tidak tersedia
di sini):

- `cargo test`: **9/9 lulus** (8 lama + tema sebagai variabel CSS,
  ekspor bertema, dokumen lama tanpa field tema baru, warna/font
  tema jahat ditolak).
- `wasm-pack build --target web --release`: **berhasil**, modul
  290 KB (gzip ±75 KB).
- Mesin dijalankan di Node dengan tema Gelap Elegan: variabel
  `--rakitweb-latar/utama` ada di render, ekspor memuat
  `background:#111827;color:#F9FAFB` + font Inter + hasil render
  identik, tanpa CDN. Semua cek lulus.
- `npm run build`: **berhasil** (TypeScript strict bersih; bundle
  JS 308,93 KB, gzip 96,80 KB). `dist/` disajikan statis: index
  **200**, aset .wasm **200** (290.104 byte).
- Belum terverifikasi: tampilan visual dashboard/galeri/editor di
  browser sungguhan dan `docker compose up` / `docker build`
  (Docker tidak ada di VM ini).

Berikutnya: edit blok bersarang di kolom, blok Gambar/Galeri,
pindah penyimpanan ke IndexedDB, lalu Tahap 5 publish demo.
Publish langsung dari aplikasi dan login/cloud di luar MVP.

## Persiapan deploy — Cloudflare Pages lewat GitHub Actions

**13 Desember 2026.** Jalur deploy disiapkan (belum deploy sungguhan):

- `.github/workflows/deploy.yml`: setiap push ke `main` (atau
  dijalankan manual), GitHub Actions membangun RakitWeb — Rust 1.85 +
  target `wasm32-unknown-unknown`, wasm-pack 0.13.1 (versi sama
  seperti `Dockerfile`), build mesin ke `apps/web/src/wasm`, Node 22,
  `npm ci && npm run build` di `apps/web` — lalu deploy
  `apps/web/dist` ke Cloudflare Pages pakai `cloudflare/wrangler-action`
  dengan secrets `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`,
  proyek Pages `rakitweb`.
- Kenapa tidak build langsung di Cloudflare Pages: image build
  bawaannya tidak menyediakan Rust/wasm-pack.
- `wrangler.toml` minimal di root (nama proyek + folder output).
- README diperbarui: status Tahap 4 + bagian Deploy.

Verifikasi lokal: YAML workflow ter-parse valid dan
`npm run build` di `apps/web` tetap bersih. Belum terverifikasi:
workflow-nya sendiri di GitHub Actions dan deploy pertamanya —
menunggu pemilik proyek membuat proyek Pages `rakitweb` di Cloudflare
dan memasang kedua secrets di GitHub. Catatan: file
`.github/workflows/deploy.yml` belum ikut ter-push karena integrasi
GitHub yang dipakai agent tidak punya izin `workflows` (403 saat
push); file-nya sudah jadi di salinan lokal dan perlu ditambahkan
manual lewat GitHub (Add file → buat `.github/workflows/deploy.yml`)
atau push dari mesin pemilik proyek.

## Tahap berikutnya (rencana)

- **Tahap 1** — editor + blok dasar + baris/kolom + pratinjau. ✅
- **Tahap 2** — drag-and-drop penuh + autosave localStorage. ✅
- **Tahap 3** — ekspor HTML satu file + parallax visual. ✅
- **Tahap 4** — dashboard multi-proyek (localStorage), galeri
  template, tema siap pakai. ✅ (Edit blok bersarang di kolom,
  blok Gambar/Galeri, dan IndexedDB menyusul.)
- **Tahap 5** — publish demo ke Cloudflare Pages + dokumentasi.
  *(Persiapan selesai 13 Des 2026: workflow GitHub Actions +
  wrangler.toml; deploy pertama menunggu proyek Pages + secrets.)*
