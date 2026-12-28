//! Acabamento anime: sombra chapada em dois tons, traço colorido, fundo pintado, luz estourada e pétalas.
//! Usa a mesma malha, câmera e mapa de sombra do modo 3D; troca só o jeito de pintar.
use crate::anime::{pinta_rosto, RostoA};
use crate::pessoa::rnd;
use crate::raster::*;
use crate::sdf::{ruido3, ss};
use glam::{Mat4, Vec3};
use rayon::prelude::*;

// ------------------------------------------------------------------ fundo pintado
pub struct Fundo { pub w: usize, pub h: usize, px: Vec<Vec3> }

fn fbm(x: f32, y: f32, s: f32) -> f32 {
    (0..5).map(|o| { let k = (1 << o) as f32; let (sn, cs) = (0.5 + o as f32 * 1.1).sin_cos(); ruido3(Vec3::new((x * cs - y * sn) * k, (x * sn + y * cs) * k, s + o as f32 * 7.1)) / k }).sum::<f32>() * 0.55
}
fn desfoca(px: &mut Vec<Vec3>, w: usize, h: usize, r: usize) {
    if r == 0 { return; }
    let n = (2 * r + 1) as f32;
    let linha = |src: &[Vec3], w: usize| -> Vec<Vec3> {
        let mut out = vec![Vec3::ZERO; src.len()];
        out.par_chunks_mut(w).zip(src.par_chunks(w)).for_each(|(o, s)| {
            let em = |i: isize| s[i.clamp(0, w as isize - 1) as usize];
            let mut a: Vec3 = (-(r as isize)..=r as isize).map(em).sum();
            for x in 0..w { o[x] = a / n; a += em(x as isize + r as isize + 1) - em(x as isize - r as isize); }
        });
        out
    };
    let vira = |src: &[Vec3], w: usize, h: usize| -> Vec<Vec3> {
        let mut out = vec![Vec3::ZERO; src.len()];
        out.par_chunks_mut(h).enumerate().for_each(|(x, c)| for y in 0..h { c[y] = src[y * w + x]; });
        out
    };
    for _ in 0..3 { *px = linha(px, w); }
    let mut t = vira(px, w, h);
    for _ in 0..3 { t = linha(&t, h); }
    *px = vira(&t, h, w);
}

