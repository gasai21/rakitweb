# RakitWeb

Website builder drag-and-drop yang berjalan sepenuhnya di browser pengguna,
ditenagai **WebAssembly** (mesin render ditulis dalam Rust).

Susun halaman dari blok siap pakai — navbar, hero dua sisi, teks,
gambar, tombol, kartu proyek, kartu produk, banner promo, baris/kolom,
footer multi-kolom — atur isi dan warnanya, lihat pratinjau langsung
atau mode Pratinjau layar penuh, lalu mengekspornya menjadi **satu
file HTML** yang ringan dan dapat
dibuka di mana saja. Seluruh proses penyuntingan berjalan di browser pengguna:
tanpa server, tanpa akun, dan dapat digunakan secara offline setelah
akses pertama. Proyek tersimpan otomatis di browser, dan hasil ekspor
terunduh ke perangkat pengguna.

> Nama "RakitWeb" merujuk pada proses merakit halaman web dari
> blok-blok siap pakai.

## Status

**Status: Tahap 6 selesai.** Dashboard multi-proyek, galeri sembilan
template profesional (Portofolio Developer, Landing Page Produk,
Profil Bisnis, Blog Pribadi, Toko Organik, Toko Tanaman, dan tiga
template Undangan Pernikahan), editor drag-and-drop tiga panel, blok
halaman kompleks termasuk Hitung Mundur, tema siap pakai (termasuk
Organik Hijau, Hijau Sage, Putih Emas, dan Pastel Pink), mode
Pratinjau layar penuh, autosave di browser, ekspor HTML satu file,
dan efek parallax telah berfungsi; pratinjau dan ekspor dirender
mesin Rust/Wasm yang sama. Demo: https://rakitweb.pages.dev.
Catatan progres ada di [`docs/progress.md`](docs/progress.md).

## Cara menjalankan

Persyaratan: Docker. Rust, wasm-pack, dan Node tidak perlu dipasang
secara terpisah:

```bash
docker compose up
```

Kemudian akses http://localhost:5173

Untuk build image produksi (file statis siap serve):

```bash
docker build -t rakitweb .
docker run --rm -p 8080:80 rakitweb
```

Kemudian akses http://localhost:8080

## Deploy

Demo publik di-hosting di **Cloudflare Pages** dan di-deploy secara
otomatis pada setiap push ke `main` melalui GitHub Actions
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).
Actions yang membangun (Rust + wasm-pack untuk mesin, lalu Node untuk
editor) karena image build bawaan Cloudflare Pages tidak menyediakan
Rust/wasm-pack; hasil build `apps/web/dist` kemudian di-deploy menggunakan
wrangler ke proyek Pages bernama `rakitweb`
([`wrangler.toml`](wrangler.toml)).

Untuk mengaktifkan deploy pada fork atau repositori lain, buat proyek
Pages bernama `rakitweb` di Cloudflare, kemudian pasang dua secrets
pada GitHub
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

Mesin render dan ekspor ditulis dalam Rust dan dikompilasi ke
WebAssembly. Editor mengirim seluruh dokumen halaman (JSON) ke mesin
satu kali per perubahan, dan mesin mengembalikan HTML final. Hasil
yang sama digunakan untuk pratinjau **dan** ekspor, sehingga tampilan
pratinjau identik dengan file hasil unduhan. Penjelasan teknisnya tersedia di
[`docs/architecture.md`](docs/architecture.md).

## Lisensi

[MIT](LICENSE) — Copyright (c) 2026 Gagah Alfiandi Pulungan.
Perangkat lunak ini dapat digunakan, diubah, dan
didistribusikan sesuai ketentuan lisensi tersebut. Kontribusi
terbuka bagi publik.
