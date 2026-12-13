import { useEffect, useMemo, useState } from "react";
import init, { render, versi_engine } from "./wasm/rakitweb_engine.js";
import type {
  Background,
  Blok,
  Dokumen,
  Parallax,
} from "@rakitweb/shared";

/**
 * Editor RakitWeb — Tahap 1.
 *
 * Tiga panel sesuai desain: blok di kiri, kanvas pratinjau di tengah,
 * pengaturan di kanan. Pratinjau SELALU hasil mesin Rust/Wasm
 * (render() dari crates/engine) — tidak ada render versi React,
 * supaya yang dilihat = yang nanti diekspor (lihat AGENTS.md).
 *
 * Jujur soal tahap ini: tambah blok masih klik (drag-and-drop penuh
 * menyusul), parallax baru tersimpan di data (efek visual menyusul
 * di tahap polish), tombol Ekspor HTML belum berfungsi (Tahap 3).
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
  desktop: "100%",
};

let idBerikutnya = 100;
function buatId(): number {
  idBerikutnya += 1;
  return idBerikutnya;
}

function bungkus(blok: Blok): BlokEditor {
  return { id: buatId(), blok };
}

/** Halaman contoh awal: portofolio sederhana, langsung terlihat hidup. */
const BLOK_AWAL: BlokEditor[] = [
  bungkus({
    jenis: "hero",
    nama: "Gagah Alfiandi Pulungan",
    peran: "IT Developer — Xenoo",
    tombol: "Lihat Proyek",
    background: { jenis: "gradasi", dari: "#6366F1", ke: "#0284C7" },
    parallax: { aktif: true, kecepatan: "pelan" },
  }),
  bungkus({
    jenis: "teks",
    isi: "Halo, saya Xenoo. Halaman ini disusun dari blok di panel kiri, dan pratinjaunya dirender langsung oleh mesin Rust yang dikompilasi ke WebAssembly — JSON masuk, HTML keluar.",
  }),
  bungkus({
    jenis: "baris",
    kolom: [
      {
        lebar: 60,
        blok: [
          {
            jenis: "teks",
            isi: "Kolom kiri ini lebarnya 60. Isinya bisa diganti dari panel pengaturan di kanan setelah blok baris ini dipilih.",
          },
        ],
      },
      {
        lebar: 40,
        blok: [
          {
            jenis: "teks",
            isi: "Kolom kanan lebarnya 40. Di tampilan HP keduanya menumpuk ke bawah.",
          },
        ],
      },
    ],
  }),
  bungkus({
    jenis: "baris",
    kolom: [
      {
        lebar: 1,
        blok: [
          {
            jenis: "proyek",
            judul: "Catat Pengeluaran",
            deskripsi: "App pencatat pengeluaran harian, desain 7 layar.",
          },
        ],
      },
      {
        lebar: 1,
        blok: [
          {
            jenis: "proyek",
            judul: "Pengingat Obat & Vitamin",
            deskripsi: "Pengingat minum obat dengan alarm berdering.",
          },
        ],
      },
      {
        lebar: 1,
        blok: [
          {
            jenis: "proyek",
            judul: "RakitWeb",
            deskripsi: "Website builder drag-and-drop ditenagai WebAssembly.",
          },
        ],
      },
    ],
  }),
  bungkus({
    jenis: "tombol",
    teks: "Hubungi Saya",
    tautan: "mailto:gagahalfiandi3@gmail.com",
  }),
  bungkus({
    jenis: "footer",
    teks: "© 2026 Gagah Alfiandi Pulungan — dibuat dengan RakitWeb",
  }),
];

