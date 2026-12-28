//! Rasterizador em CPU, paralelo por faixas (rayon).
//! Passos por quadro: sombra (mapa de profundidade ortográfico) -> buffer de visibilidade
//! (id do triângulo + baricêntricas, com antisserrilhado por superamostragem) -> oclusão de ambiente
//! em espaço de tela -> luz (sol com sombra macia, céu/chão, recorte, brilho especular de plástico)
//! -> tom fílmico, cor e vinheta -> reduz para a resolução final.
use glam::{Mat4, Vec3, Vec4};
use rayon::prelude::*;

#[derive(Clone, Copy)]
pub struct Tri {
    pub p: [Vec3; 3],
    pub n: [Vec3; 3],
    pub c: [Vec3; 3],
    /// aspereza (0 = espelho, 1 = fosco)
    pub rough: f32,
    /// brilho próprio (0..1), para partículas/brilhos
    pub emit: f32,
    pub sombra: bool,
    /// tipo de material (ver MAT_*)
    pub mat: u8,
    /// coordenada local (trama do tecido, olho, casca) ou direção do fio (cabelo)
    pub loc: [Vec3; 3],
    /// peça a que pertence (o traço do modo anime separa peças vizinhas)
    pub parte: u32,
}
pub const MAT_LISO: u8 = 0;
pub const MAT_PELE: u8 = 1;
pub const MAT_MALHA: u8 = 2;
pub const MAT_CABELO: u8 = 3;
pub const MAT_OLHO: u8 = 4;
pub const MAT_JEANS: u8 = 5;
pub const MAT_PERA: u8 = 6;
pub const MAT_VIDRO: u8 = 7;
/// só no modo anime: rosto desenhado por pixel e mecha chapada
pub const MAT_ROSTO: u8 = 8;
pub const MAT_MECHA: u8 = 9;

pub struct Camera {
    pub pos: Vec3,
    pub alvo: Vec3,
    pub fov_y: f32,
    pub roll: f32,
}

impl Camera {
    pub fn view(&self) -> Mat4 {
        let f = (self.alvo - self.pos).normalize();
        let up = Mat4::from_axis_angle(f, self.roll).transform_vector3(Vec3::Y);
        Mat4::look_at_rh(self.pos, self.alvo, up)
    }
}

pub struct Luz {
    pub sol_dir: Vec3, // direção PARA o sol
    pub sol_cor: Vec3,
    pub recorte_dir: Vec3,
    pub recorte_cor: Vec3,
    pub ceu: Vec3,
    pub chao: Vec3,
    pub fundo_topo: Vec3,
    pub fundo_base: Vec3,
    /// centro e raio da área coberta pela sombra
    pub sombra_centro: Vec3,
    pub sombra_raio: f32,
}

pub struct Config {
    pub w: usize,
    pub h: usize,
    /// superamostragem por eixo (2 = 4 amostras por pixel)
    pub ss: usize,
    pub sombra_res: usize,
    pub ao: bool,
}

#[derive(Clone, Copy)]
pub struct RT {
    x: [f32; 3],
    y: [f32; 3],
    iw: [f32; 3],
    b: [Vec3; 3],
    pub id: u32,
}

#[derive(Clone, Copy)]
pub struct Px {
    pub iw: f32,
    pub id: u32,
    pub b1: f32,
    pub b2: f32,
}
const VAZIO: Px = Px { iw: 0.0, id: u32::MAX, b1: 0.0, b2: 0.0 };
const FAIXA: usize = 16;

/// recorta o triângulo contra o plano próximo (w > near), devolve polígono com baricêntricas originais
fn clip_near(c: [Vec4; 3], near: f32) -> Vec<(Vec4, Vec3)> {
    let bs = [Vec3::X, Vec3::Y, Vec3::Z];
    let mut out = Vec::with_capacity(4);
    for i in 0..3 {
        let (a, ba) = (c[i], bs[i]);
        let (b, bb) = (c[(i + 1) % 3], bs[(i + 1) % 3]);
        let ina = a.w > near;
        let inb = b.w > near;
        if ina {
            out.push((a, ba));
        }
        if ina != inb {
            let t = (near - a.w) / (b.w - a.w);
            out.push((a + (b - a) * t, ba + (bb - ba) * t));
        }
    }
    out
}

