//! Personagens de corpo contínuo (visual 2.0): Ele e Ela. Pele, camiseta e calça são superfícies implícitas
//! refeitas já na pose; braços com cotovelo e punho por cinemática inversa; mãos com cinco dedos;
//! rosto com pálpebras, lábios, dentes e língua; cabelo em mechas com brilho de fio.
use crate::cena::{hex, B};
use crate::mesh::Mesh;
use crate::raster::*;
use crate::sdf::*;
use glam::{Mat3, Mat4, Quat, Vec3};
use std::f32::consts::{PI, TAU};

pub const v3: fn(f32, f32, f32) -> Vec3 = Vec3::new;

// ------------------------------------------------------------------ pose
#[derive(Clone, Copy)]
pub struct Mao {
    /// direção ombro -> punho (espaço do peito, lado esquerdo; o direito espelha x) e quanto o braço estica (0..1)
    pub dir: Vec3,
    pub estica: f32,
    pub cotovelo: Vec3,
    pub dedos: Vec3,
    pub palma: Vec3,
    /// polegar, indicador, médio, anelar, mínimo (0 esticado, 1 fechado)
    pub fecha: [f32; 5],
    pub abre: f32,
}
#[derive(Clone, Copy)]
pub struct Pose {
    pub y: f32,
    pub agacha: f32,
    pub inclina: f32,
    pub torce: f32,
    pub gira: f32,
    pub quadril: f32,
    pub ombros: f32,
    pub cab: Vec3, // arfagem, guinada, tombo
    pub olho: [f32; 2],
    pub pisca: f32, // 1 aberto, 0 fechado
    pub arregala: f32,
    pub sobr: [f32; 2],
    pub franze: f32,
    pub sorriso: f32,
    pub boca: f32,
    pub bico: f32,
    pub mao: [Mao; 2], // [esquerda (x+), direita (x-)]
}
pub const MAO_SOLTA: Mao = Mao { dir: Vec3::new(0.16, -1.0, 0.06), estica: 0.975, cotovelo: Vec3::new(0.35, 0.0, -1.0), dedos: Vec3::new(0.02, -1.0, 0.16), palma: Vec3::new(-1.0, -0.05, -0.15), fecha: [0.12, 0.10, 0.15, 0.19, 0.24], abre: 0.3 };
pub const PARADO: Pose = Pose { y: 0.0, agacha: 0.0, inclina: 0.0, torce: 0.0, gira: 0.0, quadril: 0.0, ombros: 0.0, cab: Vec3::ZERO, olho: [0.0; 2], pisca: 1.0, arregala: 0.0, sobr: [0.0; 2], franze: 0.0, sorriso: 0.75, boca: 0.0, bico: 0.0, mao: [MAO_SOLTA; 2] };

impl Mao {
    fn mix(&self, o: &Mao, k: f32) -> Mao {
        let l = |a: f32, b: f32| a + (b - a) * k;
        // direções normalizadas: a mão anda em arco em volta do ombro
        let n = |a: Vec3, b: Vec3| a.normalize().lerp(b.normalize(), k).normalize_or(Vec3::Y);
        let mut f = [0.0; 5];
        for i in 0..5 { f[i] = l(self.fecha[i], o.fecha[i]); }
        Mao { dir: n(self.dir, o.dir), estica: l(self.estica, o.estica), cotovelo: n(self.cotovelo, o.cotovelo), dedos: n(self.dedos, o.dedos), palma: n(self.palma, o.palma), fecha: f, abre: l(self.abre, o.abre) }
    }
}
impl Pose {
    /// mistura com um peso por grupo: olhos, corpo, cabeça, braço (sobreposição)
    pub fn mix(&self, o: &Pose, k: [f32; 4]) -> Pose {
        let l = |a: f32, b: f32, k: f32| a + (b - a) * k;
        Pose {
            y: o.y,
            agacha: l(self.agacha, o.agacha, k[1]),
            inclina: l(self.inclina, o.inclina, k[1]),
            torce: l(self.torce, o.torce, k[1]),
            gira: l(self.gira, o.gira, k[1]),
            quadril: l(self.quadril, o.quadril, k[1]),
            ombros: l(self.ombros, o.ombros, k[1]),
            cab: self.cab.lerp(o.cab, k[2]),
            olho: [l(self.olho[0], o.olho[0], k[0]), l(self.olho[1], o.olho[1], k[0])],
            pisca: 1.0,
            arregala: l(self.arregala, o.arregala, k[0]),
            sobr: [l(self.sobr[0], o.sobr[0], k[0]), l(self.sobr[1], o.sobr[1], k[0])],
            franze: l(self.franze, o.franze, k[0]),
            sorriso: l(self.sorriso, o.sorriso, k[0]),
            boca: l(self.boca, o.boca, k[0]).max(0.0),
            bico: l(self.bico, o.bico, k[0]),
            mao: [self.mao[0].mix(&o.mao[0], k[3]), self.mao[1].mix(&o.mao[1], k[3])],
        }
    }
}

// ------------------------------------------------------------------ visual
#[derive(Clone, Copy, PartialEq)]
pub enum Corte { Curto, Longo }
pub struct Visual {
    pub nome: &'static str,
    pub pele: Vec3,
    pub cabelo: Vec3,
    pub iris: Vec3,
    pub labio: Vec3,
    pub camisa: Vec3,
    pub manga: Vec3,
    pub gola: Vec3,
    pub calca: Vec3,
    pub detalhe: Vec3,
    pub corte: Corte,
    pub cilios: f32,
    /// traço anime: escala da cabeça (None = 3D detalhado)
    pub anime: Option<f32>,
    pub porte: Porte,
    /// barba curta (0 = sem, 1 = cheia), só no traço anime
    pub barba: f32,
}
/// proporções do corpo em relação ao boneco 2.0 (1 = igual)
#[derive(Clone, Copy)]
pub struct Porte { pub ombro: f32, pub peito: f32, pub cint: f32, pub quad: f32, pub braco: f32, pub perna: f32, pub pesc: f32, pub alto: f32, pub dobra: f32 }
pub const PORTE: Porte = Porte { ombro: 1.0, peito: 1.0, cint: 1.0, quad: 1.0, braco: 1.0, perna: 1.0, pesc: 1.0, alto: 0.0, dobra: 1.0 };
pub fn ele() -> Visual {
    Visual { nome: "ele", pele: hex("#E9B092"), cabelo: hex("#33201A"), iris: hex("#2A66A8"), labio: hex("#C9705F"), camisa: hex("#8F959E"), manga: hex("#8F959E"), gola: hex("#80868F"), calca: hex("#30496B"), detalhe: hex("#FF4F7B"), corte: Corte::Curto, cilios: 0.35, anime: None, porte: PORTE, barba: 0.0 }
}
pub fn ela() -> Visual {
    Visual { nome: "ela", pele: hex("#E4A586"), cabelo: hex("#4B2C20"), iris: hex("#7A4720"), labio: hex("#C9505A"), camisa: hex("#B83A30"), manga: hex("#22335E"), gola: hex("#22335E"), calca: hex("#27395A"), detalhe: hex("#7B2FE0"), corte: Corte::Longo, cilios: 1.0, anime: None, porte: PORTE, barba: 0.0 }
}

pub fn pinta(b: &mut B, m: &Mesh, local: Mat4, mat: u8, rough: f32, f: impl Fn(Vec3, Vec3) -> (Vec3, Vec3) + Sync) {
    use rayon::prelude::*;
    let v: Vec<(Vec3, Vec3)> = m.p.par_iter().zip(&m.n).map(|(&p, &n)| f(p, n)).collect();
    let (c, l): (Vec<_>, Vec<_>) = v.into_iter().unzip();
    b.draw_mat(m, local, mat, rough, &l, &c);
}

