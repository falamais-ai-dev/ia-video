//! Folha de modelo dos personagens 2.0 (estúdio neutro).
use crate::cena::{hex, B};
use crate::pessoa::*;
use crate::raster::*;
use glam::Vec3;

pub fn estudio(b: &mut B) {
    b.sem_sombra = true;
    b.rb([0.0, -0.1, 0.0], [0.0; 3], [16.0, 0.2, 14.0], 0.02, hex("#E9D9C6"), 0.9);
    b.rb([0.0, 4.0, -3.0], [0.0; 3], [16.0, 9.0, 0.2], 0.02, hex("#9CCBE0"), 0.95);
    b.sem_sombra = false;
}
pub fn luz_estudio(centro: Vec3, raio: f32) -> Luz {
    Luz {
        sol_dir: Vec3::new(-0.55, 0.85, 0.85).normalize(),
        sol_cor: Vec3::new(1.0, 0.93, 0.85) * 1.35,
        recorte_dir: Vec3::new(0.75, 0.55, -0.75).normalize(),
        recorte_cor: Vec3::new(0.85, 0.93, 1.0) * 1.1,
        ceu: Vec3::new(0.66, 0.72, 0.82) * 0.55,
        chao: Vec3::new(0.60, 0.46, 0.36) * 0.50,
        fundo_topo: hex("#9CCBE0"),
        fundo_base: hex("#E9D9C6"),
        sombra_centro: centro,
        sombra_raio: raio,
    }
}

pub fn acena() -> Pose {
    let mut p = PARADO;
    p.mao[1] = Mao { dir: Vec3::new(0.80, 0.62, 0.42), estica: 0.80, cotovelo: Vec3::new(0.6, -1.0, -0.1), dedos: Vec3::new(0.15, 1.0, 0.05), palma: Vec3::new(-0.1, 0.0, 1.0), fecha: [0.05, 0.03, 0.04, 0.06, 0.09], abre: 1.0 };
    p.cab = Vec3::new(0.0, 0.0, 0.10);
    p.sorriso = 1.0;
    p.boca = 0.42;
    p.sobr = [0.5, 0.5];
    p
}
pub fn pensa() -> Pose {
    let mut p = PARADO;
    p.mao[1] = Mao { dir: Vec3::new(-0.13, 0.04, 0.215), estica: 0.55, cotovelo: Vec3::new(0.25, -1.0, 0.3), dedos: Vec3::new(-0.35, 0.95, 0.0), palma: Vec3::new(-0.35, 0.0, -1.0), fecha: [0.2, 0.30, 0.78, 0.84, 0.88], abre: 0.2 };
    p.mao[0] = Mao { dir: Vec3::new(-0.32, -0.62, 0.62), estica: 0.80, cotovelo: Vec3::new(0.8, -0.8, -0.4), dedos: Vec3::new(-0.95, 0.12, 0.05), palma: Vec3::new(0.0, 0.25, -1.0), fecha: [0.15, 0.22, 0.25, 0.28, 0.3], abre: 0.1 };
    p.cab = Vec3::new(-0.10, -0.18, 0.12);
    p.olho = [0.55, 0.75];
    p.sobr = [0.75, -0.15];
    p.sorriso = 0.15;
    p.bico = 0.45;
    p
}
pub fn surpreso() -> Pose {
    let mut p = PARADO;
    let m = Mao { dir: Vec3::new(0.55, 0.22, 0.75), estica: 0.62, cotovelo: Vec3::new(0.7, -1.0, 0.0), dedos: Vec3::new(0.18, 1.0, 0.18), palma: Vec3::new(-0.15, 0.0, 1.0), fecha: [0.05, 0.08, 0.05, 0.08, 0.12], abre: 1.0 };
    p.mao = [m; 2];
    p.arregala = 1.0;
    p.sobr = [1.0, 1.0];
    p.sorriso = -0.15;
    p.bico = 0.75;
    p.boca = 0.9;
    p.ombros = 0.8;
    p.inclina = -0.07;
    p
}
pub fn comemora() -> Pose {
    let mut p = PARADO;
    let m = Mao { dir: Vec3::new(0.62, 1.0, 0.12), estica: 0.90, cotovelo: Vec3::new(1.0, 0.0, -0.2), dedos: Vec3::new(0.05, 1.0, 0.0), palma: Vec3::new(-0.2, 0.0, 1.0), fecha: [0.8, 0.95, 0.95, 0.95, 0.95], abre: 0.0 };
    p.mao = [m; 2];
    p.sorriso = 1.1;
    p.boca = 0.95;
    p.sobr = [0.8, 0.8];
    p.cab = Vec3::new(-0.12, 0.0, 0.0);
    p
}
fn pose_de(q: &str) -> Pose {
    if q.contains("acena") { acena() } else if q.contains("pensa") { pensa() } else if q.contains("surpreso") { surpreso() } else if q.contains("comemora") { comemora() } else { PARADO }
}
pub fn pera_lupa() -> Pose {
    let mut p = PARADO;
    p.sorriso = 0.8;
    p.mao[0] = Mao { dir: Vec3::new(0.95, -0.75, 0.35), estica: 0.72, cotovelo: Vec3::new(0.2, -1.0, -0.3), dedos: Vec3::new(0.75, -0.55, 0.35), palma: Vec3::new(-0.3, -0.8, 0.5), fecha: [0.1, 0.1, 0.14, 0.18, 0.22], abre: 0.8 };
    p.mao[1] = Mao { dir: Vec3::new(0.75, -0.42, 0.80), estica: 0.66, cotovelo: Vec3::new(0.7, -1.0, -0.2), dedos: Vec3::new(-0.35, 0.12, 0.95), palma: Vec3::new(-0.95, 0.0, -0.35), fecha: [0.75, 0.80, 0.80, 0.80, 0.80], abre: 0.0 };
    p
}

