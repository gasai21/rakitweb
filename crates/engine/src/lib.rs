//! Mesin render RakitWeb.
//!
//! Satu fungsi inti: [`render`] menerima dokumen halaman sebagai JSON
//! (bentuknya didefinisikan di `packages/shared`) dan mengembalikan
//! HTML jadi. Hasil yang sama dipakai untuk pratinjau dan ekspor,
//! jadi yang dilihat pengguna persis yang dia unduh.
//!
//! Tahap 1: blok hero, teks, tombol, baris/kolom, kartu proyek, dan
//! footer, lengkap dengan background warna/gradasi. Parallax keluar
//! sebagai atribut `data-parallax`.
//!
//! Tahap 4: tema halaman (palet warna + font di JSON dokumen)
//! diterapkan mesin sebagai variabel CSS `--rakitweb-*` di hasil
//! render, dan warna latar/teks/font yang sama masuk CSS file
//! ekspor — pratinjau dan ekspor tetap konsisten.
//!
//! Tahap 5: blok navbar, gambar, kartu produk, banner promo, footer
//! multi-kolom, hero dua sisi bergambar, judul bagian, dan font
//! display tema (`fontJudul`) untuk halaman kompleks setara landing
//! page toko. URL gambar dibatasi http(s); teks selalu di-escape.
//!
//! Tahap 3: [`ekspor`] membungkus hasil [`render`] yang sama persis
//! menjadi satu file HTML mandiri (CSS + script parallax tertanam,
//! tanpa CDN), jadi yang diunduh pengguna = yang dia lihat di
//! pratinjau. Teks pengguna selalu di-escape.

use serde::Deserialize;
use wasm_bindgen::prelude::*;

/// Versi mesin, untuk ditampilkan editor (dan bukti modul termuat).
#[wasm_bindgen]
pub fn versi_engine() -> String {
    format!("rakitweb-engine {}", env!("CARGO_PKG_VERSION"))
}

/// Render dokumen JSON menjadi HTML.
///
/// Mengembalikan pesan kesalahan sebagai HTML komentar + paragraf
/// kalau JSON tidak valid, supaya editor tetap bisa menampilkannya.
#[wasm_bindgen]
pub fn render(dokumen_json: &str) -> String {
    match render_dokumen(dokumen_json, true) {
        Ok(html) => html,
        Err(pesan) => format!(
            "<p style=\"color:#b91c1c\">Dokumen tidak valid: {}</p>",
            escape(&pesan)
        ),
    }
}

/// Ekspor dokumen JSON menjadi SATU file HTML mandiri.
///
/// Isi halamannya hasil [`render`] yang sama persis dengan pratinjau;
/// fungsi ini hanya membungkusnya: `<head>` (judul dari nama proyek,
/// meta viewport, bahasa id), CSS tertanam (responsif, kolom
/// menumpuk di HP), dan — hanya kalau bloknya ada — script
/// parallax dan/atau hitung mundur kecil tertanam. Tidak ada
/// ketergantungan CDN:
/// font memakai font tema kalau tersedia di perangkat, kalau tidak
/// jatuh ke font sistem.
#[wasm_bindgen]
pub fn ekspor(dokumen_json: &str) -> String {
    let dokumen: Dokumen = match serde_json::from_str(dokumen_json) {
        Ok(d) => d,
        Err(pesan) => {
            return format!(
                "<!DOCTYPE html>\n<html lang=\"id\"><head><meta charset=\"utf-8\">\
                 <title>Dokumen tidak valid</title></head><body>\
                 <p>Dokumen tidak valid: {}</p></body></html>",
                escape(&pesan.to_string())
            )
        }
    };
    let isi = render_dokumen(dokumen_json, false).unwrap_or_default();
    // Skrip hanya di ekspor: parallax dan/atau hitung mundur,
    // sesuai blok yang ada di dokumen (termasuk bersarang).
    let mut skrip = String::new();
    if ada_parallax_aktif(&dokumen.blok) {
        skrip.push_str(&format!("\n<script>{}</script>", SKRIP_PARALLAX));
    }
    if ada_hitung_mundur(&dokumen.blok) {
        skrip.push_str(&format!("\n<script>{}</script>", SKRIP_HITUNG_MUNDUR));
    }
    format!(
        "<!DOCTYPE html>\n\
         <html lang=\"id\">\n\
         <head>\n\
         <meta charset=\"utf-8\">\n\
         <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n\
         <title>{judul}</title>\n\
         <meta name=\"generator\" content=\"RakitWeb\">\n\
         <style>{css}</style>\n\
         </head>\n\
         <body>\n\
         <main class=\"rakitweb-halaman\">\n{isi}\n</main>{skrip}\n\
         </body>\n\
         </html>\n",
        judul = escape(&dokumen.judul),
        css = css_ekspor(&tema_terap(&dokumen.tema)),
    )
}

/// CSS tertanam file ekspor. Gaya per blok sudah inline dari
/// `render()`; CSS ini hanya fondasi halaman + responsivitas.
/// Warna latar/teks dan font mengikuti tema dokumen, sama seperti
/// variabel CSS yang diterapkan `render()` di pratinjau.
fn css_ekspor(tema: &TemaTerap) -> String {
    format!(
        "*{{box-sizing:border-box}}\
html,body{{margin:0;padding:0;width:100%;overflow-x:hidden;container-type:inline-size}}\
body{{background:{latar};color:{teks};\
font-family:'{font}',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;\
-webkit-font-smoothing:antialiased}}\
.rakitweb-halaman{{width:100%;max-width:1200px;margin:0 auto;padding:0;overflow-x:hidden;container-type:inline-size}}\
.rakitweb-halaman>section{{border-radius:0!important;max-width:100%}}\
img{{max-width:100%;height:auto}}\
[data-parallax]{{background-repeat:no-repeat}}\
@container (max-width:640px){{.rw-baris{{flex-direction:column}}.rw-kolom{{width:100%}}}}\
@media (prefers-reduced-motion:reduce){{\
*{{animation:none!important;transition:none!important}}}}",
        latar = tema.latar,
        teks = tema.teks,
        font = tema.font,
    )
}


/// Script parallax tertanam (pratinjau editor memakai logika yang
/// sama di apps/web). Menggeser posisi background blok
/// `data-parallax` mengikuti scroll via requestAnimationFrame —
/// bloknya sendiri tidak bergerak, jadi tidak ada celah kosong.
/// Menghormati prefers-reduced-motion; di layar sempit geraknya
/// dilembutkan separuh supaya hemat baterai dan tidak pusing.
const SKRIP_PARALLAX: &str = r#"
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var faktor = { pelan: 0.06, sedang: 0.12, cepat: 0.2 };
  var elemen = Array.prototype.slice.call(
    document.querySelectorAll("[data-parallax]")
  );
  if (!elemen.length) return;
  elemen.forEach(function (el) {
    el.style.backgroundSize = "100% 140%";
    el.style.backgroundPosition = "50% 50%";
  });
  var terjadwal = false;
  function gambar() {
    terjadwal = false;
    var lembut = window.innerWidth < 640 ? 0.5 : 1;
    var tengahLayar = window.innerHeight / 2;
    elemen.forEach(function (el) {
      var kotak = el.getBoundingClientRect();
      if (kotak.bottom < 0 || kotak.top > window.innerHeight) return;
      var jarak = (kotak.top + kotak.height / 2 - tengahLayar) /
        window.innerHeight;
      var f = (faktor[el.getAttribute("data-parallax")] || faktor.pelan) *
        lembut;
      var y = 50 + jarak * f * 100;
      el.style.backgroundPosition = "50% " + y.toFixed(2) + "%";
    });
  }
  function mintaGambar() {
    if (!terjadwal) {
      terjadwal = true;
      requestAnimationFrame(gambar);
    }
  }
  // capture=true: ikut menangkap scroll wadah pratinjau di editor.
  document.addEventListener("scroll", mintaGambar, true);
  window.addEventListener("resize", mintaGambar);
  mintaGambar();
})();
"#;

/// Ada blok parallax aktif di dokumen? (termasuk bersarang di kolom)
fn ada_parallax_aktif(blok: &[Blok]) -> bool {
    blok.iter().any(|b| {
        let (parallax, kolom) = match b {
            Blok::Hero { parallax, isi, .. } if isi.is_some() => {
                return parallax.as_ref().is_some_and(|p| p.aktif)
                    || isi.as_ref().is_some_and(|items| ada_parallax_aktif(items));
            }
            Blok::Hero { parallax, .. }
            | Blok::Navbar { parallax, .. }
            | Blok::Teks { parallax, .. }
            | Blok::Gambar { parallax, .. }
            | Blok::Tombol { parallax, .. }
            | Blok::Proyek { parallax, .. }
            | Blok::Produk { parallax, .. }
            | Blok::Banner { parallax, .. }
            | Blok::HitungMundur { parallax, .. }
            | Blok::Footer { parallax, .. }
            | Blok::FooterKolom { parallax, .. } => (parallax, None),
            Blok::Baris {
                parallax, kolom, ..
            } => (parallax, Some(kolom)),
            Blok::Lainnya => return false,
        };
        parallax.as_ref().is_some_and(|p| p.aktif)
            || kolom.is_some_and(|ks| {
                ks.iter().any(|k| ada_parallax_aktif(&k.blok))
            })
    })
}

/// Script hitung mundur tertanam, hanya di file ekspor (pratinjau
/// editor menampilkan "--"). Mengupdate semua wadah
/// `[data-rw-countdown]` tiap detik menuju waktu target ISO di
/// atributnya, lalu berhenti tepat di nol.
const SKRIP_HITUNG_MUNDUR: &str = r#"
(function () {
  var wadah = Array.prototype.slice.call(
    document.querySelectorAll("[data-rw-countdown]")
  );
  if (!wadah.length) return;
  function dua(n) { return (n < 10 ? "0" : "") + n; }
  function isi(el, nama, nilai) {
    var span = el.querySelector('[data-rw-cd="' + nama + '"]');
    if (span) span.textContent = nilai;
  }
  function perbarui() {
    var sekarang = Date.now();
    var masihJalan = false;
    wadah.forEach(function (el) {
      var target = Date.parse(el.getAttribute("data-rw-countdown"));
      if (isNaN(target)) return;
      var sisa = Math.max(0, Math.floor((target - sekarang) / 1000));
      if (sisa > 0) masihJalan = true;
      isi(el, "hari", String(Math.floor(sisa / 86400)));
      isi(el, "jam", dua(Math.floor(sisa / 3600) % 24));
      isi(el, "menit", dua(Math.floor(sisa / 60) % 60));
      isi(el, "detik", dua(sisa % 60));
    });
    if (!masihJalan && pengatur) clearInterval(pengatur);
  }
  var pengatur = setInterval(perbarui, 1000);
  perbarui();
})();
"#;

/// Ada blok hitung mundur di dokumen? (termasuk bersarang di
/// kolom baris dan isi hero)
fn ada_hitung_mundur(blok: &[Blok]) -> bool {
    blok.iter().any(|b| match b {
        Blok::HitungMundur { .. } => true,
        Blok::Baris { kolom, .. } => {
            kolom.iter().any(|k| ada_hitung_mundur(&k.blok))
        }
        Blok::Hero { isi: Some(items), .. } => ada_hitung_mundur(items),
        _ => false,
    })
}

