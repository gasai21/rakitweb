# RakitWeb

Website builder drag-and-drop yang jalan sepenuhnya di browser kamu,
ditenagai **WebAssembly** (mesin render-nya ditulis pakai Rust).

Susun halaman dari blok siap pakai — hero, teks, gambar, tombol, kartu
proyek, baris/kolom, footer — atur isi dan warnanya, lihat pratinjau
langsung, lalu ekspor jadi **satu file HTML** yang ringan dan bisa
dibuka di mana saja. Semua proses edit jalan di browser kamu sendiri:
tanpa server, tanpa akun, bisa offline setelah pertama kali dibuka.
Proyekmu tersimpan otomatis di browser, dan hasil ekspor terunduh ke
perangkatmu.

> Nama "RakitWeb": rakit web sendiri, dari blok-blok. 🧱

## Status

**Tahap 4 — MVP lengkap.** Dashboard multi-proyek, galeri template,
editor drag-and-drop tiga panel, tema siap pakai, autosave di browser,
ekspor HTML satu file, dan efek parallax — semuanya sudah jalan,
pratinjau dan ekspor dirender mesin Rust/Wasm yang sama. Catatan
progres ada di [`docs/progress.md`](docs/progress.md).

## Cara menjalankan

Cukup Docker — tidak perlu memasang Rust, wasm-pack, atau Node satu-satu:

```bash
docker compose up
```

Lalu buka http://localhost:5173

Untuk build image produksi (file statis siap serve):

```bash
docker build -t rakitweb .
docker run --rm -p 8080:80 rakitweb
```

Lalu buka http://localhost:8080

## Deploy

Demo publiknya di-hosting di **Cloudflare Pages**, di-deploy otomatis
setiap push ke `main` lewat GitHub Actions
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).
Actions yang membangun (Rust + wasm-pack untuk mesin, lalu Node untuk
editor) karena image build bawaan Cloudflare Pages tidak menyediakan
Rust/wasm-pack; hasil build `apps/web/dist` lalu di-deploy pakai
wrangler ke proyek Pages bernama `rakitweb`
([`wrangler.toml`](wrangler.toml)).

Untuk mengaktifkan deploy di fork/repo sendiri, buat proyek Pages
bernama `rakitweb` di Cloudflare, lalu pasang dua secrets di GitHub
(Settings → Secrets and variables → Actions):
`CLOUDFLARE_API_TOKEN` (token dengan izin Cloudflare Pages: Edit) dan
`CLOUDFLARE_ACCOUNT_ID`.

## Struktur proyek

```
apps/web/          Editor React + TypeScript + Tailwind (Vite)
crates/engine/     Mesin render Rust → WebAssembly (wasm-pack)
packages/shared/   Definisi blok bersama (sumber kebenaran tunggal)
docs/              PRD, arsitektur, desain, progres
```

Dokumentasi lengkap: [`docs/prd.md`](docs/prd.md) ·
[`docs/architecture.md`](docs/architecture.md) ·
[`docs/design.md`](docs/design.md) ·
[`docs/progress.md`](docs/progress.md)

## Kenapa WebAssembly?

Mesin render dan ekspornya memang Rust yang dikompilasi ke
WebAssembly: editor mengirim seluruh dokumen halaman (JSON) ke mesin
sekali per perubahan, mesin mengembalikan HTML jadi. Hasil yang sama
dipakai untuk pratinjau **dan** ekspor — jadi yang kamu lihat persis
yang kamu unduh. Penjelasan jujurnya ada di
[`docs/architecture.md`](docs/architecture.md).

## Lisensi

[MIT](LICENSE) — bebas dipakai, diubah, dan disebarluaskan.
Kontribusi sangat diterima!