/// nome: "ele-corpo:giro", "ele-rosto:giro", "ela-..."
pub fn quadro(nome: &str, png: &str, cfg: &Config) {
    let (qual, giro) = nome.split_once(':').unwrap_or((nome, "0"));
    let giro: f32 = giro.parse().unwrap();
    let mut b = B::new();
    estudio(&mut b);
    let t0 = std::time::Instant::now();
    let pera = qual.starts_with("pera");
    let v = if qual.starts_with("ela") { ela() } else { ele() };
    let bo = Boneco::novo(v);
    let t1 = t0.elapsed();
    if pera {
        crate::perita::Perita::nova().desenha(&mut b, 0.0, Vec3::ZERO, giro.to_radians(), &pera_lupa(), &crate::perita::EXTRA);
    } else {
        bo.desenha(&mut b, Vec3::ZERO, giro.to_radians(), &pose_de(qual));
    }
    let (pos, alvo, fov, r) = if qual.ends_with("acao") { (Vec3::new(0.0, 1.55, 4.4), Vec3::new(0.0, 1.45, 0.0), 22.0, 1.5) } else if pera && qual.ends_with("rosto") { (Vec3::new(0.0, 1.05, 3.6), Vec3::new(0.0, 0.95, 0.0), 24.0, 1.3) } else if pera { (Vec3::new(0.0, 1.0, 5.6), Vec3::new(0.0, 0.92, 0.0), 33.0, 1.7) } else if qual.ends_with("rosto") { (Vec3::new(0.0, 1.78, 2.6), Vec3::new(0.0, 1.70, 0.0), 21.0f32, 1.3) } else { (Vec3::new(0.0, 1.35, 5.6), Vec3::new(0.0, 1.04, 0.0), 25.0, 1.7) };
    let cam = Camera { pos, alvo, fov_y: fov.to_radians(), roll: 0.0 };
    let t2 = t0.elapsed();
    let q = render(&b.tris, &cam, &luz_estudio(Vec3::new(0.0, 1.0, 0.0), r), cfg);
    eprintln!("{nome}: prepara {t1:?}, monta {:?}, render {:?}, {} triângulos", t2 - t1, t0.elapsed() - t2, b.tris.len());
    crate::salva_png(&q.rgb, cfg.w, cfg.h, png);
}
