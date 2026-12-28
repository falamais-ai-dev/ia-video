//! Personagens fixos em traço anime: cabeça lisa com rosto desenhado por pixel, cabelo em mechas chapadas,
//! e o clipe de teste (3 planos). O corpo, as mãos e as poses são os mesmos dos personagens 2.0.
use crate::anim::{piscar, ruido, smooth};
use crate::cena::{hex, B};
use crate::folha::acena;
use crate::mesh::Mesh;
use crate::pessoa::*;
use crate::raster::*;
use crate::sdf::*;
use crate::toon::{self, Clima, Fundo};
use glam::{Mat4, Vec3};
use std::f32::consts::TAU;
use std::io::Write;
use std::sync::OnceLock;

pub struct RostoA { pub p: Pose, pub iris: Vec3, pub cabelo: Vec3, pub fem: f32, pub barba: f32 }

pub fn ele_anime() -> Visual {
    Visual { pele: hex("#FBDCC8"), cabelo: hex("#5A3C31"), iris: hex("#2F86DB"), camisa: hex("#B9BEC8"), manga: hex("#B9BEC8"), gola: hex("#A9AFBB"), calca: hex("#4A6A9C"), anime: Some(0.715), porte: Porte { ombro: 1.02, peito: 0.98, cint: 0.86, quad: 0.88, braco: 0.94, perna: 0.92, pesc: 0.80, alto: 0.035, dobra: 0.28 }, ..ele() }
}
pub fn ela_anime() -> Visual {
    Visual { pele: hex("#FAD7C1"), cabelo: hex("#7C4A35"), iris: hex("#B4682A"), camisa: hex("#DE4F43"), manga: hex("#3A4F8F"), gola: hex("#3A4F8F"), calca: hex("#415D8E"), anime: Some(0.685), porte: Porte { ombro: 0.86, peito: 0.86, cint: 0.66, quad: 0.84, braco: 0.76, perna: 0.86, pesc: 0.66, alto: 0.025, dobra: 0.28 }, ..ela() }
}

