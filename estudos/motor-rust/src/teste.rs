//! Teste de movimento dos personagens 2.0 (8 s, 4 planos) na sala do conceito.
use crate::anim::{acao, ease_in_out_cubic, ease_out_expo, lerp, piscar, ruido, smooth};
use crate::cena::{confete, luz, salto, sala, B};
use crate::folha::*;
use crate::perita::{Extra, Perita, EXTRA};
use crate::pessoa::*;
use crate::raster::*;
use glam::Vec3;
use std::io::Write;

const DUR: f32 = 8.0;

/// aplica a agenda de poses com sobreposição (olhos, corpo, cabeça, braços)
fn atua(ag: &[(f32, Pose)], t: f32, sem: f32) -> Pose {
    let mut p = ag[0].1;
    let mut trocas = vec![];
    for &(t0, q) in &ag[1..] {
        if t < t0 { break; }
        trocas.push(t0);
        let k = |atr: f32, dur: f32| acao((t - t0 - atr) / dur, 0.07, 0.07);
        p = p.mix(&q, [smooth((t - t0) / 0.16), k(0.03, 0.42), k(0.07, 0.42), k(0.08, 0.74)]);
    }
    // pose viva
    p.cab += Vec3::new(ruido(t * 0.7, sem) * 0.025, ruido(t * 0.6, sem + 1.0) * 0.045, ruido(t * 0.8, sem + 2.0) * 0.03);
    p.torce += ruido(t * 0.5, sem + 3.0) * 0.03;
    p.inclina += (t * 2.3 + sem).sin() * 0.008;
    p.quadril += ruido(t * 0.45, sem + 4.0) * 0.012;
    p.ombros += (t * 2.3 + sem).sin() * 0.10;
    p.pisca = piscar(t, sem, &trocas);
    p
}
fn pula(p: &mut Pose, u: f32, dur: f32, alt: f32) {
    let (y, sq) = salto(u, dur, alt);
    p.y = y;
    p.agacha = (1.0 - sq).max(0.0) * 0.85;
}

