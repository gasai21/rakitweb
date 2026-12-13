//! Mesin render RakitWeb.
//!
//! Satu fungsi inti: [`render`] menerima dokumen halaman sebagai JSON
//! (bentuknya didefinisikan di `packages/shared`) dan mengembalikan
//! HTML jadi. Hasil yang sama dipakai untuk pratinjau dan ekspor,
//! jadi yang dilihat pengguna persis yang dia unduh.
//!
//! Tahap 1: blok hero, teks, tombol, baris/kolom, kartu proyek, dan
//! footer, lengkap dengan background warna/gradasi. Parallax baru
//! disimpan sebagai atribut `data-parallax` — efek visualnya menyusul
//! di tahap polish. Teks pengguna selalu di-escape.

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

#[derive(Deserialize)]
struct Dokumen {
    judul: String,
    tema: Tema,
    blok: Vec<Blok>,
}

#[derive(Deserialize)]
struct Tema {
    #[serde(rename = "warnaUtama")]
    warna_utama: String,
    font: String,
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

/// Pengaturan parallax. Tahap 1 baru disimpan sebagai atribut data;
/// efek geraknya dikerjakan di tahap polish (lihat docs/progress.md).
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
    let warna = warna_aman(&dokumen.tema.warna_utama);
    let mut html = String::new();
    html.push_str(&format!(
        "<section style=\"font-family:'{}',sans-serif;color:#111827\">",
        escape(&dokumen.tema.font)
    ));
    html.push_str(&format!("<!-- {} -->\n", escape(&dokumen.judul)));
    for blok in &dokumen.blok {
        render_blok(blok, &warna, &mut html);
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

/// Atribut data parallax (efek visual menyusul di tahap polish).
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

fn render_blok(blok: &Blok, warna: &str, html: &mut String) {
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
                        "<p style=\"margin:20px 0 0\"><span style=\"background:#F59E0B;color:#111827;padding:10px 20px;border-radius:999px;font-weight:600\">{}</span></p>",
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
                "<footer{} style=\"{bg}border-top:1px solid #e5e7eb;margin:32px 0 0;padding:20px 16px;text-align:center;color:#6b7280;font-size:14px;border-radius:0 0 12px 12px\">{}</footer>",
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
                    render_blok(b, warna, html);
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
    fn json_rusak_tidak_panik() {
        let html = render("{bukan json");
        assert!(html.contains("Dokumen tidak valid"));
    }
}
