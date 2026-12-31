// "Por que fritar não salva a batata verde?" (útil de casa). Regras 34, 38 a 41, 45; jogo de montar. Tudo em código.
// Fatos: BfR (Alemanha), Poison Control (EUA), Oregon State University EM 9407, Embrapa Hortaliças, Anvisa (óleo até 180 °C). Ver fontes.md.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Medidor, Poeira} from './cena-viva';
import {Ele, Ela, Perita, Ambiente, LuzJogo, RB, P, Q, Estatico} from './personagens-roblox';
import {Acabamento, Aquece} from './cinema';
import {PI, ON, add, rampa, Basic, Vidro, Bola, Cil, Fluxo, c01, mistura, rnd, lerp, TAMPO, Cozinha, Pendente, Panelao, Vapor, Frigideira, Espatula, FRI} from './base';
import TJ from './tempos.json';
export {ON, add};
export const T = {...TJ};

export const CUT = {cloro: T.everde - 0.1, vilao: T.entao - 0.1, solo: T.batata2 - 0.1, luz: T.pegou - 0.1, ai: T.ai - 0.1, dez: T.uma - 0.1, frito: T.ah - 0.1, coz: T.ecoz - 0.1, comeu: T.comeu - 0.1,
  pera: T.pera - 0.08, lixo: T.ficou - 0.1, quer: T.quer - 0.1, ceb: T.longe - 0.2, fim: T.nasua - 0.1};
export const cenaEm = (t) => ON(t, CUT.solo, CUT.luz) ? 'C' : ON(t, CUT.luz, CUT.frito) ? 'S' : 'K';

// ---------- a batata: esfera amassada, olhinhos, brotos e carinha ----------
let _gbat; const geoBat = () => _gbat || (_gbat = (() => { const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
  const n = 1 + 0.07 * Math.sin(2.3 * x + 1.1) * Math.cos(2.9 * y + 0.4) + 0.05 * Math.sin(3.7 * z + 2 * x) - 0.06 * Math.max(0, x) * Math.abs(y); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; })());
