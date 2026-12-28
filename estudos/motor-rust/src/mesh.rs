//! Geradores de malha: caixa arredondada, esfera, cilindro, toro, torno (lathe).
//! Tudo em código, sem modelo externo. Normais suaves analíticas.
use glam::Vec3;
use std::f32::consts::{FRAC_PI_4, PI, TAU};

#[derive(Clone, Default)]
pub struct Mesh {
    pub p: Vec<Vec3>,
    pub n: Vec<Vec3>,
    /// cor por vértice (linear), opcional (usada na pera)
    pub c: Option<Vec<Vec3>>,
    pub t: Vec<[u32; 3]>,
}

impl Mesh {
    fn push(&mut self, p: Vec3, n: Vec3) -> u32 {
        self.p.push(p);
        self.n.push(n);
        (self.p.len() - 1) as u32
    }
    /// adiciona triângulo garantindo face para fora (anti-horário visto de fora)
    fn tri(&mut self, a: u32, b: u32, c: u32) {
        let (pa, pb, pc) = (self.p[a as usize], self.p[b as usize], self.p[c as usize]);
        let g = (pb - pa).cross(pc - pa);
        if g.length_squared() < 1e-14 {
            return;
        }
        let n = self.n[a as usize] + self.n[b as usize] + self.n[c as usize];
        if g.dot(n) >= 0.0 {
            self.t.push([a, b, c]);
        } else {
            self.t.push([a, c, b]);
        }
    }
    fn grid(&mut self, rows: &[Vec<(Vec3, Vec3)>]) {
        let mut ids: Vec<Vec<u32>> = Vec::new();
        for r in rows {
            ids.push(r.iter().map(|&(p, n)| self.push(p, n)).collect());
        }
        for i in 0..ids.len() - 1 {
            for j in 0..ids[i].len() - 1 {
                let (a, b, c, d) = (ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
                self.tri(a, b, c);
                self.tri(a, c, d);
            }
        }
    }
}

/// Caixa com quinas arredondadas de raio r (como RoundedBoxGeometry do three.js).
/// Amostra cada face num grid não uniforme e "infla" os pontos da quina numa esfera de raio r.
pub fn rbox(w: f32, h: f32, d: f32, r: f32, seg: usize) -> Mesh {
    let he = Vec3::new(w, h, d) * 0.5;
    let r = r.min(he.min_element() - 1e-4).max(0.0);
    let inner = he - Vec3::splat(r);
    let axis = |i: f32| -> Vec<f32> {
        let mut v = Vec::new();
        for k in (1..=seg).rev() {
            v.push(-(i + r * (k as f32 / seg as f32 * FRAC_PI_4).tan()));
        }
        v.push(-i);
        if i > 1e-4 {
            v.push(i);
        }
        for k in 1..=seg {
            v.push(i + r * (k as f32 / seg as f32 * FRAC_PI_4).tan());
        }
        v
    };
    let lists = [axis(inner.x), axis(inner.y), axis(inner.z)];
    let mut m = Mesh::default();
    for a in 0..3 {
        let b = (a + 1) % 3;
        let c = (a + 2) % 3;
        for s in [-1.0f32, 1.0] {
            let mut rows = Vec::new();
            for &ub in &lists[b] {
                let mut row = Vec::new();
                for &vc in &lists[c] {
                    let mut p = Vec3::ZERO;
                    p[a] = s * he[a];
                    p[b] = ub;
                    p[c] = vc;
                    let q = p.clamp(-inner, inner);
                    let dn = p - q;
                    let (pos, n) = if r > 1e-6 && dn.length_squared() > 1e-12 {
                        let n = dn.normalize();
                        (q + n * r, n)
                    } else {
                        let mut n = Vec3::ZERO;
                        n[a] = s;
                        (p, n)
                    };
                    row.push((pos, n));
                }
                rows.push(row);
            }
            m.grid(&rows);
        }
    }
    m
}

/// esfera unitária (use escala no instanciamento para elipsoide)
pub fn sphere(nu: usize, nv: usize) -> Mesh {
    let mut rows = Vec::new();
    for i in 0..=nv {
        let th = i as f32 / nv as f32 * PI;
        let mut row = Vec::new();
        for j in 0..=nu {
            let ph = j as f32 / nu as f32 * TAU;
            let n = Vec3::new(th.sin() * ph.cos(), th.cos(), th.sin() * ph.sin());
            row.push((n, n));
        }
        rows.push(row);
    }
    let mut m = Mesh::default();
    m.grid(&rows);
    m
}

/// cilindro no eixo y, centrado, com tampas
pub fn cylinder(rt: f32, rb: f32, h: f32, nu: usize) -> Mesh {
    let mut m = Mesh::default();
    let slope = (rb - rt) / h;
    let mut rows = Vec::new();
    for (y, r) in [(h / 2.0, rt), (-h / 2.0, rb)] {
        let mut row = Vec::new();
        for j in 0..=nu {
            let ph = j as f32 / nu as f32 * TAU;
            let (s, c) = ph.sin_cos();
            row.push((Vec3::new(r * c, y, r * s), Vec3::new(c, slope, s).normalize()));
        }
        rows.push(row);
    }
    m.grid(&rows);
    for (y, r, ny) in [(h / 2.0, rt, 1.0f32), (-h / 2.0, rb, -1.0)] {
        let n = Vec3::new(0.0, ny, 0.0);
        let c = m.push(Vec3::new(0.0, y, 0.0), n);
        let first = m.p.len() as u32;
        for j in 0..=nu {
            let ph = j as f32 / nu as f32 * TAU;
            m.push(Vec3::new(r * ph.cos(), y, r * ph.sin()), n);
        }
        for j in 0..nu as u32 {
            m.tri(c, first + j, first + j + 1);
        }
    }
    m
}

/// toro no plano xy (como TorusGeometry do three.js), arco em radianos
pub fn torus(big: f32, small: f32, nu: usize, nv: usize, arc: f32) -> Mesh {
    let mut rows = Vec::new();
    for i in 0..=nu {
        let u = i as f32 / nu as f32 * arc;
        let mut row = Vec::new();
        for j in 0..=nv {
            let v = j as f32 / nv as f32 * TAU;
            let cdir = Vec3::new(u.cos(), u.sin(), 0.0);
            let n = cdir * v.cos() + Vec3::Z * v.sin();
            row.push((cdir * big + n * small, n));
        }
        rows.push(row);
    }
    let mut m = Mesh::default();
    m.grid(&rows);
    if arc < TAU - 1e-3 {
        // tampa as pontas com meia esfera achatada (boca sorrindo)
        for u in [0.0, arc] {
            let cdir = Vec3::new(u.cos(), u.sin(), 0.0);
            let tang = Vec3::new(-u.sin(), u.cos(), 0.0) * if u == 0.0 { -1.0 } else { 1.0 };
            let c = m.push(cdir * big + tang * small * 0.6, tang);
            let first = m.p.len() as u32;
            for j in 0..=nv {
                let v = j as f32 / nv as f32 * TAU;
                let n = cdir * v.cos() + Vec3::Z * v.sin();
                m.push(cdir * big + n * small, (n + tang * 0.5).normalize());
            }
            for j in 0..nv as u32 {
                m.tri(c, first + j, first + j + 1);
            }
        }
    }
    m
}

/// Catmull-Rom centrípeta simples (como THREE.SplineCurve)
pub fn spline(pts: &[(f32, f32)], n: usize) -> Vec<(f32, f32)> {
    let k = pts.len();
    let mut out = Vec::new();
    for i in 0..=n {
        let t = i as f32 / n as f32 * (k - 1) as f32;
        let s = (t.floor() as usize).min(k - 2);
        let w = t - s as f32;
        let p0 = pts[s.saturating_sub(1)];
        let p1 = pts[s];
        let p2 = pts[(s + 1).min(k - 1)];
        let p3 = pts[(s + 2).min(k - 1)];
        let cr = |a: f32, b: f32, c: f32, d: f32| {
            let v0 = (c - a) * 0.5;
            let v1 = (d - b) * 0.5;
            (2.0 * b - 2.0 * c + v0 + v1) * w * w * w + (-3.0 * b + 3.0 * c - 2.0 * v0 - v1) * w * w + v0 * w + b
        };
        out.push((cr(p0.0, p1.0, p2.0, p3.0), cr(p0.1, p1.1, p2.1, p3.1)));
    }
    out
}

/// sólido de revolução em volta do eixo y; cor por vértice em função da altura (0..1)
pub fn lathe(prof: &[(f32, f32)], nu: usize, cor: impl Fn(f32) -> Vec3) -> Mesh {
    let ymax = prof.iter().map(|p| p.1).fold(0.0f32, f32::max);
    let mut rows = Vec::new();
    let mut cols = Vec::new();
    for i in 0..prof.len() {
        let (r, y) = prof[i];
        let a = prof[i.saturating_sub(1)];
        let b = prof[(i + 1).min(prof.len() - 1)];
        let (dr, dy) = (b.0 - a.0, b.1 - a.1);
        // normal do perfil: perpendicular à tangente, apontando para fora
        let (mut nr, mut ny) = (dy, -dr);
        let l = (nr * nr + ny * ny).sqrt().max(1e-6);
        nr /= l;
        ny /= l;
        let mut row = Vec::new();
        for j in 0..=nu {
            let ph = j as f32 / nu as f32 * TAU;
            let (s, c) = ph.sin_cos();
            row.push((Vec3::new(r * c, y, r * s), Vec3::new(nr * c, ny, nr * s).normalize()));
            cols.push(cor(y / ymax));
        }
        rows.push(row);
    }
    let mut m = Mesh::default();
    m.grid(&rows);
    m.c = Some(cols);
    m
}
