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

Tahap berikutnya: penyuntingan blok bersarang di kolom dan migrasi
penyimpanan ke IndexedDB. Publish langsung dari aplikasi dan
login/cloud di luar MVP. *(Status: blok kompleks, template Toko
Organik, dan mode Pratinjau penuh selesai pada Tahap 5, 13 Desember
2026; rincian tercantum pada bagian berikutnya.)*

## Persiapan deploy — Cloudflare Pages lewat GitHub Actions

**13 Desember 2026.** Status: Selesai. Demo terpublikasi di
https://rakitweb.pages.dev; setiap push ke `main` memicu build dan
deploy otomatis melalui GitHub Actions.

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

Verifikasi: YAML workflow valid, `npm run build` di `apps/web`
selesai tanpa kesalahan, dan deploy pertama terverifikasi berjalan
hingga demo dapat diakses di https://rakitweb.pages.dev.

## Tahap 5 — Blok halaman kompleks, tema Organik Hijau, template Toko Organik, pratinjau penuh

**13 Desember 2026.** Status: Selesai. RakitWeb mendukung susunan
halaman kompleks setara landing page toko, berdasarkan referensi
visual halaman toko organik yang ditetapkan pemilik proyek:

- **Blok baru** (`packages/shared`, mesin Rust, dan editor dalam
  perubahan yang sama): Navbar (logo teks + menu), Gambar (URL +
  teks alternatif, sudut membulat), Kartu Produk (foto, nama,
  harga), Banner Promo (gambar latar, judul, teks, tombol), Footer
  multi-kolom (judul + isi per kolom, teks hak cipta), Hero dua
  sisi (label kecil, judul, teks, tombol di kiri; foto besar di
  kanan), serta gaya Judul Bagian pada blok Teks. Seluruh blok baru
  tersedia di panel kiri, dapat diseret (drag-and-drop), disunting
  di panel pengaturan, dan tersimpan otomatis per proyek.
- **Keamanan render:** URL gambar dibatasi pada http(s) tanpa
  karakter pemutus; URL tidak valid diganti bidang gradasi berlabel
  teks alternatif. Teks pengguna selalu di-escape. Warna teks hero
  menyesuaikan kecerahan latar (latar hijau muda memakai teks gelap).
- **Tema Organik Hijau:** hijau daun `#2E6B34`, latar hijau sangat
  muda, aksen hijau segar, font isi Plus Jakarta Sans dan font
  display serif Georgia untuk judul (`fontJudul` pada JSON dokumen,
  diterapkan mesin pada pratinjau dan ekspor).
- **Template Toko Organik:** navbar, hero dua sisi berlatar hijau
  muda, judul bagian "Produk Kami", grid empat kartu produk, dua
  banner promo berdampingan, dan footer hijau tua tiga kolom
  (Tentang Kami, Tautan Cepat, Ikuti Kami). Aset gambar disesuaikan
  dengan referensi: foto hero sayuran segar di pasar, foto per
  produk (alpukat, stroberi, madu, roti gandum), dan gambar banner
  (keranjang hasil panen sayur dan salad buah beri). Aset memakai
  URL publik Unsplash (`images.unsplash.com`) yang terverifikasi
  merespons 200 pada 13 Desember 2026; pengguna dapat mengganti URL
  setiap gambar dari panel pengaturan.
- **Mode Pratinjau penuh:** tombol "Pratinjau" di toolbar editor
  membuka tampilan layar penuh sebagaimana pengunjung melihat
  halaman, tanpa panel editor, dengan pilihan ukuran HP, Tablet,
  dan Desktop, tombol kembali ke editor (atau tombol Esc), dan
  tombol Ekspor HTML. Pratinjau dirender mesin yang sama dengan
  ekspor.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama —
Docker tidak tersedia pada lingkungan ini):

- `cargo test`: **11/11 lulus** (9 pengujian sebelumnya, susunan
  blok toko organik lengkap, serta URL gambar tidak aman yang
  ditolak).
- `wasm-pack build --target web --release`: **berhasil**, modul
  367 KB (gzip ±87 KB).
- Mesin dijalankan di Node dengan dokumen template Toko Organik:
  navbar, foto hero, label, judul bagian, empat produk, dua banner,
  footer tiga kolom, dan tema Organik Hijau tercantum pada hasil
  render; file ekspor memuat hasil render yang identik (8.803 byte).
  Seluruh pemeriksaan lulus.
- `npm run build`: **berhasil** (TypeScript strict bersih; bundle
  JS 318,81 KB, gzip 98,92 KB). `dist/` disajikan statis: index
  **200**, aset .wasm **200** (366.780 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: pengujian visual
  editor, mode Pratinjau, dan kemiripan template di browser, serta
  `docker compose up` / `docker build` pada lingkungan dengan
  Docker.

Tahap berikutnya: penyuntingan blok bersarang di kolom, migrasi
penyimpanan ke IndexedDB, dan galeri gambar. Publish langsung dari
aplikasi dan login/cloud di luar MVP.

## Tahap 6 — Peningkatan kualitas template galeri

**13 Desember 2026.** Status: Selesai. Seluruh template galeri
ditingkatkan setara standar template Toko Organik, berupa susunan
halaman profesional yang kompleks dengan blok terbaru:

- **Portofolio Developer** (unggulan, tema Indigo Modern): navbar,
  hero dua sisi, bagian keahlian, grid proyek bergambar, banner
  ajakan kontak, dan footer tiga kolom.
- **Landing Page Produk** (tema Hijau Segar): navbar, hero produk
  dua sisi, bagian fitur, gambar dashboard, pilihan paket dalam
  kartu bergambar, banner promo, dan footer tiga kolom.
- **Profil Bisnis** (tema Hangat Krem): navbar, hero dua sisi,
  bagian tentang kami dua sisi (teks dan foto), grid layanan,
  banner konsultasi, dan footer tiga kolom berisi kontak usaha.
- **Blog Pribadi** (tema Gelap Elegan): navbar gelap, hero dua
  sisi, daftar artikel bergambar, bagian tentang penulis dua sisi,
  banner langganan, dan footer tiga kolom.
- **Gambar pada kartu proyek/artikel:** field `gambar` opsional
  ditambahkan pada definisi blok di `packages/shared`, render mesin
  Rust (gambar di bagian atas kartu; URL tidak aman diganti bidang
  gradasi berlabel), dan panel pengaturan editor, dalam perubahan
  yang sama sesuai ketentuan AGENTS.md.
- Aset gambar seluruh template memakai URL publik Unsplash yang
  disesuaikan dengan tema masing-masing template dan dapat diganti
  pengguna dari panel pengaturan. Teks contoh menggunakan bahasa
  Indonesia profesional. Tidak ada tema baru; setiap template
  memakai tema yang telah tersedia.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama —
Docker tidak tersedia pada lingkungan ini):