/// tubo afinado ao longo de uma espinha, achatado, com sulcos; devolve malha + direção do fio
pub fn tubo(m: &mut Mesh, tan: &mut Vec<Vec3>, esp: &[Vec3], fora: Vec3, raio: impl Fn(f32) -> f32, achata: f32, sulcos: f32, nu: usize) {
    let n = esp.len();
    let ini = m.p.len() as u32;
    for i in 0..n {
        let t = (esp[(i + 1).min(n - 1)] - esp[i.saturating_sub(1)]).normalize_or(Vec3::Y);
        let lado = t.cross(fora).normalize_or(Vec3::X);
        let cima = lado.cross(t);
        let r = raio(i as f32 / (n - 1) as f32);
        for j in 0..nu {
            let a = j as f32 / nu as f32 * TAU;
            let g = 1.0 + sulcos * (a * 4.0).cos();
            let (s, c) = a.sin_cos();
            m.p.push(esp[i] + (lado * c + cima * s * achata) * r * g);
            m.n.push((lado * c * achata + cima * s).normalize_or(cima));
            tan.push(t);
        }
    }
    let nu = nu as u32;
    for i in 0..(n as u32 - 1) {
        for j in 0..nu {
            let (a, b) = (ini + i * nu + j, ini + i * nu + (j + 1) % nu);
            m.t.push([a, b + nu, b]);
            m.t.push([a, a + nu, b + nu]);
        }
    }
}

// ------------------------------------------------------------------ cabeça
pub const OLHO: Vec3 = Vec3::new(0.099, 0.012, 0.158);
pub const RO: f32 = 0.079;
const BOCA_Y: f32 = -0.138;

pub struct Rosto { pub p: Pose, pub cilios: f32, pub fino: f32 }
impl Rosto {
    /// abertura das pálpebras em v (altura no globo, -1..1) para a posição u (-1..1): (de baixo, de cima)
    fn palpebra(&self, u: f32) -> (f32, f32) {
        let e = (1.0 - (if u < 0.0 { u / 0.80 } else { u / 0.96 }).powi(2)).max(0.0).powf(0.62);
        let sorri = self.p.sorriso.max(0.0) * 0.07;
        let bx = (-0.56 + sorri - self.p.arregala * 0.08) * e;
        let cx = (0.53 + self.p.arregala * 0.2 - self.p.franze * 0.12 + self.p.olho[1] * 0.10) * e;
        (bx, bx + 0.02 + (cx - bx) * self.p.pisca.clamp(0.0, 1.0))
    }
    fn base(&self, p: Vec3) -> f32 {
        let q = v3(p.x.abs() * (1.0 + 0.07 * self.fino * ss(0.0, -0.18, p.y)), p.y, p.z);
        let sorri = self.p.sorriso.max(0.0);
        let queixo = self.p.boca * 0.035;
        let mut d = elip(q, v3(0.0, 0.06, -0.02), v3(0.245, 0.262, 0.255));
        d = smin(d, elip(q, v3(0.0, -0.085 - queixo * 0.5, 0.032), v3(0.196, 0.172, 0.180)), 0.10);
        d = smin(d, elip(q, v3(0.112 + sorri * 0.006, -0.088 + sorri * 0.012, 0.118), v3(0.082, 0.074, 0.080)), 0.07);
        d = smin(d, elip(q, v3(0.0, -0.205 - queixo, 0.122), v3(0.066, 0.046, 0.052)), 0.09);
        // arcada da sobrancelha e órbita
        d = smin(d, cone(q, v3(0.03, 0.098, 0.205), v3(0.135, 0.105, 0.165), 0.026, 0.022).0, 0.06);
        d = ssub(d, esf(q, v3(0.104, 0.0, 0.262), 0.045), 0.06);
        // nariz arrebitado: ponte, ponta, abas e narinas
        d = smin(d, cone(q, v3(0.0, 0.035, 0.205), v3(0.0, -0.040, 0.238), 0.014, 0.019).0, 0.05);
        d = smin(d, esf(q, v3(0.0, -0.050 + 0.004 * self.fino, 0.256), 0.0255 - 0.004 * self.fino), 0.022);
        d = smin(d, elip(q, v3(0.021, -0.057, 0.240), v3(0.014, 0.013, 0.017)), 0.014);
        d = ssub(d, elip(q, v3(0.011, -0.075, 0.252), v3(0.0065, 0.007, 0.010)), 0.008);
        // sulco entre nariz e lábio
        d += 0.0035 * (-(q.x / 0.008).powi(2)).exp() * ss(-0.12, -0.105, q.y) * (1.0 - ss(-0.092, -0.08, q.y)) * ss(0.1, 0.18, q.z);
        d
    }
    pub fn orelha(&self, p: Vec3) -> f32 {
        let mut q = v3(p.x.abs(), p.y, p.z) - v3(0.246, -0.012, -0.018);
        q = Quat::from_rotation_y(-0.42) * Quat::from_rotation_x(-0.16) * q;
        let mut d = elip(q, Vec3::ZERO, v3(0.022, 0.066, 0.044));
        d = smin(d, elip(q, v3(-0.004, -0.050, 0.008), v3(0.018, 0.024, 0.02)), 0.02);
        d = ssub(d, elip(q, v3(0.024, 0.006, 0.006), v3(0.020, 0.046, 0.027)), 0.012);
        d = smin(d, cone(q, v3(0.006, 0.026, 0.010), v3(0.008, -0.02, -0.012), 0.007, 0.007).0, 0.010);
        d = smin(d, elip(q, v3(0.006, -0.008, 0.030), v3(0.008, 0.012, 0.008)), 0.008);
        d
    }
    /// (distância em 2D até a boca aberta, distância até a linha dos lábios, u)
    fn boca2(&self, p: Vec3) -> (f32, f32, f32) {
        let s = self.p.sorriso;
        let w = 0.062 + 0.017 * s.max(0.0) - 0.030 * self.p.bico;
        let u = p.x / w;
        let yc = BOCA_Y + s * 0.033 * (u * u).min(1.5) - s * 0.006 - self.p.boca * 0.004;
        let arco = (1.0 - u * u).max(0.0);
        let cima = self.p.boca * (0.012 + 0.016 * self.p.bico) * arco.powf(0.7);
        let baixo = self.p.boca * 0.062 * arco.powf(0.6);
        let y = p.y - yc;
        let d = (y - cima).max(-baixo - y).max((p.x.abs() - w) * 0.8);
        (d, y, u)
    }
    pub fn d(&self, p: Vec3) -> f32 {
        let q = v3(p.x.abs(), p.y, p.z);
        let mut d = self.base(p);
        d = smin(d, self.orelha(p), 0.014);
        // pálpebras: casca em volta do globo, fundida no rosto, com a fenda aberta
        let e = q - OLHO;
        if e.length() < 0.16 {
            d = smin(d, e.length() - (RO + 0.0125), 0.022);
            // vinco da pálpebra
            let (u, v) = (e.x / RO, e.y / RO);
            let (lo, hi) = self.palpebra(u);
            let vinco = hi.max(0.18) + 0.30;
            d += 0.0028 * (-((v - vinco) / 0.075).powi(2)).exp() * ss(1.1, 0.6, u.abs()) * ss(0.0, 0.03, e.z);
            let fenda = (v - hi).max(lo - v).max(u - 0.93).max(-0.78 - u) * RO * 0.85;
            d = ssub(d, fenda.max(-e.z), 0.006);
            d = d.max(-(e.length() - RO * 0.985));
        }
        // lábios e boca
        if p.z > 0.08 && (p.y - BOCA_Y).abs() < 0.13 && q.x < 0.12 {
            let (b, y, u) = self.boca2(p);
            let some = ss(1.25, 0.7, u.abs()) * ss(0.12, 0.17, p.z);
            let aberto = ss(0.0, 0.12, self.p.boca);
            let sup = (-(((b - 0.007) / 0.0075).powi(2))).exp() * if y > 0.0 { 0.0042 } else { 0.0066 };
            let coracao = 1.0 - 0.35 * (-(u / 0.16).powi(2)).exp() * if y > 0.0 { 1.0 } else { 0.0 };
            d -= sup * some * coracao;
            // linha da boca fechada e cantinhos
            d += (0.0075 * (-(y / 0.0046).powi(2)).exp() * some) * (1.0 - aberto);
            let canto = (q.x - 0.066 - 0.017 * self.p.sorriso.max(0.0)).powi(2) + (p.y - BOCA_Y - 0.027 * self.p.sorriso).powi(2);
            d += 0.006 * (-canto / 0.00012).exp() * (1.0 - self.p.bico);
            if self.p.boca > 0.01 {
                d = ssub(d, b.max(0.10 - p.z), 0.005);
            }
        }
        d
    }
}

