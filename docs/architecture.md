# Arsitektur — RakitWeb

## Gambaran besar

```
┌──────────────────────────── Browser pengguna ───────────────────────────┐
│                                                                          │
│  Editor React (apps/web)          Mesin Rust → Wasm (crates/engine)     │
│  ┌──────────────────────┐  JSON   ┌──────────────────────────────────┐  │
│  │ drag-and-drop        │ ──────► │ render(dokumen_json) -> html     │  │
│  │ panel pengaturan     │         │ - susun blok jadi HTML           │  │
│  │ simpan otomatis      │ ◄────── │ - escape teks pengguna           │  │
│  └──────────────────────┘  HTML   │ - tema + efek jadi CSS           │  │
│            │                      └──────────────────────────────────┘  │
│            ▼                                │                            │
│  IndexedDB (proyek lokal)                   ▼                            │
│                              Pratinjau  =  Ekspor (fungsi yang sama)    │
└──────────────────────────────────────────────────────────────────────────┘
```

Tidak ada server penyimpan data di MVP. Hosting demo hanya menyajikan
file statis; semua pekerjaan terjadi di browser pengguna.

## Keputusan teknis paling penting (jujur-jujuran)

Untuk blok sesederhana ini, WebAssembly sebenarnya **bukan** kebutuhan
kecepatan — JavaScript biasa juga sanggup. Jadi Wasm-nya dirancang
supaya benar-benar kerja dan tidak jadi tempelan:

- **Satu panggilan besar, bukan banyak panggilan kecil.** Setiap ada
  perubahan, editor mengirim seluruh dokumen halaman (JSON) ke mesin
  Wasm sekali, dan mesin mengembalikan HTML jadi. Memanggil Wasm per
  blok per gerakan mouse justru membuat lambat karena biaya
  bolak-balik JS ↔ Wasm.
- **Tugas mesin Wasm (Rust):** mengubah susunan blok jadi HTML final,
  meng-escape teks pengguna supaya aman, dan menyisipkan tema
  (warna/font) serta background/efek jadi CSS. Hasil yang sama
  dipakai untuk pratinjau **dan** ekspor — yang dilihat pengguna
  persis yang dia unduh, tidak ada dua jalur render yang bisa beda.
- **Tugas editor (React):** drag-and-drop, panel pengaturan, simpan
  otomatis. Ini bagian yang memang paling enak di JavaScript.

Dengan pembagian ini, klaim "ditenagai WebAssembly" bisa
dipertanggungjawabkan: mesin render dan ekspornya memang Rust → Wasm.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Editor | React + TypeScript + Tailwind CSS, dibangun Vite |
| Mesin | Rust → WebAssembly via `wasm-pack` + `wasm-bindgen` |
| Drag-and-drop | dnd-kit (Tahap 1) |
| Penyimpanan | IndexedDB di browser (MVP); Supabase kalau naik cloud |
| Definisi blok | `packages/shared` (TypeScript) — sumber kebenaran |
| Lingkungan | Docker: Dockerfile multi-stage + docker-compose |
| Hosting demo | Cloudflare Pages (rencana Tahap 4) |

## Struktur folder (monorepo)

```
apps/web/          Editor React + TS + Tailwind (Vite)
  src/wasm/        Hasil wasm-pack (dibangkitkan saat build, di-gitignore)
crates/engine/     Mesin render Rust
  src/lib.rs       Fungsi publik: render(json) -> html, versi_engine()
packages/shared/   Tipe blok & dokumen (TypeScript)
docs/              PRD, arsitektur, desain, progres
Dockerfile         Multi-stage: Rust+wasm-pack → Node build → statis
docker-compose.yml Development satu perintah
```

Kenapa monorepo satu proyek: definisi blok ditulis sekali di
`packages/shared`, dipakai editor dan menjadi acuan mesin Rust,
sehingga keduanya tidak bisa diam-diam berbeda pengertian. Aturan
mainnya ada di `AGENTS.md`.

## Bentuk data

Dokumen halaman adalah satu JSON — inilah yang dikirim ke mesin Wasm.
Nama field memakai Bahasa Indonesia supaya mudah dibaca manusia:

```json
{
  "judul": "Portofolio Xenoo",
  "tema": { "warnaUtama": "#6366F1", "font": "Plus Jakarta Sans" },
  "blok": [
    { "jenis": "hero", "nama": "Gagah Alfiandi Pulungan",
      "peran": "IT Developer", "tombol": "Lihat Proyek",
      "background": { "jenis": "gradasi", "dari": "#6366F1", "ke": "#0284C7" },
      "parallax": { "aktif": true, "kecepatan": "pelan" } },
    { "jenis": "baris", "kolom": [
      { "lebar": 60, "blok": [
        { "jenis": "teks", "isi": "Halo, saya Xenoo…" } ] },
      { "lebar": 40, "blok": [
        { "jenis": "gambar", "sumber": "foto.jpg",
          "efek": { "sudutMelengkung": 16, "bayangan": "lembut" } } ] }
    ] },
    { "jenis": "proyek", "judul": "Catat Pengeluaran",
      "deskripsi": "App pencatat pengeluaran harian" },
    { "jenis": "kontak", "email": "gagahalfiandi3@gmail.com" }
  ]
}
```

Tipe lengkapnya di `packages/shared/src/index.ts`. Mesin Rust membaca
JSON yang sama (serde) dan mengembalikan HTML; teks pengguna selalu
di-escape.

## Docker

Keputusan pemilik proyek (12 Des 2026): setup memakai Docker supaya
kontributor open source tidak perlu memasang Rust, wasm-pack, dan
Node satu-satu — cukup `docker compose up`.

- **Dockerfile multi-stage:** tahap 1 image Rust + wasm-pack
  mengompilasi mesin, tahap 2 image Node membangun editor, tahap
  akhir image kecil (nginx) menyajikan file statis.
- **docker-compose.yml:** development — editor Vite + watch mode,
  modul Wasm dibangun di dalam container.
- Versi Rust, Node, dan wasm-pack **dipatok** di Dockerfile supaya
  lingkungan semua orang sama persis.