#[derive(Deserialize)]
struct Dokumen {
    judul: String,
    tema: Tema,
    blok: Vec<Blok>,
}

/// Tema halaman dari JSON dokumen (acuan: `Tema` di
/// `packages/shared`). Field selain warna utama/font opsional supaya
/// dokumen lama tetap bisa dirender.
#[derive(Deserialize)]
struct Tema {
    #[serde(rename = "warnaUtama")]
    warna_utama: String,
    font: String,
    #[serde(rename = "warnaLatar", default)]
    warna_latar: Option<String>,
    #[serde(rename = "warnaTeks", default)]
    warna_teks: Option<String>,
    #[serde(rename = "warnaAksen", default)]
    warna_aksen: Option<String>,
    #[serde(rename = "fontJudul", default)]
    font_judul: Option<String>,
}

/// Tema yang sudah divalidasi/diberi bawaan, siap dipakai render.
struct TemaTerap {
    utama: String,
    latar: String,
    teks: String,
    aksen: String,
    font: String,
    font_judul: String,
    /// Tema berlatar gelap: permukaan kartu/navbar ikut gelap agar
    /// teks tema yang terang tetap terbaca (bukan putih di putih).
    gelap: bool,
    /// Warna permukaan kartu bawaan mengikuti terang/gelap tema.
    permukaan: String,
}

fn tema_terap(tema: &Tema) -> TemaTerap {
    let latar = tema
        .warna_latar
        .as_deref()
        .map(warna_aman_atau)
        .unwrap_or_else(|| "#F8FAFC".to_string());
    let gelap = !warna_terang(&latar);
    TemaTerap {
        permukaan: if gelap { "#1F2937".into() } else { "#fff".into() },
        gelap,
        latar,
        utama: warna_aman(&tema.warna_utama),
        teks: tema
            .warna_teks
            .as_deref()
            .map(warna_aman_atau)
            .unwrap_or_else(|| "#111827".to_string()),
        aksen: tema
            .warna_aksen
            .as_deref()
            .map(warna_aman_atau)
            .unwrap_or_else(|| "#F59E0B".to_string()),
        font: font_aman(&tema.font),
        font_judul: tema
            .font_judul
            .as_deref()
            .map(font_aman)
            .filter(|f| f != "system-ui")
            .unwrap_or_else(|| font_aman(&tema.font)),
    }
}

/// Seperti `warna_aman`, tapi warna tidak valid jatuh ke abu netral
/// (bukan indigo) — untuk latar/teks/aksen tema.
fn warna_aman_atau(warna: &str) -> String {
    let hasil = warna_aman(warna);
    if hasil == "#6366F1" && !warna.eq_ignore_ascii_case("#6366F1") {
        "#F8FAFC".to_string()
    } else {
        hasil
    }
}

/// Nama font hanya huruf/angka/spasi/strip; selain itu dibuang
/// supaya tidak bisa keluar dari deklarasi CSS.
fn font_aman(font: &str) -> String {
    let bersih: String = font
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == ' ' || *c == '-')
        .collect();
    let bersih = bersih.trim().to_string();
    if bersih.is_empty() {
        "system-ui".to_string()
    } else {
        bersih
    }
}

/// Background blok, dipilih dari panel pengaturan editor.
/// Bentuknya mengikuti `Background` di `packages/shared`.
#[derive(Deserialize, Clone)]
#[serde(tag = "jenis", rename_all = "lowercase")]
enum Background {
    Warna { warna: String },
    Gradasi { dari: String, ke: String },
    Gambar {
        sumber: String,
        lapisan: Option<String>,
    },
}

/// Efek visual blok (acuan: `Efek` di packages/shared).
/// Saat ini yang dirender mesin: kaca buram (glassmorphism).
#[derive(Deserialize, Clone, Default)]
struct Efek {
    #[serde(rename = "kacaBuram", default)]
    kaca_buram: Option<bool>,
}

impl Efek {
    fn kaca(&self) -> bool { self.kaca_buram.unwrap_or(false) }
}

/// Gaya kartu kaca: transparan, blur latar, border tipis terang.
/// Untuk item di atas foto (mis. statistik di dalam hero).
const GAYA_KACA: &str = "background:rgba(255,255,255,.16);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.45);box-shadow:0 8px 32px rgba(0,0,0,.18)";

/// Pengaturan parallax: keluar sebagai atribut `data-parallax`;
/// efek geraknya dijalankan script kecil (lihat [`SKRIP_PARALLAX`]).
#[derive(Deserialize, Clone)]
struct Parallax {
    aktif: bool,
    kecepatan: String,
}

