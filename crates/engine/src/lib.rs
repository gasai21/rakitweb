//! Mesin render RakitWeb.
//!
//! Satu fungsi inti: [`render`] menerima dokumen halaman sebagai JSON
//! (bentuknya didefinisikan di `packages/shared`) dan mengembalikan
//! HTML jadi. Hasil yang sama dipakai untuk pratinjau dan ekspor,
//! jadi yang dilihat pengguna persis yang dia unduh.
//!
//! Tahap 0: membuktikan pipa JSON masuk -> HTML keluar untuk blok
//! hero, teks, tombol, dan baris/kolom. Blok lain menyusul di
//! Tahap 1; teks pengguna selalu di-escape.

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

#[derive(Deserialize)]
#[serde(tag = "jenis", rename_all = "lowercase")]
enum Blok {
    Hero {
        nama: String,
        peran: Option<String>,
        tombol: Option<String>,
    },
    Teks {
        isi: String,
    },
    Tombol {
        teks: String,
        tautan: Option<String>,
    },
    Baris {
        kolom: Vec<Kolom>,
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
    html.push_str(&format!(
        "<!-- {} -->\n",
        escape(&dokumen.judul)
    ));
    for blok in &dokumen.blok {
        render_blok(blok, &warna, &mut html);
    }
    html.push_str("</section>");
    Ok(html)
}

fn render_blok(blok: &Blok, warna: &str, html: &mut String) {
    match blok {
        Blok::Hero { nama, peran, tombol } => {
            html.push_str(&format!(
                "<header style=\"background:{warna};color:#fff;padding:48px 24px;text-align:center;border-radius:16px\">"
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
                html.push_str(&format!(
                    "<p style=\"margin:20px 0 0\"><span style=\"background:#F59E0B;color:#111827;padding:10px 20px;border-radius:999px;font-weight:600\">{}</span></p>",
                    escape(tombol)
                ));
            }
            html.push_str("</header>");
        }
        Blok::Teks { isi } => {
            html.push_str(&format!(
                "<p style=\"line-height:1.7;margin:16px 0\">{}</p>",
                escape(isi)
            ));
        }
        Blok::Tombol { teks, tautan } => {
            let href = tautan.as_deref().unwrap_or("#");
            html.push_str(&format!(
                "<p><a href=\"{}\" style=\"background:{warna};color:#fff;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:600\">{}</a></p>",
                escape(href),
                escape(teks)
            ));
        }
        Blok::Baris { kolom } => {
            let total: f64 = kolom.iter().map(|k| k.lebar).sum();
            html.push_str(
                "<div style=\"display:flex;gap:16px;flex-wrap:wrap;margin:16px 0\">",
            );
            for k in kolom {
                let persen = if total > 0.0 {
                    k.lebar / total * 100.0
                } else {
                    100.0 / kolom.len().max(1) as f64
                };
                html.push_str(&format!(
                    "<div style=\"flex:1 1 {persen:.1}%;min-width:200px\">"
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

/// Hanya terima warna hex sederhana (#RGB / #RRGGBB) dari tema;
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
    fn json_rusak_tidak_panik() {
        let html = render("{bukan json");
        assert!(html.contains("Dokumen tidak valid"));
    }
}