- `cargo test`: **12/12 lulus** (11 pengujian sebelumnya dan kartu
  proyek bergambar, termasuk URL gambar tidak aman yang ditolak).
- `wasm-pack build --target web --release`: **berhasil**, modul
  368 KB (gzip ±87 KB).
- Seluruh 28 URL gambar pada `apps/web/src/App.tsx` (template,
  blok bawaan, dan Toko Organik) diperiksa satu per satu dan
  merespons **200**.
- Mesin dijalankan di Node dengan susunan setara template
  Portofolio Developer: navbar, foto hero, judul bagian, kartu
  proyek bergambar, banner, dan footer tiga kolom tercantum pada
  hasil render; file ekspor memuat hasil render yang identik
  (5.402 byte). Seluruh pemeriksaan lulus.
- `npm run build`: **berhasil** (TypeScript strict bersih; bundle
  JS 325,05 KB, gzip 101,10 KB). `dist/` disajikan statis: index
  **200**, aset .wasm **200** (367.821 byte).
- Verifikasi lanjutan terjadwal pada tahap rilis: pengujian visual
  galeri template dan editor di browser, serta `docker compose up`
  / `docker build` pada lingkungan dengan Docker.

Tahap berikutnya: penyuntingan blok bersarang di kolom, migrasi
penyimpanan ke IndexedDB, dan galeri gambar. Publish langsung dari
aplikasi dan login/cloud di luar MVP.

## Ringkasan status tahapan

- **Tahap 1** — editor, blok dasar, baris/kolom, dan pratinjau. Status: Selesai.
- **Tahap 2** — drag-and-drop penuh dan autosave localStorage. Status: Selesai.
- **Tahap 3** — ekspor HTML satu file dan parallax visual. Status: Selesai.
- **Tahap 4** — dashboard multi-proyek (localStorage), galeri
  template, dan tema siap pakai. Status: Selesai. (Penyuntingan blok
  bersarang di kolom,
  blok Gambar/Galeri, dan migrasi ke IndexedDB dijadwalkan pada
  tahap berikutnya.)
- **Tahap 5** — blok halaman kompleks (navbar, gambar, kartu
  produk, banner promo, footer multi-kolom, hero dua sisi), tema
  Organik Hijau, template Toko Organik, dan mode Pratinjau penuh.
  Status: Selesai. Demo terpublikasi di https://rakitweb.pages.dev
  dan ter-deploy otomatis pada setiap push ke `main`.
- **Tahap 6** — peningkatan kualitas seluruh template galeri setara
  Toko Organik dan gambar pada kartu proyek/artikel. Status:
  Selesai.

## Dokumentasi — Standardisasi bahasa profesional

**13 Desember 2026.** Status: Selesai. README, AGENTS, dan dokumen
pada folder `docs/` (PRD, arsitektur, desain, dan progres) disunting
ke standar bahasa profesional: status pekerjaan dinyatakan secara
eksplisit, batasan dinyatakan sebagai cakupan, dan verifikasi
lanjutan dinyatakan beserta tahap pelaksanaannya. Perubahan ini
bersifat editorial dan tidak mengubah fakta, angka pengujian, maupun
status penyelesaian setiap tahap.

## Perbaikan — Tata letak panel editor

**13 Desember 2026.** Status: Selesai. Panel kiri editor disusun ulang
sebagai kolom flex dengan area daftar susunan halaman yang dapat
di-scroll secara mandiri (`overflow-y: auto`, `min-height: 0`), dan
keterangan status penyimpanan, tombol atur ulang, serta versi mesin
ditempatkan sebagai elemen statis di bagian bawah panel. Perbaikan ini
mengatasi tumpang tindih teks keterangan panel dengan daftar blok pada
susunan halaman yang panjang. Panel kanan dan kanvas tengah diperiksa
dan tidak ditemukan pola tumpang tindih serupa.

## Perbaikan — Rantai tinggi panel editor

**13 Desember 2026.** Status: Selesai. Perbaikan tata letak
sebelumnya menyebabkan daftar susunan halaman tidak tampil: palet
blok dengan basis konten yang tinggi mengonsumsi seluruh ruang panel
kiri sehingga area daftar (`flex: 1`, `min-height: 0`) menyusut ke
tinggi nol. Rantai tinggi editor ditetapkan secara menyeluruh: wadah
editor setinggi viewport (`100dvh`, `overflow: hidden`), toolbar
`flex-shrink: 0`, area tiga panel `flex: 1` dengan `min-height: 0`,
panel kiri dan kanan serta kanvas setinggi area tersebut, palet blok
dibatasi maksimum 38% tinggi panel dengan scroll mandiri, dan daftar
susunan halaman memperoleh sisa ruang panel sebagai area scroll
mandiri di atas footer status yang statis. Verifikasi: build produksi
berhasil dan aset aplikasi serta modul WebAssembly terlayani dengan
status 200 pada penyajian lokal; kelas tata letak terkonfirmasi pada
hasil build. Verifikasi visual pada browser terjadwal pada tahap
rilis berikutnya.

## Perbaikan hasil pengujian — Drag, hero HP, ekspor, dan isi kolom Baris

**13 Desember 2026.** Status: Selesai. Perbaikan berdasarkan hasil
pengujian pemilik proyek pada demo terpublikasi:

- **Drag-and-drop:** jarak aktivasi pointer ditingkatkan menjadi 8px
  agar klik tidak langsung menjadi drag, deteksi tabrakan memakai
  `closestCenter`, DragOverlay dilengkapi animasi pelepasan
  (drop animation) dan indikator posisi jatuh pada daftar susunan
  diperjelas. Blok yang diseret mengikuti kursor hingga dilepas.
- **Hero dua sisi pada layar sempit:** gambar menumpuk di bawah teks
  dengan rasio aspek 4:3, `object-fit: cover`, dan tinggi maksimum
  340px, menggantikan tinggi tetap yang terasa janggal pada
  pratinjau HP. Padding dan ukuran judul hero menyesuaikan lebar
  layar; lebar minimum kolom hero, baris, dan footer dibatasi
  `min(…, 100%)` agar tidak memaksa luapan horizontal.