/// a direção (a partir do centro do crânio) está na área com cabelo? 0..1
fn couro(d: Vec3, corte: Corte) -> f32 {
    let frente = ss(-0.05, 0.62, d.z);
    let lado = d.x.abs();
    let testa = if corte == Corte::Curto { 0.56 } else { 0.62 };
    let lim = if d.z > -0.05 { 0.04 + (testa - 0.04 - 0.10 * ss(0.25, 0.6, lado) * (1.0 - ss(0.75, 0.9, lado))) * frente } else { 0.04 - 0.62 * ss(0.05, 0.5, -d.z) };
    ss(lim - 0.03, lim + 0.05, d.y)
}
pub const CR: Vec3 = Vec3::new(0.0, 0.06, -0.02);
pub const CRR: Vec3 = Vec3::new(0.245, 0.262, 0.255);

pub fn rnd(i: u32, k: u32) -> f32 {
    let mut x = i.wrapping_mul(747796405).wrapping_add(k.wrapping_mul(2891336453)).wrapping_add(777);
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846ca68b);
    x ^= x >> 16;
    (x & 0xFFFFFF) as f32 / 16777215.0
}

pub struct Cabelo { m: Mesh, tan: Vec<Vec3>, tom: Vec<f32> }

/// mantém o fio por fora do crânio
pub fn fora_do_cranio(p: Vec3, folga: f32) -> Vec3 {
    let q = (p - CR) / (CRR + Vec3::splat(folga));
    let l = q.length();
    if l < 1.0 { CR + (p - CR) / l.max(1e-4) } else { p }
}

pub fn cabelo(corte: Corte) -> Cabelo {
    let mut c = Cabelo { m: Mesh::default(), tan: vec![], tom: vec![] };
    let n = if corte == Corte::Curto { 1150 } else { 1000 };
    for i in 0..n as u32 {
        let y = 1.0 - (i as f32 + 0.5) / n as f32 * 1.6;
        let a = i as f32 * 2.399963;
        let r = (1.0 - y * y).max(0.0).sqrt();
        let d = v3(r * a.cos(), y, r * a.sin()).normalize();
        if couro(d, corte) < 0.5 { continue; }
        let raiz = CR + d * CRR;
        let mut esp = Vec::new();
        let (j1, j2, j3) = (rnd(i, 1) - 0.5, rnd(i, 2) - 0.5, rnd(i, 3));
        let raio;
        match corte {
            Corte::Curto => {
                // redemoinho atrás, topo jogado para a frente e para o lado, franja levantada, lados curtos
                let coroa = v3(0.10, 0.90, -0.42).normalize();
                let topo = ss(0.45, 0.8, d.y);
                let franja = ss(0.15, 0.55, d.z) * ss(0.35, 0.6, d.y);
                let mut t = d - coroa * d.dot(coroa) * 0.2 - coroa * 0.8;
                t += v3(-0.55, 0.0, 0.25) * topo + v3(-0.35, 0.55, 0.25) * franja;
                t += v3(j1, j2 * 0.5, -j1) * 0.55;
                t = (t - d * t.dot(d)).normalize_or(Vec3::Z);
                let comp = 0.085 + 0.095 * topo + 0.05 * franja + 0.03 * j3;
                let lev = 0.32 + 0.35 * topo + 0.55 * franja + 0.25 * j2;
                raio = 0.0130 + 0.0060 * topo + 0.004 * j3;
                let np = 9;
                let mut p = raiz - d * 0.006;
                for k in 0..np {
                    esp.push(p);
                    let s = k as f32 / (np - 1) as f32;
                    let fora = ((p - CR) / CRR).normalize();
                    let tt = (t - fora * t.dot(fora)).normalize_or(t);
                    let dir = (tt + fora * lev * (1.0 - 1.9 * s) + v3(0.0, -0.25 * s * (1.0 - topo), 0.0)).normalize();
                    p = fora_do_cranio(p + dir * comp / np as f32, 0.010 + 0.022 * topo * s);
                }
            }
            Corte::Longo => {
                // risca de lado: cada metade cai, contorna o rosto e desce pelas costas em ondas
                let risca = 0.07;
                let lado = if d.x > risca { 1.0f32 } else { -1.0 };
                let comp = 0.80 + 0.10 * j3 - 0.25 * (1.0 - ss(-0.5, 0.6, d.y)) ;
                raio = 0.0185 + 0.006 * j3;
                let np = 26;
                let frente = ss(0.15, 0.6, d.z);
                let mut p = raiz - d * 0.004;
                let fase = j3 * 5.0 + lado;
                for k in 0..np {
                    esp.push(p);
                    let s = k as f32 / (np - 1) as f32;
                    let fora = ((p - CR) / CRR).normalize();
                    let alto = ss(-0.10, 0.22, p.y);
                    let mut dir = v3(lado * (0.95 * alto + 0.02), -0.35 - 0.9 * (1.0 - alto), -0.10 - 0.55 * frente * ss(0.05, 0.25, p.z)) + v3(j1, 0.0, j2) * 0.25;
                    dir -= fora * dir.dot(fora) * alto;
                    let mut dir = dir.normalize();
                    dir += fora * 0.22 * (1.0 - ss(0.0, 0.2, s)) * ss(0.2, 0.7, d.y);
                    let baixo = 1.0 - ss(-0.32, -0.12, p.y);
                    dir += v3((s * 13.0 + fase).sin() * 0.24, 0.0, (s * 13.0 + fase).cos() * 0.16) * ss(0.35, 0.7, s);
                    p += dir.normalize() * comp / np as f32;
                    p = fora_do_cranio(p, 0.014 + 0.016 * (i % 3) as f32 * ss(0.0, 0.2, s));
                    // fora do rosto e atrás dos ombros
                    if p.y < 0.17 && p.z > -0.02 {
                        let min = 0.212 + 0.02 * j3 - 0.05 * ss(0.10, 0.17, p.y);
                        if p.x.abs() < min { p.x += (lado * min - p.x) * 0.5; }
                        p.z -= 0.010 * ss(0.17, 0.0, p.y);
                    }
                    if baixo > 0.0 {
                        let alvo_z = -0.155 - 0.03 * (i % 4) as f32 * 0.6;
                        p.z += (alvo_z - p.z) * 0.22 * baixo;
                        let mx = 0.215;
                        if p.x.abs() > mx { p.x += (p.x.signum() * mx - p.x) * 0.25 * baixo; }
                    }
                }
            }
        }
        let m0 = c.m.p.len();
        let raio2 = raio;
        let longo = corte == Corte::Longo;
        tubo(&mut c.m, &mut c.tan, &esp, d, |s| raio2 * (if longo { (0.55 + 0.45 * ss(0.0, 0.12, s)) * (1.0 - 0.88 * ss(0.62, 1.0, s)) } else { (0.75 + 0.25 * ss(0.0, 0.2, s)) * (1.0 - s.powf(2.2)).max(0.03) }), 0.58, 0.07, 10);
        let tom = 0.78 + 0.44 * rnd(i, 9);
        let nr = esp.len();
        for k in 0..c.m.p.len() - m0 {
            let s = (k / 10) as f32 / (nr - 1) as f32;
            c.tom.push(tom * (0.62 + 0.45 * ss(0.0, 0.5, s)));
        }
    }
    c
}

pub fn globo(b: &mut B, local: Mat4, centro: Vec3, r: f32, olhar: Mat3, iris: Vec3) {
    let m = crate::mesh::sphere(40, 28);
    let mm = local * Mat4::from_translation(centro) * Mat4::from_scale(Vec3::splat(r));
    let inv = olhar.transpose();
    let loc: Vec<Vec3> = m.p.iter().map(|&p| inv * p).collect();
    let c = vec![iris; m.p.len()];
    b.draw_mat(&m, mm, MAT_OLHO, 0.1, &loc, &c);
}