#[derive(Deserialize)]
#[serde(tag = "jenis", rename_all = "lowercase")]
enum Blok {
    Hero {
        nama: String,
        peran: Option<String>,
        tombol: Option<String>,
        label: Option<String>,
        gambar: Option<String>,
        /// Item di dalam hero (statistik/tombol/kartu kecil).
        isi: Option<Vec<Blok>>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Navbar {
        logo: String,
        menu: Vec<String>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Teks {
        isi: String,
        gaya: Option<String>,
        efek: Option<Efek>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Gambar {
        sumber: String,
        keterangan: Option<String>,
        ukuran: Option<String>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Tombol {
        teks: String,
        tautan: Option<String>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    /// Kartu proyek di panel editor.
    Proyek {
        judul: String,
        deskripsi: Option<String>,
        tautan: Option<String>,
        gambar: Option<String>,
        efek: Option<Efek>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Produk {
        gambar: Option<String>,
        nama: String,
        harga: String,
        tautan: Option<String>,
        efek: Option<Efek>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Banner {
        gambar: Option<String>,
        judul: String,
        teks: Option<String>,
        tombol: Option<String>,
        tautan: Option<String>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Footer {
        teks: String,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    #[serde(rename = "footer-kolom")]
    FooterKolom {
        kolom: Vec<KolomFooter>,
        #[serde(rename = "teksBawah")]
        teks_bawah: Option<String>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    /// Hitung mundur acara (mis. undangan): `target` waktu ISO,
    /// mis. "2027-02-13T09:00:00+07:00". Angka diisi script
    /// ekspor; pratinjau menampilkan "--".
    #[serde(rename = "hitung-mundur")]
    HitungMundur {
        judul: Option<String>,
        target: String,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Baris {
        kolom: Vec<Kolom>,
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    /// Blok yang belum didukung mesin versi ini: dilewati diam-diam
    /// supaya dokumen dari versi lebih baru tidak membuat render gagal.
    #[serde(other)]
    Lainnya,
}

#[derive(Deserialize)]
struct Kolom {
    lebar: f64,
    blok: Vec<Blok>,
}

#[derive(Deserialize)]
struct KolomFooter {
    judul: String,
    isi: Vec<String>,
}

fn render_dokumen(json: &str, editor: bool) -> Result<String, String> {
    let dokumen: Dokumen =
        serde_json::from_str(json).map_err(|e| e.to_string())?;
    let tema = tema_terap(&dokumen.tema);
    let mut html = String::new();
    // Variabel CSS tema: satu sumber warna untuk pratinjau & ekspor.
    html.push_str(&format!(
        "<section style=\"--rakitweb-utama:{utama};--rakitweb-latar:{latar};--rakitweb-teks:{teks};--rakitweb-aksen:{aksen};font-family:'{font}',sans-serif;background:{latar};color:{teks};font-size:17px;line-height:1.65;border-radius:16px;padding:4px 16px;overflow:hidden;width:100%;max-width:100%;box-sizing:border-box;container-type:inline-size\">",
        utama = tema.utama,
        latar = tema.latar,
        teks = tema.teks,
        aksen = tema.aksen,
        font = tema.font,
    ));
    // CSS navbar responsif: di wadah sempit menu menjadi hamburger
    // (checkbox tanpa JavaScript, bekerja di pratinjau dan ekspor).
    html.push_str(
        "<style>.rw-nav-burger{position:absolute;opacity:0;pointer-events:none}.rw-nav-menu{display:flex;gap:16px 24px;flex-wrap:wrap;align-items:center}\
         @container (max-width:640px){.rw-kolom>*{margin-top:0!important;margin-bottom:0!important}.rw-nav-burger{position:static;opacity:1;pointer-events:auto;margin-left:auto;cursor:pointer;font-size:24px;line-height:1;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:10px}\
         .rw-nav-menu{width:100%;flex-direction:column;align-items:flex-start;gap:12px;max-height:0;overflow:hidden;opacity:0}\
         .rw-nav-toggle:checked~.rw-nav-menu{max-height:80dvh;overflow-y:auto;opacity:1;padding-top:12px;margin-top:4px;border-top:1px solid rgba(127,127,127,.18)}.rw-nav-menu a{display:block;width:100%;padding:10px 4px;box-sizing:border-box}}\
         @media (max-width:640px){.rw-nav-burger{position:static;opacity:1;pointer-events:auto;margin-left:auto;cursor:pointer;font-size:24px;line-height:1;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:10px}\
         .rw-nav-menu{width:100%;flex-direction:column;align-items:flex-start;gap:12px;max-height:0;overflow:hidden;opacity:0}\
         .rw-nav-toggle:checked~.rw-nav-menu{max-height:80dvh;overflow-y:auto;opacity:1;padding-top:12px;margin-top:4px;border-top:1px solid rgba(127,127,127,.18)}.rw-nav-menu a{display:block;width:100%;padding:10px 4px;box-sizing:border-box}}</style>",
    );
    html.push_str(&format!("<!-- {} -->\n", escape(&dokumen.judul)));
    let mut penanda = 0usize;
    for (indeks, blok) in dokumen.blok.iter().enumerate() {
        // Penanda editor (indeks blok + kolom teks yang dapat
        // disunting langsung) hanya pada render pratinjau editor;
        // file ekspor tidak membawa penanda apa pun.
        if editor {
            html.push_str(&format!(
                "<div data-rw-indeks=\"{indeks}\" style=\"display:contents\">"
            ));
        }
        render_blok(
            blok,
            &tema,
            &mut html,
            &mut penanda,
            editor,
            &indeks.to_string(),
            true,
        );
        if editor {
            html.push_str("</div>");
        }
    }
    html.push_str("</section>");
    Ok(html)
}

/// CSS background dari pilihan panel; kosong kalau tidak dipilih.
/// Warna selalu lewat `warna_aman`, URL gambar hanya diterima kalau
/// http(s) dan tanpa karakter yang bisa keluar dari url('...').
fn gaya_background(background: &Option<Background>) -> String {
    match background {
        Some(Background::Warna { warna }) => {
            format!("background:{};", warna_aman(warna))
        }
        Some(Background::Gradasi { dari, ke }) => format!(
            "background:linear-gradient(135deg,{},{});",
            warna_aman(dari),
            warna_aman(ke)
        ),
        Some(Background::Gambar { sumber, lapisan }) => {
            if !url_gambar_aman(sumber) {
                return String::new();
            }
            let lapisan_css = match lapisan.as_deref() {
                Some("gelap") => {
                    "linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),"
                }
                Some("terang") => {
                    "linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,.55)),"
                }
                _ => "",
            };
            format!(
                "background:{lapisan_css}url('{}') center/cover no-repeat;",
                escape(sumber)
            )
        }
        None => String::new(),
    }
}

/// Atribut data parallax untuk script gerak parallax.
fn atribut_parallax(parallax: &Option<Parallax>) -> String {
    match parallax {
        Some(p) if p.aktif => {
            let kecepatan = match p.kecepatan.as_str() {
                "sedang" => "sedang",
                "cepat" => "cepat",
                _ => "pelan",
            };
            format!(" data-parallax=\"{kecepatan}\"")
        }
        _ => String::new(),
    }
}

/// Font display judul tema sebagai deklarasi CSS siap pakai.
fn gaya_font_judul(tema: &TemaTerap) -> String {
    format!("font-family:'{}',Georgia,serif;", tema.font_judul)
}

/// Warna hex tergolong terang? Untuk memilih warna teks di atas
/// background blok (hero latar hijau muda butuh teks gelap).
fn warna_terang(warna: &str) -> bool {
    let hex = warna.trim_start_matches('#');
    if hex.len() != 6 {
        return false;
    }
    let nilai = |i: usize| u8::from_str_radix(&hex[i..i + 2], 16).unwrap_or(0);
    let (r, g, b) = (nilai(0) as f32, nilai(2) as f32, nilai(4) as f32);
    (0.299 * r + 0.587 * g + 0.114 * b) > 170.0
}

/// Background blok tergolong terang (warna/gradasi awal terang).
fn background_terang(background: &Option<Background>) -> bool {
    match background {
        Some(Background::Warna { warna }) => warna_terang(warna),
        Some(Background::Gradasi { dari, .. }) => warna_terang(dari),
        _ => false,
    }
}

/// Warna teks yang terbaca di atas background blok tertentu.
/// Background terang selalu memakai teks gelap tetap — bukan warna
/// teks tema, karena tema gelap berteks putih akan hilang di atas
/// background terang bawaan template (hijau muda, kartu putih).
fn teks_kontras(background: &Option<Background>, tema: &TemaTerap) -> String {
    match background {
        Some(Background::Warna { warna }) => {
            if warna_terang(warna) { "#111827".into() } else { "#fff".into() }
        }
        Some(Background::Gradasi { dari, ke }) => {
            if warna_terang(dari) && warna_terang(ke) {
                "#111827".into()
            } else {
                "#fff".into()
            }
        }
        Some(Background::Gambar { .. }) => "#fff".into(),
        None => tema.teks.clone(),
    }
}

/// Warna aksen/judul yang terbaca di atas permukaan terang/gelap.
/// Warna utama tema gelap cenderung terang (mis. indigo muda),
/// sehingga di atas permukaan terang diganti varian yang lebih gelap.
fn aksen_kontras(di_atas_terang: bool, tema: &TemaTerap) -> String {
    if di_atas_terang && warna_terang(&tema.utama) {
        "#4338CA".into()
    } else {
        tema.utama.clone()
    }
}

/// Elemen gambar aman: URL hanya http(s); URL tidak valid diganti
/// bidang gradasi berlabel teks alternatif, halaman tetap utuh.
fn elemen_gambar(sumber: &str, alt: &str, gaya: &str) -> String {
    if url_gambar_aman(sumber) {
        format!(
            "<img src=\"{}\" alt=\"{}\" loading=\"lazy\" style=\"{gaya}\">",
            escape(sumber),
            escape(alt)
        )
    } else {
        format!(
            "<div role=\"img\" aria-label=\"{}\" style=\"{gaya};background:linear-gradient(135deg,#DCE8D4,#A9C79B);display:flex;align-items:center;justify-content:center;color:#2E6B34;font-weight:600;padding:16px;box-sizing:border-box\">{}</div>",
            escape(alt),
            escape(alt)
        )
    }
}

/// Atribut penanda sunting langsung untuk satu kolom teks, hanya
/// pada render editor. Jalur berbentuk indeks.field, mis.
/// "0.nama" atau "3.kolom.1.blok.0.harga" — hanya angka dan titik
/// dari struktur dokumen, bukan teks pengguna, sehingga aman.
fn atribut_edit(editor: bool, jalur: &str, field: &str) -> String {
    if editor {
        format!(" data-rw-edit=\"{jalur}.{field}\"")
    } else {
        String::new()
    }
}

fn render_blok(
    blok: &Blok,
    tema: &TemaTerap,
    html: &mut String,
    penanda: &mut usize,
    editor: bool,
    jalur: &str,
    // Blok tingkat atas halaman (bukan di dalam kolom): latarnya
    // menjadi pita selebar penuh halaman, bukan kartu kecil
    // melayang dengan margin dan sudut membulat.
    atas: bool,
) {
    let warna = &tema.utama;
    match blok {
        Blok::Hero {
            nama,
            peran,
            tombol,
            label,
            gambar,
            isi,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let bg = if bg.is_empty() {
                format!("background:{warna};")
            } else {
                bg
            };
            let terang = background_terang(background)
                || (background.is_none() && warna_terang(warna));
            let warna_teks = if terang { "#111827" } else { "#fff" };
            let warna_label = aksen_kontras(terang, tema);
            let font_judul = gaya_font_judul(tema);
            let label_html = match label {
                Some(l) if !l.is_empty() => format!(
                    "<p{} style=\"margin:0 0 12px;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:{warna_label}\">{}</p>",
                    atribut_edit(editor, jalur, "label"),
                    escape(l)
                ),
                _ => String::new(),
            };
            let peran_html = match peran {
                Some(p) if !p.is_empty() => format!(
                    "<p{} style=\"margin:14px 0 0;line-height:1.7;opacity:.88;max-width:600px\">{}</p>",
                    atribut_edit(editor, jalur, "peran"),
                    escape(p)
                ),
                _ => String::new(),
            };
            let tombol_html = match tombol {
                Some(t) if !t.is_empty() => {
                    let (bg_tombol, teks_tombol) = if terang {
                        (
                            warna.as_str(),
                            if warna_terang(warna) { "#111827" } else { "#fff" },
                        )
                    } else {
                        (tema.aksen.as_str(), "#111827")
                    };
                    format!(
                        "<p style=\"margin:24px 0 0\"><span{} style=\"background:{bg_tombol};color:{teks_tombol};padding:12px 26px;border-radius:999px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;min-height:44px;max-width:100%;box-sizing:border-box;text-align:center;line-height:1.3\">{}</span></p>",
                        atribut_edit(editor, jalur, "tombol"),
                        escape(t)
                    )
                }
                _ => String::new(),
            };
            // Item di dalam hero: baris fleksibel di bawah tombol,
            // tiap item selebar rata dan menumpuk di wadah sempit.
            let mut isi_html = String::new();
            if let Some(items) = isi {
                if !items.is_empty() {
                    isi_html.push_str("<div style=\"display:flex;gap:14px;flex-wrap:wrap;margin-top:28px;text-align:left\">");
                    for (i, item) in items.iter().enumerate() {
                        isi_html.push_str("<div style=\"flex:1 1 150px;min-width:min(150px,100%);display:flex;box-sizing:border-box\">");
                        render_blok(item, tema, &mut isi_html, penanda, editor, &format!("{jalur}.isi.{i}"), false);
                        isi_html.push_str("</div>");
                    }
                    isi_html.push_str("</div>");
                }
            }
            match gambar {
                // Varian dua sisi: teks kiri, foto kanan (landing page).
                Some(g) if !g.is_empty() => {
                    let bingkai = if atas {
                        "padding:clamp(44px,8cqw,88px) clamp(20px,5cqw,56px);margin:0 -16px"
                    } else {
                        "padding:clamp(24px,6%,40px) clamp(20px,5%,32px);border-radius:16px;margin:16px 0"
                    };
                    html.push_str(&format!(
                        "<header{} style=\"{bg}color:{warna_teks};{bingkai};display:flex;gap:24px;flex-wrap:wrap;align-items:center;box-sizing:border-box;max-width:100%\">",
                        atribut_parallax(parallax)
                    ));
                    html.push_str(&format!(
                        "<div style=\"flex:1 1 300px;min-width:min(260px,100%);box-sizing:border-box\">{label_html}<h1{} style=\"margin:0;font-size:clamp(30px,5.2cqw,56px);line-height:1.15;{font_judul}\">{}</h1>{peran_html}{tombol_html}</div>",
                        atribut_edit(editor, jalur, "nama"),
                        escape(nama)
                    ));
                    html.push_str("<div style=\"flex:1 1 300px;min-width:min(260px,100%);box-sizing:border-box\">");
                    html.push_str(&elemen_gambar(
                        g,
                        nama,
                        "width:100%;height:auto;aspect-ratio:4/3;max-height:440px;object-fit:cover;border-radius:24px;display:block",
                    ));
                    html.push_str("</div>");
                    if !isi_html.is_empty() {
                        html.push_str(&format!("<div style=\"flex:1 1 100%\">{isi_html}</div>"));
                    }
                    html.push_str("</header>");
                }
                _ => {
                    let bingkai = if atas {
                        "padding:clamp(48px,8cqw,88px) clamp(20px,5cqw,56px);margin:0 -16px"
                    } else {
                        "padding:clamp(28px,10cqw,48px) clamp(18px,5cqw,24px);border-radius:16px;margin:16px 0"
                    };
                    html.push_str(&format!(
                        "<header{} style=\"{bg}color:{warna_teks};{bingkai};text-align:center\">",
                        atribut_parallax(parallax)
                    ));
                    html.push_str(&label_html);
                    html.push_str(&format!(
                        "<h1{} style=\"margin:0;font-size:clamp(30px,4.6cqw,52px);line-height:1.15;{font_judul}\">{}</h1>",
                        atribut_edit(editor, jalur, "nama"),
                        escape(nama)
                    ));
                    // Peran/tombol versi tengah: batasi lebar peran.
                    html.push_str(&peran_html.replace(
                        "max-width:600px",
                        "max-width:600px;margin-left:auto;margin-right:auto",
                    ));
                    html.push_str(&tombol_html);
                    html.push_str(&isi_html);
                    html.push_str("</header>");
                }
            }
        }
        Blok::Teks {
            isi,
            gaya,
            efek,
            background,
            parallax,
        } => {
            let kaca = efek.as_ref().is_some_and(|e| e.kaca());
            let bg = if kaca { format!("{GAYA_KACA};border-radius:16px;") } else { gaya_background(background) };
            let warna_teks = if kaca { "#fff".to_string() } else { teks_kontras(background, tema) };
            if gaya.as_deref() == Some("judul") {
                // Judul berlatar di tingkat atas adalah kepala pita
                // section selebar penuh; tanpa latar judul biasa.
                let (padding, margin) = if bg.is_empty() {
                    ("", "margin:clamp(40px,6cqw,64px) 0 8px;")
                } else if atas {
                    (
                        "padding:clamp(28px,4cqw,44px) clamp(20px,5cqw,56px) clamp(20px,3cqw,32px);",
                        "margin:0 -16px;",
                    )
                } else {
                    (
                        "padding:16px;border-radius:12px;",
                        "margin:clamp(20px,6cqw,32px) 0 8px;",
                    )
                };
                html.push_str(&format!(
                    "<h2{}{} style=\"{bg}color:{warna_teks};{padding}{margin}text-align:center;font-size:clamp(26px,3.6cqw,40px);line-height:1.2;{}\">{}</h2>",
                    atribut_parallax(parallax),
                    atribut_edit(editor, jalur, "isi"),
                    gaya_font_judul(tema),
                    escape(isi)
                ));
            } else {
                let (padding, margin) = if bg.is_empty() {
                    ("", "margin:16px 0;")
                } else if atas {
                    (
                        "padding:clamp(36px,5cqw,60px) clamp(20px,5cqw,56px) 0;text-align:center;",
                        "margin:0 -16px;",
                    )
                } else {
                    ("padding:16px;border-radius:12px;", "margin:16px 0;")
                };
                html.push_str(&format!(
                    "<p{}{} style=\"{bg}color:{warna_teks};{padding}line-height:1.7;{margin}\">{}</p>",
                    atribut_parallax(parallax),
                    atribut_edit(editor, jalur, "isi"),
                    escape(isi)
                ));
            }
        }
        Blok::Tombol {
            teks,
            tautan,
            background,
            parallax,
        } => {
            let href = tautan.as_deref().unwrap_or("#");
            let teks_tombol = if warna_terang(warna) { "#111827" } else { "#fff" };
            let bg = gaya_background(background);
            let (padding, margin) = if bg.is_empty() {
                ("", "margin:16px 0;")
            } else if atas {
                ("padding:clamp(24px,4cqw,40px) clamp(20px,5cqw,56px);", "margin:0 -16px;")
            } else {
                ("padding:16px;border-radius:12px;", "margin:16px 0;")
            };
            html.push_str(&format!(
                "<p{} style=\"{bg}{padding}{margin}\"><a href=\"{}\"{} style=\"background:{warna};color:{teks_tombol};padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-flex;align-items:center;justify-content:center;min-height:44px;max-width:100%;box-sizing:border-box;text-align:center;line-height:1.3\">{}</a></p>",
                atribut_parallax(parallax),
                escape(href),
                atribut_edit(editor, jalur, "teks"),
                escape(teks)
            ));
        }
        Blok::Proyek {
            judul,
            deskripsi,
            tautan,
            gambar,
            efek,
            background,
            parallax,
        } => {
            let kaca = efek.as_ref().is_some_and(|e| e.kaca());
            let bg = gaya_background(background);
            let kartu_terang = if bg.is_empty() {
                !tema.gelap
            } else {
                background_terang(background)
            };
            let warna_teks = if kaca {
                "#fff".to_string()
            } else if bg.is_empty() {
                tema.teks.clone()
            } else {
                teks_kontras(background, tema)
            };
            let warna_judul = if kaca { "#fff".to_string() } else { aksen_kontras(kartu_terang, tema) };
            let warna_deskripsi = if kaca { "rgba(255,255,255,.85)" } else if kartu_terang { "#374151" } else { "#D1D5DB" };
            let bg = if kaca {
                format!("{GAYA_KACA};")
            } else if bg.is_empty() {
                format!("background:{};", tema.permukaan)
            } else {
                bg
            };
            let margin_kartu = if kaca { "margin:0;width:100%;" } else { "margin:16px 0;" };
            let ada_gambar = gambar.as_deref().is_some_and(|g| !g.is_empty());
            html.push_str(&format!(
                "<article{} style=\"{bg}color:{warna_teks};border:1px solid rgba(127,127,127,.25);border-radius:16px;{}{}box-shadow:0 1px 3px rgba(0,0,0,.06);flex:1 1 auto;display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden\">",
                atribut_parallax(parallax),
                if ada_gambar { "" } else { "padding:24px;" },
                margin_kartu
            ));
            if ada_gambar {
                html.push_str(&elemen_gambar(
                    gambar.as_deref().unwrap_or_default(),
                    judul,
                    "width:100%;height:auto;aspect-ratio:4/3;max-height:320px;object-fit:cover;display:block",
                ));
                html.push_str("<div style=\"padding:24px;flex:1 1 auto;display:flex;flex-direction:column\">");
            }
            html.push_str(&format!(
                "<h3{} style=\"margin:0 0 8px;font-size:22px;color:{warna_judul}\">{}</h3>",
                atribut_edit(editor, jalur, "judul"),
                escape(judul)
            ));
            if let Some(deskripsi) = deskripsi {
                if !deskripsi.is_empty() {
                    html.push_str(&format!(
                        "<p{} style=\"margin:0;line-height:1.6;color:{warna_deskripsi}\">{}</p>",
                        atribut_edit(editor, jalur, "deskripsi"),
                        escape(deskripsi)
                    ));
                }
            }
            if let Some(tautan) = tautan {
                if !tautan.is_empty() {
                    html.push_str(&format!(
                        "<p style=\"margin:auto 0 0;padding-top:12px\"><a href=\"{}\" style=\"color:{warna_judul};font-weight:600;text-decoration:none\">Lihat proyek →</a></p>",
                        escape(tautan)
                    ));
                }
            }
            if ada_gambar {
                html.push_str("</div>");
            }
            html.push_str("</article>");
        }
        Blok::Footer {
            teks,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let warna_teks = teks_kontras(background, tema);
            html.push_str(&format!(
                "<footer{}{} style=\"{bg}color:{warna_teks};border-top:1px solid #e5e7eb;margin:0 -16px -4px;padding:24px clamp(20px,5cqw,56px);text-align:center;opacity:.85;font-size:14px\">{}</footer>",
                atribut_parallax(parallax),
                atribut_edit(editor, jalur, "teks"),
                escape(teks)
            ));
        }
        Blok::Navbar {
            logo,
            menu,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let terang = if bg.is_empty() {
                !tema.gelap
            } else {
                background_terang(background)
            };
            let warna_teks = if bg.is_empty() {
                tema.teks.clone()
            } else {
                teks_kontras(background, tema)
            };
            let warna_logo = aksen_kontras(terang, tema);
            let bg = if bg.is_empty() {
                format!("background:{};", tema.permukaan)
            } else {
                bg
            };
            *penanda += 1;
            let id_menu = format!("rw-nav-{}", penanda);
            // Latar navbar selebar penuh halaman: margin negatif
            // menembus padding wadah (4px 16px). Tanpa max-width —
            // max-width:100% menahan lebar pada kotak konten wadah
            // sehingga tepi kanan kurang 16px (strip kosong).
            // Isi tetap sejajar kontainer lewat padding samping.
            html.push_str(&format!(
                "<nav{} style=\"{bg}color:{warna_teks};margin:-4px -16px 0;padding:18px clamp(20px,4.5%,56px);display:flex;align-items:center;gap:8px 24px;flex-wrap:wrap;box-sizing:border-box;border-bottom:1px solid rgba(127,127,127,.18)\">",
                atribut_parallax(parallax)
            ));
            html.push_str(&format!(
                "<span{} style=\"font-size:24px;font-weight:800;color:{warna_logo};{}\">{}</span>",
                atribut_edit(editor, jalur, "logo"),
                gaya_font_judul(tema),
                escape(logo)
            ));
            html.push_str(&format!(
                "<input type=\"checkbox\" id=\"{id_menu}\" class=\"rw-nav-toggle\" style=\"position:absolute;opacity:0;pointer-events:none\">\
                 <label for=\"{id_menu}\" class=\"rw-nav-burger\" aria-label=\"Buka menu\">☰</label>\
                 <span class=\"rw-nav-menu\" style=\"margin-left:auto\">"
            ));
            for (mi, item) in menu.iter().enumerate() {
                html.push_str(&format!(
                    "<a href=\"#\"{} style=\"color:{warna_teks};text-decoration:none;font-weight:600;font-size:16px\">{}</a>",
                    atribut_edit(editor, jalur, &format!("menu.{mi}")),
                    escape(item)
                ));
            }
            html.push_str("</span></nav>");
        }
        Blok::Gambar {
            sumber,
            keterangan,
            ukuran,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let (padding, margin) = if bg.is_empty() {
                ("", "margin:16px 0;")
            } else if atas {
                ("padding:clamp(32px,5cqw,56px) clamp(20px,5cqw,56px);", "margin:0 -16px;")
            } else {
                ("padding:16px;border-radius:12px;", "margin:16px 0;")
            };
            let alt = keterangan.as_deref().unwrap_or("");
            html.push_str(&format!(
                "<figure{} style=\"{bg}{padding}{margin}\">",
                atribut_parallax(parallax)
            ));
            let gaya_gambar = match ukuran.as_deref() {
                Some("sedang") => "width:min(640px,100%);height:auto;aspect-ratio:4/3;max-height:520px;object-fit:cover;border-radius:16px;display:block;margin:0 auto",
                Some("kecil") => "width:min(360px,100%);height:auto;aspect-ratio:1/1;max-height:360px;object-fit:cover;border-radius:16px;display:block;margin:0 auto",
                _ => "width:100%;height:auto;aspect-ratio:16/9;max-height:600px;object-fit:cover;border-radius:16px;display:block",
            };
            html.push_str(&elemen_gambar(sumber, alt, gaya_gambar));
            if !alt.is_empty() {
                html.push_str(&format!(
                    "<figcaption{} style=\"margin-top:8px;text-align:center;font-size:14px;opacity:.7\">{}</figcaption>",
                    atribut_edit(editor, jalur, "keterangan"),
                    escape(alt)
                ));
            }
            html.push_str("</figure>");
        }
        Blok::Produk {
            gambar,
            nama,
            harga,
            tautan,
            efek,
            background,
            parallax,
        } => {
            let kaca = efek.as_ref().is_some_and(|e| e.kaca());
            let bg = gaya_background(background);
            let kartu_terang = if bg.is_empty() {
                !tema.gelap
            } else {
                background_terang(background)
            };
            let warna_teks = if kaca {
                "#fff".to_string()
            } else if bg.is_empty() {
                tema.teks.clone()
            } else {
                teks_kontras(background, tema)
            };
            let warna_harga = if kaca { "#fff".to_string() } else { aksen_kontras(kartu_terang, tema) };
            let bg = if kaca {
                format!("{GAYA_KACA};")
            } else if bg.is_empty() {
                format!("background:{};", tema.permukaan)
            } else {
                bg
            };
            let margin_kartu = if kaca { "margin:0;width:100%;" } else { "margin:16px 0;" };
            html.push_str(&format!(
                "<article{} style=\"{bg}color:{warna_teks};border:1px solid rgba(127,127,127,.22);border-radius:16px;{margin_kartu}overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.06);flex:1 1 auto;display:flex;flex-direction:column;box-sizing:border-box\">",
                atribut_parallax(parallax)
            ));
            if let Some(g) = gambar {
                if !g.is_empty() {
                    html.push_str(&elemen_gambar(
                        g,
                        nama,
                        "width:100%;height:auto;aspect-ratio:4/3;max-height:320px;object-fit:cover;display:block",
                    ));
                }
            }
            html.push_str("<div style=\"padding:16px;flex:1 1 auto;display:flex;flex-direction:column\">");
            html.push_str(&format!(
                "<h3{} style=\"margin:0 0 6px;font-size:18px\">{}</h3>",
                atribut_edit(editor, jalur, "nama"),
                escape(nama)
            ));
            html.push_str(&format!(
                "<p{} style=\"margin:0;font-weight:800;color:{warna_harga};font-size:17px\">{}</p>",
                atribut_edit(editor, jalur, "harga"),
                escape(harga)
            ));
            if let Some(t) = tautan {
                if !t.is_empty() {
                    html.push_str(&format!(
                        "<p style=\"margin:auto 0 0;padding-top:10px\"><a href=\"{}\" style=\"color:{warna_harga};font-weight:600;text-decoration:none;font-size:14px\">Lihat produk →</a></p>",
                        escape(t)
                    ));
                }
            }
            html.push_str("</div></article>");
        }
        Blok::Banner {
            gambar,
            judul,
            teks,
            tombol,
            tautan,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let latar = match gambar {
                Some(g) if url_gambar_aman(g) => format!(
                    "background:linear-gradient(rgba(20,40,24,.45),rgba(20,40,24,.55)),url('{}') center/cover no-repeat;",
                    escape(g)
                ),
                _ if !bg.is_empty() => bg,
                _ => format!(
                    "background:linear-gradient(135deg,{warna},{});",
                    tema.aksen
                ),
            };
            let href = tautan.as_deref().unwrap_or("#");
            let banner_terang = !matches!(gambar, Some(g) if url_gambar_aman(g))
                && background_terang(background);
            let warna_teks = if banner_terang { "#111827" } else { "#fff" };
            let bingkai = if atas {
                "padding:clamp(44px,6cqw,72px) clamp(20px,5cqw,56px);margin:0 -16px;min-height:clamp(200px,30cqw,320px)"
            } else {
                "border-radius:20px;padding:clamp(20px,6cqw,36px) clamp(18px,5cqw,28px);margin:16px 0;min-height:clamp(140px,38cqw,180px)"
            };
            html.push_str(&format!(
                "<section{} style=\"{latar}color:{warna_teks};{bingkai};display:flex;flex-direction:column;justify-content:flex-end;box-sizing:border-box;flex:1 1 auto\">",
                atribut_parallax(parallax)
            ));
            html.push_str(&format!(
                "<h3{} style=\"margin:0;font-size:clamp(24px,3cqw,34px);line-height:1.2;{}\">{}</h3>",
                atribut_edit(editor, jalur, "judul"),
                gaya_font_judul(tema),
                escape(judul)
            ));
            if let Some(t) = teks {
                if !t.is_empty() {
                    html.push_str(&format!(
                        "<p{} style=\"margin:8px 0 0;line-height:1.6;opacity:.92\">{}</p>",
                        atribut_edit(editor, jalur, "teks"),
                        escape(t)
                    ));
                }
            }
            if let Some(t) = tombol {
                if !t.is_empty() {
                    html.push_str(&format!(
                        "<p style=\"margin:18px 0 0\"><a href=\"{}\"{} style=\"background:#fff;color:{warna};padding:12px 22px;border-radius:999px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;min-height:44px;max-width:100%;box-sizing:border-box;text-align:center;line-height:1.3\">{}</a></p>",
                        escape(href),
                        atribut_edit(editor, jalur, "tombol"),
                        escape(t)
                    ));
                }
            }
            html.push_str("</section>");
        }
        Blok::FooterKolom {
            kolom,
            teks_bawah,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let bg = if bg.is_empty() {
                format!("background:{warna};")
            } else {
                bg
            };
            let terang = background_terang(background);
            let warna_teks = if terang { "#111827" } else { "#fff" };
            html.push_str(&format!(
                "<footer{} style=\"{bg}color:{warna_teks};margin:0 -16px -4px;padding:clamp(36px,5cqw,56px) clamp(20px,5cqw,56px) 32px\">",
                atribut_parallax(parallax)
            ));
            html.push_str(
                "<div style=\"display:flex;gap:clamp(24px,4cqw,48px);flex-wrap:wrap\">",
            );
            for (ki, k) in kolom.iter().enumerate() {
                html.push_str(
                    "<div style=\"flex:1 1 180px;min-width:min(160px,100%);box-sizing:border-box\">",
                );
                html.push_str(&format!(
                    "<h4{} style=\"margin:0 0 14px;font-size:17px;{}\">{}</h4>",
                    atribut_edit(editor, jalur, &format!("kolom.{ki}.judul")),
                    gaya_font_judul(tema),
                    escape(&k.judul)
                ));
                for (bi, baris) in k.isi.iter().enumerate() {
                    html.push_str(&format!(
                        "<p{} style=\"margin:0 0 8px;font-size:14px;line-height:1.6;opacity:.85\">{}</p>",
                        atribut_edit(editor, jalur, &format!("kolom.{ki}.isi.{bi}")),
                        escape(baris)
                    ));
                }
                html.push_str("</div>");
            }
            html.push_str("</div>");
            if let Some(bawah) = teks_bawah {
                if !bawah.is_empty() {
                    html.push_str(&format!(
                        "<p{} style=\"margin:28px 0 0;padding-top:18px;border-top:1px solid rgba(255,255,255,.25);font-size:13px;opacity:.75;text-align:center\">{}</p>",
                        atribut_edit(editor, jalur, "teksBawah"),
                        escape(bawah)
                    ));
                }
            }
            html.push_str("</footer>");
        }
        Blok::HitungMundur {
            judul,
            target,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let warna_teks = teks_kontras(background, tema);
            // Pita selebar penuh di tingkat atas, kartu biasa di
            // dalam kolom — pola yang sama dengan blok lain.
            let bingkai = if atas {
                "padding:clamp(44px,6cqw,72px) clamp(20px,5cqw,56px);margin:0 -16px"
            } else {
                "padding:clamp(28px,6cqw,44px) clamp(20px,5cqw,32px);border-radius:16px;margin:16px 0"
            };
            html.push_str(&format!(
                "<section{} data-rw-countdown=\"{}\" style=\"{bg}color:{warna_teks};{bingkai};text-align:center;box-sizing:border-box\">",
                atribut_parallax(parallax),
                escape(target)
            ));
            if let Some(judul) = judul {
                if !judul.is_empty() {
                    html.push_str(&format!(
                        "<h2{} style=\"margin:0 0 24px;font-size:clamp(26px,3.6cqw,40px);line-height:1.2;{}\">{}</h2>",
                        atribut_edit(editor, jalur, "judul"),
                        gaya_font_judul(tema),
                        escape(judul)
                    ));
                }
            }
            // Empat kotak berdampingan, menumpuk rapi di HP.
            // Angka "--" di pratinjau; script ekspor mengisinya.
            html.push_str(
                "<div style=\"display:flex;gap:16px;flex-wrap:wrap;justify-content:center\">",
            );
            for (kunci, label) in [
                ("hari", "Hari"),
                ("jam", "Jam"),
                ("menit", "Menit"),
                ("detik", "Detik"),
            ] {
                html.push_str(&format!(
                    "<div style=\"background:{warna};color:#fff;border-radius:16px;padding:20px 12px;flex:1 1 110px;max-width:160px;min-width:min(110px,100%);box-sizing:border-box\">\
                     <span data-rw-cd=\"{kunci}\" style=\"display:block;font-size:clamp(28px,4cqw,44px);line-height:1.1;font-weight:700;{font_judul}\">--</span>\
                     <span style=\"display:block;margin-top:6px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.85\">{label}</span></div>",
                    font_judul = gaya_font_judul(tema),
                ));
            }
            html.push_str("</div></section>");
        }
        Blok::Baris {
            kolom,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let warna_teks = teks_kontras(background, tema);
            let (padding, margin) = if bg.is_empty() {
                ("", "margin:16px 0;")
            } else if atas {
                ("padding:clamp(28px,4.5cqw,56px) clamp(20px,5cqw,56px);", "margin:0 -16px;")
            } else {
                ("padding:8px 16px;border-radius:12px;", "margin:16px 0;")
            };
            // Kolom berdampingan: flex-grow proporsional terhadap
            // `lebar` dengan basis 0, sehingga total lebar + gap tidak
            // pernah melebihi wadah (basis persen + gap menyebabkan
            // kolom terakhir wrap ke bawah). Menumpuk hanya pada
            // wadah sempit lewat container query `.rw-baris`.
            html.push_str(&format!(
                "<div{} class=\"rw-baris\" style=\"{bg}color:{warna_teks};{padding}display:flex;gap:24px;{margin}box-sizing:border-box\">",
                atribut_parallax(parallax)
            ));
            for (ki, k) in kolom.iter().enumerate() {
                let tumbuh = if k.lebar > 0.0 { k.lebar } else { 1.0 };
                html.push_str(&format!(
                    "<div class=\"rw-kolom\" style=\"flex:{tumbuh:.2} 1 0%;min-width:0;box-sizing:border-box;display:flex;flex-direction:column\">"
                ));
                for (bi, b) in k.blok.iter().enumerate() {
                    let jalur_anak = format!("{jalur}.kolom.{ki}.blok.{bi}");
                    render_blok(b, tema, html, penanda, editor, &jalur_anak, false);
                }
                html.push_str("</div>");
            }
            html.push_str("</div>");
        }
        Blok::Lainnya => {}
    }
}

/// Escape teks pengguna sebelum masuk HTML. Tidak ada pengecualian.
fn escape(teks: &str) -> String {
    let mut hasil = String::with_capacity(teks.len());
    for c in teks.chars() {
        match c {
            '&' => hasil.push_str("&amp;"),
            '<' => hasil.push_str("&lt;"),
            '>' => hasil.push_str("&gt;"),
            '"' => hasil.push_str("&quot;"),
            '\'' => hasil.push_str("&#39;"),
            _ => hasil.push(c),
        }
    }
    hasil
}

/// Hanya terima warna hex sederhana (#RGB / #RRGGBB);
/// selain itu pakai indigo bawaan. Mencegah injeksi lewat field warna.
fn warna_aman(warna: &str) -> String {
    let hex = warna.strip_prefix('#').unwrap_or("");
    let valid = (hex.len() == 3 || hex.len() == 6)
        && hex.chars().all(|c| c.is_ascii_hexdigit());
    if valid {
        format!("#{hex}")
    } else {
        "#6366F1".to_string()
    }
}

/// URL gambar hanya http(s) tanpa karakter pemutus CSS, atau data
/// URL gambar hasil unggahan pengguna (data:image/...;base64,...)
/// dengan jenis raster yang aman dan ukuran terbatas. SVG dan
/// data URL non-gambar ditolak karena dapat memuat skrip.
fn url_gambar_aman(url: &str) -> bool {
    if let Some(sisa) = url.strip_prefix("data:image/") {
        // Batas wajar: ±3 juta karakter base64 (≈2,25 MB berkas).
        if url.len() > 3_000_000 {
            return false;
        }
        let Some((jenis, data)) = sisa.split_once(";base64,") else {
            return false;
        };
        return matches!(jenis, "png" | "jpeg" | "jpg" | "gif" | "webp" | "avif")
            && !data.is_empty()
            && data
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '+' | '/' | '='));
    }
    (url.starts_with("https://") || url.starts_with("http://"))
        && !url.chars().any(|c| {
            matches!(c, '\'' | '"' | '(' | ')' | '\\' | '<' | '>' | ' ' | '\n')
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn render_hero_dan_teks() {
        let json = r##"{
            "judul": "Portofolio Xenoo",
            "tema": { "warnaUtama": "#6366F1", "font": "Plus Jakarta Sans" },
            "blok": [
                { "jenis": "hero", "nama": "Gagah Alfiandi Pulungan",
                  "peran": "IT Developer", "tombol": "Lihat Proyek" },
                { "jenis": "teks", "isi": "Halo <script>alert(1)</script>" }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("Gagah Alfiandi Pulungan"));
        assert!(html.contains("Lihat Proyek"));
        // Teks pengguna harus ter-escape, bukan jadi script hidup.
        assert!(!html.contains("<script>"));
        assert!(html.contains("&lt;script&gt;"));
    }

    #[test]
    fn render_baris_dua_kolom() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#0D9488", "font": "Inter" },
            "blok": [
                { "jenis": "baris", "kolom": [
                    { "lebar": 60, "blok": [{ "jenis": "teks", "isi": "Kiri" }] },
                    { "lebar": 40, "blok": [{ "jenis": "teks", "isi": "Kanan" }] }
                ] }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("Kiri") && html.contains("Kanan"));
        // Berdampingan: flex-grow proporsional basis 0, tanpa wrap
        // (basis persen + gap membuat kolom terakhir turun).
        assert!(html.contains("class=\"rw-baris\""));
        assert!(html.contains("flex:60.00 1 0%"));
        assert!(html.contains("flex:40.00 1 0%"));
        assert!(!html.contains("flex-wrap:wrap;margin:16px 0"));
    }

    #[test]
    fn baris_empat_kolom_berdampingan_dan_ekspor_menumpuk_di_sempit() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [
                { "jenis": "baris", "kolom": [
                    { "lebar": 50, "blok": [{ "jenis": "teks", "isi": "Satu" }] },
                    { "lebar": 50, "blok": [{ "jenis": "teks", "isi": "Dua" }] },
                    { "lebar": 50, "blok": [{ "jenis": "teks", "isi": "Tiga" }] },
                    { "lebar": 50, "blok": [{ "jenis": "teks", "isi": "Empat" }] }
                ] }
            ]
        }"##;
        let html = render(json);
        assert_eq!(html.matches("class=\"rw-kolom\"").count(), 4);
        assert_eq!(html.matches("flex:50.00 1 0%").count(), 4);
        let berkas = ekspor(json);
        assert!(berkas.contains("@container (max-width:640px)"));
        assert!(berkas.contains(".rw-baris{flex-direction:column}"));
    }

    #[test]
    fn render_kartu_dan_footer() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [
                { "jenis": "proyek", "judul": "Catat <b>Pengeluaran</b>",
                  "deskripsi": "App pencatat harian",
                  "tautan": "https://contoh.id" },
                { "jenis": "footer", "teks": "© 2026 Xenoo" }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("Catat &lt;b&gt;Pengeluaran&lt;/b&gt;"));
        assert!(html.contains("App pencatat harian"));
        assert!(html.contains("Lihat proyek"));
        assert!(html.contains("<footer"));
        assert!(html.contains("© 2026 Xenoo"));
    }

    #[test]
    fn background_gradasi_dan_parallax() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [
                { "jenis": "hero", "nama": "Xenoo",
                  "background": { "jenis": "gradasi",
                                  "dari": "#6366F1", "ke": "#0284C7" },
                  "parallax": { "aktif": true, "kecepatan": "pelan" } },
                { "jenis": "teks", "isi": "Halo",
                  "background": { "jenis": "warna", "warna": "#FEF3C7" } }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains(
            "background:linear-gradient(135deg,#6366F1,#0284C7)"
        ));
        assert!(html.contains("data-parallax=\"pelan\""));
        assert!(html.contains("background:#FEF3C7"));
    }

    #[test]
    fn warna_jahat_ditolak() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "red;}body{display:none", "font": "Inter" },
            "blok": [{ "jenis": "hero", "nama": "Xenoo" }]
        }"##;
        let html = render(json);
        assert!(!html.contains("display:none"));
        assert!(html.contains("background:#6366F1"));
    }

    #[test]
    fn ekspor_dokumen_html_utuh() {
        let json = r##"{
            "judul": "Portofolio <Xenoo>",
            "tema": { "warnaUtama": "#6366F1", "font": "Plus Jakarta Sans" },
            "blok": [
                { "jenis": "hero", "nama": "Gagah Alfiandi Pulungan",
                  "background": { "jenis": "gradasi",
                                  "dari": "#6366F1", "ke": "#0284C7" },
                  "parallax": { "aktif": true, "kecepatan": "sedang" } },
                { "jenis": "teks", "isi": "Halo dunia" }
            ]
        }"##;
        let html = ekspor(json);
        // Dokumen utuh, bahasa id, viewport, judul ter-escape.
        assert!(html.starts_with("<!DOCTYPE html>"));
        assert!(html.contains("<html lang=\"id\">"));
        assert!(html.contains("name=\"viewport\""));
        assert!(html.contains("<title>Portofolio &lt;Xenoo&gt;</title>"));
        // CSS tertanam + isi blok yang sama dengan pratinjau,
        // tanpa penanda editor (indeks/sunting langsung).
        assert!(html.contains("<style>"));
        assert!(html.contains("Gagah Alfiandi Pulungan"));
        assert!(html.contains("Halo dunia"));
        assert!(!html.contains("data-rw-"));
        assert!(render(json).contains("data-rw-edit=\"0.nama\""));
        // Ada parallax aktif -> script parallax ikut, hormat reduced-motion.
        assert!(html.contains("data-parallax=\"sedang\""));
        assert!(html.contains("<script>"));
        assert!(html.contains("prefers-reduced-motion"));
        assert!(html.contains("requestAnimationFrame"));
        // Mandiri: tidak ada CDN.
        assert!(!html.contains("fonts.googleapis"));
        assert!(!html.contains("cdn"));
    }

    #[test]
    fn ekspor_tanpa_parallax_tanpa_skrip() {
        let json = r##"{
            "judul": "Sederhana",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [{ "jenis": "teks", "isi": "Halo" }]
        }"##;
        let html = ekspor(json);
        assert!(html.contains("<title>Sederhana</title>"));
        assert!(!html.contains("<script>"));
        // JSON rusak tetap dokumen HTML, tidak panik.
        assert!(ekspor("{rusak").contains("Dokumen tidak valid"));
    }

    #[test]
    fn tema_diterapkan_sebagai_variabel_css() {
        // Tema gelap: variabel CSS + latar/teks/aksen dari tema.
        let json = r##"{
            "judul": "Gelap",
            "tema": { "warnaUtama": "#818CF8", "font": "Inter",
                      "warnaLatar": "#111827", "warnaTeks": "#F9FAFB",
                      "warnaAksen": "#F59E0B" },
            "blok": [
                { "jenis": "hero", "nama": "Xenoo", "tombol": "Mulai" },
                { "jenis": "teks", "isi": "Halo" }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("--rakitweb-utama:#818CF8"));
        assert!(html.contains("--rakitweb-latar:#111827"));
        assert!(html.contains("--rakitweb-teks:#F9FAFB"));
        assert!(html.contains("--rakitweb-aksen:#F59E0B"));
        assert!(html.contains("background:#111827;color:#F9FAFB"));
        // Ekspor memakai latar/teks/font tema yang sama.
        let berkas = ekspor(json);
        assert!(berkas.contains("background:#111827;color:#F9FAFB"));
        assert!(berkas.contains("font-family:'Inter'"));
        assert!(berkas.contains(&render_dokumen(json, false).unwrap()));
        assert!(!berkas.contains("data-rw-"));
        // Dokumen lama tanpa field tema baru tetap dirender (bawaan).
        let lama = r##"{
            "judul": "Lama",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [{ "jenis": "teks", "isi": "Halo" }]
        }"##;
        assert!(render(lama).contains("--rakitweb-latar:#F8FAFC"));
        // Warna tema jahat tidak bocor ke CSS.
        let jahat = r##"{
            "judul": "Jahat",
            "tema": { "warnaUtama": "#6366F1",
                      "font": "x';}body{display:none",
                      "warnaLatar": "red;}body{display:none" },
            "blok": [{ "jenis": "teks", "isi": "Halo" }]
        }"##;
        assert!(!render(jahat).contains("display:none"));
        assert!(!ekspor(jahat).contains("display:none"));
    }