/** Blok baru bawaan saat ditambah dari panel kiri. */
function blokBaru(jenis: Blok["jenis"]): Blok {
  switch (jenis) {
    case "hero":
      return {
        jenis: "hero",
        nama: "Nama Kamu",
        peran: "Peran / jabatan singkat",
        tombol: "Lihat Proyek",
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
    case "footer":
      return { jenis: "footer", teks: "© 2026 Nama Kamu" };
    default:
      return { jenis: "teks", isi: "Tulis teks di sini…" };
  }
}

const DAFTAR_BLOK: { jenis: Blok["jenis"]; label: string; ikon: string }[] = [
  { jenis: "hero", label: "Hero", ikon: "▭" },
  { jenis: "teks", label: "Teks", ikon: "¶" },
  { jenis: "tombol", label: "Tombol", ikon: "⬭" },
  { jenis: "baris", label: "Baris / Kolom", ikon: "▦" },
  { jenis: "proyek", label: "Kartu", ikon: "▤" },
  { jenis: "footer", label: "Footer", ikon: "▬" },
];

function labelBlok(blok: Blok): string {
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
    case "footer":
      return "Footer";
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
];

const SWATCH_GRADASI: { nama: string; dari: string; ke: string }[] = [
  { nama: "Indigo → Biru", dari: "#6366F1", ke: "#0284C7" },
  { nama: "Teal → Hijau", dari: "#0D9488", ke: "#65A30D" },
  { nama: "Ungu → Pink", dari: "#7C3AED", ke: "#DB2777" },
  { nama: "Kuning → Oranye", dari: "#F59E0B", ke: "#EA580C" },
];

export default function App() {
  const [daftarBlok, setDaftarBlok] = useState<BlokEditor[]>(BLOK_AWAL);
  const [idTerpilih, setIdTerpilih] = useState<number | null>(
    BLOK_AWAL[0]?.id ?? null,
  );
  const [ukuran, setUkuran] = useState<UkuranPratinjau>("desktop");
  const [mesinSiap, setMesinSiap] = useState(false);
  const [versi, setVersi] = useState("");
  const [galat, setGalat] = useState("");
  const [html, setHtml] = useState("");

  useEffect(() => {
    let aktif = true;
    init()
      .then(() => {
        if (!aktif) return;
        setVersi(versi_engine());
        setMesinSiap(true);
      })
      .catch((e: unknown) => {
        if (aktif) setGalat(String(e));
      });
    return () => {
      aktif = false;
    };
  }, []);

  const dokumen: Dokumen = useMemo(
    () => ({
      judul: "Portofolio Xenoo",
      tema: { warnaUtama: "#6366F1", font: "Plus Jakarta Sans" },
      blok: daftarBlok.map((b) => b.blok),
    }),
    [daftarBlok],
  );

  // Satu panggilan besar ke Wasm per perubahan dokumen (AGENTS.md #4).
  useEffect(() => {
    if (!mesinSiap) return;
    setHtml(render(JSON.stringify(dokumen)));
  }, [mesinSiap, dokumen]);

  const terpilih = daftarBlok.find((b) => b.id === idTerpilih) ?? null;

  function tambahBlok(jenis: Blok["jenis"]) {
    const baru = bungkus(blokBaru(jenis));
    setDaftarBlok((lama) => [...lama, baru]);
    setIdTerpilih(baru.id);
  }

  function ubahBlok(id: number, blok: Blok) {
    setDaftarBlok((lama) =>
      lama.map((b) => (b.id === id ? { ...b, blok } : b)),
    );
  }

  function hapusBlok(id: number) {
    setDaftarBlok((lama) => lama.filter((b) => b.id !== id));
    if (idTerpilih === id) setIdTerpilih(null);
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

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      {/* ── Toolbar atas ─────────────────────────────────────────── */}
      <header className="flex items-center gap-4 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-extrabold text-[#6366F1]">
            RakitWeb
          </span>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-[#6366F1]">
            Ditenagai WebAssembly
          </span>
        </div>
        <span className="text-sm text-slate-500">
          Proyek: <span className="font-semibold text-slate-700">Portofolio Xenoo</span>
        </span>

        <div className="mx-auto flex rounded-full bg-slate-100 p-1 text-sm">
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
          disabled
          title="Ekspor HTML satu file menyusul di Tahap 3"
          className="cursor-not-allowed rounded-full bg-[#F59E0B] px-4 py-1.5 text-sm font-bold text-slate-900 opacity-50"
        >
          Ekspor HTML
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ── Panel kiri: daftar blok + susunan halaman ──────────── */}
        <aside className="flex w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-slate-200 bg-white p-3">
          <section>
            <h2 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              Tambah Blok
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {DAFTAR_BLOK.map(({ jenis, label, ikon }) => (
                <button
                  key={jenis}
                  onClick={() => tambahBlok(jenis)}
                  className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 px-2 py-3 text-sm font-medium text-slate-700 transition hover:border-[#6366F1] hover:bg-indigo-50 hover:text-[#6366F1]"
                >
                  <span className="text-lg leading-none">{ikon}</span>
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-400">
              Klik untuk menambah blok. Drag-and-drop penuh menyusul.
            </p>
          </section>

          <section className="min-h-0">
            <h2 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              Susunan Halaman
            </h2>
            <ul className="flex flex-col gap-1">
              {daftarBlok.map((b, i) => (
                <li
                  key={b.id}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm ${
                    b.id === idTerpilih
                      ? "bg-indigo-50 font-semibold text-[#6366F1] ring-1 ring-[#6366F1]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <button
                    onClick={() => setIdTerpilih(b.id)}
                    className="min-w-0 flex-1 truncate text-left"
                    title={labelBlok(b.blok)}
                  >
                    {labelBlok(b.blok)}
                  </button>
                  <button
                    onClick={() => geserBlok(b.id, -1)}
                    disabled={i === 0}
                    title="Naikkan blok"
                    className="rounded px-1 text-slate-400 hover:text-[#6366F1] disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => geserBlok(b.id, 1)}
                    disabled={i === daftarBlok.length - 1}
                    title="Turunkan blok"
                    className="rounded px-1 text-slate-400 hover:text-[#6366F1] disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => hapusBlok(b.id)}
                    title="Hapus blok"
                    className="rounded px-1 text-slate-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            {daftarBlok.length === 0 && (
              <p className="text-sm text-slate-400">
                Halaman kosong — tambah blok dari atas ya.
              </p>
            )}
          </section>

          <p className="mt-auto text-[11px] text-slate-400">
            {versi ? `Mesin: ${versi}` : "Memuat mesin WebAssembly…"}
          </p>
        </aside>

        {/* ── Kanvas tengah: pratinjau dari mesin Wasm ───────────── */}
        <main className="min-w-0 flex-1 overflow-y-auto p-6">
          {galat ? (
            <p className="mx-auto max-w-xl rounded-xl bg-red-50 p-4 text-red-700">
              Gagal memuat mesin Wasm: {galat}
            </p>
          ) : (
            <div
              className="mx-auto rounded-2xl bg-white px-6 py-2 shadow-sm ring-1 ring-slate-200 transition-[max-width] duration-300"
              style={{ maxWidth: LEBAR_PRATINJAU[ukuran] }}
              // HTML keluaran mesin render kita sendiri; teks pengguna
              // sudah di-escape di sisi Rust (lihat crates/engine).
              dangerouslySetInnerHTML={{
                __html: html || "<p>Merender pratinjau…</p>",
              }}
            />
          )}
        </main>

        {/* ── Panel kanan: pengaturan blok terpilih ──────────────── */}
        <aside className="w-72 shrink-0 overflow-y-auto border-l border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-xs font-bold tracking-wide text-slate-500 uppercase">
            Pengaturan Blok
          </h2>
          {terpilih ? (
            <PanelPengaturan
              key={terpilih.id}
              blok={terpilih.blok}
              onUbah={(blok) => ubahBlok(terpilih.id, blok)}
              onHapus={() => hapusBlok(terpilih.id)}
            />
          ) : (
            <p className="text-sm text-slate-400">
              Pilih blok dari susunan halaman untuk mengatur isinya.
            </p>
          )}
        </aside>
      </div>
    </div>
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

function PanelPengaturan({
  blok,
  onUbah,
  onHapus,
}: {
  blok: Blok;
  onUbah: (blok: Blok) => void;
  onHapus: () => void;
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
          <KolomIsian label="Nama">
            <input
              className={KELAS_ISIAN}
              value={blok.nama}
              onChange={(e) => onUbah({ ...blok, nama: e.target.value })}
            />
          </KolomIsian>
          <KolomIsian label="Peran / jabatan">
            <input
              className={KELAS_ISIAN}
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
        </>
      )}

      {blok.jenis === "teks" && (
        <KolomIsian label="Isi teks">
          <textarea
            className={KELAS_ISIAN}
            rows={5}
            value={blok.isi}
            onChange={(e) => onUbah({ ...blok, isi: e.target.value })}
          />
        </KolomIsian>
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
        <PengaturanBaris blok={blok} onUbah={onUbah} />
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
                title={nama}
                onClick={() =>
                  aturBackground({ jenis: "warna", warna })
                }
                className={`h-8 w-8 rounded-full ring-2 ring-offset-1 transition ${
                  aktif ? "ring-[#6366F1]" : "ring-slate-200 hover:ring-slate-300"
                }`}
                style={{ background: warna }}
              />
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
                title={`Gradasi ${nama}`}
                onClick={() =>
                  aturBackground({ jenis: "gradasi", dari, ke })
                }
                className={`h-8 w-12 rounded-full ring-2 ring-offset-1 transition ${
                  aktif ? "ring-[#6366F1]" : "ring-slate-200 hover:ring-slate-300"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${dari}, ${ke})`,
                }}
              />
            );
          })}
        </div>
        <button
          onClick={() => aturBackground(undefined)}
          className="text-sm font-medium text-slate-500 underline-offset-2 hover:text-[#6366F1] hover:underline"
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
          Pengaturannya tersimpan di data blok; efek geraknya menyusul di
          tahap polish.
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

/** Pengaturan khusus baris: rasio lebar + isi teks tiap kolom. */
function PengaturanBaris({
  blok,
  onUbah,
}: {
  blok: Extract<Blok, { jenis: "baris" }>;
  onUbah: (blok: Blok) => void;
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

  function aturIsiKolom(indeks: number, isi: string) {
    onUbah({
      ...blok,
      kolom: blok.kolom.map((k, i) =>
        i === indeks ? { ...k, blok: [{ jenis: "teks", isi }] } : k,
      ),
    });
  }

  return (
    <>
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
      {blok.kolom.map((kolom, i) => {
        const isiTeks =
          kolom.blok.length === 1 && kolom.blok[0].jenis === "teks"
            ? kolom.blok[0].isi
            : null;
        return isiTeks !== null ? (
          <KolomIsian key={i} label={`Isi kolom ${i + 1}`}>
            <textarea
              className={KELAS_ISIAN}
              rows={3}
              value={isiTeks}
              onChange={(e) => aturIsiKolom(i, e.target.value)}
            />
          </KolomIsian>
        ) : (
          <p key={i} className="mb-3 text-sm text-slate-400">
            Kolom {i + 1} berisi {kolom.blok.map(labelBlok).join(", ")} —
            edit isinya menyusul saat blok bersarang bisa dipilih.
          </p>
        );
      })}
    </>
  );
}