- **Ekspor HTML:** fondasi CSS dokumen ekspor menetapkan reset
  margin dan padding `html`/`body`, larangan overflow horizontal,
  wadah halaman selebar layar tanpa padding samping, dan section
  halaman rata tepi wadah tanpa sudut membulat, sehingga warna
  background menempel rapi dan tidak meluber.
- **Isi kolom Baris:** setiap kolom blok Baris kini dapat diisi blok
  anak Teks, Gambar, Tombol, dan Kartu dari panel pengaturan kolom —
  tambah, sunting isi, geser urutan, dan hapus blok anak. Kartu
  Produk yang berasal dari template juga dapat disunting isinya.
  Mesin merender blok anak di dalam kolom sehingga pratinjau dan
  ekspor konsisten; definisi `Kolom.blok` pada `packages/shared`
  telah mendukung susunan ini dan tidak memerlukan perubahan tipe.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama):

- `cargo test`: **14/14 lulus**, termasuk pengujian baru kolom baris
  berisi blok anak beragam dan ekspor tanpa overflow horizontal.
- `wasm-pack build --target web --release`: **berhasil**.
- `npm run build`: **berhasil** (TypeScript strict bersih).
- Mesin dijalankan di Node dan `dist/` disajikan statis: index
  **200** dan aset .wasm **200**.
- Verifikasi visual interaksi drag dan tampilan HP pada browser
  terjadwal pada tahap rilis berikutnya.

## Cadangan proyek — Ekspor dan impor JSON, peringatan penyimpanan

**13 Desember 2026.** Status: Selesai.

- **Ekspor cadangan:** setiap kartu proyek pada dashboard dilengkapi
  tombol "Cadangan" yang mengunduh satu file JSON
  (`<nama-proyek>.rakitweb.json`) berisi format, versi, waktu ekspor,
  nama proyek, tema, dan seluruh susunan blok termasuk blok anak.
- **Impor cadangan:** tombol "Impor Cadangan JSON" pada dashboard
  menerima file cadangan; struktur file divalidasi secara ketat
  sebelum diterima (format dan versi, nama proyek, serta setiap blok
  termasuk blok anak di kolom beserta field wajibnya). File yang
  tidak valid ditolak dengan pesan yang jelas dan tidak mengubah
  proyek yang ada. Proyek hasil impor menjadi proyek baru dan
  langsung dibuka di editor.
- **Peringatan penyimpanan:** kegagalan penulisan `localStorage`
  (misalnya kuota penuh) kini ditampilkan sebagai peringatan yang
  terlihat pada dashboard dan editor, beserta anjuran mengunduh
  cadangan JSON, dan tidak lagi ditelan diam-diam. Peringatan
  hilang otomatis setelah penyimpanan kembali berhasil.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus 200.
Mesin tidak berubah pada batch ini. Verifikasi visual alur
impor/ekspor pada browser terjadwal pada tahap rilis berikutnya.

## Undo/redo editor dan konfirmasi tindakan destruktif

**13 Desember 2026.** Status: Selesai.

- **Undo/redo:** perubahan susunan dan isi blok dapat diurungkan dan
  diulangi melalui tombol Undo/Redo pada toolbar editor maupun
  pintasan Ctrl/Cmd+Z dan Ctrl/Cmd+Shift+Z (serta Ctrl+Y). Riwayat
  menyimpan hingga 50 langkah; ketikan beruntun dalam jeda singkat
  digabung menjadi satu langkah. Riwayat dimulai ulang setiap
  proyek dibuka. Di dalam isian teks, undo bawaan peramban tetap
  berlaku.
- **Konfirmasi:** penghapusan blok dan pengaturan ulang halaman ke
  contoh awal meminta konfirmasi terlebih dahulu, dengan keterangan
  bahwa tindakan tersebut dapat dibatalkan melalui Undo.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus 200.
Mesin tidak berubah pada batch ini. Verifikasi visual interaksi
undo/redo pada browser terjadwal pada tahap rilis berikutnya.

## Unggah gambar dari perangkat

**13 Desember 2026.** Status: Selesai.

- Blok Gambar, Hero, Kartu Produk, Banner Promo, dan Kartu (termasuk
  blok anak di kolom Baris) kini menyediakan tombol "Unggah dari
  perangkat" di samping isian URL gambar; kedua cara tetap dapat
  digunakan.
- Gambar unggahan disimpan sebagai data URL di dalam proyek,
  sehingga ikut tersimpan otomatis, ikut pada cadangan JSON, dan
  disertakan pada file ekspor HTML. Jenis yang diterima: PNG, JPEG,
  GIF, WebP, dan AVIF, dengan batas ukuran 1,5 MB per berkas dan
  pesan yang jelas apabila berkas terlalu besar atau jenisnya tidak
  didukung. Panel pengaturan menampilkan ukuran gambar unggahan
  yang tersimpan.
- Mesin render menerima data URL gambar raster yang aman
  (`data:image/png|jpeg|jpg|gif|webp|avif;base64,…`, ukuran
  terbatas) dan menolak data URL lain, termasuk SVG dan HTML, yang
  dapat memuat skrip.

Verifikasi (13 Desember 2026, lingkungan pengembangan yang sama):

- `cargo test`: **15/15 lulus**, termasuk pengujian data URL gambar
  yang diterima dan data URL SVG/HTML yang ditolak.
- `wasm-pack build --target web --release`: **berhasil**.
- Mesin dijalankan di Node: file ekspor menyertakan data URL gambar
  unggahan dan tidak memuat data URL SVG.
- `npm run build`: **berhasil** (TypeScript strict bersih);
  `dist/` disajikan statis dengan index dan aset .wasm berstatus
  200.
- Verifikasi visual alur unggah pada browser terjadwal pada tahap
  rilis berikutnya.

## Perbaikan Baris: kolom berdampingan dan jumlah kolom fleksibel

**13 Desember 2026.** Status: Selesai.

- **Penyebab kolom menumpuk:** kolom Baris memakai basis flex persen
  yang jumlahnya 100% ditambah jarak antar-kolom, sehingga totalnya
  melebihi wadah dan kolom terakhir turun ke bawah. Mesin kini
  memakai flex-grow proporsional terhadap lebar kolom dengan basis 0,
  sehingga kolom selalu berdampingan kanan-kiri pada wadah lebar.
