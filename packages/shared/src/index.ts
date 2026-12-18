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
  /**
   * Item di dalam hero (kartu statistik, tombol, kartu kecil, teks):
   * dirender sebagai baris fleksibel di bawah tombol hero, di atas
   * latar hero (foto penuh/gradasi/warna dari `background`).
   * Kosong = hero klasik, dokumen lama tetap jalan.
   */
  isi?: Blok[];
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

/**
 * Hitung mundur menuju tanggal acara (mis. hari pernikahan):
 * judul kecil + empat kotak Hari/Jam/Menit/Detik yang berjalan
 * hidup di pratinjau dan file ekspor.
 */
export interface BlokHitungMundur extends BlokDasar {
  jenis: "hitung-mundur";
  judul?: string;
  /** Tanggal & jam acara format ISO, mis. "2027-02-13T09:00:00+07:00". */
  target: string;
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
  | BlokBaris
  | BlokHitungMundur;

/** Jenis blok sebagai string, untuk panel blok di editor. */
export type JenisBlok = Blok["jenis"];

/** Satu dokumen halaman — inilah JSON yang dikirim ke mesin Wasm. */
export interface Dokumen {
  judul: string;
  tema: Tema;
  blok: Blok[];
}

/** Persentase lebar minimum satu kolom Baris agar tidak hilang. */
export const PERSEN_KOLOM_MINIMUM = 5;

/**
 * Atur lebar satu kolom Baris sebagai persentase jujur 0–100 dari
 * baris. Nilai masukan adalah bobot relatif lama (mis. 1/1/1/1 atau
 * 60/40); hasil selalu berupa persentase yang jumlahnya 100, kolom
 * terpilih tepat sebesar `persenBaru` (dibatasi minimum
 * PERSEN_KOLOM_MINIMUM dan maksimum agar kolom lain tetap terlihat),
 * dan kolom lain menyesuaikan proporsional terhadap porsi sebelumnya.
 */
export function aturLebarKolomPersen(
  lebar: number[],
  indeks: number,
  persenBaru: number,
): number[] {
  const n = lebar.length;
  if (n === 0 || indeks < 0 || indeks >= n) return [...lebar];
  if (n === 1) return [100];
  const min = PERSEN_KOLOM_MINIMUM;
  const target = Math.min(
    100 - min * (n - 1),
    Math.max(min, persenBaru),
  );
  const totalLama = lebar.reduce((t, v) => t + Math.max(0, v), 0) || n;
  const porsiLama = lebar.map((v) => (Math.max(0, v) / totalLama) * 100);
  const sisa = 100 - target;
  const hasil = new Array<number>(n).fill(0);
  hasil[indeks] = target;
  // Water-filling: kolom lain diskalakan proporsional; yang jatuh di
  // bawah minimum dikunci pada minimum, sisanya dibagi ulang.
  let bebas = lebar.map((_, i) => i).filter((i) => i !== indeks);
  let sisaBebas = sisa;
  while (bebas.length > 0) {
    const totalBebas = bebas.reduce((t, i) => t + porsiLama[i], 0);
    const calon = bebas.map((i) =>
      totalBebas > 0
        ? (porsiLama[i] / totalBebas) * sisaBebas
        : sisaBebas / bebas.length,
    );
    const terkunci = bebas.filter((_, j) => calon[j] < min);
    if (terkunci.length === 0) {
      bebas.forEach((i, j) => (hasil[i] = calon[j]));
      break;
    }
    for (const i of terkunci) {
      hasil[i] = min;
      sisaBebas -= min;
    }
    bebas = bebas.filter((i) => !terkunci.includes(i));
  }
  // Bulatkan 1 desimal; koreksi selisih jumlah pada kolom terbesar
  // selain target agar total tepat 100 dan target tidak berubah.
  const bulat = hasil.map((v) => Math.round(v * 10) / 10);
  const selisih = Math.round((100 - bulat.reduce((t, v) => t + v, 0)) * 10) / 10;
  if (selisih !== 0) {
    let terbesar = -1;
    bulat.forEach((v, i) => {
      if (i !== indeks && (terbesar < 0 || v > bulat[terbesar])) terbesar = i;
    });
    if (terbesar >= 0) bulat[terbesar] = Math.round((bulat[terbesar] + selisih) * 10) / 10;
  }
  return bulat;
}
