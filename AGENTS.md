# AGENTS.md — Pedoman Pengembangan RakitWeb

Dokumen ini wajib dibaca oleh AI coding agent dan kontributor sebelum
melakukan perubahan pada repositori ini. Tujuannya adalah menjaga
konsistensi hasil kerja di seluruh kontributor.

## Ringkasan proyek

RakitWeb adalah website builder drag-and-drop di browser, ditenagai
WebAssembly. Editor dibangun dengan React; mesin render dan ekspor dibangun
dengan Rust yang dikompilasi ke WebAssembly.
Kebutuhan produk ada di `docs/prd.md`, arsitektur di
`docs/architecture.md`, acuan desain di `docs/design.md`, status
pengerjaan di `docs/progress.md`. **Keempat dokumen tersebut wajib
dibaca sebelum memulai pekerjaan.**

## Struktur monorepo

```
apps/web/          Editor React + TypeScript + Tailwind (Vite)
crates/engine/     Mesin render Rust → WebAssembly (wasm-pack)
packages/shared/   Definisi blok bersama (sumber kebenaran tunggal)
docs/              PRD, arsitektur, desain, progres
Dockerfile         Build produksi multi-stage (Rust → Node → statis)
docker-compose.yml Development: satu perintah `docker compose up`
```

## Build dan menjalankan aplikasi

- **Development:** `docker compose up` lalu buka http://localhost:5173
- **Produksi:** `docker build -t rakitweb .` lalu
  `docker run --rm -p 8080:80 rakitweb`
- **Tanpa Docker** (apabila Rust, wasm-pack, dan Node telah terpasang):
  1. `wasm-pack build crates/engine --target web --out-dir ../../apps/web/src/wasm`
  2. `cd apps/web && npm install && npm run dev`
- **Tes mesin Rust:** `cargo test` di `crates/engine/`.
- Versi Rust, Node, dan wasm-pack ditetapkan di `Dockerfile`.
  Perubahan versi dilakukan pada Dockerfile dan dicatat di
  `docs/progress.md`.

## Aturan penting

1. **Persetujuan sebelum perubahan besar.** Fitur baru, perubahan
   arsitektur, dan perubahan struktur data blok memerlukan
   persetujuan pemilik proyek sebelum dikerjakan. Perbaikan kecil
   yang terdefinisi jelas (kesalahan ketik, bug terkonfirmasi) dapat
   dikerjakan langsung dan dilaporkan setelahnya.
2. **`packages/shared` adalah sumber kebenaran definisi blok.**
   Definisi blok tidak boleh diubah hanya pada satu sisi. Penambahan
   atau perubahan jenis blok dilakukan dengan mengubah tipe di
   `packages/shared`, kemudian
   sesuaikan editor (`apps/web`) **dan** mesin render
   (`crates/engine`) dalam perubahan yang sama.
3. **Satu jalur render.** HTML pratinjau dan HTML ekspor harus keluar
   dari fungsi mesin yang sama (`render` di `crates/engine`). Render versi
   JavaScript terpisah tidak diperkenankan, karena menimbulkan risiko
   perbedaan hasil yang sulit ditelusuri.
4. **Satu panggilan besar ke Wasm.** Editor mengirim seluruh dokumen
   halaman (JSON) sekali per perubahan; pemanggilan Wasm per blok atau per gerakan mouse tidak
diperkenankan.
5. **Teks pengguna selalu di-escape** di mesin render sebelum masuk
   HTML. Ketentuan ini berlaku tanpa pengecualian.
6. **Data pengguna tersimpan di perangkat pengguna.** MVP tidak
   menggunakan server penyimpanan data: proyek tersimpan di browser
   dan hasil ekspor terunduh sebagai file. Penambahan panggilan
   jaringan untuk data proyek memerlukan persetujuan pemilik proyek.
7. **Bahasa antarmuka: Bahasa Indonesia** yang jelas dan mudah
   dipahami pengguna awam. Kode dan komentar dapat menggunakan
   Bahasa Indonesia atau Inggris, dengan konsistensi dalam satu file.
8. **Akurasi verifikasi.** Status verifikasi dicatat berdasarkan
   pengujian yang telah dijalankan. Pengujian yang belum dijalankan
   dicatat sebagai verifikasi lanjutan terjadwal di
   `docs/progress.md`, beserta tahap pelaksanaannya.

## Konvensi kode

- TypeScript strict di `apps/web` dan `packages/shared`; hindari `any`.
- Rust: `cargo fmt` sebelum selesai; fungsi publik mesin didokumentasikan.
- Nama blok dan field dokumen memakai Bahasa Indonesia sesuai
  `packages/shared` (mis. `jenis`, `judul`, `blok`) sehingga struktur JSON mudah dibaca.
- Commit kecil dan fokus; pesan commit menjelaskan "apa" dan "kenapa".