// ------------------------------------------------------------------ rosto desenhado
/// pinta olhos, sobrancelhas, nariz e boca sobre a pele. `aa` = tamanho de um pixel no mundo
pub fn pinta_rosto(r: &RostoA, q: Vec3, n: Vec3, pele: Vec3, lit: f32, aa: f32) -> Vec3 {
    let mut c = pele;
    let _ = n;
    let p = &r.p;
    let aa = aa.max(0.0007);
    // cobertura de uma região com distância d (negativa dentro)
    let cob = |d: f32| ss(aa, -aa, d);
    let lado = if q.x >= 0.0 { 1.0 } else { -1.0 };
    let (x, y) = (q.x * lado, q.y);
    let escuro = if lit > 0.5 { 1.0 } else { 0.80 };
    let linha = hex("#8A3B34");
    // barba curta: mancha chapada no maxilar, com bigode ligado pelos cantos da boca
    if r.barba > 0.0 && q.z > -0.03 {
        let yc = -0.170;
        let sobe = 0.030 * p.sorriso.max(0.0) * ss(0.03, 0.08, x);
        let borda = perfil(&[(0.0, -0.206 - p.boca * 0.030), (0.030, -0.203 - p.boca * 0.026), (0.052, -0.166), (0.075, -0.138), (0.150, -0.122), (0.192, -0.060), (0.206, 0.05)], x) + sobe * 0.3;
        let bigode = (yc + 0.013 - y).max(y - (yc + 0.031 - 0.20 * x)).max(x - 0.062);
        let k = cob((y - borda) * 0.7).max(cob(bigode));
        let fio = 0.90 + 0.10 * ss(-0.1, 0.3, ruido3(v3(q.x * 230.0, q.y * 60.0, 3.0)));
        c = c.lerp(c * Vec3::new(0.50, 0.37, 0.33) * fio + r.cabelo * 0.10, k * 0.80 * r.barba);
    }
    if q.z < 0.03 { return c; }
    // bochecha corada
    let bl = (-(((x - 0.135) / 0.040).powi(2) + ((y + 0.108) / 0.020).powi(2))).exp();
    c = c.lerp(hex("#F2806E") * escuro, bl * (0.30 + 0.10 * r.fem));

    // ---------- olho ----------
    // adulto: olho mais estreito e mais baixo que o da criança; o dela um pouco maior
    let cx = 0.102;
    let cy = -0.036;
    let (w, hu, hd) = (0.056 + 0.003 * r.fem, 0.045 + 0.005 * r.fem + 0.010 * p.arregala - 0.006 * p.franze, 0.041 - 0.007 * p.sorriso.max(0.0));
    let u = (x - cx) / w;
    let eixo = cy + 0.007 * u;
    let arco = |e: f32, g: f32| (1.0 - u.abs().min(1.0).powf(e)).max(0.0).powf(g);
    let ab = p.pisca.clamp(0.0, 1.0);
    let fechado = eixo - 0.022 * arco(2.0, 1.0) - 0.004;
    let topo = fechado + (eixo + hu * arco(2.6, 0.62) - fechado) * ab;
    let baixo = fechado + (eixo - hd * arco(2.2, 0.85) - fechado) * ab;
    let dentro = cob((y - topo).max(baixo - y).max((u.abs() - 1.0) * w));
    if dentro > 0.0 {
        let mut o = Vec3::new(0.90, 0.92, 0.97);
        // sombra da pálpebra no branco
        o = o.lerp(Vec3::new(0.50, 0.54, 0.74), cob(topo - 0.013 - y));
        let (gx, gy) = (p.olho[0] * 0.020 * lado - 0.003, p.olho[1] * 0.012 + 0.001);
        let (rx, ry) = (0.0350, 0.0445);
        let (ix, iy) = (x - cx - gx, y - cy - gy);
        let k = ((ix / rx).powi(2) + (iy / ry).powi(2)).sqrt();
        let v = iy / ry; // -1 embaixo, 1 no alto
        let mut iris = r.iris * 0.16;
        iris = iris.lerp(r.iris * 0.75, ss(0.55, 0.0, v));
        iris = iris.lerp((r.iris * 1.7 + Vec3::splat(0.10)).min(Vec3::splat(1.0)), ss(-0.05, -0.75, v));
        // raios finos e meia-lua clara embaixo
        let ang = ix.atan2(iy);
        iris *= 1.0 + 0.16 * (ang * 17.0).sin() * ss(0.35, 0.6, k) * ss(1.0, 0.8, k);
        let lua = ss(0.50, 0.56, k) * ss(0.84, 0.78, k) * ss(-0.18, -0.42, v);
        iris = iris.lerp((r.iris * 1.4 + Vec3::splat(0.42)).min(Vec3::splat(1.0)), lua * 0.65);
        iris = iris.lerp(r.iris * 0.10, ss(0.84, 0.92, k));
        let pup = ((ix / (rx * 0.41)).powi(2) + ((iy - 0.002) / (ry * 0.43)).powi(2)).sqrt();
        iris = iris.lerp(r.iris * 0.05, ss(1.08, 0.94, pup));
        o = o.lerp(iris, cob((k - 1.0) * rx));
        // brilhos: sempre do mesmo lado da tela nos dois olhos
        let (sx, sy) = (ix * lado, iy);
        let b1 = (((sx + rx * 0.38) / (rx * 0.32)).powi(2) + ((sy - ry * 0.42) / (ry * 0.29)).powi(2)).sqrt() - 1.0;
        let b2 = (((sx - rx * 0.42) / (rx * 0.17)).powi(2) + ((sy + ry * 0.42) / (ry * 0.15)).powi(2)).sqrt() - 1.0;
        o = o.lerp(Vec3::splat(1.25), cob(b1 * 0.011).max(cob(b2 * 0.006) * 0.9));
        c = c.lerp(o * (0.86 + 0.14 * lit), dentro);
    }
    let cilio = hex("#2A1716").lerp(r.cabelo * 0.25, 0.4);
    // cílio de cima: traço que engrossa para fora e termina em ponta
    {
        let uu = (x - cx) / w;
        let sai = (uu - 1.0).max(0.0);
        let curva = if uu <= 1.0 { topo } else { eixo - 0.004 * (1.0 - ab) + sai * w * (0.55 + 0.35 * r.fem) * (ab * 1.4 - 0.4) };
        let fim = 1.16 + 0.14 * r.fem;
        let esp = (0.0045 + (0.0080 + 0.0030 * r.fem) * ss(-1.0, 0.75, uu)) * ss(-1.10, -0.70, uu) * ss(fim, 0.92, uu) * (0.62 + 0.38 * ab);
        c = c.lerp(cilio, cob((y - curva - esp * 0.72).max(curva - esp * 0.40 - y).max((uu - fim).max(-1.10 - uu) * w)));
        // fios extras nela
        if r.fem > 0.5 {
            for k in 0..3 {
                let u0 = 0.62 + 0.20 * k as f32;
                let bx = cx + u0 * w;
                let by = eixo + (topo - eixo).max(-0.02) * 0.4 + 0.012 * ab;
                let dir = Vec3::new(0.75, 0.66 * (ab * 1.5 - 0.5), 0.0).normalize();
                let d = Vec3::new(x - bx, y - by, 0.0);
                let a = d.dot(dir);
                let l = (d - dir * a).length();
                c = c.lerp(cilio, cob((l - 0.0034 * (1.0 - a / 0.024)).max(-a)));
            }
        }
        // vinco da pálpebra
        let v = topo + 0.0135 + 0.004 * r.fem;
        c = c.lerp(linha * escuro, cob((y - v).abs() - 0.0013 * ss(-0.75, 0.0, uu) * ss(1.05, 0.4, uu)) * ab * 0.9 * ss(-0.75, -0.55, uu) * ss(1.05, 0.85, uu));
        // cílio de baixo, só do meio para fora
        c = c.lerp(cilio.lerp(linha, 0.35), cob((y - baixo + 0.0008).abs() - 0.0018 * ss(-0.1, 0.7, uu)) * ss(-0.15, 0.25, uu) * ss(1.04, 0.98, uu) * ab);
    }
    // ---------- sobrancelha ----------
    {
        let k = if lado > 0.0 { 0 } else { 1 };
        let t = (x - 0.040) / 0.118;
        let yc = 0.054 + 0.020 * p.sobr[k] + 0.016 * (t.clamp(0.0, 1.0) * 2.3).sin() - 0.014 * t - 0.022 * p.franze * (1.0 - t);
        let e = (0.0060 - 0.0018 * r.fem) * ss(-0.02, 0.18, t) * ss(1.02, 0.35, t).max(0.12);
        c = c.lerp(r.cabelo * 0.45, cob((y - yc).abs() - e) * ss(-0.01, 0.02, t) * ss(1.02, 0.99, t));
    }
    // ---------- nariz: um risquinho e a sombra de um lado só ----------
    {
        let (dx, dy) = (q.x - 0.002, y + 0.096);
        let d = ((dx + dy * 0.35) / 0.0030).powi(2) + (dy / 0.0080).powi(2);
        c = c.lerp(linha * escuro, cob((d.sqrt() - 1.0) * 0.0030) * 0.85);
    }
    // ---------- boca ----------
    {
        let s = p.sorriso;
        let w = 0.036 + 0.014 * s.max(0.0) + 0.006 * p.boca - 0.016 * p.bico;
        let u = q.x / w;
        let yc = -0.161 + 0.011 * s * (u * u).min(1.4) - 0.004 * s;
        let a = (1.0 - u * u).max(0.0);
        let ba = p.boca * (0.040 + 0.012 * p.bico) * a.powf(0.55);
        let ci = p.boca * p.bico * 0.014 * a.powf(0.6);
        let d = (y - yc - ci).max(yc - ba - y).max((u.abs() - 1.0) * w);
        if p.boca > 0.02 {
            let mut m = hex("#8E2F38");
            let lin = ((q.x / 0.026).powi(2) + ((y - yc + p.boca * 0.040) / 0.017).powi(2)).sqrt() - 1.0;
            m = m.lerp(hex("#EE8583"), cob(lin * 0.017));
            m = m.lerp(Vec3::new(0.95, 0.94, 0.93), cob(yc + ci - 0.0085 * a.powf(0.4) - y) * (1.0 - p.bico));
            c = c.lerp(m, cob(d));
            c = c.lerp(linha * 0.7, cob(d.abs() - 0.0012) * 0.9);
        }
        let e = 0.0010 + 0.0013 * u.abs().powi(2);
        c = c.lerp(linha * 0.62, cob((y - yc - ci).abs() - e) * ss(1.08, 1.0, u.abs()));
        // sombrinha do lábio de baixo
        let yl = yc - ba - 0.021;
        c = c.lerp(c * Vec3::new(0.82, 0.60, 0.58), cob((y - yl).abs() - 0.0016) * ss(0.013, 0.008, q.x.abs()));
    }
    c
}

