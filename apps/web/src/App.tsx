import { useEffect, useMemo, useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import init, { ekspor, render } from "./wasm/rakitweb_engine.js";
import { aturLebarKolomPersen, PERSEN_KOLOM_MINIMUM } from "@rakitweb/shared";
import type {
  Background,
  Blok,
  Dokumen,
  Parallax,
  Tema,
} from "@rakitweb/shared";

/**
 * RakitWeb — Tahap 6: peningkatan kualitas seluruh template galeri
 * setara Toko Organik (susunan halaman profesional yang kompleks),
 * termasuk gambar pada kartu proyek/artikel.
 *
 * Tahap 5: blok halaman kompleks (navbar, gambar, kartu
 * produk, banner promo, footer multi-kolom, hero dua sisi), tema
 * Organik Hijau, template Toko Organik, dan mode Pratinjau penuh.
 *
 * Tahap 4: dashboard multi-proyek, galeri template, tema.
 *
 * Tiga tampilan dalam satu aplikasi (tanpa router eksternal):
 * dashboard (grid proyek), galeri template, dan editor tiga panel.
 * Proyek tersimpan di localStorage perangkat pengguna (daftar proyek
 * + isi blok + tema tiap proyek); autosave editor per proyek.
 * Tema ikut terkirim di JSON dokumen dan diterapkan mesin sebagai
 * variabel CSS, jadi pratinjau dan ekspor konsisten.
 *
 * Editor RakitWeb — Tahap 3.
 *
 * Tiga panel sesuai desain: blok di kiri, kanvas pratinjau di tengah,
 * pengaturan di kanan. Pratinjau SELALU hasil mesin Rust/Wasm
 * (render() dari crates/engine) — tidak ada render versi React,
 * supaya yang dilihat = yang diekspor (lihat AGENTS.md).
 *
 * Tahap 2: drag-and-drop beneran pakai dnd-kit + autosave
 * localStorage.
 *
 * Tahap 3: tombol Ekspor HTML hidup — satu file .html mandiri dari
 * ekspor() mesin yang sama (CSS + script parallax tertanam, tanpa
 * CDN), dan parallax benar-benar bergerak di pratinjau (logika yang
 * sama dengan script tertanam di file ekspor).
 *
 * Status: penyimpanan masih localStorage (migrasi ke IndexedDB
 * dijadwalkan pada tahap berikutnya); penyuntingan blok bersarang
 * di kolom dijadwalkan pada tahap berikutnya.
 */

/** Blok di editor membawa id lokal; id tidak ikut dikirim ke mesin. */
interface BlokEditor {
  id: number;
  blok: Blok;
}

type UkuranPratinjau = "hp" | "tablet" | "desktop";

const LEBAR_PRATINJAU: Record<UkuranPratinjau, string> = {
  hp: "390px",
  tablet: "768px",
  desktop: "1200px",
};

let idBerikutnya = 100;
function buatId(): number {
  idBerikutnya += 1;
  return idBerikutnya;
}

function bungkus(blok: Blok): BlokEditor {
  return { id: buatId(), blok };
}

/** Halaman contoh awal (proyek default dashboard untuk pengguna
 * baru dan atur ulang): portofolio terang ungu-putih mengikuti
 * referensi pilihan pemilik proyek — navbar putih, hero dua sisi
 * berfoto dengan label keahlian, strip layanan ungu, kartu layanan
 * berdampingan gambar dashboard, grid portofolio bergambar, bagian
 * tentang dengan statistik faktual, prinsip kerja, banner CTA
 * ungu, dan footer kolom terang. Foto memakai aset template yang
 * sudah terverifikasi. Proyek tersimpan pengguna lama tidak
 * ditimpa oleh contoh ini. */
const BLOK_AWAL: BlokEditor[] = [
  bungkus({
    jenis: "navbar",
    logo: "◆ Xenoo",
    menu: ["Beranda", "Layanan", "Portofolio", "Tentang", "Kontak"],
    background: { jenis: "warna", warna: "#FFFFFF" },
  }),
  bungkus({
    jenis: "hero",
    label: "✦ Selamat datang di portofolio saya",
    nama: "Saya Gagah Alfiandi Pulungan, IT Developer",
    peran:
      "Saya membangun aplikasi web, mobile, dan dashboard yang modern, cepat, dan membantu usaha bertumbuh. Halaman ini sendiri disusun dari blok RakitWeb dan dirender mesin Rust WebAssembly.",
    tombol: "Lihat Portofolio →",
    gambar: foto("photo-1498050108023-c5249f4df085", 1200),
    background: { jenis: "gradasi", dari: "#F5F0FF", ke: "#FFFFFF" },
  }),
  bungkus({
    jenis: "teks",
    isi: "✦  Pengembangan Web   ✦  Aplikasi Mobile   ✦  Dashboard   ✦  API & Basis Data",
    gaya: "judul",
    background: { jenis: "warna", warna: "#7C3AED" },
  }),
  bungkus({ jenis: "teks", isi: "— Layanan Saya —", background: { jenis: "warna", warna: "#FAF7FF" } }),
  bungkus({
    jenis: "teks",
    isi: "Solusi untuk Kebutuhan Digital Anda",
    gaya: "judul",
    background: { jenis: "warna", warna: "#FAF7FF" },
  }),
  bungkus({
    jenis: "baris",
    background: { jenis: "warna", warna: "#FAF7FF" },
    kolom: [
      {
        lebar: 52,
        blok: [
          { jenis: "proyek", judul: "Pengembangan Web", deskripsi: "Antarmuka React dan TypeScript yang cepat, responsif, dan rapi di semua layar." },
          { jenis: "proyek", judul: "Aplikasi Mobile", deskripsi: "Aplikasi Android dan iOS dari satu basis kode dengan pengalaman yang konsisten." },
          { jenis: "proyek", judul: "Dashboard & Produk Digital", deskripsi: "Dashboard operasional dan produk digital yang mudah dipahami penggunanya." },
          { jenis: "proyek", judul: "API & Basis Data", deskripsi: "API yang aman dan terdokumentasi, dengan basis data yang tertata rapi." },
        ],
      },
      {
        lebar: 48,
        blok: [
          {
            jenis: "gambar",
            sumber: foto("photo-1551288049-bebda4e38f71", 1200),
            keterangan: "Dashboard analitik sebagai contoh hasil kerja",
            ukuran: "penuh",
          },
          {
            jenis: "teks",
            isi: "Setiap proyek dikerjakan dengan fokus pada kejelasan, kecepatan, dan kemudahan pengembangan berikutnya.",
          },
        ],
      },
    ],
  }),
  bungkus({ jenis: "teks", isi: "— Portofolio Saya —", background: { jenis: "warna", warna: "#FFFFFF" } }),
  bungkus({
    jenis: "teks",
    isi: "Proyek Terbaru yang Sudah Live",
    gaya: "judul",
    background: { jenis: "warna", warna: "#FFFFFF" },
  }),
  bungkus({
    jenis: "baris",
    background: { jenis: "warna", warna: "#FFFFFF" },
    kolom: [
      { lebar: 1, blok: [{ jenis: "proyek", judul: "RakitWeb", deskripsi: "Website builder drag-and-drop di browser, ditenagai WebAssembly — proyek yang sedang Anda gunakan ini.", gambar: foto("photo-1460925895917-afdab827c52f"), tautan: "https://rakitweb.pages.dev" }] },
      { lebar: 1, blok: [{ jenis: "proyek", judul: "Catat Pengeluaran", deskripsi: "Aplikasi pencatat pengeluaran harian dengan desain tujuh layar yang sederhana dan jelas.", gambar: foto("photo-1551650975-87deedd944c3"), tautan: "#" }] },
      { lebar: 1, blok: [{ jenis: "proyek", judul: "Pengingat Obat & Vitamin", deskripsi: "Pengingat jadwal minum obat dengan alarm berdering agar tidak terlewat.", gambar: foto("photo-1522542550221-31fd19575a2d"), tautan: "#" }] },
    ],
  }),
  bungkus({ jenis: "teks", isi: "— Tentang Saya —", background: { jenis: "warna", warna: "#F5F0FF" } }),
  bungkus({
    jenis: "teks",
    isi: "Siapa di Balik Karya Ini?",
    gaya: "judul",
    background: { jenis: "warna", warna: "#F5F0FF" },
  }),
  bungkus({
    jenis: "baris",
    background: { jenis: "warna", warna: "#F5F0FF" },
    kolom: [
      {
        lebar: 45,
        blok: [
          {
            jenis: "gambar",
            sumber: foto("photo-1521737604893-d14cc237f11d", 1200),
            keterangan: "Suasana kerja kolaboratif dalam pengembangan produk",
            ukuran: "penuh",
          },
        ],
      },
      {
        lebar: 55,
        blok: [
          {
            jenis: "teks",
            isi: "Saya Gagah Alfiandi Pulungan (Xenoo), IT Developer berbasis di Indonesia. Saya senang mengubah ide menjadi produk yang benar-benar bisa dipakai: mulai dari website builder di browser, aplikasi pencatat pengeluaran, sampai pengingat obat dengan alarm.",
          },
          {
            jenis: "baris",
            kolom: [
              { lebar: 1, blok: [{ jenis: "proyek", judul: "3", deskripsi: "Proyek pilihan pada halaman ini" }] },
              { lebar: 1, blok: [{ jenis: "proyek", judul: "5", deskripsi: "Template profesional di RakitWeb" }] },
              { lebar: 1, blok: [{ jenis: "proyek", judul: "7", deskripsi: "Layar desain aplikasi Catat Pengeluaran" }] },
            ],
          },
        ],
      },
    ],
  }),
  bungkus({ jenis: "teks", isi: "— Prinsip Kerja —", background: { jenis: "warna", warna: "#FFFFFF" } }),
  bungkus({
    jenis: "teks",
    isi: "Cara Saya Bekerja",
    gaya: "judul",
    background: { jenis: "warna", warna: "#FFFFFF" },
  }),
  bungkus({
    jenis: "baris",
    background: { jenis: "warna", warna: "#FFFFFF" },
    kolom: [
      { lebar: 1, blok: [{ jenis: "proyek", judul: "Rapi & Jelas", deskripsi: "Struktur kode dan tampilan disusun agar mudah dibaca, dirawat, dan dikembangkan." }] },
      { lebar: 1, blok: [{ jenis: "proyek", judul: "Terukur", deskripsi: "Keputusan teknis diambil berdasarkan kebutuhan nyata dan hasil pengujian, bukan tebakan." }] },
      { lebar: 1, blok: [{ jenis: "proyek", judul: "Fokus Pengguna", deskripsi: "Produk diuji dari sudut pandang pengguna pertama kali, termasuk pada layar ponsel." }] },
    ],
  }),
  bungkus({
    jenis: "banner",
    judul: "Mari Bekerja Sama",
    teks: "Punya ide atau proyek yang ingin dibangun? Ceritakan kebutuhan Anda, saya bantu wujudkan menjadi produk yang siap digunakan.",
    tombol: "Hubungi Saya →",
    tautan: "mailto:gagahalfiandi3@gmail.com",
    background: { jenis: "gradasi", dari: "#7C3AED", ke: "#9333EA" },
  }),
  bungkus({
    jenis: "footer-kolom",
    kolom: [
      { judul: "◆ Xenoo", isi: ["IT Developer yang membangun produk web dan mobile yang cepat, rapi, dan mudah dikembangkan."] },
      { judul: "Tautan Cepat", isi: ["Beranda", "Layanan", "Portofolio", "Tentang", "Kontak"] },
      { judul: "Layanan", isi: ["Pengembangan Web", "Aplikasi Mobile", "Dashboard", "API & Basis Data"] },
      { judul: "Kontak", isi: ["gagahalfiandi3@gmail.com", "Indonesia", "GitHub · LinkedIn"] },
    ],
    teksBawah: "© 2026 Gagah Alfiandi Pulungan — dibuat dengan RakitWeb",
    background: { jenis: "warna", warna: "#FAF7FF" },
  }),
];

/** Blok baru bawaan saat ditambah dari panel kiri. */
function blokBaru(jenis: Blok["jenis"]): Blok {
  switch (jenis) {
    case "hero":
      return {
        jenis: "hero",
        nama: "Judul Utama Halaman",
        peran: "Deskripsi singkat yang menjelaskan halaman ini kepada pengunjung.",
        tombol: "Mulai Sekarang",
        background: { jenis: "gradasi", dari: "#6366F1", ke: "#0284C7" },
      };
    case "teks":
      return { jenis: "teks", isi: "Tulis teks di sini…" };
    case "tombol":
      return { jenis: "tombol", teks: "Klik Saya", tautan: "#" };
    case "baris":
      return {
        jenis: "baris",
        kolom: [
          { lebar: 50, blok: [{ jenis: "teks", isi: "Kolom kiri…" }] },
          { lebar: 50, blok: [{ jenis: "teks", isi: "Kolom kanan…" }] },
        ],
      };
    case "proyek":
      return {
        jenis: "proyek",
        judul: "Judul Kartu",
        deskripsi: "Deskripsi singkat kartu ini.",
      };
    case "navbar":
      return {
        jenis: "navbar",
        logo: "Logo Kamu",
        menu: ["Beranda", "Produk", "Tentang", "Kontak"],
      };
    case "gambar":
      return {
        jenis: "gambar",
        sumber:
          "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80",
        keterangan: "Keterangan gambar",
      };
    case "produk":
      return {
        jenis: "produk",
        gambar:
          "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=800&q=80",
        nama: "Nama Produk",
        harga: "Rp50.000",
      };
    case "banner":
      return {
        jenis: "banner",
        gambar:
          "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80",
        judul: "Judul Promo",
        teks: "Keterangan singkat promo ini.",
        tombol: "Lihat Promo",
        tautan: "#",
      };
    case "hitung-mundur":
      return {
        jenis: "hitung-mundur",
        judul: "Menghitung Hari",
        target: "2027-02-13T09:00:00+07:00",
      };
    case "footer":
      return { jenis: "footer", teks: "© 2026 Nama Kamu" };
    case "footer-kolom":
      return {
        jenis: "footer-kolom",
        kolom: [
          { judul: "Tentang Kami", isi: ["Cerita singkat usaha kamu."] },
          { judul: "Tautan Cepat", isi: ["Beranda", "Produk", "Kontak"] },
          { judul: "Ikuti Kami", isi: ["Instagram", "WhatsApp"] },
        ],
        teksBawah: "© 2026 Nama Kamu — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#1E4634" },
      };
    default:
      return { jenis: "teks", isi: "Tulis teks di sini…" };
  }
}

/* ── Tema halaman ───────────────────────────────────────────────────
 * Pilihan tema per proyek. Tema terkirim di JSON dokumen; mesin
 * menerapkannya sebagai variabel CSS (--rakitweb-*) di pratinjau
 * dan warna latar/teks/font yang sama di file ekspor. */

interface PilihanTema {
  id: string;
  nama: string;
  tema: Tema;
}

const DAFTAR_TEMA: PilihanTema[] = [
  {
    id: "indigo",
    nama: "Indigo Modern",
    tema: {
      warnaUtama: "#6366F1",
      warnaLatar: "#EEF2FF",
      warnaTeks: "#111827",
      warnaAksen: "#F59E0B",
      font: "Plus Jakarta Sans",
    },
  },
  {
    id: "ungu",
    nama: "Ungu Terang",
    tema: {
      warnaUtama: "#7C3AED",
      warnaLatar: "#FFFFFF",
      warnaTeks: "#1F1633",
      warnaAksen: "#F59E0B",
      font: "Plus Jakarta Sans",
    },
  },
  {
    id: "hijau",
    nama: "Hijau Segar",
    tema: {
      warnaUtama: "#059669",
      warnaLatar: "#ECFDF5",
      warnaTeks: "#064E3B",
      warnaAksen: "#F59E0B",
      font: "Plus Jakarta Sans",
    },
  },
  {
    id: "krem",
    nama: "Hangat Krem",
    tema: {
      warnaUtama: "#B45309",
      warnaLatar: "#FFFBEB",
      warnaTeks: "#292524",
      warnaAksen: "#EA580C",
      font: "Georgia",
    },
  },
  {
    id: "organik",
    nama: "Organik Hijau",
    tema: {
      warnaUtama: "#2E6B34",
      warnaLatar: "#F7FAF3",
      warnaTeks: "#1F2D1F",
      warnaAksen: "#8BC34A",
      font: "Plus Jakarta Sans",
      fontJudul: "Georgia",
    },
  },
  {
    id: "sage",
    nama: "Hijau Sage",
    tema: {
      warnaUtama: "#3E7C4F",
      warnaLatar: "#FBFAF5",
      warnaTeks: "#22392A",
      warnaAksen: "#8FB996",
      font: "Plus Jakarta Sans",
      fontJudul: "Georgia",
    },
  },
  {
    id: "emas",
    nama: "Putih Emas",
    tema: {
      warnaUtama: "#B8860B",
      warnaLatar: "#FFFCF5",
      warnaTeks: "#3E3428",
      warnaAksen: "#E5C877",
      font: "Plus Jakarta Sans",
      fontJudul: "Georgia",
    },
  },
  {
    id: "pink",
    nama: "Pastel Pink",
    tema: {
      warnaUtama: "#D96C85",
      warnaLatar: "#FFF7F9",
      warnaTeks: "#4A2B33",
      warnaAksen: "#F4B8C6",
      font: "Plus Jakarta Sans",
      fontJudul: "Georgia",
    },
  },
  {
    id: "gelap",
    nama: "Gelap Elegan",
    tema: {
      warnaUtama: "#818CF8",
      warnaLatar: "#111827",
      warnaTeks: "#F9FAFB",
      warnaAksen: "#F59E0B",
      font: "Inter",
    },
  },
];

function temaDariId(id: string | undefined): PilihanTema {
  return DAFTAR_TEMA.find((t) => t.id === id) ?? DAFTAR_TEMA[0];
}

/* ── Galeri template ────────────────────────────────────────────────
 * Susunan blok nyata yang langsung bisa diedit; "Pakai Template"
 * membuat proyek baru dari susunan ini (salinan, template aslinya
 * tidak ikut berubah). */

interface Template {
  id: string;
  nama: string;
  deskripsi: string;
  unggulan?: boolean;
  temaId: string;
  blok: Blok[];
}

/** URL foto Unsplash terverifikasi untuk aset template. */
function foto(id: string, lebar = 800): string {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${lebar}&q=80`;
}

/** Konfigurasi satu template undangan pernikahan. */
interface KonfigUndangan {
  namaWanita: string;
  namaPria: string;
  inisial: string;
  tanggalTeks: string;
  targetIso: string;
  kota: string;
  fotoHero: string;
  fotoWanita: string;
  fotoPria: string;
  galeri: string[];
  warnaBand: string;
  warnaFooter: string;
  orangTuaWanita: string;
  orangTuaPria: string;
  tempatAkad: string;
  tempatResepsi: string;
}

/**
 * Susunan blok undangan pernikahan lengkap: navbar, hero foto,
 * hitung mundur, mempelai, waktu & tempat, galeri, RSVP, amplop
 * digital, banner penutup, footer. Bagian berselang-seling memakai
 * band warna tema agar menyatu; judul, teks, dan baris dalam satu
 * bagian memakai background yang sama.
 */
function blokUndangan(cfg: KonfigUndangan): Blok[] {
  const band: Background = { jenis: "warna", warna: cfg.warnaBand };
  const panggilanWanita = cfg.namaWanita.split(" ")[0];
  const panggilanPria = cfg.namaPria.split(" ")[0];
  const pasangan = `${panggilanWanita} & ${panggilanPria}`;
  const tautanPeta = (tempat: string) =>
    `https://maps.google.com/?q=${encodeURIComponent(tempat)}`;
  const keteranganGaleri = [
    "Potret pasangan",
    "Kebersamaan kami",
    "Momen bahagia",
    "Detail hari istimewa",
    "Senyum untuk selamanya",
    "Menuju hari bahagia",
  ];
  const barisGaleri = (mulai: number): Blok => ({
    jenis: "baris",
    kolom: cfg.galeri.slice(mulai, mulai + 3).map((id, i) => ({
      lebar: 1,
      blok: [
        {
          jenis: "gambar" as const,
          sumber: foto(id),
          keterangan: keteranganGaleri[mulai + i],
        },
      ],
    })),
  });
  return [
    {
      jenis: "navbar",
      logo: cfg.inisial,
      menu: ["Mempelai", "Acara", "Galeri", "RSVP"],
      background: { jenis: "warna", warna: "#FFFFFF" },
    },
    {
      jenis: "hero",
      label: "Undangan Pernikahan",
      nama: pasangan,
      peran: `${cfg.tanggalTeks} · ${cfg.kota}. Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari bahagia kami.`,
      tombol: "Buka Undangan",
      background: {
        jenis: "gambar",
        sumber: foto(cfg.fotoHero, 1600),
        lapisan: "gelap",
      },
    },
    {
      jenis: "hitung-mundur",
      judul: "Menghitung Hari",
      target: cfg.targetIso,
      background: band,
    },
    { jenis: "teks", isi: "Mempelai", gaya: "judul" },
    {
      jenis: "teks",
      isi: "Salam sejahtera bagi kita semua. Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menyaksikan pernikahan putra-putri kami:",
    },
    {
      jenis: "baris",
      kolom: [
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: cfg.namaWanita,
              deskripsi: `Putri dari ${cfg.orangTuaWanita}`,
              gambar: foto(cfg.fotoWanita),
            },
          ],
        },
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: cfg.namaPria,
              deskripsi: `Putra dari ${cfg.orangTuaPria}`,
              gambar: foto(cfg.fotoPria),
            },
          ],
        },
      ],
    },
    { jenis: "teks", isi: "Waktu & Tempat", gaya: "judul", background: band },
    {
      jenis: "baris",
      background: band,
      kolom: [
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: "Akad Nikah",
              deskripsi: `${cfg.tanggalTeks}, pukul 09.00–10.00 WIB, di ${cfg.tempatAkad}.`,
            },
            {
              jenis: "tombol",
              teks: "Lihat Peta",
              tautan: tautanPeta(cfg.tempatAkad),
            },
          ],
        },
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: "Resepsi",
              deskripsi: `${cfg.tanggalTeks}, pukul 11.00–13.00 WIB, di ${cfg.tempatResepsi}.`,
            },
            {
              jenis: "tombol",
              teks: "Lihat Peta",
              tautan: tautanPeta(cfg.tempatResepsi),
            },
          ],
        },
      ],
    },
    { jenis: "teks", isi: "Galeri", gaya: "judul" },
    barisGaleri(0),
    barisGaleri(3),
    { jenis: "teks", isi: "RSVP & Ucapan", gaya: "judul", background: band },
    {
      jenis: "teks",
      isi: "Mohon konfirmasi kehadiran Bapak/Ibu/Saudara/i agar kami dapat menyiapkan tempat dengan baik. Doa dan ucapan terbaik juga sangat berarti bagi kami.",
      background: band,
    },
    {
      jenis: "baris",
      background: band,
      kolom: [
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: "Konfirmasi Kehadiran",
              deskripsi:
                "Mohon konfirmasi paling lambat 7 hari sebelum acara, beserta jumlah tamu yang akan hadir.",
            },
          ],
        },
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: "Kirim Ucapan",
              deskripsi:
                "Sampaikan doa dan ucapan terbaik untuk kedua mempelai melalui WhatsApp (nomor contoh, silakan ganti).",
            },
          ],
        },
      ],
    },
    {
      jenis: "tombol",
      teks: "Konfirmasi via WhatsApp",
      tautan: `https://wa.me/6281200000000?text=${encodeURIComponent(
        `Halo ${pasangan}, saya ingin mengonfirmasi kehadiran di acara pernikahan pada ${cfg.tanggalTeks} di ${cfg.kota}.`,
      )}`,
      background: band,
    },
    { jenis: "teks", isi: "Amplop Digital", gaya: "judul" },
    {
      jenis: "teks",
      isi: "Kehadiran dan doa restu Bapak/Ibu/Saudara/i adalah hadiah terindah bagi kami. Apabila berkenan memberikan tanda kasih, tersedia amplop digital berikut — tanpa paksaan sama sekali.",
    },
    {
      jenis: "baris",
      kolom: [
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: "BCA",
              deskripsi: `1234567890 a.n. ${cfg.namaWanita} (nomor contoh)`,
            },
          ],
        },
        {
          lebar: 1,
          blok: [
            {
              jenis: "proyek",
              judul: "DANA",
              deskripsi: `0812-0000-0000 a.n. ${cfg.namaPria} (nomor contoh)`,
            },
          ],
        },
      ],
    },
    {
      jenis: "banner",
      gambar: foto(cfg.galeri[5], 1600),
      judul: "Terima Kasih",
      teks: `Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Kami yang berbahagia, ${pasangan}.`,
      tombol: "Kembali ke Atas",
      tautan: "#",
    },
    {
      jenis: "footer",
      teks: `© 2027 ${pasangan} — dibuat dengan RakitWeb`,
      background: { jenis: "warna", warna: cfg.warnaFooter },
    },
  ];
}

