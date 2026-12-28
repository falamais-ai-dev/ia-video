//! Modelagem por superfície implícita (campo de distância): as partes do corpo se fundem em uma pele só,
//! e a pele é refeita a cada quadro já na pose. Junta dobrada nunca abre nem separa.
use crate::mesh::Mesh;
use glam::Vec3;
use rayon::prelude::*;

pub fn smin(a: f32, b: f32, k: f32) -> f32 {
    let h = (k - (a - b).abs()).max(0.0) / k;
    a.min(b) - h * h * k * 0.25
}
/// tira `b` de `a` com borda macia
pub fn ssub(a: f32, b: f32, k: f32) -> f32 {
    -smin(-a, b, k)
}
pub fn elip(p: Vec3, c: Vec3, r: Vec3) -> f32 {
    let q = p - c;
    let k0 = (q / r).length();
    let k1 = (q / (r * r)).length();
    if k1 < 1e-6 { -r.min_element() } else { k0 * (k0 - 1.0) / k1 }
}
pub fn esf(p: Vec3, c: Vec3, r: f32) -> f32 {
    (p - c).length() - r
}
/// cápsula com raio que varia de ra a rb; devolve (distância, posição 0..1 ao longo)
pub fn cone(p: Vec3, a: Vec3, b: Vec3, ra: f32, rb: f32) -> (f32, f32) {
    let ab = b - a;
    let t = ((p - a).dot(ab) / ab.length_squared().max(1e-9)).clamp(0.0, 1.0);
    ((p - a - ab * t).length() - (ra + (rb - ra) * t), t)
}
pub fn caixa(q: Vec3, he: Vec3, r: f32) -> f32 {
    let d = q.abs() - he + Vec3::splat(r);
    d.max(Vec3::ZERO).length() + d.max_element().min(0.0) - r
}
pub fn ss(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}
/// interpolação suave por uma tabela (x crescente)
pub fn perfil(tab: &[(f32, f32)], x: f32) -> f32 {
    if x <= tab[0].0 { return tab[0].1; }
    for w in tab.windows(2) {
        if x <= w[1].0 { return w[0].1 + (w[1].1 - w[0].1) * ss(w[0].0, w[1].0, x); }
    }
    tab[tab.len() - 1].1
}
fn h3(x: i32, y: i32, z: i32) -> f32 {
    let mut n = (x.wrapping_mul(374761393)) ^ (y.wrapping_mul(668265263)) ^ (z.wrapping_mul(1274126177));
    n = (n ^ (n >> 13)).wrapping_mul(1274126177);
    ((n ^ (n >> 16)) & 0xffff) as f32 / 65535.0
}
pub fn ruido3(p: Vec3) -> f32 {
    let f = p.floor();
    let u = p - f;
    let u = u * u * (Vec3::splat(3.0) - 2.0 * u);
    let (x, y, z) = (f.x as i32, f.y as i32, f.z as i32);
    let l = |a: f32, b: f32, t: f32| a + (b - a) * t;
    let e = |dy: i32, dz: i32| l(h3(x, y + dy, z + dz), h3(x + 1, y + dy, z + dz), u.x);
    l(l(e(0, 0), e(1, 0), u.y), l(e(0, 1), e(1, 1), u.y), u.z) * 2.0 - 1.0
}