fn cabeca(b: &mut B, v: &Visual, p: &Pose, m: Mat4, cab: &Cabelo, peito: Mat4) {
    let r = Rosto { p: *p, cilios: v.cilios, fino: if v.corte == Corte::Longo { 1.0 } else { 0.0 } };
    let malha = malhar(&|q| r.d(q), v3(-0.31, -0.31, -0.31), v3(0.31, 0.345, 0.31), 0.0040);
    let boca_dentro = hex("#5B1512");
    pinta(b, &malha, m, MAT_PELE, 0.5, |q, _| {
        let a = v3(q.x.abs(), q.y, q.z);
        let mut c = v.pele;
        let verm = hex("#E2664E");
        let mancha = |ctr: Vec3, raio: f32| (-((a - ctr).length_squared() / (raio * raio))).exp();
        c = c.lerp(verm, 0.36 * mancha(v3(0.128, -0.070, 0.18), 0.052));
        c = c.lerp(verm, 0.26 * mancha(v3(0.0, -0.062, 0.285), 0.030));
        c = c.lerp(verm, 0.30 * ss(0.235, 0.265, a.x));
        c = c.lerp(verm, 0.10 * mancha(v3(0.0, -0.235, 0.17), 0.04));
        // cílios e contorno das pálpebras
        let e = a - OLHO;
        if e.length() < RO + 0.02 && e.z > 0.0 {
            let (u, w) = (e.x / RO, e.y / RO);
            let (lo, hi) = r.palpebra(u);
            let dc = (w - hi).abs();
            c = c.lerp(hex("#2A1510"), (1.0 - ss(0.03, 0.05 + 0.05 * r.cilios, dc)) * (0.75 + 0.25 * r.cilios) * ss(0.99, 0.90, u) * ss(-0.84, -0.74, u));
            c = c.lerp(verm * 0.7, (1.0 - ss(0.02, 0.08, (w - lo).abs())) * 0.4 * ss(0.98, 0.85, u));
        }
        // lábios
        if q.z > 0.10 && (q.y - BOCA_Y).abs() < 0.12 && a.x < 0.11 {
            let (bb, y, u) = r.boca2(q);
            let esp = if y > 0.0 { 0.0115 } else { 0.0145 };
            c = c.lerp(v.labio, (1.0 - ss(esp * 0.7, esp * 1.25, bb)) * ss(1.12, 0.88, u.abs()) * 0.85);
            c = c.lerp(hex("#6E241C"), (-(y / 0.0032).powi(2)).exp() * ss(1.1, 0.95, u.abs()) * (1.0 - ss(0.0, 0.1, p.boca)) * 0.8);
            if p.boca > 0.01 { c = c.lerp(boca_dentro, ss(0.004, 0.012, -r.base(q)) * ss(0.004, -0.002, bb)); }
        }
        // couro cabeludo da cor do cabelo
        let d = ((q - CR) / CRR).normalize();
        c = c.lerp(v.cabelo * 0.55, couro(d, v.corte) * 0.96 * ss(0.262, 0.250, a.x));
        (c, q)
    });
    // dentes e língua
    if p.boca > 0.03 {
        let sobe = if p.bico > 0.4 { 1.0 } else { 0.0 };
        let dentes = |q: Vec3| sobe + elip(q, v3(0.0, BOCA_Y + 0.008, 0.128), v3(0.066, 0.024, 0.078)).max(-(q.y - BOCA_Y + 0.004 - 0.034 * p.bico + 0.002 * (q.x * 95.0).cos().abs()));
        let lingua = |q: Vec3| elip(q, v3(0.0, BOCA_Y - 0.052 * p.boca.min(1.0) - 0.006, 0.142), v3(0.040, 0.020, 0.055)) + 0.002 * (-(q.x / 0.005).powi(2)).exp();
        let mm = malhar(&|q| dentes(q).min(lingua(q)), v3(-0.08, BOCA_Y - 0.10, 0.04), v3(0.08, BOCA_Y + 0.05, 0.23), 0.004);
        pinta(b, &mm, m, MAT_PELE, 0.3, |q, _| (if dentes(q) < lingua(q) { hex("#F4EEE4") * 2.1 } else { hex("#D9646A") }, q));
    }
    for s in [1.0f32, -1.0] {
        let g = Quat::from_rotation_y(p.olho[0] * 0.42 + s * 0.05) * Quat::from_rotation_x(-p.olho[1] * 0.36);
        globo(b, m, v3(OLHO.x * s, OLHO.y, OLHO.z), RO, Mat3::from_quat(g), v.iris);
    }
    // sobrancelhas: pelinhos sobre a pele
    let (mut mb, mut tb) = (Mesh::default(), vec![]);
    let sup = |x: f32, y: f32| { let mut z = 0.33; for _ in 0..24 { z -= r.base(v3(x, y, z)) * 0.8; } v3(x, y, z) };
    let grosso = if v.corte == Corte::Curto { 1.0 } else { 0.72 };
    for (k, s) in [1.0f32, -1.0].into_iter().enumerate() {
        for i in 0..64u32 {
            let t = (i / 4) as f32 / 15.0 + (rnd(i, 21) - 0.5) * 0.05;
            let fila = ((i % 4) as f32 - 1.5) / 1.5;
            let x = 0.040 + 0.112 * t;
            let y = 0.122 + p.sobr[k] * 0.030 + 0.020 * (t * PI * 0.8).sin() - 0.012 * t - p.franze * 0.026 * (1.0 - t) + p.sobr[k].max(0.0) * 0.006 * (t * PI).sin();
            let larg = 0.0098 * grosso * (1.0 - t).powf(0.45).max(0.15);
            let p0 = sup(s * x, y + fila * larg);
            let comp = 0.024;
            let ang = 0.85 * (1.0 - t).powi(2) - fila * 0.25 - 0.10 - 0.3 * t;
            let p2 = sup(s * (x + comp * ang.cos()), y + fila * larg + comp * ang.sin());
            let f = v3(0.0, 0.25, 1.0).normalize();
            tubo(&mut mb, &mut tb, &[p0 - f * 0.002, (p0 + p2) * 0.5 + f * 0.0042, p2 + f * 0.0015], f, |s| 0.0046 * grosso * (1.0 - s * 0.7), 0.6, 0.0, 6);
        }
    }
    let cb = vec![v.cabelo * 0.8; mb.p.len()];
    b.draw_mat(&mb, m, MAT_CABELO, 0.5, &tb, &cb);
    // cílios de verdade nela
    if v.cilios > 0.6 {
        let (mut mc, mut tc) = (Mesh::default(), vec![]);
        for s in [1.0f32, -1.0] {
            for i in 0..13 {
                let u = -0.50 + i as f32 / 12.0 * 1.40;
                let (_, hi) = r.palpebra(u.min(0.93));
                let u = u.min(0.90);
                let rl = RO + 0.0095;
                let p0 = OLHO + v3(u * RO, hi * RO, (rl * rl - (u * u + hi * hi) * RO * RO).max(0.0001).sqrt());
                let comp = 0.014 + 0.018 * ss(-0.3, 0.9, u);
                let sai = v3(0.45 * u + 0.12, 0.25 + 0.55 * p.pisca - 0.35 * (1.0 - p.pisca), 0.75).normalize();
                let p1 = p0 + sai * comp * 0.55;
                let p2 = p1 + (sai + v3(0.1, 0.75, 0.0)).normalize() * comp * 0.5;
                let f = |q: Vec3| v3(q.x * s, q.y, q.z);
                tubo(&mut mc, &mut tc, &[f(p0), f(p1), f(p2)], Vec3::Z, |s| 0.0024 * (1.0 - s * 0.85), 1.0, 0.0, 5);
            }
        }
        let cc = vec![hex("#1C0F0A"); mc.p.len()];
        b.draw_mat(&mc, m, MAT_CABELO, 0.5, &tc, &cc);
    }
    // cabelo: preso na cabeça; as pontas compridas acompanham as costas
    let cor: Vec<Vec3> = cab.tom.iter().map(|&t| v.cabelo * t).collect();
    if v.corte == Corte::Longo {
        let costas = peito * Mat4::from_translation(v3(0.0, PESC + CAB, 0.02));
        let rel = m.inverse() * costas;
        let mm = Mesh { p: cab.m.p.iter().map(|&q| q.lerp(rel.transform_point3(q), 1.0 - ss(-0.42, -0.02, q.y))).collect(), n: cab.m.n.clone(), c: None, t: cab.m.t.clone() };
        b.draw_mat(&mm, m, MAT_CABELO, 0.4, &cab.tan, &cor);
    } else {
        b.draw_mat(&cab.m, m, MAT_CABELO, 0.4, &cab.tan, &cor);
    }
}

