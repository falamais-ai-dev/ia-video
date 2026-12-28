//! Montagem da cena: construtor com pilha de transformações, personagens fixos (Ele e Perita),
//! cenário (sala), partículas e o roteiro de 10 s (atuação + câmera).
use crate::anim::*;
use crate::mesh::{self, Mesh};
use crate::raster::{Camera, Luz, Tri};
use glam::{Mat3, Mat4, Quat, Vec3};
use std::collections::HashMap;
use std::f32::consts::PI;
use std::rc::Rc;

// ---------------------------------------------------------------- cores
pub fn hex(s: &str) -> Vec3 {
    let s = s.trim_start_matches('#');
    let v = u32::from_str_radix(s, 16).unwrap();
    let f = |c: u32| {
        let x = c as f32 / 255.0;
        if x <= 0.04045 { x / 12.92 } else { ((x + 0.055) / 1.055).powf(2.4) }
    };
    Vec3::new(f(v >> 16 & 255), f(v >> 8 & 255), f(v & 255))
}

pub fn trs(p: [f32; 3], r: [f32; 3], s: [f32; 3]) -> Mat4 {
    Mat4::from_translation(Vec3::from(p))
        * Mat4::from_rotation_x(r[0])
        * Mat4::from_rotation_y(r[1])
        * Mat4::from_rotation_z(r[2])
        * Mat4::from_scale(Vec3::from(s))
}
fn tp(p: [f32; 3]) -> Mat4 {
    Mat4::from_translation(Vec3::from(p))
}

// ---------------------------------------------------------------- construtor
pub struct B {
    pub tris: Vec<Tri>,
    st: Vec<Mat4>,
    caixas: HashMap<[u32; 4], Rc<Mesh>>,
    outras: HashMap<String, Rc<Mesh>>,
    esf: Rc<Mesh>,
    esf_peq: Rc<Mesh>,
    /// desliga a sombra projetada (chão e paredes só recebem)
    pub sem_sombra: bool,
    /// malha mais grossa e sem o que o plano não mostra (pés)
    pub leve: bool,
    parte: u32,
    /// rostos do modo anime (o índice vai em `rough` dos triângulos MAT_ROSTO)
    pub rostos: Vec<crate::anime::RostoA>,
}

impl B {
    pub fn new() -> Self {
        B {
            tris: Vec::with_capacity(120_000),
            st: vec![Mat4::IDENTITY],
            caixas: HashMap::new(),
            outras: HashMap::new(),
            esf: Rc::new(mesh::sphere(28, 18)),
            esf_peq: Rc::new(mesh::sphere(18, 12)),
            sem_sombra: false,
            leve: false,
            parte: 0,
            rostos: Vec::new(),
        }
    }
    pub fn reset(&mut self) {
        self.tris.clear();
        self.rostos.clear();
        self.parte = 0;
        self.st = vec![Mat4::IDENTITY];
    }
    fn top(&self) -> Mat4 {
        *self.st.last().unwrap()
    }
    pub fn grp(&mut self, m: Mat4, f: impl FnOnce(&mut B)) {
        let t = self.top() * m;
        self.st.push(t);
        f(self);
        self.st.pop();
    }
    pub fn draw(&mut self, m: &Mesh, local: Mat4, cor: Vec3, rough: f32, sombra: bool, emit: f32) {
        self.parte += 1;
        let parte = self.parte;
        let mm = self.top() * local;
        let nm = Mat3::from_mat4(mm).inverse().transpose();
        let ps: Vec<Vec3> = m.p.iter().map(|&p| mm.transform_point3(p)).collect();
        let ns: Vec<Vec3> = m.n.iter().map(|&n| (nm * n).normalize_or_zero()).collect();
        for t in &m.t {
            let [a, b, c] = t.map(|i| i as usize);
            let cc = match &m.c {
                Some(cs) => [cs[a], cs[b], cs[c]],
                None => [cor; 3],
            };
            self.tris.push(Tri { p: [ps[a], ps[b], ps[c]], n: [ns[a], ns[b], ns[c]], c: cc, rough, emit, sombra: sombra && !self.sem_sombra, mat: 0, loc: [Vec3::ZERO; 3], parte });
        }
    }
    /// malha com cor, aspereza e coordenada local por vértice (personagens de corpo contínuo).
    /// `gira_loc`: a coordenada local é uma direção (fio de cabelo) e acompanha a transformação.
    pub fn draw_mat(&mut self, m: &Mesh, local: Mat4, mat: u8, rough: f32, loc: &[Vec3], cor: &[Vec3]) {
        self.parte += 1;
        let parte = self.parte;
        let mm = self.top() * local;
        let m3 = Mat3::from_mat4(mm);
        let nm = m3.inverse().transpose();
        let ps: Vec<Vec3> = m.p.iter().map(|&p| mm.transform_point3(p)).collect();
        let ns: Vec<Vec3> = m.n.iter().map(|&n| (nm * n).normalize_or_zero()).collect();
        let gira = mat == crate::raster::MAT_CABELO;
        self.tris.extend(m.t.iter().map(|t| {
            let [a, b, c] = t.map(|i| i as usize);
            let l = |i: usize| if gira { m3 * loc[i] } else { loc[i] };
            Tri { p: [ps[a], ps[b], ps[c]], n: [ns[a], ns[b], ns[c]], c: [cor[a], cor[b], cor[c]], rough, emit: 0.0, sombra: true, mat, loc: [l(a), l(b), l(c)], parte }
        }));
    }
    /// caixa arredondada
    pub fn rb(&mut self, p: [f32; 3], rot: [f32; 3], s: [f32; 3], r: f32, cor: Vec3, rough: f32) {
        let k = [s[0].to_bits(), s[1].to_bits(), s[2].to_bits(), r.to_bits()];
        let m = self.caixas.entry(k).or_insert_with(|| Rc::new(mesh::rbox(s[0], s[1], s[2], r, 3))).clone();
        self.draw(&m, trs(p, rot, [1.0; 3]), cor, rough, true, 0.0);
    }
    pub fn bola(&mut self, p: [f32; 3], rot: [f32; 3], s: [f32; 3], cor: Vec3, rough: f32) {
        let m = self.esf.clone();
        self.draw(&m, trs(p, rot, s), cor, rough, true, 0.0);
    }
    pub fn bolinha(&mut self, p: [f32; 3], s: f32, cor: Vec3, emit: f32, sombra: bool) {
        let m = self.esf_peq.clone();
        self.draw(&m, trs(p, [0.0; 3], [s; 3]), cor, 0.5, sombra, emit);
    }
    /// cápsula no eixo y: raio r, comprimento l da parte reta
    pub fn capsula(&mut self, p: [f32; 3], rot: [f32; 3], r: f32, l: f32, cor: Vec3, rough: f32) {
        self.rb(p, rot, [2.0 * r, l + 2.0 * r, 2.0 * r], r * 0.999, cor, rough);
    }
    pub fn malha(&mut self, nome: &str, gera: impl FnOnce() -> Mesh, local: Mat4, cor: Vec3, rough: f32, sombra: bool, emit: f32) {
        let m = self.outras.entry(nome.to_string()).or_insert_with(|| Rc::new(gera())).clone();
        self.draw(&m, local, cor, rough, sombra, emit);
    }
}

