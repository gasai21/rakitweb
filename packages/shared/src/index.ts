/**
 * Definisi blok & dokumen RakitWeb — SUMBER KEBENARAN TUNGGAL.
 *
 * Tipe di file ini dipakai editor (apps/web) dan menjadi acuan mesin
 * render Rust (crates/engine) yang membaca JSON yang sama lewat serde.
 * Kalau menambah/mengubah jenis blok: ubah di sini, lalu sesuaikan
 * editor DAN mesin dalam perubahan yang sama (lihat AGENTS.md).
 *
 * Nama field memakai Bahasa Indonesia supaya JSON dokumen mudah
 * dibaca manusia.
 */

/**
 * Tema halaman: palet warna + font. Ikut terkirim di JSON dokumen;
 * mesin menerapkannya sebagai variabel CSS (--rakitweb-utama,
 * --rakitweb-latar, --rakitweb-teks, --rakitweb-aksen) supaya
 * pratinjau dan ekspor konsisten. Field selain warnaUtama/font
 * opsional — dokumen lama tanpa field itu memakai bawaan mesin.
 */
export interface Tema {
  warnaUtama: string;
  font: string;
  warnaLatar?: string;
  warnaTeks?: string;
  warnaAksen?: string;
}

/** Background sebuah blok/baris (dipilih dari panel, jadi CSS di mesin). */
export type Background =
  | { jenis: "warna"; warna: string }
  | { jenis: "gradasi"; dari: string; ke: string }
  | { jenis: "gambar"; sumber: string; lapisan?: "gelap" | "terang" };

/** Efek visual sebuah blok. */
export interface Efek {
  sudutMelengkung?: number;
  bayangan?: "tidak" | "lembut" | "tegas";
  animasiScroll?: "tidak" | "fade-in" | "geser-naik";
  hover?: "tidak" | "membesar" | "terangkat";
  kacaBuram?: boolean;
}

/** Pengaturan parallax untuk blok ber-background gambar. */
export interface Parallax {
  aktif: boolean;
  kecepatan: "pelan" | "sedang" | "cepat";
}

/** Sifat bersama semua blok. */
interface BlokDasar {
  background?: Background;
  efek?: Efek;
  parallax?: Parallax;
}

export interface BlokHero extends BlokDasar {
  jenis: "hero";
  nama: string;
  peran?: string;
  tombol?: string;
}

export interface BlokTeks extends BlokDasar {
  jenis: "teks";
  isi: string;
}

export interface BlokGambar extends BlokDasar {
  jenis: "gambar";
  sumber: string;
  keterangan?: string;
}

export interface BlokTombol extends BlokDasar {
  jenis: "tombol";
  teks: string;
  tautan?: string;
}

export interface BlokProyek extends BlokDasar {
  jenis: "proyek";
  judul: string;
  deskripsi?: string;
  tautan?: string;
}

export interface BlokSkill extends BlokDasar {
  jenis: "skill";
  nama: string;
  tingkat?: number; // 0–100
}

export interface BlokKontak extends BlokDasar {
  jenis: "kontak";
  email?: string;
  telepon?: string;
}

export interface BlokFooter extends BlokDasar {
  jenis: "footer";
  teks: string;
}

/** Satu kolom di dalam baris; lebar relatif (mis. 60 untuk 60:40). */
export interface Kolom {
  lebar: number;
  blok: Blok[];
}

/** Baris berisi 2–4 kolom; di HP kolom menumpuk ke bawah. */
export interface BlokBaris extends BlokDasar {
  jenis: "baris";
  kolom: Kolom[];
}

/** Semua jenis blok yang dikenal RakitWeb. */
export type Blok =
  | BlokHero
  | BlokTeks
  | BlokGambar
  | BlokTombol
  | BlokProyek
  | BlokSkill
  | BlokKontak
  | BlokFooter
  | BlokBaris;

/** Jenis blok sebagai string, untuk panel blok di editor. */
export type JenisBlok = Blok["jenis"];

/** Satu dokumen halaman — inilah JSON yang dikirim ke mesin Wasm. */
export interface Dokumen {
  judul: string;
  tema: Tema;
  blok: Blok[];
}
