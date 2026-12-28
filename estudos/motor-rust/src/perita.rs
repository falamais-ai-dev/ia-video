//! A Perita 2.0: pera com casca de verdade, pálpebras, boca com lábio, braços de galho, luvas com dedos e lupa de vidro.
use crate::cena::{hex, B};
use crate::mesh::{self, Mesh};
use crate::pessoa::*;
use crate::raster::*;
use crate::sdf::*;
use glam::{Mat3, Mat4, Quat, Vec3};
use std::f32::consts::{PI, TAU};

#[derive(Clone, Copy)]
pub struct Extra { pub estica: f32, pub tomba: f32, pub lupa: f32 }
pub const EXTRA: Extra = Extra { estica: 1.0, tomba: 0.0, lupa: 0.0 };

pub struct Perita { tenis: Vec<(Mesh, u8, f32, Vec<Vec3>, Vec<Vec3>)>, folha: Mesh }

fn pera(p: Vec3) -> f32 {
    let mut d = elip(p, v3(0.0, 0.47, 0.0), v3(0.53, 0.475, 0.51));
    d = smin(d, elip(p, v3(0.012, 1.04, 0.0), v3(0.255, 0.33, 0.25)), 0.36);
    // gomos suaves e assimetria de fruta
    let a = p.z.atan2(p.x);
    d += 0.0045 * (a * 5.0 + 0.8).cos() * ss(1.1, 0.7, p.y) + 0.010 * ruido3(p * 2.6 + v3(3.0, 0.0, 1.0));
    // covinha do cabo e do fundo
    d = ssub(d, elip(p, v3(0.015, 1.40, 0.0), v3(0.055, 0.055, 0.055)), 0.07);
    d
}

struct RostoP { p: Pose, x: Extra }
impl RostoP {
    fn olho(&self, s: f32) -> (Vec3, f32) {
        let g = if s < 0.0 { 1.0 + self.x.lupa * 0.42 } else { 1.0 };
        (v3(s * (0.158 + if s < 0.0 { 0.03 * self.x.lupa } else { 0.0 }), 0.800, 0.318), 0.128 * g)
    }
    fn palpebra(&self, u: f32) -> (f32, f32) {
        let e = (1.0 - (u / 0.97).powi(2)).max(0.0).powf(0.55);
        let bx = (-0.68 + self.p.sorriso.max(0.0) * 0.06) * e;
        let cx = (0.66 + self.p.arregala * 0.16 - self.p.franze * 0.20 + self.p.olho[1] * 0.08) * e;
        (bx, bx + 0.02 + (cx - bx) * self.p.pisca)
    }
    fn boca2(&self, p: Vec3) -> (f32, f32, f32) {
        let s = self.p.sorriso;
        let w = 0.100 + 0.028 * s.max(0.0) - 0.045 * self.p.bico;
        let u = p.x / w;
        let yc = 0.562 + s * 0.050 * (u * u).min(1.5) - s * 0.012;
        let arco = (1.0 - u * u).max(0.0);
        let cima = self.p.boca * (0.020 + 0.020 * self.p.bico) * arco.powf(0.7);
        let baixo = self.p.boca * 0.095 * arco.powf(0.6);
        let y = p.y - yc;
        ((y - cima).max(-baixo - y).max((p.x.abs() - w) * 0.8), y, u)
    }
    fn d(&self, p: Vec3) -> f32 {
        let mut d = pera(p);
        if p.z > 0.0 {
            // bochechas
            let q = v3(p.x.abs(), p.y, p.z);
            d = smin(d, elip(q, v3(0.255, 0.600 + 0.012 * self.p.sorriso, 0.330), v3(0.100, 0.085, 0.10)), 0.10);
            for s in [1.0f32, -1.0] {
                let (c, r) = self.olho(s);
                let mut e = p - c;
                e.x *= s;
                let l = e.length();
                if l < r * 2.0 {
                    d = smin(d, l - r * 1.13, 0.045);
                    let (u, v) = (e.x / r, e.y / r);
                    let (lo, hi) = self.palpebra(u);
                    d += 0.006 * (-((v - hi.max(0.15) - 0.24) / 0.07).powi(2)).exp() * ss(1.1, 0.6, u.abs()) * ss(0.0, 0.05, e.z);
                    let fenda = (v - hi).max(lo - v).max(u.abs() - 0.93) * r * 0.85;
                    d = ssub(d, fenda.max(-e.z), 0.009);
                    d = d.max(-(l - r * 0.985));
                }
            }
            if (p.y - 0.56).abs() < 0.2 && q.x < 0.2 {
                let (b, y, u) = self.boca2(p);
                let some = ss(1.25, 0.7, u.abs()) * ss(0.30, 0.42, p.z);
                d -= (-(((b - 0.012) / 0.013).powi(2))).exp() * 0.0085 * some;
                d += 0.013 * (-(y / 0.0072).powi(2)).exp() * some * (1.0 - ss(0.0, 0.12, self.p.boca));
                let canto = (q.x - 0.104 - 0.028 * self.p.sorriso.max(0.0)).powi(2) + (p.y - 0.562 - 0.040 * self.p.sorriso).powi(2);
                d += 0.009 * (-canto / 0.0003).exp() * (1.0 - self.p.bico);
                if self.p.boca > 0.01 { d = ssub(d, b.max(0.36 - p.z), 0.008); }
            }
        }
        d
    }
}

