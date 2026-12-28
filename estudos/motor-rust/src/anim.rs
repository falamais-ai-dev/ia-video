//! Animação com princípios: curvas de tempo, antecipação + passa do ponto, sobreposição por junta,
//! mola amortecida, ruído suave para "pose viva" e câmera na mão.

pub fn clamp01(x: f32) -> f32 {
    x.clamp(0.0, 1.0)
}
pub fn lerp(a: f32, b: f32, k: f32) -> f32 {
    a + (b - a) * k
}
pub fn smooth(x: f32) -> f32 {
    let p = clamp01(x);
    p * p * (3.0 - 2.0 * p)
}
pub fn ease_in_out_cubic(x: f32) -> f32 {
    let p = clamp01(x);
    if p < 0.5 { 4.0 * p * p * p } else { 1.0 - (-2.0 * p + 2.0).powi(3) / 2.0 }
}
pub fn ease_out_cubic(x: f32) -> f32 {
    1.0 - (1.0 - clamp01(x)).powi(3)
}
pub fn ease_out_expo(x: f32) -> f32 {
    let p = clamp01(x);
    if p >= 1.0 { 1.0 } else { 1.0 - 2f32.powf(-10.0 * p) }
}

/// Curva de ação: recua um pouco antes (antecipação), vai rápido, passa do ponto e assenta.
/// `ant` = quanto recua (0.1 = 10%), `over` = quanto passa (0.1 = 10%).
pub fn acao(x: f32, ant: f32, over: f32) -> f32 {
    let p = clamp01(x);
    if p >= 1.0 {
        return 1.0;
    }
    // 0..0.22: recua; 0.22..0.6: vai até 1+over; 0.6..1: mola até 1
    if p < 0.22 {
        -ant * (p / 0.22 * std::f32::consts::FRAC_PI_2).sin()
    } else if p < 0.6 {
        let k = ease_in_out_cubic((p - 0.22) / 0.38);
        lerp(-ant, 1.0 + over, k)
    } else {
        let k = (p - 0.6) / 0.4;
        1.0 + over * (k * 3.0 * std::f32::consts::PI).cos() * (1.0 - k).powi(2)
    }
}

/// Mola amortecida: resposta a um degrau em t=0 (0 -> 1), com oscilação que morre.
pub fn mola(t: f32, freq: f32, amort: f32) -> f32 {
    if t <= 0.0 {
        return 0.0;
    }
    let w = freq * std::f32::consts::TAU;
    1.0 - (-amort * w * t).exp() * (w * (1.0 - amort * amort).max(0.01).sqrt() * t).cos()
}

/// ruído suave determinístico 1D (soma de senos com fases irracionais), saída ~[-1, 1]
pub fn ruido(t: f32, semente: f32) -> f32 {
    let s = semente * 17.31;
    ((t * 1.13 + s).sin() * 0.5 + (t * 2.71 + s * 1.7).sin() * 0.3 + (t * 4.33 + s * 2.3).sin() * 0.2).clamp(-1.0, 1.0)
}

/// piscar: fecha ~0,13 s a cada ~3,1 s e também em `extras` (trocas de pose)
pub fn piscar(t: f32, fase: f32, extras: &[f32]) -> f32 {
    let mut v: f32 = 1.0;
    let c = (t + fase).rem_euclid(3.1);
    if c < 0.13 {
        v = v.min(0.08 + ((c - 0.065).abs() / 0.065) * 0.92);
    }
    for &e in extras {
        let d = t - e;
        if (0.0..0.13).contains(&d) {
            v = v.min(0.08 + ((d - 0.065).abs() / 0.065) * 0.92);
        }
    }
    v
}

/// Trilha de valores com chaves (tempo, valor, duração da ida, antecipação, passa-do-ponto).
/// Cada chave sai do valor anterior com a curva `acao`.
#[derive(Clone)]
pub struct Chave {
    pub t: f32,
    pub v: f32,
    pub dur: f32,
    pub ant: f32,
    pub over: f32,
}
pub fn trilha(ch: &[Chave], t: f32) -> f32 {
    let mut v = ch[0].v;
    for c in &ch[1..] {
        if t <= c.t {
            break;
        }
        let k = acao((t - c.t) / c.dur, c.ant, c.over);
        v = lerp(v, c.v, k);
        // a próxima chave parte do valor já assentado
        if t > c.t + c.dur {
            v = c.v;
        }
    }
    v
}

/// Pose genérica: lista de canais com nome fixo (índice). Mistura com sobreposição por canal.
pub type Pose = Vec<f32>;

/// Troca de pose com sobreposição: cada canal tem um atraso (olhos primeiro, antebraço por último).
/// `poses`: (tempo de início, função da pose em função do tempo local e global)
pub fn atuar<F: Fn(usize, f32, f32) -> Pose>(
    agenda: &[(f32, usize)],
    pose_de: F,
    atraso: &[f32],
    dur: f32,
    t: f32,
) -> Pose {
    // pose atual: começa da primeira e aplica cada troca já iniciada
    let mut cur = pose_de(agenda[0].1, t - agenda[0].0, t);
    for i in 1..agenda.len() {
        let (ti, pi) = agenda[i];
        if t < ti {
            break;
        }
        let nova = pose_de(pi, t - ti, t);
        for (c, v) in cur.iter_mut().enumerate() {
            let a = atraso.get(c).copied().unwrap_or(0.0);
            let k = acao((t - ti - a) / dur, 0.12, 0.1);
            *v = lerp(*v, nova[c], k);
        }
    }
    cur
}