// ================================================================ ELE (o "você")
// canais da pose
pub const Y: usize = 0;
pub const LEAN: usize = 1;
pub const YAW: usize = 2;
pub const HYAW: usize = 3;
pub const HPITCH: usize = 4;
pub const HTILT: usize = 5;
pub const AE: usize = 6;
pub const FE: usize = 7;
pub const CE: usize = 8;
pub const AD: usize = 9;
pub const FD: usize = 10;
pub const CD: usize = 11;
pub const PE: usize = 12;
pub const PD: usize = 13;
pub const SOBR: usize = 14;
pub const BOCA: usize = 15;
pub const OX: usize = 16;
pub const OY: usize = 17;
pub const SQ: usize = 18;
const NCANAIS: usize = 19;
// sobreposição: olhos primeiro, depois corpo, cabeça, braço e antebraço por último
const ATRASO_ELE: [f32; NCANAIS] = [0.0, 0.04, 0.04, 0.08, 0.08, 0.1, 0.12, 0.12, 0.2, 0.12, 0.12, 0.2, 0.06, 0.06, 0.02, 0.03, 0.0, 0.0, 0.0];

fn base_ele(t: f32, sem: f32) -> Vec<f32> {
    let mut p = vec![0.0; NCANAIS];
    // pose viva: respira, cabeça e braços nunca congelam
    p[Y] = (t * 2.4).sin() * 0.008;
    p[HTILT] = ruido(t * 0.9, sem) * 0.05;
    p[HYAW] = ruido(t * 0.7, sem + 3.0) * 0.06;
    p[HPITCH] = ruido(t * 0.6, sem + 5.0) * 0.03;
    p[AE] = 0.12 + ruido(t * 0.8, sem + 1.0) * 0.03;
    p[AD] = 0.12 + ruido(t * 0.8, sem + 2.0) * 0.03;
    p[CE] = 0.15;
    p[CD] = 0.15;
    p[OX] = ruido(t * 0.5, sem + 7.0) * 0.25;
    p[SQ] = 1.0;
    p
}

/// salto com antecipação (agacha), estica na subida, encolhe no pouso e assenta
pub fn salto(u: f32, dur: f32, alt: f32) -> (f32, f32) {
    if u <= 0.0 || u >= dur * 1.6 {
        return (0.0, 1.0);
    }
    let c = 0.16 * dur;
    let a = 0.62 * dur;
    if u < c {
        let k = u / c;
        (0.0, 1.0 - 0.14 * (k * PI / 2.0).sin())
    } else if u < c + a {
        let k = (u - c) / a;
        (4.0 * alt * k * (1.0 - k), 1.0 + 0.13 * (1.0 - 2.0 * k).abs().powf(1.5))
    } else {
        let k = ((u - c - a) / (dur * 1.6 - c - a)).min(1.0);
        (0.0, 1.0 - 0.15 * (1.0 - k).powi(2) * (k * PI * 2.2).cos())
    }
}

pub fn pose_ele(i: usize, l: f32, t: f32) -> Vec<f32> {
    let mut p = base_ele(t, 0.9);
    match i {
        0 => {} // parado
        1 => {
            // acena: braço sobe, antebraço atrasa (sobreposição) e balança em arco
            p[AD] = 2.45 + (l * 10.0).sin() * 0.22;
            p[FD] = 0.2;
            p[CD] = 0.45 + (l * 10.0 - 0.9).sin() * 0.3;
            p[HTILT] = 0.12;
            p[SOBR] = 0.35;
            p[BOCA] = 0.15;
            p[LEAN] = -0.03;
        }
        2 => {
            // ouve algo: corpo e cabeça viram para a direita da tela (o lado dele: x+)
            p[YAW] = 0.22;
            p[HYAW] = 0.5 + ruido(t, 2.0) * 0.03;
            p[OX] = 1.0;
            p[SOBR] = 0.45;
            p[HTILT] = -0.08;
            p[AE] = 0.2;
            p[AD] = 0.2;
        }
        3 => {
            // surpresa: pulinho, mãos abertas na altura do peito, sobrancelha lá em cima, boca aberta
            let (y, sq) = salto(l, 0.55, 0.2);
            p[Y] = y;
            p[SQ] = sq;
            p[LEAN] = -0.1;
            p[YAW] = 0.3;
            p[HYAW] = 0.35;
            p[OX] = 0.8;
            p[AE] = 0.8;
            p[FE] = 0.65;
            p[CE] = 1.9;
            p[AD] = 0.8;
            p[FD] = 0.65;
            p[CD] = 1.9;
            p[SOBR] = 1.0;
            p[BOCA] = 1.0;
            p[HPITCH] = -0.1;
        }
        4 => {
            // pensa: mão no queixo, olha para cima de lado
            p[AD] = 0.1;
            p[FD] = 0.75;
            p[CD] = 2.75;
            p[AE] = 0.25;
            p[FE] = 0.4;
            p[CE] = 1.3;
            p[HTILT] = 0.18 + (l * 1.7).sin() * 0.04;
            p[HPITCH] = -0.14;
            p[YAW] = 0.35;
            p[HYAW] = 0.2;
            p[OY] = 1.0;
            p[OX] = 0.7;
            p[SOBR] = 0.5;
            p[BOCA] = 0.25;
        }
        5 => {
            // comemora: braços para cima, pulinhos
            let per = 0.5;
            let (y, sq) = salto(l.rem_euclid(per), per / 1.6, 0.2);
            p[Y] = y;
            p[SQ] = sq;
            p[AE] = 2.7 + (l * 12.0).sin() * 0.12;
            p[CE] = 0.25 + (l * 12.0 - 0.8).sin() * 0.15;
            p[AD] = 2.7 - (l * 12.0).sin() * 0.12;
            p[CD] = 0.25 - (l * 12.0 - 0.8).sin() * 0.15;
            p[PE] = -0.2 * (y / 0.2);
            p[PD] = -0.2 * (y / 0.2);
            p[SOBR] = 0.6;
            p[BOCA] = 0.75;
            p[YAW] = 0.15;
            p[HPITCH] = -0.08;
        }
        _ => {}
    }
    p
}