// ------------------------------------------------------------------ mão
#[derive(Clone, Copy)]
pub struct Osso { a: Vec3, b: Vec3, ra: f32, rb: f32 }
pub struct MaoPronta { pub punho: Vec3, f: Vec3, n: Vec3, s: Vec3, pub dedos: Vec<[Osso; 3]>, esc: f32 }
/// monta os ossos dos dedos. `lado`: +1 mão esquerda, -1 direita. n = para onde a palma olha
pub fn monta_mao(punho: Vec3, dedos: Vec3, palma: Vec3, fecha: &[f32; 5], abre: f32, lado: f32, esc: f32, dedo: f32) -> MaoPronta {
    let f = dedos.normalize();
    let n = (palma - f * palma.dot(f)).normalize_or(Vec3::Z);
    // lado do polegar
    let s = f.cross(n) * -lado;
    let mut out = Vec::new();
    // polegar
    {
        let c = fecha[0];
        let a = punho + (f * 0.026 + s * 0.030 + n * 0.006) * esc;
        let d1 = (s * (0.85 - 0.55 * c) + f * 0.62 + n * (0.18 + 0.75 * c)).normalize();
        let d2 = (d1 + (f * 0.45 - s * (0.55 * c) + n * 0.25 * c)).normalize();
        let d3 = (d2 + (f * 0.2 - s * (0.9 * c) + n * 0.1 * c)).normalize();
        let b = a + d1 * 0.036 * esc;
        let cc = b + d2 * 0.032 * esc;
        out.push([Osso { a, b, ra: 0.021 * esc, rb: 0.0175 * esc }, Osso { a: b, b: cc, ra: 0.0175 * esc, rb: 0.0162 * esc }, Osso { a: cc, b: cc + d3 * 0.022 * esc, ra: 0.0162 * esc, rb: 0.0135 * esc }]);
    }
    for i in 0..4 {
        let c = fecha[i + 1];
        let of = [0.0315, 0.0105, -0.0110, -0.0310][i];
        let comp = [0.076, 0.084, 0.078, 0.062][i] * esc * dedo;
        let r = [0.0158, 0.0162, 0.0155, 0.0138][i] * esc;
        let a = punho + (f * [0.090, 0.094, 0.090, 0.081][i] + s * of) * esc;
        let leque = (1.0 - c) * abre * [0.26, 0.07, -0.12, -0.34][i];
        let base = (f + s * leque).normalize();
        let gira = |ang: f32| base * ang.cos() + n * ang.sin();
        let (a1, a2, a3) = (c * 1.45, c * 3.05, c * 4.05);
        let b1 = a + gira(a1) * comp * 0.44;
        let b2 = b1 + gira(a2) * comp * 0.31;
        let b3 = b2 + gira(a3) * comp * 0.25;
        out.push([Osso { a, b: b1, ra: r, rb: r * 0.95 }, Osso { a: b1, b: b2, ra: r * 0.95, rb: r * 0.88 }, Osso { a: b2, b: b3, ra: r * 0.88, rb: r * 0.76 }]);
    }
    MaoPronta { punho, f, n, s, dedos: out, esc }
}
impl MaoPronta {
    pub fn d(&self, p: Vec3) -> f32 {
        let e = self.esc;
        let q = p - self.punho;
        if q.length() > 0.3 * e { return q.length() - 0.24 * e; }
        let l = v3(q.dot(self.s), q.dot(self.f), q.dot(self.n));
        let larg = 0.030 + 0.012 * ss(0.0, 0.08, l.y / e);
        let mut d = caixa(l - v3(0.0, 0.048, 0.0) * e, v3(larg, 0.052, 0.0185) * e, 0.0165 * e);
        // almofadas da palma
        d = smin(d, elip(l, v3(0.022, 0.036, 0.011) * e, v3(0.018, 0.032, 0.014) * e), 0.014 * e);
        d = smin(d, elip(l, v3(-0.024, 0.036, 0.009) * e, v3(0.014, 0.034, 0.012) * e), 0.014 * e);
        for (i, dedo) in self.dedos.iter().enumerate() {
            let mut dd = f32::MAX;
            for o in dedo { dd = smin(dd.min(1.0), cone(p, o.a, o.b, o.ra, o.rb).0, 0.005 * e); }
            // nó e dobra
            d = smin(d, dd, if i == 0 { 0.016 } else { 0.011 } * e);
        }
        // tendões/nós de leve nas costas da mão
        for (i, dedo) in self.dedos.iter().enumerate().skip(1) {
            let _ = i;
            d = smin(d, esf(p, dedo[0].a - self.n * 0.004 * e, 0.0165 * e), 0.014 * e);
        }
        d
    }
    /// quanto o ponto é unha (0..1)
    pub fn unha(&self, p: Vec3) -> f32 {
        let mut u = 0.0f32;
        for (i, dedo) in self.dedos.iter().enumerate() {
            let o = &dedo[2];
            let ant = &dedo[1];
            let dir = (o.b - o.a).normalize();
            let costas = if i == 0 { -(self.n * 0.75 + self.f.cross(self.n).cross(dir) * 0.0) + self.s * 0.45 } else { let dobra = (ant.b - ant.a).normalize().cross(dir); if dobra.length() > 0.02 { dir.cross(self.n.cross(self.f)).normalize_or(-self.n) * -(dir.cross(self.n.cross(self.f)).dot(self.n - self.f * 0.6)).signum() } else { -self.n } };
            let costas = (costas - dir * costas.dot(dir)).normalize_or(-self.n);
            let q = p - (o.b + costas * o.rb * 0.85 + dir * o.rb * 0.10);
            let lado = dir.cross(costas);
            let e = (q.dot(dir) / (o.rb * 0.95)).powi(4) + (q.dot(lado) / (o.rb * 0.78)).powi(4) + (q.dot(costas) / (o.rb * 0.8)).powi(4);
            u = u.max(1.0 - ss(0.75, 1.1, e));
        }
        u
    }
}

// ------------------------------------------------------------------ corpo
const PESC: f32 = 0.575; // base da cabeça acima do quadril
const CAB: f32 = 0.252;
const ALT_QUADRIL: f32 = 0.914;
const BR: (f32, f32) = (0.235, 0.215);

pub struct Boneco { pub v: Visual, cab: Cabelo, tenis: Vec<(Mesh, u8, f32, Vec<Vec3>, Vec<Vec3>)> }

impl Boneco {
    pub fn novo(v: Visual) -> Self {
        let cab = cabelo(v.corte);
        let tenis = tenis(v.detalhe, hex("#E4E1DA"));
        Boneco { v, cab, tenis }
    }

    pub fn desenha(&self, b: &mut B, pos: Vec3, giro: f32, p: &Pose) {
        self.desenha_em(b, pos, giro, p, 0.0)
    }
    /// `t` move o cabelo ao vento no modo anime
    pub fn desenha_em(&self, b: &mut B, pos: Vec3, giro: f32, p: &Pose, t: f32) {
        let raiz = Mat4::from_translation(pos + Vec3::Y * p.y) * Mat4::from_rotation_y(giro + p.gira);
        b.grp(raiz, |b| self.corpo(b, p, t));
    }