fn monta(b: &mut B, ele: &Boneco, ela: &Boneco, pera: &Perita, t: f32) -> Camera {
    b.reset();
    sala(b, t);
    let mut ouve = PARADO;
    ouve.olho = [0.9, 0.1];
    ouve.cab = Vec3::new(0.0, 0.35, 0.05);
    ouve.sobr = [0.5, 0.5];
    let mut pe = atua(&[(0.0, PARADO), (0.30, acena()), (2.15, pensa()), (3.95, surpreso()), (5.5, ouve), (6.02, comemora())], t, 0.9);
    // aceno: antebraço balança em arco, a mão atrasa
    let w = smooth((t - 0.75) / 0.2) * smooth((2.25 - t) / 0.2);
    let f = (t - 0.75) * 11.0;
    pe.mao[1].dir += Vec3::new(0.13, -0.03, 0.0) * f.sin() * w;
    pe.mao[1].dedos += Vec3::new(0.34, 0.0, 0.0) * (f - 0.7).sin() * w;
    if (3.95..5.9).contains(&t) { pula(&mut pe, t - 3.97, 0.45, 0.10); }
    if t > 6.25 { pula(&mut pe, (t - 6.25).rem_euclid(0.56), 0.35, 0.16); }
    let mut pa = atua(&[(0.0, PARADO), (6.08, comemora())], t, 2.4);
    if t > 6.38 { pula(&mut pa, (t - 6.38).rem_euclid(0.56), 0.35, 0.14); }

    let mut lupa = pera_lupa();
    lupa.mao[1].dir = Vec3::new(-0.145, -0.19, 0.665);
    lupa.mao[1].estica = 1.0;
    lupa.mao[1].cotovelo = Vec3::new(1.0, -0.6, 0.0);
    lupa.mao[1].dedos = Vec3::new(-0.98, 0.0, 0.10);
    lupa.mao[1].palma = Vec3::new(-0.10, 0.0, -1.0);
    lupa.franze = 0.25;
    lupa.sobr = [0.0, 0.7];
    let mut viva = comemora();
    viva.mao[0].dir = Vec3::new(0.8, 0.75, 0.1);
    viva.mao[0].estica = 0.72;
    viva.mao[1] = Mao { dir: Vec3::new(0.85, 0.20, 0.45), estica: 0.70, cotovelo: Vec3::new(0.7, -1.0, 0.0), ..pera_lupa().mao[1] };
    let mut pp = if t < 6.2 { atua(&[(0.0, pera_lupa()), (4.95, lupa)], t, 5.0) } else { atua(&[(0.0, pera_lupa()), (5.98, viva)], t, 5.0) };
    let k = smooth((t - 5.02) / 0.35) * if t < 6.2 { 1.0 } else { 0.0 };
    pp.olho[0] += k * 0.35 * ((t - 5.3) * 3.2).sin();
    let mut x = Extra { lupa: k, tomba: ruido(t * 0.7, 8.0) * 0.03 + k * 0.05, ..EXTRA };
    if t > 6.30 {
        let (y, sq) = salto((t - 6.30).rem_euclid(0.56), 0.35, 0.24);
        pp.y = y;
        x.estica = sq;
    }

    let u;
    let mao = Vec3::new(ruido(t * 0.8, 11.0), ruido(t * 0.7, 12.0), ruido(t * 0.6, 13.0)) * 0.012;
    let cam = |a: Vec3, b: Vec3, al: Vec3, bl: Vec3, f0: f32, f1: f32, k: f32, roll: f32| Camera { pos: a.lerp(b, k) + mao, alvo: al.lerp(bl, k) + mao * 0.4, fov_y: lerp(f0, f1, k).to_radians(), roll };
    let v = Vec3::new;
    if t < 2.45 {
        u = smooth(t / 2.45);
        ele.desenha(b, v(0.0, 0.0, 0.2), 0.0, &pe);
        cam(v(-0.75, 1.15, 5.2), v(-0.55, 1.35, 4.2), v(-0.06, 1.18, 0.2), v(-0.05, 1.40, 0.2), 31.0, 29.0, u, 0.0)
    } else if t < 4.9 {
        // rosto: pensa, e um soco de zoom na surpresa
        u = (t - 2.45) / 2.45;
        ele.desenha(b, v(0.0, 0.0, 0.2), 0.0, &pe);
        let z = ease_out_expo((t - 4.05) / 0.35);
        let mut c = cam(v(0.75, 1.60, 3.3), v(0.60, 1.62, 3.05), v(0.0, 1.55, 0.2), v(0.0, 1.57, 0.2), 28.0, 27.0, u, 0.0);
        c.fov_y -= (4.0 * z).to_radians();
        c.alvo.y += 0.05 * z + pe.y * 0.5 - pe.agacha * 0.5;
        c.roll = 0.045 * z;
        c
    } else if t < 6.2 {
        // Perita: câmera baixa, lupa no olho
        u = smooth((t - 4.9) / 1.3);
        pera.desenha(b, t, v(0.0, 0.0, 0.3), -0.05, &pp, &x);
        cam(v(-0.35, 0.62, 4.5), v(-0.25, 0.70, 3.7), v(-0.05, 0.80, 0.3), v(-0.08, 0.80, 0.3), 26.0, 25.0, u, -0.035)
    } else {
        u = ease_in_out_cubic((t - 6.2) / 1.8);
        ele.desenha(b, v(-0.60, 0.0, 0.0), 0.18, &pe);
        ela.desenha(b, v(0.74, 0.0, -0.05), -0.18, &pa);
        pera.desenha(b, t, v(0.0, 0.0, 1.0), 0.0, &pp, &x);
        b.sem_sombra = true; // confete não risca o rosto de ninguém com sombra
        confete(b, t, 6.25, v(0.05, 1.3, 0.2));
        b.sem_sombra = false;
        cam(v(0.12, 1.75, 6.6), v(0.05, 2.45, 7.3), v(0.06, 1.12, 0.2), v(0.06, 1.12, 0.2), 33.0, 33.0, u, 0.0)
    }
}

pub fn roda(cfg: &Config, saida: &str, quadro: Option<f32>) {
    let (e, a, p) = (Boneco::novo(ele()), Boneco::novo(ela()), Perita::nova());
    let mut b = B::new();
    let mut l = luz();
    l.sol_cor *= 0.80;
    l.sombra_centro = Vec3::new(0.0, 1.0, -0.3);
    l.sombra_raio = 3.0;
    if let Some(t) = quadro {
        let c = monta(&mut b, &e, &a, &p, t);
        crate::salva_png(&render(&b.tris, &c, &l, cfg).rgb, cfg.w, cfg.h, saida);
        return;
    }
    let mut ff = crate::abre_video(cfg, saida);
    let mut ent = ff.stdin.take().unwrap();
    let t0 = std::time::Instant::now();
    let n = (DUR * 30.0) as usize;
    for i in 0..n {
        let c = monta(&mut b, &e, &a, &p, i as f32 / 30.0);
        ent.write_all(&render(&b.tris, &c, &l, cfg).rgb).unwrap();
    }
    drop(ent);
    ff.wait().unwrap();
    eprintln!("{n} quadros, {:.2} s/quadro -> {saida}", t0.elapsed().as_secs_f32() / n as f32);
}