// ------------------------------------------------------------------ cabelo
struct Fio { esp: Vec<Vec3>, larg: f32, tom: f32 }
/// curva por 3 ou 4 pontos, sempre por fora do crânio perto da raiz
fn curva(pts: &[Vec3], n: usize, folga: f32) -> Vec<Vec3> {
    (0..n).map(|i| {
        let t = i as f32 / (n - 1) as f32;
        let mut q = pts.to_vec();
        while q.len() > 1 { q = q.windows(2).map(|w| w[0].lerp(w[1], t)).collect(); }
        fora_do_cranio(q[0], folga)
    }).collect()
}
fn fios(v: &Visual, t: f32) -> Vec<Fio> {
    let mut f = Vec::new();
    let vento = |k: f32, s: f32| (t * 2.1 + k - s * 2.2).sin() * 0.6 + (t * 3.7 + k * 1.7 - s * 3.0).sin() * 0.25;
    if v.corte == Corte::Curto {
        let topo = v3(0.03, 0.345, -0.07);
        // nuca e lados, de baixo para cima
        for (fila, (yb, ra, n)) in [(-0.16f32, 0.250f32, 13), (-0.03, 0.295, 11)].into_iter().enumerate() {
            for i in 0..n {
                let a = (1.02 + 0.98 * (i as f32 / (n - 1) as f32) * 2.0 - 0.98) * std::f32::consts::PI + 0.05 * (rnd(i as u32, 3) - 0.5);
                // a = 0 é a frente; varre de um lado ao outro por trás
                let (sx, cz) = (a.sin(), a.cos());
                let sobe = 0.10 * ss(0.0, 1.0, cz + 0.35);
                let j = rnd(i as u32, 11 + fila as u32) - 0.5;
                let tip = v3(sx * ra, yb + sobe + 0.04 * j, -0.02 + cz * ra * 1.02) + v3(vento(i as f32, 1.0) * 0.008, 0.0, 0.0);
                f.push(Fio { esp: curva(&[topo, v3(sx * 0.26, 0.36, -0.02 + cz * 0.26), v3(sx * 0.33, 0.08, -0.02 + cz * 0.33), tip], 16, 0.014 + 0.012 * fila as f32), larg: 0.066, tom: 0.92 + 0.1 * rnd(i as u32, 5) });
            }
        }
        // costeletas na frente da orelha
        for s in [1.0f32, -1.0] {
            for (k, (z, y)) in [(0.105f32, -0.070f32), (0.055, -0.040)].into_iter().enumerate() {
                let x = 0.236 + 0.012 * k as f32;
                f.push(Fio { esp: curva(&[v3(0.02 + s * 0.05, 0.345, 0.0), v3(s * 0.25, 0.33, z + 0.08), v3(s * 0.285, 0.10, z + 0.03), v3(s * x + vento(s + k as f32, 1.0) * 0.006, y, z)], 16, 0.014), larg: 0.040, tom: 1.0 });
            }
        }
        // franja jogada de lado, em bicos de tamanhos diferentes
        let bicos = [(-0.222, 0.005, 0.045), (-0.168, 0.058, 0.050), (-0.112, 0.030, 0.052), (-0.050, 0.066, 0.050), (0.012, 0.038, 0.054), (0.075, 0.072, 0.048), (0.128, 0.046, 0.050), (0.180, 0.066, 0.044), (0.224, 0.015, 0.042)];
        for (i, (x, y, l)) in bicos.into_iter().enumerate() {
            let z = (1.0 - (x / 0.262f32).powi(2)).max(0.0).sqrt() * 0.258 - 0.008;
            let b = vento(i as f32 * 0.7, 1.0) * 0.007;
            f.push(Fio { esp: curva(&[v3(0.05, 0.340, -0.03), v3(x * 0.8 + 0.09, 0.385, 0.16), v3(x + 0.055, 0.20, z + 0.045), v3(x + b, y, z + 0.018)], 18, 0.018), larg: l, tom: 0.96 + 0.08 * rnd(i as u32, 8) });
        }
        // topete solto
        for (i, (x, y, z)) in [(-0.13f32, 0.394f32, 0.02f32), (0.15, 0.387, -0.05), (0.00, 0.414, -0.13), (-0.10, 0.387, -0.17)].into_iter().enumerate() {
            let b = vento(i as f32 * 2.0, 1.0) * 0.010;
            f.push(Fio { esp: curva(&[v3(0.03, 0.31, -0.05), v3(x * 0.4 + 0.02, 0.385, z * 0.5), v3(x * 0.8, 0.392, z * 0.9), v3(x * 1.15 + b, y - 0.012, z * 1.2)], 14, 0.012), larg: 0.040, tom: 1.03 });
        }
    } else {
        let topo = v3(0.045, 0.335, -0.02);
        let cai = |k: f32, s: f32| v3(-0.10 - 0.05 * vento(k, s), 0.012 * vento(k + 1.0, s), 0.035 * vento(k + 2.0, s) - 0.02) * s;
        // costas compridas
        for camada in 0..2 {
            let n = 13 - camada * 2;
            for i in 0..n {
                let a = (0.36 + 1.28 * i as f32 / (n - 1) as f32) * std::f32::consts::PI;
                let (sx, cz) = (a.sin(), a.cos());
                let ra = 0.285 + 0.022 * camada as f32;
                let k = i as f32 * 0.5 + camada as f32 * 1.3;
                let y = -0.72 + 0.12 * rnd(i as u32, 30 + camada as u32) + 0.16 * camada as f32;
                let zt = -0.13 + cz * 0.13;
                let mut e = curva(&[topo, v3(sx * 0.29, 0.40, cz * 0.27), v3(sx * (ra + 0.05), 0.02, -0.03 + cz * ra), v3(sx * ra * 0.98, -0.30, zt), v3(sx * ra * 0.80, y, zt)], 26, 0.012 + 0.012 * camada as f32);
                for (j, p) in e.iter_mut().enumerate() { let s = (j as f32 / 25.0 - 0.35).max(0.0) / 0.65; *p += cai(k, s.powf(1.4)); }
                f.push(Fio { esp: e, larg: 0.074, tom: 0.92 + 0.12 * rnd(i as u32, 35) });
            }
        }
        // mechas longas que emolduram o rosto
        for s in [1.0f32, -1.0] {
            for (k, (z, x, y)) in [(0.10f32, 0.225f32, -0.52f32), (0.055, 0.262, -0.60), (0.140, 0.212, -0.17)].into_iter().enumerate() {
                let mut e = curva(&[topo, v3(s * 0.22, 0.38, z + 0.05), v3(s * 0.300, 0.10, z + 0.04), v3(s * (x + 0.02), -0.18_f32.max(y), z), v3(s * x, y, z)], 26, 0.016);
                for (j, p) in e.iter_mut().enumerate() { let q = (j as f32 / 25.0 - 0.4).max(0.0) / 0.6; *p += cai(k as f32 + s, q.powf(1.5)) * 0.6; }
                f.push(Fio { esp: e, larg: 0.036 - 0.004 * k as f32, tom: 1.02 });
            }
        }
        // franja aberta do lado
        let bicos = [(-0.215, -0.030, 0.042), (-0.160, 0.030, 0.050), (-0.100, 0.052, 0.052), (-0.040, 0.085, 0.048), (0.025, 0.112, 0.044), (0.095, 0.082, 0.042), (0.150, 0.050, 0.048), (0.205, -0.015, 0.044)];
        for (i, (x, y, l)) in bicos.into_iter().enumerate() {
            let z = (1.0 - (x / 0.262f32).powi(2)).max(0.0).sqrt() * 0.258 - 0.008;
            let b = vento(i as f32 * 0.7, 1.0) * 0.009;
            f.push(Fio { esp: curva(&[v3(0.05, 0.330, 0.03), v3(0.05 + x * 0.35, 0.385, 0.18), v3(x * 0.80 + 0.02, 0.20, z + 0.055), v3(x + b, y, z + 0.018)], 18, 0.017), larg: l, tom: 1.0 });
        }
    }
    f
}
fn desenha_fios(b: &mut B, v: &Visual, m: Mat4, t: f32) {
    const NU: usize = 10;
    for f in fios(v, t) {
        let n = f.esp.len();
        let (mut mm, mut loc) = (Mesh::default(), Vec::new());
        for i in 0..n {
            let s = i as f32 / (n - 1) as f32;
            let tg = (f.esp[(i + 1).min(n - 1)] - f.esp[i.saturating_sub(1)]).normalize_or(Vec3::NEG_Y);
            let q = (f.esp[i] - CR) / CRR;
            // de onde a mecha está "por fora": do crânio em cima, do eixo do corpo quando pende
            let fora = v3(q.x, if q.y > 0.0 { q.y } else { 0.0 }, q.z).normalize_or(Vec3::Z);
            let lado = tg.cross(fora).normalize_or(Vec3::X);
            let cima = lado.cross(tg);
            let r = f.larg * (0.45 + 0.55 * ss(0.0, 0.35, s)) * (1.0 - ss(0.45, 1.0, s).powf(1.3)).max(0.015);
            for j in 0..NU {
                let (sn, cs) = (j as f32 / NU as f32 * TAU).sin_cos();
                mm.p.push(f.esp[i] + lado * cs * r + cima * sn * r * 0.34);
                let bruto = (lado * cs * 0.34 + cima * sn).normalize_or(cima);
                // normal puxada para a do volume inteiro: sombra em mancha grande, não fio a fio
                mm.n.push((bruto * 0.55 + fora * if sn > -0.3 { 0.75 } else { -0.2 }).normalize_or(fora));
                loc.push(v3(cs, s, q.normalize_or(Vec3::Y).y));
            }
        }
        let nu = NU as u32;
        for i in 0..n as u32 - 1 { for j in 0..nu {
            let (a, c) = (i * nu + j, i * nu + (j + 1) % nu);
            mm.t.push([a, c + nu, c]);
            mm.t.push([a, a + nu, c + nu]);
        } }
        let cor = vec![v.cabelo * f.tom; mm.p.len()];
        b.draw_mat(&mm, m, MAT_MECHA, 0.5, &loc, &cor);
    }
}