- **Menumpuk hanya pada wadah sempit:** container query menumpuk
  kolom menjadi atas-bawah bila lebar wadah halaman/pratinjau
  640px atau kurang, berlaku sama pada pratinjau editor (termasuk
  mode ukuran HP) dan file ekspor.
- **Jumlah kolom fleksibel 1–6:** panel pengaturan Baris menyediakan
  tombol tambah/kurangi kolom (pengurangan kolom berisi blok meminta
  konfirmasi), tombol samakan lebar, dan penggeser lebar relatif per
  kolom. Blok anak per kolom tetap bekerja; data lama dua kolom
  terbaca tanpa migrasi. Validasi cadangan JSON menerima 1–6 kolom.

Verifikasi: `cargo test` 16/16 lulus, termasuk Baris empat kolom
berdampingan dan aturan menumpuk pada ekspor; ekspor Baris empat
kolom dibuktikan di Node; `npm run build` berhasil; `dist/`
disajikan statis dengan index dan aset .wasm berstatus 200.
Verifikasi visual pada browser terjadwal pada tahap rilis berikutnya.

## Optimasi rasa drag-and-drop editor

**13 Desember 2026.** Status: Selesai.

- Sensor dipisah per perangkat: mouse memakai jarak aktivasi 4px
  (klik tetap bekerja, drag segera mengikuti kursor); sentuh memakai
  tahan 200ms dengan toleransi 6px sehingga geser biasa tetap
  menggulir panel dan kanvas di HP tanpa memulai drag.
- Deteksi posisi jatuh mengikuti kursor persis (`pointerWithin`,
  cadangan `closestCenter`), pengukuran area jatuhan selalu
  diperbarui, dan gulir otomatis aktif di tepi area.
- Urutan blok berubah langsung saat blok diseret melewati blok lain,
  dengan transisi geser 220ms dan indikator posisi jatuh di sisi
  atas-bawah; bayangan blok yang diseret berukuran tetap tanpa
  penskalaan dan animasi pelepasan dipersingkat.
- Palet blok mengizinkan gulir sentuh vertikal; pegangan seret pada
  susunan halaman diperbesar sebagai target sentuh.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus 200.
Rasa drag pada perangkat sentuh sungguhan diverifikasi pada tahap
rilis berikutnya.

## Kemudahan pakai untuk pengguna awam

**13 Desember 2026.** Status: Selesai.

- **Label sehari-hari:** palet blok memakai nama yang mudah dipahami
  (Menu Atas, Pembuka Besar, Kolom Berdampingan, Kartu Info, Penutup
  Berkolom) lengkap dengan ikon dan deskripsi singkat kegunaannya.
- **Pencarian blok:** isian "Cari blok" menyaring palet berdasarkan
  nama dan deskripsi, dengan pesan penuntun bila tidak ada hasil.
- **Petunjuk halaman kosong:** susunan kosong mengarahkan pengguna
  menyeret atau mengklik blok pertama, dengan contoh yang disarankan.
- **Klik pratinjau untuk memilih:** mengklik bagian halaman pada
  kanvas memilih blok tersebut untuk diatur; mesin memberi penanda
  indeks per blok tingkat atas tanpa mengubah tata letak.
- **Duplikat blok:** tombol duplikat pada susunan halaman menyalin
  blok tepat di bawahnya dan memilih salinannya.

Dalam antrean berikutnya: sorotan visual blok terpilih langsung pada
pratinjau, penyuntingan teks langsung pada pratinjau, dan panduan
awal interaktif untuk pengguna pertama.

Verifikasi: `cargo test` 16/16 lulus; `npm run build` berhasil
(TypeScript strict bersih); `dist/` disajikan statis dengan index
dan aset .wasm berstatus 200. Verifikasi visual pada browser
terjadwal pada tahap rilis berikutnya.

## Penamaan blok pada editor

**13 Desember 2026.** Status: Selesai.

- Nama tampilan blok pada palet dikembalikan ke istilah teknis yang
  familiar: Navbar, Hero, Teks, Gambar, Tombol, Baris/Kolom, Kartu,
  Kartu Produk, Banner Promo, Footer, dan Footer Kolom. Penamaan yang
  sama digunakan pada daftar susunan dan panel pengaturan.
- Ikon, deskripsi singkat, pencarian blok, petunjuk halaman kosong,
  duplikat blok, dan klik pratinjau untuk memilih blok tetap
  dipertahankan.

## Perbaikan uji kegunaan: konfirmasi, kontras tema, navbar HP

**13 Desember 2026.** Status: Selesai.

- **Dialog konfirmasi dalam aplikasi:** hapus blok, atur ulang ke
  contoh awal, hapus proyek, dan pengurangan kolom berisi blok kini
  memakai modal konfirmasi milik aplikasi, menggantikan dialog
  bawaan peramban yang pada sebagian lingkungan tidak tampil
  sehingga tindakan hapus tampak tidak bereaksi. Penghapusan
  bekerja dari daftar susunan maupun panel pengaturan.
- **Kontras tema gelap:** permukaan navbar dan kartu mengikuti
  terang/gelap tema; blok berlatar terang selalu memakai teks
  gelap tetap. Tema Gelap Elegan di atas template berlatar terang
  tidak lagi menghasilkan teks putih di atas putih, di pratinjau
  maupun file ekspor.
- **Navbar layar sempit:** menu menjadi tombol hamburger yang
  berfungsi tanpa JavaScript (pratinjau dan ekspor), menggantikan
  menu yang membungkus tidak beraturan pada ukuran HP.
- Blok Gambar mendukung pengaturan ukuran (penuh/sedang/kecil) di
  definisi bersama dan mesin render.

Verifikasi: `cargo test` 18/18 lulus (termasuk kontras tema gelap,
hamburger navbar, dan ukuran gambar); build WebAssembly dan
`npm run build` berhasil; `dist/` disajikan statis dengan index
dan aset .wasm berstatus 200.

## Perbaikan uji kegunaan: posisi sisip, sorotan blok, label Hero

**13 Desember 2026.** Status: Selesai.

- **Seret ke kanvas menyisip di posisi dituju:** garis sisip
  antarblok mengikuti kursor selama blok palet diseret di atas
  kanvas, dan blok baru masuk pada posisi tersebut, bukan di akhir
  halaman.
