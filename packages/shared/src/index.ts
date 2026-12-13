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
  /** Font display untuk judul (mis. serif); kosong = ikut font isi. */
  fontJudul?: string;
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
  /** Label tambahan di daftar susunan editor (mis. "Salinan"); tidak dirender. */
  labelEditor?: string;
  background?: Background;
  efek?: Efek;
  parallax?: Parallax;
}

export interface BlokHero extends BlokDasar {
  jenis: "hero";
  nama: string;
  peran?: string;
  tombol?: string;
  /** Label kecil di atas judul (mis. "100% Organik"). */
  label?: string;
  /** URL gambar kanan; terisi = varian dua sisi (teks kiri, foto kanan). */
  gambar?: string;
}

/** Bilah navigasi atas: logo teks + daftar menu. */
export interface BlokNavbar extends BlokDasar {
  jenis: "navbar";
  logo: string;
  menu: string[];
}

export interface BlokTeks extends BlokDasar {
  jenis: "teks";
  isi: string;
  /** "judul" = judul bagian besar di tengah (font display tema). */
  gaya?: "biasa" | "judul";
}

export interface BlokGambar extends BlokDasar {
  jenis: "gambar";
  sumber: string;
  keterangan?: string;
  /** Lebar tampil gambar; kosong = penuh selebar wadah. */
  ukuran?: "penuh" | "sedang" | "kecil";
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
  /** URL gambar kartu (opsional); tampil di bagian atas kartu. */
  gambar?: string;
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

/** Kartu produk: foto, nama, harga (untuk grid toko). */
export interface BlokProduk extends BlokDasar {
  jenis: "produk";
  gambar?: string;
  nama: string;
  harga: string;
  tautan?: string;
}

/** Banner promo: gambar latar + judul + teks + tombol. */
export interface BlokBanner extends BlokDasar {
  jenis: "banner";
  gambar?: string;
  judul: string;
  teks?: string;
  tombol?: string;
  tautan?: string;
}

/** Satu kolom footer: judul + baris isi/tautan. */
export interface KolomFooter {
  judul: string;
  isi: string[];
}

/** Footer multi-kolom (mis. Tentang, Tautan, Ikuti Kami). */
export interface BlokFooterKolom extends BlokDasar {
  jenis: "footer-kolom";
  kolom: KolomFooter[];
  teksBawah?: string;
}

/** Satu kolom di dalam baris; lebar relatif (mis. 60 untuk 60:40). */
export interface Kolom {
  lebar: number;
  blok: Blok[];
}

/** Baris berisi 1–6 kolom berdampingan; pada wadah sempit kolom menumpuk ke bawah. */
export interface BlokBaris extends BlokDasar {
  jenis: "baris";
  kolom: Kolom[];
}

/** Semua jenis blok yang dikenal RakitWeb. */
export type Blok =
  | BlokHero
  | BlokNavbar
  | BlokTeks
  | BlokGambar
  | BlokTombol
  | BlokProyek
  | BlokProduk
  | BlokBanner
  | BlokSkill
  | BlokKontak
  | BlokFooter
  | BlokFooterKolom
  | BlokBaris;

/** Jenis blok sebagai string, untuk panel blok di editor. */
export type JenisBlok = Blok["jenis"];

/** Satu dokumen halaman — inilah JSON yang dikirim ke mesin Wasm. */
export interface Dokumen {
  judul: string;
  tema: Tema;
  blok: Blok[];
}