pub fn setup(tris: &[Tri], vp: Mat4, w: usize, h: usize, cull: bool) -> Vec<RT> {
    let (wf, hf) = (w as f32, h as f32);
    const BLOCO: usize = 2048;
    let partes: Vec<Vec<RT>> = tris
        .par_chunks(BLOCO)
        .enumerate()
        .map(|(ci, bloco)| {
            let mut res = Vec::with_capacity(bloco.len());
            for (k, t) in bloco.iter().enumerate() {
            let id = ci * BLOCO + k;
            let c = [vp * t.p[0].extend(1.0), vp * t.p[1].extend(1.0), vp * t.p[2].extend(1.0)];
            let poly: Vec<(Vec4, Vec3)> = if c.iter().all(|v| v.w > 0.01) {
                vec![(c[0], Vec3::X), (c[1], Vec3::Y), (c[2], Vec3::Z)]
            } else {
                clip_near(c, 0.01)
            };
            if poly.len() < 3 {
                continue;
            }
            let sc: Vec<(f32, f32, f32, Vec3)> = poly
                .iter()
                .map(|(v, b)| {
                    let iw = 1.0 / v.w;
                    ((v.x * iw * 0.5 + 0.5) * wf, (0.5 - v.y * iw * 0.5) * hf, iw, *b)
                })
                .collect();
            for k in 1..sc.len() - 1 {
                let (a, b, cc) = (sc[0], sc[k], sc[k + 1]);
                let area = (b.0 - a.0) * (cc.1 - a.1) - (b.1 - a.1) * (cc.0 - a.0);
                // tela com y para baixo: frente = área negativa
                if cull && area >= 0.0 {
                    continue;
                }
                if area.abs() < 1e-9 {
                    continue;
                }
                let xmin = a.0.min(b.0).min(cc.0);
                let xmax = a.0.max(b.0).max(cc.0);
                let ymin = a.1.min(b.1).min(cc.1);
                let ymax = a.1.max(b.1).max(cc.1);
                if xmax < 0.0 || ymax < 0.0 || xmin > wf || ymin > hf {
                    continue;
                }
                res.push(RT { x: [a.0, b.0, cc.0], y: [a.1, b.1, cc.1], iw: [a.2, b.2, cc.2], b: [a.3, b.3, cc.3], id: id as u32 });
            }
            }
            res
        })
        .collect();
    partes.concat()
}

fn bin(rts: &[RT], h: usize) -> Vec<Vec<u32>> {
    let nf = h.div_ceil(FAIXA);
    let mut bins = vec![Vec::new(); nf];
    for (i, t) in rts.iter().enumerate() {
        let ymin = t.y[0].min(t.y[1]).min(t.y[2]).max(0.0);
        let ymax = t.y[0].max(t.y[1]).max(t.y[2]).min(h as f32 - 1.0);
        if ymax < ymin {
            continue;
        }
        let f0 = (ymin as usize) / FAIXA;
        let f1 = (ymax as usize) / FAIXA;
        for f in f0..=f1.min(nf - 1) {
            bins[f].push(i as u32);
        }
    }
    bins
}

/// para a linha py: baricêntricas lineares em x (w_i = a_i*x + b_i) e o intervalo de x onde todas são >= 0
#[inline]
fn span(t: &RT, inv: f32, py: f32, xmin: usize, xmax: usize) -> Option<(usize, usize, [f32; 3], [f32; 3])> {
    let a = [(t.y[1] - t.y[2]) * inv, (t.y[2] - t.y[0]) * inv, (t.y[0] - t.y[1]) * inv];
    let w0 = ((t.x[1]) * (t.y[2] - py) - (t.y[1] - py) * (t.x[2])) * inv;
    let w1 = ((t.x[2]) * (t.y[0] - py) - (t.y[2] - py) * (t.x[0])) * inv;
    let b = [w0, w1, 1.0 - w0 - w1];
    let (mut lo, mut hi) = (xmin as f32 + 0.5, xmax as f32 + 0.5);
    for i in 0..3 {
        if a[i].abs() < 1e-12 {
            if b[i] < -1e-6 {
                return None;
            }
        } else {
            let r = -b[i] / a[i];
            if a[i] > 0.0 { lo = lo.max(r) } else { hi = hi.min(r) }
        }
    }
    if hi < lo {
        return None;
    }
    let x0 = (lo - 0.5).ceil().max(xmin as f32) as usize;
    let x1 = (hi - 0.5).floor().min(xmax as f32);
    if x1 < x0 as f32 {
        return None;
    }
    Some((x0, x1 as usize, a, b))
}