- **Klik tambah blok:** blok baru disisipkan setelah blok terpilih
  (atau sebelum footer bila tidak ada pilihan/footer terpilih),
  terpilih otomatis, dan kanvas bergeser menampilkannya.
- **Sorotan blok terpilih:** blok yang dipilih diberi garis tepi
  dan label nama pada kanvas editor; petunjuk panel pengaturan
  menyebut kanvas dapat diklik untuk memilih blok.
- **Label Hero:** isian panel menjadi Judul/Deskripsi dengan kotak
  teks multi-baris; isi bawaan Hero baru bersifat netral untuk
  segala jenis halaman.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus
200. Rasa seret pada peramban sungguhan diverifikasi pada tahap
rilis berikutnya.

## Perbaikan uji kegunaan: alur mulai, panel kiri, pemandu kolom

**13 Desember 2026.** Status: Selesai.

- **Alur mulai proyek:** tombol Buat Website Baru membuka pilihan
  nama website serta "Mulai dari Template" atau "Halaman Kosong",
  menggantikan pembuatan proyek contoh secara langsung.
- **Panel kiri:** diperlebar, satu area gulir untuk palet dan
  susunan halaman, ikon aksi susunan lebih besar dengan label
  aksesibilitas, dan petunjuk seret terlihat tanpa menggulir jauh.
- **Pemandu kolom Baris:** kolom pada Baris terpilih diberi batas
  putus-putus dan penanda kolom kosong pada kanvas editor;
  pengaturan per kolom menjadi akordeon ringkas; penggeser lebar
  disertai persentase dan keterangan akibatnya; blok anak Kartu
  Produk dapat ditambahkan ke kolom.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus
200.

## Perbaikan uji kegunaan: pemulihan editor dan umpan balik

**13 Desember 2026.** Status: Selesai.

- **Alamat per proyek:** editor memakai alamat `#/proyek/<id>`
  sehingga halaman yang dimuat ulang kembali ke proyek yang
  sedang dibuka, bukan ke dashboard.
- **Umpan balik ekspor:** ekspor HTML menampilkan pesan berhasil
  beserta nama berkas, termasuk pada mode pratinjau penuh.
- **Undo/redo:** pilihan blok dipertahankan pada posisi yang sama
  dan tindakan disertai keterangan; salinan blok berlabel
  "Salinan" pada daftar susunan.
- **Panel pengaturan:** pilihan warna background berlabel nama,
  tombol Tanpa background berstatus jelas, dan pilihan tema
  menjadi bilah menempel yang selalu terlihat saat panel digulir.
- **Bahasa antarmuka:** lencana dan keterangan teknis mesin tidak
  lagi ditampilkan menonjol kepada pengguna; blok Gambar memiliki
  pengaturan ukuran penuh/sedang/kecil.

Verifikasi: `cargo test` 18/18 lulus; `npm run build` berhasil
(TypeScript strict bersih); `dist/` disajikan statis dengan index
dan aset .wasm berstatus 200. Seluruh temuan uji kegunaan
13 Desember 2026 telah ditangani; verifikasi visual dan rasa
seret pada peramban sungguhan terjadwal pada tahap rilis
berikutnya.

## Perbaikan slider lebar kolom Baris

**13 Desember 2026.** Status: Selesai.

- Penggeser lebar kolom sebelumnya memakai nilai bobot relatif
  mentah (mis. 50) sementara teks menampilkan porsi persentase
  terhadap baris (mis. 25% pada empat kolom sama lebar), sehingga
  posisi penggeser tidak selaras dengan angka yang ditampilkan.
- Penggeser kini berperilaku sebagai persentase jujur 0–100:
  posisi penggeser sama dengan persentase yang ditampilkan,
  menggesernya menetapkan lebar kolom tepat sebesar angka
  tersebut, dan kolom lain menyesuaikan secara proporsional.
  Setiap kolom dibatasi minimum 5% agar tidak hilang; maksimum
  satu kolom adalah 100% dikurangi minimum kolom lainnya.
  Pemetaan dihitung oleh fungsi bersama
  `aturLebarKolomPersen` di `packages/shared` dan total
  persentase selalu 100.

Verifikasi: pemetaan persentase diuji pada sembilan kasus
(termasuk batas minimum/maksimum dan bobot lama 1/1/1/1 serta
60/40) dan seluruhnya lulus; `cargo test` 18/18 lulus;
`npm run build` berhasil; `dist/` disajikan statis dengan index
dan aset .wasm berstatus 200.

## Sprint poles: sunting teks langsung di pratinjau

**13 Desember 2026.** Status: Selesai.

- Mesin render memberi penanda per kolom teks pada render editor
  (`data-rw-edit`, mis. `0.nama` dan `1.kolom.0.blok.0.harga`),
  mencakup judul, deskripsi, nama dan harga produk, menu navbar,
  isi kolom footer, serta blok anak di kolom Baris. Penanda indeks
  blok dan penanda sunting tidak disertakan pada file ekspor.
- Di kanvas editor, mengklik teks menjadikannya dapat disunting
  di tempat: Enter atau klik di luar menyimpan, Esc membatalkan,
  tempelan dibatasi teks polos. Perubahan tersimpan ke blok yang
  sama sehingga panel pengaturan tetap sinkron dan undo/redo
  tetap bekerja.

Verifikasi: `cargo test` 19/19 lulus, termasuk pengujian penanda
sunting hanya pada render editor dan ekspor tanpa penanda;
`wasm-pack build` berhasil dan penanda dibuktikan pada modul
WebAssembly di Node; `npm run build` berhasil; `dist/` disajikan
statis dengan index dan aset .wasm berstatus 200. Rasa sunting
langsung pada peramban sungguhan diverifikasi pada tahap rilis
berikutnya.

## Sprint poles: pratinjau template, duplikat proyek, indikator tersimpan, panduan awal

**13 Desember 2026.** Status: Selesai.

- **Pratinjau template besar:** setiap kartu galeri template
  dilengkapi tombol Pratinjau (klik gambar mini juga membuka)
  yang menampilkan template utuh layar penuh dengan pilihan
  ukuran HP dan Desktop, tombol Pakai Template Ini, dan tombol
  kembali/Esc, sebelum template dijadikan proyek.