pub struct VisualEle {
    pele: Vec3,
    nariz: Vec3,
    cabelo: Vec3,
    iris: Vec3,
    bochecha: Vec3,
    labio: Vec3,
    camiseta: Vec3,
    barra_manga: Vec3,
    gola: Vec3,
    calca: Vec3,
    barra_calca: Vec3,
    cinto: Vec3,
    tenis: Vec3,
    tenis_det: Vec3,
    sola: Vec3,
}
pub fn visual_ele() -> VisualEle {
    // Sebastião criança (regra 27): sem barba, olhos azuis, cabelo castanho-escuro curto, camiseta cinza lisa
    VisualEle {
        pele: hex("#F0BE98"),
        nariz: hex("#E3A882"),
        cabelo: hex("#3A2618"),
        iris: hex("#2F86E8"),
        bochecha: hex("#F2A89F"),
        labio: hex("#7A2E22"),
        camiseta: hex("#A9AEB6"),
        barra_manga: hex("#959BA4"),
        gola: hex("#8E949D"),
        calca: hex("#3E72C4"),
        barra_calca: hex("#5A8BD6"),
        cinto: hex("#5B3A22"),
        tenis: hex("#F6F6FA"),
        tenis_det: hex("#FF4F7B"),
        sola: hex("#E2E4EA"),
    }
}

/// braço nunca atravessa o tronco: abre o ombro até a mão e o cotovelo saírem da caixa do peito
fn libera_braco(lado: f32, mut a: f32, fw: f32, c: f32) -> f32 {
    for _ in 0..20 {
        let br = trs([lado * 0.5, 1.4, 0.0], [-fw, 0.0, lado * a], [1.0; 3]);
        let an = br * trs([0.0, -0.34, 0.0], [-c, 0.0, 0.0], [1.0; 3]);
        let pts = [br.transform_point3(Vec3::new(0.0, -0.2, 0.0)), an.transform_point3(Vec3::new(0.0, -0.06, 0.0)), an.transform_point3(Vec3::new(0.0, -0.18, 0.0)), an.transform_point3(Vec3::new(0.0, -0.32, 0.0))];
        if !pts.iter().any(|v| v.x.abs() < 0.42 && v.y > 0.84 && v.y < 1.48 && v.z.abs() < 0.26) {
            break;
        }
        a += 0.04;
    }
    a
}

fn braco(b: &mut B, v: &VisualEle, lado: f32, a0: f32, fw: f32, c: f32) {
    let a = libera_braco(lado, a0, fw, c);
    let pele = v.pele;
    b.grp(trs([lado * 0.5, 1.4, 0.0], [-fw, 0.0, lado * a], [1.0; 3]), |b| {
        b.rb([0.0, -0.1, 0.0], [0.0; 3], [0.28, 0.26, 0.3], 0.1, v.camiseta, 0.7);
        b.rb([0.0, -0.215, 0.0], [0.0; 3], [0.29, 0.05, 0.31], 0.025, v.barra_manga, 0.7);
        b.rb([0.0, -0.29, 0.0], [0.0; 3], [0.21, 0.14, 0.22], 0.08, pele, 0.55);
        b.grp(trs([0.0, -0.34, 0.0], [-c, 0.0, 0.0], [1.0; 3]), |b| {
            b.rb([0.0, -0.12, 0.0], [0.0; 3], [0.2, 0.26, 0.21], 0.08, pele, 0.55);
            b.rb([0.0, -0.32, 0.0], [0.0; 3], [0.17, 0.18, 0.13], 0.06, pele, 0.55);
            b.capsula([-lado * 0.08, -0.28, 0.06], [0.4, 0.0, lado * 0.5], 0.035, 0.06, pele, 0.55);
        });
    });
}

fn perna(b: &mut B, v: &VisualEle, lado: f32, r: f32) {
    b.grp(trs([lado * 0.17, 0.8, 0.0], [r, 0.0, 0.0], [1.0; 3]), |b| {
        b.rb([0.0, -0.2, 0.0], [0.0; 3], [0.31, 0.4, 0.33], 0.09, v.calca, 0.75);
        b.rb([0.0, -0.53, 0.0], [0.0; 3], [0.29, 0.3, 0.31], 0.09, v.calca, 0.75);
        b.rb([0.0, -0.64, 0.0], [0.0; 3], [0.31, 0.06, 0.33], 0.03, v.barra_calca, 0.75);
        b.rb([0.0, -0.72, 0.05], [0.0; 3], [0.3, 0.13, 0.44], 0.06, v.tenis, 0.45);
        b.rb([0.0, -0.7, 0.2], [0.0; 3], [0.24, 0.07, 0.12], 0.035, v.tenis_det, 0.45);
        b.rb([0.0, -0.785, 0.05], [0.0; 3], [0.32, 0.04, 0.46], 0.02, v.sola, 0.6);
    });
}

fn cabeca(b: &mut B, v: &VisualEle, p: &[f32], pisca: f32) {
    let (ox, oy) = (p[OX] * 0.022, p[OY] * 0.02);
    let zf = 0.3;
    let escuro = hex("#1A1210");
    b.grp(trs([0.0, 1.55, 0.0], [p[HPITCH], p[HYAW], p[HTILT]], [1.0; 3]), |b| {
        b.grp(tp([0.0, 0.32, 0.0]), |b| {
            b.rb([0.0; 3], [0.0; 3], [0.64, 0.62, 0.6], 0.15, v.pele, 0.55);
            for s in [-1.0f32, 1.0] {
                b.rb([s * 0.32, -0.02, 0.0], [0.0; 3], [0.07, 0.14, 0.1], 0.03, v.pele, 0.55);
            }
            // cabelo curto esculpido com topete
            let m = v.cabelo;
            b.rb([0.0, 0.27, -0.03], [0.0; 3], [0.7, 0.18, 0.66], 0.09, m, 0.45);
            b.rb([0.0, 0.08, -0.29], [0.0; 3], [0.68, 0.42, 0.14], 0.07, m, 0.45);
            for s in [-1.0f32, 1.0] {
                b.rb([s * 0.325, 0.17, -0.12], [0.0; 3], [0.05, 0.2, 0.36], 0.02, m, 0.45);
            }
            b.rb([0.0, 0.31, 0.22], [-0.38, 0.0, 0.0], [0.68, 0.13, 0.26], 0.06, m, 0.45);
            b.rb([0.09, 0.39, 0.1], [-0.25, 0.0, -0.18], [0.36, 0.12, 0.34], 0.06, m, 0.45);
            b.rb([-0.19, 0.2, 0.3], [-0.2, 0.0, 0.35], [0.22, 0.1, 0.1], 0.045, m, 0.45);
            // olhos: branco, íris, pupila e 2 brilhos; piscam fechando no meio
            for s in [-1.0f32, 1.0] {
                b.grp(trs([s * 0.125 + ox * 0.3, 0.035, zf], [0.0, s * 0.12, 0.0], [1.0, pisca, 1.0]), |b| {
                    b.bola([0.0; 3], [0.0; 3], [0.072, 0.09, 0.03], hex("#FFFFFF"), 0.35);
                    b.bola([ox, -0.008 + oy, 0.016], [0.0; 3], [0.05, 0.062, 0.02], v.iris, 0.3);
                    b.bola([ox, -0.008 + oy, 0.028], [0.0; 3], [0.026, 0.032, 0.012], escuro, 0.3);
                    b.bola([0.016 + ox, 0.02 + oy, 0.036], [0.0; 3], [0.012, 0.012, 0.006], hex("#FFFFFF"), 0.2);
                    b.bola([-0.014 + ox, -0.03 + oy, 0.034], [0.0; 3], [0.006, 0.006, 0.004], hex("#FFFFFF"), 0.2);
                });
            }
            for s in [-1.0f32, 1.0] {
                b.rb([s * 0.125, 0.155 + p[SOBR] * 0.035, zf + 0.005], [0.0, 0.0, s * (0.06 - p[SOBR] * 0.16)], [0.12, 0.032, 0.02], 0.012, v.cabelo, 0.5);
            }
            b.bola([0.0, -0.05, zf + 0.01], [0.0; 3], [0.04, 0.032, 0.03], v.nariz, 0.55);
            if p[BOCA] > 0.5 {
                b.grp(tp([0.0, -0.15, zf + 0.002]), |b| {
                    b.bola([0.0; 3], [0.0; 3], [0.055, 0.06 * p[BOCA], 0.015], hex("#5A1A16"), 0.4);
                    b.bola([0.0, -0.025 * p[BOCA], 0.008], [0.0; 3], [0.032, 0.02, 0.01], hex("#F07A86"), 0.4);
                });
            } else {
                let rr = 0.075 - p[BOCA] * 0.035;
                b.malha(&format!("sorriso{:.3}", rr), || mesh::torus(rr, 0.014, 18, 8, PI), trs([0.0, -0.12, zf + 0.004], [0.0, 0.0, PI], [1.0; 3]), v.labio, 0.4, false, 0.0);
            }
            for s in [-1.0f32, 1.0] {
                b.bola([s * 0.205, -0.075, zf - 0.012], [0.0; 3], [0.05, 0.028, 0.012], v.bochecha, 0.7);
            }
        });
    });
}