    #[test]
    fn render_blok_toko_organik() {
        // Susunan setara referensi: navbar, hero dua sisi latar terang,
        // judul bagian, kartu produk, banner, footer multi-kolom.
        let json = r##"{
            "judul": "Toko Organik",
            "tema": { "warnaUtama": "#2E6B34", "font": "Plus Jakarta Sans",
                      "fontJudul": "Georgia", "warnaLatar": "#F7FAF3",
                      "warnaTeks": "#1F2D1F", "warnaAksen": "#8BC34A" },
            "blok": [
                { "jenis": "navbar", "logo": "OrganikKu",
                  "menu": ["Beranda", "Produk", "Tentang"] },
                { "jenis": "hero", "label": "100% Organik",
                  "nama": "Sayur & Buah Segar <b>Organik</b>",
                  "peran": "Dipanen pagi ini.",
                  "tombol": "Belanja Sekarang",
                  "gambar": "https://images.unsplash.com/photo-1542838132-92c53300491e",
                  "background": { "jenis": "warna", "warna": "#E8F3E2" } },
                { "jenis": "teks", "isi": "Produk Kami", "gaya": "judul" },
                { "jenis": "baris", "kolom": [
                    { "lebar": 1, "blok": [{ "jenis": "produk",
                        "gambar": "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578",
                        "nama": "Alpukat Mentega", "harga": "Rp45.000" }] },
                    { "lebar": 1, "blok": [{ "jenis": "gambar",
                        "sumber": "https://images.unsplash.com/photo-1498837167922-ddd27525d352",
                        "keterangan": "Sayuran segar" }] }
                ] },
                { "jenis": "banner", "judul": "Promo Keranjang Sayur",
                  "teks": "Diskon 20% minggu ini.", "tombol": "Lihat Promo",
                  "gambar": "https://images.unsplash.com/photo-1500937386664-56d1dfef3854" },
                { "jenis": "footer-kolom",
                  "kolom": [
                    { "judul": "Tentang Kami", "isi": ["Toko organik lokal."] },
                    { "judul": "Tautan Cepat", "isi": ["Beranda", "Produk"] },
                    { "judul": "Ikuti Kami", "isi": ["Instagram", "WhatsApp"] }
                  ],
                  "teksBawah": "© 2026 OrganikKu",
                  "background": { "jenis": "warna", "warna": "#1E4634" } }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("<nav"));
        assert!(html.contains("OrganikKu") && html.contains("Beranda"));
        // Hero dua sisi: label, judul ter-escape, foto kanan, teks gelap
        // di atas latar hijau muda, font display serif.
        assert!(html.contains("100% Organik"));
        assert!(html.contains("Sayur &amp; Buah Segar &lt;b&gt;Organik&lt;/b&gt;"));
        assert!(html.contains("photo-1542838132"));
        assert!(html.contains("color:#1F2D1F"));
        assert!(html.contains("font-family:'Georgia',Georgia,serif"));
        // Judul bagian + produk + gambar + banner + footer kolom.
        assert!(html.contains("<h2") && html.contains("Produk Kami"));
        assert!(html.contains("Alpukat Mentega") && html.contains("Rp45.000"));
        assert!(html.contains("<figure") && html.contains("Sayuran segar"));
        assert!(html.contains("Promo Keranjang Sayur"));
        assert!(html.contains("Tentang Kami") && html.contains("Ikuti Kami"));
        assert!(html.contains("© 2026 OrganikKu"));
        assert!(html.contains("background:#1E4634"));
        // Ekspor memuat susunan yang sama persis.
        assert!(ekspor(json).contains(&render_dokumen(json, false).unwrap()));
        assert!(!ekspor(json).contains("data-rw-"));
    }