    fn corpo(&self, b: &mut B, p: &Pose, tempo: f32) {
        let v = &self.v;
        let g = v.porte;
        // traço chapado não mostra detalhe miúdo: malha mais grossa e mais rápida
        let grao = if v.anime.is_some() { 1.5 } else { 1.0 };
        let q0 = v3(p.quadril, ALT_QUADRIL - p.agacha, -p.agacha * 0.30);
        let peito = Mat4::from_translation(q0) * Mat4::from_rotation_z(p.quadril * 0.9) * Mat4::from_rotation_x(p.inclina) * Mat4::from_rotation_y(p.torce);
        let inv = peito.inverse();

        // ---------- pernas: joelho por cinemática inversa, pés no chão (no pulo, soltos) ----------
        let ar = ss(0.02, 0.12, p.y);
        let mut perna = [(Vec3::ZERO, Vec3::ZERO, Vec3::ZERO); 2];
        for (i, s) in [1.0f32, -1.0].into_iter().enumerate() {
            let h = q0 + v3(s * 0.088, 0.0, 0.0);
            let t = v3(s * 0.105, 0.115 + ar * 0.02, -0.005 - ar * 0.05);
            let (l1, l2) = (0.405, 0.400);
            let (k, t) = ik(h, t, l1, l2, v3(s * 0.12, 0.0, 1.0));
            perna[i] = (h, k, t);
        }
        for (i, s) in [1.0f32, -1.0].into_iter().enumerate() {
            let t = perna[i].2;
            let m = Mat4::from_translation(v3(t.x, t.y - 0.115, t.z + 0.030)) * Mat4::from_rotation_y(s * 0.16) * Mat4::from_rotation_x(ar * 0.45) * Mat4::from_scale(v3(s, 1.0, 1.0));
            for (mm, mat, rough, loc, cor) in self.tenis.iter().filter(|_| !b.leve).collect::<Vec<_>>() {
                // espelhar inverte a ordem dos vértices
                if s < 0.0 {
                    let mut e = mm.clone();
                    for t in e.t.iter_mut() { t.swap(1, 2); }
                    b.draw_mat(&e, m, *mat, *rough, loc, cor);
                } else {
                    b.draw_mat(mm, m, *mat, *rough, loc, cor);
                }
            }
        }
        // ---------- calça ----------
        let calca = |x: Vec3| -> f32 {
            let l = x - q0;
            let ry = perfil(&[(-0.10, 0.160), (0.0, 0.168), (0.08, 0.158)], l.y) * perfil(&[(-0.06, g.quad), (0.07, g.cint * 0.98)], l.y);
            let rz = 0.128 * perfil(&[(-0.06, g.quad), (0.07, 0.35 + 0.62 * g.cint)], l.y);
            let q = v3(l.x / ry, 0.0, l.z / rz).length();
            let mut d = ((q - 1.0) * rz).max((l.y - 0.09).max(-0.085 - l.y));
            for (i, s) in [1.0f32, -1.0].into_iter().enumerate() {
                let (h, k, t) = perna[i];
                let (dc, tc) = cone(x, h - v3(0.0, 0.02, 0.0), k, 0.089 * g.perna, 0.079 * g.perna);
                let (dp, tp) = cone(x, k, t + (k - t) * 0.03, 0.080 * g.perna, 0.073);
                // dobras: joelho e tornozelo, irregulares
                let nz = ruido3(x * 11.0 + v3(s * 3.0, 0.0, 0.0));
                let tras = ss(0.02, -0.06, (x - k).z);
                let jo = (-((x - k).length() / 0.10).powi(2)).exp();
                let mut dl = smin(dc, dp, 0.02);
                dl += 0.0060 * ((x.y - k.y) * 92.0 + nz * 2.6).sin() * jo * (0.35 + 0.65 * tras);
                dl += 0.0075 * ((x.y * 78.0) + nz * 2.8 + x.z * 16.0 + s).sin() * ss(0.60, 0.95, tp) * (1.0 - ss(0.97, 1.0, tp)) ;
                dl += 0.0035 * ((x.y * 34.0) + (x.x * s) * 26.0 + nz * 2.0).sin() * ss(0.0, 0.3, tc) * (1.0 - ss(0.5, 0.9, tc));
                d = smin(d, dl, 0.035);
                // barra dobrada
                let eixo = (t - k).normalize();
                let q = x - (t - eixo * 0.012);
                let al = q.dot(eixo);
                let rad = (q - eixo * al).length();
                let rolo = v3((rad - 0.0775).abs() - 0.0085, al.abs() - 0.026, 0.0);
                let dr = v3(rolo.x.max(0.0), rolo.y.max(0.0), 0.0).length() + rolo.x.max(rolo.y).min(0.0) - 0.004;
                d = smin(d, dr, 0.006);
                // boca da calça aberta
                d = d.max(-((rad - 0.066).max(-(al + 0.012))));
            }
            d
        };
        let (mn, mx) = caixa_de(&[q0 + v3(-0.21, 0.1, -0.17), q0 + v3(0.21, 0.0, 0.17), perna[0].1, perna[1].1, perna[0].2, perna[1].2], 0.12);
        let m = malhar(&calca, mn, mx, 0.0072 * grao);
        pinta(b, &m, Mat4::IDENTITY, MAT_JEANS, 0.8, |x, _| {
            let i = if x.x > q0.x { 0 } else { 1 };
            let s = if i == 0 { 1.0 } else { -1.0 };
            let (h, k, t) = perna[i];
            let mut c = v.calca;
            // gasto na coxa e no joelho
            let (dc, tc) = cone(x, h, k, 0.0, 0.0);
            let (dp, tp) = cone(x, k, t, 0.0, 0.0);
            let eixo_z = if dc < dp { h.lerp(k, tc).z } else { k.lerp(t, tp).z };
            c = c.lerp(hex("#7F9DC0"), 0.26 * ss(0.02, 0.09, x.z - h.lerp(k, tc).z) * ss(0.15, 0.5, tc) * ss(0.42, 0.55, x.y));
            let eixo = (t - k).normalize();
            let al = (x - (t - eixo * 0.012)).dot(eixo);
            if al > -0.030 && x.y < k.y { c = c.lerp(hex("#8AA3C2"), 0.6); }
            // costura laterais
            let lat = (x.z - eixo_z).abs();
            let fora = (x.x - if dc < dp { h.lerp(k, tc).x } else { k.lerp(t, tp).x }) * s > 0.03;
            let ponto = ss(-0.1, 0.35, (x.y * 420.0).sin());
            if fora && lat < 0.022 && al < -0.035 { c = c.lerp(hex("#D9923F"), 0.8 * ponto * (1.0 - ss(0.0012, 0.0034, (lat - 0.009).abs()))); }
            (c, x - q0)
        });

        // ---------- ombros e braços ----------
        let mut br = Vec::new();
        for (i, s) in [1.0f32, -1.0].into_iter().enumerate() {
            let mm = &p.mao[i];
            let e = |a: Vec3| v3(a.x * s, a.y, a.z);
            let dir = e(mm.dir).normalize();
            // clavícula: o ombro sobe e avança quando o braço levanta
            let sobe = ss(-0.2, 0.9, dir.y);
            let o = v3(s * (0.170 - 0.022 * sobe) * g.ombro, 0.415 + 0.050 * sobe + p.ombros * 0.03, 0.0 + 0.02 * dir.z.max(0.0));
            let alvo = o + dir * mm.estica * (BR.0 + BR.1);
            let (co, pu) = ik(o, alvo, BR.0, BR.1, e(mm.cotovelo));
            let mao = monta_mao(pu, e(mm.dedos), e(mm.palma), &mm.fecha, mm.abre, s, 1.0, if v.anime.is_some() { 1.22 } else { 1.0 });
            br.push((o, co, pu, mao, s, sobe));
        }
        let mpeito = peito;
        for (o, co, pu, mao, s, _) in &br {
            let (s, o, co, pu) = (*s, *o, *co, *pu);
            let braco = |x: Vec3| -> f32 {
                let a = cone(x, o, co, 0.054 * g.braco, 0.0455 * g.braco).0.max(0.085 - (x - o).dot((co - o).normalize()));
                let (mut f, t) = cone(x, co, pu, 0.0455 * g.braco, 0.0305 * g.braco);
                f -= 0.0055 * (t * PI).sin() * (1.0 - t);
                let d = smin(a, f, 0.03);
                smin(d, mao.d(x), 0.022)
            };
            let pts = [co, pu, mao.dedos[1][2].b, mao.dedos[2][2].b, mao.dedos[4][2].b, mao.dedos[0][2].b, o + (co - o) * 0.3];
            let (mn, mx) = caixa_de(&pts, 0.062);
            let m = malhar(&braco, mn, mx, 0.0048 * grao.min(1.2));
            pinta(b, &m, mpeito, MAT_PELE, 0.5, |x, _| {
                let verm = hex("#E2664E");
                let mut c = v.pele;
                c = c.lerp(verm, 0.16 * (-((x - co).length() / 0.05).powi(2)).exp());
                for d in &mao.dedos {
                    c = c.lerp(verm, 0.20 * (-((x - d[2].b).length() / 0.018).powi(2)).exp());
                    c = c.lerp(verm, 0.10 * (-((x - d[0].b).length() / 0.014).powi(2)).exp());
                }
                c = c.lerp(hex("#F9CDB8"), 0.85 * mao.unha(x));
                (c, v3(x.x * s, x.y, x.z))
            });
        }
        // pescoço
        let mc = peito * Mat4::from_translation(v3(0.0, PESC + g.alto, 0.0)) * Mat4::from_rotation_y(p.cab.y) * Mat4::from_rotation_x(p.cab.x) * Mat4::from_rotation_z(p.cab.z) * Mat4::from_translation(v3(0.0, CAB, 0.02));
        let nuca = inv.transform_point3(mc.transform_point3(v3(0.0, -0.13, -0.035)));
        let fino = g.pesc;
        let pesc = |x: Vec3| smin(cone(x, v3(0.0, 0.42, -0.012), nuca, 0.074 * fino, 0.068 * fino).0, cone(x, v3(-0.11, 0.425, -0.01), v3(0.11, 0.425, -0.01), 0.045, 0.045).0, 0.06);
        let m = malhar(&pesc, v3(-0.18, 0.36, -0.13), v3(0.18, 0.86, 0.14), 0.0072);
        pinta(b, &m, peito, MAT_PELE, 0.5, |x, _| (v.pele, x));

        // ---------- camiseta: tronco e mangas numa peça só ----------
        let barra = -0.085;
        let camisa = |x: Vec3, casca: bool| -> f32 {
            let rx = perfil(&[(-0.10, 0.205), (0.06, 0.188), (0.22, 0.192), (0.345, 0.198), (0.425, 0.160), (0.485, 0.096), (0.53, 0.082)], x.y) * perfil(&[(-0.10, 0.12 + 0.88 * g.quad), (0.0, 0.08 + 0.92 * g.quad), (0.13, g.cint), (0.32, g.peito), (0.44, 1.0)], x.y);
            let rz = perfil(&[(-0.10, 0.160), (0.08, 0.146), (0.26, 0.146), (0.40, 0.118), (0.485, 0.088), (0.53, 0.082)], x.y) * perfil(&[(-0.10, 0.14 + 0.88 * g.quad), (0.0, 0.10 + 0.90 * g.quad), (0.13, 0.35 + 0.65 * g.cint), (0.30, 0.5 + 0.5 * g.peito), (0.44, 1.0)], x.y);
            let q = v3(x.x / rx, 0.0, (x.z - 0.004) / rz);
            let l = q.length();
            // seção um pouco retangular: mais tronco, menos tubo
            let l4 = (q.x.powi(4) + q.z.powi(4)).powf(0.25);
            let mut d = (l * 0.6 + l4 * 0.4 - 1.0) * rz.min(rx) * 0.94;
            d = d.max(x.y - 0.56);
            let nz = ruido3(x * 8.5 + v3(1.7, 0.0, 0.0));
            let mut sulco = 0.0;
            for (o, co, _, _, s, sobe) in &br {
                let eixo = (*co - *o).normalize();
                let fim = *o + eixo * 0.150;
                let (dm, t) = cone(x, *o - v3(s * 0.03, 0.0, 0.0), fim, 0.074 * (0.4 + 0.6 * g.braco), 0.077 * (0.4 + 0.6 * g.braco));
                // a manga é cortada e oca antes de se juntar ao tronco: braço junto do corpo não come o tecido
                let al = (x - *o).dot(eixo);
                let mut dm = dm + 0.0022 * (-((al - 0.133) / 0.0022).powi(2)).exp();
                if casca { dm = dm.max(al - 0.150).max(-((dm + 0.017).max(0.095 - al))); }
                d = smin(d, dm, 0.055 - 0.050 * ss(0.03, 0.11, al));
                // dobras que nascem da axila e abrem para o peito e para a manga
                let ax = v3(s * 0.165 * g.ombro, 0.300 + 0.05 * sobe, 0.0);
                let r = x - ax;
                let ang = r.y.atan2(-r.x * s);
                let dist = r.length();
                let forca = ss(0.06, 0.12, dist) * ss(0.22, 0.10, dist);
                sulco += 0.0020 * (ang * 5.0 + nz * 1.6 + dist * 9.0).sin() * forca;
                let al = (x - *o).dot(eixo);
                sulco += 0.0045 * (al * 85.0 + nz * 3.0 + x.z * 20.0).sin() * ss(0.05, 0.09, al) * ss(0.145, 0.12, al) * t;
            }
            // tecido que assenta na cintura
            let cint = ss(0.17, 0.02, x.y) * ss(barra - 0.01, barra + 0.05, x.y);
            sulco += 0.0068 * (x.y * 56.0 + (x.x * 7.0 + p.inclina * 4.0 + p.torce * x.x * 40.0).sin() * 1.5 + nz * 2.6).sin() * cint;
            sulco += 0.0040 * (x.x * 34.0 + nz * 3.0 + x.y * 9.0).sin() * ss(0.30, 0.10, x.y);
            d += sulco * g.dobra;
            if casca {
                // bainhas com costura
                let bh = barra + 0.010 * nz;
                d += 0.0022 * (-((x.y - bh - 0.022) / 0.0022).powi(2)).exp();
                d = d.max(bh - x.y);
                // por dentro é vazia
                let oco = d + 0.018;
                let abre = x.y - (barra + 0.05);
                d = d.max(-(oco.max(abre)));
                // decote
                d = d.max((x.y - 0.492 + 0.16 * x.z).min(0.125 - v3(x.x, 0.0, x.z).length()));
            }
            d
        };
        let mut pts = vec![v3(-0.22, barra, -0.17), v3(0.22, 0.52, 0.17)];
        for (o, co, _, _, _, _) in &br { pts.push(*o + (*co - *o).normalize() * 0.15); }
        let (mn, mx) = caixa_de(&pts, 0.10);
        let m = malhar(&|x| camisa(x, true), mn, mx, 0.0048 * grao.min(1.15));
        pinta(b, &m, peito, MAT_MALHA, 0.85, |x, _| {
            let mut c = v.camisa;
            let mut loc = x;
            let borda_m = if v.anime.is_some() { 0.0032 } else { 0.0012 };
            for (o, co, _, _, s, _) in &br {
                let eixo = (*co - *o).normalize();
                let al = (x - *o).dot(eixo);
                // manga raglã: a costura vai da axila até a gola
                let axila = 0.300;
                let manga = (x.x * s - (0.166 * g.ombro - (x.y - axila) * 0.42 * g.ombro)).min((x.y - axila) * 0.9 + (x.x * s - 0.166 * g.ombro).max(0.0) * 3.0).max((al - 0.06).min(0.096 - (x - *o - eixo * al).length()).min(x.x * s - 0.200 * g.ombro));
                c = c.lerp(v.manga, ss(-borda_m, borda_m, manga));
                if al > 0.03 { loc = v3((x - *o - eixo * al).length() * 0.0 + x.z, al, x.x - eixo.x * al); }
                if v.anime.is_none() { c *= 1.0 - 0.40 * (-(manga / 0.0030).powi(2)).exp(); }
                c *= 1.0 - 0.22 * (-((al - 0.133) / 0.0026).powi(2)).exp() * ss(0.115, 0.105, (x - *o - eixo * al).length());
            }
            c *= 1.0 - 0.22 * (-((x.y - barra - 0.022 - 0.010 * ruido3(x * 8.5 + v3(1.7, 0.0, 0.0))) / 0.0026).powi(2)).exp();
            (c, loc)
        });
        // gola de ribana
        let mut mg = Mesh::default();
        let mut tg = vec![];
        let anel: Vec<Vec3> = (0..=64).map(|i| { let a = i as f32 / 64.0 * TAU; let (s, c) = a.sin_cos(); let z = 0.094 * s; v3(0.099 * c, 0.490 - 0.16 * z, z) }).collect();
        let rg = if v.anime.is_some() { 0.0085 } else { 0.0125 };
        tubo(&mut mg, &mut tg, &anel, Vec3::Y, |_| rg, 1.45, 0.0, 14);
        pinta(b, &mg, peito, MAT_MALHA, 0.85, |x, _| { let a = x.z.atan2(x.x); (v.gola * (0.92 + if v.anime.is_some() { 0.0 } else { 0.10 * (a * 75.0).sin() }), x) });

        if let Some(esc) = v.anime {
            crate::anime::cabeca(b, v, p, mc * Mat4::from_translation(v3(0.0, -0.215 * (1.0 - esc) - 0.055, 0.0)) * Mat4::from_scale(Vec3::splat(esc)), tempo);
            return;
        }
        cabeca(b, v, p, mc, &self.cab, peito);
    }
}