const S0 = [0.2, 0.145, 0.145];
const naCasca = (a, b) => { const v = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; return [v[0] * S0[0], v[1] * S0[1], v[2] * S0[2]]; };
const OLHOS = [[-1.1, 0.35], [0.95, 0.5], [0.5, -0.45], [-0.55, -0.5], [1.4, -0.1], [-1.6, -0.1]];
const BROTOS = [[-1.0, 0.75, 0.5], [0.8, 0.85, -0.35], [0.0, 1.25, 0.05], [1.5, 0.45, -0.9], [-1.55, 0.4, 0.95], [0.35, 1.0, -0.15]];
// cara: 'feliz' | 'susto' | 'dorme' | 'brava'
export const Batata = ({p = [0, 0, 0], esc = 1, rot = [0, 0, 0], verde = 0, broto = 0, cara, folha = 0, t = 0, i = 0}) => {
  const c = mistura('#D6A35A', '#86AF45', verde), esq = mistura('#A8783C', '#5F8A2E', verde);
  const pis = Math.sin(t * 1.7 + i * 2.1) > 0.994 ? 0.15 : 1;
  return <group position={p} rotation={rot} scale={esc}>
    <mesh geometry={geoBat()} scale={S0} material={P(c, {rough: 0.65})} castShadow receiveShadow />
    {OLHOS.map(([a, b], k) => <Bola key={k} p={naCasca(a, b)} s={[0.02, 0.009, 0.012]} rot={[0, a, 0]} m={P(esq, {rough: 0.8})} />)}
    {broto > 0.04 && BROTOS.map(([a, b, r], k) => { const h = 0.12 * broto * (0.75 + 0.5 * rnd(k * 3.1)), q = naCasca(a, b); return <group key={k} position={[q[0] * 0.95, q[1] * 0.95, q[2] * 0.95]} rotation={[0.15, 0, r + 0.06 * Math.sin(t * 2 + k)]}>
      <Cil p={[0, h / 2, 0]} r={0.009} r2={0.018} h={h} m={P('#E9E2B0', {rough: 0.6})} sg={10} /><Bola p={[0, h, 0]} s={[0.022, 0.026, 0.022]} m={P('#B48AD0', {rough: 0.5})} /></group>; })}
    {folha > 0.04 && <group position={[0, S0[1] * 0.95, 0]} scale={folha}><Cil p={[0, 0.06, 0]} r={0.01} h={0.13} m={P('#5FA73A')} sg={10} />
      {[-1, 1].map((l) => <Bola key={l} p={[l * 0.07, 0.13, 0]} s={[0.075, 0.02, 0.045]} rot={[0, 0, l * (0.45 + 0.08 * Math.sin(t * 2.2))]} m={P('#6CC24A', {rough: 0.6})} sombra />)}</group>}
    {cara && <group position={[0, 0.02, 0.137]}>
      {[-1, 1].map((l) => cara === 'dorme'
        ? <mesh key={l} position={[l * 0.055, 0.01, 0.006]} rotation={[0, 0, PI]} material={Basic('#2A1A12')}><torusGeometry args={[0.022, 0.005, 6, 14, PI]} /></mesh>
        : <group key={l} position={[l * 0.055, 0.015, 0]} scale={[1, pis, 1]}><Bola s={cara === 'susto' ? [0.036, 0.042, 0.018] : [0.03, 0.034, 0.018]} m={Basic('#FFFFFF')} /><Bola p={[0, -0.002, 0.014]} s={[0.014, 0.018, 0.008]} m={Basic('#1A1A22')} /></group>)}
      {cara === 'brava' && [-1, 1].map((l) => <RB key={'s' + l} p={[l * 0.055, 0.062, 0.012]} rot={[0, 0, l * 0.4]} s={[0.055, 0.012, 0.012]} r={0.004} m={Basic('#3A2412')} sombra={false} />)}
      {cara === 'susto' ? <Bola p={[0, -0.06, 0.004]} s={[0.018, 0.024, 0.01]} m={Basic('#5A1A16')} />
        : <mesh position={[0, cara === 'brava' ? -0.07 : -0.045, 0.004]} rotation={[0, 0, cara === 'brava' ? 0 : PI]} material={Basic('#5A1A16')}><torusGeometry args={[0.024, 0.006, 6, 16, PI]} /></mesh>}
    </group>}
  </group>;
};
// ---------- a solanina: gotinha roxa com cara de poucos amigos ----------
export const Sol = ({p, s = 0.1, i = 0, t, k = 1, ri = 0, boia = 0}) => {
  if (k < 0.1) return null;
  const f = t * 2.4 + i * 1.9, y = boia ? 0.08 * Math.sin(f) * s : Math.abs(Math.sin(f)) * 0.14 * s, sq = 1 + 0.06 * Math.cos(2 * f);
  return <group position={[p[0], p[1] + y, p[2]]} scale={s * k} rotation={[0, 0, Math.sin(f) * 0.09]}>
    <Bola p={[0, 0.85, 0]} s={[0.8 / sq, 0.85 * sq, 0.72]} m={P('#9A5BD0', {rough: 0.35})} sombra />
    <Cil p={[0.06, 1.75, 0]} r={0.02} r2={0.42} h={0.7} m={P('#9A5BD0', {rough: 0.35})} rot={[0, 0, -0.14]} />
    {[-1, 1].map((l) => <group key={l} position={[l * 0.28, 1.0, 0.6]}><Bola s={[0.2, 0.23, 0.12]} m={Basic('#FFFFFF')} /><Bola p={[0, -0.02, 0.09]} s={[0.1, 0.12, 0.06]} m={Basic('#1A1A22')} />
      <RB p={[0, 0.27, 0.08]} rot={[0, 0, l * 0.42]} s={[0.4, 0.09, 0.08]} r={0.03} m={Basic('#4A1F70')} sombra={false} /></group>)}
    <mesh position={[0, 0.62, 0.68]} rotation={[0.1, 0, PI]} material={Basic('#3A1258')}><torusGeometry args={[ri ? 0.26 : 0.18, 0.055, 6, 16, PI]} /></mesh>
  </group>;
};
const Palito = ({p, rot, verde = 1, frito = 0}) => <RB p={p} rot={rot} s={[0.24, 0.05, 0.05]} r={0.012} c={mistura(mistura('#F2D27A', '#A9C95A', verde), '#C98F2E', frito)} />;
const Prato = ({p, esc = 1, children}) => <group position={p} scale={esc}><Cil p={[0, 0.02, 0]} r={0.3} r2={0.18} h={0.04} m={P('#CFE0EA', {rough: 0.3})} sg={40} /><Cil p={[0, 0.043, 0]} r={0.2} h={0.006} m={P('#B5CDDA', {rough: 0.3})} sg={40} sombra={false} />{children}</group>;
const Tabua = ({p, esc = 1}) => <group position={p} scale={esc}><RB p={[0, 0.02, 0]} s={[1.0, 0.045, 0.6]} r={0.02} c="#C98F55" /></group>;
export const FT = [0.32, TAMPO, 0.42];
const FR_P = [[-0.24, 0.24, 0.05, 0.3], [0.16, 0.25, 0.1, -0.4], [0.0, 0.25, -0.16, 0.9], [-0.04, 0.41, 0.03, 0.1]];
const Fruteira = ({p, esc = 1, verde = 0, t, cara}) => <group position={p} scale={esc}>
  <Cil p={[0, 0.02, 0]} r={0.2} h={0.04} m={P('#8A5230')} sg={36} />
  <mesh position={[0, 0.14, 0]} material={P('#B5703E', {side: 2, rough: 0.5})} castShadow><cylinderGeometry args={[0.5, 0.24, 0.2, 40, 1, true]} /></mesh>
  <mesh position={[0, 0.24, 0]} rotation={[PI / 2, 0, 0]} material={P('#8A5230')}><torusGeometry args={[0.5, 0.022, 8, 44]} /></mesh>
  <Cil p={[0, 0.08, 0]} r={0.33} h={0.03} m={P('#B5703E')} sg={36} />
  {FR_P.map(([x, y, z, r], i) => <Batata key={i} p={[x, y, z]} rot={[0, r * 0.4, r * 0.3]} esc={1.12} verde={c01(verde * 1.4 - i * 0.12)} t={t} i={i} cara={i === 3 || i < 2 ? cara : undefined} />)}
</group>;
const Luminaria = ({t, k}) => <group position={add(FT, [0.03, 1.32, 0])} rotation={[0, 0, 0.025 * Math.sin(t * 1.2)]}>
  <Cil p={[0, 0.7, 0]} r={0.012} h={1.1} m={P('#8C929C')} />
  <Cil p={[0, 0.08, 0]} r={0.09} r2={0.3} h={0.24} m={P('#E8433A')} sg={36} />
  <Bola p={[0, -0.06, 0]} s={[0.1, 0.1, 0.1]} m={Basic(mistura('#B9AE93', '#FFE58A', k))} />
  {k > 0.03 && <mesh position={[0, -0.56, 0]} material={Vidro('#FFE07A', 0.26 * k, THREE.DoubleSide)}><cylinderGeometry args={[0.22, 0.62, 0.95, 40, 1, true]} /></mesh>}
