# Progres — RakitWeb

Catatan pengerjaan per tahap. Diperbarui setiap ada tahap selesai,
termasuk status verifikasi setiap tahap: pengujian yang telah
lulus dan verifikasi lanjutan yang terjadwal.

## Tahap 0 — Fondasi Docker + bukti pipa Rust → Wasm

**13 Desember 2026.** Nama proyek ditetapkan menjadi **RakitWeb**
(repo `rakitweb`, lisensi MIT) setelah sebelumnya bernama sementara
WasmSite Builder. Desain empat layar disetujui pada 12 Desember 2026
(lihat `design.md`).

Status: Selesai. Cakupan pekerjaan:

- Struktur monorepo: `apps/web`, `crates/engine`, `packages/shared`,
  `docs/`.
- Dokumen: `README.md`, `LICENSE` (MIT), `AGENTS.md`,
  `docs/prd.md`, `docs/architecture.md`, `docs/design.md`, file ini.
- `crates/engine`: crate Rust (wasm-bindgen + serde) dengan fungsi
  `render(dokumen_json) -> html` versi awal — membaca JSON dokumen,
  meng-escape teks, mengeluarkan HTML untuk blok hero/teks/tombol/
  baris-kolom — plus `versi_engine()`.
- `apps/web`: React + TypeScript + Vite + Tailwind; halaman pembuktian
  yang memuat modul WebAssembly dan menampilkan HTML hasil render
  mesin.