fn caixa_de(pts: &[Vec3], folga: f32) -> (Vec3, Vec3) {
    let mn = pts.iter().fold(Vec3::MAX, |a, &b| a.min(b)) - Vec3::splat(folga);
    let mx = pts.iter().fold(Vec3::MIN, |a, &b| a.max(b)) + Vec3::splat(folga);
    (mn, mx)
}
/// dois ossos até o alvo; devolve (junta do meio, ponta)
pub fn ik(a: Vec3, alvo: Vec3, l1: f32, l2: f32, polo: Vec3) -> (Vec3, Vec3) {
    let d = alvo - a;
    let l = d.length().clamp((l1 - l2).abs() + 0.02, (l1 + l2) * 0.999);
    let u = d.normalize_or(Vec3::NEG_Y);
    let x = (l1 * l1 - l2 * l2 + l * l) / (2.0 * l);
    let h = (l1 * l1 - x * x).max(0.0).sqrt();
    let w = (polo - u * polo.dot(u)).normalize_or(Vec3::Z);
    (a + u * x + w * h, a + u * l)
}

// ------------------------------------------------------------------ tênis (pé esquerdo, sola em y=0)
pub fn tenis(det: Vec3, base: Vec3) -> Vec<(Mesh, u8, f32, Vec<Vec3>, Vec<Vec3>)> {
    let planta = |p: Vec3, f: f32| { let (d, _) = cone(v3(p.x - 0.006 * ss(0.0, 0.12, p.z), 0.0, p.z), v3(-0.002, 0.0, -0.062), v3(0.004, 0.0, 0.108), 0.052 + f, 0.064 + f); d };
    let sola = |p: Vec3| {
        let bico = 0.012 * ss(0.09, 0.18, p.z);
        let d = v3(planta(p, 0.004), (p.y - 0.020 - bico).abs() - 0.017, 0.0);
        let mut r = v3(d.x.max(0.0), d.y.max(0.0), 0.0).length() + d.x.max(d.y).min(0.0) - 0.004;
        r += 0.0018 * (-((p.y - 0.026 - bico) / 0.0022).powi(2)).exp();
        r
    };
    let cabedal = |p: Vec3| {
        let mut d = cone(p, v3(-0.002, 0.070, -0.052), v3(0.0, 0.098, -0.030), 0.054, 0.052).0;
        d = smin(d, elip(p, v3(0.004, 0.044, 0.100), v3(0.063, 0.050, 0.078)), 0.05);
        d = smin(d, cone(p, v3(0.0, 0.098, -0.01), v3(0.003, 0.058, 0.09), 0.046, 0.044).0, 0.04);
        d = d.max(planta(p, 0.001)).max(0.024 - p.y);
        d = d.max(p.y - 0.128 - 0.25 * (p.z + 0.03).abs());
        // recorte da biqueira
        d += 0.0022 * (-(((p.z - 0.108 + p.x * p.x * 6.0) / 0.0028).powi(2))).exp();
        d = ssub(d, cone(p, v3(0.0, 0.11, -0.03), v3(0.0, 0.17, -0.035), 0.041, 0.045).0, 0.012);
        d
    };
    let (mn, mx) = (v3(-0.10, -0.012, -0.14), v3(0.10, 0.175, 0.20));
    let branco = hex("#E4E1DA");
    let mut out = Vec::new();
    let mut poe = |m: Mesh, mat: u8, r: f32, f: &dyn Fn(Vec3) -> Vec3| { let c = m.p.iter().map(|&p| f(p)).collect(); let l = m.p.clone(); out.push((m, mat, r, l, c)); };
    poe(malhar(&sola, mn, mx, 0.004), MAT_LISO, 0.6, &|p| if p.y < 0.012 { hex("#C9C5BC") } else { branco });
    poe(malhar(&cabedal, mn, mx, 0.004), MAT_LISO, 0.62, &|p| {
        let biq = ss(0.106, 0.110, p.z + p.x * p.x * 6.0);
        let calc = ss(-0.070, -0.074, p.z);
        // faixa lateral inclinada, sem logotipo
        let fx = p.z - (p.y - 0.06) * 0.55;
        let faixa = ss(0.010, 0.013, fx) * ss(0.034, 0.031, fx) * ss(0.030, 0.034, p.x.abs()) * ss(0.036, 0.040, p.y);
        base.lerp(hex("#DAD7D0"), biq * 0.5).lerp(det, calc.max(faixa))
    });
    // cadarço
    let (mut m, mut t) = (Mesh::default(), vec![]);
    let peito = |x: f32, z: f32| { let mut y = 0.2; for _ in 0..30 { y -= cabedal(v3(x, y, z)) * 0.7; } v3(x, y + 0.003, z) };
    for i in 0..4 {
        let z0 = 0.020 + i as f32 * 0.020;
        for s in [1.0f32, -1.0] {
            let e: Vec<Vec3> = (0..=8).map(|k| { let u = k as f32 / 8.0 * 2.0 - 1.0; peito(u * 0.027 * s, z0 + u * 0.009) + v3(0.0, if s > 0.0 { 0.002 } else { 0.0 }, 0.0) }).collect();
            tubo(&mut m, &mut t, &e, Vec3::Y, |_| 0.0048, 0.55, 0.0, 8);
        }
    }
    for s in [1.0f32, -1.0] {
        let c = peito(0.0, 0.014) + v3(0.0, 0.004, 0.0);
        let e: Vec<Vec3> = (0..=14).map(|k| { let a = k as f32 / 14.0 * TAU; c + v3(s * 0.020 * (1.0 - a.cos()), 0.004 + 0.007 * (a * 0.5).sin(), 0.013 * a.sin() + 0.008 * (1.0 - a.cos()) * 0.5) }).collect();
        tubo(&mut m, &mut t, &e, Vec3::Y, |_| 0.0042, 0.8, 0.0, 8);
    }
    poe(m, MAT_LISO, 0.8, &|_| hex("#FBFAF6"));
    // meia
    let meia = |p: Vec3| cone(p, v3(0.0, 0.09, -0.032), v3(0.0, 0.175, -0.030), 0.040, 0.044).0 + 0.0012 * (p.x.atan2(p.z + 0.03) * 34.0).sin();
    poe(malhar(&meia, v3(-0.07, 0.05, -0.11), v3(0.07, 0.24, 0.05), 0.004), MAT_LISO, 0.9, &|_| hex("#F2F0EC"));
    out
}