impl Perita {
    pub fn nova() -> Self {
        // folha: lâmina curva com nervuras
        let f = |p: Vec3| {
            let t = p.y / 0.40;
            let curva = 0.07 * t * t - 0.05 * t + 0.35 * p.x * p.x - 0.12 * p.x.abs();
            let w = 0.118 * (PI * t.clamp(0.0, 1.0).powf(0.78)).sin().max(0.0).powf(0.85);
            let mut z = (p.z - curva).abs() - 0.0055;
            let ax = p.x.abs();
            z -= 0.0045 * (-(ax / 0.0055).powi(2)).exp();
            let ner = ((p.y - ax * 0.75) * 125.0).cos();
            z -= 0.0022 * ss(0.80, 1.0, ner) * ss(0.118, 0.06, ax);
            let borda = ((ax - w) * 0.75).max(-p.y - 0.0).max(p.y - 0.40);
            v3(z.max(0.0), borda.max(0.0), 0.0).length() + z.max(borda).min(0.0) - 0.002
        };
        let folha = malhar(&f, v3(-0.15, -0.03, -0.10), v3(0.15, 0.43, 0.12), 0.0055);
        Perita { tenis: tenis(hex("#FFFFFF"), hex("#E8406C")), folha }
    }

    /// origem no chão, entre os pés. Altura ~1,55
    pub fn desenha(&self, b: &mut B, t: f32, pos: Vec3, giro: f32, p: &Pose, x: &Extra) {
        let raiz = Mat4::from_translation(pos + Vec3::Y * p.y) * Mat4::from_rotation_y(giro + p.gira) * Mat4::from_scale(Vec3::splat(0.86));
        b.grp(raiz, |b| self.corpo(b, t, p, x));
    }