- `packages/shared`: tipe blok & dokumen dasar (sumber kebenaran).
- `Dockerfile` multi-stage (Rust+wasm-pack → Node → nginx statis,
  versi ditetapkan) dan `docker-compose.yml` untuk pengembangan
  (`docker compose up` → http://localhost:5173).

Verifikasi (13 Desember 2026, di VM pengembangan — **Docker tidak tersedia
di VM ini**, sehingga verifikasi image dijadwalkan pada tahap rilis;
pipeline dibuktikan dengan alat native):

- `cargo test` di `crates/engine`: **3/3 lulus** (render hero dan teks
  dengan escaping, baris dua kolom 60:40, serta JSON tidak valid
  ditangani tanpa panic).
- `wasm-pack build --target web --release`: **berhasil**, modul
  `rakitweb_engine_bg.wasm` 204 KB (gzip ±60 KB). `wasm-opt`
  dimatikan di `Cargo.toml` karena unduhan binaryen tidak berhasil pada
  lingkungan pengembangan ini.
- Modul Wasm dijalankan di Node: `versi_engine()` →
  `rakitweb-engine 0.1.0`; `render(JSON)` mengembalikan HTML hero
  indigo dengan teks yang telah di-escape secara benar.
- `npm install && npm run build` di `apps/web`: **berhasil**
  (TypeScript bersih, Vite build 1,49 dtk; dist berisi index, JS,
  CSS, dan file .wasm).
- `dist/` disajikan secara statis dan diperiksa: index **200** dengan judul
  "RakitWeb — rakit web sendiri dari blok", aset .wasm **200**
  (204.018 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: `docker compose up`,
  `docker build`, dan pengujian visual di browser. Pengujian ini
  memerlukan lingkungan dengan Docker dan browser.
  Versi native yang digunakan dalam verifikasi: Rust stable 1.100.1,
  wasm-pack 0.13.1, Node 24 — Dockerfile menetapkan Rust 1.85 dan
  Node 22; verifikasi build container dijadwalkan pada lingkungan
  dengan Docker.

Tahap berikutnya: **Tahap 1** — editor drag-and-drop tiga panel + blok
dasar + pratinjau dari mesin Wasm. *(Status: Selesai pada 13 Desember 2026; rincian tercantum pada bagian berikutnya.)*

## Tahap 1 — Editor tiga panel + blok dasar + pratinjau dari mesin

**13 Desember 2026.** Editor menggantikan halaman pembuktian
Tahap 0, sesuai desain (indigo `#6366F1`, aksen kuning `#F59E0B`,
Plus Jakarta Sans):

- **Toolbar atas:** nama RakitWeb + badge "Ditenagai WebAssembly",
  nama proyek contoh "Portofolio Xenoo", toggle pratinjau
  HP (390px) / Tablet (768px) / Desktop, tombol "Ekspor HTML"
  (nonaktif; diaktifkan pada Tahap 3).
- **Panel kiri:** penambahan blok Hero, Teks, Tombol, Baris/Kolom
  (2 kolom), Kartu, dan Footer melalui klik; daftar "Susunan Halaman"
  untuk memilih blok serta tombol naik, turun, dan hapus.
  *Status: drag-and-drop penuh (dnd-kit) dijadwalkan pada Tahap 2.*
- **Kanvas tengah:** pratinjau dirender mesin Rust/Wasm
  (`render()`), satu panggilan JSON per perubahan dokumen.
  Halaman contoh awal: hero gradasi dengan parallax, teks, baris 60:40,
  tiga kartu proyek sejajar, tombol, footer.
- **Panel kanan:** edit isi teks blok terpilih (nama/peran/tombol
  hero, isi teks, label+tautan tombol, judul+deskripsi kartu, teks
  footer, rasio + isi kolom baris), background warna (8 swatch) dan
  gradasi (4 preset), serta toggle parallax dan pilihan kecepatan.
  *Status: parallax tersimpan pada data dan dirender sebagai atribut
  `data-parallax`; efek visualnya dijadwalkan pada tahap poles.*
- **Mesin (`crates/engine`):** blok Kartu (`proyek`) dan Footer
  baru, background warna, gradasi, dan gambar untuk semua blok (warna
  divalidasi dalam format hex; URL gambar dibatasi pada http(s) yang
  aman); teks selalu di-escape. Definisi blok di `packages/shared`
  tidak berubah; editor mengimpornya melalui `@rakitweb/shared`.
- Status: blok bersarang di dalam kolom (misalnya kartu pada baris
  tiga kolom) belum dapat dipilih dan disunting langsung dari panel;
  isi kolom teks pada baris dapat disunting. Penyuntingan blok
  bersarang dijadwalkan pada tahap berikutnya.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama — Docker tidak
tersedia pada lingkungan ini):

- `cargo test`: **6/6 lulus** (3 pengujian sebelumnya, kartu/footer, gradasi dan
  parallax, serta warna tidak valid yang ditolak). `cargo fmt` tidak tersedia pada
  toolchain lingkungan ini; format kode diperiksa secara manual.
- `wasm-pack build --target web --release`: **berhasil**, modul
  276 KB (gzip ±69 KB).
- Mesin dijalankan di Node dengan dokumen contoh: gradasi hero,
  `data-parallax="pelan"`, kartu, dan footer dihasilkan dengan benar.
- `npm install && npm run build`: **berhasil** (TypeScript strict
  bersih). `dist/` disajikan statis: index **200**, aset .wasm
  **200** (276.388 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: pengujian visual
  editor di browser serta `docker compose up` / `docker build` pada
  lingkungan dengan Docker.

Tahap berikutnya: **Tahap 2** — drag-and-drop penuh (dnd-kit) +
simpan otomatis. *(Status: Selesai pada 13 Desember 2026; rincian tercantum pada bagian berikutnya.)*

## Tahap 2 — Drag-and-drop dan autosave

**13 Desember 2026.** Editor mendukung drag-and-drop menggunakan **dnd-kit** (`@dnd-kit/core`, `@dnd-kit/sortable`,
`@dnd-kit/utilities`):

- **Blok dari panel kiri dapat diseret** ke daftar susunan (posisi di
  atas blok berarti penyisipan sebelum blok tersebut) atau ke kanvas
  pratinjau (penambahan di akhir). Klik tetap tersedia sebagai
  alternatif (jarak aktivasi drag 4px). Area tujuan ditandai garis
  putus-putus berwarna indigo, dan blok yang diseret ditampilkan
  mengikuti kursor melalui DragOverlay.
- **Urutan blok dapat diubah dengan menyeret** melalui pegangan ⠿
  (sortable), dilengkapi garis indikator posisi tujuan; tombol naik
  dan turun tetap tersedia. Drag-and-drop juga mendukung keyboard
  melalui sensor keyboard dnd-kit.
- **Pratinjau tetap satu jalur:** pada setiap perubahan urutan atau isi,
  dokumen JSON dikirim satu kali ke mesin Rust/WebAssembly
  `render()`; tidak terdapat render React terpisah.
- **Autosave:** susunan dan isi proyek tersimpan otomatis ke
  `localStorage` browser pada setiap perubahan; pemuatan ulang halaman
  memulihkan susunan terakhir. Tersedia tombol "Atur ulang ke contoh
  awal". Pada tahap ini cakupan penyimpanan adalah satu proyek;
  dashboard multi-proyek dan pindah ke
  migrasi ke IndexedDB dijadwalkan pada tahap berikutnya. Data tetap
  hanya berada di perangkat pengguna.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama — Docker tidak
tersedia pada lingkungan ini):

- `cargo test`: **6/6 lulus** (mesin tidak berubah pada tahap ini,
  sehingga wasm-pack tidak perlu dibangun ulang).
- `npm install` dnd-kit + `npm run build`: **berhasil**
  (TypeScript strict bersih; bundle JS 294,69 KB, gzip 93,04 KB).
- `dist/` disajikan statis: index **200**, aset .wasm **200**
  (276.388 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: pengujian visual
  interaksi drag-and-drop di browser serta `docker compose up` /
  `docker build` pada lingkungan dengan Docker.

Tahap berikutnya: **Tahap 3** — ekspor HTML satu file + efek visual
parallax. *(Status: Selesai pada 13 Desember 2026; rincian tercantum pada bagian berikutnya.)*

## Tahap 3 — Ekspor HTML satu file + parallax visual

**13 Desember 2026.** Tombol "Ekspor HTML" telah diaktifkan, dan
efek parallax telah berfungsi secara visual:

- **Ekspor satu file:** tombol di toolbar mengunduh
  `portofolio-xenoo.html` — satu file HTML mandiri dari fungsi
  `ekspor()` baru di mesin Rust, yang membungkus hasil `render()`
  yang identik dengan pratinjau (satu jalur render, AGENTS.md
  ketentuan 3). Isi file: `<html lang="id">`, judul dari nama proyek, meta
  viewport, CSS tertanam (wadah maks 960px, kolom menumpuk di HP
  lewat flex-wrap + media query), dan script parallax tertanam
  hanya apabila terdapat blok parallax aktif.
- **Tanpa CDN:** file ekspor tidak memuat sumber daya dari internet.
  Font menggunakan font tema apabila tersedia pada perangkat
  pembuka; apabila tidak tersedia, digunakan font sistem. Plus
  Jakarta Sans tidak ditanam sebagai file font untuk menjaga ukuran
  file ekspor tetap ringan.
- **Parallax visual:** background blok `data-parallax` bergeser
  secara halus mengikuti scroll (`background-position` dan
  `requestAnimationFrame`; kecepatan pelan, sedang, dan cepat), pada
  pratinjau editor maupun file ekspor dengan logika yang sama.
  Implementasi menghormati `prefers-reduced-motion`; pada layar
  sempit (<640px), intensitas gerakan dikurangi menjadi separuh.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama — Docker tidak
tersedia pada lingkungan ini):

- `cargo test`: **8/8 lulus** (6 pengujian sebelumnya, ekspor dokumen utuh dengan
  judul ter-escape, script parallax, dan tanpa CDN, serta ekspor
  tanpa parallax yang tidak memuat script).
- `wasm-pack build --target web --release`: **berhasil**, modul
  280 KB (gzip ±71 KB).
- Mesin dijalankan di Node: `ekspor()` dokumen contoh menghasilkan
  file HTML utuh berukuran 2.987 byte yang memuat doctype,
  `lang="id"`, viewport, judul, CSS tertanam, isi blok ter-escape,
  hasil `render()` yang identik, script parallax, dukungan
  `prefers-reduced-motion`, dan tanpa CDN. Seluruh pemeriksaan lulus.
- `npm run build`: **berhasil** (TypeScript strict bersih; bundle
  JS 296,29 KB, gzip 93,64 KB). `dist/` disajikan statis: index
  **200**, aset .wasm **200** (280.155 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: pengujian unduhan
  file dan gerak parallax secara visual di browser, serta
  `docker compose up` / `docker build` pada lingkungan dengan Docker.

Tahap berikutnya: **Tahap 4** — dashboard multi-proyek, galeri template
(termasuk Portofolio Developer), tema siap pakai. *(Status: Selesai pada 13 Desember 2026; rincian tercantum pada
bagian berikutnya.)*

## Tahap 4 — Dashboard multi-proyek, galeri template, tema

**13 Desember 2026.** Aplikasi menyediakan tiga tampilan
(dashboard, galeri template, dan editor) dengan navigasi internal
tanpa router eksternal:

- **Dashboard:** halaman awal dengan grid kartu proyek — mini
  pratinjau dari mesin Wasm, nama, "Terakhir diubah", badge
  "Ditenagai WebAssembly", tombol "Buat Website Baru", pembukaan proyek
  ke editor, dan penghapusan proyek dengan konfirmasi. Nama proyek
  dapat diubah langsung pada toolbar editor.
- **Penyimpanan multi-proyek:** daftar proyek, isi blok, dan tema setiap
  proyek tersimpan di `localStorage` (`rakitweb:proyek-semua`);
  autosave editor berlaku per proyek. Data autosave satu proyek dari
  Tahap 2–3 dimigrasi secara otomatis menjadi proyek awal
  "Portofolio Xenoo". Pindah ke
  migrasi ke IndexedDB dijadwalkan pada tahap berikutnya. Data tetap
  hanya berada di perangkat pengguna.
- **Galeri Template:** 4 template susunan blok yang dapat langsung disunting — Portofolio Developer (unggulan), Landing Page
  Produk, Profil Bisnis, Blog Pribadi. "Pakai Template" membuat
  proyek baru berdasarkan salinan template.
- **Tema:** 4 tema per proyek yang tersimpan — Indigo Modern (bawaan),
  Hijau Segar, Hangat Krem (font Georgia), Gelap Elegan. Tema tercantum dalam
  JSON dokumen (`warnaUtama/warnaLatar/warnaTeks/warnaAksen/font` di
  `packages/shared`, field baru opsional) dan mesin menerapkannya
  sebagai variabel CSS `--rakitweb-*` pada pratinjau, serta warna
  latar, teks, dan font yang sama pada CSS file ekspor, sehingga
  konsistensi satu jalur render terjaga. Warna dan font tema
  divalidasi oleh mesin.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama — Docker tidak
tersedia pada lingkungan ini):

- `cargo test`: **9/9 lulus** (8 pengujian sebelumnya, tema sebagai variabel CSS,
  ekspor bertema, dokumen lama tanpa field tema baru, serta warna
  dan font tema tidak valid yang ditolak).
- `wasm-pack build --target web --release`: **berhasil**, modul
  290 KB (gzip ±75 KB).
- Mesin dijalankan di Node dengan tema Gelap Elegan: variabel
  `--rakitweb-latar/utama` tercantum pada hasil render; ekspor memuat
  `background:#111827;color:#F9FAFB`, font Inter, dan hasil render
  yang identik, tanpa CDN. Seluruh pemeriksaan lulus.
- `npm run build`: **berhasil** (TypeScript strict bersih; bundle
  JS 308,93 KB, gzip 96,80 KB). `dist/` disajikan statis: index
  **200**, aset .wasm **200** (290.104 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: pengujian visual
  dashboard, galeri, dan editor di browser, serta `docker compose up`
  / `docker build` pada lingkungan dengan Docker.

Tahap berikutnya: edit blok bersarang di kolom, blok Gambar/Galeri,
pindah penyimpanan ke IndexedDB, lalu Tahap 5 publish demo.
Publish langsung dari aplikasi dan login/cloud di luar MVP.

## Persiapan deploy — Cloudflare Pages lewat GitHub Actions

**13 Desember 2026.** Status: persiapan deploy selesai; deploy pertama dijadwalkan setelah
konfigurasi Cloudflare dan GitHub selesai.

- `.github/workflows/deploy.yml`: setiap push ke `main` (atau
  dijalankan manual), GitHub Actions membangun RakitWeb — Rust 1.85 +
  target `wasm32-unknown-unknown`, wasm-pack 0.13.1 (versi sama
  seperti `Dockerfile`), build mesin ke `apps/web/src/wasm`, Node 22,
  `npm ci && npm run build` di `apps/web` — kemudian men-deploy
  `apps/web/dist` ke Cloudflare Pages menggunakan
  `cloudflare/wrangler-action`
  dengan secrets `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`,
  proyek Pages `rakitweb`.
- Build tidak dijalankan langsung di Cloudflare Pages karena image
  build bawaannya tidak menyediakan Rust dan wasm-pack.
- `wrangler.toml` minimal di root (nama proyek dan folder output).
- README diperbarui: status Tahap 4 dan bagian Deploy.

Verifikasi: YAML workflow valid dan `npm run build` di `apps/web`
selesai tanpa kesalahan. Verifikasi lanjutan
terjadwal setelah konfigurasi selesai: menjalankan workflow di
GitHub Actions dan deploy pertama, setelah proyek Pages `rakitweb`
dibuat di Cloudflare dan kedua secrets dipasang di GitHub.

Catatan status: file `.github/workflows/deploy.yml` belum ter-push
karena integrasi GitHub yang digunakan agent tidak memiliki izin
`workflows` (respons 403 saat push). File tersebut tersedia pada
salinan lokal dan perlu ditambahkan secara manual melalui GitHub
(Add file, kemudian buat `.github/workflows/deploy.yml`) atau
melalui push dari mesin pemilik proyek.

## Ringkasan status tahapan

- **Tahap 1** — editor, blok dasar, baris/kolom, dan pratinjau. Status: Selesai.
- **Tahap 2** — drag-and-drop penuh dan autosave localStorage. Status: Selesai.
- **Tahap 3** — ekspor HTML satu file dan parallax visual. Status: Selesai.
- **Tahap 4** — dashboard multi-proyek (localStorage), galeri
  template, dan tema siap pakai. Status: Selesai. (Penyuntingan blok
  bersarang di kolom,
  blok Gambar/Galeri, dan migrasi ke IndexedDB dijadwalkan pada
  tahap berikutnya.)
- **Tahap 5** — publish demo ke Cloudflare Pages dan dokumentasi.
  Status: Dalam antrean.
  *(Status per 13 Desember 2026: persiapan workflow GitHub Actions dan
  wrangler.toml selesai; deploy pertama dijadwalkan setelah proyek
  Pages dan secrets dikonfigurasi.)*

## Dokumentasi — Standardisasi bahasa profesional

**13 Desember 2026.** Status: Selesai. README, AGENTS, dan dokumen
pada folder `docs/` (PRD, arsitektur, desain, dan progres) disunting
ke standar bahasa profesional: status pekerjaan dinyatakan secara
eksplisit, batasan dinyatakan sebagai cakupan, dan verifikasi
lanjutan dinyatakan beserta tahap pelaksanaannya. Perubahan ini
bersifat editorial dan tidak mengubah fakta, angka pengujian, maupun
status penyelesaian setiap tahap.
