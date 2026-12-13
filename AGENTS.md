# AGENTS.md — aturan buat AI yang ngoding di repo RakitWeb

File ini dibaca AI coding agent (dan manusia) sebelum mengubah apa pun
di repo ini. Tujuannya: hasil kerja konsisten, siapa pun (atau AI apa
pun) yang mengerjakan.

## Proyek ini apa

RakitWeb adalah website builder drag-and-drop di browser, ditenagai
WebAssembly. Editor-nya React, mesin render/ekspornya Rust → Wasm.
Kebutuhan produk ada di `docs/prd.md`, arsitektur di
`docs/architecture.md`, acuan desain di `docs/design.md`, status
pengerjaan di `docs/progress.md`. **Baca keempatnya sebelum mulai.**

## Struktur monorepo

```
apps/web/          Editor React + TypeScript + Tailwind (Vite)
crates/engine/     Mesin render Rust → WebAssembly (wasm-pack)
packages/shared/   Definisi blok bersama (sumber kebenaran tunggal)
docs/              PRD, arsitektur, desain, progres
Dockerfile         Build produksi multi-stage (Rust → Node → statis)
docker-compose.yml Development: satu perintah `docker compose up`
```

## Cara build & jalan

- **Development:** `docker compose up` lalu buka http://localhost:5173
- **Produksi:** `docker build -t rakitweb .` lalu
  `docker run --rm -p 8080:80 rakitweb`
- **Tanpa Docker** (kalau Rust + wasm-pack + Node sudah terpasang):
  1. `wasm-pack build crates/engine --target web --out-dir ../../apps/web/src/wasm`
  2. `cd apps/web && npm install && npm run dev`
- **Tes mesin Rust:** `cargo test` di `crates/engine/`.
- Versi Rust, Node, dan wasm-pack dipatok di `Dockerfile`. Kalau
  menaikkan versi, ubah di Dockerfile dan catat di `docs/progress.md`.

## Aturan penting

1. **Diskusi dulu sebelum perubahan besar.** Fitur baru, perubahan
   arsitektur, atau perubahan bentuk data blok harus disepakati dengan
   pemilik proyek sebelum dikerjakan. Perbaikan kecil yang jelas
   (typo, bug nyata) boleh langsung, tapi tetap laporkan.
2. **`packages/shared` adalah sumber kebenaran definisi blok.**
   Jangan mengubah definisi blok di satu sisi saja. Kalau menambah
   atau mengubah jenis blok: ubah tipe di `packages/shared`, lalu
   sesuaikan editor (`apps/web`) **dan** mesin render
   (`crates/engine`) dalam perubahan yang sama.
3. **Satu jalur render.** HTML pratinjau dan HTML ekspor harus keluar
   dari fungsi mesin yang sama (`render` di `crates/engine`). Jangan
   membuat render versi JavaScript "sementara" — itu sumber perbedaan
   hasil yang sulit dilacak.
4. **Satu panggilan besar ke Wasm.** Editor mengirim seluruh dokumen
   halaman (JSON) sekali per perubahan; jangan memanggil Wasm per
   blok atau per gerakan mouse.
5. **Teks pengguna selalu di-escape** di mesin render sebelum masuk
   HTML. Tidak ada pengecualian.
6. **Data pengguna tinggal di perangkat pengguna.** MVP tidak punya
   server penyimpan data: proyek di IndexedDB browser, ekspor
   terunduh sebagai file. Jangan menambah panggilan jaringan untuk
   data proyek tanpa persetujuan.
7. **Bahasa antarmuka: Bahasa Indonesia** yang santai dan mudah
   dipahami orang awam. Kode dan komentar boleh Indonesia atau
   Inggris, yang penting konsisten dalam satu file.
8. **Jujur soal verifikasi.** Jangan mengklaim sesuatu jalan kalau
   belum benar-benar dijalankan/dites. Catat hasil verifikasi apa
   adanya di `docs/progress.md`.

## Konvensi kode

- TypeScript strict di `apps/web` dan `packages/shared`; hindari `any`.
- Rust: `cargo fmt` sebelum selesai; fungsi publik mesin didokumentasikan.
- Nama blok dan field dokumen memakai Bahasa Indonesia sesuai
  `packages/shared` (mis. `jenis`, `judul`, `blok`) supaya JSON-nya
  mudah dibaca manusia.
- Commit kecil dan fokus; pesan commit menjelaskan "apa" dan "kenapa".