pub fn cabeca(b: &mut B, v: &Visual, p: &Pose, m: Mat4, t: f32) {
    let fem = if v.corte == Corte::Longo { 1.0 } else { 0.0 };
    let r3 = Rosto { p: *p, cilios: 0.0, fino: fem };
    let d = |p0: Vec3| -> f32 {
        let q = v3(p0.x.abs(), p0.y, p0.z);
        let mut d = elip(q, v3(0.0, 0.06, -0.02), v3(0.245, 0.262, 0.255));
        d = smin(d, elip(q, v3(0.0, -0.065, 0.030), v3(0.196 - 0.006 * fem, 0.152, 0.190)), 0.10);
        // queixo em ponta macia
        d = smin(d, elip(q, v3(0.0, -0.215 + 0.006 * fem, 0.110), v3(0.048 - 0.006 * fem, 0.036, 0.058)), 0.15);
        // narizinho
        d = smin(d, cone(q, v3(0.0, -0.045, 0.206), v3(0.0, -0.088, 0.226), 0.004, 0.007).0, 0.030);
        smin(d, r3.orelha(p0), 0.012)
    };
    static CABECA: [OnceLock<(Mesh, Vec<Vec3>)>; 2] = [OnceLock::new(), OnceLock::new()];
    let (malha, cor) = CABECA[fem as usize].get_or_init(|| {
    let malha = malhar(&d, v3(-0.31, -0.32, -0.30), v3(0.31, 0.345, 0.29), 0.0062);
    // normal arredondada: o rosto pega luz como uma forma simples
    let c0 = v3(0.0, -0.02, 0.0);
    let nm: Vec<Vec3> = malha.p.iter().zip(&malha.n).map(|(&q, &n)| if q.x.abs() > 0.232 { n } else { n.lerp((q - c0).normalize(), 0.65).normalize() }).collect();
    let malha = Mesh { n: nm, ..malha };
    let cor: Vec<Vec3> = malha.p.iter().map(|&q| {
        let k = ((q - CR) / CRR).normalize();
        let couro = ss(0.52, 0.58, k.y + 0.55 * ss(0.10, -0.25, k.z));
        v.pele.lerp(v.cabelo * 0.8, couro)
    }).collect();
    (malha, cor)
    });
    let id = b.rostos.len() as f32;
    b.rostos.push(RostoA { p: *p, iris: v.iris, cabelo: v.cabelo, fem, barba: v.barba });
    b.draw_mat(malha, m, MAT_ROSTO, id, &malha.p, cor);
    desenha_fios(b, v, m, t);
}