pub fn ele(b: &mut B, pos: Vec3, rot_y: f32, p: &[f32], pisca: f32) {
    let v = visual_ele();
    let k = p[SQ];
    let sx = 1.0 / k.sqrt();
    b.grp(trs(pos.into(), [0.0, rot_y + p[YAW], 0.0], [1.0; 3]), |b| {
        b.grp(trs([0.0, p[Y], 0.0], [0.0; 3], [sx, k, sx]), |b| {
            perna(b, &v, 1.0, p[PE]);
            perna(b, &v, -1.0, p[PD]);
            b.grp(trs([0.0, 0.8, 0.0], [p[LEAN], 0.0, 0.0], [1.0; 3]), |b| {
                b.grp(tp([0.0, -0.8, 0.0]), |b| {
                    b.rb([0.0, 0.88, 0.0], [0.0; 3], [0.66, 0.2, 0.36], 0.07, v.calca, 0.75);
                    b.rb([0.0, 0.975, 0.0], [0.0; 3], [0.68, 0.06, 0.38], 0.025, v.cinto, 0.5);
                    b.rb([0.0, 0.975, 0.19], [0.0; 3], [0.09, 0.055, 0.02], 0.01, hex("#E8C04A"), 0.3);
                    b.rb([0.0, 1.2, 0.0], [0.0; 3], [0.76, 0.56, 0.4], 0.13, v.camiseta, 0.7);
                    b.malha("gola", || mesh::torus(0.12, 0.035, 24, 10, 2.0 * PI), trs([0.0, 1.46, 0.0], [PI / 2.0, 0.0, 0.0], [1.0; 3]), v.gola, 0.7, true, 0.0);
                    b.malha("pescoco", || mesh::cylinder(0.1, 0.11, 0.12, 16), tp([0.0, 1.5, 0.0]), v.pele, 0.55, true, 0.0);
                    braco(b, &v, 1.0, p[AE], p[FE], p[CE]);
                    braco(b, &v, -1.0, p[AD], p[FD], p[CD]);
                    cabeca(b, &v, p, pisca);
                });
            });
        });
    });
}

// ================================================================ PERITA (a pera do logo, com lupa)
pub const PY: usize = 0;
pub const PSQ: usize = 1;
pub const PTILT: usize = 2;
pub const PYAW: usize = 3;
pub const MEX: usize = 4; // mE x,y,z = 4,5,6
pub const MDX: usize = 7; // mD x,y,z = 7,8,9
pub const PPE: usize = 10;
pub const PPD: usize = 11;
pub const PSOBR: usize = 12;
pub const PBOCA: usize = 13;
pub const POX: usize = 14;
pub const POY: usize = 15;
pub const LUPA: usize = 16;
pub const LUPAINC: usize = 17;
const NP: usize = 18;
const ATRASO_PERA: [f32; NP] = [0.0, 0.0, 0.05, 0.04, 0.12, 0.12, 0.12, 0.14, 0.14, 0.14, 0.06, 0.06, 0.02, 0.03, 0.0, 0.0, 0.1, 0.16];

fn base_pera(t: f32) -> Vec<f32> {
    let mut p = vec![0.0; NP];
    p[PSQ] = 1.0 + (t * 3.2).sin() * 0.012;
    p[PTILT] = (t * 1.1).sin() * 0.04;
    p[MEX..MEX + 3].copy_from_slice(&[0.8, 0.2 + (t * 3.0).sin() * 0.02, 0.15]);
    p[MDX..MDX + 3].copy_from_slice(&[-0.8, 0.22 + (t * 3.0 + 1.0).sin() * 0.02, 0.15]);
    p[POX] = ruido(t * 0.6, 4.0) * 0.3;
    p
}

pub fn pose_pera(i: usize, l: f32, t: f32) -> Vec<f32> {
    let mut p = base_pera(t);
    match i {
        0 => {}
        1 => {
            // entrando aos pulos: braços para cima, boca aberta de animação
            p[MEX..MEX + 3].copy_from_slice(&[0.78, 1.05 + (l * 9.0).sin() * 0.08, 0.1]);
            p[MDX..MDX + 3].copy_from_slice(&[-0.78, 0.95 - (l * 9.0).sin() * 0.08, 0.1]);
            p[LUPAINC] = 0.3;
            p[PBOCA] = 0.7;
            p[PSOBR] = 0.6;
        }
        2 => {
            // "Pera aí!": mão levantada para a frente, testa franzida
            p[MEX..MEX + 3].copy_from_slice(&[0.62, 0.95, 0.5]);
            p[PSOBR] = -0.75;
            p[PBOCA] = 0.35;
            p[PTILT] = -0.07;
            p[POX] = -0.6;
        }
        3 => {
            // lupa na frente do olho: o olho fica enorme atrás do vidro
            p[MDX..MDX + 3].copy_from_slice(&[-0.2, 0.3, 0.75]);
            p[LUPA] = smooth(l / 0.35);
            p[PTILT] = 0.05;
            p[PYAW] = (l * 2.2).sin() * 0.14;
            p[PSOBR] = 0.45;
            p[POX] = (l * 2.2).sin() * 0.5;
            p[MEX..MEX + 3].copy_from_slice(&[0.75, 0.35, 0.3]);
        }
        4 => {
            // comemora: pulos com braços para cima
            let per = 0.5;
            let (y, sq) = salto((l + 0.12).rem_euclid(per), per / 1.6, 0.32);
            p[PY] = y;
            p[PSQ] = sq;
            p[MEX..MEX + 3].copy_from_slice(&[0.75, 1.15 + (l * 12.0).sin() * 0.06, 0.1]);
            p[MDX..MDX + 3].copy_from_slice(&[-0.75, 1.05 - (l * 12.0).sin() * 0.06, 0.1]);
            p[LUPAINC] = 0.2;
            p[PBOCA] = 0.7;
            p[PSOBR] = 0.6;
            p[PPE] = -0.4 * y / 0.32;
            p[PPD] = 0.4 * y / 0.32;
        }
        _ => {}
    }
    p
}