</group>;
// armário de madeira aberto, escurinho, com as batatas dormindo
export const ARM = [0.3, TAMPO, 0.36];
const Armario = ({p, esc = 1, t, cara = 'dorme'}) => <group position={p} scale={esc}>
  <RB p={[0, 0.4, -0.26]} s={[1.0, 0.8, 0.04]} r={0.01} c="#3A2A24" />
  <RB p={[0, 0.03, 0]} s={[1.04, 0.06, 0.56]} r={0.015} c="#8A5230" /><RB p={[0, 0.8, 0]} s={[1.08, 0.06, 0.6]} r={0.015} c="#A4663C" />
  {[-1, 1].map((l) => <RB key={l} p={[l * 0.5, 0.41, 0]} s={[0.05, 0.76, 0.56]} r={0.015} c="#8A5230" />)}
  {[-1, 1].map((l) => <group key={'d' + l} position={[l * 0.52, 0.41, 0.28]} rotation={[0, l * 1.05, 0]}><RB p={[l * 0.12, 0, 0]} s={[0.24, 0.72, 0.03]} r={0.01} c="#A4663C" /><Bola p={[l * 0.2, 0, 0.03]} s={[0.02, 0.02, 0.02]} m={P('#F2C14E')} /></group>)}
  {/* caixote com frestas */}
  {[0.12, 0.23].map((y) => <RB key={y} p={[0, y, 0.2]} s={[0.84, 0.075, 0.03]} r={0.01} c="#D9A866" />)}
  {[-0.41, 0.41].map((x) => <RB key={x} p={[x, 0.17, 0.0]} s={[0.03, 0.22, 0.42]} r={0.01} c="#D9A866" />)}
  {[[-0.24, 0.32, 0.06, 0.2], [0.22, 0.33, 0.06, -0.25], [0.0, 0.45, 0.0, 0.05]].map(([x, y, z, r], i) => <Batata key={i} p={[x, y + 0.006 * Math.sin(t * 1.6 + i), z]} rot={[0, 0, r]} esc={1.02} cara={cara} t={t} i={i} />)}
</group>;
const Cebola = ({p, esc = 1, t}) => <group position={p} scale={esc}>
  <Bola p={[0, 0.17, 0]} s={[0.2, 0.17, 0.19]} m={P('#B4587A', {rough: 0.35})} sombra />
  <Cil p={[0, 0.36, 0]} r={0.02} r2={0.07} h={0.12} m={P('#D9A06A')} /><Cil p={[0.03, 0.44, 0]} r={0.012} h={0.08} m={P('#D9A06A')} rot={[0, 0, -0.4]} />
  {[-1, 1].map((l) => <group key={l} position={[l * 0.065, 0.2, 0.175]}><Bola s={[0.034, 0.04, 0.018]} m={Basic('#FFFFFF')} /><Bola p={[0.008, 0, 0.014]} s={[0.015, 0.019, 0.008]} m={Basic('#1A1A22')} /></group>)}
  <mesh position={[0, 0.13, 0.186]} rotation={[0, 0, PI]} material={Basic('#5A1A2A')}><torusGeometry args={[0.045, 0.009, 6, 16, PI]} /></mesh>
</group>;
export const LIX = [0.74, TAMPO, 0.46];
const Lixeira = ({tampa}) => <group position={LIX} scale={0.92}>
  <mesh position={[0, 0.21, 0]} material={P('#4F9A5B', {side: 2, rough: 0.4})} castShadow><cylinderGeometry args={[0.25, 0.2, 0.42, 36, 1, true]} /></mesh>
  <Cil p={[0, 0.02, 0]} r={0.2} h={0.03} m={P('#3F7F4A')} />
  <group position={[0, 0.43, -0.25]} rotation={[-1.75 * tampa, 0, 0]}><Cil p={[0, 0.02, 0.25]} r={0.27} h={0.04} m={P('#3F7F4A')} sg={36} /><Bola p={[0, 0.07, 0.25]} s={[0.05, 0.04, 0.05]} m={P('#F2C14E')} /></group>
</group>;

// ============================================================
// C: a terra cortada (batata é caule, não raiz)
// ============================================================
export const SX = [40, 0, 0];
const VERDE = '#5FA73A';
export const BC = add(SX, [0.36, 0.92, -0.42]);
const CenaSolo = ({t}) => {
  const k = rampa(t, T.caule - 0.15, T.caule + 0.25);
  return <group>
    <Estatico>
      <RB p={add(SX, [0, -0.05, 0])} s={[14, 0.1, 10]} r={0.04} c="#5E8F4A" sombra={false} />
      <RB p={add(SX, [0, 2.2, -2.4])} s={[14, 5, 0.2]} r={0.05} c="#6FA9C9" />
      <RB p={add(SX, [0.3, 0.76, -0.95])} s={[2.6, 1.5, 0.8]} r={0.05} c="#7A4A2C" />
      <RB p={add(SX, [0.3, 1.52, -0.95])} s={[2.64, 0.12, 0.84]} r={0.05} c="#5FA73A" />
      {Array.from({length: 22}).map((_, i) => <Bola key={i} p={add(SX, [-0.9 + 2.4 * rnd(i * 2.7), 0.12 + 1.25 * rnd(i * 5.3), -0.55])} s={[0.03 + 0.03 * rnd(i), 0.025, 0.02]} m={P(i % 2 ? '#94603C' : '#5F3820', {rough: 0.9})} />)}
      {/* a planta: caule, folhas, raízes fininhas e o caule que engorda */}
      <Cil p={add(SX, [0.05, 1.55, -0.5])} r={0.035} h={1.0} m={P(VERDE)} />
      {[[-0.22, 1.85, 0.5], [0.26, 1.95, -0.5], [-0.17, 2.1, 0.7], [0.2, 2.18, -0.7], [0.03, 2.25, 0]].map(([x, y, r], i) => <Bola key={i} p={add(SX, [0.05 + x, y, -0.48])} s={[0.2, 0.07, 0.11]} rot={[0.3, 0, -r]} m={P(i % 2 ? '#6CC24A' : '#5DB53C', {rough: 0.7})} sombra />)}
      {[[-0.5, 0.42], [-0.28, 0.5], [-0.08, 0.55], [-0.72, 0.3]].map(([r, h], i) => <Cil key={i} p={add(SX, [0.05 + Math.sin(r) * h / 2, 1.08 - Math.cos(r) * h / 2, -0.5])} r={0.014} r2={0.006} h={h} m={P('#E3CFA4')} rot={[0, 0, r + 0.0]} sg={8} />)}
    </Estatico>
    <Cil p={add(SX, [0.13, 1.05, -0.48])} r={0.026} h={0.24} m={P(mistura('#D9C08A', '#7CC24A', k))} rot={[0, 0, 0.85]} />
    <Batata p={BC} esc={2.0 + 0.12 * k} t={t} cara={t < T.raiz ? 'feliz' : t < T.caule ? 'brava' : 'feliz'} rot={[0, 0, 0.05 * Math.sin(t * 2)]} />
    {ON(t, T.raiz - 0.15, T.caule - 0.1) && <Medidor t={t} p={add(SX, [-0.12, 0.5, -0.42])} valor="RAIZ? NÃO" a={T.raiz - 0.15} faixa="#E8433A" haste={0.02} largura={0.62} />}
    {t >= T.caule - 0.1 && <Medidor t={t} p={add(BC, [0.05, 0.22, 0.16])} valor="CAULE!" a={T.caule - 0.1} faixa="#3FBF4A" haste={0.12} largura={0.56} />}
    <Ele t={t} position={add(SX, [-0.78, 0.04, 0.15])} scale={0.72} rotationY={0.35} acoes={[{t: 0, a: 'pensa'}, {t: T.raiz - 0.1, a: 'surpresa'}, {t: T.caule - 0.1, a: 'olhaE'}]} />
    <Poeira t={t} centro={add(SX, [0, 1.6, 0])} caixa={[4, 2.4, 3]} n={10} cor="#FFF3C8" />
  </group>;
};

