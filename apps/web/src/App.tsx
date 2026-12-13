import { useEffect, useState } from "react";
import init, { render, versi_engine } from "./wasm/rakitweb_engine.js";

/**
 * Halaman bukti Tahap 0: memuat modul WebAssembly hasil wasm-pack,
 * mengirim satu dokumen JSON ke mesin Rust, dan menampilkan HTML
 * yang dikembalikan mesin. Editor drag-and-drop menyusul di Tahap 1.
 */
const dokumenContoh = {
  judul: "Portofolio Xenoo",
  tema: { warnaUtama: "#6366F1", font: "Plus Jakarta Sans" },
  blok: [
    {
      jenis: "hero",
      nama: "Gagah Alfiandi Pulungan",
      peran: "IT Developer",
      tombol: "Lihat Proyek",
    },
    {
      jenis: "baris",
      kolom: [
        {
          lebar: 60,
          blok: [
            {
              jenis: "teks",
              isi: "Halo, saya Xenoo. Halaman ini dirender oleh mesin Rust yang dikompilasi ke WebAssembly — JSON masuk, HTML keluar.",
            },
          ],
        },
        {
          lebar: 40,
          blok: [
            {
              jenis: "teks",
              isi: "Kolom kanan ini lebarnya 40, kolom kiri 60. Di HP keduanya menumpuk ke bawah.",
            },
          ],
        },
      ],
    },
    { jenis: "tombol", teks: "Ekspor HTML", tautan: "#" },
  ],
};

export default function App() {
  const [html, setHtml] = useState<string>("");
  const [versi, setVersi] = useState<string>("");
  const [galat, setGalat] = useState<string>("");

  useEffect(() => {
    let aktif = true;
    init()
      .then(() => {
        if (!aktif) return;
        setVersi(versi_engine());
        setHtml(render(JSON.stringify(dokumenContoh)));
      })
      .catch((e: unknown) => {
        if (aktif) setGalat(String(e));
      });
    return () => {
      aktif = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-extrabold text-[#6366F1]">RakitWeb</h1>
        <p className="mt-2 text-slate-600">
          Rakit web sendiri dari blok — ditenagai WebAssembly.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {versi
            ? `Mesin terhubung: ${versi} · Tahap 0 (bukti pipa)`
            : "Memuat mesin WebAssembly…"}
        </p>
      </header>

      {galat ? (
        <p className="rounded-xl bg-red-50 p-4 text-red-700">
          Gagal memuat mesin Wasm: {galat}
        </p>
      ) : html ? (
        <div
          className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
          // HTML ini keluaran mesin render kita sendiri; teks pengguna
          // sudah di-escape di sisi Rust (lihat crates/engine).
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <p className="text-center text-slate-500">Merender contoh…</p>
      )}

      <footer className="mt-8 text-center text-sm text-slate-500">
        Editor drag-and-drop menyusul di Tahap 1. Lisensi MIT.
      </footer>
    </main>
  );
}