- **Duplikat proyek:** kartu proyek pada dashboard dilengkapi
  tombol Duplikat yang menyalin proyek beserta tema dan susunan
  bloknya dengan nama berakhiran "Salinan".
- **Indikator tersimpan:** toolbar editor menampilkan status
  "Menyimpan…", "✓ Tersimpan" beserta jam penyimpanan terakhir,
  atau peringatan apabila penyimpanan gagal, pada setiap
  perubahan.
- **Panduan awal:** pengguna pertama kali disambut panduan tiga
  langkah (pilih template, klik teks untuk menyunting, pratinjau
  lalu ekspor) yang dapat ditutup dan tidak tampil lagi setelah
  ditutup, berdasarkan penanda pada penyimpanan browser.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus
200. Mesin tidak berubah pada batch ini. Verifikasi visual pada
peramban sungguhan terjadwal pada tahap rilis berikutnya.

## Mode editor HP: laci kiri, lembar bawah, kanvas kosong berpetunjuk

**13 Desember 2026.** Status: Selesai.

- **Kanvas kosong:** halaman tanpa blok ditampilkan sebagai satu
  kanvas kosong berbatas jelas dengan petunjuk menambah blok
  pertama, berlaku pada desktop dan HP, menggantikan tampilan
  kosong tanpa penanda.
- **Panel kiri pada layar sempit:** panel blok dan susunan menjadi
  laci geser dari kiri yang dibuka melalui tombol Blok atau tombol
  tambah melayang, dapat disembunyikan, dan tertutup otomatis
  setelah blok ditambah, dipilih, atau seretan dimulai agar kanvas
  terlihat. Pada desktop panel tetap tampil sebagai panel biasa.
- **Pengaturan blok pada layar sempit:** panel kanan menjadi lembar
  bawah yang naik saat blok dipilih, dapat ditutup dengan tombol
  atau geseran ke bawah pada pegangannya. Klik teks untuk menyunting
  langsung tidak membuka lembar bawah agar kanvas tetap terlihat.
  Pada desktop panel tetap berada di kanan.
- **Toolbar HP diringkas:** tombol Blok, kembali, indikator
  tersimpan, undo/redo, pratinjau, dan ekspor tetap terlihat;
  nama proyek dan pilihan ukuran pratinjau disembunyikan pada
  layar sempit. Tombol tambah blok melayang berada di pojok kanan
  bawah untuk jangkauan ibu jari.

Verifikasi: `npm run build` berhasil (TypeScript strict bersih);
`dist/` disajikan statis dengan index dan aset .wasm berstatus
200. Mesin tidak berubah pada batch ini. Rasa penggunaan pada
HP sungguhan diverifikasi pada tahap rilis berikutnya oleh
pemilik proyek.

## Toolbar editor HP dirapikan

**13 Desember 2026.** Status: Selesai.

- **Satu baris tanpa berdesakan:** toolbar editor pada layar
  sempit kini berisi tombol Blok, kembali, nama proyek ringkas
  yang terpotong rapi bila panjang, indikator tersimpan berbentuk
  ikon, pratinjau, ekspor, dan menu titik tiga. Aksi sekunder
  (urungkan, ulangi, pilihan ukuran tampilan kanvas) berada di
  menu titik tiga.
- **Ukuran sentuh:** seluruh tombol toolbar HP berukuran
  minimum 40 piksel; label tidak terpotong dan tidak ada elemen
  meluber atau bertumpuk. Tata letak desktop tidak berubah.
- **Navbar halaman pada lebar HP:** tombol hamburger berukuran
  sentuh 44 piksel sejajar logo; menu terbuka bersih di bawahnya
  dengan pemisah dan tautan selebar penuh berarea sentuh wajar,
  berlaku pada pratinjau dan ekspor.

Verifikasi: `cargo test` 19/19 lulus; wasm-pack build berhasil;
`npm run build` berhasil; `dist/` disajikan statis dengan index
dan aset .wasm berstatus 200. Rasa penggunaan pada HP sungguhan
diverifikasi pada tahap rilis berikutnya oleh pemilik proyek.

## Header dashboard HP dirapikan

**13 Desember 2026.** Status: Selesai.

- **Dua baris bersih pada layar sempit:** header dashboard dan
  galeri kini menampilkan logo dan tombol Buat Website Baru pada
  baris pertama, navigasi Dashboard/Galeri Template selebar
  penuh pada baris kedua. Tidak ada elemen berdesakan atau
  meluber; seluruh tombol berukuran sentuh minimum 40 piksel.
- **Kartu pada HP:** padding halaman disesuaikan untuk layar
  sempit dan tombol aksi utama kartu proyek berukuran sentuh
  minimum 40 piksel. Tata letak desktop tidak berubah.

Verifikasi: `npm run build` berhasil; `dist/` disajikan statis
dengan index dan aset .wasm berstatus 200. Mesin tidak berubah
pada batch ini. Rasa penggunaan pada HP sungguhan diverifikasi
pada tahap rilis berikutnya oleh pemilik proyek.

## Header pratinjau template HP dirapikan

**13 Desember 2026.** Status: Selesai.

- **Fokus penuh pada layar sempit:** saat pratinjau template
  terbuka di HP, header aplikasi (logo, tombol Buat Website Baru)
  dan tab Dashboard/Galeri Template disembunyikan sehingga isi
  template mendapat ruang maksimal. Tata letak desktop tidak
  berubah.
- **Satu baris ringkas:** baris pratinjau di HP berisi tombol
  kembali, nama template yang terpotong rapi bila panjang, dan
  pilihan ukuran HP/Desktop. Tombol Pakai Template Ini menempel
  di bawah layar selebar penuh agar selalu terjangkau ibu jari;
  di desktop tombol tetap berada pada baris pratinjau. Ukuran
  pratinjau awal mengikuti lebar layar perangkat.
- **Navigasi tetap bekerja:** tombol kembali dan tombol Esc
  mengembalikan pengguna ke galeri seperti sebelumnya.

Verifikasi: `npm run build` berhasil; `dist/` disajikan statis
dengan index dan aset .wasm berstatus 200. Mesin tidak berubah
pada batch ini. Rasa penggunaan pada HP sungguhan diverifikasi
pada tahap rilis berikutnya oleh pemilik proyek.

## Navbar hasil render selebar penuh

**13 Desember 2026.** Status: Selesai.

