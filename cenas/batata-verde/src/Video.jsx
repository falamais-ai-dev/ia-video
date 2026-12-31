// Vídeo "Fritar não salva a batata verde" (útil de casa; regras 34, 38, 39 e 45; jogo de montar). Cenas em Batata.jsx.
import React from 'react';
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender} from 'remotion';
import caps from './captions.json';
import {FPS, f, FONT, YELLOW, pop, IconCircle} from './lib';
import {Cena3D, T, CUT, add, SX, ST} from './Batata';
import {fazCamera, Borrao} from './cinema';

if (typeof document !== 'undefined' && !window.__montserrat) {
  window.__montserrat = true;
  const h = delayRender('Montserrat');
  new FontFace('Montserrat', `url(${staticFile('Montserrat-Black.woff2')})`, {weight: '900'}).load().then((ff) => { document.fonts.add(ff); continueRender(h); });
}

const PLANOS = [];
const pl = (a, de, para, olha, o = {}) => PLANOS.push({a, de, para, olha, fixo: 1, entra: 'chicote', ...o});
const vc = (a, olha0, d0, ang = 0, el = 0.15, o = {}, emp = 0.08) => {
  const olha = olha0[0] < 20 ? [olha0[0], olha0[1] - 0.13, olha0[2]] : olha0;   // K: bancada acima da faixa da legenda
  const d = d0 * 2.6 * 1.35 * (olha0[0] < 20 ? 1.1 : 1);   // regra 38: plano aberto
  const p = (k) => [olha[0] + Math.sin(ang) * Math.cos(el) * d * k, olha[1] + Math.sin(el) * d * k, olha[2] + Math.cos(ang) * Math.cos(el) * d * k];
  pl(a, p(1), p(1 - emp), olha, o);
};
// gancho: batata verde na frigideira
vc(0.0, [0.02, 1.42, 0.05], 1.24, 0.1, 0.18, {entra: undefined});
vc(T.vai - 0.12, [0.06, 1.44, 0.1], 1.28, -0.1, 0.22, {entra: undefined});
vc(CUT.cloro, [0.05, 1.42, 0.05], 1.24, -0.1, 0.14, {});
vc(T.clorofila - 0.12, [0.08, 1.44, 0.1], 1.28, 0.1, 0.16, {entra: undefined});
vc(CUT.vilao, [0.02, 1.55, 0.05], 1.32, 0.08, 0.1, {});
vc(T.luz - 0.15, [0.06, 1.55, 0.05], 1.28, -0.1, 0.12, {entra: undefined});
vc(CUT.solo, add(SX, [0.0, 1.15, -0.1]), 1.62, 0.08, 0.08, {});
vc(T.caule - 0.5, add(SX, [0.02, 1.15, -0.1]), 1.5, -0.08, 0.1, {entra: undefined});
vc(CUT.luz, add(ST, [-0.02, 1.12, -0.1]), 1.68, 0.1, 0.12, {});
vc(CUT.ai, add(ST, [-0.02, 1.12, -0.1]), 1.68, -0.08, 0.12, {});
vc(T.epraga - 0.08, add(ST, [-0.04, 1.12, -0.1]), 1.66, 0.12, 0.1, {});
vc(CUT.dez, add(ST, [0.0, 1.15, -0.1]), 1.7, -0.08, 0.14, {soco: [T.dez - 0.03, 40]});
vc(CUT.frito, [0.05, 1.42, 0.05], 1.24, 0.1, 0.18, {});
vc(T.nao - 0.1, [0.05, 1.42, 0.1], 1.24, -0.08, 0.2, {});
vc(T.ela - 0.08, [0.05, 1.45, 0.1], 1.3, 0.1, 0.22, {soco: [T.duzentos - 0.03, 40]});
vc(CUT.coz, [0.03, 1.45, 0.05], 1.26, -0.08, 0.24, {});
vc(T.passa - 0.12, [0.05, 1.46, 0.05], 1.28, 0.1, 0.28, {entra: undefined});
vc(CUT.comeu, [0.0, 1.42, 0.05], 1.24, 0.08, 0.14, {});
vc(T.raro - 0.15, [0.02, 1.42, 0.05], 1.22, -0.1, 0.14, {});
vc(CUT.pera, [0.08, 1.45, 0.05], 1.28, 0.05, 0.14, {});
vc(T.obroto - 0.1, [0.05, 1.45, 0.1], 1.28, -0.08, 0.16, {});
vc(CUT.lixo, [0.08, 1.45, 0.05], 1.28, 0.06, 0.18, {});
vc(CUT.quer, [0.06, 1.48, 0.05], 1.34, -0.06, 0.1, {});
vc(T.gosta - 0.1, [0.06, 1.46, 0.05], 1.28, 0.08, 0.1, {entra: undefined});
vc(CUT.ceb, [0.05, 1.42, 0.05], 1.26, -0.06, 0.14, {});
vc(T.ogas - 0.1, [0.05, 1.44, 0.1], 1.27, 0.1, 0.16, {});
// fecho
vc(CUT.fim, [0.04, 1.44, 0.05], 1.3, 0.0, 0.1, {});
vc(T.comenta - 0.12, [0.04, 1.44, 0.05], 1.27, 0.03, 0.1, {entra: undefined});
PLANOS.sort((x, y) => x.a - y.a);
export const CAM = fazCamera(PLANOS, T.END);