// ============================================================
// S: a batata gigante na mesa
// ============================================================
export const ST = [80, 0, 0];
export const GB = add(ST, [0.22, 1.0, -0.3]);
export const ELE_S = add(ST, [-0.8, 0.04, 0.12]);
const Besouro = ({p, ry = 0, t, anda = 1}) => <group position={p} rotation={[0, ry, 0]} scale={0.95}>
  <Bola p={[0, 0.1, 0]} s={[0.15, 0.1, 0.12]} m={P('#E8A33D', {rough: 0.3})} sombra />
  {[-0.08, -0.03, 0.03, 0.08].map((x) => <RB key={x} p={[x, 0.165 - Math.abs(x) * 0.3, 0.04]} s={[0.014, 0.05, 0.16]} r={0.005} c="#3A2412" sombra={false} />)}
  <Bola p={[-0.16, 0.1, 0]} s={[0.075, 0.07, 0.075]} m={P('#C96A2E', {rough: 0.35})} sombra />
  {[-1, 1].map((l) => <group key={l} position={[-0.21, 0.125, l * 0.032 + 0.02]}><Bola s={[0.02, 0.027, 0.025]} m={Basic('#FFFFFF')} /><Bola p={[-0.015, 0, 0.008]} s={[0.01, 0.013, 0.013]} m={Basic('#1A1A22')} /></group>)}
  {[-1, 1].map((l) => <Cil key={'a' + l} p={[-0.2, 0.2, l * 0.03]} r={0.005} h={0.1} m={P('#3A2412')} rot={[0, 0, 0.5]} />)}
  {[-0.09, 0, 0.09].map((x, i) => <Cil key={x} p={[x, 0.03, 0.12]} r={0.009} h={0.09} m={P('#3A2412')} rot={[0.4, 0, anda * 0.35 * Math.sin(t * 9 + i * 2)]} />)}