- **Penyebab:** latar navbar memakai margin negatif untuk
  menembus padding wadah halaman, tetapi `max-width:100%`
  menahan lebarnya pada kotak konten wadah sehingga tepi kanan
  berhenti 16 piksel sebelum tepi halaman dan menyisakan strip
  kosong, sementara bagian lain selebar penuh.
- **Perbaikan:** batas `max-width` pada navbar dihapus sehingga
  latarnya selebar penuh halaman; logo dan menu tetap sejajar
  kontainer melalui padding samping. Berlaku pada pratinjau
  editor, pratinjau penuh, dan ekspor HTML untuk seluruh tema,
  karena ketiganya keluar dari fungsi render yang sama.
- **Footer:** footer sederhana kini juga selebar penuh seperti
  footer kolom. Bagian berlatar lain (hero, banner, baris)
  diperiksa: sisinya simetris sebagai kartu, tidak ada strip
  kosong satu sisi.

Verifikasi: tes mesin Rust 20/20 lulus, termasuk tes baru yang
membuktikan navbar dan footer selebar penuh pada render dan
ekspor; `wasm-pack build` dan `npm run build` berhasil;
`dist/` disajikan statis dengan index dan aset .wasm berstatus
200. Tampilan pada HP sungguhan diverifikasi pada tahap rilis
berikutnya oleh pemilik proyek.

## Kanvas kosong setinggi penuh satu halaman

**13 Desember 2026.** Status: Selesai.

- **Penyebab:** kanvas editor belum memiliki tampilan khusus
  untuk halaman tanpa blok, sehingga hasil render dokumen kosong
  tampil sebagai strip tipis di atas ruang kosong.
- **Perbaikan:** halaman tanpa blok kini menampilkan satu kanvas
  kosong setinggi penuh area editor (tinggi minimum eksplisit
  setara viewport editor), berbatas putus-putus jelas, dengan
  petunjuk dan tombol "Tambah Blok Pertama" di tengah. Berlaku
  pada HP dan desktop serta seluruh ukuran tampilan kanvas
  (HP/Tablet/Desktop); tampilan kosong pada pratinjau penuh
  diselaraskan tingginya. Setelah blok pertama ditambah, kanvas
  kembali menampilkan hasil render seperti biasa.

Verifikasi: `npm run build` berhasil; `dist/` disajikan statis
dengan index dan aset .wasm berstatus 200. Mesin tidak berubah
pada batch ini. Tampilan pada HP sungguhan diverifikasi pada
tahap rilis berikutnya oleh pemilik proyek.

## Tinggi item mengikuti lebar wadah

**16 Desember 2026.** Status: Selesai.

- **Latar belakang:** audit responsivitas menemukan lebar item
  telah mengikuti lebar wadah, tetapi tinggi sejumlah item masih
  ditetapkan dengan angka tetap sehingga tidak mengikuti lebar
  layar maupun isi.
- **Gambar kartu dan kartu produk:** tinggi tetap 170 piksel
  diganti rasio aspek 4:3 dengan batas maksimum 280 piksel,
  sehingga tinggi gambar mengikuti lebar kartu pada seluruh
  ukuran layar.
- **Judul hero:** ukuran huruf kini dihitung dari lebar wadah
  halaman (satuan container `cqw`), bukan lebar jendela, sehingga
  pratinjau ukuran HP pada editor menampilkan ukuran yang sama
  dengan hasil ekspor pada perangkat HP.
- **Blok gambar:** rasio aspek ditetapkan per ukuran (penuh
  16:9, sedang 4:3, kecil 1:1) dengan batas tinggi maksimum;
  penampung gambar yang gagal dimuat mempertahankan rasio yang
  sama sehingga tata letak tidak bergeser.
- **Banner promo, judul bagian, hero tengah, dan footer kolom:**
  padding, tinggi minimum, ukuran huruf, dan jarak antarkolom
  memakai `clamp()` berbasis lebar wadah; judul bagian
  memperoleh tinggi baris eksplisit.
- **Menu navbar:** batas tinggi menu terbuka diganti dari 400
  piksel menjadi 80% tinggi viewport dengan gulir vertikal,
  sehingga seluruh item menu dapat dijangkau.
- **Kartu dalam baris:** kartu dan banner mengisi tinggi kolom
  melalui flex; tautan kartu ditempatkan pada dasar kartu.
  Margin vertikal kartu pada kolom yang menumpuk di wadah sempit
  dinetralkan agar jarak antarkartu tidak berlipat dengan gap
  baris.
- **Tombol:** tinggi sentuh minimum 44 piksel, teks terpusat,
  dan lebar maksimum 100% wadah, berlaku pula pada tombol hero
  dan banner.
- **Kanvas editor:** padding samping wadah pratinjau dihapus
  sehingga lebar isi bersih pratinjau HP (358 piksel) sama
  dengan lebar isi pada perangkat HP selebar 390 piksel.

Seluruh perubahan gaya berada pada fungsi render mesin yang
sama, sehingga pratinjau editor, pratinjau penuh, dan ekspor
HTML menampilkan hasil yang identik.

Verifikasi: tes mesin Rust 21/21 lulus, termasuk tes regresi
baru yang memastikan nilai tinggi tetap lama tidak kembali pada
render dan ekspor; `wasm-pack build` dan `npm run build`
berhasil. Tampilan pada HP sungguhan diverifikasi pada tahap
rilis berikutnya oleh pemilik proyek.

## Proyek contoh awal dan kartu dashboard

**16 Desember 2026.** Proyek contoh awal yang tampil pada
dashboard pengguna baru (dan yang dipakai fitur atur ulang ke
contoh awal) ditingkatkan setara template galeri: navbar, hero
dua sisi berfoto, bagian keahlian, grid proyek bergambar, banner
kontak, dan footer kolom, memakai foto aset template yang telah
terverifikasi. Proyek yang telah tersimpan pada perangkat
pengguna tidak diubah oleh pembaruan contoh ini.

Kartu proyek pada dashboard memperoleh pratinjau yang lebih
tinggi dengan pudar halus pada dasarnya, efek terangkat saat
kursor diarahkan, pratinjau yang dapat diklik untuk membuka
editor, lencana nama tema, dan keterangan jumlah blok.

Verifikasi: tes mesin Rust 21/21 lulus; `wasm-pack build` dan
`npm run build` berhasil; kelima URL foto contoh awal
terverifikasi merespons 200. Tampilan pada HP sungguhan
diverifikasi pada tahap rilis berikutnya oleh pemilik proyek.

