//! pera-motor: render em CPU dos 10 s do conceito "visual 2.0".
//! Uso: pera-motor [--saida arquivo.mp4] [--de seg] [--ate seg] [--ss 2] [--sombra 2048] [--sem-ao]
//!            [--quadro seg --png arquivo.png]
//! Gera vídeo 1080x1920, 30 fps, mandando os quadros crus para o ffmpeg.
mod anim;
mod anime;
mod toon;
mod cena;
mod folha;
mod mesh;
mod perita;
mod pessoa;
mod raster;
mod sdf;
mod teste;

use std::io::Write;
use std::process::{Command, Stdio};
use std::time::Instant;

fn arg(nome: &str) -> Option<String> {
    let a: Vec<String> = std::env::args().collect();
    a.iter().position(|x| x == nome).and_then(|i| a.get(i + 1).cloned())
}
fn tem(nome: &str) -> bool {
    std::env::args().any(|x| x == nome)
}

pub fn abre_video(cfg: &raster::Config, saida: &str) -> std::process::Child {
    Command::new("ffmpeg")
        .args(["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", &format!("{}x{}", cfg.w, cfg.h), "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", saida])
        .stdin(Stdio::piped())
        .spawn()
        .expect("ffmpeg")
}
pub fn salva_png(rgb: &[u8], w: usize, h: usize, png: &str) {
    let mut ff = Command::new("ffmpeg")
        .args(["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", &format!("{w}x{h}"), "-i", "-", "-frames:v", "1", "-update", "1", png])
        .stdin(Stdio::piped())
        .spawn()
        .expect("ffmpeg");
    ff.stdin.take().unwrap().write_all(rgb).unwrap();
    ff.wait().unwrap();
}

fn main() {
    let fps = 30.0;
    let cfg = raster::Config {
        w: arg("--w").and_then(|v| v.parse().ok()).unwrap_or(1080),
        h: arg("--h").and_then(|v| v.parse().ok()).unwrap_or(1920),
        ss: arg("--ss").and_then(|v| v.parse().ok()).unwrap_or(2),
        sombra_res: arg("--sombra").and_then(|v| v.parse().ok()).unwrap_or(2048),
        ao: !tem("--sem-ao"),
    };
    if let Some(q) = arg("--folha") {
        folha::quadro(&q, &arg("--png").unwrap_or_else(|| "folha.png".into()), &cfg);
        return;
    }
    if let Some(dir) = arg("--fundos") {
        for (n, s, d, x) in [("praca1", 3, 3, 0.78), ("praca2", 11, 8, 0.25), ("praca3", 6, 4, 0.20)] {
            toon::Fundo::praca(s, d, x).png(&format!("{dir}/{n}.png"));
        }
        return;
    }
    if tem("--anime") {
        anime::roda(&cfg, &arg("--saida").unwrap_or_else(|| "saida/anime.mp4".into()), arg("--quadro").and_then(|v| v.parse().ok()), if tem("--barba") { 1.0 } else { 0.0 }, arg("--de").and_then(|v| v.parse().ok()).unwrap_or(0.0), arg("--ate").and_then(|v| v.parse().ok()).unwrap_or(99.0));
        return;
    }
    if tem("--teste") {
        teste::roda(&cfg, &arg("--saida").unwrap_or_else(|| "saida/teste.mp4".into()), arg("--quadro").and_then(|v| v.parse().ok()));
        return;
    }
    let luz = cena::luz();
    let mut b = cena::B::new();

    if let Some(q) = arg("--quadro") {
        // um quadro só, para conferência
        let t: f32 = q.parse().unwrap();
        let png = arg("--png").unwrap_or_else(|| "quadro.png".into());
        let t0 = Instant::now();
        cena::monta(&mut b, t);
        let cam = cena::camera_em(t);
        let qd = raster::render(&b.tris, &cam, &luz, &cfg);
        eprintln!("t={t:.2}s  {} triângulos  {:.0} ms", b.tris.len(), t0.elapsed().as_secs_f64() * 1000.0);
        salva_png(&qd.rgb, cfg.w, cfg.h, &png);
        return;
    }

    let saida = arg("--saida").unwrap_or_else(|| "saida/conceito-10s.mp4".into());
    if let Some(dir) = std::path::Path::new(&saida).parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let de: f32 = arg("--de").and_then(|v| v.parse().ok()).unwrap_or(0.0);
    let ate: f32 = arg("--ate").and_then(|v| v.parse().ok()).unwrap_or(cena::DURACAO);
    let f0 = (de * fps).round() as usize;
    let f1 = (ate * fps).round() as usize;
    let mut ff = Command::new("ffmpeg")
        .args([
            "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", &format!("{}x{}", cfg.w, cfg.h), "-r", "30", "-i", "-",
            "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", &saida,
        ])
        .stdin(Stdio::piped())
        .spawn()
        .expect("ffmpeg");
    let inicio = Instant::now();
    let mut stdin = ff.stdin.take().unwrap();
    for f in f0..f1 {
        let t = f as f32 / fps;
        cena::monta(&mut b, t);
        let cam = cena::camera_em(t);
        let qd = raster::render(&b.tris, &cam, &luz, &cfg);
        stdin.write_all(&qd.rgb).unwrap();
        if f % 30 == 0 {
            eprintln!("quadro {f}  ({} triângulos)  média {:.0} ms/quadro", b.tris.len(), inicio.elapsed().as_secs_f64() * 1000.0 / (f - f0 + 1) as f64);
        }
    }
    drop(stdin);
    ff.wait().unwrap();
    let s = inicio.elapsed().as_secs_f64();
    eprintln!("pronto: {} quadros em {:.1} s ({:.0} ms/quadro) -> {saida}", f1 - f0, s, s * 1000.0 / (f1 - f0) as f64);
}