</group>;
const TOPO = [[-0.12, 0.27, 0.12], [0.16, 0.26, 0.1], [-0.3, 0.18, 0.12], [0.33, 0.17, 0.1], [0.02, 0.29, -0.08], [-0.2, 0.25, -0.1], [0.24, 0.23, -0.1], [-0.42, 0.06, 0.12], [0.44, 0.04, 0.12], [0.02, 0.27, 0.2]];
const CenaMesa = ({t}) => {
  const fase = t < CUT.ai ? 0 : t < CUT.dez ? 1 : 2;
  const luz = fase === 0 ? rampa(t, T.luz2 - 0.15, T.luz2 + 0.2) : 1;
  const verde = fase === 0 ? 0.75 * rampa(t, T.luz2, T.virar) : fase === 1 ? 0.85 : 1;
  const foge = rampa(t, T.praga + 0.05, T.epraga + 0.1), chega = rampa(t, T.defesa - 0.35, T.praga - 0.15);
  const n = fase === 1 ? 4 : 10;
  const acoes = fase === 0 ? [{t: 0, a: 'olhaE'}, {t: T.acha - 0.1, a: 'duvida'}, {t: T.virar - 0.1, a: 'surpresa'}] : fase === 1 ? [{t: 0, a: 'olhaE'}, {t: T.defesa - 0.1, a: 'pensa'}, {t: T.epraga - 0.05, a: 'duvida'}, {t: T.voce - 0.15, a: 'cabeca'}]
    : [{t: 0, a: 'pensa'}, {t: T.dez - 0.1, a: 'surpresa'}, {t: T.normal, a: 'nojo'}];
  const gp = fase === 2 ? add(GB, [-0.14, 0, -0.05]) : GB;
  const v = rampa(t, T.voce - 0.12, T.voce + 0.12);
  return <group>
    <Estatico>
      <RB p={add(ST, [0, -0.05, 0])} s={[14, 0.1, 10]} r={0.04} c="#46599A" sombra={false} />
      <RB p={add(ST, [0, 1.9, -2.2])} s={[14, 4.6, 0.2]} r={0.05} c="#5C76B8" />
      <RB p={add(ST, [0.25, 0.62, -0.3])} s={[2.0, 0.12, 1.2]} r={0.05} c="#D39A5E" />
      {[-0.55, 1.05].map((x) => <RB key={x} p={add(ST, [x, 0.28, -0.3])} s={[0.26, 0.56, 0.9]} r={0.05} c="#8A5A34" />)}
    </Estatico>
    {fase === 0 && luz > 0.03 && <mesh position={add(GB, [0, 1.35, 0])} material={Vidro('#FFE07A', 0.24 * luz, THREE.DoubleSide)}><cylinderGeometry args={[0.12, 0.78, 3.4, 40, 1, true]} /></mesh>}
    <Batata p={gp} esc={2.3} verde={verde} t={t} folha={fase === 0 ? 1.1 * rampa(t, T.virar - 0.1, T.planta + 0.1) : fase === 1 ? 1.1 : 0.9}
      cara={fase === 0 ? (t < T.luz2 - 0.1 ? 'dorme' : t < T.virar ? 'susto' : 'feliz') : fase === 1 ? 'brava' : 'feliz'} rot={[0, 0, 0.04 * Math.sin(t * 2.2)]} />
    {fase >= 1 && TOPO.slice(0, n).map((q, i) => { const a = fase === 1 ? T.solanina - 0.15 + i * 0.12 : i < 1 ? CUT.dez : T.dez - 0.25 + i * 0.05; const k = rampa(t, a, a + 0.22); return <Sol key={i} p={add(gp, [q[0], q[1] - 0.05 * (1 - k), q[2]])} s={0.115} i={i} t={t} k={k} />; })}
    {fase === 0 && t >= T.virar - 0.1 && <Medidor t={t} p={add(GB, [0.3, 0.2, 0.2])} valor="VIROU PLANTA" a={T.virar - 0.05} faixa="#3FBF4A" haste={0.5} largura={0.72} />}
    {fase === 1 && chega > 0.02 && foge < 0.99 && <Besouro p={add(ST, [lerp(1.5, 0.74, chega) + 0.9 * foge, 0.68, 0.18])} ry={foge > 0.02 ? PI : 0} t={t} />}
    {fase === 1 && v > 0.05 && <group>
      <Medidor t={t} p={add(ELE_S, [0.14, 1.68, 0])} valor="PRAGA" a={T.voce - 0.12} faixa="#E8433A" haste={0.1} largura={0.5} />
      <Besouro p={add(ST, [-0.34, 0.68, 0.2])} t={t} anda={0} /></group>}
    {fase === 2 && <>
      <Batata p={add(ST, [0.76, 0.83, 0.16])} esc={1.05} t={t} i={3} cara="feliz" />
      <Medidor t={t} p={add(ST, [0.76, 0.96, 0.14])} valor="NORMAL" a={CUT.dez + 0.2} faixa="#3FBF4A" haste={0.06} largura={0.4} />
      <Medidor t={t} p={add(gp, [-0.06, 0.42, 0])} valor={t < T.dez - 0.15 ? '?' : `${Math.round(lerp(1, 10, rampa(t, T.dez - 0.15, T.dez + 0.3)))}X`} a={CUT.dez + 0.1} faixa="#E8433A" haste={0.3} largura={0.56} />
    </>}
    <Ele t={t} position={ELE_S} scale={0.72} rotationY={0.35} acoes={acoes} />
    <Poeira t={t} centro={add(ST, [0, 1.6, 0])} caixa={[4, 2.4, 3]} n={10} cor="#FFF3C8" />
  </group>;
};