## Contoh awal terang ungu-putih

**16 Desember 2026.** Proyek contoh awal dibuat ulang mengikuti
referensi visual pilihan pemilik proyek: latar putih terang dengan
aksen ungu, tema baru "Ungu Terang", navbar putih, hero dua sisi
berfoto dengan label keahlian, strip layanan ungu, kartu layanan
berdampingan gambar dashboard, grid portofolio bergambar, bagian
tentang dengan statistik faktual (jumlah proyek pilihan, template,
dan layar desain aplikasi), prinsip kerja, banner ajakan bekerja
sama bergradasi ungu, dan footer kolom terang. Fitur atur ulang ke
contoh awal kini menerapkan tema contoh tersebut; proyek yang telah
tersimpan pada perangkat pengguna tetap tidak diubah tanpa tindakan
atur ulang dari pengguna.

Verifikasi: tes mesin Rust dan build aplikasi dijalankan pada
perubahan ini; URL foto contoh awal terverifikasi merespons 200.
Tampilan pada HP sungguhan diverifikasi pada tahap rilis berikutnya
oleh pemilik proyek.

## Section selebar penuh menyatu tema

**16 Desember 2026.** Blok berlatar pada tingkat atas halaman
(hero, teks dan judul section, baris, gambar, tombol, banner)
kini dirender sebagai pita selebar penuh halaman dengan padding
vertikal yang mengikuti lebar wadah, menggantikan bingkai kartu
kecil dengan margin dan sudut membulat yang membuat section
terasa terpisah dari tema halaman. Blok yang sama di dalam kolom
mempertahankan bingkai kartunya. Footer tidak lagi menyisakan
celah latar halaman di atasnya. Contoh awal memperoleh latar
section yang bergantian antara putih dan ungu sangat muda secara
menyambung dari label, judul, sampai isi section, dengan strip
layanan dan banner ajakan ungu penuh.

Verifikasi: tes mesin Rust termasuk tes regresi section selebar
penuh, `wasm-pack build`, dan `npm run build` dijalankan pada
perubahan ini. Tampilan pada HP sungguhan diverifikasi pada tahap
rilis berikutnya oleh pemilik proyek.

## Tema Hijau Sage, Hero wadah, efek kaca, dan template Toko Tanaman

**16 Desember 2026.** Tema baru "Hijau Sage" ditambahkan: hijau
sage lembut dan hijau hutan dengan latar krem terang serta judul
serif. Blok Hero kini berfungsi sebagai wadah fleksibel: latarnya
dapat berupa foto penuh, gradasi, atau warna, dan item seperti
kartu statistik, tombol, kartu kecil, serta teks dapat dimasukkan
ke dalamnya melalui panel pengaturan dan disunting langsung pada
pratinjau. Dokumen Hero lama tanpa item tetap dirender seperti
sebelumnya. Efek Kaca (glassmorphism: permukaan tembus pandang
dengan blur latar dan border tipis) tersedia untuk Kartu, Kartu
Produk, dan Teks, termasuk item di dalam Hero, dengan hasil yang
sama pada pratinjau dan file ekspor. Template baru "Toko Tanaman"
memakai tema ini: navbar, hero foto penuh dengan empat statistik
kaca, keunggulan layanan, kategori, grid delapan kartu produk,
promo bundle, testimoni, banner langganan, kartu artikel, dan
footer kolom hijau hutan; foto template terverifikasi merespons
200. Header editor, pratinjau, galeri, dan dashboard kini membungkus
tombol ke baris berikutnya pada lebar sempit, termasuk saat ponsel
memakai tampilan desktop, sehingga tombol header tidak terpotong
di tepi kanan.

Verifikasi: tes mesin Rust 23/23 lulus termasuk tes Hero wadah dan
efek kaca, `wasm-pack build` dan `npm run build` berhasil.
Tampilan pada HP sungguhan diverifikasi pada tahap rilis
berikutnya oleh pemilik proyek.

## Template Undangan Pernikahan dan penyesuaian ukuran laptop 14 inci

**18 Desember 2026.** Tiga template undangan pernikahan ditambahkan
ke galeri, masing-masing dengan tema berbeda: "Undangan
Pernikahan — Putih Emas" (tema baru Putih Emas), "Undangan
Pernikahan — Hijau Sage" (tema Hijau Sage), dan "Undangan
Pernikahan — Pastel Pink" (tema baru Pastel Pink). Setiap template
memuat navbar, hero foto pasangan dengan nama mempelai, tanggal,
dan tombol Buka Undangan, hitung mundur menuju hari acara, profil
kedua mempelai, jadwal akad dan resepsi dengan tombol peta, galeri
foto, bagian RSVP dan ucapan dengan tombol konfirmasi WhatsApp,
amplop digital, serta penutup. Seluruh nama, tanggal, tempat, dan
nomor pada template merupakan data contoh yang dapat disunting
pengguna. Galeri kini memuat sembilan template.

Blok baru "Hitung Mundur" ditambahkan secara konsisten pada
definisi bersama, editor, dan mesin render: pengguna menetapkan
judul dan tanggal-jam acara pada panel pengaturan, pratinjau
editor memperbarui angka setiap detik, dan file ekspor memuat
skrip yang sama sehingga hitungan berjalan tanpa server. Bagian
RSVP menggunakan tombol WhatsApp; formulir dengan backend berada
di luar cakupan produk saat ini.

Ukuran seluruh template disesuaikan untuk layar laptop 14 inci
(lebar viewport sekitar 1366–1440 piksel): lebar maksimum halaman
dinaikkan dari 960 menjadi 1200 piksel, ukuran huruf hero dan
judul bagian, padding section, tinggi banner, batas tinggi gambar
kartu, serta jarak antarkolom dinaikkan proporsional melalui pola
`clamp()` berbasis lebar wadah yang sama, sehingga tampilan ponsel
tetap responsif. Lebar pratinjau Desktop pada editor disamakan
dengan lebar halaman ekspor (1200 piksel).

Verifikasi: tes mesin Rust 26/26 lulus termasuk tes blok Hitung
Mundur dan regresi ukuran laptop, `wasm-pack build` dan
`npm run build` berhasil, foto template terverifikasi merespons
200. Tampilan pada laptop dan ponsel sungguhan diverifikasi pada
tahap rilis berikutnya oleh pemilik proyek.