// ---------- legenda: 1 palavra, ~62 px, só a inicial maiúscula, amarela na ideia-chave ----------
const fmt = (w) => {
  const x = w.replace(/[.,!?:…"]+$/g, '').replace(/^"/, '');
  return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
};
const Captions = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const g = caps.find((x) => t >= x.s - 0.001 && t < x.end) || (t < caps[0].s ? caps[0] : null);
  if (!g) return null;
  const local = (t - g.s) * FPS;
  const sc = g.s < 0.1 ? 1 : interpolate(local, [0, 3], [0.9, 1], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 1325 - 40, left: 0, width: 972, textAlign: 'center', transform: `scale(${sc})`}}>
      <span style={{fontFamily: FONT, fontWeight: 900, fontSize: 62, lineHeight: 1.1, color: g.key ? YELLOW : 'white', WebkitTextStroke: '10px black', paintOrder: 'stroke fill',
        textShadow: '0 6px 14px rgba(0,0,0,0.5)'}}>{fmt(g.w)}</span>
    </div>
  );
};

const on = (t, x, y) => t >= x && t < y;
const Selo = ({t, a: a0, b: b0, texto}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (t < a0 || t >= b0) return null;
  return (
    <div style={{position: 'absolute', left: 60, top: 150, maxWidth: 900, transform: `scale(${a0 <= 0 ? 1 : pop(frame, fps, f(a0))})`, transformOrigin: 'left center', background: 'rgba(20,24,36,0.82)',
      borderRadius: 18, padding: '8px 18px', fontFamily: FONT, fontWeight: 700, fontSize: 28, color: 'white'}}>{texto}</div>
  );
};
const Placa = ({t, a: a0, b: b0, texto, x = 60, y = 215, cor = '#E8433A', fs = 62}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (t < a0 || t >= b0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `scale(${a0 <= 0 ? 1 : pop(frame, fps, f(a0))})`, transformOrigin: 'left center', background: '#1F2A44', borderBottom: `10px solid ${cor}`, borderRadius: 10,
      padding: '10px 26px', fontFamily: FONT, fontWeight: 900, fontSize: fs, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 8px 20px rgba(0,0,0,0.35)'}}>{texto}</div>
  );
};
const Overlays = () => {
  const t = useCurrentFrame() / FPS;
  return (<>
    <Selo t={t} a={0} b={CUT.cloro} texto="Calor não elimina: Poison Control (EUA)" />
    <Selo t={t} a={CUT.cloro} b={CUT.vilao} texto="Clorofila não é tóxica: Poison Control (EUA)" />
    <Selo t={t} a={CUT.vilao} b={CUT.solo} texto="Luz: Embrapa Hortaliças" />
    <Selo t={t} a={CUT.solo} b={CUT.luz} texto="Ilustração: a terra cortada ao meio" />
    <Selo t={t} a={CUT.ai} b={CUT.dez} texto="Defesa contra praga: BfR (Alemanha)" />
    <Selo t={t} a={CUT.dez} b={CUT.frito} texto="Média: Oregon State University (EUA)" />
    <Selo t={t} a={CUT.frito} b={T.ela - 0.08} texto="Óleo de fritura até 180 °C: Anvisa" />
    <Selo t={t} a={T.ela - 0.08} b={CUT.coz} texto="Resiste ao calor: Oregon State University" />
    <Selo t={t} a={CUT.coz} b={CUT.comeu} texto="Não reaproveite a água: BfR (Alemanha)" />
    <Selo t={t} a={CUT.comeu} b={CUT.pera} texto="Sintomas e casos raros: BfR (Alemanha)" />
    <Selo t={t} a={CUT.pera} b={CUT.quer} texto="Verde ou brotada, fora: Poison Control (EUA)" />
    <Selo t={t} a={CUT.quer} b={CUT.fim} texto="Como guardar: Poison Control (EUA)" />
    <Placa t={t} a={0} b={T.veneno - 0.1} texto="BATATA VERDE?" cor="#6CC24A" fs={62} />
    <Placa t={t} a={T.veneno - 0.1} b={CUT.cloro} texto="O VENENO VAI JUNTO" cor="#9A5BD0" fs={54} />
    <Placa t={t} a={CUT.cloro} b={T.clorofila - 0.1} texto="VERDE = VENENO?" cor="#F2C14E" fs={56} />
    <Placa t={t} a={T.clorofila - 0.1} b={CUT.vilao} texto="VERDE É DE FOLHA" cor="#3FBF4A" fs={56} />
    <Placa t={t} a={CUT.vilao} b={T.luz - 0.1} texto="QUEM É O VILÃO?" cor="#E8433A" fs={58} />
    <Placa t={t} a={T.luz - 0.1} b={CUT.solo} texto="A LUZ!" cor="#F2C14E" fs={70} />
    <Placa t={t} a={CUT.solo} b={CUT.luz} texto="BATATA NÃO É RAIZ" cor="#E8433A" fs={56} />
    <Placa t={t} a={CUT.luz} b={CUT.ai} texto="PEGOU LUZ..." cor="#F2C14E" fs={62} />
    <Placa t={t} a={CUT.ai} b={T.epraga - 0.08} texto="SOLANINA" cor="#9A5BD0" fs={66} />
    <Placa t={t} a={T.epraga - 0.08} b={CUT.dez} texto="A PRAGA É VOCÊ" cor="#E8433A" fs={58} />
    <Placa t={t} a={CUT.dez} b={CUT.frito} texto="MAIS DE 10 VEZES" cor="#9A5BD0" fs={58} />
    <Placa t={t} a={CUT.frito} b={T.nao - 0.1} texto="FRITAR RESOLVE?" cor="#F2C14E" fs={58} />
    <Placa t={t} a={T.nao - 0.1} b={CUT.coz} texto="NÃO ADIANTA" cor="#E8433A" fs={62} />
    <Placa t={t} a={CUT.coz} b={T.nada - 0.15} texto="E COZINHAR?" cor="#3E8EF7" fs={62} />
    <Placa t={t} a={T.nada - 0.15} b={CUT.comeu} texto="JOGA A ÁGUA FORA" cor="#E8433A" fs={56} />
    <Placa t={t} a={CUT.comeu} b={T.raro - 0.15} texto="COMEU DEMAIS..." cor="#A9C95A" fs={58} />
    <Placa t={t} a={T.raro - 0.15} b={CUT.pera} texto="AMARGOU, PAROU" cor="#E8433A" fs={58} />
    <Placa t={t} a={CUT.pera} b={T.obroto - 0.1} texto="PERA AÍ!" cor="#F2C14E" fs={66} />
    <Placa t={t} a={T.obroto - 0.1} b={CUT.lixo} texto="NO BROTO TEM MAIS" cor="#9A5BD0" fs={56} />
    <Placa t={t} a={CUT.lixo} b={CUT.quer} texto="VAI PRO LIXO" cor="#E8433A" fs={62} />
    <Placa t={t} a={CUT.quer} b={CUT.ceb} texto="COMO GUARDAR" cor="#3FBF4A" fs={60} />
    <Placa t={t} a={CUT.ceb} b={CUT.fim} texto="LONGE DA CEBOLA" cor="#B4587A" fs={58} />
    <Placa t={t} a={CUT.fim} b={T.END} texto="FRUTEIRA OU ARMÁRIO?" cor="#6FB7FF" fs={48} />
    {on(t, T.comenta, T.END) && <IconCircle x={850} y={215} r={70} icon="💬" delay={f(T.comenta + 0.08)} />}
  </>);
};
export const END = T.END;
export const DURATION = f(END);

export const Video = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cc = CAM.em(t);
  const kb = cc.borrao > 0.03 ? cc.borrao : 0;
  return (
    <AbsoluteFill style={{background: 'black'}}>
      <Borrao k={kb} />
      <Cena3D cam={CAM} extraFilter={kb ? 'url(#chicote)' : ''} />
      <Overlays />
      <Captions />
    </AbsoluteFill>
  );
};

// capa: a batata verde e a solanina no prato
export const Thumb = () => { globalThis.__CAPA = true; return (
  <AbsoluteFill style={{background: 'black'}}>
    <Sequence from={-f(T.prato + 0.1)}><Cena3D cam={CAM} /></Sequence>
    <div style={{position: 'absolute', left: 60, width: 852, top: 1260, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 78, lineHeight: 1.08, color: 'white', WebkitTextStroke: '20px black', paintOrder: 'stroke fill', textShadow: '0 8px 18px rgba(0,0,0,0.55)'}}>
      BATATA <span style={{color: '#9BE05A'}}>VERDE</span>?<br />FRITAR NÃO SALVA!
    </div>
  </AbsoluteFill>
); };
