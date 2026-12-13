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
dasar + pratinjau dari mesin Wasm.

## Tahap berikutnya (rencana)

- **Tahap 1** — editor + blok dasar + baris/kolom + pratinjau.
- **Tahap 2** — tema siap pakai, simpan otomatis (IndexedDB),
  dashboard proyek.
- **Tahap 3** — ekspor HTML satu file, template Portofolio
  Developer, poles termasuk parallax.
- **Tahap 4** — publish demo ke Cloudflare Pages + dokumentasi.