fn perfil_pera() -> Vec<(f32, f32)> {
    let pts = [(0.0, 0.0), (0.3, 0.02), (0.47, 0.13), (0.56, 0.32), (0.56, 0.5), (0.5, 0.68), (0.39, 0.84), (0.3, 0.98), (0.26, 1.1), (0.21, 1.22), (0.12, 1.31), (0.0, 1.34)];
    mesh::spline(&pts, 48)
}

pub fn perita(b: &mut B, t: f32, pos: Vec3, rot_y: f32, escala: f32, p: &[f32], pisca: f32) {
    let contorno = hex("#2B1A00");
    let rosa = hex("#FF4F7B");
    let branco = hex("#FFFFFF");
    let sx = 1.0 / p[PSQ].sqrt();
    let olho_grande = 1.0 + p[LUPA] * 0.7;
    b.grp(trs(pos.into(), [0.0, rot_y + p[PYAW], 0.0], [escala; 3]), |b| {
        b.grp(tp([0.0, p[PY] + 0.16, 0.0]), |b| {
            for s in [-1.0f32, 1.0] {
                let r = if s > 0.0 { p[PPE] } else { p[PPD] };
                b.grp(trs([s * 0.17, 0.06, 0.0], [r, 0.0, 0.0], [1.0; 3]), |b| {
                    b.capsula([0.0, -0.02, 0.0], [0.0; 3], 0.045, 0.1, contorno, 0.5);
                    b.rb([0.0, -0.12, 0.05], [0.0; 3], [0.17, 0.09, 0.26], 0.045, rosa, 0.45);
                    b.rb([0.0, -0.16, 0.05], [0.0; 3], [0.18, 0.03, 0.27], 0.012, branco, 0.5);
                });
            }
            b.grp(trs([0.0; 3], [0.0, 0.0, p[PTILT]], [sx, p[PSQ], sx]), |b| {
                let (a, bb, c) = (hex("#FFE45C"), hex("#FFC21A"), hex("#F08A00"));
                b.malha(
                    "pera",
                    || {
                        mesh::lathe(&perfil_pera(), 56, |y| {
                            let k = (0.75 * (1.0 - y) - 0.05).clamp(0.0, 1.0);
                            if k > 0.5 { bb.lerp(c, (k - 0.5) * 2.0 * 0.9) } else { bb.lerp(a, (0.5 - k) * 2.0 * 0.7) }
                        })
                    },
                    Mat4::IDENTITY,
                    bb,
                    0.45,
                    true,
                    0.0,
                );
                b.malha("cabo", || mesh::cylinder(0.035, 0.045, 0.24, 12), trs([0.02, 1.44, 0.0], [0.0, 0.0, -0.25], [1.0; 3]), hex("#6B3E12"), 0.6, true, 0.0);
                // folha balança com atraso (ação secundária)
                b.grp(trs([0.1, 1.5, 0.0], [0.2, 0.0, -0.9 + (t * 2.0).sin() * 0.08 + p[PSQ].ln() * 1.5], [1.0; 3]), |b| {
                    b.bola([0.0, 0.15, 0.0], [0.0; 3], [0.1, 0.18, 0.03], hex("#4CC24A"), 0.3);
                });
                for s in [-1.0f32, 1.0] {
                    let g = if s < 0.0 { olho_grande } else { 1.0 };
                    b.grp(trs([s * 0.16, 0.76, 0.4], [-0.1, s * 0.3, 0.0], [g, g * pisca, g]), |b| {
                        b.bola([0.0; 3], [0.0; 3], [0.11, 0.135, 0.05], branco, 0.35);
                        b.bola([p[POX] * 0.03, -0.015 + p[POY] * 0.03, 0.035], [0.0; 3], [0.06, 0.072, 0.025], hex("#1A1210"), 0.3);
                        b.bola([0.022 + p[POX] * 0.03, 0.018 + p[POY] * 0.03, 0.055], [0.0; 3], [0.018, 0.018, 0.008], branco, 0.2);
                    });
                }
                for s in [-1.0f32, 1.0] {
                    b.rb([s * 0.16, 0.94 + p[PSOBR] * 0.04, 0.39], [0.0, s * 0.3, s * (0.1 - p[PSOBR] * 0.15)], [0.13, 0.03, 0.025], 0.012, contorno, 0.5);
                }
                for s in [-1.0f32, 1.0] {
                    b.bola([s * 0.3, 0.58, 0.44], [0.0, s * 0.6, 0.0], [0.07, 0.04, 0.015], hex("#FF9DB0"), 0.7);
                }
                if p[PBOCA] > 0.5 {
                    b.bola([0.0, 0.54, 0.5], [0.0; 3], [0.06, 0.075 * p[PBOCA], 0.025], hex("#5A1A16"), 0.4);
                } else {
                    let rr = 0.085 - p[PBOCA] * 0.04;
                    b.malha(&format!("sorrisoP{:.3}", rr), || mesh::torus(rr, 0.018, 18, 8, PI), trs([0.0, 0.58, 0.5], [0.0, 0.0, PI], [1.0; 3]), contorno, 0.4, false, 0.0);
                }
                for (lado, idx) in [(1.0f32, MEX), (-1.0, MDX)] {
                    let s = Vec3::new(lado * 0.5, 0.5, 0.08);
                    let h = Vec3::new(p[idx], p[idx + 1], p[idx + 2]);
                    let d = h - s;
                    let len = d.length().max(0.05);
                    let q = Quat::from_rotation_arc(Vec3::Y, d / len);
                    let meio = (s + h) * 0.5;
                    b.grp(Mat4::from_rotation_translation(q, meio), |b| {
                        b.capsula([0.0; 3], [0.0; 3], 0.055, (len - 0.1).max(0.01), contorno, 0.4);
                    });
                    b.grp(tp(h.into()), |b| {
                        b.bola([0.0; 3], [0.0; 3], [0.1, 0.1, 0.1], branco, 0.3);
                        b.bola([-lado * 0.07, 0.04, 0.04], [0.0; 3], [0.04, 0.05, 0.04], branco, 0.3);
                        if lado < 0.0 {
                            b.grp(trs([0.0; 3], [0.0, 0.0, p[LUPAINC]], [1.0; 3]), |b| {
                                b.capsula([0.0, 0.12, 0.02], [0.0; 3], 0.045, 0.16, rosa, 0.3);
                                b.malha("aro", || mesh::torus(0.2, 0.045, 36, 12, 2.0 * PI), tp([0.0, 0.42, 0.04]), branco, 0.35, true, 0.0);
                            });
                        }
                    });
                }
            });
        });
    });
}