const DAFTAR_TEMPLATE: Template[] = [
  {
    id: "portofolio-developer",
    nama: "Portofolio Developer",
    deskripsi:
      "Navbar, hero dua sisi, keahlian, grid proyek bergambar, banner kontak, footer 3 kolom.",
    unggulan: true,
    temaId: "indigo",
    blok: [
      {
        jenis: "navbar",
        logo: "Nama Kamu",
        menu: ["Beranda", "Keahlian", "Proyek", "Kontak"],
      },
      {
        jenis: "hero",
        label: "Full-Stack Developer",
        nama: "Membangun produk web yang cepat dan andal",
        peran:
          "Saya membantu perusahaan dan pelaku usaha mewujudkan aplikasi web dan mobile yang rapi, terukur, dan mudah dikembangkan.",
        tombol: "Lihat Proyek",
        gambar: foto("photo-1498050108023-c5249f4df085", 1200),
        background: { jenis: "warna", warna: "#EEF2FF" },
      },
      { jenis: "teks", isi: "Keahlian Utama", gaya: "judul" },
      {
        jenis: "teks",
        isi: "Pengalaman lintas lapisan aplikasi, dari antarmuka pengguna hingga infrastruktur server.",
      },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Pengembangan Web", deskripsi: "React, TypeScript, dan Tailwind CSS untuk antarmuka yang cepat dan responsif." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Aplikasi Mobile", deskripsi: "React Native dan Kotlin untuk aplikasi Android dan iOS dari satu basis kode." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "API & Basis Data", deskripsi: "Node.js, PostgreSQL, dan perancangan API yang aman serta terdokumentasi." }] },
        ],
      },
      { jenis: "teks", isi: "Proyek Pilihan", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Dashboard Analitik Penjualan", deskripsi: "Visualisasi data penjualan real-time untuk tim operasional ritel.", gambar: foto("photo-1551288049-bebda4e38f71"), tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Aplikasi Pemesanan Mobile", deskripsi: "Pemesanan dan pembayaran dalam satu aplikasi untuk pelanggan setia.", gambar: foto("photo-1551650975-87deedd944c3"), tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Website Profil Perusahaan", deskripsi: "Halaman perusahaan yang cepat dimuat dan mudah diperbarui tim pemasaran.", gambar: foto("photo-1522542550221-31fd19575a2d"), tautan: "#" }] },
        ],
      },
      {
        jenis: "banner",
        gambar: foto("photo-1517180102446-f3ece451e9d8", 1200),
        judul: "Punya proyek yang ingin dibangun?",
        teks: "Ceritakan kebutuhan Anda, saya bantu wujudkan menjadi produk yang siap digunakan.",
        tombol: "Hubungi Saya",
        tautan: "mailto:halo@contoh.id",
      },
      {
        jenis: "footer-kolom",
        kolom: [
          { judul: "Tentang", isi: ["Full-stack developer berbasis di Indonesia, berfokus pada produk web dan mobile."] },
          { judul: "Navigasi", isi: ["Beranda", "Keahlian", "Proyek", "Kontak"] },
          { judul: "Kontak", isi: ["halo@contoh.id", "GitHub", "LinkedIn"] },
        ],
        teksBawah: "© 2026 Nama Kamu — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#1E1B4B" },
      },
    ],
  },
  {
    id: "landing-page-produk",
    nama: "Landing Page Produk",
    deskripsi:
      "Navbar, hero produk dua sisi, fitur, pilihan paket, banner promo, footer 3 kolom.",
    temaId: "hijau",
    blok: [
      {
        jenis: "navbar",
        logo: "KelolaKu",
        menu: ["Fitur", "Harga", "Testimoni", "Bantuan"],
      },
      {
        jenis: "hero",
        label: "Aplikasi Pengelolaan Usaha",
        nama: "Kelola usaha lebih rapi, dari satu aplikasi",
        peran:
          "Pencatatan penjualan, stok, dan laporan keuangan dalam satu tempat — tanpa spreadsheet yang berantakan.",
        tombol: "Mulai Gratis 14 Hari",
        gambar: foto("photo-1512941937669-90a1b58e7e9c", 1200),
        background: { jenis: "warna", warna: "#ECFDF5" },
      },
      { jenis: "teks", isi: "Fitur Utama", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Pencatatan Otomatis", deskripsi: "Setiap transaksi tercatat rapi dan dapat ditelusuri kapan saja." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Laporan Real-Time", deskripsi: "Pantau penjualan dan stok hari ini, langsung dari ponsel Anda." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Multi Pengguna", deskripsi: "Beri akses berbeda untuk kasir, gudang, dan pemilik usaha." }] },
        ],
      },
      {
        jenis: "gambar",
        sumber: foto("photo-1460925895917-afdab827c52f", 1200),
        keterangan: "Dashboard laporan KelolaKu",
      },
      { jenis: "teks", isi: "Pilihan Paket", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1486312338219-ce68d2c6f44d"), nama: "Paket Dasar", harga: "Rp49.000 / bulan" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1552664730-d307ca884978"), nama: "Paket Bisnis", harga: "Rp99.000 / bulan" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1522071820081-009f0129c71c"), nama: "Paket Enterprise", harga: "Hubungi kami" }] },
        ],
      },
      {
        jenis: "banner",
        gambar: foto("photo-1600880292203-757bb62b4baf", 1200),
        judul: "Diskon 30% untuk tahun pertama",
        teks: "Berlaku untuk pendaftar baru bulan ini, tanpa kartu kredit.",
        tombol: "Klaim Promo",
        tautan: "#",
      },
      {
        jenis: "footer-kolom",
        kolom: [
          { judul: "Tentang KelolaKu", isi: ["Aplikasi pengelolaan usaha untuk UMKM dan perusahaan berkembang di Indonesia."] },
          { judul: "Produk", isi: ["Fitur", "Harga", "Integrasi", "Pembaruan"] },
          { judul: "Bantuan", isi: ["Pusat Bantuan", "Hubungi Kami", "Kebijakan Privasi"] },
        ],
        teksBawah: "© 2026 KelolaKu — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#064E3B" },
      },
    ],
  },
  {
    id: "profil-bisnis",
    nama: "Profil Bisnis",
    deskripsi:
      "Navbar, hero dua sisi, tentang kami, grid layanan, banner konsultasi, footer 3 kolom.",
    temaId: "krem",
    blok: [
      {
        jenis: "navbar",
        logo: "Arunika Konsultan",
        menu: ["Beranda", "Tentang", "Layanan", "Kontak"],
      },
      {
        jenis: "hero",
        label: "Konsultan Bisnis & Operasional",
        nama: "Mitra pertumbuhan untuk usaha Anda",
        peran:
          "Kami mendampingi perusahaan menyusun strategi, merapikan operasional, dan mengambil keputusan berbasis data.",
        tombol: "Jadwalkan Konsultasi",
        gambar: foto("photo-1497366216548-37526070297c", 1200),
        background: { jenis: "warna", warna: "#FFFBEB" },
      },
      { jenis: "teks", isi: "Tentang Kami", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          {
            lebar: 55,
            blok: [
              {
                jenis: "teks",
                isi: "Sejak 2018, Arunika Konsultan telah mendampingi lebih dari 120 perusahaan di berbagai sektor. Pendekatan kami sederhana: memahami kondisi nyata di lapangan, menyusun rencana yang terukur, lalu mendampingi pelaksanaannya sampai hasil terlihat.",
              },
            ],
          },
          {
            lebar: 45,
            blok: [
              {
                jenis: "gambar",
                sumber: foto("photo-1521737604893-d14cc237f11d"),
                keterangan: "Tim Arunika Konsultan berdiskusi dengan klien",
              },
            ],
          },
        ],
      },
      { jenis: "teks", isi: "Layanan Kami", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Strategi Bisnis", deskripsi: "Perumusan arah usaha, analisis pasar, dan rencana pertumbuhan tahunan." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Operasional & SDM", deskripsi: "Penyusunan prosedur kerja, struktur organisasi, dan pengembangan tim." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Keuangan & Pajak", deskripsi: "Pembukuan yang tertib, perencanaan arus kas, dan kepatuhan perpajakan." }] },
        ],
      },
      {
        jenis: "banner",
        gambar: foto("photo-1486406146926-c627a92ad1ab", 1200),
        judul: "Konsultasi pertama tanpa biaya",
        teks: "Sampaikan tantangan usaha Anda, kami bantu petakan langkah awalnya.",
        tombol: "Hubungi Kami",
        tautan: "#",
      },
      {
        jenis: "footer-kolom",
        kolom: [
          { judul: "Tentang", isi: ["Arunika Konsultan — mitra pertumbuhan perusahaan Indonesia sejak 2018."] },
          { judul: "Layanan", isi: ["Strategi Bisnis", "Operasional & SDM", "Keuangan & Pajak"] },
          { judul: "Kontak", isi: ["Jl. Sudirman No. 88, Jakarta", "(021) 555-0188", "halo@arunika.id"] },
        ],
        teksBawah: "© 2026 Arunika Konsultan — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#78350F" },
      },
    ],
  },
  {
    id: "blog-pribadi",
    nama: "Blog Pribadi",
    deskripsi:
      "Navbar, hero dua sisi, daftar artikel bergambar, tentang penulis, banner langganan, footer 3 kolom.",
    temaId: "gelap",
    blok: [
      {
        jenis: "navbar",
        logo: "Catatan Nama",
        menu: ["Beranda", "Tulisan", "Tentang", "Kontak"],
        background: { jenis: "warna", warna: "#1E293B" },
      },
      {
        jenis: "hero",
        label: "Blog Pribadi",
        nama: "Catatan perjalanan belajar dan berkarya",
        peran:
          "Tulisan tentang teknologi, produktivitas, dan hal-hal kecil yang saya pelajari setiap minggu.",
        tombol: "Baca Tulisan Terbaru",
        gambar: foto("photo-1499750310107-5fef28a66643", 1200),
        background: { jenis: "gradasi", dari: "#1E293B", ke: "#312E81" },
      },
      { jenis: "teks", isi: "Tulisan Terbaru", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Belajar WebAssembly dari Nol", deskripsi: "Pengalaman pertama mengompilasi Rust ke WebAssembly dan menjalankannya di browser.", gambar: foto("photo-1555066931-4365d14bab8c") }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Menulis Setiap Hari, 30 Menit Saja", deskripsi: "Kebiasaan kecil yang mengubah cara saya berpikir dan bekerja.", gambar: foto("photo-1455390582262-044cdead277a") }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Akhir Pekan di Pegunungan", deskripsi: "Cerita perjalanan singkat, udara segar, dan pelajaran tentang melambat.", gambar: foto("photo-1506905925346-21bda4d32df4") }] },
        ],
      },
      { jenis: "teks", isi: "Tentang Penulis", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          {
            lebar: 55,
            blok: [
              {
                jenis: "teks",
                isi: "Halo, saya Nama Kamu — developer yang gemar menulis. Blog ini adalah ruang saya mendokumentasikan proses belajar, membagikan catatan teknis, dan sesekali bercerita tentang perjalanan. Terima kasih sudah mampir dan membaca.",
              },
            ],
          },
          {
            lebar: 45,
            blok: [
              {
                jenis: "gambar",
                sumber: foto("photo-1493863641943-9b68992a8d07"),
                keterangan: "Penulis blog dengan kamera kesayangan",
              },
            ],
          },
        ],
      },
      {
        jenis: "banner",
        gambar: foto("photo-1476514525535-07fb3b4ae5f1", 1200),
        judul: "Berlangganan tulisan mingguan",
        teks: "Satu email setiap Senin pagi. Tanpa spam, berhenti kapan saja.",
        tombol: "Berlangganan",
        tautan: "#",
      },
      {
        jenis: "footer-kolom",
        kolom: [
          { judul: "Tentang Blog", isi: ["Catatan pribadi tentang teknologi, produktivitas, dan perjalanan."] },
          { judul: "Kategori", isi: ["Teknologi", "Produktivitas", "Perjalanan"] },
          { judul: "Ikuti Saya", isi: ["Instagram", "GitHub", "halo@contoh.id"] },
        ],
        teksBawah: "© 2026 Catatan Nama — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#0F172A" },
      },
    ],
  },
  {
    id: "toko-organik",
    nama: "Toko Organik",
    deskripsi:
      "Navbar, hero dua sisi, grid produk, banner promo, footer 3 kolom — setara landing page toko.",
    temaId: "organik",
    blok: [
      {
        jenis: "navbar",
        logo: "🌿 OrganikKu",
        menu: ["Beranda", "Produk", "Promo", "Tentang", "Kontak"],
      },
      {
        jenis: "hero",
        label: "100% Organik & Segar",
        nama: "Sayur & Buah Organik Segar Setiap Hari",
        peran:
          "Dipanen dari petani lokal setiap pagi, tanpa pestisida kimia. Sehat untuk keluarga, adil untuk petani.",
        tombol: "Belanja Sekarang",
        gambar: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
        background: { jenis: "warna", warna: "#E8F3E2" },
      },
      { jenis: "teks", isi: "Produk Kami", gaya: "judul" },
      {
        jenis: "teks",
        isi: "Pilihan segar minggu ini — stok mengikuti hasil panen petani mitra kami.",
      },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "produk", gambar: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=800&q=80", nama: "Alpukat Mentega", harga: "Rp45.000 / kg" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=800&q=80", nama: "Stroberi Segar", harga: "Rp38.000 / pack" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80", nama: "Madu Hutan Murni", harga: "Rp85.000 / botol" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80", nama: "Roti Gandum Utuh", harga: "Rp28.000 / pcs" }] },
        ],
      },
      {
        jenis: "baris",
        kolom: [
          {
            lebar: 1,
            blok: [
              {
                jenis: "banner",
                gambar: "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80",
                judul: "Keranjang Sayur Mingguan",
                teks: "Paket sayur segar untuk seminggu, diskon 20%.",
                tombol: "Lihat Promo",
                tautan: "#",
              },
            ],
          },
          {
            lebar: 1,
            blok: [
              {
                jenis: "banner",
                gambar: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80",
                judul: "Buah Beri & Salad Segar",
                teks: "Baru dipanen, siap jadi sarapan sehatmu.",
                tombol: "Pesan Sekarang",
                tautan: "#",
              },
            ],
          },
        ],
      },
      {
        jenis: "footer-kolom",
        kolom: [
          {
            judul: "Tentang Kami",
            isi: [
              "Toko organik lokal yang menghubungkan petani dan keluarga Indonesia sejak 2020.",
            ],
          },
          {
            judul: "Tautan Cepat",
            isi: ["Beranda", "Produk", "Promo", "Tentang Kami"],
          },
          {
            judul: "Ikuti Kami",
            isi: ["Instagram", "WhatsApp", "halo@organikku.id"],
          },
        ],
        teksBawah: "© 2026 OrganikKu — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#1E4634" },
      },
    ],
  },  {
    id: "toko-tanaman",
    nama: "Toko Tanaman",
    deskripsi:
      "Hero foto penuh dengan statistik kaca, keunggulan, kategori, grid produk tanaman, promo bundle, testimoni, blog, footer hijau hutan.",
    unggulan: true,
    temaId: "sage",
    blok: [
      {
        jenis: "navbar",
        logo: "🌿 Daunara",
        menu: ["Beranda", "Belanja", "Perawatan", "Tentang", "Kontak"],
      },
      {
        jenis: "hero",
        label: "Tanaman Hias Pilihan",
        nama: "Tanaman Indoor untuk Setiap Sudut Rumah",
        peran:
          "Tanaman sehat dari greenhouse lokal, dikirim dengan kemasan aman dan panduan perawatan di setiap pesanan.",
        tombol: "Belanja Sekarang",
        background: {
          jenis: "gambar",
          sumber: foto("photo-1463320726281-696a485928c7", 1600),
          lapisan: "gelap",
        },
        isi: [
          { jenis: "proyek", judul: "1.900+", deskripsi: "Pelanggan puas", efek: { kacaBuram: true } },
          { jenis: "proyek", judul: "8.000+", deskripsi: "Pilihan tanaman", efek: { kacaBuram: true } },
          { jenis: "proyek", judul: "520+", deskripsi: "Mitra greenhouse lokal", efek: { kacaBuram: true } },
          { jenis: "proyek", judul: "4,9/5", deskripsi: "Rating pelanggan", efek: { kacaBuram: true } },
        ],
      },
      { jenis: "teks", isi: "Kenapa Belanja di Daunara?", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Pengiriman Cepat", deskripsi: "Pesanan dikemas di hari yang sama dan tiba dalam kondisi segar." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Dukungan 24/7", deskripsi: "Tim kami siap membantu soal perawatan dan kendala pengiriman." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Pengembalian Mudah", deskripsi: "Tanaman tiba rusak? Ganti baru atau dana kembali, tanpa ribet." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Pembayaran Aman", deskripsi: "Transfer, e-wallet, dan kartu kredit dengan enkripsi penuh." }] },
        ],
      },
      { jenis: "teks", isi: "Belanja per Kategori", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "banner", gambar: foto("photo-1485955900006-10f4d324d411", 1200), judul: "Tanaman Indoor", teks: "Mudah dirawat, cocok untuk pemula dan ruang minim cahaya.", tombol: "Jelajahi", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "banner", gambar: foto("photo-1416879595882-3373a0480b5b", 1200), judul: "Tanaman Outdoor", teks: "Siap taman: tahan matahari dan hujan sepanjang musim.", tombol: "Jelajahi", tautan: "#" }] },
        ],
      },
      { jenis: "teks", isi: "Tanaman Favorit Kami", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1509423350716-97f9360b4e09"), nama: "Monstera Deliciosa", harga: "Rp189.000", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1598880940080-ff9a29891b85"), nama: "Lidah Mertua", harga: "Rp79.000", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1466781783364-36c955e42a7f"), nama: "Fiddle Leaf Fig", harga: "Rp249.000", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1591857177580-dc82b9ac4e1e"), nama: "Peace Lily", harga: "Rp99.000", tautan: "#" }] },
        ],
      },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1614594975525-e45190c55d0b"), nama: "Sirih Gading", harga: "Rp59.000", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1611211232932-da3113c5b960"), nama: "ZZ Plant", harga: "Rp129.000", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1521334884684-d80222895322"), nama: "Karet Kebo", harga: "Rp149.000", tautan: "#" }] },
          { lebar: 1, blok: [{ jenis: "produk", gambar: foto("photo-1470058869958-2a77ade41c02"), nama: "Bird of Paradise", harga: "Rp299.000", tautan: "#" }] },
        ],
      },
      {
        jenis: "banner",
        gambar: foto("photo-1520412099551-62b6bafeb5bb", 1600),
        judul: "Diskon 15% untuk Paket Bundle",
        teks: "Rakit paket tanaman impianmu: pilih tiga tanaman atau lebih dan hemat lebih banyak.",
        tombol: "Buat Bundle Saya",
        tautan: "#",
      },
      { jenis: "teks", isi: "Kata Pelanggan Kami", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "★★★★★ — Sarah M.", deskripsi: "Monsteranya tiba sehat dan segar, daunnya lebih besar dari foto. Pasti pesan lagi." }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "★★★★★ — Emily R.", deskripsi: "Kemasan rapi, ada kartu panduan perawatan. Tanaman pertamaku dan langsung jatuh cinta." }] },
        ],
      },
      {
        jenis: "banner",
        gambar: foto("photo-1518531933037-91b2f5f229cc", 1600),
        judul: "Hadirkan Hijau ke Rumahmu",
        teks: "Berlangganan kabar tanaman baru dan tips perawatan setiap minggu.",
        tombol: "Berlangganan",
        tautan: "#",
      },
      { jenis: "teks", isi: "Dari Blog Kami", gaya: "judul" },
      {
        jenis: "baris",
        kolom: [
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Merawat Monstera agar Daunnya Terbelah", deskripsi: "Cahaya, penyiraman, dan tiang rambat yang tepat.", gambar: foto("photo-1459156212016-c812468e2115") }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "5 Tanaman untuk Pemula", deskripsi: "Pilihan yang memaafkan lupa siram dan minim cahaya.", gambar: foto("photo-1584589167171-541ce45f1eea") }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Jadwal Siram yang Benar", deskripsi: "Kenali tanda tanah kering sebelum menyiram lagi.", gambar: foto("photo-1545241047-6083a3684587") }] },
          { lebar: 1, blok: [{ jenis: "proyek", judul: "Dekorasi Ruangan dengan Tanaman", deskripsi: "Sudut baca dan meja kerja yang terasa hidup.", gambar: foto("photo-1497250681960-ef046c08a56e") }] },
        ],
      },
      {
        jenis: "footer-kolom",
        kolom: [
          { judul: "Daunara", isi: ["Toko tanaman hias lokal — sehat, segar, dan siap menghijaukan rumahmu."] },
          { judul: "Belanja", isi: ["Tanaman Indoor", "Tanaman Outdoor", "Pot & Media Tanam", "Bundle"] },
          { judul: "Bantuan", isi: ["Pengiriman", "Pengembalian", "Panduan Perawatan", "Hubungi Kami"] },
          { judul: "Kontak", isi: ["halo@daunara.id", "WhatsApp", "Instagram"] },
        ],
        teksBawah: "© 2026 Daunara — dibuat dengan RakitWeb",
        background: { jenis: "warna", warna: "#234434" },
      },
    ],
  },
  {
    id: "undangan-putih-emas",
    nama: "Undangan Pernikahan — Putih Emas",
    deskripsi:
      "Undangan elegan putih-emas: hero foto, hitung mundur, mempelai, acara, galeri, RSVP WhatsApp, amplop digital.",
    temaId: "emas",
    blok: blokUndangan({
      namaWanita: "Alya Prameswari",
      namaPria: "Rizky Ramadhan",
      inisial: "A & R",
      tanggalTeks: "Sabtu, 13 Februari 2027",
      targetIso: "2027-02-13T09:00:00+07:00",
      kota: "Jakarta",
      fotoHero: "photo-1519741497674-611481863552",
      fotoWanita: "photo-1520854221256-17451cc331bf",
      fotoPria: "photo-1591604466107-ec97de577aff",
      galeri: [
        "photo-1465495976277-4387d4b0b4c6",
        "photo-1522673607200-164d1b6ce486",
        "photo-1469371670807-013ccf25f16a",
        "photo-1519225421980-715cb0215aed",
        "photo-1529634806980-85c3dd6d34ac",
        "photo-1606800052052-a08af7148866",
      ],
      warnaBand: "#FBF3DF",
      warnaFooter: "#3E3428",
      orangTuaWanita: "Bapak Bambang Sutrisno dan Ibu Dewi Lestari",
      orangTuaPria: "Bapak Ahmad Ramadhan dan Ibu Siti Maryam",
      tempatAkad: "Aula Masjid Agung, Jakarta",
      tempatResepsi: "Gedung Serbaguna Melati, Jakarta",
    }),
  },
  {
    id: "undangan-sage",
    nama: "Undangan Pernikahan — Hijau Sage",
    deskripsi:
      "Undangan segar hijau sage: hero foto, hitung mundur, mempelai, acara, galeri, RSVP WhatsApp, amplop digital.",
    temaId: "sage",
    blok: blokUndangan({
      namaWanita: "Nadia Safitri",
      namaPria: "Fajar Nugroho",
      inisial: "N & F",
      tanggalTeks: "Sabtu, 20 Maret 2027",
      targetIso: "2027-03-20T09:00:00+07:00",
      kota: "Bandung",
      fotoHero: "photo-1583939003579-730e3918a45a",
      fotoWanita: "photo-1537633552985-df8429e8048b",
      fotoPria: "photo-1532712938310-34cb3982ef74",
      galeri: [
        "photo-1523438885200-e635ba2c371e",
        "photo-1494774157365-9e04c6720e47",
        "photo-1511795409834-ef04bbd61622",
        "photo-1465495976277-4387d4b0b4c6",
        "photo-1529634806980-85c3dd6d34ac",
        "photo-1469371670807-013ccf25f16a",
      ],
      warnaBand: "#EDF3E8",
      warnaFooter: "#234434",
      orangTuaWanita: "Bapak Joko Prasetyo dan Ibu Ratna Wulandari",
      orangTuaPria: "Bapak Bambang Nugroho dan Ibu Sri Hartini",
      tempatAkad: "Aula Masjid Raya, Bandung",
      tempatResepsi: "Gedung Serbaguna Anggrek, Bandung",
    }),
  },
  {
    id: "undangan-pastel-pink",
    nama: "Undangan Pernikahan — Pastel Pink",
    deskripsi:
      "Undangan lembut pastel pink: hero foto, hitung mundur, mempelai, acara, galeri, RSVP WhatsApp, amplop digital.",
    temaId: "pink",
    blok: blokUndangan({
      namaWanita: "Sinta Maharani",
      namaPria: "Bima Aditya",
      inisial: "S & B",
      tanggalTeks: "Sabtu, 17 April 2027",
      targetIso: "2027-04-17T09:00:00+07:00",
      kota: "Yogyakarta",
      fotoHero: "photo-1511285560929-80b456fea0bc",
      fotoWanita: "photo-1522673607200-164d1b6ce486",
      fotoPria: "photo-1606800052052-a08af7148866",
      galeri: [
        "photo-1519225421980-715cb0215aed",
        "photo-1532712938310-34cb3982ef74",
        "photo-1520854221256-17451cc331bf",
        "photo-1511795409834-ef04bbd61622",
        "photo-1494774157365-9e04c6720e47",
        "photo-1523438885200-e635ba2c371e",
      ],
      warnaBand: "#FDEEF2",
      warnaFooter: "#7A3B4D",
      orangTuaWanita: "Bapak Agus Santoso dan Ibu Fitri Rahmawati",
      orangTuaPria: "Bapak Dedi Aditya dan Ibu Maya Kusuma",
      tempatAkad: "Aula Masjid Gedhe, Yogyakarta",
      tempatResepsi: "Gedung Serbaguna Kenanga, Yogyakarta",
    }),
  },
];



