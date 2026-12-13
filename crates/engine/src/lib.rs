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
    match render_dokumen(dokumen_json) {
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
/// menumpuk di HP), dan — hanya kalau ada blok parallax aktif —
/// script parallax kecil tertanam. Tidak ada ketergantungan CDN:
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
    let isi = render(dokumen_json);
    let skrip = if ada_parallax_aktif(&dokumen.blok) {
        format!("\n<script>{}</script>", SKRIP_PARALLAX)
    } else {
        String::new()
    };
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
body{{margin:0;background:{latar};color:{teks};\
font-family:'{font}',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;\
-webkit-font-smoothing:antialiased}}\
.rakitweb-halaman{{max-width:960px;margin:0 auto;padding:8px 20px 40px}}\
img{{max-width:100%;height:auto}}\
[data-parallax]{{background-repeat:no-repeat}}\
@media (max-width:640px){{\
.rakitweb-halaman{{padding:4px 12px 32px}}\
h1{{font-size:28px!important}}}}\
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
            Blok::Hero { parallax, .. }
            | Blok::Teks { parallax, .. }
            | Blok::Tombol { parallax, .. }
            | Blok::Proyek { parallax, .. }
            | Blok::Footer { parallax, .. } => (parallax, None),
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
}

/// Tema yang sudah divalidasi/diberi bawaan, siap dipakai render.
struct TemaTerap {
    utama: String,
    latar: String,
    teks: String,
    aksen: String,
    font: String,
}