impl Fundo {
    pub fn vazio() -> Fundo { Fundo { w: 2, h: 2, px: vec![Vec3::ONE; 4] } }
    /// praça com ipê-rosa: céu, nuvens, morro, copa em pinceladas e chão com luz filtrada
    pub fn praca(sem: u32, desfoque: usize, tronco: f32) -> Fundo {
        use crate::cena::hex;
        let (w, h) = (1300usize, 2200usize);
        let s = sem as f32 * 3.7;
        let (c0, c1, c2) = (hex("#5FB4EA"), hex("#CBEBFA"), hex("#FFF6E6"));
        let hor = 0.70;
        let mut px: Vec<Vec3> = (0..w * h).into_par_iter().map(|i| {
            let (x, y) = ((i % w) as f32 / w as f32, (i / w) as f32 / h as f32);
            let k = y / hor;
            let mut c = if k < 0.6 { c0.lerp(c1, k / 0.6) } else { c1.lerp(c2, ((k - 0.6) / 0.4).min(1.0)) };
            let n = fbm(x * 3.2, y * 7.5, s) + 0.10 * (1.0 - (k - 0.45).abs() * 2.0);
            c = c.lerp(Vec3::splat(1.0), ss(0.06, 0.16, n) * 0.92);
            c = c.lerp(hex("#B9D3EC"), ss(0.20, 0.34, n) * 0.45);
            // morro distante
            let m = hor - 0.075 - 0.05 * fbm(x * 1.6, 0.3, s + 2.0);
            c = c.lerp(hex("#9CC9C4").lerp(hex("#CFE8DA"), ss(m, hor, y)), ss(m - 0.001, m + 0.001, y));
            if y > hor - 0.01 {
                let g = (y - hor) / (1.0 - hor);
                let z = 1.0 / (g + 0.08);
                let luz = fbm(x * 2.0 * z.min(9.0), z * 2.2, s + 5.0);
                let grama = hex("#A9D86B").lerp(hex("#5FA04E"), g).lerp(hex("#4E8C57"), ss(-0.02, 0.06, luz) * 0.75);
                c = c.lerp(grama, ss(-0.02, 0.02, g));
            }
            c
        }).collect();
        // pinceladas: disquinhos com tom conforme a posição na massa (luz do alto à esquerda)
        let mut disco = |cx: f32, cy: f32, r: f32, sq: f32, c: Vec3, a: f32| {
            let (x0, x1) = ((cx - r).max(0.0) as usize, ((cx + r).max(0.0) as usize).min(w - 1));
            let (y0, y1) = ((cy - r).max(0.0) as usize, ((cy + r).max(0.0) as usize).min(h - 1));
            for y in y0..=y1 { for x in x0..=x1 {
                let d = ((x as f32 - cx).powi(2) + ((y as f32 - cy) / sq).powi(2)).sqrt();
                let k = ss(r, r - 1.6, d) * a;
                if k > 0.0 { let p = &mut px[y * w + x]; *p = p.lerp(c, k); }
            } }
        };
        let (wf, hf) = (w as f32, h as f32);
        let massa = |disco: &mut dyn FnMut(f32, f32, f32, f32, Vec3, f32), id: u32, cx: f32, cy: f32, rx: f32, ry: f32, n: u32, tam: f32, tons: [&str; 4]| {
            let t = tons.map(hex);
            for i in 0..n {
                let (a, r) = (rnd(i, id) * 6.283, rnd(i, id + 1).sqrt());
                let ond = 1.0 + 0.25 * (a * 3.0 + id as f32).sin() + 0.12 * (a * 7.0).sin();
                let (dx, dy) = (a.cos() * r * ond, a.sin() * r * ond);
                // camadas: escuro primeiro, claro por último e mais no alto
                let f = i as f32 / n as f32;
                let alto = -dy * 0.6 - dx * 0.35 + (rnd(i, id + 2) - 0.5) * 0.7;
                let tom = if f < 0.35 { t[0] } else if f < 0.65 { t[1] } else if alto > 0.0 { if f > 0.88 && alto > 0.25 { t[3] } else { t[2] } } else { continue };
                disco(cx + dx * rx, cy + dy * ry, tam * (0.6 + 0.8 * rnd(i, id + 3)) * (1.2 - 0.4 * f), 0.8, tom, 0.95);
            }
        };
        let verde = ["#3E7F5B", "#5DA562", "#8FCB6C", "#D3EE94"];
        for i in 0..9u32 {
            massa(&mut disco, 100 + i * 7 + sem, wf * (i as f32 / 8.0), hf * (hor - 0.045 - 0.03 * rnd(i, 50 + sem)), wf * 0.11, hf * 0.045, 900, 11.0, verde);
        }
        // tronco e galhos
        let galho = |disco: &mut dyn FnMut(f32, f32, f32, f32, Vec3, f32), a: (f32, f32), b: (f32, f32), c: (f32, f32), r0: f32, r1: f32| {
            for (dx, cor) in [(0.0f32, "#5B4148"), (-0.30, "#8A6660"), (-0.62, "#C89D84")] {
                for k in 0..=260 {
                    let t = k as f32 / 260.0;
                    let q = |p0: f32, p1: f32, p2: f32| p0 * (1.0 - t) * (1.0 - t) + 2.0 * p1 * t * (1.0 - t) + p2 * t * t;
                    let r = r0 + (r1 - r0) * t;
                    disco(q(a.0, b.0, c.0) * wf + dx * r, q(a.1, b.1, c.1) * hf, r * (1.0 - dx.abs() * 0.95), 1.0, hex(cor), 1.0);
                }
            }
        };
        let tx = tronco;
        let rosa = ["#B8568F", "#DE7DB0", "#F7A9CB", "#FFDDEA"];
        massa(&mut disco, 300 + sem, wf * (tx + 0.02), hf * 0.20, wf * 0.50, hf * 0.17, 5200, 15.0, rosa);
        galho(&mut disco, (tx, 0.76), (tx - 0.05, 0.52), (tx + 0.03, 0.30), 46.0, 24.0);
        galho(&mut disco, (tx - 0.01, 0.48), (tx - 0.10, 0.36), (tx - 0.32, 0.25), 24.0, 8.0);
        galho(&mut disco, (tx + 0.01, 0.42), (tx + 0.12, 0.33), (tx + 0.30, 0.20), 22.0, 8.0);
        for (i, (x, y, rx, ry)) in [(-0.34, 0.20, 0.24, 0.085), (0.32, 0.15, 0.26, 0.09), (-0.05, 0.10, 0.34, 0.10), (0.10, 0.26, 0.20, 0.06), (-0.20, 0.30, 0.13, 0.035)].into_iter().enumerate() {
            massa(&mut disco, 400 + i as u32 * 9 + sem, wf * (tx + x), hf * y, wf * rx, hf * ry, 2600, 13.0, rosa);
        }
        // tapete de flores no chão
        for i in 0..1500u32 {
            let g = rnd(i, 71).powf(1.6);
            disco(wf * (tx + (rnd(i, 72) - 0.5) * 1.1), hf * (hor + 0.03 + 0.25 * g), 3.0 + 9.0 * g, 0.4, hex(rosa[1 + (i % 3) as usize]), 0.9);
        }
        desfoca(&mut px, w, h, desfoque);
        Fundo { w, h, px }
    }
    fn em(&self, x: f32, y: f32) -> Vec3 {
        let fx = x.clamp(0.0, self.w as f32 - 1.01);
        let fy = y.clamp(0.0, self.h as f32 - 1.01);
        let (x0, y0) = (fx as usize, fy as usize);
        let (u, v) = (fx - x0 as f32, fy - y0 as f32);
        let i = y0 * self.w + x0;
        self.px[i].lerp(self.px[i + 1], u).lerp(self.px[i + self.w].lerp(self.px[i + self.w + 1], u), v)
    }
}