// ================================================================ CENÁRIO
fn rnd(i: u32, k: u32) -> f32 {
    let mut x = i.wrapping_mul(747796405).wrapping_add(k.wrapping_mul(2891336453)).wrapping_add(12345);
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846ca68b);
    x ^= x >> 16;
    (x & 0xFFFFFF) as f32 / 16777215.0
}

pub fn sala(b: &mut B, t: f32) {
    b.sem_sombra = true;
    // chão de tábuas (madeira clara quente), cada tábua com um tom
    for i in 0..18 {
        let x = -6.0 + i as f32 * 0.7 + 0.35;
        let tom = hex("#E2A66E").lerp(hex("#C98A55"), rnd(i, 1) * 0.8);
        b.rb([x, -0.1, 0.8], [0.0; 3], [0.68, 0.2, 7.6], 0.03, tom, 0.55);
    }
    // parede do fundo: coral com rodapé alto turquesa e friso branco
    b.rb([0.0, 3.0, -2.75], [0.0; 3], [12.6, 6.4, 0.3], 0.02, hex("#FF9466"), 0.85);
    b.rb([0.0, 0.5, -2.55], [0.0; 3], [12.6, 1.0, 0.1], 0.02, hex("#17B3A3"), 0.6);
    b.rb([0.0, 1.03, -2.52], [0.0; 3], [12.6, 0.08, 0.14], 0.03, hex("#FFF6EA"), 0.4);
    b.rb([0.0, 0.05, -2.48], [0.0; 3], [12.6, 0.1, 0.1], 0.03, hex("#FFF6EA"), 0.4);
    // parede da direita (amarelo manteiga) com janela
    b.rb([3.35, 3.0, 0.8], [0.0; 3], [0.3, 6.4, 7.4], 0.02, hex("#FFCF5A"), 0.85);
    b.rb([3.17, 0.5, 0.8], [0.0; 3], [0.1, 1.0, 7.4], 0.02, hex("#17B3A3"), 0.6);
    b.rb([3.14, 1.03, 0.8], [0.0; 3], [0.14, 0.08, 7.4], 0.03, hex("#FFF6EA"), 0.4);
    // janela: moldura branca, vidro de céu claro (brilha um pouco)
    b.rb([3.17, 2.35, 1.2], [0.0; 3], [0.12, 1.7, 1.5], 0.05, hex("#FFFFFF"), 0.4);
    b.draw(&mesh::rbox(0.05, 1.5, 1.3, 0.01, 1), trs([3.11, 2.35, 1.2], [0.0; 3], [1.0; 3]), hex("#9ED8FF"), 0.15, false, 0.55);
    b.rb([3.08, 2.35, 1.2], [0.0; 3], [0.06, 1.5, 0.06], 0.02, hex("#FFFFFF"), 0.4);
    b.rb([3.08, 2.35, 1.2], [0.0; 3], [0.06, 0.06, 1.3], 0.02, hex("#FFFFFF"), 0.4);
    b.sem_sombra = false;
    // quadro na parede: moldura dourada, céu e sol desenhados (sem texto)
    b.grp(tp([-1.35, 2.55, -2.58]), |b| {
        b.rb([0.0; 3], [0.0; 3], [1.05, 0.8, 0.08], 0.04, hex("#E8B53A"), 0.3);
        b.rb([0.0, 0.0, 0.03], [0.0; 3], [0.88, 0.63, 0.04], 0.01, hex("#7FD0FF"), 0.7);
        b.rb([0.0, -0.22, 0.05], [0.0; 3], [0.88, 0.2, 0.04], 0.01, hex("#5CC46A"), 0.7);
        b.bola([0.22, 0.12, 0.055], [0.0; 3], [0.1, 0.1, 0.02], hex("#FFE15C"), 0.5);
    });
    // prateleira com livros coloridos
    b.rb([1.15, 2.05, -2.42], [0.0; 3], [1.6, 0.07, 0.36], 0.02, hex("#FFF6EA"), 0.5);
    let mut x = 0.45;
    for i in 0..9u32 {
        let w = 0.09 + rnd(i, 3) * 0.07;
        let hh = 0.3 + rnd(i, 4) * 0.16;
        let cores = ["#3B6FE0", "#E94F64", "#2EB872", "#FFB020", "#8D5CF6", "#17B3A3", "#FF7A45"];
        let inc = if i == 7 { -0.32 } else { 0.0 };
        b.rb([x + w / 2.0, 2.085 + hh / 2.0, -2.42], [0.0, 0.0, inc], [w, hh, 0.26], 0.015, hex(cores[(i as usize * 3 + 1) % 7]), 0.6);
        x += w + 0.012;
    }
    // vaso de planta no canto, folhas balançando (camada de ambiente)
    b.grp(tp([-2.25, 0.0, -1.85]), |b| {
        b.malha("vaso", || mesh::cylinder(0.34, 0.26, 0.62, 28), tp([0.0, 0.31, 0.0]), hex("#D9693A"), 0.7, true, 0.0);
        b.malha("borda", || mesh::torus(0.34, 0.045, 28, 8, 2.0 * PI), trs([0.0, 0.62, 0.0], [PI / 2.0, 0.0, 0.0], [1.0; 3]), hex("#E57A4A"), 0.6, true, 0.0);
        for i in 0..9u32 {
            let ang = i as f32 / 9.0 * 2.0 * PI + rnd(i, 5);
            let incl = 0.5 + rnd(i, 6) * 0.45 + (t * 1.3 + i as f32).sin() * 0.04;
            let comp = 0.55 + rnd(i, 7) * 0.35;
            b.grp(trs([0.0, 0.62, 0.0], [0.0, ang, 0.0], [1.0; 3]), |b| {
                b.grp(trs([0.0; 3], [incl, 0.0, 0.0], [1.0; 3]), |b| {
                    b.bola([0.0, comp * 0.55, 0.0], [0.0; 3], [0.13, comp * 0.55, 0.035], hex("#3DBE57").lerp(hex("#1E8F45"), rnd(i, 8)), 0.45);
                });
            });
        }
    });
    // tapete redondo
    b.malha("tapete", || mesh::cylinder(1.7, 1.7, 0.03, 64), trs([0.25, 0.015, 0.3], [0.0; 3], [1.0, 1.0, 0.8]), hex("#9C7BFF"), 0.9, false, 0.0);
    b.malha("tapete2", || mesh::cylinder(1.35, 1.35, 0.034, 64), trs([0.25, 0.016, 0.3], [0.0; 3], [1.0, 1.0, 0.8]), hex("#B9A2FF"), 0.9, false, 0.0);
    // poeira dourada flutuando na luz (camada de ambiente, muito lenta: nada pisca)
    for i in 0..26u32 {
        let x = -2.2 + rnd(i, 10) * 5.0 + (t * 0.13 + i as f32).sin() * 0.12;
        let y = 0.6 + (rnd(i, 11) * 3.0 + t * 0.06).rem_euclid(3.0);
        let z = -2.0 + rnd(i, 12) * 3.5;
        b.bolinha([x, y, z], 0.012 + rnd(i, 13) * 0.01, hex("#FFF1C2"), 0.9, false);
    }
}