/// rasteriza visibilidade: maior 1/w vence (mais perto)
pub fn raster_vis(rts: &[RT], w: usize, h: usize) -> Vec<Px> {
    let bins = bin(rts, h);
    let mut buf = vec![VAZIO; w * h];
    buf.par_chunks_mut(w * FAIXA).enumerate().for_each(|(f, chunk)| {
        let y0 = f * FAIXA;
        let rows = chunk.len() / w;
        for &ti in &bins[f] {
            let t = &rts[ti as usize];
            let xmin = (t.x[0].min(t.x[1]).min(t.x[2]).floor().max(0.0)) as usize;
            let xmax = (t.x[0].max(t.x[1]).max(t.x[2]).ceil() as isize).min(w as isize - 1);
            if xmax < 0 {
                continue;
            }
            let xmax = xmax as usize;
            let ylo = (t.y[0].min(t.y[1]).min(t.y[2]).floor().max(y0 as f32)) as usize;
            let yhi = ((t.y[0].max(t.y[1]).max(t.y[2]).ceil()) as usize).min(y0 + rows - 1);
            let area = (t.x[1] - t.x[0]) * (t.y[2] - t.y[0]) - (t.y[1] - t.y[0]) * (t.x[2] - t.x[0]);
            let inv = 1.0 / area;
            for y in ylo..=yhi {
                let py = y as f32 + 0.5;
                let row = &mut chunk[(y - y0) * w..(y - y0 + 1) * w];
                let Some((xa, xb, a, bb)) = span(t, inv, py, xmin, xmax) else { continue };
                for x in xa..=xb {
                    let px = x as f32 + 0.5;
                    let w0 = (a[0] * px + bb[0]).max(0.0);
                    let w1 = (a[1] * px + bb[1]).max(0.0);
                    let w2 = (a[2] * px + bb[2]).max(0.0);
                    let iw = w0 * t.iw[0] + w1 * t.iw[1] + w2 * t.iw[2];
                    let cell = &mut row[x];
                    if iw > cell.iw {
                        let b = (t.b[0] * (w0 * t.iw[0]) + t.b[1] * (w1 * t.iw[1]) + t.b[2] * (w2 * t.iw[2])) / iw;
                        *cell = Px { iw, id: t.id, b1: b.y, b2: b.z };
                    }
                }
            }
        }
    });
    buf
}

/// mapa de sombra ortográfico: guarda a profundidade (distância ao longo da luz)
pub struct Sombra {
    vp: Mat4,
    res: usize,
    d: Vec<f32>,
    pub texel_mundo: f32,
}

pub fn raster_sombra(tris: &[Tri], luz: &Luz, res: usize) -> Sombra {
    let r = luz.sombra_raio;
    let eye = luz.sombra_centro + luz.sol_dir * 30.0;
    let view = Mat4::look_at_rh(eye, luz.sombra_centro, Vec3::Y);
    let proj = Mat4::orthographic_rh_gl(-r, r, -r, r, 1.0, 60.0);
    let vp = proj * view;
    let so: Vec<Tri> = tris.iter().filter(|t| t.sombra && t.mat != MAT_VIDRO).copied().collect();
    // sem descarte de face: peças finas também fazem sombra
    let rts = setup(&so, vp, res, res, false);
    let bins = bin(&rts, res);
    let mut d = vec![f32::MAX; res * res];
    // profundidade linear da luz em [0,1] (ortográfica: iw = 1, usamos z do clip)
    let zs: Vec<[f32; 3]> = so.iter().map(|t| [0, 1, 2].map(|k| (vp * t.p[k].extend(1.0)).z)).collect();
    d.par_chunks_mut(res * FAIXA).enumerate().for_each(|(f, chunk)| {
        let y0 = f * FAIXA;
        let rows = chunk.len() / res;
        for &ti in &bins[f] {
            let t = &rts[ti as usize];
            let z = zs[t.id as usize];
            let xmin = (t.x[0].min(t.x[1]).min(t.x[2]).floor().max(0.0)) as usize;
            let xmax = ((t.x[0].max(t.x[1]).max(t.x[2]).ceil()) as isize).min(res as isize - 1);
            if xmax < 0 {
                continue;
            }
            let ylo = (t.y[0].min(t.y[1]).min(t.y[2]).floor().max(y0 as f32)) as usize;
            let yhi = ((t.y[0].max(t.y[1]).max(t.y[2]).ceil()) as usize).min(y0 + rows - 1);
            let area = (t.x[1] - t.x[0]) * (t.y[2] - t.y[0]) - (t.y[1] - t.y[0]) * (t.x[2] - t.x[0]);
            let inv = 1.0 / area;
            for y in ylo..=yhi {
                let py = y as f32 + 0.5;
                let Some((xa, xb, a, bb)) = span(t, inv, py, xmin, xmax as usize) else { continue };
                for x in xa..=xb {
                    let px = x as f32 + 0.5;
                    let w0 = a[0] * px + bb[0];
                    let w1 = a[1] * px + bb[1];
                    let w2 = a[2] * px + bb[2];
                    let b = t.b[0] * w0 + t.b[1] * w1 + t.b[2] * w2;
                    let zz = z[0] * b.x + z[1] * b.y + z[2] * b.z;
                    let cell = &mut chunk[(y - y0) * res + x];
                    if zz < *cell {
                        *cell = zz;
                    }
                }
            }
        }
    });
    Sombra { vp, res, d, texel_mundo: 2.0 * r / res as f32 }
}