/// enquadramento do fundo (centro 0..1 e zoom) e efeitos do quadro
pub struct Clima { pub cx: f32, pub cy: f32, pub zoom: f32, pub t: f32, pub feixe: f32, pub petalas: u32 }

fn tinta_sombra(mat: u8) -> Vec3 {
    match mat {
        MAT_PELE | MAT_ROSTO => Vec3::new(0.80, 0.53, 0.55),
        MAT_MECHA | MAT_CABELO => Vec3::new(0.46, 0.38, 0.52),
        MAT_PERA => Vec3::new(0.80, 0.50, 0.34),
        _ => Vec3::new(0.50, 0.50, 0.70),
    }
}
fn tinta_traco(mat: u8, alb: Vec3) -> Vec3 {
    match mat {
        MAT_PELE | MAT_ROSTO => Vec3::new(0.22, 0.055, 0.045),
        MAT_MECHA | MAT_CABELO => alb * Vec3::new(0.18, 0.14, 0.20),
        MAT_PERA => Vec3::new(0.17, 0.055, 0.02),
        _ => alb * Vec3::new(0.16, 0.14, 0.22) + Vec3::splat(0.004),
    }
}

/// olho da Perita no mesmo desenho dos outros: íris em degradê, meia-lua clara e brilho chapado
fn olho_perita(cor: Vec3, d: Vec3, eixo: glam::Mat3, n: Vec3, lit: f32) -> Vec3 {
    let r = (d.x * d.x + d.y * d.y).sqrt() / 0.66;
    let v = d.y / 0.66;
    let branco = Vec3::new(0.93, 0.93, 0.95).lerp(Vec3::new(0.52, 0.52, 0.70), ss(0.50, 0.56, d.y));
    let mut iris = (cor * 0.5).lerp(cor * 2.2, ss(0.4, -0.4, v));
    iris = iris.lerp(cor * 4.0 + Vec3::splat(0.22), ss(0.55, 0.60, r) * ss(0.86, 0.80, r) * ss(-0.2, -0.4, v) * 0.7);
    iris = iris.lerp(cor * 0.22, ss(0.86, 0.92, r));
    iris = iris.lerp(cor * 0.10, ss(0.46, 0.42, r));
    let mut c = if d.z > 0.0 { iris.lerp(branco, ss(0.98, 1.02, r)) } else { branco };
    let q = eixo * n;
    let b1 = (((q.x + 0.26) / 0.20).powi(2) + ((q.y - 0.30) / 0.23).powi(2)).sqrt();
    let b2 = (((q.x - 0.26) / 0.10).powi(2) + ((q.y + 0.28) / 0.10).powi(2)).sqrt();
    c = c.lerp(Vec3::splat(1.25), ss(1.06, 0.94, b1).max(ss(1.1, 0.9, b2) * 0.9));
    c * (0.88 + 0.12 * lit)
}