/// nuvem de poeira no pouso: bolinhas que crescem, sobem um pouco e somem encolhendo
pub fn poeira(b: &mut B, t: f32, t0: f32, centro: Vec3) {
    let u = t - t0;
    if !(0.0..0.7).contains(&u) {
        return;
    }
    let k = u / 0.7;
    for i in 0..9u32 {
        let a = i as f32 / 9.0 * 2.0 * PI + rnd(i, 20);
        let r = 0.15 + ease_out_cubic(k) * (0.45 + rnd(i, 21) * 0.2);
        let s = (0.07 + rnd(i, 22) * 0.04) * (1.0 - k).powf(0.7) * smooth(k * 6.0);
        b.bolinha([centro.x + a.cos() * r, 0.06 + k * 0.18, centro.z + a.sin() * r * 0.6], s.max(0.001), hex("#FFF4DE"), 0.2, false);
    }
}

/// confete: explode do meio, cai girando com arrasto
pub fn confete(b: &mut B, t: f32, t0: f32, centro: Vec3) {
    let u = t - t0;
    if u < 0.0 {
        return;
    }
    let cores = ["#FF4F7B", "#FFC21A", "#3B6FE0", "#2EB872", "#8D5CF6", "#17B3A3", "#FF7A45"];
    for i in 0..90u32 {
        let atraso = rnd(i, 30) * 0.15;
        let uu = (u - atraso).max(0.0);
        if uu <= 0.0 {
            continue;
        }
        let ang = rnd(i, 31) * 2.0 * PI;
        let vel = Vec3::new(ang.cos() * (0.8 + rnd(i, 32) * 1.6), 3.2 + rnd(i, 33) * 2.2, ang.sin() * (0.5 + rnd(i, 34) * 1.0));
        // arrasto forte: velocidade terminal baixa (cai flutuando)
        let drag = 2.2;
        let e = (1.0 - (-drag * uu).exp()) / drag;
        let vt = 0.9;
        let mut p = centro + Vec3::new(vel.x * e, vel.y * e - vt * (uu - e), vel.z * e);
        p.x += (uu * 3.0 + i as f32).sin() * 0.08;
        if p.y < 0.02 {
            p.y = 0.02;
        }
        let rot = [uu * (4.0 + rnd(i, 35) * 6.0), uu * 3.0 + i as f32, uu * (5.0 + rnd(i, 36) * 4.0)];
        b.rb(p.into(), rot, [0.07, 0.11, 0.012], 0.004, hex(cores[i as usize % 7]), 0.4);
    }
}

// ================================================================ ROTEIRO (10 s)
pub const DURACAO: f32 = 10.0;

const AGENDA_ELE: [(f32, usize); 6] = [(0.0, 0), (0.45, 1), (2.6, 2), (4.8, 3), (6.62, 4), (8.42, 5)];
const AGENDA_PERA: [(f32, usize); 5] = [(0.0, 1), (4.45, 2), (6.62, 3), (8.3, 4), (100.0, 0)];
const POS_ELE: Vec3 = Vec3::new(-0.5, 0.0, 0.0);
const ESC_PERA: f32 = 0.82;
// pulos de entrada da Perita: início de cada pulo, duração, x de destino
const PULOS: [(f32, f32, f32); 3] = [(2.75, 0.55, 2.2), (3.3, 0.55, 1.45), (3.85, 0.55, 0.75)];
const X0_PERA: f32 = 2.85;

fn ultimo(agenda: &[(f32, usize)], t: f32) -> (f32, usize) {
    let mut r = agenda[0];
    for &a in agenda {
        if t >= a.0 {
            r = a;
        }
    }
    r
}

pub fn pose_ele_em(t: f32) -> Vec<f32> {
    let mut p = atuar(&AGENDA_ELE, pose_ele, &ATRASO_ELE, 0.42, t);
    // salto e estica-encolhe vêm direto da pose atual (não misturam)
    let (t0, i) = ultimo(&AGENDA_ELE, t);
    let cru = pose_ele(i, t - t0, t);
    if i == 3 || i == 5 {
        p[Y] = cru[Y];
    }
    p[SQ] = cru[SQ];
    p
}

/// posição, rotação, e ajustes da Perita (pulos de entrada em arco, com estica-encolhe e inclinação)
pub fn perita_em(t: f32) -> (Vec3, f32, Vec<f32>) {
    let mut p = atuar(&AGENDA_PERA, pose_pera, &ATRASO_PERA, 0.4, t);
    let (t0, i) = ultimo(&AGENDA_PERA, t);
    if i == 4 {
        let cru = pose_pera(4, t - t0, t);
        p[PY] = cru[PY];
        p[PSQ] = cru[PSQ];
    }
    let mut x = X0_PERA;
    let mut tilt = 0.0;
    let mut y = 0.0;
    let mut sq = 1.0;
    let mut xa = X0_PERA;
    for &(ts, dur, xd) in &PULOS {
        let u = t - ts;
        if u >= 0.0 {
            let (yy, ss) = salto(u, dur, 0.55);
            // x segue o arco só na fase do ar (balística: x linear no tempo do ar)
            let c = 0.16 * dur;
            let a = 0.62 * dur;
            let k = ((u - c) / a).clamp(0.0, 1.0);
            x = lerp(xa, xd, k);
            if u < dur * 1.6 {
                y = yy;
                sq = ss;
                // inclina para a frente no ar (para -x = tilt positivo), volta no pouso
                tilt = 0.2 * (k * PI).sin() + if u < c { -0.08 * (u / c) } else { 0.0 };
            }
        }
        xa = xd;
    }
    // vira para o lado do movimento nos pulos e depois para a câmera/Ele
    let gira = smooth((t - 4.25) / 0.35);
    // na lupa ela vira para a câmera baixa (encara o espectador com o olho gigante)
    let yaw = lerp(-0.85, -0.38, gira) + smooth((t - 6.55) / 0.35) * 0.55 - smooth((t - 8.3) / 0.4) * 0.55;
    p[PY] += y;
    p[PSQ] *= sq;
    p[PTILT] += tilt;
    // a última pose (comemora) vira mais para a câmera
    let vira_cam = smooth((t - 8.3) / 0.4) * 0.25;
    (Vec3::new(x, 0.0, 0.35), yaw + vira_cam, p)
}