impl Sombra {
    /// sombra macia: PCF 4x4 com filtro bilinear (0 = sombra total, 1 = sol)
    pub fn luz(&self, p: Vec3) -> f32 {
        let c = self.vp * p.extend(1.0);
        let u = (c.x * 0.5 + 0.5) * self.res as f32 - 0.5;
        let v = (0.5 - c.y * 0.5) * self.res as f32 - 0.5;
        let z = c.z - 0.00022;
        let r = self.res as isize;
        let (fu, fv) = (u.floor(), v.floor());
        let (au, av) = (u - fu, v - fv);
        let (iu, iv) = (fu as isize, fv as isize);
        let mut acc = 0.0;
        // grade 5x5 de testes, pesos bilineares nas bordas -> janela 4x4 suave
        for dy in -2..=2isize {
            let wy = if dy == -2 { 1.0 - av } else if dy == 2 { av } else { 1.0 };
            for dx in -2..=2isize {
                let wx = if dx == -2 { 1.0 - au } else if dx == 2 { au } else { 1.0 };
                let (x, y) = (iu + dx, iv + dy);
                let lit = if x < 0 || y < 0 || x >= r || y >= r { 1.0 } else if self.d[(y * r + x) as usize] >= z { 1.0 } else { 0.0 };
                acc += lit * wx * wy;
            }
        }
        acc / 16.0
    }
}

fn passo(a: f32, b: f32, x: f32) -> f32 {
    crate::sdf::ss(a, b, x)
}