pub fn render(tris: &[Tri], rostos: &[RostoA], cam: &Camera, luz: &Luz, cfg: &Config, fundo: &Fundo, cl: &Clima) -> Vec<u8> {
    let ssn = cfg.ss;
    let (w, h) = (cfg.w * ssn, cfg.h * ssn);
    let proj = Mat4::perspective_rh_gl(cam.fov_y, cfg.w as f32 / cfg.h as f32, 0.05, 200.0);
    let vp = proj * cam.view();
    let perf = std::env::var("PERF").is_ok();
    let t0 = std::time::Instant::now();
    let sombra = raster_sombra(tris, luz, cfg.sombra_res);
    let t1 = t0.elapsed();
    let rts = setup(tris, vp, w, h, true);
    let (rvid, rts): (Vec<RT>, Vec<RT>) = rts.into_iter().partition(|r| tris[r.id as usize].mat == MAT_VIDRO);
    let vis = raster_vis(&rts, w, h);
    let vidro = if rvid.is_empty() { Vec::new() } else { raster_vis(&rvid, w, h) };
    let pix = 2.0 * (cam.fov_y * 0.5).tan() / h as f32;
    let (l, l2) = (luz.sol_dir.normalize(), luz.recorte_dir.normalize());

    let t2 = t0.elapsed();
    // profundidade e peça num buffer enxuto: o traço consulta 8 vizinhas por amostra
    let zp: Vec<(f32, u32)> = vis.par_iter().map(|s| if s.id == u32::MAX { (1e9, u32::MAX) } else { (1.0 / s.iw, tris[s.id as usize].parte) }).collect();
    // azulejos 8x8 sem borda por perto (uma peça só, quase plana): ali não precisa procurar traço
    let (tw, th) = (w.div_ceil(8), h.div_ceil(8));
    let faixa: Vec<(f32, f32, u32)> = (0..tw * th).into_par_iter().map(|i| {
        let (tx, ty) = (i % tw * 8, i / tw * 8);
        let p0 = zp[ty * w + tx].1;
        let (mut a, mut b, mut p) = (f32::MAX, 0.0f32, p0);
        for y in ty..(ty + 8).min(h) { for x in tx..(tx + 8).min(w) { let q = zp[y * w + x]; a = a.min(q.0); b = b.max(q.0); if q.1 != p0 { p = u32::MAX; } } }
        (a, b, p)
    }).collect();
    let liso: Vec<bool> = (0..tw * th).into_par_iter().map(|i| {
        let (tx, ty) = (i % tw, i / tw);
        let p = faixa[i].2;
        if p == u32::MAX { return false; }
        let (mut a, mut b) = (f32::MAX, 0.0f32);
        for y in ty.saturating_sub(1)..(ty + 2).min(th) { for x in tx.saturating_sub(1)..(tx + 2).min(tw) { let q = faixa[y * tw + x]; if q.2 != p { return false; } a = a.min(q.0); b = b.max(q.0); } }
        b - a < 0.011
    }).collect();
    let cam_eixo = glam::Mat3::from_mat4(cam.view());

    // ---------- traço: borda de peça ou degrau de profundidade, pintado do lado da frente ----------
    let traco = |x: usize, y: usize, s: &Px| -> f32 {
        let z = 1.0 / s.iw;
        let t = &tris[s.id as usize];
        let larg = match t.mat { MAT_MECHA => 0.0030, MAT_LISO => 0.0022, _ => 0.0036 };
        let r = (larg / (z * pix)).clamp(1.6, 5.0);
        let mut m = 0.0f32;
        let nor = |s: &Px| { let t = &tris[s.id as usize]; (t.n[0] * (1.0 - s.b1 - s.b2) + t.n[1] * s.b1 + t.n[2] * s.b2).normalize_or_zero() };
        let n0 = if t.mat == MAT_PELE { nor(s) } else { Vec3::ZERO };
        for (dx, dy) in [(1.0f32, 0.0f32), (-1.0, 0.0), (0.0, 1.0), (0.0, -1.0), (0.7, 0.7), (-0.7, 0.7), (0.7, -0.7), (-0.7, -0.7)] {
            let (xx, yy) = (x as f32 + dx * r, y as f32 + dy * r);
            if xx < 0.0 || yy < 0.0 || xx >= w as f32 || yy >= h as f32 { continue; }
            let iq = yy as usize * w + xx as usize;
            let (zq, pq) = zp[iq];
            if pq == u32::MAX { m = 1.0; break; }
            let outra = pq != t.parte;
            // vizinha mais longe (ou encostada, se for outra peça)
            if outra && zq > z + 0.0008 { m = 1.0; break; }
            // vão entre os dedos: as normais dos dois lados se abrem
            if !outra && t.mat == MAT_PELE && dy.abs() < 0.8 && nor(&vis[iq]).dot(n0) < 0.35 { m = 1.0; break; }
            if !outra && zq - z > if t.mat == MAT_PELE || t.mat == MAT_MALHA { 0.011 } else { 0.030 } {
                // degrau de verdade, e não superfície inclinada: o lado oposto não acompanha
                let (ox, oy) = (x as f32 - dx * r, y as f32 - dy * r);
                if ox >= 0.0 && oy >= 0.0 && (ox as usize) < w && (oy as usize) < h {
                    let (zo, po) = zp[oy as usize * w + ox as usize];
                    if po == u32::MAX || (z - zo) < (zq - z) * 0.4 { m = 1.0; break; }
                }
            }
        }
        m
    };
    let cor = |s: &Px, tr: f32| -> Vec3 {
        let t = &tris[s.id as usize];
        let b0 = 1.0 - s.b1 - s.b2;
        let f = |a: &[Vec3; 3]| a[0] * b0 + a[1] * s.b1 + a[2] * s.b2;
        let (p, n, mut alb, lo) = (f(&t.p), f(&t.n).normalize_or_zero(), f(&t.c), f(&t.loc));
        let v = (cam.pos - p).normalize();
        let dist = (cam.pos - p).length();
        let sh = sombra.luz(p + n * sombra.texel_mundo * 1.5);
        let ndl = n.dot(l);
        let lit = ss(0.02, 0.07, ndl) * ss(0.42, 0.58, sh);
        let ndv = n.dot(v).max(0.0);
        let mut tr_cor = tinta_traco(t.mat, alb);
        if t.mat == MAT_MECHA {
            // ponta mais clara e faixa de brilho serrilhada, desenhada na altura da cabeça
            alb *= 0.92 + 0.22 * ss(0.3, 1.0, lo.y);
            let bico = (1.0 - lo.x.abs()).max(0.0);
            let k = lo.z - 0.60;
            let faixa = ss(0.0, 0.012, 0.040 * bico.sqrt() * (1.0 - ss(-0.1, 0.9, lo.x)) + 0.002 - (k + 0.03 * lo.x).abs());
            let fina = ss(0.0, 0.008, 0.010 * bico - (k + 0.085).abs());
            let brilho = (alb * 2.6 + Vec3::new(0.10, 0.075, 0.07)).min(Vec3::splat(0.9));
            alb = alb.lerp(brilho, (faixa * 0.75 + fina * 0.5).min(1.0) * (0.25 + 0.75 * lit));
        }
        if t.mat == MAT_OLHO { return olho_perita(alb, lo.normalize_or_zero(), cam_eixo, n, lit).lerp(tr_cor, tr); }
        // segundo tom, mais fundo, só onde a luz não chega de jeito nenhum
        let fundo2 = 1.0 - 0.18 * ss(-0.35, -0.42, ndl);
        let mut c = (alb * tinta_sombra(t.mat) * fundo2).lerp(alb, lit);
        if t.mat == MAT_ROSTO {
            c = pinta_rosto(&rostos[t.rough as usize], lo, n, c, lit, dist * pix * 1.2);
        }
        // contraluz: recorte claro e chapado na borda virada para o sol de trás
        let lim = if t.mat == MAT_ROSTO { 0.24 } else { 0.46 };
        let rec = ss(0.10, 0.20, n.dot(l2)) * ss(lim + 0.06, lim - 0.06, ndv);
        c = c.lerp((alb * 1.5 + Vec3::new(0.30, 0.25, 0.18)).min(Vec3::splat(1.1)), rec * 0.75);
        if tr > 0.0 {
            tr_cor = tr_cor.lerp(alb, rec * 0.5);
            c = c.lerp(tr_cor, tr);
        }
        c
    };

    let (cw, ch) = (cfg.w, cfg.h);
    let tela = |x: f32, y: f32| ((cl.cx + (x / cw as f32 - 0.5) * 0.83 / cl.zoom) * fundo.w as f32, (cl.cy + (y / ch as f32 - 0.5) * 0.87 / cl.zoom) * fundo.h as f32);
    let mut img = vec![Vec3::ZERO; cw * ch];
    img.par_chunks_mut(cw).enumerate().for_each(|(y, linha)| {
        for (x, o) in linha.iter_mut().enumerate() {
            let base = y * ssn * w + x * ssn;
            let amostras = |k: usize| (x * ssn + k % ssn, y * ssn + k / ssn);
            let n = ssn * ssn;
            let id0 = vis[base].id;
            let vazio = (0..n).all(|k| { let (a, b) = amostras(k); vis[b * w + a].id == u32::MAX });
            let (bx, by) = tela(x as f32, y as f32);
            if vazio { *o = fundo.em(bx, by); continue; }
            let mut trs = [0.0f32; 16];
            let mut igual = true;
            let sem_traco = liso[(y * ssn / 8) * tw + x * ssn / 8];
            for k in 0..n {
                let (a, b) = amostras(k);
                let s = &vis[b * w + a];
                if s.id != u32::MAX && !sem_traco { trs[k] = traco(a, b, s); }
                igual &= s.id == id0 && trs[k] == trs[0];
            }
            if igual { *o = cor(&vis[base], trs[0]); continue; }
            let mut acc = Vec3::ZERO;
            for k in 0..n {
                let (a, b) = amostras(k);
                let s = &vis[b * w + a];
                acc += if s.id == u32::MAX { fundo.em(bx, by) } else { cor(s, trs[k]) };
            }
            *o = acc / n as f32;
        }
    });

    let t3 = t0.elapsed();
    // vidro da lupa: véu claro com dois riscos de reflexo
    if !vidro.is_empty() {
        img.par_chunks_mut(cw).enumerate().for_each(|(y, linha)| for (x, o) in linha.iter_mut().enumerate() {
            let i = (y * ssn) * w + x * ssn;
            if vidro[i].id == u32::MAX || vidro[i].iw <= vis[i].iw { continue; }
            let d = (x as f32 + y as f32 * 0.7) / cw as f32 * 26.0;
            let r = ss(0.72, 0.80, d.sin()) * 0.22;
            *o = o.lerp(Vec3::new(0.86, 0.95, 1.0), 0.10 + r);
        });
    }

    // ---------- pétalas ----------
    for i in 0..cl.petalas {
        let perto = rnd(i, 5);
        let vel = 0.10 + 0.16 * perto;
        let t = cl.t * vel + rnd(i, 1) * 1.3;
        let k = t.rem_euclid(1.3) - 0.15;
        let px = (rnd(i, 2) * 1.5 + 0.1 - k * 0.55 + 0.03 * (cl.t * 1.7 + i as f32).sin()) * cw as f32;
        let py = k * ch as f32;
        let grande = i % 9 == 0;
        let r = cw as f32 * if grande { 0.030 } else { 0.006 + 0.007 * perto };
        let borda = if grande { r * 0.75 } else { 1.5 };
        let a = cl.t * (1.2 + rnd(i, 3) * 2.0) + i as f32;
        let ach = 0.35 + 0.3 * (cl.t * 2.3 + i as f32 * 1.9).sin().abs();
        let (s, c) = a.sin_cos();
        let cor = Vec3::new(1.0, 0.60, 0.76).lerp(Vec3::new(1.0, 0.88, 0.93), rnd(i, 4));
        let q = (r + borda) as isize + 1;
        for yy in (py as isize - q).max(0)..(py as isize + q).min(ch as isize) {
            for xx in (px as isize - q).max(0)..(px as isize + q).min(cw as isize) {
                let (dx, dy) = (xx as f32 - px, yy as f32 - py);
                let (u, v) = (dx * c + dy * s, (dy * c - dx * s) / ach);
                let d = (u * u + v * v * (1.0 + 0.5 * u / r)).sqrt();
                let k = ss(r + borda * 0.5, r - borda, d) * if grande { 0.55 } else { 0.95 };
                let o = &mut img[yy as usize * cw + xx as usize];
                *o = o.lerp(cor, k);
            }
        }
    }

    // ---------- luz estourada (em 1/8 da resolução) e feixe de sol ----------
    let (bw, bh) = (cw / 8, ch / 8);
    let mut br: Vec<Vec3> = (0..bw * bh).into_par_iter().map(|i| {
        let (x, y) = (i % bw * 8, i / bw * 8);
        let mut a = Vec3::ZERO;
        for k in 0..16 { a += img[(y + k / 4 * 2) * cw + x + k % 4 * 2]; }
        a /= 16.0;
        let lu = a.dot(Vec3::new(0.2126, 0.7152, 0.0722));
        a * ss(0.45, 0.95, lu)
    }).collect();
    desfoca(&mut br, bw, bh, (bw / 27).max(1));
    let mut rgb = vec![0u8; cw * ch * 3];
    rgb.par_chunks_mut(cw * 3).enumerate().for_each(|(y, linha)| {
        for x in 0..cw {
            let fx = ((x as f32 + 0.5) / 8.0 - 0.5).clamp(0.0, bw as f32 - 1.01);
            let fy = ((y as f32 + 0.5) / 8.0 - 0.5).clamp(0.0, bh as f32 - 1.01);
            let (x0, y0) = (fx as usize, fy as usize);
            let i = y0 * bw + x0;
            let b = br[i].lerp(br[i + 1], fx - x0 as f32).lerp(br[i + bw].lerp(br[i + bw + 1], fx - x0 as f32), fy - y0 as f32);
            let mut c = img[y * cw + x];
            let (u, v) = (x as f32 / cw as f32, y as f32 / ch as f32);
            // feixes diagonais vindos do alto à direita
            let d = u * 0.86 + v * 0.50 * (ch as f32 / cw as f32) * 0.62;
            let f = 0.5 + 0.5 * (d * 13.0 + 0.5 * (cl.t * 0.35).sin() + 1.7 * (d * 5.0).sin()).sin();
            let raio = (ss(0.55, 0.95, f) * 0.45 + 0.55) * ss(1.25, 0.0, ((u - 1.0).powi(2) + (v * 1.4).powi(2)).sqrt()) * cl.feixe;
            c += b * 0.30 + Vec3::new(1.0, 0.86, 0.66) * raio * 0.24;
            // tom frio embaixo, para o alto parecer mais claro
            c *= Vec3::ONE.lerp(Vec3::new(0.86, 0.88, 0.98), ss(0.55, 1.1, v));
            // ombro suave nas altas
            let om = |x: f32| if x > 0.78 { 0.78 + 0.22 * (1.0 - (-(x - 0.78) / 0.22).exp()) } else { x };
            let o = x * 3;
            linha[o] = (to_srgb(om(c.x)) * 255.0 + 0.5) as u8;
            linha[o + 1] = (to_srgb(om(c.y)) * 255.0 + 0.5) as u8;
            linha[o + 2] = (to_srgb(om(c.z)) * 255.0 + 0.5) as u8;
        }
    });
    if perf { eprintln!("{} tri, sombra {t1:?} vis {:?} tinta {:?} efeitos {:?}", tris.len(), t2 - t1, t3 - t2, t0.elapsed() - t3); }
    rgb
}
impl Fundo {
    /// exporta a pintura (usada como cenário no motor three-vrm)
    pub fn png(&self, saida: &str) {
        let rgb: Vec<u8> = self.px.iter().flat_map(|c| [c.x, c.y, c.z].map(|v| (to_srgb(v.clamp(0.0, 1.0)) * 255.0 + 0.5) as u8)).collect();
        crate::salva_png(&rgb, self.w, self.h, saida);
    }
}