    fn corpo(&self, b: &mut B, t: f32, p: &Pose, x: &Extra) {
        let sx = 1.0 / x.estica.sqrt();
        let quadril = v3(p.quadril, 0.185 - p.agacha, 0.0);
        let corpo = Mat4::from_translation(quadril) * Mat4::from_rotation_z(x.tomba) * Mat4::from_rotation_x(p.inclina) * Mat4::from_rotation_y(p.torce) * Mat4::from_scale(v3(sx, x.estica, sx));
        let galho = hex("#6B4526");
        let ar = ss(0.02, 0.12, p.y);
        // pernas de galho e tênis
        for s in [1.0f32, -1.0] {
            let h = corpo.transform_point3(v3(s * 0.17, 0.09, 0.02));
            let pe = v3(s * 0.185, -ar * 0.03, 0.03 - ar * 0.05);
            let torn = pe + v3(0.0, 0.17, -0.03);
            let (k, tt) = ik(h, torn, 0.09, 0.09, v3(s * 0.4, 0.0, 1.0));
            let (mut m, mut tg) = (Mesh::default(), vec![]);
            let e: Vec<Vec3> = (0..=10).map(|i| { let u = i as f32 / 10.0; h.lerp(k, u).lerp(k.lerp(tt, u), u) }).collect();
            tubo(&mut m, &mut tg, &e, Vec3::Z, |_| 0.047, 1.0, 0.03, 14);
            let c = vec![galho; m.p.len()];
            b.draw_mat(&m, Mat4::IDENTITY, MAT_LISO, 0.7, &tg, &c);
            let mt = Mat4::from_translation(pe) * Mat4::from_rotation_y(s * 0.30) * Mat4::from_rotation_x(ar * 0.4) * Mat4::from_scale(v3(s * 1.35, 1.25, 1.25));
            for (mm, mat, r, l, c) in &self.tenis {
                let mut e = mm.clone();
                if s < 0.0 { for t in e.t.iter_mut() { t.swap(1, 2); } }
                b.draw_mat(&e, mt, *mat, *r, l, c);
            }
        }
        // ---------- corpo + rosto numa casca só ----------
        let r = RostoP { p: *p, x: *x };
        let m = malhar(&|q| r.d(q), v3(-0.60, -0.06, -0.58), v3(0.60, 1.44, 0.62), if b.leve { 0.013 } else { 0.0088 });
        let (claro, meio, fundo) = (hex("#F7D648"), hex("#F2B41C"), hex("#DE8A12"));
        pinta(b, &m, corpo, MAT_PERA, 0.42, |q, _| {
            let k = q.y / 1.34;
            let mut c = fundo.lerp(meio, ss(0.0, 0.42, k)).lerp(claro, ss(0.45, 0.95, k));
            // verde perto do cabo e rubor de sol num lado
            c = c.lerp(hex("#9DB53A"), 0.60 * ss(0.17, 0.02, (v3(q.x - 0.015, (q.y - 1.36) * 0.8, q.z)).length() + 0.02 * ruido3(q * 12.0)));
            c = c.lerp(hex("#E2602A"), 0.34 * ss(-0.1, 0.9, (q - v3(0.0, 0.5, 0.0)).normalize_or_zero().dot(v3(0.86, 0.10, -0.30).normalize()) + 0.15 * ruido3(q * 4.0)));
            let a = v3(q.x.abs(), q.y, q.z);
            if q.z > 0.0 {
                c = c.lerp(hex("#EE6A4C"), 0.52 * (-((a - v3(0.275, 0.605, 0.40)).length_squared() / 0.0075)).exp());
                for s in [1.0f32, -1.0] {
                    let (ct, ro) = r.olho(s);
                    let mut e = q - ct;
                    e.x *= s;
                    if e.length() < ro * 1.2 && e.z > 0.0 {
                        let (u, w) = (e.x / ro, e.y / ro);
                        let (lo, hi) = r.palpebra(u);
                        c = c.lerp(hex("#4A2708"), (1.0 - ss(0.03, 0.085, (w - hi).abs())) * ss(1.0, 0.9, u.abs()) * 0.9);
                        c = c.lerp(hex("#B5670F"), (1.0 - ss(0.02, 0.08, (w - lo).abs())) * ss(1.0, 0.9, u.abs()) * 0.5);
                    }
                }
                let (bb, y, u) = r.boca2(q);
                if q.z > 0.36 {
                    c = c.lerp(hex("#C8652A"), (1.0 - ss(0.013, 0.024, bb)) * ss(1.12, 0.88, u.abs()) * 0.55);
                    c = c.lerp(hex("#6A2A08"), (-(y / 0.0055).powi(2)).exp() * ss(1.1, 0.95, u.abs()) * (1.0 - ss(0.0, 0.1, p.boca)) * 0.85);
                    if p.boca > 0.01 { c = c.lerp(hex("#5B1512"), ss(0.008, 0.022, -pera(q)) * ss(0.008, -0.003, bb)); }
                }
            }
            (c, q)
        });
        if p.boca > 0.03 {
            let dentes = |q: Vec3| elip(q, v3(0.0, 0.578, 0.385), v3(0.105, 0.036, 0.095)).max(-(q.y - 0.553));
            let lingua = |q: Vec3| elip(q, v3(0.0, 0.552 - 0.082 * p.boca.min(1.0), 0.405), v3(0.064, 0.032, 0.080));
            let mm = malhar(&|q| dentes(q).min(lingua(q)), v3(-0.13, 0.40, 0.26), v3(0.13, 0.64, 0.52), 0.0065);
            pinta(b, &mm, corpo, MAT_PELE, 0.3, |q, _| (if dentes(q) < lingua(q) { hex("#F4EEE4") * 1.8 } else { hex("#D9646A") }, q));
        }
        for s in [1.0f32, -1.0] {
            let (c, ro) = r.olho(s);
            let g = Quat::from_rotation_y(p.olho[0] * 0.45 + s * 0.06) * Quat::from_rotation_x(-p.olho[1] * 0.36);
            globo(b, corpo, c, ro, Mat3::from_quat(g), hex("#4A2A12"));
        }
        // sobrancelhas grossas presas na casca
        let (mut ms, mut ts) = (Mesh::default(), vec![]);
        for (k, s) in [1.0f32, -1.0].into_iter().enumerate() {
            let (c, ro) = r.olho(s);
            let e: Vec<Vec3> = (0..=14).map(|i| {
                let u = i as f32 / 14.0;
                let px = s * (0.070 + 0.170 * u);
                let py = c.y + ro + 0.050 + p.sobr[k] * 0.045 + 0.030 * (u * PI * 0.85).sin() - 0.020 * u - p.franze * 0.060 * (1.0 - u);
                let mut z = 0.62;
                for _ in 0..26 { z -= r.d(v3(px, py, z)) * 0.8; }
                v3(px, py, z + 0.010)
            }).collect();
            tubo(&mut ms, &mut ts, &e, Vec3::Z, |u| 0.0205 * (u * PI * 0.80 + 0.35).sin().max(0.1).powf(0.6), 0.75, 0.05, 12);
        }
        let cs = vec![hex("#4A2A12"); ms.p.len()];
        b.draw_mat(&ms, corpo, MAT_CABELO, 0.5, &ts, &cs);
        // cabo com casca e folha com nervura
        let balanca = (t * 2.0).sin() * 0.05 + (x.estica - 1.0) * 1.6;
        let cabo = |q: Vec3| {
            let q2 = q - v3(0.10 * (q.y * 2.2).max(0.0).powi(2) - 0.004, 0.0, 0.0);
            let (d, _) = cone(q2, Vec3::ZERO, v3(0.0, 0.25, 0.0), 0.029, 0.034);
            let a = q2.z.atan2(q2.x);
            d + 0.0028 * (a * 7.0 + q.y * 14.0).sin() + 0.0030 * ruido3(v3(q.x * 40.0, q.y * 18.0, q.z * 40.0)) - 0.009 * ss(0.225, 0.26, q.y)
        };
        let mb = corpo * Mat4::from_translation(v3(0.015, 1.33, 0.0));
        let m = malhar(&cabo, v3(-0.08, -0.05, -0.08), v3(0.16, 0.32, 0.08), 0.0055);
        pinta(b, &m, mb, MAT_LISO, 0.75, |q, _| (hex("#7A4E2A").lerp(hex("#4E2F16"), 0.5 + 0.5 * ruido3(q * v3(60.0, 14.0, 60.0))).lerp(hex("#B98A55"), ss(0.268, 0.280, q.y) * 0.8), q));
        let mf = mb * Mat4::from_translation(v3(0.035, 0.155, 0.0)) * Mat4::from_rotation_z(-1.0 + balanca) * Mat4::from_rotation_y(0.35) * Mat4::from_rotation_x(0.12);
        pinta(b, &self.folha, mf, MAT_PERA, 0.35, |q, _| {
            let ax = q.x.abs();
            let ner = ss(0.80, 1.0, ((q.y - ax * 0.75) * 125.0).cos()) * ss(0.11, 0.05, ax);
            let c = hex("#4E9A2E").lerp(hex("#357A22"), 0.5 + 0.5 * ruido3(q * 14.0));
            (c.lerp(hex("#A6CF62"), (0.55 * ner).max(0.8 * (-(ax / 0.006).powi(2)).exp())), q * 0.15)
        });
        // ---------- braços de galho, luvas e lupa ----------
        for (i, s) in [1.0f32, -1.0].into_iter().enumerate() {
            let mm = &p.mao[i];
            let e = |a: Vec3| v3(a.x * s, a.y, a.z);
            let o = v3(s * 0.455, 0.60, 0.06);
            let (l1, l2) = (0.355, 0.350);
            let alvo = o + e(mm.dir).normalize() * mm.estica * (l1 + l2);
            let (co, pu) = ik(o, alvo, l1, l2, e(mm.cotovelo));
            let (mut m, mut tg) = (Mesh::default(), vec![]);
            let dentro = o - v3(s * 0.05, 0.0, 0.0);
            let esp: Vec<Vec3> = (0..=18).map(|k| {
                let u = k as f32 / 18.0;
                // curva suave passando perto do cotovelo
                let c1 = o.lerp(co, 0.92);
                let c2 = pu.lerp(co, 0.72);
                let v = 1.0 - u;
                dentro * v.powi(3) + c1 * 3.0 * v * v * u + c2 * 3.0 * v * u * u + pu * u.powi(3)
            }).collect();
            tubo(&mut m, &mut tg, &esp, Vec3::Z, |u| 0.050 - 0.014 * ss(0.0, 0.25, u), 1.0, 0.035, 14);
            let c: Vec<Vec3> = m.p.iter().map(|&q| galho * (1.0 + 0.25 * ruido3(q * 34.0))).collect();
            b.draw_mat(&m, corpo, MAT_LISO, 0.7, &tg, &c);
            let mao = monta_mao(pu, e(mm.dedos), e(mm.palma), &mm.fecha, mm.abre, s, 1.75, 1.0);
            let f = e(mm.dedos).normalize();
            let luva = |q: Vec3| {
                let mut d = mao.d(q) - 0.004;
                let al = (q - pu).dot(f);
                let rad = (q - pu - f * al).length();
                let punho = v3((rad - 0.056).max(0.0), (al.abs() - 0.012).max(0.0), 0.0).length() - 0.013;
                d = smin(d, punho, 0.018);
                d
            };
            let c = pu + f * 0.13;
            let m = malhar(&luva, c - Vec3::splat(0.25), c + Vec3::splat(0.25), if b.leve { 0.010 } else { 0.0072 });
            pinta(b, &m, corpo, MAT_MALHA, 0.7, |q, _| (hex("#ECE8E0"), q));
            if s < 0.0 {
                // cabo da lupa atravessa a mão fechada, para o lado do polegar
                let n = (e(mm.palma) - f * e(mm.palma).dot(f)).normalize();
                let eixo = f.cross(n);
                let centro = pu + f * 0.125 + n * 0.062;
                let ml = corpo * Mat4::from_translation(centro) * Mat4::from_mat3(Mat3::from_cols(eixo.cross(n), eixo, n));
                lupa(b, ml);
            }
        }
    }
}