/// detalhe fino por pixel: trama da malha, sarja do jeans, pintas da pera, íris
fn detalhe(mat: u8, n: Vec3, alb: Vec3, lo: Vec3, px: f32) -> (Vec3, Vec3) {
    use crate::sdf::ruido3;
    match mat {
        MAT_PELE => {
            let f = 1.0 - passo(0.0006, 0.002, px);
            let m = ruido3(lo * 26.0) * 0.025 + ruido3(lo * 420.0) * 0.035 * f;
            (n, alb * (1.0 + m))
        }
        MAT_MALHA => {
            // malha de camiseta: colunas em V
            let f = 1.0 - passo(0.0003, 0.0007, px);
            let u = (lo.x + lo.z) * 1300.0;
            let v = lo.y * 1300.0 + (u.sin()).abs() * 1.4;
            let alt = u.sin() * 0.5 + v.sin() * 0.5;
            let mescla = ruido3(lo * Vec3::new(90.0, 380.0, 90.0)) * 0.05 + ruido3(lo * 9.0) * 0.03;
            ((n + Vec3::new(u.cos(), v.cos(), 0.0) * 0.10 * f).normalize(), alb * (1.0 + alt * 0.05 * f + mescla))
        }
        MAT_JEANS => {
            let f = 1.0 - passo(0.0004, 0.0012, px);
            let d = ((lo.x + lo.z) * 0.8 + lo.y) * 1200.0;
            let fio = ruido3(lo * Vec3::new(330.0, 24.0, 330.0));
            let gasto = ruido3(lo * 7.0) * 0.06;
            ((n + Vec3::new(d.cos(), d.cos(), 0.0) * 0.12 * f).normalize(), alb * (1.0 + d.sin() * 0.14 * f + fio * 0.12 * (0.35 + 0.65 * f) + gasto))
        }
        MAT_PERA => {
            // casca: pintinhas (lenticelas) e mancha suave
            let q = lo * 26.0;
            let c = q.floor();
            let mut pinta = 0.0f32;
            for i in 0..27 {
                let g = c + Vec3::new((i % 3) as f32 - 1.0, (i / 3 % 3) as f32 - 1.0, (i / 9) as f32 - 1.0);
                let j = Vec3::new(ruido3(g * 7.31), ruido3(g * 5.17 + 9.0), ruido3(g * 3.73 + 4.0)) * 0.5 + 0.5;
                let raio = 0.09 + 0.12 * (ruido3(g * 9.7) * 0.5 + 0.5);
                pinta = pinta.max(1.0 - passo(raio * 0.6, raio, (g + j - q).length()));
            }
            let m = ruido3(lo * 5.0) * 0.05 + ruido3(lo * 17.0) * 0.03;
            (n, (alb * (1.0 + m)).lerp(Vec3::new(0.36, 0.17, 0.02), pinta * 0.55))
        }
        MAT_OLHO => {
            // lo = direção no globo (z = para onde olha); alb = cor da íris
            let d = lo.normalize_or_zero();
            let r = (d.x * d.x + d.y * d.y).sqrt();
            let ang = d.y.atan2(d.x);
            const RI: f32 = 0.63;
            const RP: f32 = 0.32;
            let aa = 0.02;
            let branco = Vec3::new(0.84, 0.82, 0.80).lerp(Vec3::new(0.80, 0.55, 0.48), passo(0.72, 1.0, r) * 0.5);
            let k = r / RI;
            let raios = ruido3(Vec3::new(ang.cos() * 9.0, ang.sin() * 9.0, k * 1.6)) * 0.5 + ruido3(Vec3::new(ang.cos() * 22.0, ang.sin() * 22.0, k * 2.5)) * 0.5;
            // íris côncava: mais clara embaixo, escura no alto
            let fundo = 1.0 + 0.75 * (-d.y / RI) * k;
            let mut iris = alb * (1.05 + raios * 0.5) * fundo;
            iris = iris.lerp(alb * 1.9 + Vec3::splat(0.04), (1.0 - passo(0.52, 0.78, k)) * 0.45);
            iris *= 1.0 - 0.78 * passo(0.80, 1.0, k);
            let iris = Vec3::splat(0.004).lerp(iris, passo(RP - aa, RP + aa, r));
            let mut c = if d.z > 0.0 { iris.lerp(branco, passo(RI - aa * 1.5, RI + aa * 1.5, r)) } else { branco };
            // sombra da pálpebra de cima
            c *= 1.0 - 0.35 * passo(0.1, 0.75, d.y);
            (n, c)
        }
        _ => (n, alb),
    }
}

fn aces(x: Vec3) -> Vec3 {
    let (a, b, c, d, e) = (2.51, 0.03, 2.43, 0.59, 0.14);
    ((x * (x * a + b)) / (x * (x * c + d) + e)).clamp(Vec3::ZERO, Vec3::ONE)
}
pub fn to_srgb(x: f32) -> f32 {
    if x <= 0.0031308 { x * 12.92 } else { 1.055 * x.powf(1.0 / 2.4) - 0.055 }
}

pub struct Quadro {
    pub rgb: Vec<u8>,
}