/// vira malha (surface nets) só perto da superfície; normais do gradiente do campo.
pub fn malhar(f: &(dyn Fn(Vec3) -> f32 + Sync), mn: Vec3, mx: Vec3, h: f32) -> Mesh {
    const N: usize = 8;
    let nb = ((mx - mn) / (h * N as f32)).ceil().max(Vec3::ONE);
    let (bx, by, bz) = (nb.x as usize, nb.y as usize, nb.z as usize);
    let (nx, ny, nz) = (bx * N, by * N, bz * N);
    let folga = h * N as f32 * 0.87 * 2.0 + h;
    let blocos: Vec<(f32, Option<Box<[f32; N * N * N]>>)> = (0..bx * by * bz)
        .into_par_iter()
        .map(|i| {
            let o = Vec3::new((i % bx) as f32, (i / bx % by) as f32, (i / bx / by) as f32) * N as f32;
            let c = f(mn + (o + Vec3::splat(N as f32 * 0.5)) * h);
            if c.abs() > folga { return (c, None); }
            let mut v = Box::new([0f32; N * N * N]);
            for k in 0..N * N * N {
                let q = Vec3::new((k % N) as f32, (k / N % N) as f32, (k / N / N) as f32);
                v[k] = f(mn + (o + q) * h);
            }
            (c, Some(v))
        })
        .collect();
    let val = |x: usize, y: usize, z: usize| -> f32 {
        let b = &blocos[(z / N * by + y / N) * bx + x / N];
        match &b.1 { Some(v) => v[((z % N) * N + y % N) * N + x % N], None => b.0 }
    };
    // vértices por célula, em paralelo por bloco
    let verts: Vec<Vec<(u32, Vec3, Vec3)>> = (0..bx * by * bz)
        .into_par_iter()
        .map(|i| {
            let mut out = Vec::new();
            let (ox, oy, oz) = (i % bx * N, i / bx % by * N, i / bx / by * N);
            // célula na borda de um bloco vazio ainda precisa ser vista
            let vazio = blocos[i].1.is_none();
            for k in 0..N * N * N {
                let (lx, ly, lz) = (k % N, k / N % N, k / N / N);
                if vazio && lx < N - 1 && ly < N - 1 && lz < N - 1 { continue; }
                let (x, y, z) = (ox + lx, oy + ly, oz + lz);
                if x + 1 >= nx || y + 1 >= ny || z + 1 >= nz { continue; }
                let mut v = [0f32; 8];
                let mut m = 0;
                for (c, vv) in v.iter_mut().enumerate() {
                    *vv = val(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2));
                    if *vv < 0.0 { m |= 1 << c; }
                }
                if m == 0 || m == 255 { continue; }
                let (mut s, mut n) = (Vec3::ZERO, 0.0);
                for a in 0..8usize {
                    for e in [1usize, 2, 4] {
                        let b = a | e;
                        if b != a && (v[a] < 0.0) != (v[b] < 0.0) {
                            let t = v[a] / (v[a] - v[b]);
                            let pa = Vec3::new((a & 1) as f32, (a >> 1 & 1) as f32, (a >> 2) as f32);
                            let pb = Vec3::new((b & 1) as f32, (b >> 1 & 1) as f32, (b >> 2) as f32);
                            s += pa.lerp(pb, t);
                            n += 1.0;
                        }
                    }
                }
                let mut p = mn + (Vec3::new(x as f32, y as f32, z as f32) + s / n) * h;
                let e = h * 0.35;
                let g = |p: Vec3| {
                    let (a, b, c, d) = (Vec3::new(1., -1., -1.), Vec3::new(-1., -1., 1.), Vec3::new(-1., 1., -1.), Vec3::ONE);
                    (a * f(p + a * e) + b * f(p + b * e) + c * f(p + c * e) + d * f(p + d * e)) / (4.0 * e)
                };
                let g0 = g(p);
                p -= g0 * (f(p) / g0.length_squared().max(0.25)).clamp(-h * 0.5, h * 0.5);
                out.push((((z * ny + y) * nx + x) as u32, p, g(p).normalize_or_zero()));
            }
            out
        })
        .collect();
    let mut ids = vec![u32::MAX; nx * ny * nz];
    let mut m = Mesh::default();
    for (c, p, n) in verts.iter().flatten() {
        ids[*c as usize] = m.p.len() as u32;
        m.p.push(*p);
        m.n.push(*n);
    }
    let celulas: Vec<u32> = verts.iter().flatten().map(|v| v.0).collect();
    m.t = celulas
        .par_iter()
        .flat_map_iter(|&c| {
            let c = c as usize;
            let (x, y, z) = (c % nx, c / nx % ny, c / nx / ny);
            let mut out = Vec::new();
            let a = val(x, y, z) < 0.0;
            let passo = [1, nx, nx * ny];
            let xyz = [x, y, z];
            for e in 0..3 {
                let mut q = xyz;
                q[e] += 1;
                if (val(q[0], q[1], q[2]) < 0.0) == a { continue; }
                let (u, v) = ((e + 1) % 3, (e + 2) % 3);
                if xyz[u] == 0 || xyz[v] == 0 { continue; }
                let i = [ids[c], ids[c - passo[u]], ids[c - passo[u] - passo[v]], ids[c - passo[v]]];
                if i.contains(&u32::MAX) { continue; }
                if a { out.push([i[0], i[1], i[2]]); out.push([i[0], i[2], i[3]]); }
                else { out.push([i[0], i[2], i[1]]); out.push([i[0], i[3], i[2]]); }
            }
            out.into_iter()
        })
        .collect();
    m
}