    #[test]
    fn url_gambar_jahat_ditolak() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#2E6B34", "font": "Inter" },
            "blok": [
                { "jenis": "gambar", "sumber": "javascript:alert(1)",
                  "keterangan": "Foto <script>x</script>" },
                { "jenis": "produk", "nama": "Produk",
                  "harga": "Rp1.000",
                  "gambar": "https://x.id/a.jpg');}body{display:none" },
                { "jenis": "banner", "judul": "Promo",
                  "gambar": "data:text/html;base64,PHNjcmlwdD4=" }
            ]
        }"##;
        let html = render(json);
        assert!(!html.contains("javascript:"));
        assert!(!html.contains("<script>"));
        assert!(!html.contains("display:none"));
        assert!(!html.contains("data:text/html"));
        // Pengganti gradasi berlabel tetap tampil.
        assert!(html.contains("Foto &lt;script&gt;"));
    }

    #[test]
    fn kartu_proyek_bergambar() {
        // Kartu proyek/artikel dengan gambar di bagian atas kartu;
        // URL tidak aman diganti bidang gradasi berlabel.
        let json = r##"{
            "judul": "Portofolio",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [
                { "jenis": "proyek", "judul": "Aplikasi Kasir",
                  "deskripsi": "Kasir untuk UMKM.",
                  "gambar": "https://images.unsplash.com/photo-1551288049-bebda4e38f71" },
                { "jenis": "proyek", "judul": "Tanpa Gambar",
                  "deskripsi": "Kartu teks biasa." },
                { "jenis": "proyek", "judul": "Gambar Jahat",
                  "gambar": "javascript:alert(1)" }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("photo-1551288049"));
        assert!(html.contains("Aplikasi Kasir"));
        assert!(html.contains("Tanpa Gambar"));
        assert!(!html.contains("javascript:"));
        assert!(html.contains("Gambar Jahat"));
        assert!(ekspor(json).contains(&render_dokumen(json, false).unwrap()));
        assert!(!ekspor(json).contains("data-rw-"));
    }

    #[test]
    fn baris_kolom_berisi_blok_anak_beragam() {
        // Kolom baris dapat diisi Teks, Gambar, Tombol, dan Kartu;
        // seluruhnya dirender bersarang dan ikut ke ekspor.
        let json = r##"{
            "judul": "Kolom",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [{ "jenis": "baris", "kolom": [
                { "lebar": 50, "blok": [
                    { "jenis": "teks", "isi": "Teks <b>anak</b>" },
                    { "jenis": "tombol", "teks": "Klik Anak", "tautan": "#" }
                ] },
                { "lebar": 50, "blok": [
                    { "jenis": "gambar",
                      "sumber": "https://images.unsplash.com/photo-1498837167922-ddd27525d352",
                      "keterangan": "Gambar anak" },
                    { "jenis": "proyek", "judul": "Kartu Anak",
                      "deskripsi": "Isi kartu di kolom." }
                ] }
            ] }]
        }"##;
        let html = render(json);
        assert!(html.contains("Teks &lt;b&gt;anak&lt;/b&gt;"));
        assert!(html.contains("Klik Anak"));
        assert!(html.contains("Gambar anak"));
        assert!(html.contains("Kartu Anak"));
        assert!(ekspor(json).contains(&render_dokumen(json, false).unwrap()));
        assert!(!ekspor(json).contains("data-rw-"));
    }

    #[test]
    fn ekspor_tanpa_overflow_horizontal() {
        // Fondasi ekspor: reset margin, wadah selebar layar tanpa
        // padding samping, dan larangan overflow horizontal —
        // background section menempel rapi ke tepi wadah.
        let json = r##"{
            "judul": "Rapi",
            "tema": { "warnaUtama": "#2E6B34", "font": "Inter",
                      "warnaLatar": "#F7FAF3" },
            "blok": [
                { "jenis": "navbar", "logo": "OrganikKu",
                  "menu": ["Beranda"] },
                { "jenis": "hero", "nama": "Segar",
                  "gambar": "https://images.unsplash.com/photo-1542838132-92c53300491e",
                  "background": { "jenis": "warna", "warna": "#E8F3E2" } },
                { "jenis": "footer-kolom",
                  "kolom": [{ "judul": "Tentang", "isi": ["Kami"] }],
                  "background": { "jenis": "warna", "warna": "#1E4634" } }
            ]
        }"##;
        let html = ekspor(json);
        assert!(html.contains(
            "html,body{margin:0;padding:0;width:100%;overflow-x:hidden;container-type:inline-size}"
        ));
        assert!(html.contains(
            ".rakitweb-halaman{width:100%;max-width:1200px;margin:0 auto;padding:0;overflow-x:hidden;container-type:inline-size}"
        ));
        assert!(html.contains(
            ".rakitweb-halaman>section{border-radius:0!important;max-width:100%}"
        ));
        // Hero HP: gambar menumpuk dengan rasio aspek, bukan tinggi tetap.
        assert!(html.contains("aspect-ratio:4/3"));
        assert!(!html.contains(";height:340px"));
        assert!(html.contains("min-width:min(260px,100%)"));
    }

    #[test]
    fn gambar_unggahan_data_url_diterima_yang_aman() {
        // Data URL raster hasil unggahan tampil di blok gambar dan
        // ikut ke file ekspor; SVG/HTML/skrip ditolak.
        let png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=";
        let json = format!(
            r##"{{
            "judul": "Unggahan",
            "tema": {{ "warnaUtama": "#6366F1", "font": "Inter" }},
            "blok": [
                {{ "jenis": "gambar", "sumber": "{png}",
                   "keterangan": "Foto unggahan" }},
                {{ "jenis": "hero", "nama": "Halo", "gambar": "{png}" }},
                {{ "jenis": "banner", "judul": "Promo", "gambar": "{png}" }},
                {{ "jenis": "gambar",
                   "sumber": "data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+",
                   "keterangan": "SVG jahat" }},
                {{ "jenis": "gambar",
                   "sumber": "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
                   "keterangan": "HTML jahat" }}
            ]
        }}"##
        );
        let html = render(&json);
        assert!(html.contains(png));
        assert!(html.contains("Foto unggahan"));
        assert!(!html.contains("data:image/svg"));
        assert!(!html.contains("data:text/html"));
        assert!(!html.contains("<script>"));
        // Ekspor menyertakan gambar unggahan yang sama.
        assert!(ekspor(&json).contains(png));
    }

    #[test]
    fn json_rusak_tidak_panik() {
        let html = render("{bukan json");
        assert!(html.contains("Dokumen tidak valid"));
    }
    #[test]
    fn tema_gelap_teks_tetap_terbaca() {
        // Tema Gelap Elegan di atas template berlatar terang:
        // navbar/kartu ikut gelap, hero hijau muda berteks gelap.
        let json = r##"{
            "judul": "Toko",
            "tema": { "warnaUtama": "#818CF8", "warnaLatar": "#111827",
                      "warnaTeks": "#F9FAFB", "warnaAksen": "#F59E0B",
                      "font": "Inter" },
            "blok": [
                { "jenis": "navbar", "logo": "OrganikKu", "menu": ["Beranda"] },
                { "jenis": "hero", "nama": "Sayur Segar",
                  "background": { "jenis": "warna", "warna": "#E8F3E2" } },
                { "jenis": "produk", "nama": "Alpukat", "harga": "Rp45.000" },
                { "jenis": "proyek", "judul": "Kartu", "deskripsi": "Isi" }
            ]
        }"##;
        let html = render(json);
        // Permukaan navbar/kartu gelap, bukan putih.
        assert!(html.contains("background:#1F2937"));
        assert!(!html.contains("background:#fff;color:#F9FAFB"));
        // Hero latar terang memakai teks gelap tetap.
        assert!(html.contains("background:#E8F3E2;color:#111827"));
        // Harga di kartu gelap memakai aksen terang tema.
        assert!(html.contains("color:#818CF8"));
        // Ekspor konsisten.
        assert!(ekspor(json).contains("background:#1F2937"));
    }

    #[test]
    fn navbar_hamburger_dan_ukuran_gambar() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [
                { "jenis": "navbar", "logo": "Logo", "menu": ["A", "B"] },
                { "jenis": "gambar", "sumber": "https://contoh.id/a.jpg",
                  "keterangan": "Foto", "ukuran": "kecil" }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("rw-nav-burger"));
        assert!(html.contains("rw-nav-toggle"));
        assert!(html.contains("@container (max-width:640px)"));
        assert!(html.contains("width:min(360px,100%)"));
    }

    #[test]
    fn navbar_dan_footer_selebar_penuh() {
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#6366F1", "font": "Inter" },
            "blok": [
                { "jenis": "navbar", "logo": "KelolaKu", "menu": ["Beranda"] },
                { "jenis": "footer", "teks": "© 2026 KelolaKu" }
            ]
        }"##;
        for html in [render(json), ekspor(json)] {
            // Navbar menembus padding wadah di kedua sisi dan tidak
            // ditahan max-width (penyebab strip kosong di kanan).
            let nav = html
                .split("<nav")
                .nth(1)
                .and_then(|s| s.split('>').next())
                .expect("navbar ada");
            assert!(nav.contains("margin:-4px -16px 0"), "{nav}");
            assert!(!nav.contains("max-width"), "{nav}");
            // Footer sederhana juga selebar penuh seperti footer kolom.
            assert!(html.contains("margin:0 -16px -4px"));
        }
    }

    #[test]
    fn penanda_sunting_langsung_hanya_di_editor() {
        let json = r##"{
            "judul": "Toko",
            "tema": { "warnaUtama": "#2E6B34", "font": "Inter" },
            "blok": [
                { "jenis": "hero", "nama": "Sayur Segar", "peran": "Dari petani" },
                { "jenis": "baris", "kolom": [
                    { "lebar": 50, "blok": [
                        { "jenis": "produk", "nama": "Alpukat", "harga": "Rp45.000" }
                    ] },
                    { "lebar": 50, "blok": [
                        { "jenis": "teks", "isi": "Halo" }
                    ] }
                ] }
            ]
        }"##;
        let html = render(json);
        assert!(html.contains("data-rw-edit=\"0.nama\""));
        assert!(html.contains("data-rw-edit=\"0.peran\""));
        assert!(html.contains("data-rw-edit=\"1.kolom.0.blok.0.nama\""));
        assert!(html.contains("data-rw-edit=\"1.kolom.0.blok.0.harga\""));
        assert!(html.contains("data-rw-edit=\"1.kolom.1.blok.0.isi\""));
        let berkas = ekspor(json);
        assert!(!berkas.contains("data-rw-"));
        assert!(berkas.contains("Alpukat"));
    }

    #[test]
    fn tinggi_item_mengikuti_lebar_wadah() {
        // Audit 16 Des 2026: lebar sudah responsif, tinggi item
        // masih dikunci angka tetap. Seluruh tinggi kini mengikuti
        // lebar wadah (aspect-ratio / clamp cqw) di pratinjau dan
        // ekspor, karena keduanya keluar dari render yang sama.
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#2E6B34", "font": "Inter" },
            "blok": [
                { "jenis": "navbar", "logo": "Toko", "menu": ["A","B"] },
                { "jenis": "hero", "nama": "Sayur Segar",
                  "gambar": "https://contoh.id/hero.jpg", "tombol": "Belanja" },
                { "jenis": "teks", "isi": "Produk Kami", "gaya": "judul" },
                { "jenis": "baris", "kolom": [
                    { "lebar": 50, "blok": [
                        { "jenis": "produk", "nama": "Alpukat",
                          "harga": "Rp45.000", "tautan": "#",
                          "gambar": "https://contoh.id/a.jpg" }
                    ] },
                    { "lebar": 50, "blok": [
                        { "jenis": "proyek", "judul": "Kebun",
                          "tautan": "#",
                          "gambar": "https://contoh.id/b.jpg" }
                    ] }
                ] },
                { "jenis": "gambar", "sumber": "https://contoh.id/c.jpg" },
                { "jenis": "banner", "judul": "Promo", "tombol": "Ambil" },
                { "jenis": "tombol", "teks": "Mulai", "tautan": "#" },
                { "jenis": "footer-kolom",
                  "kolom": [{ "judul": "Kontak", "isi": ["Halo"] }] }
            ]
        }"##;
        for html in [render(json), ekspor(json)] {
            // Gambar kartu/produk dan blok gambar: rasio, bukan
            // tinggi tetap.
            assert!(html.contains("aspect-ratio:4/3;max-height:320px"));
            assert!(html.contains("aspect-ratio:16/9;max-height:600px"));
            assert!(!html.contains("height:170px"));
            // Judul hero berbasis lebar wadah, bukan jendela.
            assert!(html.contains("clamp(30px,5.2cqw,56px)"));
            assert!(!html.contains("7vw"));
            // Menu navbar tidak terpotong pada 400px.
            assert!(html.contains("max-height:80dvh"));
            assert!(!html.contains("max-height:400px"));
            // Kartu setinggi kolom lewat flex, tautan di dasar.
            assert!(!html.contains("height:calc(100% - 32px)"));
            assert!(html.contains("margin:auto 0 0;padding-top:10px"));
            // Margin kartu menumpuk tidak dobel dengan gap baris.
            assert!(html.contains(
                ".rw-kolom>*{margin-top:0!important;margin-bottom:0!important}"
            ));
            // Banner, judul bagian, footer kolom: clamp cqw.
            assert!(html.contains("min-height:clamp(200px,30cqw,320px)"));
            assert!(html.contains("font-size:clamp(26px,3.6cqw,40px)"));
            assert!(html.contains("padding:clamp(36px,5cqw,56px)"));
            // Tombol memenuhi tinggi sentuh minimum 44px.
            assert!(html.contains("min-height:44px;max-width:100%"));
        }
    }

    #[test]
    fn section_berlatar_selebar_penuh() {
        // Section berlatar tingkat atas adalah pita selebar penuh
        // menyatu tema (tanpa margin/sudut kartu kecil); blok yang
        // sama di dalam kolom tetap kartu biasa.
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#7C3AED", "font": "Inter",
                      "warnaLatar": "#FFFFFF" },
            "blok": [
                { "jenis": "hero", "nama": "Halo",
                  "background": { "jenis": "gradasi", "dari": "#F5F0FF", "ke": "#FFFFFF" } },
                { "jenis": "teks", "isi": "Layanan",
                  "background": { "jenis": "warna", "warna": "#FAF7FF" } },
                { "jenis": "teks", "isi": "Judul Section", "gaya": "judul",
                  "background": { "jenis": "warna", "warna": "#FAF7FF" } },
                { "jenis": "baris",
                  "background": { "jenis": "warna", "warna": "#FAF7FF" },
                  "kolom": [{ "lebar": 1, "blok": [
                      { "jenis": "banner", "judul": "Di Kolom" }
                  ] }] },
                { "jenis": "banner", "judul": "CTA",
                  "background": { "jenis": "warna", "warna": "#7C3AED" } }
            ]
        }"##;
        for html in [render(json), ekspor(json)] {
            assert!(html.contains("margin:0 -16px"));
            assert!(html.contains("padding:clamp(48px,8cqw,88px)"));
            assert!(html.contains("background:#FAF7FF;"));
            // Banner di kolom mempertahankan bingkai kartu.
            assert!(html.contains("border-radius:20px;padding:clamp(20px,6cqw,36px)"));
            // Banner tingkat atas tanpa sudut kartu.
            assert!(html.contains("min-height:clamp(200px,30cqw,320px)"));
        }
    }

    #[test]
    fn hero_wadah_item_dan_efek_kaca() {
        // Hero foto penuh berisi item statistik berkaca; hero lama
        // tanpa isi tetap dirender seperti sebelumnya.
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#3E7C4F", "font": "Inter",
                      "warnaLatar": "#FBFAF5", "fontJudul": "Georgia" },
            "blok": [
                { "jenis": "hero", "nama": "Tanaman Indoor",
                  "tombol": "Belanja",
                  "background": { "jenis": "gambar",
                    "sumber": "https://contoh.id/tanaman.jpg",
                    "lapisan": "gelap" },
                  "isi": [
                    { "jenis": "proyek", "judul": "1.900+",
                      "deskripsi": "Pelanggan puas",
                      "efek": { "kacaBuram": true } },
                    { "jenis": "tombol", "teks": "Lihat Katalog" }
                  ] },
                { "jenis": "hero", "nama": "Hero Lama" }
            ]
        }"##;
        for html in [render(json), ekspor(json)] {
            assert!(html.contains("url('https://contoh.id/tanaman.jpg')"));
            assert!(html.contains("backdrop-filter:blur(14px)"));
            assert!(html.contains("1.900+"));
            assert!(html.contains("Lihat Katalog"));
            assert!(html.contains("Hero Lama"));
        }
        // Penanda sunting item hero hanya di editor.
        assert!(render(json).contains("data-rw-edit=\"0.isi.0.judul\""));
        assert!(!ekspor(json).contains("data-rw-edit"));
    }

    #[test]
    fn sizing_laptop_tidak_gepeng() {
        // Layar laptop 14" (1366–1440px): halaman lebih lebar dan
        // cap font/padding naik, pola clamp cqw tetap responsif HP.
        let json = r##"{
            "judul": "Uji",
            "tema": { "warnaUtama": "#2E6B34", "font": "Inter" },
            "blok": [
                { "jenis": "hero", "nama": "Sayur Segar",
                  "gambar": "https://contoh.id/hero.jpg" },
                { "jenis": "teks", "isi": "Produk Kami", "gaya": "judul" }
            ]
        }"##;
        for html in [render(json), ekspor(json)] {
            // Cap judul hero dua sisi 56px di pratinjau dan ekspor.
            assert!(html.contains("clamp(30px,5.2cqw,56px)"));
            assert!(html.contains("font-size:17px;line-height:1.65"));
            assert!(html.contains("clamp(26px,3.6cqw,40px)"));
            assert!(!html.contains("max-width:960px"));
        }
        // Lebar halaman ekspor 1200px, bukan 960px yang gepeng.
        assert!(ekspor(json).contains("max-width:1200px"));
    }

    #[test]
    fn hitung_mundur_render_dan_skrip_ekspor() {
        let json = r##"{
            "judul": "Undangan",
            "tema": { "warnaUtama": "#7C3AED", "font": "Inter",
                      "fontJudul": "Georgia" },
            "blok": [
                { "jenis": "hitung-mundur",
                  "judul": "Menghitung Hari <b>Bahagia</b>",
                  "target": "2027-02-13T09:00:00+07:00",
                  "background": { "jenis": "warna", "warna": "#F5F0FF" } }
            ]
        }"##;
        let html = render(json);
        // Wadah + empat kotak berlabel, judul ter-escape.
        assert!(html.contains(
            "data-rw-countdown=\"2027-02-13T09:00:00+07:00\""
        ));
        for (kunci, label) in [
            ("hari", "Hari"),
            ("jam", "Jam"),
            ("menit", "Menit"),
            ("detik", "Detik"),
        ] {
            assert!(html.contains(&format!("data-rw-cd=\"{kunci}\"")));
            assert!(html.contains(&format!(">{label}</span>")));
        }
        assert!(html.contains("Menghitung Hari &lt;b&gt;Bahagia&lt;/b&gt;"));
        // Pita selebar penuh di tingkat atas.
        assert!(html.contains("margin:0 -16px"));
        // Skrip hanya di ekspor, bukan pratinjau.
        assert!(!html.contains("setInterval"));
        let berkas = ekspor(json);
        assert!(berkas.contains("<script>"));
        assert!(berkas.contains("[data-rw-countdown]"));
        assert!(berkas.contains("setInterval(perbarui, 1000)"));
        assert!(berkas.contains("data-rw-cd=\"hari\""));
        // Tanpa judul pun tetap dirender.
        let tanpa_judul = r##"{
            "judul": "Undangan",
            "tema": { "warnaUtama": "#7C3AED", "font": "Inter" },
            "blok": [{ "jenis": "hitung-mundur",
                       "target": "2027-02-13T09:00:00+07:00" }]
        }"##;
        assert!(render(tanpa_judul).contains("data-rw-countdown="));
        assert!(ekspor(tanpa_judul).contains("setInterval"));
    }

    #[test]
    fn hitung_mundur_target_berbahaya_ter_escape() {
        let json = r##"{
            "judul": "Undangan",
            "tema": { "warnaUtama": "#7C3AED", "font": "Inter" },
            "blok": [{ "jenis": "hitung-mundur",
                       "target": "2027\"><script>alert(1)</script>" }]
        }"##;
        for html in [render(json), ekspor(json)] {
            // Target tidak bisa keluar dari atribut menjadi script.
            assert!(!html.contains("<script>alert(1)</script>"));
            assert!(html.contains(
                "data-rw-countdown=\"2027&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;\""
            ));
        }
        assert!(!render(json).contains("<script>"));
    }
}