// ============================================================
// A CENA INTEIRA
// ============================================================
export const ELE_K = [-0.5, 0.04, -0.4];
const GAN = [{t: 0, a: 'mexe'}, {t: T.veneno - 0.1, a: 'surpresa'}, {t: T.prato - 0.1, a: 'cabeca'}];
const CLO = [{t: 0, a: 'duvida'}, {t: T.veneno2, a: 'pensa'}, {t: T.clorofila - 0.1, a: 'surpresa'}, {t: T.cor - 0.05, a: 'olhaE'}];
const VIL = [{t: 0, a: 'duvida'}, {t: T.luz - 0.15, a: 'apontaCima'}, {t: T.cozinha - 0.05, a: 'cabeca'}];
const FRT = [{t: 0, a: 'mexe'}], FRT2 = [{t: 0, a: 'cabeca'}, {t: T.oleo - 0.1, a: 'aponta'}, {t: T.cento, a: 'pensa'}, {t: T.ela - 0.1, a: 'duvida'}, {t: T.duzentos - 0.1, a: 'surpresa'}];
const COZ = [{t: 0, a: 'mexe'}, {t: T.so - 0.1, a: 'pensa'}, {t: T.nada - 0.15, a: 'surpresa'}, {t: T.caldo - 0.05, a: 'nojo'}];
const COM = [{t: 0, a: 'alivio'}, {t: T.enjoo - 0.1, a: 'nojo'}, {t: T.barriga - 0.35, a: 'espera'}, {t: T.raro - 0.1, a: 'pensa'}, {t: T.amarga - 0.15, a: 'nojo'}, {t: T.para - 0.1, a: 'cabeca'}];
const PER = [{t: 0, a: 'surpresa'}, {t: T.brotou - 0.05, a: 'olhaE'}, {t: T.mais - 0.1, a: 'cabeca'}], PERI = [{t: 0, a: 'peraAi'}, {t: T.obroto - 0.1, a: 'lupa'}];
const LI = [{t: 0, a: 'aponta'}, {t: T.vaipro - 0.05, a: 'olhaE'}, {t: T.lixo + 0.1, a: 'alivio'}];
const QU = [{t: 0, a: 'pensa'}, {t: T.gosta - 0.1, a: 'olhaE'}, {t: T.fresco, a: 'alivio'}, {t: T.ar - 0.1, a: 'comemora'}];
const CE = [{t: 0, a: 'aponta'}, {t: T.ogas - 0.1, a: 'nojo'}, {t: T.brotar - 0.1, a: 'surpresa'}, {t: T.pessima - 0.1, a: 'ri'}];
const FI_A = [{t: 0, a: 'duvida'}, {t: T.fruteira - 0.15, a: 'pensa'}, {t: T.armario - 0.15, a: 'olhaE'}, {t: T.comenta - 0.1, a: 'aponta'}, {t: T.inscreve - 0.4, a: 'acenaE'}];
const FI_ELA = [{t: 0, a: 'pensa'}, {t: T.fruteira - 0.15, a: 'surpresa'}, {t: T.armario - 0.1, a: 'alivio'}, {t: T.comenta - 0.1, a: 'aponta'}, {t: T.inscreve - 0.4, a: 'comemora'}];
const FI_P = [{t: 0, a: 'parado'}, {t: T.comenta - 0.1, a: 'pulo'}, {t: T.inscreve - 0.3, a: 'acena'}];
const ESP = {obj: <Espatula />, pos: [0, -0.02, 0.05], rot: [0, 0, 0]};
export const CB = [0.2, TAMPO, 0.42];
const PAL = Array.from({length: 13}).map((_, i) => [Math.cos(i * 2.4) * 0.28 * Math.sqrt((i + 0.5) / 13), 0.1 + 0.03 * (i % 3), Math.sin(i * 2.4) * 0.26 * Math.sqrt((i + 0.5) / 13), i * 1.3]);
const PR = [0.7, TAMPO, 0.6], PG = [0.0, TAMPO, 0.36];
export const Cena3D = ({cam: CAM, extraFilter = '', tFix}) => {
  const frame = useCurrentFrame();
  const t = tFix ?? frame / 30;
  const c = cenaEm(t), e = (a, b) => ON(t, CUT[a], CUT[b]);
  const centro = c === 'K' ? [0, 1.0, 0] : c === 'S' ? add(ST, [0, 1, 0]) : add(SX, [0, 1, 0]);
  const fundo = c === 'K' ? '#6FA39A' : c === 'S' ? '#5C76B8' : '#6FA9C9';
  const arco = (a, b, k, h) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + h * Math.sin(PI * k), lerp(a[2], b[2], k)];
  const gancho = t < CUT.cloro, fimJ = t >= CUT.fim;
  const joga = rampa(t, T.vaipro - 0.05, T.lixo + 0.1), br = rampa(t, T.brotou - 0.15, T.brotou + 0.5);
  return (
    <AbsoluteFill style={{background: fundo, filter: extraFilter || undefined}}>
      <ThreeCanvas flat shadows={Q.sombra > 0} dpr={Q.dpr} gl={{antialias: Q.aa}} width={1080} height={1920} camera={{fov: 42, position: [0, 2, 5], near: 0.05, far: 400}}>
        <CAM.Cam t={t} />
        <Ambiente k={0.22} />
        <LuzJogo alvo={centro} area={6} />
        <ambientLight intensity={0.45} color="#FFF4E6" />
        {c === 'K' && <>
          <Cozinha />
          {!e('vilao', 'solo') && <Pendente t={t} />}
          {gancho && <>
            <group position={[PG[0] - FRI[0] * 0.8, TAMPO * 0.2, PG[2] - FRI[2] * 0.8]} scale={0.8}><Frigideira t={t}>
              {PAL.slice(0, 8).map(([x, y, z, r], i) => <Palito key={i} p={[x, y, z]} rot={[0, r + 0.12 * Math.sin(t * 3 + i), 0]} frito={0.2} />)}
            </Frigideira></group>
            <Vapor t={t} p={add(PG, [0, 0.2, 0])} k={0.8} n={8} alto={0.5} />
            <Prato p={PR} esc={0.85} />
            {[0, 1, 2, 3].map((i) => { const k = rampa(t, T.vai - 0.15 + i * 0.13, T.vai + 0.3 + i * 0.13), a = add(PG, [-0.15 + i * 0.11, 0.13, 0.05]), b = add(PR, [-0.1 + (i % 2) * 0.17, 0.06 + 0.035 * (i >> 1), -0.03 + 0.07 * (i % 2)]); return <Palito key={i} p={arco(a, b, k, 0.4)} rot={[0, i + k * 2, 0.6 * Math.sin(PI * k)]} frito={0.2} />; })}
            {[0, 1, 2].map((i) => { const k = rampa(t, T.vai + i * 0.2, T.vai + 0.45 + i * 0.2), a = add(PG, [-0.2 + i * 0.2, 0.13, 0.14]), b = add(PR, [-0.13 + i * 0.13, 0.12, 0.05]); return <Sol key={i} p={arco(a, b, k, 0.5)} s={0.095} i={i} t={t} ri={1} />; })}
            <Ele t={t} position={ELE_K} rotationY={0.15} acoes={GAN} maoD={ESP} />
          </>}
          {e('cloro', 'vilao') && <>
            <Tabua p={add(CB, [-0.08, 0, 0])} esc={0.8} />
            <Batata p={add(CB, [-0.08, 0.25, 0.05])} esc={1.6} verde={1} t={t} cara="feliz" rot={[0, 0, 0.05 * Math.sin(t * 2)]} />
            <Cil p={[0.82, TAMPO + 0.12, 0.3]} r={0.14} r2={0.1} h={0.24} m={P('#C96A3E')} />
            {[0, 1, 2, 3, 4].map((i) => <Bola key={i} p={[0.82 + 0.13 * Math.sin(i * 1.26), TAMPO + 0.36 + 0.05 * (i % 2), 0.3 + 0.1 * Math.cos(i * 1.26)]} s={[0.12, 0.045, 0.075]} rot={[0, i * 1.26, 0.6 * Math.cos(i) + 0.05 * Math.sin(t * 2 + i)]} m={P('#86AF45', {rough: 0.6})} sombra />)}
            {t >= T.clorofila - 0.1 && <Fluxo t={t} de={[0.8, TAMPO + 0.4, 0.42]} para={add(CB, [0.05, 0.35, 0.25])} n={7} vel={0.45} cor="#8EDB57" r={0.03} larg={0.12} k={rampa(t, T.clorofila - 0.1, T.clorofila + 0.2)} />}
            {t >= T.clorofila - 0.05 && <Medidor t={t} p={add(CB, [0.4, 0.42, 0.0])} valor="CLOROFILA" a={T.clorofila - 0.05} faixa="#3FBF4A" haste={0.2} largura={0.66} />}
            <Ele t={t} position={ELE_K} rotationY={0.15} acoes={CLO} />
          </>}
          {e('vilao', 'solo') && <>
            <Fruteira p={FT} esc={0.95} verde={rampa(t, T.luz, T.cozinha + 0.5)} t={t} cara={t < T.luz ? 'feliz' : 'susto'} />
            <Luminaria t={t} k={rampa(t, T.luz - 0.12, T.luz + 0.1)} />
            <Ele t={t} position={[-0.55, 0.04, -0.4]} rotationY={0.15} acoes={VIL} />
          </>}
          {e('frito', 'coz') && <>
            <Frigideira t={t}>
              <Cil p={[0, 0.12, 0]} r={0.455} h={0.02} m={P('#E0A92E', {rough: 0.12})} sg={40} sombra={false} />
              {PAL.map(([x, y, z, r], i) => <Palito key={i} p={[x, y + 0.035 + 0.008 * Math.sin(t * 4 + i), z]} rot={[0, r, 0.05 * Math.sin(t * 3 + i)]} frito={rampa(t, T.ah, T.duzentos)} />)}
              {Array.from({length: 9}).map((_, i) => { const u = (t * 0.7 + i / 9) % 1, a = i * 2.4; return <Bola key={'b' + i} p={[Math.cos(a) * 0.38, 0.135, Math.sin(a) * 0.36]} s={[0.03, 0.02, 0.03].map((v) => Math.max(0.004, v * Math.sin(u * PI)))} m={P('#F8D56A', {rough: 0.2})} />; })}
              {t >= T.nao - 0.1 && [0, 1, 2].map((i) => <Sol key={i} p={[-0.24 + i * 0.24, 0.13, 0.24 - 0.06 * (i % 2)]} s={0.125} i={i} t={t} k={rampa(t, T.nao - 0.1 + i * 0.1, T.nao + 0.15 + i * 0.1)} ri={1} boia={1} />)}
            </Frigideira>
            <Vapor t={t} p={add(FRI, [0, 0.25, -0.1])} k={0.7} n={9} alto={0.6} />
            {t >= T.cento - 0.35 && t < T.ela - 0.05 && <Medidor t={t} p={add(FRI, [0.3, 0.15, 0.05])} valor={Math.round(lerp(120, 180, rampa(t, T.cento - 0.3, T.cento + 0.6)))} unidade="°C" a={T.cento - 0.35} faixa="#F2C14E" haste={0.4} largura={0.58} />}
            {t >= T.ela - 0.05 && <Medidor t={t} p={add(FRI, [0.0, 0.36, 0.2])} valor={t < T.duzentos - 0.2 ? '180 °C?' : '+200 °C'} a={T.ela - 0.05} faixa="#9A5BD0" haste={0.16} largura={0.64} />}
            {t < T.nao - 0.1 ? <Ele key="a" t={t} position={ELE_K} rotationY={0.2} acoes={FRT} maoD={ESP} /> : <Ele key="b" t={t} position={ELE_K} rotationY={0.2} acoes={FRT2} />}
          </>}
          {e('coz', 'comeu') && <>
            <Panelao t={t} p={add(CB, [0, 0, 0])} />
            {[[-0.16, 0.06, 0], [0.17, 0.0, 1]].map(([x, z, i]) => <Batata key={i} p={add(CB, [x, 0.4 + 0.012 * Math.sin(t * 2 + i), z])} esc={1.0} verde={0.9} t={t} i={i} />)}
            {[0, 1, 2].map((i) => <Sol key={i} p={add(CB, [[-0.24, -0.08, 0.17][i], 0.5, [0.06, 0.06, 0.02][i]])} s={0.105} i={i} t={t} ri={1} />)}
            {(() => { const k = rampa(t, T.passa - 0.1, T.agua + 0.05); return <Sol p={arco(add(CB, [0.26, 0.48, 0.04]), add(CB, [0.02, 0.32, 0.27]), k, 0.22)} s={0.1} i={4} t={t} boia={1} />; })()}
            <Vapor t={t} p={add(CB, [0, 0.5, -0.1])} />
            {t >= T.nada - 0.15 && <Medidor t={t} p={add(CB, [0.22, 0.44, 0.0])} valor="CALDO? NÃO" a={T.nada - 0.15} faixa="#E8433A" haste={0.42} largura={0.68} />}
            <Ele t={t} position={ELE_K} rotationY={0.15} acoes={COZ} />
          </>}
          {e('comeu', 'pera') && (() => { const k = rampa(t, T.para - 0.1, T.comer); return <>
            <Prato p={[0.18 + 0.28 * k, TAMPO, 0.5]} esc={1.15}>
              {PAL.slice(0, 9).map(([x, y, z, r], i) => <Palito key={i} p={[x * 0.55, y - 0.03 + 0.012 * i, z * 0.55]} rot={[0, r, 0]} frito={0.25} />)}
              {[0, 1, 2].map((i) => <Sol key={i} p={[-0.13 + i * 0.13, 0.19, 0.04]} s={0.08} i={i} t={t} ri={1} />)}
            </Prato>
            {ON(t, T.enjoo - 0.1, T.raro - 0.15) && <Fluxo t={t} de={[0.0, 1.95, -0.2]} para={[0.12, 2.4, -0.2]} n={5} vel={0.4} cor="#A9C95A" r={0.04} larg={0.3} k={0.8} />}
            {ON(t, T.raro - 0.1, T.amarga - 0.15) && <Medidor t={t} p={[0.35, TAMPO + 0.22, 0.45]} valor="É RARO" a={T.raro - 0.1} faixa="#3E8EF7" haste={0.3} largura={0.54} />}
            {t >= T.amarga - 0.1 && <Medidor t={t} p={[0.2 + 0.28 * k, TAMPO + 0.22, 0.45]} valor="AMARGA!" a={T.amarga - 0.1} faixa="#E8433A" haste={0.3} largura={0.58} />}
            <Ele t={t} position={ELE_K} rotationY={0.12} acoes={COM} />
          </>; })()}
          {e('pera', 'lixo') && <>
            <Tabua p={add(CB, [-0.1, 0, 0])} esc={0.8} />
            <Batata p={add(CB, [-0.16, 0.25, 0.05])} esc={1.5} verde={0.15} broto={1.25 * br} t={t} cara={t < T.brotou ? 'feliz' : 'susto'} />
            {t >= T.obroto - 0.1 && [[-0.46, 0.5], [-0.14, 0.63], [0.15, 0.52]].map(([x, y], i) => <Sol key={i} p={add(CB, [x, y, 0.1])} s={0.09} i={i} t={t} k={rampa(t, T.obroto + i * 0.12, T.obroto + 0.25 + i * 0.12)} ri={1} />)}
            <Ele t={t} position={[-0.58, 0.04, -0.42]} rotationY={0.15} acoes={PER} />
            <Perita t={t} position={[0.72, TAMPO, 0.42]} rotationY={-0.35} scale={0.4} acoes={PERI} />
          </>}
          {e('lixo', 'quer') && <>
            <Lixeira tampa={rampa(t, T.broto2 - 0.1, T.broto2 + 0.25) * (1 - rampa(t, T.lixo + 0.12, T.lixo + 0.32))} />
            {joga < 0.98 && <Batata p={arco(add(CB, [-0.05, 0.2, 0.08]), add(LIX, [0, 0.2, 0]), joga, 0.75)} esc={1.35 - 0.45 * joga} verde={1} broto={t < T.verde3 ? 0 : 1.1 * rampa(t, T.broto2 - 0.4, T.broto2)} rot={[0, 0, -4 * joga]} t={t} cara="susto" />}
            <Ele t={t} position={[-0.56, 0.04, -0.4]} rotationY={0.15} acoes={LI} />
          </>}
          {e('quer', 'ceb') && <>
            <Armario p={ARM} esc={0.95} t={t} />
            {ON(t, T.escuro - 0.15, T.fresco - 0.1) && <Medidor t={t} p={add(ARM, [0, 0.78, 0.15])} valor="ESCURO" a={T.escuro - 0.15} faixa="#26365F" haste={0.12} largura={0.62} />}
            {ON(t, T.fresco - 0.1, T.ar - 0.2) && <Medidor t={t} p={add(ARM, [0, 0.78, 0.15])} valor="FRESCO" a={T.fresco - 0.1} faixa="#3E8EF7" haste={0.12} largura={0.62} />}
            {t >= T.ar - 0.2 && <Medidor t={t} p={add(ARM, [0, 0.78, 0.15])} valor="COM AR" a={T.ar - 0.2} faixa="#3FBF4A" haste={0.12} largura={0.62} />}
            {t >= T.ar - 0.3 && <Fluxo t={t} de={add(ARM, [-0.55, 0.3, 0.42])} para={add(ARM, [0.6, 0.36, 0.42])} n={9} vel={0.5} cor="#CFEBFF" r={0.024} larg={0.3} k={0.8} />}
            <Ele t={t} position={[-0.68, 0.04, -0.42]} rotationY={0.2} acoes={QU} />
          </>}
          {e('ceb', 'fim') && <>
            <Cebola p={[-0.12, TAMPO, 0.5]} esc={1.25} t={t} />
            <Batata p={[0.62, TAMPO + 0.2, 0.48]} esc={1.35} t={t} broto={1.3 * rampa(t, T.faz, T.rapido)} cara={t < T.gas ? 'feliz' : t < T.pessima ? 'susto' : 'brava'} />
            {t >= T.gas - 0.15 && <Fluxo t={t} de={[0.1, TAMPO + 0.3, 0.55]} para={[0.5, TAMPO + 0.36, 0.55]} n={9} vel={0.55} cor="#D9F09A" r={0.04} larg={0.22} k={rampa(t, T.gas - 0.15, T.gas + 0.1)} />}
            {t >= T.brotar - 0.2 && <Medidor t={t} p={[0.62, TAMPO + 0.42, 0.4]} valor="BROTOU!" a={T.brotar - 0.2} faixa="#E8433A" haste={0.3} largura={0.54} />}
            <Ele t={t} position={[-0.55, 0.04, -0.42]} rotationY={0.2} acoes={CE} />
          </>}
          {fimJ && <>
            <Ele t={t} position={[-0.52, 0.04, -0.42]} rotationY={0.12} acoes={FI_A} />
            <Ela t={t} position={[0.62, 0.04, -0.42]} rotationY={-0.15} acoes={FI_ELA} />
            <Fruteira p={[-0.58, TAMPO, 0.5]} esc={0.6} verde={rampa(t, T.fruteira - 0.2, T.fruteira + 0.4)} t={t} cara={t < T.fruteira ? 'feliz' : 'susto'} />
            <Armario p={[0.62, TAMPO, 0.42]} esc={0.56} t={t} />
            <Perita t={t} position={[0.04, TAMPO, 0.4]} scale={0.36} acoes={FI_P} />
          </>}
          <Poeira t={t} centro={[0, 1.7, -0.3]} caixa={[4, 2.2, 2]} n={10} cor="#FFF3C8" />
        </>}
        {c === 'C' && <CenaSolo t={t} />}
        {c === 'S' && <CenaMesa t={t} />}
        {Q.pos && <><Aquece /><Acabamento cam={CAM} t={t} dof={Q.dof} /></>}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