/** Satu proyek tersimpan di perangkat pengguna. */
interface Proyek {
  id: string;
  nama: string;
  temaId: string;
  diubah: number; // epoch ms, untuk "Terakhir diubah"
  blok: Blok[];
}

const DAFTAR_BLOK: {
  jenis: Blok["jenis"];
  label: string;
  ikon: string;
  deskripsi: string;
}[] = [
  { jenis: "navbar", label: "Navbar", ikon: "☰", deskripsi: "Logo dan menu di paling atas" },
  { jenis: "hero", label: "Hero", ikon: "▭", deskripsi: "Judul besar sambutan + foto" },
  { jenis: "teks", label: "Teks", ikon: "¶", deskripsi: "Paragraf atau judul bagian" },
  { jenis: "gambar", label: "Gambar", ikon: "▣", deskripsi: "Foto dari unggahan atau tautan" },
  { jenis: "tombol", label: "Tombol", ikon: "⬭", deskripsi: "Tombol yang bisa diklik" },
  { jenis: "baris", label: "Baris/Kolom", ikon: "▦", deskripsi: "1–6 kolom kanan-kiri" },
  { jenis: "proyek", label: "Kartu", ikon: "▤", deskripsi: "Kartu judul, isi, dan foto" },
  { jenis: "produk", label: "Kartu Produk", ikon: "🛒", deskripsi: "Foto, nama, dan harga jualan" },
  { jenis: "banner", label: "Banner Promo", ikon: "▥", deskripsi: "Gambar besar + ajakan" },
  { jenis: "hitung-mundur", label: "Hitung Mundur", ikon: "⏳", deskripsi: "Hitungan hari menuju tanggal acara" },
  { jenis: "footer", label: "Footer", ikon: "▬", deskripsi: "Teks kecil di paling bawah" },
  { jenis: "footer-kolom", label: "Footer Kolom", ikon: "▦", deskripsi: "Info bawah dalam kolom" },
];

function labelBlok(blok: Blok): string {
  const dasar = labelBlokDasar(blok);
  return blok.labelEditor ? `${dasar} (${blok.labelEditor})` : dasar;
}

function labelBlokDasar(blok: Blok): string {
  switch (blok.jenis) {
    case "hero":
      return `Hero — ${blok.nama}`;
    case "teks":
      return `Teks — ${blok.isi.slice(0, 28)}`;
    case "tombol":
      return `Tombol — ${blok.teks}`;
    case "baris":
      return `Baris ${blok.kolom.length} kolom`;
    case "proyek":
      return `Kartu — ${blok.judul}`;
    case "navbar":
      return `Navbar — ${blok.logo}`;
    case "gambar":
      return `Gambar — ${blok.keterangan ?? "tanpa keterangan"}`;
    case "produk":
      return `Produk — ${blok.nama}`;
    case "banner":
      return `Banner — ${blok.judul}`;
    case "hitung-mundur":
      return `Hitung Mundur — ${blok.judul ?? blok.target}`;
    case "footer":
      return "Footer";
    case "footer-kolom":
      return `Footer ${blok.kolom.length} kolom`;
    default:
      return blok.jenis;
  }
}

const SWATCH_WARNA: { nama: string; warna: string }[] = [
  { nama: "Indigo", warna: "#6366F1" },
  { nama: "Biru langit", warna: "#0284C7" },
  { nama: "Teal", warna: "#0D9488" },
  { nama: "Kuning hangat", warna: "#F59E0B" },
  { nama: "Krem lembut", warna: "#FEF3C7" },
  { nama: "Abu terang", warna: "#F1F5F9" },
  { nama: "Slate gelap", warna: "#1E293B" },
  { nama: "Putih", warna: "#FFFFFF" },
  { nama: "Hijau muda", warna: "#E8F3E2" },
  { nama: "Hijau daun", warna: "#2E6B34" },
  { nama: "Hijau tua", warna: "#1E4634" },
];

const SWATCH_GRADASI: { nama: string; dari: string; ke: string }[] = [
  { nama: "Indigo → Biru", dari: "#6366F1", ke: "#0284C7" },
  { nama: "Teal → Hijau", dari: "#0D9488", ke: "#65A30D" },
  { nama: "Ungu → Pink", dari: "#7C3AED", ke: "#DB2777" },
  { nama: "Kuning → Oranye", dari: "#F59E0B", ke: "#EA580C" },
];

/* ── Penyimpanan proyek (localStorage) ──────────────────────────────
 * Daftar proyek + isi blok + tema tiap proyek tinggal di perangkat
 * pengguna (AGENTS.md #6). Pindah ke IndexedDB menyusul. Kunci lama
 * Tahap 2–3 (satu proyek) dimigrasi jadi proyek "Portofolio Xenoo". */

const KUNCI_PROYEK = "rakitweb:proyek-semua";
const KUNCI_LAMA = "rakitweb:proyek:portofolio-xenoo";
/**
 * Tetapkan teks pada jalur penanda mesin (mis. "nama",
 * "kolom.1.blok.0.harga", "menu.2", "kolom.0.isi.1") di salinan
 * blok. Jalur berasal dari atribut data-rw-edit hasil render mesin;
 * hanya field teks yang sudah ada yang diubah.
 */
function ubahTeksJalur(blok: Blok, jalur: string, nilai: string): Blok {
  const salin = structuredClone(blok) as unknown as Record<string, unknown>;
  const bagian = jalur.split(".");
  let sasaran: unknown = salin;
  for (let i = 0; i < bagian.length - 1; i++) {
    if (sasaran === null || typeof sasaran !== "object") return blok;
    sasaran = (sasaran as Record<string, unknown>)[bagian[i]];
  }
  if (sasaran === null || typeof sasaran !== "object") return blok;
  const kunci = bagian[bagian.length - 1];
  if (typeof (sasaran as Record<string, unknown>)[kunci] !== "string") {
    return blok;
  }
  (sasaran as Record<string, unknown>)[kunci] = nilai;
  return salin as unknown as Blok;
}

/** Field yang boleh berisi baris baru saat disunting langsung. */
const FIELD_MULTI_BARIS = new Set(["isi", "peran", "deskripsi", "teks"]);

const JENIS_DIKENAL = new Set(DAFTAR_BLOK.map((b) => b.jenis));

function blokValid(data: unknown): Blok[] {
  if (!Array.isArray(data)) return [];
  return data.filter(
    (b): b is Blok =>
      typeof b === "object" &&
      b !== null &&
      JENIS_DIKENAL.has((b as Blok).jenis),
  );
}

/** Format file cadangan proyek (unduhan JSON dari dashboard). */
interface CadanganProyek {
  format: "rakitweb-proyek";
  versi: 1;
  diekspor: string;
  proyek: { nama: string; temaId: string; blok: Blok[] };
}

function teksAtauKosong(nilai: unknown): boolean {
  return nilai === undefined || typeof nilai === "string";
}

/** Validasi ketat satu blok cadangan, termasuk blok anak di kolom. */
function blokCadanganValid(data: unknown): data is Blok {
  if (typeof data !== "object" || data === null) return false;
  const b = data as Record<string, unknown>;
  if (typeof b.jenis !== "string" || !JENIS_DIKENAL.has(b.jenis as Blok["jenis"])) {
    return false;
  }
  switch (b.jenis) {
    case "hero":
      return typeof b.nama === "string" && teksAtauKosong(b.peran) &&
        teksAtauKosong(b.tombol) && teksAtauKosong(b.label) &&
        teksAtauKosong(b.gambar) &&
        (b.isi === undefined ||
          (Array.isArray(b.isi) && b.isi.every(blokCadanganValid)));
    case "navbar":
      return typeof b.logo === "string" && Array.isArray(b.menu) &&
        b.menu.every((m) => typeof m === "string");
    case "teks":
      return typeof b.isi === "string";
    case "gambar":
      return typeof b.sumber === "string" && teksAtauKosong(b.keterangan);
    case "tombol":
      return typeof b.teks === "string" && teksAtauKosong(b.tautan);
    case "proyek":
      return typeof b.judul === "string" && teksAtauKosong(b.deskripsi) &&
        teksAtauKosong(b.tautan) && teksAtauKosong(b.gambar);
    case "produk":
      return typeof b.nama === "string" && typeof b.harga === "string" &&
        teksAtauKosong(b.gambar) && teksAtauKosong(b.tautan);
    case "banner":
      return typeof b.judul === "string" && teksAtauKosong(b.gambar) &&
        teksAtauKosong(b.teks) && teksAtauKosong(b.tombol) &&
        teksAtauKosong(b.tautan);
    case "hitung-mundur":
      return typeof b.target === "string" && teksAtauKosong(b.judul);
    case "footer":
      return typeof b.teks === "string";
    case "footer-kolom":
      return Array.isArray(b.kolom) && b.kolom.every(
        (k) => typeof k === "object" && k !== null &&
          typeof (k as Record<string, unknown>).judul === "string" &&
          Array.isArray((k as Record<string, unknown>).isi) &&
          ((k as Record<string, unknown>).isi as unknown[]).every(
            (i) => typeof i === "string",
          ),
      ) && teksAtauKosong(b.teksBawah);
    case "baris":
      return Array.isArray(b.kolom) && b.kolom.length >= 1 &&
        b.kolom.length <= 6 && b.kolom.every(
          (k) => typeof k === "object" && k !== null &&
            typeof (k as Record<string, unknown>).lebar === "number" &&
            Array.isArray((k as Record<string, unknown>).blok) &&
            ((k as Record<string, unknown>).blok as unknown[]).every(
              blokCadanganValid,
            ),
        );
    default:
      return false;
  }
}

/**
 * Baca dan validasi file cadangan JSON. Mengembalikan proyek siap
 * pakai, atau pesan kesalahan yang dapat ditampilkan ke pengguna.
 */
function bacaCadangan(
  teks: string,
): { proyek: { nama: string; temaId: string; blok: Blok[] } } | { galat: string } {
  let data: unknown;
  try {
    data = JSON.parse(teks);
  } catch {
    return { galat: "File bukan JSON yang valid." };
  }
  if (typeof data !== "object" || data === null) {
    return { galat: "Struktur file cadangan tidak dikenal." };
  }
  const c = data as Partial<CadanganProyek>;
  if (c.format !== "rakitweb-proyek" || c.versi !== 1 || !c.proyek) {
    return {
      galat:
        "File ini bukan cadangan proyek RakitWeb (format/versi tidak cocok).",
    };
  }
  const proyek = c.proyek as Record<string, unknown>;
  if (typeof proyek.nama !== "string" || proyek.nama.trim() === "") {
    return { galat: "Nama proyek pada file cadangan tidak valid." };
  }
  if (!Array.isArray(proyek.blok) || !proyek.blok.every(blokCadanganValid)) {
    return {
      galat:
        "Isi blok pada file cadangan tidak valid, impor dibatalkan agar proyek yang ada tidak rusak.",
    };
  }
  return {
    proyek: {
      nama: proyek.nama,
      temaId: temaDariId(
        typeof proyek.temaId === "string" ? proyek.temaId : undefined,
      ).id,
      blok: proyek.blok as Blok[],
    },
  };
}

/** Muat semua proyek; pertama kali = migrasi/contoh Portofolio Xenoo. */
function muatProyekSemua(): Proyek[] {
  try {
    const mentah = localStorage.getItem(KUNCI_PROYEK);
    if (mentah) {
      const data: unknown = JSON.parse(mentah);
      if (Array.isArray(data)) {
        const proyek = data
          .filter(
            (p): p is Proyek =>
              typeof p === "object" &&
              p !== null &&
              typeof (p as Proyek).id === "string" &&
              typeof (p as Proyek).nama === "string",
          )
          .map((p) => ({
            id: p.id,
            nama: p.nama,
            temaId: temaDariId(p.temaId).id,
            diubah: typeof p.diubah === "number" ? p.diubah : Date.now(),
            blok: blokValid(p.blok),
          }));
        if (proyek.length > 0) return proyek;
      }
    }
    // Migrasi autosave satu proyek Tahap 2–3, kalau ada.
    const lama = localStorage.getItem(KUNCI_LAMA);
    const blokLama = lama ? blokValid(JSON.parse(lama)) : [];
    return [
      {
        id: "portofolio-xenoo",
        nama: "Portofolio Xenoo",
        temaId: "ungu",
        diubah: Date.now(),
        blok: blokLama.length > 0
          ? blokLama
          : BLOK_AWAL.map((b) => structuredClone(b.blok)),
      },
    ];
  } catch {
    return [
      {
        id: "portofolio-xenoo",
        nama: "Portofolio Xenoo",
        temaId: "ungu",
        diubah: Date.now(),
        blok: BLOK_AWAL.map((b) => structuredClone(b.blok)),
      },
    ];
  }
}

/** Id dnd-kit: palet "palet:<jenis>", blok susunan "blok:<id>". */
const idSusunan = (id: number) => `blok:${id}`;

type Tampilan = "dashboard" | "editor" | "galeri";