pub fn render(tris: &[Tri], cam: &Camera, luz: &Luz, cfg: &Config) -> Quadro {
    let (w, h) = (cfg.w * cfg.ss, cfg.h * cfg.ss);
    let aspect = cfg.w as f32 / cfg.h as f32;
    let proj = Mat4::perspective_rh_gl(cam.fov_y, aspect, 0.05, 200.0);
    let view = cam.view();
    let vp = proj * view;

    let perf = std::env::var("PERF").is_ok();
    let t0 = std::time::Instant::now();
    let sombra = raster_sombra(tris, luz, cfg.sombra_res);
    let t1 = t0.elapsed();
    let rts = setup(tris, vp, w, h, true);
    let (rvid, rts): (Vec<RT>, Vec<RT>) = rts.into_iter().partition(|r| tris[r.id as usize].mat == MAT_VIDRO);
    let vis = raster_vis(&rts, w, h);
    let vidro = if rvid.is_empty() { Vec::new() } else { raster_vis(&rvid, w, h) };
    let t2 = t0.elapsed();

    // posição e normal no mundo de uma amostra visível
    let geo = |px: &Px| -> (Vec3, Vec3, Vec3) {
        let t = &tris[px.id as usize];
        let b0 = 1.0 - px.b1 - px.b2;
        let p = t.p[0] * b0 + t.p[1] * px.b1 + t.p[2] * px.b2;
        let n = (t.n[0] * b0 + t.n[1] * px.b1 + t.n[2] * px.b2).normalize_or_zero();
        let c = t.c[0] * b0 + t.c[1] * px.b1 + t.c[2] * px.b2;
        (p, n, c)
    };

    // ---------- oclusão de ambiente em espaço de tela (na resolução final) ----------
    // metade da resolução final (o desfoque e a leitura bilinear escondem a diferença)
    let (aw, ah) = (cfg.w / 2, cfg.h / 2);
    let st = cfg.ss * 2;
    let mut ao = vec![1.0f32; aw * ah];
    if cfg.ao {
        let fpx = ah as f32 / (2.0 * (cam.fov_y * 0.5).tan());
        let fwd = (cam.alvo - cam.pos).normalize();
        // posições das amostras centrais (uma por pixel final)
        let pos: Vec<Option<(Vec3, Vec3)>> = (0..aw * ah)
            .into_par_iter()
            .map(|i| {
                let (x, y) = (i % aw, i / aw);
                let s = vis[(y * st + st / 2) * w + x * st + st / 2];
                if s.id == u32::MAX { None } else { let (p, n, _) = geo(&s); Some((p, n)) }
            })
            .collect();
        const K: usize = 12;
        const RAIO: f32 = 0.32;
        let raw: Vec<f32> = (0..aw * ah)
            .into_par_iter()
            .map(|i| {
                let Some((p, n)) = pos[i] else { return 1.0 };
                let (x, y) = ((i % aw) as f32, (i / aw) as f32);
                let z = (p - cam.pos).dot(fwd).max(0.05);
                let rpx = (RAIO * fpx / z).clamp(1.5, 45.0);
                // rotação intercalada 4x4 (o desfoque depois limpa o padrão)
                let rot = ((i % aw) % 4 * 4 + (i / aw) % 4) as f32 * (std::f32::consts::TAU / 16.0) * 0.618;
                let mut occ = 0.0;
                for k in 0..K {
                    let a = rot + k as f32 * 2.39996;
                    let rr = rpx * ((k as f32 + 0.5) / K as f32).sqrt();
                    let sx = (x + a.cos() * rr) as isize;
                    let sy = (y + a.sin() * rr) as isize;
                    if sx < 0 || sy < 0 || sx >= aw as isize || sy >= ah as isize {
                        continue;
                    }
                    if let Some((q, _)) = pos[sy as usize * aw + sx as usize] {
                        let v = q - p;
                        let d2 = v.length_squared();
                        let vn = v.dot(n);
                        occ += (vn / (d2.sqrt() + 1e-4) - 0.08).max(0.0) * (1.0 - d2 / (RAIO * RAIO * 4.0)).max(0.0);
                    }
                }
                (1.0 - 1.6 * occ / K as f32).clamp(0.0, 1.0)
            })
            .collect();
        // desfoque 5x5
        ao = (0..aw * ah)
            .into_par_iter()
            .map(|i| {
                let (x, y) = ((i % aw) as isize, (i / aw) as isize);
                let (mut s, mut c) = (0.0, 0.0);
                for dy in -1..=1isize {
                    for dx in -1..=1isize {
                        let (xx, yy) = (x + dx, y + dy);
                        if xx >= 0 && yy >= 0 && xx < aw as isize && yy < ah as isize {
                            s += raw[yy as usize * aw + xx as usize];
                            c += 1.0;
                        }
                    }
                }
                s / c
            })
            .collect();
    }

    let t3 = t0.elapsed();
    // ---------- luz, por amostra; tom fílmico por amostra; média por pixel ----------
    let ss = cfg.ss;
    let l = luz.sol_dir.normalize();
    let l2 = luz.recorte_dir.normalize();
        // tamanho de um pixel no mundo a 1 unidade de distância (para o detalhe fino sumir de longe sem piscar)
    let pix = 2.0 * (cam.fov_y * 0.5).tan() / cfg.h as f32;
    let cam_eixo = glam::Mat3::from_mat4(view).transpose();
    let sombrear = |s: &Px, yy: usize, a: f32| -> Vec3 {
                    if s.id == u32::MAX {
                        let k = yy as f32 / h as f32;
                        luz.fundo_topo.lerp(luz.fundo_base, k)
                    } else {
                        let t = &tris[s.id as usize];
                        let (p, n0, alb) = geo(&s);
                        let v = (cam.pos - p).normalize();
                        // normal virada para a câmera (peças finas)
                        let n = if n0.dot(v) < -0.2 { -n0 } else { n0 };

                        let lo = t.loc[0] * (1.0 - s.b1 - s.b2) + t.loc[1] * s.b1 + t.loc[2] * s.b2;
                        let (n, alb) = detalhe(t.mat, n, alb, lo, (cam.pos - p).length() * pix);
                        let ndl = n.dot(l);
                        let sh = if ndl > -0.3 { sombra.luz(p + n0 * sombra.texel_mundo * 1.5) } else { 0.0 };
                        let ndv = n.dot(v).max(0.0);
                        let hv = (l + v).normalize();
                        let hemi = luz.chao.lerp(luz.ceu, n.y * 0.5 + 0.5);
                        // luz que atravessa a pele: o vermelho avança para dentro da sombra
                        let wrap = match t.mat { MAT_PELE => Vec3::new(0.30, 0.20, 0.17), MAT_PERA => Vec3::new(0.3, 0.24, 0.1), MAT_MALHA | MAT_JEANS => Vec3::splat(0.2), _ => Vec3::splat(0.15) };
                        let mut difuso = ((Vec3::splat(ndl) + wrap) / (Vec3::ONE + wrap)).max(Vec3::ZERO);
                        difuso *= if t.mat == MAT_PELE { Vec3::new(sh.powf(0.78), sh.powf(0.97), sh) } else { Vec3::splat(sh) };
                        let rough = t.rough.clamp(0.08, 1.0);
                        let f0 = 0.04;
                        let brilho = |rough: f32| {
                            let alpha = rough * rough;
                            let pw = (2.0 / (alpha * alpha) - 2.0).clamp(2.0, 2000.0);
                            let fr = f0 + (1.0 - f0) * (1.0 - v.dot(hv).max(0.0)).powi(5);
                            (pw + 8.0) / (8.0 * std::f32::consts::PI) * n.dot(hv).max(0.0).powf(pw) * fr * ndl.max(0.0) * sh
                        };
                        let fres = f0 + (1.0 - f0) * (1.0 - ndv).powi(5);
                        // oclusão tinge de leve com a cor do próprio material (rebote)
                        let aoc = Vec3::splat(a).lerp(Vec3::ONE, 0.25) .lerp(Vec3::splat(a), 0.6);
                        let mut c = alb * (luz.sol_cor * difuso + hemi * aoc * (0.55 + 0.45 * a));
                        let rec = n.dot(l2).max(0.0);
                        c += luz.recorte_cor * rec * (1.0 - ndv).powf(1.5) * 1.4 * alb.max(Vec3::splat(if t.mat == MAT_CABELO { 0.05 } else { 0.35 })) * a;
                        match t.mat {
                            MAT_CABELO => {
                                // fio de cabelo: dois brilhos ao longo da mecha (Kajiya-Kay)
                                let tg = lo.normalize_or_zero();
                                let faixa = |desl: f32, e: f32| {
                                    let th = (tg + n * desl).normalize_or_zero().dot(hv);
                                    (1.0 - th * th).max(0.0).sqrt().powf(e)
                                };
                                let luzv = 0.25 + 0.75 * sh * passo(-0.2, 0.5, ndl);
                                c += luz.sol_cor * luzv * a * (Vec3::splat(0.022) * faixa(-0.12, 60.0) + alb * 0.8 * faixa(0.14, 16.0));
                            }
                            MAT_MALHA | MAT_JEANS => {
                                // penugem do tecido na borda
                                c += alb * hemi * (1.0 - ndv).powi(3) * 0.7 * a;
                            }
                            MAT_PELE => {
                                c += luz.sol_cor * (brilho(0.55) * 0.75 + brilho(0.36) * 0.12) + luz.ceu * fres * 0.22 * a;
                            }
                            MAT_OLHO => {
                                // córnea: reflexo nítido da janela, igual nos dois olhos
                                let r = (2.0 * n.dot(v) * n - v).normalize();
                                let dir = cam_eixo * Vec3::new(-0.42, 0.5, 0.75).normalize();
                                let dir2 = cam_eixo * Vec3::new(0.45, -0.4, 0.8).normalize();
                                c += Vec3::splat(2.4) * passo(0.93, 0.955, r.dot(dir)) + Vec3::splat(0.35) * passo(0.95, 0.985, r.dot(dir2)) + luz.ceu * fres * 0.5 * a;
                            }
                            _ => {
                                c += luz.sol_cor * brilho(rough) + luz.ceu * fres * (1.0 - rough) * 0.9 * a;
                            }
                        }
                        if t.emit > 0.0 {
                            c = c.lerp(alb * 1.6, t.emit);
                        }
                        c
                    }
        };
    // leitura bilinear da oclusão (meia resolução)
    let ao_em = |x: usize, y: usize| -> f32 {
        let fx = ((x as f32 + 0.5) * 0.5 - 0.5).clamp(0.0, (aw - 1) as f32);
        let fy = ((y as f32 + 0.5) * 0.5 - 0.5).clamp(0.0, (ah - 1) as f32);
        let (x0, y0) = (fx as usize, fy as usize);
        let (x1, y1) = ((x0 + 1).min(aw - 1), (y0 + 1).min(ah - 1));
        let (u, v) = (fx - x0 as f32, fy - y0 as f32);
        let a = ao[y0 * aw + x0] * (1.0 - u) + ao[y0 * aw + x1] * u;
        let b = ao[y1 * aw + x0] * (1.0 - u) + ao[y1 * aw + x1] * u;
        a * (1.0 - v) + b * v
    };
    let mut rgb = vec![0u8; cfg.w * cfg.h * 3];
    rgb.par_chunks_mut(cfg.w * 3).enumerate().for_each(|(y, row)| {
        for x in 0..cfg.w {
            let n = (ss * ss) as f32;
            let base = y * ss * w + x * ss;
            let id0 = vis[base].id;
            let (mut uniforme, mut sb1, mut sb2) = (true, 0.0, 0.0);
            for sy in 0..ss {
                for sx in 0..ss {
                    let s = &vis[base + sy * w + sx];
                    uniforme &= s.id == id0 && (vidro.is_empty() || vidro[base + sy * w + sx].id == u32::MAX);
                    sb1 += s.b1;
                    sb2 += s.b2;
                }
            }
            let mut acc = Vec3::ZERO;
            if uniforme {
                // pixel todo no mesmo triângulo: sombreia uma vez só no centro
                let s = Px { iw: 0.0, id: id0, b1: sb1 / n, b2: sb2 / n };
                acc = aces(sombrear(&s, y * ss + ss / 2, ao_em(x, y)) * 1.05) * n;
            } else {
                for sy in 0..ss {
                    for sx in 0..ss {
                        let i = base + sy * w + sx;
                        let mut c = sombrear(&vis[i], y * ss + sy, ao_em(x, y));
                        if !vidro.is_empty() && vidro[i].id != u32::MAX && vidro[i].iw > vis[i].iw {
                            // vidro: deixa passar quase tudo, com reflexo de janela e borda
                            let (p, n, tinta) = geo(&vidro[i]);
                            let v = (cam.pos - p).normalize();
                            let r = (2.0 * n.dot(v) * n - v).normalize();
                            let fr = 0.05 + 0.95 * (1.0 - n.dot(v).abs()).powi(4);
                            let faixa = passo(0.90, 0.97, r.dot(Vec3::new(-0.35, 0.45, 0.82).normalize()));
                            c = c * tinta + luz.ceu * fr * 0.8 + Vec3::splat(0.07 * faixa);
                        }
                        acc += aces(c * 1.05);
                    }
                }
            }
            let mut c = acc / (ss * ss) as f32;
            // cor: leve aquecimento e saturação; vinheta suave
            let luma = c.dot(Vec3::new(0.2126, 0.7152, 0.0722));
            c = Vec3::splat(luma).lerp(c, 1.10);
            c *= Vec3::new(1.03, 1.0, 0.96);
            let (u, vv) = (x as f32 / cfg.w as f32 - 0.5, y as f32 / cfg.h as f32 - 0.5);
            let vig = 1.0 - 0.32 * (u * u * 1.6 + vv * vv).powf(1.2);
            c *= vig;
            let o = x * 3;
            row[o] = (to_srgb(c.x.clamp(0.0, 1.0)) * 255.0 + 0.5) as u8;
            row[o + 1] = (to_srgb(c.y.clamp(0.0, 1.0)) * 255.0 + 0.5) as u8;
            row[o + 2] = (to_srgb(c.z.clamp(0.0, 1.0)) * 255.0 + 0.5) as u8;
        }
    });
    if perf {
        eprintln!("sombra {:?} vis {:?} ao {:?} luz {:?}", t1, t2 - t1, t3 - t2, t0.elapsed() - t3);
    }
    Quadro { rgb }
}