/// câmera: 5 planos com novos ângulos (contra-plongée, chicote, soco de zoom, sobre o ombro, grua)
pub fn camera_em(t: f32) -> Camera {
    struct Plano {
        t0: f32,
        t1: f32,
        pos0: Vec3,
        pos1: Vec3,
        alvo0: Vec3,
        alvo1: Vec3,
        fov0: f32,
        fov1: f32,
        roll: f32,
    }
    let pera = perita_em(t).0;
    let planos = [
        // 1. contra-plongée 3/4, empurrão lento em Ele acenando
        Plano { t0: 0.0, t1: 2.62, pos0: Vec3::new(-1.9, 0.75, 4.9), pos1: Vec3::new(-1.55, 0.95, 4.1), alvo0: Vec3::new(-0.75, 1.5, 0.0), alvo1: Vec3::new(-0.7, 1.65, 0.0), fov0: 42.0, fov1: 39.0, roll: 0.025 },
        // 2. chicote para a direita e segue a Perita pulando (câmera baixa, na altura dela)
        Plano { t0: 2.62, t1: 4.72, pos0: Vec3::new(0.3, 0.85, 4.4), pos1: Vec3::new(0.05, 0.95, 4.1), alvo0: Vec3::new(2.3, 0.85, 0.3), alvo1: Vec3::new(0.3, 1.1, 0.2), fov0: 44.0, fov1: 44.0, roll: -0.02 },
        // 3. soco de zoom no rosto de Ele (surpresa), câmera levemente inclinada
        Plano { t0: 4.72, t1: 6.62, pos0: Vec3::new(-0.3, 1.85, 2.7), pos1: Vec3::new(0.0, 1.95, 1.85), alvo0: Vec3::new(-0.5, 1.95, 0.0), alvo1: Vec3::new(-0.35, 2.05, 0.0), fov0: 46.0, fov1: 34.0, roll: 0.07 },
        // 4. câmera no chão, de baixo para cima: a Perita encara o espectador com a lupa (olho gigante)
        Plano { t0: 6.62, t1: 8.42, pos0: Vec3::new(1.3, 0.4, 3.25), pos1: Vec3::new(1.15, 0.45, 2.85), alvo0: Vec3::new(0.62, 0.95, 0.35), alvo1: Vec3::new(0.6, 0.92, 0.35), fov0: 42.0, fov1: 39.0, roll: -0.06 },
        // 5. grua: abre e sobe com o confete
        Plano { t0: 8.42, t1: 10.0, pos0: Vec3::new(0.1, 1.3, 5.3), pos1: Vec3::new(0.2, 3.1, 7.0), alvo0: Vec3::new(0.12, 1.15, 0.2), alvo1: Vec3::new(0.12, 1.0, 0.1), fov0: 44.0, fov1: 42.0, roll: 0.0 },
    ];
    let mut i = 0;
    while i < planos.len() - 1 && t >= planos[i + 1].t0 {
        i += 1;
    }
    let p = &planos[i];
    let u = ((t - p.t0) / (p.t1 - p.t0)).clamp(0.0, 1.0);
    let (mut pos, mut alvo, mut fov) = match i {
        1 => {
            // chicote: 0,3 s muito rápidos e depois segue a Perita com atraso (a câmera "corre atrás")
            let k = ease_out_expo(u * 3.0);
            let pos = planos[0].pos1.lerp(p.pos0, k).lerp(p.pos1, ease_in_out_cubic(u));
            let seg = Vec3::new(pera.x + 0.22, 1.0, 0.25);
            let alvo = planos[0].alvo1.lerp(p.alvo0, k).lerp(seg, smooth((t - 2.95) / 0.6));
            (pos, alvo, p.fov0)
        }
        2 => {
            // soco de zoom: fecha a lente rápido nos primeiros 0,3 s, depois deriva lento
            let k = ease_out_expo((t - p.t0) / 0.32);
            // acompanha parte do sobe e desce da cabeça, para o pouso não derrubar o rosto do quadro
            let pe = pose_ele_em(t);
            let cab = Vec3::Y * (pe[Y] + 1.9 * (pe[SQ] - 1.0)) * 0.7;
            (p.pos0.lerp(p.pos1, 0.75 * k + 0.25 * u) + cab, p.alvo0.lerp(p.alvo1, u) + cab, lerp(p.fov0, p.fov1, k))
        }
        4 => {
            let k = ease_in_out_cubic(u);
            (p.pos0.lerp(p.pos1, k), p.alvo0.lerp(p.alvo1, k), lerp(p.fov0, p.fov1, k))
        }
        _ => {
            let k = smooth(u) * 0.6 + u * 0.4;
            (p.pos0.lerp(p.pos1, k), p.alvo0.lerp(p.alvo1, k), lerp(p.fov0, p.fov1, k))
        }
    };
    // câmera na mão: deriva lenta e pequena (nada de tremida rápida)
    let mao = Vec3::new(ruido(t * 0.8, 11.0), ruido(t * 0.7, 12.0), ruido(t * 0.6, 13.0)) * 0.025;
    pos += mao;
    alvo += mao * 0.4;
    fov = fov.clamp(20.0, 60.0);
    Camera { pos, alvo, fov_y: fov.to_radians(), roll: p.roll + ruido(t * 0.5, 14.0) * 0.006 }
}

pub fn luz() -> Luz {
    Luz {
        sol_dir: Vec3::new(-0.5, 0.95, 0.75).normalize(),
        sol_cor: Vec3::new(1.0, 0.88, 0.72) * 2.0,
        recorte_dir: Vec3::new(0.7, 0.75, -0.85).normalize(),
        recorte_cor: Vec3::new(0.75, 0.88, 1.0) * 0.9,
        ceu: Vec3::new(0.6, 0.66, 0.8) * 0.62,
        chao: Vec3::new(0.55, 0.36, 0.24) * 0.55,
        fundo_topo: hex("#FFB07A"),
        fundo_base: hex("#FFD9A8"),
        sombra_centro: Vec3::new(0.3, 1.0, -0.5),
        sombra_raio: 4.6,
    }
}

/// monta a cena inteira no instante t
pub fn monta(b: &mut B, t: f32) {
    b.reset();
    sala(b, t);
    let pe = pose_ele_em(t);
    let pisca_e = piscar(t, 0.9, &[0.45, 2.6, 6.62, 8.42]);
    ele(b, POS_ELE, 0.0, &pe, pisca_e);
    let (pp, yaw, ppose) = perita_em(t);
    let pisca_p = piscar(t, 1.3, &[4.45, 8.3]);
    perita(b, t, pp, yaw, ESC_PERA, &ppose, pisca_p);
    for &(ts, dur, xd) in &PULOS {
        poeira(b, t, ts + dur * 0.78, Vec3::new(xd, 0.0, 0.35));
    }
    confete(b, t, 8.45, Vec3::new(0.25, 1.2, 0.3));
}