// ------------------------------------------------------------------ clipe de teste
const DUR: f32 = 8.0;
const CORTES: [f32; 4] = [0.0, 2.2, 3.7, 5.6];
pub fn roda(cfg: &Config, saida: &str, quadro: Option<f32>, barba: f32, de: f32, ate: f32) {
    let (e, a) = (Boneco::novo(Visual { barba, ..ele_anime() }), Boneco::novo(ela_anime()));
    let pera = crate::perita::Perita::nova();
    let t0 = std::time::Instant::now();
    let plano_de = |t: f32| CORTES.iter().rposition(|&c| t >= c - 1e-4).unwrap_or(0);
    let ficha = [(3, 3, 0.80), (11, 10, 0.25), (6, 4, 0.20), (3, 3, 0.50)];
    let fundos: Vec<Fundo> = ficha.iter().enumerate().map(|(i, &(s, d, x))| if quadro.map_or(true, |t| plano_de(t) == i) { Fundo::praca(s, d, x) } else { Fundo::vazio() }).collect();
    let prep = t0.elapsed();
    let mut b = B::new();
    b.leve = true;
    let (mut geo, mut pin) = (0.0f32, 0.0f32);
    let mut quadro_em = |t: f32, novo: bool| -> Vec<u8> {
        // pose nova em todo quadro (30 por segundo), pedido de animação fluida
        let td = t;
        let i0 = std::time::Instant::now();
        let plano = plano_de(t);
        let u = td - CORTES[plano];
        let k = |a: f32, d: f32| crate::anim::acao((u - a) / d, 0.05, 0.06);
        if novo {
            b.reset();
            let vivo = |mut p: Pose, s: f32| {
                p.cab += v3(ruido(td * 0.7, s) * 0.03, ruido(td * 0.6, s + 1.0) * 0.05, ruido(td * 0.8, s + 2.0) * 0.03);
                p.inclina += (td * 2.3 + s).sin() * 0.010;
                p.ombros += (td * 2.3 + s).sin() * 0.15;
                p.pisca = p.pisca.min(piscar(td, s, &[]));
                p
            };
            match plano {
                0 => {
                    let mut o = PARADO;
                    o.cab.y = 0.42; o.olho = [0.5, 0.15]; o.sorriso = 0.4;
                    let mut ac = acena();
                    ac.cab = v3(-0.03, -0.05, 0.08); ac.boca = 0.6; ac.sorriso = 0.8; ac.sobr = [0.3; 2];
                    let mut p = o.mix(&ac, [smooth((u - 0.35) / 0.15), k(0.4, 0.45), k(0.38, 0.45), k(0.42, 0.95)]);
                    let w = smooth((u - 1.10) / 0.25);
                    let f = (u - 1.10) * 8.0;
                    p.mao[1].dir += v3(0.10, -0.03, 0.0) * f.sin() * w;
                    p.mao[1].dedos += v3(0.28, 0.0, 0.0) * (f - 0.7).sin() * w;
                    if (0.33..0.46).contains(&u) { p.pisca = 0.05; }
                    e.desenha_em(&mut b, Vec3::ZERO, 0.0, &vivo(p, 0.6), td);
                }
                1 => {
                    let mut p = PARADO;
                    let k = smooth((u - 0.65) / 0.2);
                    p.olho = [-0.75 + 0.85 * k, 0.25 - 0.2 * k]; p.sorriso = 0.15 + 0.45 * k; p.cab = v3(0.02, -0.22 + 0.14 * k, 0.03);
                    p.arregala = 0.6 * k; p.sobr = [0.1 + 0.5 * k; 2];
                    let pisca = if (0.53..0.70).contains(&u) { 0.0 } else { 1.0 };
                    e.desenha_em(&mut b, Vec3::ZERO, 0.0, &Pose { pisca, ..vivo(p, 1.4) }, td);
                }
                2 => {
                    let k = smooth((u - 0.45) / 0.55);
                    let mut p = PARADO;
                    p.torce = -0.25 + 0.2 * k;
                    p.cab = v3(-0.05, -0.55 + 0.60 * k, 0.02 + 0.06 * k);
                    p.olho = [-0.5 + 0.55 * smooth((u - 0.38) / 0.15), 0.1]; p.sorriso = 0.5 + 0.4 * k;
                    p.boca = 0.5 * smooth((u - 1.05) / 0.15);
                    p.pisca = if (0.38..0.50).contains(&u) { 0.05 } else { 1.0 };
                    a.desenha_em(&mut b, Vec3::ZERO, 0.0, &vivo(p, 2.2), td);
                }
                _ => {
                    let kk = smooth((u - 0.7) / 0.35);
                    let mut p = PARADO;
                    p.cab.y = -0.30; p.cab.x = 0.08; p.olho = [-0.25, -0.12]; p.sorriso = 0.7; p.boca = 0.35 * kk;
                    e.desenha_em(&mut b, v3(0.30, 0.0, -0.05), -0.12, &vivo(p, 0.9), td);
                    let mut q = PARADO;
                    q.cab.y = 0.30; q.cab.x = 0.08; q.olho = [0.25, -0.10]; q.sorriso = 0.8; q.boca = 0.5 * kk; q.sobr = [0.5; 2];
                    a.desenha_em(&mut b, v3(-0.30, -0.03, -0.12), 0.12, &vivo(q, 2.4), td);
                    let mut o = crate::folha::pera_lupa();
                    o.sorriso = 0.9; o.boca = 0.6 * kk; o.sobr = [0.5 * kk; 2]; o.cab = Vec3::ZERO;
                    let (y, sq) = if u > 0.7 { crate::cena::salto(u - 0.7, 0.42, 0.12) } else { (0.0, 1.0) };
                    o.y = y; o.pisca = piscar(td, 1.1, &[]);
                    let x = crate::perita::Extra { estica: sq, tomba: ruido(td * 0.7, 8.0) * 0.04, ..crate::perita::EXTRA };
                    // de pé no encosto de um banco de madeira
                    b.rb([0.0, 0.50, 0.42], [0.0; 3], [3.2, 0.20, 0.10], 0.025, hex("#B97A4E"), 0.8);
                    b.rb([0.0, 0.22, 0.42], [0.0; 3], [3.2, 0.20, 0.08], 0.025, hex("#A96C44"), 0.8);
                    b.rb([0.0, 0.597, 0.44], [0.0; 3], [3.3, 0.035, 0.26], 0.014, hex("#CC8F60"), 0.8);
                    b.grp(Mat4::from_translation(v3(0.0, 0.614, 0.44)) * Mat4::from_scale(Vec3::splat(0.40)), |b| pera.desenha(b, td, Vec3::ZERO, 0.0, &o, &x));
                }
            }
        }
        let i1 = std::time::Instant::now();
        let l = |a: f32, b: f32, k: f32| a + (b - a) * k;
        let dur = [2.2, 1.5, 1.9, 2.4][plano];
        let w = ((t - CORTES[plano]) / dur).clamp(0.0, 1.0);
        let s = smooth(w);
        let (cam, cl) = match plano {
            0 => (Camera { pos: v3(-0.40 + 0.15 * s, 1.44, 3.8 - 0.30 * s), alvo: v3(-0.10, 1.40, 0.0), fov_y: 24f32.to_radians(), roll: 0.0 }, Clima { cx: l(0.47, 0.50, s), cy: 0.46, zoom: l(1.0, 1.05, s), t, feixe: 1.0, petalas: 30 }),
            1 => (Camera { pos: v3(0.10, 1.66, 2.6 - 0.12 * w), alvo: v3(0.0, 1.655, 0.0), fov_y: 10f32.to_radians(), roll: 0.03 }, Clima { cx: l(0.52, 0.50, w), cy: 0.40, zoom: 1.12, t, feixe: 1.1, petalas: 14 }),
            2 => (Camera { pos: v3(0.55 - 0.25 * s, 1.34, 3.1), alvo: v3(-0.03, l(1.42, 1.45, s), 0.0), fov_y: 22f32.to_radians(), roll: -0.02 }, Clima { cx: l(0.53, 0.49, s), cy: l(0.44, 0.42, s), zoom: 1.04, t, feixe: 1.0, petalas: 34 }),
            _ => (Camera { pos: v3(-0.25 + 0.25 * s, 1.30, 5.5 - 0.3 * s), alvo: v3(0.0, 1.24, 0.0), fov_y: 24f32.to_radians(), roll: 0.0 }, Clima { cx: l(0.48, 0.50, s), cy: 0.47, zoom: l(1.0, 1.03, s), t, feixe: 0.9, petalas: 40 }),
        };
        let luz = Luz {
            sol_dir: v3(if plano == 2 { -0.45 } else { -0.55 }, 0.75, 0.95).normalize(), sol_cor: Vec3::ONE,
            recorte_dir: v3(0.80, 0.45, -0.70).normalize(), recorte_cor: Vec3::ONE, ceu: Vec3::ONE, chao: Vec3::ONE, fundo_topo: Vec3::ONE, fundo_base: Vec3::ONE,
            sombra_centro: v3(0.0, 1.35, 0.0), sombra_raio: 0.95,
        };
        let img = toon::render(&b.tris, &b.rostos, &cam, &luz, cfg, &fundos[plano], &cl);
        geo += (i1 - i0).as_secs_f32();
        pin += i1.elapsed().as_secs_f32();
        img
    };
    if let Some(t) = quadro {
        let q = quadro_em(t, true);
        crate::salva_png(&q, cfg.w, cfg.h, saida);
        eprintln!("fundos {prep:?}, malha {geo:.2} s, pintura {pin:.2} s");
        return;
    }
    let mut ff = crate::abre_video(cfg, saida);
    let mut ent = ff.stdin.take().unwrap();
    let (i0, i1) = ((de * 30.0).round() as usize, (ate.min(DUR) * 30.0).round() as usize);
    let n = i1 - i0;
    for i in i0..i1 {
        ent.write_all(&quadro_em(i as f32 / 30.0, true)).unwrap();
    }
    drop(ent);
    ff.wait().unwrap();
    let s = t0.elapsed().as_secs_f32();
    eprintln!("{n} quadros em {s:.1} s: {:.2} s/quadro (fundos {:.1} s, malha {geo:.1} s, pintura {pin:.1} s) -> {saida}", s / n as f32, prep.as_secs_f32());
}