fn tema_terap(tema: &Tema) -> TemaTerap {
    TemaTerap {
        utama: warna_aman(&tema.warna_utama),
        latar: tema
            .warna_latar
            .as_deref()
            .map(warna_aman_atau)
            .unwrap_or_else(|| "#F8FAFC".to_string()),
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
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Teks {
        isi: String,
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
        background: Option<Background>,
        parallax: Option<Parallax>,
    },
    Footer {
        teks: String,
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

fn render_dokumen(json: &str) -> Result<String, String> {
    let dokumen: Dokumen =
        serde_json::from_str(json).map_err(|e| e.to_string())?;
    let tema = tema_terap(&dokumen.tema);
    let mut html = String::new();
    // Variabel CSS tema: satu sumber warna untuk pratinjau & ekspor.
    html.push_str(&format!(
        "<section style=\"--rakitweb-utama:{utama};--rakitweb-latar:{latar};         --rakitweb-teks:{teks};--rakitweb-aksen:{aksen};         font-family:'{font}',sans-serif;background:{latar};color:{teks};         border-radius:16px;padding:4px 16px\">",
        utama = tema.utama,
        latar = tema.latar,
        teks = tema.teks,
        aksen = tema.aksen,
        font = tema.font,
    ));
    html.push_str(&format!("<!-- {} -->\n", escape(&dokumen.judul)));
    for blok in &dokumen.blok {
        render_blok(blok, &tema, &mut html);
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

fn render_blok(blok: &Blok, tema: &TemaTerap, html: &mut String) {
    let warna = &tema.utama;
    match blok {
        Blok::Hero {
            nama,
            peran,
            tombol,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let bg = if bg.is_empty() {
                format!("background:{warna};")
            } else {
                bg
            };
            html.push_str(&format!(
                "<header{} style=\"{bg}color:#fff;padding:48px 24px;text-align:center;border-radius:16px;margin:16px 0\">",
                atribut_parallax(parallax)
            ));
            html.push_str(&format!(
                "<h1 style=\"margin:0;font-size:36px\">{}</h1>",
                escape(nama)
            ));
            if let Some(peran) = peran {
                html.push_str(&format!(
                    "<p style=\"margin:8px 0 0;opacity:.9\">{}</p>",
                    escape(peran)
                ));
            }
            if let Some(tombol) = tombol {
                if !tombol.is_empty() {
                    html.push_str(&format!(
                        "<p style=\"margin:20px 0 0\"><span style=\"background:{};color:#111827;padding:10px 20px;border-radius:999px;font-weight:600\">{}</span></p>",
                        tema.aksen,
                        escape(tombol)
                    ));
                }
            }
            html.push_str("</header>");
        }
        Blok::Teks {
            isi,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let padding = if bg.is_empty() {
                ""
            } else {
                "padding:16px;border-radius:12px;"
            };
            html.push_str(&format!(
                "<p{} style=\"{bg}{padding}line-height:1.7;margin:16px 0\">{}</p>",
                atribut_parallax(parallax),
                escape(isi)
            ));
        }
        Blok::Tombol {
            teks,
            tautan,
            background,
            parallax,
        } => {
            let href = tautan.as_deref().unwrap_or("#");
            let bg = gaya_background(background);
            let padding = if bg.is_empty() {
                ""
            } else {
                "padding:16px;border-radius:12px;"
            };
            html.push_str(&format!(
                "<p{} style=\"{bg}{padding}margin:16px 0\"><a href=\"{}\" style=\"background:{warna};color:#fff;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block\">{}</a></p>",
                atribut_parallax(parallax),
                escape(href),
                escape(teks)
            ));
        }
        Blok::Proyek {
            judul,
            deskripsi,
            tautan,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            let bg = if bg.is_empty() {
                "background:#fff;".to_string()
            } else {
                bg
            };
            html.push_str(&format!(
                "<article{} style=\"{bg}border:1px solid #e5e7eb;border-radius:16px;padding:20px;margin:16px 0;box-shadow:0 1px 3px rgba(0,0,0,.06);height:calc(100% - 32px);box-sizing:border-box\">",
                atribut_parallax(parallax)
            ));
            html.push_str(&format!(
                "<h3 style=\"margin:0 0 8px;font-size:20px;color:{warna}\">{}</h3>",
                escape(judul)
            ));
            if let Some(deskripsi) = deskripsi {
                if !deskripsi.is_empty() {
                    html.push_str(&format!(
                        "<p style=\"margin:0;line-height:1.6;color:#374151\">{}</p>",
                        escape(deskripsi)
                    ));
                }
            }
            if let Some(tautan) = tautan {
                if !tautan.is_empty() {
                    html.push_str(&format!(
                        "<p style=\"margin:12px 0 0\"><a href=\"{}\" style=\"color:{warna};font-weight:600;text-decoration:none\">Lihat proyek →</a></p>",
                        escape(tautan)
                    ));
                }
            }
            html.push_str("</article>");
        }
        Blok::Footer {
            teks,
            background,
            parallax,
        } => {
            let bg = gaya_background(background);
            html.push_str(&format!(
                "<footer{} style=\"{bg}border-top:1px solid #e5e7eb;margin:32px 0 0;padding:20px 16px;text-align:center;color:inherit;opacity:.65;font-size:14px;border-radius:0 0 12px 12px\">{}</footer>",
                atribut_parallax(parallax),
                escape(teks)
            ));
        }
        Blok::Baris {
            kolom,
            background,
            parallax,
        } => {
            let total: f64 = kolom.iter().map(|k| k.lebar).sum();
            let bg = gaya_background(background);
            let padding = if bg.is_empty() {
                ""
            } else {
                "padding:8px 16px;border-radius:12px;"
            };
            html.push_str(&format!(
                "<div{} style=\"{bg}{padding}display:flex;gap:16px;flex-wrap:wrap;margin:16px 0\">",
                atribut_parallax(parallax)
            ));
            for k in kolom {
                let persen = if total > 0.0 {
                    k.lebar / total * 100.0
                } else {
                    100.0 / kolom.len().max(1) as f64
                };
                html.push_str(&format!(
                    "<div style=\"flex:1 1 {persen:.1}%;min-width:200px;box-sizing:border-box\">"
                ));
                for b in &k.blok {
                    render_blok(b, tema, html);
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

/// URL gambar background hanya http(s) tanpa karakter pemutus CSS.
fn url_gambar_aman(url: &str) -> bool {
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
        assert!(html.contains("60.0%") && html.contains("40.0%"));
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
        // CSS tertanam + isi blok dari render() yang sama.
        assert!(html.contains("<style>"));
        assert!(html.contains("Gagah Alfiandi Pulungan"));
        assert!(html.contains("Halo dunia"));
        assert!(html.contains(&render(json)));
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
        assert!(berkas.contains(&html));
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
    fn json_rusak_tidak_panik() {
        let html = render("{bukan json");
        assert!(html.contains("Dokumen tidak valid"));
    }
}
