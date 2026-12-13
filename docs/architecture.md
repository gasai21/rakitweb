# Arsitektur — RakitWeb

## Gambaran umum

```
┌──────────────────────────── Browser pengguna ───────────────────────────┐
│                                                                          │
│  Editor React (apps/web)          Mesin Rust → Wasm (crates/engine)     │
│  ┌──────────────────────┐  JSON   ┌──────────────────────────────────┐  │
│  │ drag-and-drop        │ ──────► │ render(dokumen_json) -> html     │  │
│  │ panel pengaturan     │         │ - susun blok menjadi HTML           │  │
│  │ simpan otomatis      │ ◄────── │ - escape teks pengguna           │  │
│  └──────────────────────┘  HTML   │ - tema dan efek menjadi CSS           │  │
│            │                      └──────────────────────────────────┘  │
│            ▼                                │                            │
│  IndexedDB (proyek lokal)                   ▼                            │
│                              Pratinjau  =  Ekspor (fungsi yang sama)    │
└──────────────────────────────────────────────────────────────────────────┘
```

MVP tidak menggunakan server penyimpanan data. Hosting demo hanya
menyajikan file statis; seluruh pemrosesan berlangsung di browser
pengguna.

## Keputusan teknis utama

Untuk blok dengan kompleksitas saat ini, WebAssembly **bukan**
kebutuhan kecepatan, karena JavaScript dapat menangani beban tersebut.
Oleh karena itu, WebAssembly dirancang untuk memegang tanggung jawab
inti sistem, bukan sebagai komponen tambahan:

- **Satu panggilan besar, bukan banyak panggilan kecil.** Pada setiap perubahan, editor mengirim seluruh dokumen halaman
  (JSON) ke mesin WebAssembly satu kali, dan mesin mengembalikan HTML
  final. Pemanggilan WebAssembly per blok atau per gerakan mouse
  menimbulkan overhead komunikasi JavaScript–WebAssembly.
- **Tugas mesin Wasm (Rust):** mengubah susunan blok menjadi HTML final,
  melakukan escaping pada teks pengguna, serta menerjemahkan tema
  (warna dan font) dan background/efek menjadi CSS. Hasil yang sama
  digunakan untuk pratinjau **dan** ekspor, sehingga tidak terdapat
  dua jalur render yang berpotensi menghasilkan keluaran berbeda.
- **Tugas editor (React):** drag-and-drop, panel pengaturan, dan
  penyimpanan otomatis — fungsi yang sesuai untuk JavaScript.

Pembagian tanggung jawab ini mendasari pernyataan "ditenagai
WebAssembly": mesin render dan ekspor dibangun dengan Rust yang
dikompilasi ke WebAssembly.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Editor | React + TypeScript + Tailwind CSS, dibangun Vite |
| Mesin | Rust → WebAssembly via `wasm-pack` + `wasm-bindgen` |
| Drag-and-drop | dnd-kit |
| Penyimpanan | Penyimpanan lokal browser (MVP); Supabase untuk opsi cloud |
| Definisi blok | `packages/shared` (TypeScript) — sumber kebenaran |
| Lingkungan | Docker: Dockerfile multi-stage + docker-compose |
| Hosting demo | Cloudflare Pages |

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

Alasan penggunaan monorepo: definisi blok ditulis satu kali di
`packages/shared`, digunakan oleh editor, dan menjadi acuan mesin
Rust, sehingga kedua sisi memiliki definisi yang konsisten. Ketentuan
pengembangannya tercantum di `AGENTS.md`.

## Bentuk data

Dokumen halaman direpresentasikan sebagai satu objek JSON yang
dikirim ke mesin WebAssembly. Nama field menggunakan Bahasa
Indonesia agar mudah dibaca:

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

Keputusan pemilik proyek (12 Desember 2026): lingkungan pengembangan
menggunakan Docker agar kontributor open source tidak perlu memasang
Rust, wasm-pack, dan Node secara terpisah. Aplikasi dijalankan dengan
`docker compose up`.

- **Dockerfile multi-stage:** tahap 1 image Rust + wasm-pack
  mengompilasi mesin, tahap 2 image Node membangun editor, tahap
  akhir image kecil (nginx) menyajikan file statis.
- **docker-compose.yml:** development — editor Vite + watch mode,
  modul Wasm dibangun di dalam container.
- Versi Rust, Node, dan wasm-pack **ditetapkan** di Dockerfile untuk
  memastikan keseragaman lingkungan pengembangan.