/// lupa: y = para cima do cabo, z = para onde o vidro olha
fn lupa(b: &mut B, m: Mat4) {
    let rosa = hex("#F0406E");
    let metal = hex("#D9DCE2");
    let cabo = |p: Vec3| {
        let r = perfil(&[(-0.13, 0.026), (-0.09, 0.031), (0.02, 0.025), (0.13, 0.024)], p.y);
        let mut d = v3((v3(p.x, 0.0, p.z).length() - r).max(0.0), ((p.y - 0.0).abs() - 0.125).max(0.0), 0.0).length() - 0.006;
        d += 0.002 * (p.y * 210.0).sin() * ss(-0.09, -0.07, p.y) * ss(0.05, 0.03, p.y);
        d
    };
    let mc = malhar(&cabo, v3(-0.05, -0.15, -0.05), v3(0.05, 0.15, 0.05), 0.0055);
    pinta(b, &mc, m, MAT_LISO, 0.3, |p, _| (rosa, p));
    let anel = mesh::cylinder(0.026, 0.028, 0.045, 24);
    pinta(b, &anel, m * Mat4::from_translation(v3(0.0, 0.150, 0.0)), MAT_LISO, 0.2, |p, _| (metal, p));
    let centro = m * Mat4::from_translation(v3(0.0, 0.172 + 0.205, 0.0));
    let aro = mesh::torus(0.200, 0.024, 64, 16, TAU);
    pinta(b, &aro, centro * Mat4::from_scale(v3(1.0, 1.0, 1.25)), MAT_LISO, 0.25, |p, _| (hex("#F2EFE9"), p));
    let filete = mesh::torus(0.181, 0.0065, 64, 10, TAU);
    pinta(b, &filete, centro * Mat4::from_translation(v3(0.0, 0.0, 0.024)), MAT_LISO, 0.2, |p, _| (metal, p));
    let vidro = mesh::sphere(48, 16);
    pinta(b, &vidro, centro * Mat4::from_scale(v3(0.182, 0.182, 0.022)), MAT_VIDRO, 0.05, |p, _| (v3(0.90, 0.95, 0.96), p));
}