export default function App() {
  const [proyekSemua, setProyekSemua] =
    useState<Proyek[]>(muatProyekSemua);
  const [tampilan, setTampilan] = useState<Tampilan>("dashboard");
  // Pratinjau template terbuka: di HP header aplikasi disembunyikan
  // agar isi template menjadi fokus penuh (desktop tidak berubah).
  const [pratinjauTemplateTerbuka, setPratinjauTemplateTerbuka] =
    useState(false);
  const [idProyekAktif, setIdProyekAktif] = useState<string | null>(null);
  const [daftarBlok, setDaftarBlok] = useState<BlokEditor[]>([]);
  // Saat proyek baru dibuka/dibuat, daftarBlok diisi dari proyek —
  // autosave tidak boleh menimpa "terakhir diubah" hanya karena dibuka.
  const abaikanSimpan = useRef(false);
  const sudahPulih = useRef(false);
  const proyekAktif =
    proyekSemua.find((p) => p.id === idProyekAktif) ?? null;
  const [idTerpilih, setIdTerpilih] = useState<number | null>(null);
  const [sedangDrag, setSedangDrag] = useState<string | null>(null);
  // Garis sisip saat blok palet diseret di atas kanvas: blok baru
  // masuk di antara blok pada indeks ini, bukan di akhir halaman.
  const [garisSisip, setGarisSisip] = useState<{
    indeks: number;
    atas: number;
    kiri: number;
    lebar: number;
  } | null>(null);
  const garisSisipRef = useRef<typeof garisSisip>(null);
  garisSisipRef.current = garisSisip;
  // Label nama blok terpilih yang melayang di atas sorotan kanvas.
  const [labelSorotan, setLabelSorotan] = useState<{
    atas: number;
    kiri: number;
    teks: string;
  } | null>(null);
  const refBungkusKanvas = useRef<HTMLDivElement>(null);
  // Gulir kanvas ke blok yang baru ditambah/diduplikat.
  const gulirKeTerpilih = useRef(false);
  const [cariBlok, setCariBlok] = useState("");
  // Mode editor HP (layar sempit): panel kiri menjadi laci geser,
  // pengaturan blok menjadi lembar bawah. Di desktop keduanya
  // tetap panel biasa; status ini hanya berpengaruh di layar sempit.
  const [panelKiriTerbuka, setPanelKiriTerbuka] = useState(false);
  const [menuToolbarTerbuka, setMenuToolbarTerbuka] = useState(false);
  const [sheetKananTerbuka, setSheetKananTerbuka] = useState(false);
  const [geserSheet, setGeserSheet] = useState(0);
  const awalGeserSheet = useRef<number | null>(null);
  // Klik teks untuk menyunting langsung tidak membuka lembar bawah,
  // agar kanvas tetap terlihat saat mengetik.
  const abaikanSheet = useRef(false);
  useEffect(() => {
    if (idTerpilih === null) {
      setSheetKananTerbuka(false);
      return;
    }
    if (abaikanSheet.current) {
      abaikanSheet.current = false;
      return;
    }
    if (window.innerWidth < 768) setSheetKananTerbuka(true);
  }, [idTerpilih]);
  // Alur mulai proyek baru: nama + pilihan template/halaman kosong.
  const [modalMulai, setModalMulai] = useState(false);
  const [namaBaru, setNamaBaru] = useState("");
  const [ukuran, setUkuran] = useState<UkuranPratinjau>("desktop");
  const [modePratinjau, setModePratinjau] = useState(false);
  const [mesinSiap, setMesinSiap] = useState(false);
  const [galat, setGalat] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  // Indikator penyimpanan toolbar editor: setiap perubahan
  // ditandai "Menyimpan…" lalu "Tersimpan" beserta jamnya.
  const [statusSimpan, setStatusSimpan] = useState<
    "tersimpan" | "menyimpan"
  >("tersimpan");
  const [waktuSimpan, setWaktuSimpan] = useState<number | null>(null);
  // Panduan awal pengguna pertama kali; tidak tampil lagi setelah
  // ditutup (penanda di localStorage perangkat pengguna).
  const [tampilPanduan, setTampilPanduan] = useState(
    () => localStorage.getItem("rakitweb:panduan-awal") !== "selesai",
  );
  function tutupPanduan() {
    try {
      localStorage.setItem("rakitweb:panduan-awal", "selesai");
    } catch {
      // Penanda gagal disimpan: panduan tetap ditutup sesi ini.
    }
    setTampilPanduan(false);
  }
  const [pesanCadangan, setPesanCadangan] = useState("");
  // Dialog konfirmasi di dalam aplikasi (pengganti window.confirm
  // yang pada sebagian lingkungan tidak tampil sehingga tindakan
  // hapus tampak tidak bereaksi).
  const [konfirmasi, setKonfirmasi] = useState<{
    judul: string;
    pesan: string;
    labelYa: string;
    onYa: () => void;
  } | null>(null);
  const [, setVersiRiwayat] = useState(0);
  // Riwayat undo/redo susunan+isi blok (snapshot Blok[], maks 50).
  const riwayat = useRef<{
    undo: Blok[][];
    redo: Blok[][];
    terakhir: Blok[] | null;
    waktu: number;
  }>({ undo: [], redo: [], terakhir: null, waktu: 0 });
  const abaikanRiwayat = useRef(false);
  const [html, setHtml] = useState("");

  useEffect(() => {
    let aktif = true;
    init()
      .then(() => {
        if (!aktif) return;
        setMesinSiap(true);
      })
      .catch((e: unknown) => {
        if (aktif) setGalat(String(e));
      });
    return () => {
      aktif = false;
    };
  }, []);

  // Hitung mundur hidup di semua pratinjau (kanvas, galeri,
  // pratinjau penuh): mesin menandai blok dengan data-rw-countdown
  // berisi tanggal target ISO dan span data-rw-cd per satuan;
  // di sini angkanya diperbarui tiap detik.
  useEffect(() => {
    function perbarui() {
      const sekarang = Date.now();
      document
        .querySelectorAll<HTMLElement>("[data-rw-countdown]")
        .forEach((elemen) => {
          const target = Date.parse(
            elemen.getAttribute("data-rw-countdown") ?? "",
          );
          if (Number.isNaN(target)) return;
          const selisih = Math.max(0, target - sekarang);
          const nilai: Record<string, number> = {
            hari: Math.floor(selisih / 86_400_000),
            jam: Math.floor(selisih / 3_600_000) % 24,
            menit: Math.floor(selisih / 60_000) % 60,
            detik: Math.floor(selisih / 1_000) % 60,
          };
          for (const [satuan, angka] of Object.entries(nilai)) {
            const span = elemen.querySelector(
              `[data-rw-cd="${satuan}"]`,
            );
            if (span) span.textContent = String(angka).padStart(2, "0");
          }
        });
    }
    perbarui();
    const interval = window.setInterval(perbarui, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Pulihkan editor proyek dari alamat #/proyek/<id> setelah
  // halaman dimuat ulang.
  useEffect(() => {
    if (sudahPulih.current) return;
    sudahPulih.current = true;
    const cocok = window.location.hash.match(/^#\/proyek\/(.+)$/);
    if (!cocok) return;
    const proyek = proyekSemua.find((p) => p.id === cocok[1]);
    if (proyek) bukaProyek(proyek);
    // Hanya sekali saat aplikasi pertama dimuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dokumen: Dokumen = useMemo(
    () => ({
      judul: proyekAktif?.nama ?? "Halaman",
      tema: temaDariId(proyekAktif?.temaId).tema,
      blok: daftarBlok.map((b) => b.blok),
    }),
    [daftarBlok, proyekAktif],
  );

  // Satu panggilan besar ke Wasm per perubahan dokumen (AGENTS.md #4).
  useEffect(() => {
    if (!mesinSiap) return;
    setHtml(render(JSON.stringify(dokumen)));
  }, [mesinSiap, dokumen]);

  // Parallax visual di pratinjau: logika yang sama dengan script
  // tertanam di file ekspor (SKRIP_PARALLAX di crates/engine) —
  // geser posisi background blok data-parallax mengikuti scroll via
  // requestAnimationFrame, hormati prefers-reduced-motion, di layar
  // sempit geraknya dilembutkan separuh.
  const refPratinjau = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wadah = refPratinjau.current;
    if (!wadah || !html) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const faktor: Record<string, number> = {
      pelan: 0.06,
      sedang: 0.12,
      cepat: 0.2,
    };
    const elemen = Array.from(
      wadah.querySelectorAll<HTMLElement>("[data-parallax]"),
    );
    if (elemen.length === 0) return;
    for (const el of elemen) {
      el.style.backgroundSize = "100% 140%";
      el.style.backgroundPosition = "50% 50%";
    }
    let terjadwal = false;
    const gambar = () => {
      terjadwal = false;
      const lembut = window.innerWidth < 640 ? 0.5 : 1;
      const tengahLayar = window.innerHeight / 2;
      for (const el of elemen) {
        const kotak = el.getBoundingClientRect();
        if (kotak.bottom < 0 || kotak.top > window.innerHeight) continue;
        const jarak =
          (kotak.top + kotak.height / 2 - tengahLayar) /
          window.innerHeight;
        const f =
          (faktor[el.getAttribute("data-parallax") ?? "pelan"] ??
            faktor.pelan) * lembut;
        el.style.backgroundPosition = `50% ${(50 + jarak * f * 100).toFixed(2)}%`;
      }
    };
    const mintaGambar = () => {
      if (!terjadwal) {
        terjadwal = true;
        requestAnimationFrame(gambar);
      }
    };
    // capture=true: ikut menangkap scroll wadah pratinjau.
    document.addEventListener("scroll", mintaGambar, true);
    window.addEventListener("resize", mintaGambar);
    mintaGambar();
    return () => {
      document.removeEventListener("scroll", mintaGambar, true);
      window.removeEventListener("resize", mintaGambar);
    };
  }, [html, modePratinjau, tampilan]);

  /** Ekspor satu file HTML mandiri dari mesin yang sama, lalu unduh. */
  function eksporHtml() {
    if (!mesinSiap) return;
    const berkas = ekspor(JSON.stringify(dokumen));
    const namaBerkas =
      dokumen.judul
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "halaman";
    const url = URL.createObjectURL(
      new Blob([berkas], { type: "text/html;charset=utf-8" }),
    );
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = `${namaBerkas}.html`;
    tautan.click();
    URL.revokeObjectURL(url);
    setPesanCadangan(
      `Berhasil diekspor sebagai ${namaBerkas}.html — file terunduh ke perangkatmu dan dapat dibuka di peramban mana pun.`,
    );
  }

  useEffect(() => {
    if (!pesanCadangan) return;
    const t = setTimeout(() => setPesanCadangan(""), 7000);
    return () => clearTimeout(t);
  }, [pesanCadangan]);

  useEffect(() => {
    if (!modePratinjau) return;
    const saatTombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModePratinjau(false);
    };
    window.addEventListener("keydown", saatTombol);
    return () => window.removeEventListener("keydown", saatTombol);
  }, [modePratinjau]);

  const terpilih = daftarBlok.find((b) => b.id === idTerpilih) ?? null;

  // Sorotan blok terpilih di kanvas editor: garis tepi indigo +
  // label nama blok melayang. Hanya lapisan editor — HTML hasil
  // mesin (dan file ekspor) tidak berubah.
  useEffect(() => {
    const pratinjau = refPratinjau.current;
    const bungkus = refBungkusKanvas.current;
    if (!pratinjau || modePratinjau || tampilan !== "editor") {
      setLabelSorotan(null);
      return;
    }
    const elemenBlok = Array.from(
      pratinjau.querySelectorAll<HTMLElement>("[data-rw-indeks]"),
    );
    for (const el of elemenBlok) {
      const anak = el.firstElementChild as HTMLElement | null;
      if (anak) anak.style.boxShadow = "";
    }
    const indeks = daftarBlok.findIndex((b) => b.id === idTerpilih);
    const sasaran =
      indeks >= 0
        ? (elemenBlok[indeks]?.firstElementChild as HTMLElement | null)
        : null;
    if (!sasaran || !bungkus) {
      setLabelSorotan(null);
      return;
    }
    sasaran.style.boxShadow = "inset 0 0 0 2px #6366F1";
    // Pemandu kolom Baris terpilih (lapisan editor saja): batas
    // putus-putus per kolom dan penanda kolom kosong, agar struktur
    // kolom terbaca dan kolom kosong tidak hilang dari pandangan.
    for (const kolom of Array.from(
      pratinjau.querySelectorAll<HTMLElement>(".rw-kolom"),
    )) {
      kolom.style.outline = "";
      kolom.style.minHeight = "";
      kolom.querySelector(".rw-penanda-kosong")?.remove();
    }
    if (daftarBlok[indeks].blok.jenis === "baris") {
      for (const kolom of Array.from(
        sasaran.querySelectorAll<HTMLElement>(".rw-kolom"),
      )) {
        kolom.style.outline = "1px dashed rgba(99,102,241,.65)";
        kolom.style.outlineOffset = "-1px";
        kolom.style.minHeight = "56px";
        if (kolom.childElementCount === 0) {
          const penanda = document.createElement("p");
          penanda.className = "rw-penanda-kosong";
          penanda.textContent =
            "Kolom kosong — isi dari panel pengaturan di kanan";
          penanda.style.cssText =
            "margin:12px;font-size:13px;color:#6366F1;text-align:center";
          kolom.appendChild(penanda);
        }
      }
    }
    const kotak = sasaran.getBoundingClientRect();
    const kotakBungkus = bungkus.getBoundingClientRect();
    setLabelSorotan({
      atas: kotak.top - kotakBungkus.top,
      kiri: kotak.left - kotakBungkus.left,
      teks: labelBlok(daftarBlok[indeks].blok),
    });
    if (gulirKeTerpilih.current) {
      gulirKeTerpilih.current = false;
      sasaran.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [html, idTerpilih, daftarBlok, ukuran, modePratinjau, tampilan]);

  useEffect(() => {
    const snapshot = daftarBlok.map((b) => structuredClone(b.blok));
    const r = riwayat.current;
    if (abaikanRiwayat.current) {
      abaikanRiwayat.current = false;
      r.terakhir = snapshot;
      return;
    }
    if (r.terakhir === null) {
      r.terakhir = snapshot;
      return;
    }
    if (JSON.stringify(r.terakhir) === JSON.stringify(snapshot)) return;
    const sekarang = Date.now();
    // Ketikan beruntun dalam 700ms digabung jadi satu langkah undo.
    if (sekarang - r.waktu > 700) {
      r.undo.push(r.terakhir);
      if (r.undo.length > 50) r.undo.shift();
      r.redo = [];
      r.waktu = sekarang;
      setVersiRiwayat((v) => v + 1);
    }
    r.terakhir = snapshot;
  }, [daftarBlok]);

  function terapkanRiwayat(target: Blok[]) {
    abaikanRiwayat.current = true;
    const dibungkus = target.map((b) => bungkus(structuredClone(b)));
    setDaftarBlok(dibungkus);
    // Pertahankan pilihan pada posisi yang sama bila bloknya ada.
    const indeks = daftarBlok.findIndex((b) => b.id === idTerpilih);
    setIdTerpilih(
      indeks >= 0 && dibungkus.length > 0
        ? dibungkus[Math.min(indeks, dibungkus.length - 1)].id
        : null,
    );
    setVersiRiwayat((v) => v + 1);
  }

  function undo() {
    const r = riwayat.current;
    const target = r.undo.pop();
    if (!target) return;
    r.redo.push(daftarBlok.map((b) => structuredClone(b.blok)));
    terapkanRiwayat(target);
    setPesanCadangan("Perubahan terakhir diurungkan.");
  }

  function redo() {
    const r = riwayat.current;
    const target = r.redo.pop();
    if (!target) return;
    r.undo.push(daftarBlok.map((b) => structuredClone(b.blok)));
    terapkanRiwayat(target);
    setPesanCadangan("Perubahan diulangi kembali.");
  }

  // Pintasan Ctrl/Cmd+Z (undo) dan Ctrl/Cmd+Shift+Z / Ctrl+Y (redo).
  // Di dalam isian teks, undo bawaan peramban yang berlaku.
  useEffect(() => {
    const saatTombol = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const sasaran = e.target as HTMLElement | null;
      if (
        sasaran &&
        (sasaran.tagName === "INPUT" ||
          sasaran.tagName === "TEXTAREA" ||
          sasaran.tagName === "SELECT" ||
          sasaran.isContentEditable)
      ) {
        return;
      }
      const tombol = e.key.toLowerCase();
      if (tombol === "z" && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if (tombol === "z") {
        e.preventDefault();
        undo();
      } else if (tombol === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", saatTombol);
    return () => window.removeEventListener("keydown", saatTombol);
  });

  function tambahBlok(jenis: Blok["jenis"]) {
    const baru = bungkus(blokBaru(jenis));
    setDaftarBlok((lama) => {
      // Sisip setelah blok terpilih; bila yang terpilih footer atau
      // tidak ada pilihan, sisip sebelum footer pertama agar blok
      // baru tidak terkubur di bawah footer.
      const iTerpilih = lama.findIndex((b) => b.id === idTerpilih);
      const terpilihFooter =
        iTerpilih >= 0 &&
        (lama[iTerpilih].blok.jenis === "footer" ||
          lama[iTerpilih].blok.jenis === "footer-kolom");
      let posisi: number;
      if (iTerpilih >= 0 && !terpilihFooter) {
        posisi = iTerpilih + 1;
      } else {
        const iFooter = lama.findIndex(
          (b) =>
            b.blok.jenis === "footer" || b.blok.jenis === "footer-kolom",
        );
        posisi = iFooter >= 0 ? iFooter : lama.length;
      }
      const salin = [...lama];
      salin.splice(posisi, 0, baru);
      return salin;
    });
    gulirKeTerpilih.current = true;
    setIdTerpilih(baru.id);
  }

  function ubahBlok(id: number, blok: Blok) {
    setDaftarBlok((lama) =>
      lama.map((b) => (b.id === id ? { ...b, blok } : b)),
    );
  }

  function hapusBlok(id: number) {
    const target = daftarBlok.find((b) => b.id === id);
    setKonfirmasi({
      judul: "Hapus blok ini?",
      pesan:
        `Blok "${target ? labelBlok(target.blok) : ""}" akan dihapus dari halaman. ` +
        "Tindakan ini dapat dibatalkan dengan Undo (Ctrl+Z).",
      labelYa: "Ya, Hapus Blok",
      onYa: () => {
        setDaftarBlok((lama) => lama.filter((b) => b.id !== id));
        if (idTerpilih === id) setIdTerpilih(null);
      },
    });
  }

  function duplikatBlok(id: number) {
    const i = daftarBlok.findIndex((b) => b.id === id);
    if (i < 0) return;
    const blokSalinan = structuredClone(daftarBlok[i].blok);
    const nomor =
      daftarBlok.filter((b) =>
        (b.blok.labelEditor ?? "").startsWith("Salinan"),
      ).length + 1;
    blokSalinan.labelEditor =
      nomor === 1 ? "Salinan" : `Salinan ${nomor}`;
    const salinan = bungkus(blokSalinan);
    setDaftarBlok((lama) => {
      const hasil = [...lama];
      hasil.splice(i + 1, 0, salinan);
      return hasil;
    });
    gulirKeTerpilih.current = true;
    setIdTerpilih(salinan.id);
  }

  function geserBlok(id: number, arah: -1 | 1) {
    setDaftarBlok((lama) => {
      const i = lama.findIndex((b) => b.id === id);
      const j = i + arah;
      if (i < 0 || j < 0 || j >= lama.length) return lama;
      const salin = [...lama];
      const [item] = salin.splice(i, 1);
      salin.splice(j, 0, item);
      return salin;
    });
  }

  function aturUlangContoh() {
    setKonfirmasi({
      judul: "Atur ulang ke contoh awal?",
      pesan:
        "Susunan blok dan tema saat ini akan diganti dengan contoh awal. " +
        "Tindakan ini dapat dibatalkan dengan Undo (Ctrl+Z).",
      labelYa: "Ya, Atur Ulang",
      onYa: () => {
        const segar = BLOK_AWAL.map((b) =>
          bungkus(structuredClone(b.blok)),
        );
        setDaftarBlok(segar);
        aturTema("ungu");
        setIdTerpilih(segar[0]?.id ?? null);
      },
    });
  }

  // Simpan daftar proyek setiap ada perubahan (buat/hapus/tema/nama).
  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_PROYEK, JSON.stringify(proyekSemua));
      setGalatSimpan("");
      setStatusSimpan("tersimpan");
      setWaktuSimpan(Date.now());
    } catch {
      setGalatSimpan(
        "Penyimpanan browser gagal (kemungkinan kuota localStorage penuh). " +
          "Perubahan terakhir mungkin tidak tersimpan — unduh cadangan JSON proyekmu dari dashboard, lalu hapus proyek atau gambar besar yang tidak diperlukan.",
      );
    }
  }, [proyekSemua]);

  // Autosave editor per proyek: perubahan susunan/isi langsung
  // tersimpan ke proyek aktif + cap "terakhir diubah".
  useEffect(() => {
    if (abaikanSimpan.current) {
      abaikanSimpan.current = false;
      return;
    }
    if (!idProyekAktif) return;
    setStatusSimpan("menyimpan");
    const blok = daftarBlok.map((b) => b.blok);
    setProyekSemua((lama) =>
      lama.map((p) =>
        p.id === idProyekAktif
          ? { ...p, blok, diubah: Date.now() }
          : p,
      ),
    );
  }, [daftarBlok, idProyekAktif]);

  function bukaProyek(proyek: Proyek) {
    abaikanSimpan.current = true;
    abaikanRiwayat.current = true;
    riwayat.current = { undo: [], redo: [], terakhir: null, waktu: 0 };
    setVersiRiwayat((v) => v + 1);
    setIdProyekAktif(proyek.id);
    setDaftarBlok(proyek.blok.map((b) => bungkus(structuredClone(b))));
    setIdTerpilih(null);
    setTampilan("editor");
    // Alamat per proyek: muat ulang halaman kembali ke editor ini.
    window.history.replaceState(null, "", `#/proyek/${proyek.id}`);
  }

  function buatProyek(nama: string, temaId: string, blok: Blok[]) {
    const proyek: Proyek = {
      id: `proyek-${Date.now()}`,
      nama,
      temaId,
      diubah: Date.now(),
      blok: structuredClone(blok),
    };
    setProyekSemua((lama) => [...lama, proyek]);
    bukaProyek(proyek);
  }

  function duplikatProyek(proyek: Proyek) {
    const salinan: Proyek = {
      id: `proyek-${Date.now()}`,
      nama: `${proyek.nama} Salinan`,
      temaId: proyek.temaId,
      diubah: Date.now(),
      blok: structuredClone(proyek.blok),
    };
    setProyekSemua((lama) => [...lama, salinan]);
    setPesanCadangan(
      `Proyek "${proyek.nama}" diduplikat menjadi "${salinan.nama}".`,
    );
  }

  function hapusProyek(proyek: Proyek) {
    setKonfirmasi({
      judul: "Hapus proyek ini?",
      pesan: `Proyek "${proyek.nama}" dan susunan bloknya akan terhapus dari browser ini dan tidak bisa dikembalikan. Unduh cadangan JSON terlebih dahulu bila masih diperlukan.`,
      labelYa: "Ya, Hapus Proyek",
      onYa: () => {
        setProyekSemua((lama) => lama.filter((p) => p.id !== proyek.id));
        if (idProyekAktif === proyek.id) setIdProyekAktif(null);
      },
    });
  }

  /** Unduh cadangan satu proyek sebagai file JSON. */
  function unduhCadangan(proyek: Proyek) {
    const cadangan: CadanganProyek = {
      format: "rakitweb-proyek",
      versi: 1,
      diekspor: new Date().toISOString(),
      proyek: {
        nama: proyek.nama,
        temaId: proyek.temaId,
        blok: structuredClone(proyek.blok),
      },
    };
    const namaBerkas =
      proyek.nama
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "proyek";
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(cadangan, null, 2)], {
        type: "application/json;charset=utf-8",
      }),
    );
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = `${namaBerkas}.rakitweb.json`;
    tautan.click();
    URL.revokeObjectURL(url);
    setPesanCadangan(
      `Cadangan proyek "${proyek.nama}" diunduh sebagai ${namaBerkas}.rakitweb.json.`,
    );
  }

  /** Impor file cadangan JSON menjadi proyek baru setelah validasi. */
  async function imporCadangan(berkas: File) {
    const hasil = bacaCadangan(await berkas.text());
    if ("galat" in hasil) {
      setPesanCadangan(`Impor gagal: ${hasil.galat}`);
      return;
    }
    const proyek: Proyek = {
      id: `proyek-${Date.now()}`,
      nama: hasil.proyek.nama,
      temaId: hasil.proyek.temaId,
      diubah: Date.now(),
      blok: structuredClone(hasil.proyek.blok),
    };
    setProyekSemua((lama) => [...lama, proyek]);
    setPesanCadangan(
      `Proyek "${proyek.nama}" berhasil diimpor sebagai proyek baru.`,
    );
    bukaProyek(proyek);
  }

  function aturTema(temaId: string) {
    if (!idProyekAktif) return;
    setProyekSemua((lama) =>
      lama.map((p) =>
        p.id === idProyekAktif
          ? { ...p, temaId, diubah: Date.now() }
          : p,
      ),
    );
  }

  function gantiNamaProyek(nama: string) {
    if (!idProyekAktif) return;
    setProyekSemua((lama) =>
      lama.map((p) => (p.id === idProyekAktif ? { ...p, nama } : p)),
    );
  }

  /* ── Drag-and-drop (dnd-kit) ────────────────────────────────────
   * Mouse: jarak aktivasi 4px agar klik tetap bekerja tetapi drag
   * segera terasa mengikuti kursor. Sentuh: tahan 200ms sebelum
   * drag aktif, sehingga geser biasa tetap menggulir panel/kanvas
   * dan tidak bertabrakan dengan scroll di HP. */
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Deteksi tabrakan mengikuti posisi kursor persis; closestCenter
  // hanya cadangan bila kursor di celah antar-blok.
  const deteksiTabrakan: CollisionDetection = (args) => {
    const diDalam = pointerWithin(args);
    return diDalam.length > 0 ? diDalam : closestCenter(args);
  };

  // Urutan berubah langsung saat blok diseret melewati blok lain,
  // sehingga susunan bergeser mengikuti gerakan (bukan menunggu
  // dilepas). Riwayat undo menggabungkan perubahan beruntun.
  function saatDragDiAtas(e: DragOverEvent) {
    const aktif = String(e.active.id);
    const tujuan = e.over ? String(e.over.id) : null;
    if (!tujuan || aktif === tujuan) return;
    if (!aktif.startsWith("blok:") || !tujuan.startsWith("blok:")) return;
    setDaftarBlok((lama) => {
      const dari = lama.findIndex((b) => idSusunan(b.id) === aktif);
      const ke = lama.findIndex((b) => idSusunan(b.id) === tujuan);
      if (dari < 0 || ke < 0 || dari === ke) return lama;
      return arrayMove(lama, dari, ke);
    });
  }

  function saatDragMulai(e: DragStartEvent) {
    setSedangDrag(String(e.active.id));
    // Di HP laci kiri menutupi kanvas; tutup saat seretan dimulai
    // agar posisi jatuhnya terlihat.
    if (window.innerWidth < 768) setPanelKiriTerbuka(false);
  }

  /**
   * Saat blok palet diseret di atas kanvas, tentukan posisi sisip
   * antarblok terdekat dari kursor dan tampilkan garis sisipnya,
   * sehingga blok jatuh persis di posisi yang dituju.
   */
  function saatDragBergerak(e: DragMoveEvent) {
    const aktif = String(e.active.id);
    const tujuan = e.over ? String(e.over.id) : null;
    if (!aktif.startsWith("palet:") || tujuan !== "kanvas") {
      if (garisSisipRef.current) setGarisSisip(null);
      return;
    }
    const pratinjau = refPratinjau.current;
    const bungkus = refBungkusKanvas.current;
    const kejadian = e.activatorEvent as PointerEvent | undefined;
    if (!pratinjau || !bungkus || !kejadian) return;
    const yKursor = kejadian.clientY + e.delta.y;
    const kotakBungkus = bungkus.getBoundingClientRect();
    const kotakPratinjau = pratinjau.getBoundingClientRect();
    const elemenBlok = Array.from(
      pratinjau.querySelectorAll<HTMLElement>("[data-rw-indeks]"),
    )
      .map((el) => el.firstElementChild as HTMLElement | null)
      .filter((el): el is HTMLElement => el !== null);
    let indeks = elemenBlok.length;
    let atas = kotakPratinjau.bottom - kotakBungkus.top;
    for (let i = 0; i < elemenBlok.length; i++) {
      const kotak = elemenBlok[i].getBoundingClientRect();
      if (yKursor < kotak.top + kotak.height / 2) {
        indeks = i;
        atas = kotak.top - kotakBungkus.top;
        break;
      }
    }
    setGarisSisip({
      indeks,
      atas,
      kiri: kotakPratinjau.left - kotakBungkus.left,
      lebar: kotakPratinjau.width,
    });
  }

  function saatDragSelesai(e: DragEndEvent) {
    setSedangDrag(null);
    setGarisSisip(null);
    const aktif = String(e.active.id);
    const tujuan = e.over ? String(e.over.id) : null;
    if (!tujuan) return;

    if (aktif.startsWith("palet:")) {
      // Blok baru dari panel kiri: jatuh di atas blok susunan =
      // sisip sebelum blok itu; jatuh di kanvas = sisip di posisi
      // garis sisip antarblok terdekat dari kursor.
      const jenis = aktif.slice("palet:".length) as Blok["jenis"];
      const baru = bungkus(blokBaru(jenis));
      const sisipKanvas =
        tujuan === "kanvas" ? garisSisipRef.current : null;
      setDaftarBlok((lama) => {
        if (tujuan.startsWith("blok:")) {
          const i = lama.findIndex(
            (b) => idSusunan(b.id) === tujuan,
          );
          if (i >= 0) {
            const salin = [...lama];
            salin.splice(i, 0, baru);
            return salin;
          }
        }
        if (sisipKanvas) {
          const salin = [...lama];
          salin.splice(
            Math.min(sisipKanvas.indeks, salin.length),
            0,
            baru,
          );
          return salin;
        }
        return [...lama, baru];
      });
      setGarisSisip(null);
      gulirKeTerpilih.current = true;
      setIdTerpilih(baru.id);
      return;
    }

    if (aktif.startsWith("blok:") && tujuan.startsWith("blok:")) {
      // Ubah urutan blok yang sudah ada di halaman.
      setDaftarBlok((lama) => {
        const dari = lama.findIndex((b) => idSusunan(b.id) === aktif);
        const ke = lama.findIndex((b) => idSusunan(b.id) === tujuan);
        if (dari < 0 || ke < 0 || dari === ke) return lama;
        return arrayMove(lama, dari, ke);
      });
    }
  }

  const labelDrag = (() => {
    if (!sedangDrag) return null;
    if (sedangDrag.startsWith("palet:")) {
      const jenis = sedangDrag.slice("palet:".length);
      return DAFTAR_BLOK.find((b) => b.jenis === jenis)?.label ?? jenis;
    }
    const b = daftarBlok.find((x) => idSusunan(x.id) === sedangDrag);
    return b ? labelBlok(b.blok) : null;
  })();

  const modalKonfirmasi = konfirmasi ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={konfirmasi.judul}
      onClick={() => setKonfirmasi(null)}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-slate-800">
          {konfirmasi.judul}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {konfirmasi.pesan}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={() => setKonfirmasi(null)}
            className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            autoFocus
            onClick={() => {
              const aksi = konfirmasi.onYa;
              setKonfirmasi(null);
              aksi();
            }}
            className="flex-1 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-500"
          >
            {konfirmasi.labelYa}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const bannerStatus = (
    <>
      {galatSimpan && (
        <p
          role="alert"
          className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm font-medium text-red-700"
        >
          ⚠ {galatSimpan}
        </p>
      )}
      {pesanCadangan && (
        <p className="border-b border-indigo-100 bg-indigo-50 px-6 py-3 text-sm font-medium text-indigo-800">
          {pesanCadangan}
        </p>
      )}
    </>
  );

  if (tampilan !== "editor" || !proyekAktif) {
    return (
      <div className="min-h-screen bg-slate-100">
        {modalKonfirmasi}
        {modalMulai && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Buat website baru"
            onClick={() => setModalMulai(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-bold text-slate-800">
                Buat Website Baru
              </h2>
              <label className="mt-4 block">
                <span className="mb-1 block text-sm font-medium text-slate-600">
                  Nama website
                </span>
                <input
                  autoFocus
                  value={namaBaru}
                  onChange={(e) => setNamaBaru(e.target.value)}
                  placeholder="Mis. Toko Berkah, Portofolio Saya…"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-100"
                />
              </label>
              <p className="mt-4 text-sm font-medium text-slate-600">
                Mau mulai dari mana?
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setModalMulai(false);
                    setTampilan("galeri");
                  }}
                  className="rounded-2xl border-2 border-[#6366F1] bg-indigo-50 p-4 text-left transition hover:bg-indigo-100"
                >
                  <span className="text-2xl">🎨</span>
                  <span className="mt-1 block font-bold text-slate-800">
                    Mulai dari Template
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-slate-500">
                    Paling mudah: pilih desain siap pakai, lalu ganti
                    isinya.
                  </span>
                </button>
                <button
                  onClick={() => {
                    setModalMulai(false);
                    buatProyek(
                      namaBaru.trim() || "Website Baru",
                      "indigo",
                      [],
                    );
                    setNamaBaru("");
                  }}
                  className="rounded-2xl border border-slate-200 p-4 text-left transition hover:border-[#6366F1] hover:bg-indigo-50"
                >
                  <span className="text-2xl">📄</span>
                  <span className="mt-1 block font-bold text-slate-800">
                    Halaman Kosong
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-slate-500">
                    Susun sendiri dari blok, satu per satu.
                  </span>
                </button>
              </div>
              <button
                onClick={() => setModalMulai(false)}
                className="mt-4 w-full rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}
        {bannerStatus}
        {tampilPanduan && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan awal RakitWeb"
            onClick={tutupPanduan}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-bold text-slate-800">
                Selamat datang di RakitWeb 👋
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Bikin website sendiri dari blok, tanpa menulis kode.
                Tiga langkah saja:
              </p>
              <ol className="mt-4 space-y-3 text-sm text-slate-700">
                <li>
                  <strong>1. Pilih template</strong> — atau mulai dari
                  halaman kosong, lewat tombol Buat Website Baru.
                </li>
                <li>
                  <strong>2. Klik teks untuk menyunting</strong> —
                  seret blok untuk menambah dan mengatur urutan;
                  semua tersimpan otomatis.
                </li>
                <li>
                  <strong>3. Pratinjau lalu ekspor</strong> — lihat
                  tampilan pengunjung, lalu unduh sebagai satu file
                  HTML.
                </li>
              </ol>
              <button
                autoFocus
                onClick={tutupPanduan}
                className="mt-5 w-full rounded-full bg-[#6366F1] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
              >
                Mulai Membuat Website
              </button>
              <button
                onClick={tutupPanduan}
                className="mt-2 w-full rounded-full px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-50"
              >
                Lewati
              </button>
            </div>
          </div>
        )}
        <div
          className={
            pratinjauTemplateTerbuka ? "hidden sm:block" : undefined
          }
        >
          <KepalaNavigasi
            tampilan={tampilan === "galeri" ? "galeri" : "dashboard"}
            onPindah={setTampilan}
            onBuatBaru={() => setModalMulai(true)}
          />
        </div>
        {tampilan === "galeri" ? (
          <GaleriTemplate
            mesinSiap={mesinSiap}
            onPratinjauBerubah={setPratinjauTemplateTerbuka}
            onPakai={(t) =>
              buatProyek(namaBaru.trim() || t.nama, t.temaId, t.blok)
            }
          />
        ) : (
          <Dashboard
            proyekSemua={proyekSemua}
            mesinSiap={mesinSiap}
            onBuka={bukaProyek}
            onDuplikat={duplikatProyek}
            onHapus={hapusProyek}
            onCadangan={unduhCadangan}
            onImpor={imporCadangan}
            onBuatBaru={() => setModalMulai(true)}
            onKeGaleri={() => setTampilan("galeri")}
          />
        )}
        <p
          className={`px-6 pb-6 text-center text-[11px] text-slate-400 ${
            pratinjauTemplateTerbuka ? "hidden sm:block" : ""
          }`}
        >
          Proyek tersimpan otomatis di browser ini.
          {galat ? ` Editor gagal disiapkan: ${galat}` : ""}
        </p>
      </div>
    );
  }

  if (modePratinjau) {
    return (
      <div className="flex h-screen flex-col bg-slate-200">
        <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5 md:gap-4 md:px-4">
          <button
            onClick={() => setModePratinjau(false)}
            className="rounded-full border border-slate-200 px-3 py-1 text-sm font-medium text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1]"
          >
            ← Kembali ke Editor
          </button>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 md:flex-none">
            Pratinjau — {proyekAktif.nama}
          </span>
          <div className="mx-auto hidden rounded-full bg-slate-100 p-1 text-sm md:flex">
            {(
              [
                ["hp", "HP"],
                ["tablet", "Tablet"],
                ["desktop", "Desktop"],
              ] as [UkuranPratinjau, string][]
            ).map(([nilai, label]) => (
              <button
                key={nilai}
                onClick={() => setUkuran(nilai)}
                className={`rounded-full px-3 py-1 font-medium transition ${
                  ukuran === nilai
                    ? "bg-[#6366F1] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={eksporHtml}
            disabled={!mesinSiap}
            title="Unduh halaman ini sebagai satu file HTML mandiri"
            className="rounded-full bg-[#F59E0B] px-4 py-1.5 text-sm font-bold text-slate-900 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Ekspor HTML
          </button>
        </header>
        {bannerStatus}
        <main className="min-h-0 flex-1 overflow-y-auto p-6">
          {galat ? (
            <p className="mx-auto max-w-xl rounded-xl bg-red-50 p-4 text-red-700">
              Editor gagal disiapkan: {galat}
            </p>
          ) : daftarBlok.length === 0 ? (
            <div
              className="mx-auto flex min-h-[calc(100dvh-10rem)] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-white px-6 py-16 text-center shadow-sm transition-[max-width] duration-300"
              style={{ maxWidth: LEBAR_PRATINJAU[ukuran] }}
            >
              <span aria-hidden className="text-5xl">🧩</span>
              <h2 className="mt-4 text-xl font-extrabold text-slate-800">
                Kanvas kosong Anda siap diisi
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                Halaman ini belum memiliki blok. Tambahkan blok pertama
                untuk mulai menyusun halaman — misalnya Hero sebagai
                sambutan, atau Navbar sebagai menu atas.
              </p>
              <button
                onClick={() => setPanelKiriTerbuka(true)}
                className="mt-6 rounded-full bg-[#6366F1] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-indigo-500 md:hidden"
              >
                + Tambah Blok Pertama
              </button>
              <p className="mt-6 hidden text-sm font-medium text-slate-500 md:block">
                Seret atau klik blok dari panel kiri untuk memulai.
              </p>
            </div>
          ) : (
            <div
              ref={refPratinjau}
              className="mx-auto w-full bg-white shadow-md transition-[max-width] duration-300 [container-type:inline-size]"
              style={{ maxWidth: LEBAR_PRATINJAU[ukuran] }}
              // HTML keluaran mesin render kita sendiri; teks pengguna
              // sudah di-escape di sisi Rust (lihat crates/engine).
              dangerouslySetInnerHTML={{
                __html: html || "<p>Menyiapkan halaman…</p>",
              }}
            />
          )}
          <p className="mt-4 text-center text-[11px] text-slate-500">
            Tampilan pengunjung — hasil render mesin yang sama dengan
            file ekspor. Tekan Esc untuk kembali ke editor.
          </p>
        </main>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={deteksiTabrakan}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      autoScroll={{ threshold: { x: 0.15, y: 0.15 }, acceleration: 12 }}
      onDragStart={saatDragMulai}
      onDragOver={saatDragDiAtas}
      onDragMove={saatDragBergerak}
      onDragEnd={saatDragSelesai}
      onDragCancel={() => {
        setSedangDrag(null);
        setGarisSisip(null);
      }}
    >
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-100">
      {modalKonfirmasi}
      {/* ── Toolbar atas ─────────────────────────────────────────── */}
      <header className="relative flex shrink-0 flex-wrap items-center gap-1.5 border-b border-slate-200 bg-white px-2 py-2 md:gap-x-4 md:gap-y-2 md:px-4 md:py-2.5">
        <button
          onClick={() => setPanelKiriTerbuka(true)}
          aria-label="Buka panel blok"
          title="Tambah dan atur blok"
          className="flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-slate-200 px-3 text-sm font-bold text-slate-700 md:hidden"
        >
          ☰ Blok
        </button>
        <div className="hidden items-baseline gap-2 md:flex">
          <span className="text-xl font-extrabold text-[#6366F1]">
            RakitWeb
          </span>
        </div>
        <button
          onClick={() => {
            window.history.replaceState(null, "", "#/");
            setTampilan("dashboard");
          }}
          aria-label="Kembali ke Dashboard"
          title="Kembali ke Dashboard"
          className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 px-2 text-sm font-medium text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1] md:px-3 md:py-1"
        >
          ←<span className="hidden md:inline">&nbsp;Dashboard</span>
        </button>
        <input
          value={proyekAktif.nama}
          onChange={(e) => gantiNamaProyek(e.target.value)}
          aria-label="Nama proyek"
          title="Nama proyek (bisa diganti)"
          className="min-w-0 flex-1 truncate rounded-lg border border-transparent px-1.5 py-1.5 text-sm font-semibold text-slate-700 outline-none transition hover:border-slate-200 focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-100 md:w-48 md:flex-none md:px-2 md:py-1"
        />
        <span
          role="status"
          aria-label={
            galatSimpan
              ? "Gagal menyimpan"
              : statusSimpan === "menyimpan"
                ? "Menyimpan"
                : "Tersimpan"
          }
          title="Perubahan tersimpan otomatis di browser ini"
          className={`flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full px-1 text-sm font-semibold md:min-h-0 md:min-w-0 md:px-2.5 md:py-1 md:text-xs ${
            galatSimpan
              ? "bg-red-50 text-red-600"
              : statusSimpan === "menyimpan"
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <span aria-hidden="true">
            {galatSimpan ? "⚠" : statusSimpan === "menyimpan" ? "…" : "✓"}
          </span>
          <span className="hidden md:inline">
            {galatSimpan
              ? " Gagal menyimpan"
              : statusSimpan === "menyimpan"
                ? " Menyimpan…"
                : ` Tersimpan${
                    waktuSimpan
                      ? ` ${new Date(waktuSimpan).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
                      : ""
                  }`}
          </span>
        </span>

        <div className="mx-auto hidden rounded-full bg-slate-100 p-1 text-sm md:flex">
          {(
            [
              ["hp", "HP"],
              ["tablet", "Tablet"],
              ["desktop", "Desktop"],
            ] as [UkuranPratinjau, string][]
          ).map(([nilai, label]) => (
            <button
              key={nilai}
              onClick={() => setUkuran(nilai)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                ukuran === nilai
                  ? "bg-[#6366F1] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden gap-1 md:flex">
          <button
            onClick={undo}
            disabled={riwayat.current.undo.length === 0}
            title="Urungkan perubahan terakhir (Ctrl+Z)"
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1] disabled:cursor-not-allowed disabled:opacity-40"
          >
            ↩ Undo
          </button>
          <button
            onClick={redo}
            disabled={riwayat.current.redo.length === 0}
            title="Ulangi perubahan yang diurungkan (Ctrl+Shift+Z)"
            className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1] disabled:cursor-not-allowed disabled:opacity-40"
          >
            ↪ Redo
          </button>
        </div>
        <button
          onClick={() => setModePratinjau(true)}
          aria-label="Pratinjau halaman"
          title="Lihat halaman seperti pengunjung melihatnya, layar penuh"
          className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full border border-[#6366F1] px-2 text-sm font-bold text-[#6366F1] transition hover:bg-indigo-50 md:min-h-0 md:min-w-0 md:px-4 md:py-1.5"
        >
          👁<span className="hidden md:inline">&nbsp;Pratinjau</span>
        </button>
        <button
          onClick={eksporHtml}
          disabled={!mesinSiap}
          title="Unduh halaman ini sebagai satu file HTML mandiri"
          className="flex min-h-10 shrink-0 items-center rounded-full bg-[#F59E0B] px-3 text-sm font-bold text-slate-900 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 md:min-h-0 md:px-4 md:py-1.5"
        >
          Ekspor<span className="hidden md:inline">&nbsp;HTML</span>
        </button>
        <button
          onClick={() => setMenuToolbarTerbuka((v) => !v)}
          aria-label="Menu lainnya"
          aria-expanded={menuToolbarTerbuka}
          title="Menu lainnya"
          className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-lg font-bold text-slate-600 md:hidden"
        >
          ⋮
        </button>
        {menuToolbarTerbuka && (
          <>
            <button
              aria-label="Tutup menu lainnya"
              onClick={() => setMenuToolbarTerbuka(false)}
              className="fixed inset-0 z-40 cursor-default md:hidden"
            />
            <div className="absolute top-full right-2 z-50 mt-1 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl md:hidden">
              <button
                onClick={() => { undo(); setMenuToolbarTerbuka(false); }}
                disabled={riwayat.current.undo.length === 0}
                className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ↩ Urungkan (Undo)
              </button>
              <button
                onClick={() => { redo(); setMenuToolbarTerbuka(false); }}
                disabled={riwayat.current.redo.length === 0}
                className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ↪ Ulangi (Redo)
              </button>
              <div className="my-2 border-t border-slate-100" />
              <p className="px-3 pt-1 pb-1.5 text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                Ukuran tampilan kanvas
              </p>
              <div className="flex rounded-full bg-slate-100 p-1 text-sm">
                {(
                  [
                    ["hp", "HP"],
                    ["tablet", "Tablet"],
                    ["desktop", "Desktop"],
                  ] as [UkuranPratinjau, string][]
                ).map(([nilai, label]) => (
                  <button
                    key={nilai}
                    onClick={() => setUkuran(nilai)}
                    className={`min-h-10 flex-1 rounded-full px-2 font-medium transition ${
                      ukuran === nilai
                        ? "bg-[#6366F1] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </header>

      {bannerStatus}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {panelKiriTerbuka && (
          <button
            aria-label="Tutup panel blok"
            onClick={() => setPanelKiriTerbuka(false)}
            className="absolute inset-0 z-30 bg-slate-900/40 md:hidden"
          />
        )}
        {/* ── Panel kiri: daftar blok + susunan halaman.
            Di HP menjadi laci geser dari kiri yang dapat disembunyikan. */}
        <aside
          className={`absolute inset-y-0 left-0 z-40 flex h-full min-h-0 w-72 max-w-[85vw] shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 md:static md:z-auto md:max-w-none md:translate-x-0 md:shadow-none ${
            panelKiriTerbuka ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-3 py-2 md:hidden">
            <span className="text-sm font-bold text-slate-700">Blok &amp; Susunan</span>
            <button
              onClick={() => setPanelKiriTerbuka(false)}
              aria-label="Sembunyikan panel blok"
              className="rounded-full border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-600"
            >
              ✕ Tutup
            </button>
          </div>
          <section className="shrink-0 border-b border-slate-100 p-3">
            <h2 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              Tambah Blok
            </h2>
            <input
              value={cariBlok}
              onChange={(e) => setCariBlok(e.target.value)}
              placeholder="Cari blok… mis. foto, harga, menu"
              aria-label="Cari blok"
              className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-100"
            />
            <div className="grid grid-cols-2 gap-2">
              {DAFTAR_BLOK.filter(
                (b) =>
                  `${b.label} ${b.deskripsi}`
                    .toLowerCase()
                    .includes(cariBlok.trim().toLowerCase()),
              ).map(({ jenis, label, ikon, deskripsi }) => (
                <BlokPalet
                  key={jenis}
                  jenis={jenis}
                  label={label}
                  ikon={ikon}
                  deskripsi={deskripsi}
                  onKlik={() => { tambahBlok(jenis); setPanelKiriTerbuka(false); }}
                />
              ))}
            </div>
            {DAFTAR_BLOK.every(
              (b) =>
                !`${b.label} ${b.deskripsi}`
                  .toLowerCase()
                  .includes(cariBlok.trim().toLowerCase()),
            ) && (
              <p className="mt-2 text-sm text-slate-400">
                Tidak ada blok yang cocok. Coba kata lain, mis. "foto"
                atau "tombol".
              </p>
            )}
            <p className="mt-2 text-[11px] leading-snug text-slate-400">
              Drag blok ke susunan/kanvas untuk menaruh di posisi yang
              dituju, atau klik untuk menambah setelah blok terpilih
              (sebelum footer).
            </p>
          </section>

          <section className="shrink-0 p-3">
            <h2 className="mb-2 shrink-0 text-xs font-bold tracking-wide text-slate-500 uppercase">
              Susunan Halaman
            </h2>
            <div className="pr-1">
            <AreaSusunan kosong={daftarBlok.length === 0}>
              <SortableContext
                items={daftarBlok.map((b) => idSusunan(b.id))}
                strategy={verticalListSortingStrategy}
              >
                <ul className="flex flex-col gap-1">
                  {daftarBlok.map((b, i) => (
                    <ItemSusunan
                      key={b.id}
                      item={b}
                      terpilih={b.id === idTerpilih}
                      pertama={i === 0}
                      terakhir={i === daftarBlok.length - 1}
                      onPilih={() => { setIdTerpilih(b.id); setPanelKiriTerbuka(false); }}
                      onGeser={(arah) => geserBlok(b.id, arah)}
                      onDuplikat={() => duplikatBlok(b.id)}
                      onHapus={() => hapusBlok(b.id)}
                    />
                  ))}
                </ul>
              </SortableContext>
              {daftarBlok.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-500">
                  Halaman masih kosong. Seret blok pertama Anda ke sini,
                  atau klik salah satu blok di atas — misalnya{" "}
                  <strong>Hero</strong> untuk sambutan.
                </p>
              )}
            </AreaSusunan>
            </div>
            <p className="mt-2 shrink-0 text-[11px] leading-snug text-slate-400">
              Seret pegangan ⠿ untuk mengubah urutan blok.
            </p>
          </section>

          <div className="sticky bottom-0 mt-auto shrink-0 border-t border-slate-100 bg-white p-3 text-[11px] text-slate-400">
            <p>Tersimpan otomatis di browser ini, per proyek.</p>
            <button
              onClick={aturUlangContoh}
              className="mt-1 font-medium underline-offset-2 hover:text-[#6366F1] hover:underline"
            >
              Atur ulang ke contoh awal
            </button>

          </div>
        </aside>

        {/* ── Kanvas tengah: pratinjau dari mesin Wasm ───────────── */}
        <KanvasJatuhan>
          <div
            ref={refBungkusKanvas}
            className={`relative ${daftarBlok.length === 0 ? "h-full" : ""}`}
          >
          {galat ? (
            <p className="mx-auto max-w-xl rounded-xl bg-red-50 p-4 text-red-700">
              Editor gagal disiapkan: {galat}
            </p>
          ) : daftarBlok.length === 0 ? (
            <div
              className="mx-auto flex h-full min-h-[calc(100dvh-8rem)] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-white px-6 py-16 text-center shadow-sm transition-[max-width] duration-300"
              style={{ maxWidth: LEBAR_PRATINJAU[ukuran] }}
            >
              <span aria-hidden className="text-5xl">🧩</span>
              <h2 className="mt-4 text-xl font-extrabold text-slate-800">
                Kanvas kosong Anda siap diisi
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                Halaman ini belum memiliki blok. Tambahkan blok pertama
                untuk mulai menyusun halaman — misalnya Hero sebagai
                sambutan, atau Navbar sebagai menu atas.
              </p>
              <button
                onClick={() => tambahBlok("hero")}
                className="mt-6 rounded-full bg-[#6366F1] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-indigo-500"
              >
                + Tambah Blok Pertama
              </button>
              <p className="mt-4 text-sm font-medium text-slate-500">
                Atau pilih blok lain dari panel blok.
              </p>
            </div>
          ) : (
            <div
              ref={refPratinjau}
              title="Klik teks untuk menyunting langsung; klik bagian lain untuk memilih bloknya"
              onClick={(e) => {
                const target = e.target as HTMLElement;
                const penanda = target.closest("[data-rw-indeks]");
                const indeks = penanda
                  ? Number(penanda.getAttribute("data-rw-indeks"))
                  : NaN;
                const tujuan = daftarBlok[indeks];
                if (tujuan) setIdTerpilih(tujuan.id);
                const elemenEdit = target.closest<HTMLElement>(
                  "[data-rw-edit]",
                );
                if (elemenEdit) abaikanSheet.current = true;
                if (!elemenEdit || !tujuan) return;
                // Tautan di kanvas tidak boleh menavigasi saat disunting.
                e.preventDefault();
                if (elemenEdit.isContentEditable) return;
                const jalur = elemenEdit.getAttribute("data-rw-edit") ?? "";
                const bagian = jalur.split(".");
                const field = bagian[bagian.length - 1];
                const multiBaris = FIELD_MULTI_BARIS.has(field);
                const teksAwal = elemenEdit.innerText;
                let batal = false;
                elemenEdit.contentEditable = "true";
                elemenEdit.spellcheck = false;
                elemenEdit.focus();
                // Letakkan kursor di titik klik bila peramban mendukung.
                const rentang = document.caretRangeFromPoint?.(
                  e.clientX,
                  e.clientY,
                );
                if (rentang) {
                  const pilihan = window.getSelection();
                  pilihan?.removeAllRanges();
                  pilihan?.addRange(rentang);
                }
                const selesai = () => {
                  elemenEdit.removeEventListener("blur", selesai);
                  elemenEdit.removeEventListener("keydown", saatTombolEdit);
                  elemenEdit.removeEventListener("paste", saatTempel);
                  elemenEdit.contentEditable = "false";
                  if (batal) {
                    elemenEdit.innerText = teksAwal;
                    return;
                  }
                  const mentah = elemenEdit.innerText.replace(/\u00a0/g, " ");
                  const nilai = (
                    multiBaris ? mentah : mentah.replace(/\s*\n\s*/g, " ")
                  ).trim();
                  if (nilai !== teksAwal.trim()) {
                    ubahBlok(
                      tujuan.id,
                      ubahTeksJalur(
                        tujuan.blok,
                        bagian.slice(1).join("."),
                        nilai,
                      ),
                    );
                  }
                };
                const saatTombolEdit = (ev: KeyboardEvent) => {
                  if (ev.key === "Escape") {
                    batal = true;
                    elemenEdit.blur();
                  } else if (ev.key === "Enter" && !multiBaris) {
                    ev.preventDefault();
                    elemenEdit.blur();
                  }
                };
                const saatTempel = (ev: ClipboardEvent) => {
                  ev.preventDefault();
                  const teks = ev.clipboardData?.getData("text/plain") ?? "";
                  document.execCommand("insertText", false, teks);
                };
                elemenEdit.addEventListener("blur", selesai);
                elemenEdit.addEventListener("keydown", saatTombolEdit);
                elemenEdit.addEventListener("paste", saatTempel);
              }}
              className="mx-auto cursor-pointer rounded-2xl bg-white px-0 py-2 shadow-sm ring-1 ring-slate-200 transition-[max-width] duration-300 [container-type:inline-size]"
              style={{ maxWidth: LEBAR_PRATINJAU[ukuran] }}
              // HTML keluaran mesin render kita sendiri; teks pengguna
              // sudah di-escape di sisi Rust (lihat crates/engine).
              dangerouslySetInnerHTML={{
                __html: html || "<p>Menyiapkan halaman…</p>",
              }}
            />
          )}
          {garisSisip && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-20 h-1 -translate-y-1/2 rounded-full bg-[#6366F1] shadow-[0_0_0_2px_rgba(99,102,241,.35)]"
              style={{
                top: garisSisip.atas,
                left: garisSisip.kiri,
                width: garisSisip.lebar,
              }}
            />
          )}
          {labelSorotan && !garisSisip && (
            <span
              aria-hidden
              className="pointer-events-none absolute z-20 max-w-56 -translate-y-1/2 truncate rounded-full bg-[#6366F1] px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-white shadow"
              style={{
                top: labelSorotan.atas,
                left: labelSorotan.kiri + 8,
              }}
            >
              {labelSorotan.teks}
            </span>
          )}
          </div>
        </KanvasJatuhan>

        {/* ── Panel kanan: pengaturan blok terpilih.
            Di HP menjadi lembar bawah yang naik saat blok dipilih. */}
        <aside
          style={
            geserSheet > 0
              ? { transform: `translateY(${geserSheet}px)` }
              : undefined
          }
          className={`absolute inset-x-0 bottom-0 z-40 max-h-[62dvh] w-full shrink-0 overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-4 shadow-2xl transition-transform duration-300 md:static md:z-auto md:h-full md:max-h-none md:min-h-0 md:w-72 md:translate-y-0 md:rounded-none md:border-t-0 md:border-l md:shadow-none ${
            sheetKananTerbuka ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div
            className="sticky -top-4 z-20 -mx-4 -mt-4 flex touch-none items-center justify-between bg-white px-4 pt-2 pb-1 md:hidden"
            onTouchStart={(e) => {
              awalGeserSheet.current = e.touches[0].clientY;
            }}
            onTouchMove={(e) => {
              if (awalGeserSheet.current === null) return;
              setGeserSheet(
                Math.max(0, e.touches[0].clientY - awalGeserSheet.current),
              );
            }}
            onTouchEnd={() => {
              if (geserSheet > 70) setSheetKananTerbuka(false);
              setGeserSheet(0);
              awalGeserSheet.current = null;
            }}
          >
            <span aria-hidden className="mx-auto h-1.5 w-12 rounded-full bg-slate-300" />
            <button
              onClick={() => setSheetKananTerbuka(false)}
              aria-label="Tutup pengaturan blok"
              className="absolute right-3 rounded-full border border-slate-200 px-2.5 py-0.5 text-sm font-semibold text-slate-600"
            >
              ✕
            </button>
          </div>
          <div className="sticky -top-4 z-10 -mx-4 -mt-4 border-b border-slate-100 bg-white px-4 pt-4 pb-3">
            <h2 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              Tema Halaman
            </h2>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {DAFTAR_TEMA.map((t) => {
                const aktif = temaDariId(proyekAktif.temaId).id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => aturTema(t.id)}
                    title={`Pakai tema ${t.nama} (${t.tema.font})`}
                    aria-pressed={aktif}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                      aktif
                        ? "border-[#6366F1] bg-indigo-50 text-[#6366F1] ring-1 ring-[#6366F1]"
                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <span className="flex -space-x-1">
                      {[t.tema.warnaUtama, t.tema.warnaLatar, t.tema.warnaAksen].map(
                        (warna, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-3.5 rounded-full ring-1 ring-white"
                            style={{ background: warna }}
                          />
                        ),
                      )}
                    </span>
                    {t.nama}
                  </button>
                );
              })}
            </div>
          </div>
          <h2 className="mt-4 mb-3 text-xs font-bold tracking-wide text-slate-500 uppercase">
            Pengaturan Blok
          </h2>
          {terpilih ? (
            <PanelPengaturan
              key={terpilih.id}
              blok={terpilih.blok}
              onUbah={(blok) => ubahBlok(terpilih.id, blok)}
              onHapus={() => hapusBlok(terpilih.id)}
              onMintaKonfirmasi={setKonfirmasi}
            />
          ) : (
            <p className="text-sm text-slate-400">
              Klik teks di kanvas tengah untuk menyuntingnya
              langsung, atau pilih blok dari susunan halaman untuk
              mengatur isinya.
            </p>
          )}
        </aside>
      </div>
      <button
        onClick={() => setPanelKiriTerbuka(true)}
        aria-label="Tambah blok"
        title="Tambah blok"
        className="fixed right-5 bottom-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#6366F1] text-3xl font-light text-white shadow-2xl transition active:scale-95 md:hidden"
      >
        +
      </button>
    </div>
    <DragOverlay
      adjustScale={false}
      dropAnimation={{
        duration: 160,
        easing: "cubic-bezier(0.2, 0, 0, 1)",
      }}
    >
      {labelDrag ? (
        <div className="w-52 -rotate-1 cursor-grabbing truncate rounded-xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white shadow-2xl ring-2 ring-white/70">
          ⠿ {labelDrag}
        </div>
      ) : null}
    </DragOverlay>
    </DndContext>
  );
}

/* ── Dashboard & galeri template ──────────────────────────────────── */

/** Kepala navigasi dashboard/galeri. */
function KepalaNavigasi({
  tampilan,
  onPindah,
  onBuatBaru,
}: {
  tampilan: "dashboard" | "galeri";
  onPindah: (t: Tampilan) => void;
  onBuatBaru: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-4 py-3 sm:gap-4 sm:px-6">
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-extrabold text-[#6366F1] sm:text-2xl">
          RakitWeb
        </span>
      </div>
      <nav className="order-3 flex w-full rounded-full bg-slate-100 p-1 text-sm sm:order-none sm:mx-auto sm:w-auto">
        {(
          [
            ["dashboard", "Dashboard"],
            ["galeri", "Galeri Template"],
          ] as ["dashboard" | "galeri", string][]
        ).map(([nilai, label]) => (
          <button
            key={nilai}
            onClick={() => onPindah(nilai)}
            className={`min-h-[40px] flex-1 rounded-full px-4 py-1 font-medium transition sm:min-h-0 sm:flex-none ${
              tampilan === nilai
                ? "bg-[#6366F1] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
      <button
        onClick={onBuatBaru}
        className="ml-auto min-h-[40px] shrink-0 rounded-full bg-[#F59E0B] px-4 py-1.5 text-sm font-bold text-slate-900 transition hover:bg-amber-400 sm:ml-0 sm:min-h-0"
      >
        Buat Website Baru
      </button>
    </header>
  );
}

/** Mini pratinjau halaman dari mesin Wasm, diperkecil untuk kartu. */
function MiniPratinjau({
  dokumen,
  mesinSiap,
}: {
  dokumen: Dokumen;
  mesinSiap: boolean;
}) {
  const html = useMemo(
    () => (mesinSiap ? render(JSON.stringify(dokumen)) : ""),
    [mesinSiap, dokumen],
  );
  return (
    <div className="pointer-events-none relative h-44 overflow-hidden bg-white">
      {html ? (
        <div
          className="w-[200%] origin-top-left scale-50 [container-type:inline-size]"
          // HTML keluaran mesin render kita sendiri; teks pengguna
          // sudah di-escape di sisi Rust (lihat crates/engine).
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <p className="p-4 text-sm text-slate-400">Memuat pratinjau…</p>
      )}
      {/* Pudar halus di dasar pratinjau agar potongan halaman
          terlihat disengaja, bukan terpotong kasar. */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
    </div>
  );
}

function formatDiubah(epochMs: number): string {
  return new Date(epochMs).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Dashboard: grid kartu proyek tersimpan di browser ini. */
function Dashboard({
  proyekSemua,
  mesinSiap,
  onBuka,
  onDuplikat,
  onHapus,
  onCadangan,
  onImpor,
  onBuatBaru,
  onKeGaleri,
}: {
  proyekSemua: Proyek[];
  mesinSiap: boolean;
  onBuka: (p: Proyek) => void;
  onDuplikat: (p: Proyek) => void;
  onHapus: (p: Proyek) => void;
  onCadangan: (p: Proyek) => void;
  onImpor: (berkas: File) => void;
  onBuatBaru: () => void;
  onKeGaleri: () => void;
}) {
  const terurut = [...proyekSemua].sort((a, b) => b.diubah - a.diubah);
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-slate-800">
        Website Kamu
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Semua proyek tersimpan otomatis di browser ini — tidak ada
        server yang menyimpan datamu. Unduh cadangan JSON secara
        berkala agar proyek tetap aman bila data browser dibersihkan.
      </p>
      <div className="mt-4">
        <label className="inline-block cursor-pointer rounded-full border border-[#6366F1] px-4 py-2 text-sm font-bold text-[#6366F1] transition hover:bg-indigo-50">
          ⬆ Impor Cadangan JSON
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const berkas = e.target.files?.[0];
              if (berkas) onImpor(berkas);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {terurut.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-700">
            Belum ada proyek nih.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Buat website baru dari nol, atau mulai dari template siap
            pakai.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              onClick={onBuatBaru}
              className="rounded-full bg-[#F59E0B] px-4 py-2 text-sm font-bold text-slate-900 transition hover:bg-amber-400"
            >
              Buat Website Baru
            </button>
            <button
              onClick={onKeGaleri}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#6366F1] hover:text-[#6366F1]"
            >
              Lihat Template
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {terurut.map((proyek) => (
            <article
              key={proyek.id}
              className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-indigo-200"
            >
              <button
                onClick={() => onBuka(proyek)}
                title={`Buka proyek ${proyek.nama} di editor`}
                className="block w-full cursor-pointer text-left"
              >
                <MiniPratinjau
                  mesinSiap={mesinSiap}
                  dokumen={{
                    judul: proyek.nama,
                    tema: temaDariId(proyek.temaId).tema,
                    blok: proyek.blok,
                  }}
                />
              </button>
              <div className="border-t border-slate-100 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate font-bold text-slate-800">
                    {proyek.nama}
                  </h2>
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#6366F1]">
                    {temaDariId(proyek.temaId).nama}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Terakhir diubah {formatDiubah(proyek.diubah)} ·{" "}
                  {proyek.blok.length} blok
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => onBuka(proyek)}
                    className="min-h-[40px] flex-1 rounded-full bg-[#6366F1] px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-500"
                  >
                    Buka di Editor
                  </button>
                  <button
                    onClick={() => onDuplikat(proyek)}
                    title={`Duplikat proyek ${proyek.nama}`}
                    className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1]"
                  >
                    Duplikat
                  </button>
                  <button
                    onClick={() => onCadangan(proyek)}
                    title={`Unduh cadangan JSON proyek ${proyek.nama}`}
                    className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1]"
                  >
                    Cadangan
                  </button>
                  <button
                    onClick={() => onHapus(proyek)}
                    title={`Hapus proyek ${proyek.nama}`}
                    className="rounded-full border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

/** Galeri template siap pakai. */
function GaleriTemplate({
  mesinSiap,
  onPakai,
  onPratinjauBerubah,
}: {
  mesinSiap: boolean;
  onPakai: (t: Template) => void;
  onPratinjauBerubah: (terbuka: boolean) => void;
}) {
  const [pratinjau, setPratinjau] = useState<Template | null>(null);
  const [ukuranPratinjau, setUkuranPratinjau] =
    useState<UkuranPratinjau>(() =>
      window.innerWidth < 640 ? "hp" : "desktop",
    );
  useEffect(() => {
    onPratinjauBerubah(pratinjau !== null);
    return () => onPratinjauBerubah(false);
  }, [pratinjau, onPratinjauBerubah]);
  useEffect(() => {
    if (!pratinjau) return;
    const saatTombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPratinjau(null);
    };
    window.addEventListener("keydown", saatTombol);
    return () => window.removeEventListener("keydown", saatTombol);
  }, [pratinjau]);
  const htmlPratinjau = useMemo(
    () =>
      pratinjau && mesinSiap
        ? render(
            JSON.stringify({
              judul: pratinjau.nama,
              tema: temaDariId(pratinjau.temaId).tema,
              blok: pratinjau.blok,
            } satisfies Dokumen),
          )
        : "",
    [pratinjau, mesinSiap],
  );
  if (pratinjau) {
    return (
      <div className="flex min-h-dvh flex-col bg-slate-200 sm:min-h-screen">
        {/* Satu baris ringkas di HP: kembali, nama template, toggle
            ukuran. Tombol Pakai Template menempel di bawah layar
            pada HP; di desktop tetap di baris ini. */}
        <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
          <button
            onClick={() => setPratinjau(null)}
            title="Kembali ke Galeri"
            aria-label="Kembali ke Galeri"
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border border-slate-200 px-2 text-sm font-medium text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1] sm:min-h-0 sm:min-w-0 sm:px-3 sm:py-1"
          >
            ←<span className="hidden sm:inline">&nbsp;Kembali ke Galeri</span>
          </button>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 sm:flex-none">
            <span className="hidden sm:inline">Pratinjau Template — </span>
            {pratinjau.nama}
          </span>
          <div className="flex shrink-0 rounded-full bg-slate-100 p-1 text-sm sm:mx-auto">
            {(
              [
                ["hp", "HP"],
                ["desktop", "Desktop"],
              ] as [UkuranPratinjau, string][]
            ).map(([nilai, label]) => (
              <button
                key={nilai}
                onClick={() => setUkuranPratinjau(nilai)}
                className={`min-h-[36px] rounded-full px-3 py-1 font-medium transition sm:min-h-0 ${
                  ukuranPratinjau === nilai
                    ? "bg-[#6366F1] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={() => onPakai(pratinjau)}
            className="hidden shrink-0 rounded-full bg-[#6366F1] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-indigo-500 sm:block"
          >
            Pakai Template Ini
          </button>
        </header>
        <main className="flex-1 overflow-y-auto p-2 pb-24 sm:p-6">
          <div
            className="mx-auto w-full bg-white shadow-md transition-[max-width] duration-300 [container-type:inline-size]"
            style={{ maxWidth: LEBAR_PRATINJAU[ukuranPratinjau] }}
            // HTML keluaran mesin render kita sendiri; teks pada
            // template sudah di-escape di sisi Rust.
            dangerouslySetInnerHTML={{
              __html: htmlPratinjau || "<p>Memuat pratinjau…</p>",
            }}
          />
          <p className="mt-4 hidden text-center text-[11px] text-slate-500 sm:block">
            Ini tampilan utuh template sebelum dipakai. Tekan Esc
            untuk kembali ke galeri.
          </p>
        </main>
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <button
            onClick={() => onPakai(pratinjau)}
            className="min-h-[48px] w-full rounded-full bg-[#6366F1] px-4 text-sm font-bold text-white transition hover:bg-indigo-500"
          >
            Pakai Template Ini
          </button>
        </div>
      </div>
    );
  }
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-extrabold text-slate-800">
        Galeri Template
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Pilih template, langsung jadi proyek baru yang bisa kamu edit
        sesukamu.
      </p>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DAFTAR_TEMPLATE.map((template) => (
          <article
            key={template.id}
            className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200"
          >
            <button
              onClick={() => setPratinjau(template)}
              title={`Lihat pratinjau besar template ${template.nama}`}
              className="block w-full cursor-pointer text-left"
            >
              <MiniPratinjau
                mesinSiap={mesinSiap}
                dokumen={{
                  judul: template.nama,
                tema: temaDariId(template.temaId).tema,
                  blok: template.blok,
                }}
              />
            </button>
            <div className="border-t border-slate-100 p-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold text-slate-800">
                  {template.nama}
                </h2>
                {template.unggulan && (
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                    Unggulan
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {template.deskripsi}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tema {temaDariId(template.temaId).nama}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setPratinjau(template)}
                  title={`Lihat pratinjau besar template ${template.nama}`}
                  className="flex-1 rounded-full border border-[#6366F1] px-4 py-2 text-sm font-bold text-[#6366F1] transition hover:bg-indigo-50"
                >
                  👁 Pratinjau
                </button>
                <button
                  onClick={() => onPakai(template)}
                  className="min-h-[40px] flex-1 rounded-full bg-[#6366F1] px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-500"
                >
                  Pakai Template
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

/* ── Komponen drag-and-drop ───────────────────────────────────────── */

/** Blok di panel kiri: bisa di-drag ke susunan/kanvas, klik = tambah. */
function BlokPalet({
  jenis,
  label,
  ikon,
  deskripsi,
  onKlik,
}: {
  jenis: Blok["jenis"];
  label: string;
  ikon: string;
  deskripsi: string;
  onKlik: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palet:${jenis}`,
  });
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onKlik}
      title={`Drag ${label} ke halaman, atau klik untuk menambah`}
      className={`flex cursor-grab touch-pan-y flex-col items-center gap-1 rounded-xl border border-slate-200 px-2 py-3 text-sm font-medium text-slate-700 transition hover:border-[#6366F1] hover:bg-indigo-50 hover:text-[#6366F1] active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <span className="text-lg leading-none">{ikon}</span>
      <span className="leading-tight">{label}</span>
      <span className="text-[10px] leading-tight font-normal text-slate-400">
        {deskripsi}
      </span>
    </button>
  );
}

/** Wadah daftar susunan; juga area jatuhan blok baru (termasuk saat kosong). */
function AreaSusunan({
  kosong,
  children,
}: {
  kosong: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "susunan" });
  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl transition ${
        isOver ? "bg-indigo-50 ring-2 ring-dashed ring-[#6366F1]" : ""
      } ${kosong ? "min-h-16" : ""}`}
    >
      {children}
    </div>
  );
}

/** Satu baris susunan halaman: bisa di-drag (pegangan ⠿) untuk urutan. */
function ItemSusunan({
  item,
  terpilih,
  pertama,
  terakhir,
  onPilih,
  onGeser,
  onDuplikat,
  onHapus,
}: {
  item: BlokEditor;
  terpilih: boolean;
  pertama: boolean;
  terakhir: boolean;
  onPilih: () => void;
  onGeser: (arah: -1 | 1) => void;
  onDuplikat: () => void;
  onHapus: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: idSusunan(item.id) });
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: transition ?? "transform 220ms cubic-bezier(0.2, 0, 0, 1)",
      }}
      className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm ${
        terpilih
          ? "bg-indigo-50 font-semibold text-[#6366F1] ring-1 ring-[#6366F1]"
          : "text-slate-700 hover:bg-slate-50"
      } ${isDragging ? "opacity-30" : ""} ${
        isOver && !isDragging
          ? "bg-indigo-50 shadow-[inset_0_3px_0_0_#6366F1,inset_0_-3px_0_0_#6366F1]"
          : ""
      }`}
    >
      <button
        {...listeners}
        {...attributes}
        title="Seret untuk mengubah urutan"
        className="-m-1 cursor-grab touch-none rounded p-1.5 text-base text-slate-300 hover:text-[#6366F1] active:cursor-grabbing"
      >
        ⠿
      </button>
      <button
        onClick={onPilih}
        className="min-w-0 flex-1 truncate text-left"
        title={labelBlok(item.blok)}
      >
        {labelBlok(item.blok)}
      </button>
      <button
        onClick={() => onGeser(-1)}
        disabled={pertama}
        title="Naikkan blok"
        aria-label="Naikkan blok"
        className="rounded px-1.5 py-1 text-base text-slate-400 hover:bg-indigo-50 hover:text-[#6366F1] disabled:opacity-30"
      >
        ↑
      </button>
      <button
        onClick={() => onGeser(1)}
        disabled={terakhir}
        title="Turunkan blok"
        aria-label="Turunkan blok"
        className="rounded px-1.5 py-1 text-base text-slate-400 hover:bg-indigo-50 hover:text-[#6366F1] disabled:opacity-30"
      >
        ↓
      </button>
      <button
        onClick={onDuplikat}
        title="Duplikat blok ini"
        aria-label="Duplikat blok ini"
        className="rounded px-1.5 py-1 text-base text-slate-400 hover:bg-indigo-50 hover:text-[#6366F1]"
      >
        ⧉
      </button>
      <button
        onClick={onHapus}
        title="Hapus blok"
        aria-label="Hapus blok"
        className="rounded px-1.5 py-1 text-base text-slate-400 hover:bg-red-50 hover:text-red-600"
      >
        ✕
      </button>
    </li>
  );
}

/** Kanvas pratinjau sebagai area jatuhan blok baru dari panel kiri. */
function KanvasJatuhan({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "kanvas" });
  return (
    <main
      ref={setNodeRef}
      className={`h-full min-h-0 min-w-0 flex-1 overflow-y-auto p-3 transition md:p-6 ${
        isOver ? "bg-indigo-50/60 ring-2 ring-inset ring-dashed ring-[#6366F1]" : ""
      }`}
    >
      {children}
    </main>
  );
}

/* ── Panel pengaturan ─────────────────────────────────────────────── */

function KolomIsian({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-sm font-medium text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

const KELAS_ISIAN =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-100";

/** Batas ukuran berkas gambar unggahan (data URL ikut tersimpan). */
const BATAS_UNGGAHAN = 1_500_000; // 1,5 MB

/**
 * Isian gambar: tempel URL, atau unggah dari perangkat. Unggahan
 * disimpan sebagai data URL di dalam proyek (ikut ke cadangan JSON
 * dan file ekspor HTML). Jenis yang diterima: PNG, JPEG, GIF,
 * WebP, AVIF — sejalan dengan validasi mesin render.
 */
function IsianGambar({
  label,
  nilai,
  onUbah,
}: {
  label: string;
  nilai: string;
  onUbah: (nilai: string) => void;
}) {
  const [pesan, setPesan] = useState("");
  const unggahan = nilai.startsWith("data:image/");
  function saatPilihBerkas(berkas: File) {
    if (!/^image\/(png|jpeg|gif|webp|avif)$/.test(berkas.type)) {
      setPesan(
        "Jenis berkas tidak didukung. Gunakan gambar PNG, JPEG, GIF, WebP, atau AVIF.",
      );
      return;
    }
    if (berkas.size > BATAS_UNGGAHAN) {
      setPesan(
        `Gambar terlalu besar (${(berkas.size / 1_000_000).toFixed(1)} MB). ` +
          "Batas unggahan 1,5 MB agar proyek tetap muat di penyimpanan browser — " +
          "perkecil gambarnya, atau pakai URL gambar.",
      );
      return;
    }
    const pembaca = new FileReader();
    pembaca.onload = () => {
      if (typeof pembaca.result === "string") {
        onUbah(pembaca.result);
        setPesan(
          `Gambar "${berkas.name}" terunggah dan tersimpan di proyek.`,
        );
      }
    };
    pembaca.onerror = () =>
      setPesan("Gagal membaca berkas gambar, coba berkas lain.");
    pembaca.readAsDataURL(berkas);
  }
  return (
    <div className="mb-3">
      <KolomIsian label={label}>
        <input
          className={KELAS_ISIAN}
          value={unggahan ? "" : nilai}
          placeholder={
            unggahan
              ? "Gambar unggahan aktif — tempel URL untuk mengganti"
              : "https://…"
          }
          onChange={(e) => onUbah(e.target.value)}
        />
      </KolomIsian>
      <div className="-mt-1 flex items-center gap-2">
        <label className="inline-block cursor-pointer rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-[#6366F1] hover:bg-indigo-50 hover:text-[#6366F1]">
          ⬆ Unggah dari perangkat
          <input
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
            className="hidden"
            onChange={(e) => {
              const berkas = e.target.files?.[0];
              if (berkas) saatPilihBerkas(berkas);
              e.target.value = "";
            }}
          />
        </label>
        {unggahan && (
          <span className="text-[11px] text-slate-400">
            Tersimpan di proyek ({Math.round(nilai.length / 1024)} KB)
          </span>
        )}
      </div>
      {pesan && (
        <p className="mt-1 text-[11px] leading-snug text-slate-500">
          {pesan}
        </p>
      )}
    </div>
  );
}

/** Sakelar efek kaca (glassmorphism) untuk kartu/teks di atas foto. */
function SakelarKaca({
  blok,
  onUbah,
}: {
  blok: Blok;
  onUbah: (blok: Blok) => void;
}) {
  return (
    <label className="mb-3 flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-600">
        Efek Kaca
        <span className="block text-[11px] font-normal text-slate-400">
          Kartu tembus pandang blur, untuk di atas foto
        </span>
      </span>
      <input
        type="checkbox"
        className="h-5 w-5 shrink-0 accent-[#6366F1]"
        checked={blok.efek?.kacaBuram ?? false}
        onChange={(e) =>
          onUbah({
            ...blok,
            efek: { ...blok.efek, kacaBuram: e.target.checked },
          })
        }
      />
    </label>
  );
}

function PanelPengaturan({
  blok,
  onUbah,
  onHapus,
  onMintaKonfirmasi,
}: {
  blok: Blok;
  onUbah: (blok: Blok) => void;
  onHapus: () => void;
  onMintaKonfirmasi: (k: {
    judul: string;
    pesan: string;
    labelYa: string;
    onYa: () => void;
  }) => void;
}) {
  function aturBackground(background: Background | undefined) {
    onUbah({ ...blok, background });
  }

  function aturParallax(parallax: Parallax | undefined) {
    onUbah({ ...blok, parallax });
  }

  const bgTerpilih = blok.background;
  const parallax = blok.parallax;

  return (
    <div>
      <p className="mb-3 font-semibold text-slate-800">{labelBlok(blok)}</p>

      {/* Isi teks per jenis blok */}
      {blok.jenis === "hero" && (
        <>
          <KolomIsian label="Judul">
            <textarea
              className={KELAS_ISIAN}
              rows={2}
              value={blok.nama}
              onChange={(e) => onUbah({ ...blok, nama: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Deskripsi">
            <textarea
              className={KELAS_ISIAN}
              rows={3}
              value={blok.peran ?? ""}
              onChange={(e) => onUbah({ ...blok, peran: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Teks tombol (kosongkan untuk sembunyi)">
            <input
              className={KELAS_ISIAN}
              value={blok.tombol ?? ""}
              onChange={(e) => onUbah({ ...blok, tombol: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Label kecil di atas judul (opsional)">
            <input
              className={KELAS_ISIAN}
              value={blok.label ?? ""}
              onChange={(e) => onUbah({ ...blok, label: e.target.value })}
            />
          </KolomIsian>
          <IsianGambar
            label="URL gambar kanan (isi = hero dua sisi)"
            nilai={blok.gambar ?? ""}
            onUbah={(nilaiBaru) => onUbah({ ...blok, gambar: nilaiBaru })}
          />
          <IsianGambar
            label="URL foto latar penuh (kosongkan untuk warna/gradasi)"
            nilai={blok.background?.jenis === "gambar" ? blok.background.sumber : ""}
            onUbah={(nilaiBaru) =>
              onUbah({
                ...blok,
                background: nilaiBaru
                  ? { jenis: "gambar", sumber: nilaiBaru, lapisan: "gelap" }
                  : undefined,
              })
            }
          />
          {blok.background?.jenis === "gambar" && (
            <KolomIsian label="Lapisan di atas foto latar">
              <select
                className={KELAS_ISIAN}
                value={blok.background.lapisan ?? "gelap"}
                onChange={(e) =>
                  blok.background?.jenis === "gambar" &&
                  onUbah({
                    ...blok,
                    background: {
                      ...blok.background,
                      lapisan: e.target.value as "gelap" | "terang",
                    },
                  })
                }
              >
                <option value="gelap">Gelap (teks putih terbaca)</option>
                <option value="terang">Terang (teks gelap terbaca)</option>
              </select>
            </KolomIsian>
          )}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-1 text-sm font-medium text-slate-600">
              Item di dalam Hero
            </p>
            <p className="mb-2 text-[11px] leading-snug text-slate-400">
              Kartu statistik, tombol, atau kartu kecil di bawah tombol
              hero — aktifkan Efek Kaca pada kartu agar tembus pandang
              di atas foto latar.
            </p>
            {(blok.isi ?? []).map((anak, j) => (
              <PengaturanBlokAnak
                key={j}
                blok={anak}
                pertama={j === 0}
                terakhir={j === (blok.isi ?? []).length - 1}
                onUbah={(baru) =>
                  onUbah({
                    ...blok,
                    isi: (blok.isi ?? []).map((b, k) => (k === j ? baru : b)),
                  })
                }
                onGeser={(arah) => {
                  const salin = [...(blok.isi ?? [])];
                  const tujuan = j + arah;
                  if (tujuan < 0 || tujuan >= salin.length) return;
                  [salin[j], salin[tujuan]] = [salin[tujuan], salin[j]];
                  onUbah({ ...blok, isi: salin });
                }}
                onHapus={() =>
                  onUbah({
                    ...blok,
                    isi: (blok.isi ?? []).filter((_, k) => k !== j),
                  })
                }
              />
            ))}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {JENIS_ANAK.map(({ jenis, label }) => (
                <button
                  key={jenis}
                  onClick={() =>
                    onUbah({ ...blok, isi: [...(blok.isi ?? []), blokBaru(jenis)] })
                  }
                  title={`Tambah item ${label.slice(2)} ke dalam Hero`}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-[#6366F1] hover:bg-indigo-50 hover:text-[#6366F1]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {blok.jenis === "navbar" && (
        <>
          <KolomIsian label="Logo (teks)">
            <input
              className={KELAS_ISIAN}
              value={blok.logo}
              onChange={(e) => onUbah({ ...blok, logo: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Menu (satu per baris)">
            <textarea
              className={KELAS_ISIAN}
              rows={5}
              value={blok.menu.join("\n")}
              onChange={(e) =>
                onUbah({
                  ...blok,
                  menu: e.target.value
                    .split("\n")
                    .map((m) => m.trim())
                    .filter(Boolean),
                })
              }
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "gambar" && (
        <>
          <IsianGambar
            label="URL gambar"
            nilai={blok.sumber}
            onUbah={(nilaiBaru) => onUbah({ ...blok, sumber: nilaiBaru })}
          />
          <KolomIsian label="Keterangan / teks alternatif">
            <input
              className={KELAS_ISIAN}
              value={blok.keterangan ?? ""}
              onChange={(e) =>
                onUbah({ ...blok, keterangan: e.target.value })
              }
            />
          </KolomIsian>
          <KolomIsian label="Ukuran gambar">
            <select
              className={KELAS_ISIAN}
              value={blok.ukuran ?? "penuh"}
              onChange={(e) =>
                onUbah({
                  ...blok,
                  ukuran: e.target.value as "penuh" | "sedang" | "kecil",
                })
              }
            >
              <option value="penuh">Penuh selebar halaman</option>
              <option value="sedang">Sedang (di tengah)</option>
              <option value="kecil">Kecil (di tengah)</option>
            </select>
          </KolomIsian>
        </>
      )}

      {blok.jenis === "produk" && (
        <>
          <IsianGambar
            label="URL foto produk"
            nilai={blok.gambar ?? ""}
            onUbah={(nilaiBaru) => onUbah({ ...blok, gambar: nilaiBaru })}
          />
          <KolomIsian label="Nama produk">
            <input
              className={KELAS_ISIAN}
              value={blok.nama}
              onChange={(e) => onUbah({ ...blok, nama: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Harga">
            <input
              className={KELAS_ISIAN}
              value={blok.harga}
              onChange={(e) => onUbah({ ...blok, harga: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Tautan (opsional)">
            <input
              className={KELAS_ISIAN}
              value={blok.tautan ?? ""}
              onChange={(e) => onUbah({ ...blok, tautan: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "banner" && (
        <>
          <IsianGambar
            label="URL gambar banner"
            nilai={blok.gambar ?? ""}
            onUbah={(nilaiBaru) => onUbah({ ...blok, gambar: nilaiBaru })}
          />
          <KolomIsian label="Judul banner">
            <input
              className={KELAS_ISIAN}
              value={blok.judul}
              onChange={(e) => onUbah({ ...blok, judul: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Teks banner">
            <textarea
              className={KELAS_ISIAN}
              rows={2}
              value={blok.teks ?? ""}
              onChange={(e) => onUbah({ ...blok, teks: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Teks tombol">
            <input
              className={KELAS_ISIAN}
              value={blok.tombol ?? ""}
              onChange={(e) => onUbah({ ...blok, tombol: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Tautan tombol">
            <input
              className={KELAS_ISIAN}
              value={blok.tautan ?? ""}
              onChange={(e) => onUbah({ ...blok, tautan: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "footer-kolom" && (
        <>
          {blok.kolom.map((kolom, i) => (
            <div key={i} className="mb-4 rounded-xl border border-slate-100 p-3">
              <KolomIsian label={`Judul kolom ${i + 1}`}>
                <input
                  className={KELAS_ISIAN}
                  value={kolom.judul}
                  onChange={(e) =>
                    onUbah({
                      ...blok,
                      kolom: blok.kolom.map((k, j) =>
                        j === i ? { ...k, judul: e.target.value } : k,
                      ),
                    })
                  }
                />
              </KolomIsian>
              <KolomIsian label="Isi kolom (satu per baris)">
                <textarea
                  className={KELAS_ISIAN}
                  rows={4}
                  value={kolom.isi.join("\n")}
                  onChange={(e) =>
                    onUbah({
                      ...blok,
                      kolom: blok.kolom.map((k, j) =>
                        j === i
                          ? {
                              ...k,
                              isi: e.target.value
                                .split("\n")
                                .map((m) => m.trim())
                                .filter(Boolean),
                            }
                          : k,
                      ),
                    })
                  }
                />
              </KolomIsian>
            </div>
          ))}
          <KolomIsian label="Teks bawah (hak cipta)">
            <input
              className={KELAS_ISIAN}
              value={blok.teksBawah ?? ""}
              onChange={(e) =>
                onUbah({ ...blok, teksBawah: e.target.value })
              }
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "teks" && (
        <>
          <KolomIsian label="Gaya teks">
            <select
              className={KELAS_ISIAN}
              value={blok.gaya ?? "biasa"}
              onChange={(e) =>
                onUbah({
                  ...blok,
                  gaya: e.target.value as "biasa" | "judul",
                })
              }
            >
              <option value="biasa">Paragraf biasa</option>
              <option value="judul">Judul bagian (besar, di tengah)</option>
            </select>
          </KolomIsian>
          <KolomIsian label="Isi teks">
            <textarea
              className={KELAS_ISIAN}
              rows={5}
              value={blok.isi}
              onChange={(e) => onUbah({ ...blok, isi: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "tombol" && (
        <>
          <KolomIsian label="Teks tombol">
            <input
              className={KELAS_ISIAN}
              value={blok.teks}
              onChange={(e) => onUbah({ ...blok, teks: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Tautan">
            <input
              className={KELAS_ISIAN}
              value={blok.tautan ?? ""}
              onChange={(e) => onUbah({ ...blok, tautan: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "proyek" && (
        <>
          <IsianGambar
            label="URL gambar kartu (opsional)"
            nilai={blok.gambar ?? ""}
            onUbah={(nilaiBaru) => onUbah({ ...blok, gambar: nilaiBaru })}
          />
          <KolomIsian label="Judul kartu">
            <input
              className={KELAS_ISIAN}
              value={blok.judul}
              onChange={(e) => onUbah({ ...blok, judul: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Deskripsi">
            <textarea
              className={KELAS_ISIAN}
              rows={3}
              value={blok.deskripsi ?? ""}
              onChange={(e) =>
                onUbah({ ...blok, deskripsi: e.target.value })
              }
            />
          </KolomIsian>
          <KolomIsian label="Tautan (opsional)">
            <input
              className={KELAS_ISIAN}
              value={blok.tautan ?? ""}
              onChange={(e) => onUbah({ ...blok, tautan: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "hitung-mundur" && (
        <>
          <KolomIsian label="Judul">
            <input
              className={KELAS_ISIAN}
              value={blok.judul ?? ""}
              onChange={(e) => onUbah({ ...blok, judul: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Tanggal & jam acara">
            <input
              type="datetime-local"
              className={KELAS_ISIAN}
              value={blok.target.slice(0, 16)}
              onChange={(e) => {
                const nilai = e.target.value;
                if (nilai) onUbah({ ...blok, target: `${nilai}:00+07:00` });
              }}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "footer" && (
        <KolomIsian label="Teks footer">
          <input
            className={KELAS_ISIAN}
            value={blok.teks}
            onChange={(e) => onUbah({ ...blok, teks: e.target.value })}
          />
        </KolomIsian>
      )}

      {blok.jenis === "baris" && (
        <PengaturanBaris
          blok={blok}
          onUbah={onUbah}
          onMintaKonfirmasi={onMintaKonfirmasi}
        />
      )}

      {(blok.jenis === "proyek" ||
        blok.jenis === "produk" ||
        blok.jenis === "teks") && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <SakelarKaca blok={blok} onUbah={onUbah} />
        </div>
      )}

      {/* Background */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="mb-2 text-sm font-medium text-slate-600">Background</p>
        <div className="mb-2 flex flex-wrap gap-2">
          {SWATCH_WARNA.map(({ nama, warna }) => {
            const aktif =
              bgTerpilih?.jenis === "warna" && bgTerpilih.warna === warna;
            return (
              <button
                key={warna}
                title={`Background ${nama}`}
                aria-label={`Background ${nama}`}
                onClick={() =>
                  aturBackground({ jenis: "warna", warna })
                }
                className="flex w-14 flex-col items-center gap-1"
              >
                <span
                  className={`h-8 w-8 rounded-full ring-2 ring-offset-1 transition ${
                    aktif
                      ? "ring-[#6366F1]"
                      : "ring-slate-200 hover:ring-slate-300"
                  }`}
                  style={{ background: warna }}
                />
                <span className="text-center text-[10px] leading-tight text-slate-500">
                  {nama}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mb-2 flex flex-wrap gap-2">
          {SWATCH_GRADASI.map(({ nama, dari, ke }) => {
            const aktif =
              bgTerpilih?.jenis === "gradasi" &&
              bgTerpilih.dari === dari &&
              bgTerpilih.ke === ke;
            return (
              <button
                key={nama}
                title={`Background gradasi ${nama}`}
                aria-label={`Background gradasi ${nama}`}
                onClick={() =>
                  aturBackground({ jenis: "gradasi", dari, ke })
                }
                className="flex w-16 flex-col items-center gap-1"
              >
                <span
                  className={`h-8 w-12 rounded-full ring-2 ring-offset-1 transition ${
                    aktif
                      ? "ring-[#6366F1]"
                      : "ring-slate-200 hover:ring-slate-300"
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${dari}, ${ke})`,
                  }}
                />
                <span className="text-center text-[10px] leading-tight text-slate-500">
                  {nama}
                </span>
              </button>
            );
          })}
        </div>
        <button
          onClick={() => aturBackground(undefined)}
          aria-pressed={!bgTerpilih}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
            !bgTerpilih
              ? "border-[#6366F1] bg-indigo-50 text-[#6366F1]"
              : "border-slate-200 text-slate-600 hover:border-[#6366F1] hover:text-[#6366F1]"
          }`}
        >
          Tanpa background
        </button>
      </div>

      {/* Parallax */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <label className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">
            Efek parallax
          </span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#6366F1]"
            checked={parallax?.aktif ?? false}
            onChange={(e) =>
              aturParallax(
                e.target.checked
                  ? {
                      aktif: true,
                      kecepatan: parallax?.kecepatan ?? "pelan",
                    }
                  : undefined,
              )
            }
          />
        </label>
        {parallax?.aktif && (
          <KolomIsian label="Kecepatan">
            <select
              className={KELAS_ISIAN}
              value={parallax.kecepatan}
              onChange={(e) =>
                aturParallax({
                  aktif: true,
                  kecepatan: e.target.value as Parallax["kecepatan"],
                })
              }
            >
              <option value="pelan">Pelan</option>
              <option value="sedang">Sedang</option>
              <option value="cepat">Cepat</option>
            </select>
          </KolomIsian>
        )}
        <p className="mt-1 text-[11px] leading-snug text-slate-400">
          Background blok bergerak halus saat halaman di-scroll — di
          pratinjau dan di file hasil ekspor. Paling terasa pada blok
          ber-background gradasi/gambar.
        </p>
      </div>

      <button
        onClick={onHapus}
        className="mt-6 w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
      >
        Hapus blok ini
      </button>
    </div>
  );
}

/** Jenis blok anak yang dapat ditambahkan ke kolom baris. */
const JENIS_ANAK: { jenis: Blok["jenis"]; label: string }[] = [
  { jenis: "teks", label: "+ Teks" },
  { jenis: "gambar", label: "+ Gambar" },
  { jenis: "tombol", label: "+ Tombol" },
  { jenis: "proyek", label: "+ Kartu" },
  { jenis: "produk", label: "+ Kartu Produk" },
];

/**
 * Pengaturan khusus baris: rasio lebar + isi setiap kolom.
 * Setiap kolom dapat diisi blok anak (Teks, Gambar, Tombol, Kartu):
 * tambah dari tombol di bawah kolom, sunting isinya langsung,
 * geser urutan, dan hapus. Mesin merender blok anak di dalam kolom,
 * sehingga pratinjau dan ekspor tetap konsisten.
 */
function PengaturanBaris({
  blok,
  onUbah,
  onMintaKonfirmasi,
}: {
  blok: Extract<Blok, { jenis: "baris" }>;
  onUbah: (blok: Blok) => void;
  onMintaKonfirmasi: (k: {
    judul: string;
    pesan: string;
    labelYa: string;
    onYa: () => void;
  }) => void;
}) {
  const duaKolom = blok.kolom.length === 2;
  const rasio =
    duaKolom && blok.kolom[0].lebar === 60
      ? "60:40"
      : duaKolom && blok.kolom[0].lebar === 40
        ? "40:60"
        : "50:50";

  function aturRasio(nilai: string) {
    const [kiri, kanan] = nilai.split(":").map(Number);
    onUbah({
      ...blok,
      kolom: blok.kolom.map((k, i) => ({
        ...k,
        lebar: i === 0 ? kiri : kanan,
      })),
    });
  }

  function aturJumlahKolom(jumlah: number) {
    if (jumlah === blok.kolom.length) return;
    if (jumlah < blok.kolom.length) {
      const terbuang = blok.kolom.slice(jumlah);
      if (terbuang.some((k) => k.blok.length > 0)) {
        onMintaKonfirmasi({
          judul: "Kurangi kolom?",
          pesan:
            "Kolom yang dikurangi berisi blok. Blok di dalamnya ikut terhapus dari halaman.",
          labelYa: "Ya, Kurangi Kolom",
          onYa: () =>
            onUbah({ ...blok, kolom: blok.kolom.slice(0, jumlah) }),
        });
        return;
      }
      onUbah({ ...blok, kolom: blok.kolom.slice(0, jumlah) });
      return;
    }
    const rataRata =
      blok.kolom.reduce((total, k) => total + k.lebar, 0) /
      Math.max(1, blok.kolom.length);
    const tambahan = Array.from(
      { length: jumlah - blok.kolom.length },
      () => ({ lebar: rataRata, blok: [] as Blok[] }),
    );
    onUbah({ ...blok, kolom: [...blok.kolom, ...tambahan] });
  }

  function samakanLebar() {
    onUbah({
      ...blok,
      kolom: blok.kolom.map((k) => ({
        ...k,
        lebar: 100 / blok.kolom.length,
      })),
    });
  }

  function ubahKolom(indeks: number, anak: Blok[]) {
    onUbah({
      ...blok,
      kolom: blok.kolom.map((k, i) =>
        i === indeks ? { ...k, blok: anak } : k,
      ),
    });
  }

  return (
    <>
      <KolomIsian label="Jumlah kolom berdampingan">
        <div className="flex items-center gap-2">
          <button
            onClick={() => aturJumlahKolom(Math.max(1, blok.kolom.length - 1))}
            disabled={blok.kolom.length <= 1}
            title="Kurangi kolom"
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1] disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-16 text-center text-sm font-semibold text-slate-700">
            {blok.kolom.length} kolom
          </span>
          <button
            onClick={() => aturJumlahKolom(Math.min(6, blok.kolom.length + 1))}
            disabled={blok.kolom.length >= 6}
            title="Tambah kolom (maksimal 6)"
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1] disabled:opacity-40"
          >
            +
          </button>
          <button
            onClick={samakanLebar}
            title="Buat semua kolom sama lebar"
            className="ml-auto rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-[#6366F1] hover:text-[#6366F1]"
          >
            Samakan lebar
          </button>
        </div>
        <span className="mt-1 block text-[11px] text-slate-400">
          Kolom tampil kanan-kiri; di layar HP otomatis menumpuk ke bawah.
        </span>
      </KolomIsian>
      {duaKolom && (
        <KolomIsian label="Lebar kolom (kiri : kanan)">
          <select
            className={KELAS_ISIAN}
            value={rasio}
            onChange={(e) => aturRasio(e.target.value)}
          >
            <option value="50:50">50 : 50</option>
            <option value="60:40">60 : 40</option>
            <option value="40:60">40 : 60</option>
          </select>
        </KolomIsian>
      )}
      {blok.kolom.map((kolom, i) => (
        <details
          key={i}
          open={i === 0}
          className="mb-3 rounded-xl border border-slate-200 p-3"
        >
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Kolom {i + 1}
            <span className="ml-2 text-xs font-normal text-slate-400">
              {kolom.blok.length === 0
                ? "kosong"
                : `${kolom.blok.length} blok`}
            </span>
          </summary>
          <div className="mt-3">
          {(() => {
            // Slider dan teks memakai angka yang sama: persentase
            // lebar kolom terhadap baris (0–100). Posisi thumb =
            // persentase yang ditampilkan; menggesernya mengubah
            // kolom ini tepat sebesar angka itu dan kolom lain
            // menyesuaikan proporsional (minimum 5% per kolom).
            const totalLebar = blok.kolom.reduce(
              (total, k) => total + k.lebar,
              0,
            );
            const persen =
              totalLebar > 0 ? (kolom.lebar / totalLebar) * 100 : 100;
            const maks =
              100 - PERSEN_KOLOM_MINIMUM * (blok.kolom.length - 1);
            return (
              <label className="mb-3 block text-xs text-slate-500">
                Lebar kolom ini: {Math.round(persen)}% dari baris.
                Geser untuk mengubahnya; kolom lain menyesuaikan
                secara proporsional.
                <input
                  type="range"
                  min={PERSEN_KOLOM_MINIMUM}
                  max={maks}
                  step={1}
                  value={Math.min(maks, Math.max(PERSEN_KOLOM_MINIMUM, Math.round(persen)))}
                  aria-label={`Lebar kolom ${i + 1} dalam persen`}
                  onChange={(e) => {
                    const persenBaru = aturLebarKolomPersen(
                      blok.kolom.map((k) => k.lebar),
                      i,
                      Number(e.target.value),
                    );
                    onUbah({
                      ...blok,
                      kolom: blok.kolom.map((k, j) => ({
                        ...k,
                        lebar: persenBaru[j],
                      })),
                    });
                  }}
                  className="w-full accent-[#6366F1]"
                />
                <span className="flex justify-between text-[10px] text-slate-400">
                  <span>{PERSEN_KOLOM_MINIMUM}%</span>
                  <span>{maks}%</span>
                </span>
              </label>
            );
          })()}
          {kolom.blok.length === 0 && (
            <p className="mb-2 text-sm text-slate-400">
              Kolom kosong — tambahkan blok anak di bawah ini.
            </p>
          )}
          {kolom.blok.map((anak, j) => (
            <PengaturanBlokAnak
              key={j}
              blok={anak}
              pertama={j === 0}
              terakhir={j === kolom.blok.length - 1}
              onUbah={(baru) =>
                ubahKolom(
                  i,
                  kolom.blok.map((b, k) => (k === j ? baru : b)),
                )
              }
              onGeser={(arah) => {
                const salin = [...kolom.blok];
                const tujuan = j + arah;
                if (tujuan < 0 || tujuan >= salin.length) return;
                [salin[j], salin[tujuan]] = [salin[tujuan], salin[j]];
                ubahKolom(i, salin);
              }}
              onHapus={() =>
                ubahKolom(
                  i,
                  kolom.blok.filter((_, k) => k !== j),
                )
              }
            />
          ))}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {JENIS_ANAK.map(({ jenis, label }) => (
              <button
                key={jenis}
                onClick={() =>
                  ubahKolom(i, [...kolom.blok, blokBaru(jenis)])
                }
                title={`Tambah blok ${label.slice(2)} ke kolom ${i + 1}`}
                className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-[#6366F1] hover:bg-indigo-50 hover:text-[#6366F1]"
              >
                {label}
              </button>
            ))}
          </div>
          </div>
        </details>
      ))}
    </>
  );
}

/** Penyunting satu blok anak di dalam kolom baris. */
function PengaturanBlokAnak({
  blok,
  pertama,
  terakhir,
  onUbah,
  onGeser,
  onHapus,
}: {
  blok: Blok;
  pertama: boolean;
  terakhir: boolean;
  onUbah: (blok: Blok) => void;
  onGeser: (arah: -1 | 1) => void;
  onHapus: () => void;
}) {
  return (
    <div className="mb-3 rounded-lg bg-slate-50 p-2.5">
      <div className="mb-2 flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-600">
          {labelBlok(blok)}
        </span>
        <button
          onClick={() => onGeser(-1)}
          disabled={pertama}
          title="Naikkan blok anak"
          className="rounded px-1 text-slate-400 hover:text-[#6366F1] disabled:opacity-30"
        >
          ↑
        </button>
        <button
          onClick={() => onGeser(1)}
          disabled={terakhir}
          title="Turunkan blok anak"
          className="rounded px-1 text-slate-400 hover:text-[#6366F1] disabled:opacity-30"
        >
          ↓
        </button>
        <button
          onClick={onHapus}
          title="Hapus blok anak"
          className="rounded px-1 text-slate-400 hover:text-red-600"
        >
          ✕
        </button>
      </div>

      {blok.jenis === "teks" && (
        <>
          <KolomIsian label="Gaya teks">
            <select
              className={KELAS_ISIAN}
              value={blok.gaya ?? "biasa"}
              onChange={(e) =>
                onUbah({
                  ...blok,
                  gaya: e.target.value as "biasa" | "judul",
                })
              }
            >
              <option value="biasa">Paragraf biasa</option>
              <option value="judul">Judul bagian</option>
            </select>
          </KolomIsian>
          <KolomIsian label="Isi teks">
            <textarea
              className={KELAS_ISIAN}
              rows={3}
              value={blok.isi}
              onChange={(e) => onUbah({ ...blok, isi: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "gambar" && (
        <>
          <IsianGambar
            label="URL gambar"
            nilai={blok.sumber}
            onUbah={(nilaiBaru) => onUbah({ ...blok, sumber: nilaiBaru })}
          />
          <KolomIsian label="Keterangan / teks alternatif">
            <input
              className={KELAS_ISIAN}
              value={blok.keterangan ?? ""}
              onChange={(e) =>
                onUbah({ ...blok, keterangan: e.target.value })
              }
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "tombol" && (
        <>
          <KolomIsian label="Teks tombol">
            <input
              className={KELAS_ISIAN}
              value={blok.teks}
              onChange={(e) => onUbah({ ...blok, teks: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Tautan">
            <input
              className={KELAS_ISIAN}
              value={blok.tautan ?? ""}
              onChange={(e) => onUbah({ ...blok, tautan: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "proyek" && (
        <>
          <IsianGambar
            label="URL gambar kartu (opsional)"
            nilai={blok.gambar ?? ""}
            onUbah={(nilaiBaru) => onUbah({ ...blok, gambar: nilaiBaru })}
          />
          <KolomIsian label="Judul kartu">
            <input
              className={KELAS_ISIAN}
              value={blok.judul}
              onChange={(e) => onUbah({ ...blok, judul: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Deskripsi">
            <textarea
              className={KELAS_ISIAN}
              rows={2}
              value={blok.deskripsi ?? ""}
              onChange={(e) =>
                onUbah({ ...blok, deskripsi: e.target.value })
              }
            />
          </KolomIsian>
          <KolomIsian label="Tautan (opsional)">
            <input
              className={KELAS_ISIAN}
              value={blok.tautan ?? ""}
              onChange={(e) => onUbah({ ...blok, tautan: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {blok.jenis === "produk" && (
        <>
          <IsianGambar
            label="URL foto produk"
            nilai={blok.gambar ?? ""}
            onUbah={(nilaiBaru) => onUbah({ ...blok, gambar: nilaiBaru })}
          />
          <KolomIsian label="Nama produk">
            <input
              className={KELAS_ISIAN}
              value={blok.nama}
              onChange={(e) => onUbah({ ...blok, nama: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Harga">
            <input
              className={KELAS_ISIAN}
              value={blok.harga}
              onChange={(e) => onUbah({ ...blok, harga: e.target.value })}
            />
          </KolomIsian>
        </>
      )}

      {(blok.jenis === "proyek" ||
        blok.jenis === "produk" ||
        blok.jenis === "teks") && <SakelarKaca blok={blok} onUbah={onUbah} />}

      {blok.jenis !== "teks" &&
        blok.jenis !== "gambar" &&
        blok.jenis !== "tombol" &&
        blok.jenis !== "proyek" &&
        blok.jenis !== "produk" && (
          <p className="text-xs text-slate-400">
            Blok ini berasal dari template; isinya tampil di pratinjau
            dan dapat dihapus atau digeser dari sini.
          </p>
        )}
    </div>
  );
}
