// Peças comuns da cozinha do Pera AI (vindas de Carne.jsx, 2027-01-14): materiais, poses, cozinha, frigideira, panelão, vapor.
import React from 'react';
import * as THREE from 'three';
import {smooth, rnd, lerp} from './kit3d';
import {POSES_BETO} from './personagens';
import {RB, P, ESFERA, Estatico} from './personagens-roblox';
export {rnd, lerp};
export const PI = Math.PI;
export const ON = (t, a, b) => t >= a && t < b;
export const add = (a, d) => a.map((v, i) => v + (d[i] || 0));
export const rampa = (t, a, b) => smooth((t - a) / Math.max(0.05, b - a));

const _mb = {};
export const Basic = (cor, op = 1) => { const q = Math.round(op * 40) / 40; const k = cor + q; return _mb[k] || (_mb[k] = new THREE.MeshBasicMaterial({color: cor, toneMapped: false, transparent: q < 1, opacity: q, depthWrite: q >= 1})); };
const _vd = {};
export const Vidro = (cor, op, side) => { const q = Math.round(op * 40) / 40; const k = cor + q + (side || 0); return _vd[k] || (_vd[k] = new THREE.MeshStandardMaterial({color: cor, roughness: 0.25, transparent: true, opacity: q, depthWrite: false, side: side || THREE.FrontSide})); };
export const Bola = ({p = [0, 0, 0], s = [1, 1, 1], m, rot, sombra = false}) => <mesh position={p} rotation={rot} scale={s} material={m} geometry={ESFERA()} castShadow={sombra} receiveShadow={sombra} />;
export const Cil = ({p, r, r2, h, m, rot, sg = 24, sombra = true}) => (
  <mesh position={p} rotation={rot} material={m} castShadow={sombra} receiveShadow><cylinderGeometry args={[r, r2 === undefined ? r : r2, h, sg]} /></mesh>
);
export const CINZA = P('#8C929C', {rough: 0.4});

// ---------- tracinhos (vapor, água, gás) ----------
const _ar = {};
const matAr = (cor, op) => { const q = Math.round(op * 40) / 40; const k = cor + q; return _ar[k] || (_ar[k] = new THREE.MeshBasicMaterial({color: cor, transparent: true, opacity: q, depthWrite: false, toneMapped: false})); };
export const Fluxo = ({t, de, para, n = 9, vel = 0.5, cor = '#6FC8FF', k = 1, larg = 0.35, r = 0.03, onda = 0}) => {
  if (k < 0.02) return null;
  const d = [para[0] - de[0], para[1] - de[1], para[2] - de[2]];
  return <group>{Array.from({length: n}).map((_, i) => {
    const u = (t * vel + i / n + rnd(i * 3.3) * 0.08) % 1;
    const op = 0.9 * k * Math.sin(u * PI);
    const ox = (rnd(i * 5.1) - 0.5) * larg + onda * Math.sin(u * 7 + i), oy = (rnd(i * 9.7) - 0.5) * larg * 0.4, oz = (rnd(i * 2.9) - 0.5) * larg * 0.6;
    const s = r * (0.7 + 0.6 * rnd(i * 1.9));
    return op > 0.03 && <mesh key={i} position={[de[0] + d[0] * u + ox, de[1] + d[1] * u + oy, de[2] + d[2] * u + oz]} scale={[s, s * 1.35, s]} material={matAr(cor, op)} geometry={ESFERA()} />;
  })}</group>;
};


export const parado = (l, t) => POSES_BETO.parado(l, t);
POSES_BETO.ri = (l, t) => ({...POSES_BETO.comemora(l, t), boca: 1, sobrancelha: 0.4});
POSES_BETO.acenaE = (l, t) => ({...parado(l, t), aE: 2.55 + Math.sin(l * 9) * 0.25, fE: 0.15, cE: 0.35, hTilt: -0.1, sobrancelha: 0.3, boca: 0.7});
POSES_BETO.estende = (l, t) => ({...parado(l, t), aD: 0.12, fD: 1.25, cD: 0.25, hYaw: -0.12, hPitch: 0.16, olhoY: -0.6, sobrancelha: -0.3, boca: 0.2, firme: 1});
POSES_BETO.salga = (l, t) => ({...parado(l, t), aD: -0.1, fD: 1.35 + 0.09 * Math.sin(l * 2 * PI * 1.8), cD: 0.7, hPitch: 0.2, hYaw: 0.12, olhoY: -0.7, olhoX: 0.4, sobrancelha: 0.2, boca: 0.4, firme: 1});
POSES_BETO.poeAgua = (l, t) => ({...parado(l, t), aD: -0.15, fD: 1.1, cD: 0.55, aE: -0.15, fE: 1.1, cE: 0.55, hPitch: 0.22, olhoY: -0.8, sobrancelha: 0.4, boca: 0.5, firme: 1});
POSES_BETO.nojo = (l, t) => ({...parado(l, t), aE: 0.3, fE: 1.1, cE: 1.75, aD: 0.5, fD: 0.3, cD: 0.5, lean: -0.1, hTilt: -0.15, hPitch: -0.05, olhoY: -0.7, sobrancelha: -0.9, boca: 0.62});
POSES_BETO.espera = (l, t) => ({...parado(l, t), aD: 0.35, fD: 1.35, cD: 1.55, aE: 0.35, fE: 1.35, cE: 1.55, hTilt: 0.12 * Math.sin(l * 1.5), sobrancelha: 0.1, boca: 0.15, firme: 1});
POSES_BETO.alivio = (l, t) => ({...parado(l, t), aD: 0.35, fD: 0.5, cD: 0.9, aE: 0.35, fE: 0.5, cE: 0.9, hPitch: -0.06, sobrancelha: 0.5, boca: 0.8});
POSES_BETO.olhaE = (l, t) => ({...parado(l, t), aE: 1.3, fE: 0.45, cE: 0.1, hYaw: 0.5, olhoX: 1, olhoY: 0.4, lean: 0.03, sobrancelha: 0.5, boca: 0.6});

POSES_BETO.mexe = (l, t) => ({...parado(l, t), aD: -0.1, fD: 1.3 + 0.06 * Math.sin(l * 2 * PI * 1.1), cD: 0.55 + 0.05 * Math.sin(l * 2 * PI * 1.1 + 1), hPitch: 0.2, hYaw: 0.1, olhoY: -0.7, olhoX: 0.3, sobrancelha: 0.3, boca: 0.5, firme: 1});
POSES_BETO.cabeca = (l, t) => ({...parado(l, t), aE: 1.1, fE: 0.5, cE: 2.35, aD: 1.1, fD: 0.5, cD: 2.35, hTilt: 0.07 * Math.sin(l * 4), hPitch: 0.08, sobrancelha: 0.9, boca: 0.9, olhoY: -0.4});
POSES_BETO.guarda = (l, t) => ({...parado(l, t), aD: 0.35, fD: 1.35, cD: 0.25, hYaw: -0.35, olhoX: -0.8, hPitch: 0.05, lean: 0.05, sobrancelha: 0.3, boca: 0.4, firme: 1});
POSES_BETO.danca = (l, t) => ({...parado(l, t), aE: 1.9 + 0.4 * Math.sin(l * 6), aD: 1.9 - 0.4 * Math.sin(l * 6), cE: 0.7, cD: 0.7, hTilt: 0.14 * Math.sin(l * 6), y: 0.05 * Math.abs(Math.sin(l * 6)), sobrancelha: 0.5, boca: 0.8});
export const c01 = (x) => Math.max(0, Math.min(1, x));
export const mistura = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.round(c01(k) * 30) / 30).getHexString();

export const TAMPO = 0.95;
export const Cozinha = () => <Estatico>
  <RB p={[0, -0.03, 0]} s={[16, 0.06, 10]} r={0.02} c="#B98D62" sombra={false} />
  <RB p={[0, 1.9, -2.3]} s={[16, 3.8, 0.2]} r={0.04} c="#6FA39A" />
  {Array.from({length: 28}).map((_, i) => <RB key={i} p={[-2.1 + (i % 14) * 0.33, 1.15 + Math.floor(i / 14) * 0.33, -2.18]} s={[0.3, 0.3, 0.02]} r={0.02} c={(i * 7) % 5 === 0 ? '#E0A04F' : '#D9CDB4'} sombra={false} />)}
  <RB p={[0, 0.45, -1.85]} s={[4.8, 0.9, 0.7]} r={0.05} c="#A45A3C" />
  <RB p={[0, 0.93, -1.83]} s={[4.9, 0.06, 0.76]} r={0.02} c="#CFC6B4" />
  {[-1.8, -0.6, 0.6, 1.8].map((x) => <RB key={x} p={[x, 0.5, -1.49]} s={[1.05, 0.7, 0.02]} r={0.03} c="#B9694A" sombra={false} />)}
  <RB p={[-1.45, 2.4, -2.0]} s={[1.5, 0.8, 0.4]} r={0.05} c="#A45A3C" />
  {[-1.8, -1.1].map((x) => <RB key={x} p={[x, 2.4, -1.79]} s={[0.64, 0.68, 0.02]} r={0.03} c="#B9694A" sombra={false} />)}
  {/* prateleira com potes */}
  <RB p={[1.35, 2.15, -2.02]} s={[1.5, 0.05, 0.3]} r={0.02} c="#8A5A34" />
  {[['#E8433A', 0.8], ['#F2C14E', 1.15], ['#3E8EF7', 1.5], ['#F2EBDD', 1.85]].map(([c, x], i) => <Cil key={i} p={[x, 2.32, -2.02]} r={0.11} h={0.28 - (i % 2) * 0.06} m={P(c)} />)}
  {/* planta */}
  <Cil p={[2.35, 1.08, -1.8]} r={0.14} r2={0.1} h={0.24} m={P('#E9DCC3')} />
  <Bola p={[2.35, 1.35, -1.8]} s={[0.25, 0.24, 0.22]} m={P('#3FA34D', {rough: 0.8})} sombra />
  {/* ilha */}
  <RB p={[0, 0.44, 0.42]} s={[2.5, 0.88, 0.7]} r={0.06} c="#3F6E8C" />
  <RB p={[0, 0.915, 0.42]} s={[2.66, 0.07, 0.86]} r={0.03} c="#D6CBB5" />
  {[-0.82, 0, 0.82].map((x) => <RB key={x} p={[x, 0.46, 0.78]} s={[0.74, 0.66, 0.02]} r={0.03} c="#4B7F9F" sombra={false} />)}
</Estatico>;
export const Pendente = ({t}) => <group position={[0.4, 3.85, -0.8]} rotation={[0, 0, 0.03 * Math.sin(t * 1.1)]}>
  <Cil p={[0, -0.25, 0]} r={0.012} h={0.5} m={CINZA} sombra={false} />
  <Cil p={[0, -0.6, 0]} r={0.1} r2={0.28} h={0.22} m={P('#E8433A')} sombra={false} />
</group>;
export const Panelao = ({p, t}) => <group position={p}>
  <mesh position={[0, 0.2, 0]} material={P('#8FA0B3', {side: 2, rough: 0.3})} castShadow><cylinderGeometry args={[0.42, 0.4, 0.4, 36, 1, true]} /></mesh>
  <mesh position={[0, 0.4, 0]} rotation={[PI / 2, 0, 0]} material={P('#C4CED8', {rough: 0.3})}><torusGeometry args={[0.42, 0.02, 8, 36]} /></mesh>
  {[-1, 1].map((l) => <RB key={l} p={[l * 0.48, 0.33, 0]} s={[0.12, 0.05, 0.16]} r={0.02} c="#3A4250" />)}
  <Cil p={[0, 0.32, 0]} r={0.4} h={0.02} m={P('#E9A06A', {rough: 0.15})} sombra={false} sg={36} />
  {Array.from({length: 7}).map((_, i) => { const u = (t * 0.8 + i / 7) % 1, a = i * 2.4; return <Bola key={i} p={[Math.cos(a) * 0.3, 0.33, Math.sin(a) * 0.26]} s={[0.045 * Math.sin(u * PI), 0.03 * Math.sin(u * PI), 0.045 * Math.sin(u * PI)].map((v) => Math.max(0.006, v))} m={P('#F6C79C', {rough: 0.2})} />; })}
</group>;
export const Vapor = ({t, p, k = 1, n = 9, alto = 0.75, larg = 0.4}) => <Fluxo t={t} de={p} para={add(p, [0.05, alto, 0])} n={n} vel={0.4} k={0.55 * k} larg={larg} r={0.055} cor="#F4F1EA" onda={0.05} />;
export const FRI = [0.22, TAMPO, 0.42];
export const Frigideira = ({t, children}) => <group position={FRI}>
  <RB p={[0, 0.02, 0]} s={[1.15, 0.04, 0.66]} r={0.02} c="#2A2F3A" />
  <mesh position={[0, 0.05, 0]} rotation={[-PI / 2, 0, 0]} material={Basic('#F2642E')}><ringGeometry args={[0.3, 0.42, 40]} /></mesh>
  <mesh position={[0, 0.11, 0]} material={P('#4A5262', {side: 2, rough: 0.4})} castShadow><cylinderGeometry args={[0.5, 0.42, 0.11, 40, 1, true]} /></mesh>
  <Cil p={[0, 0.07, 0]} r={0.43} h={0.02} m={P('#363D4A', {rough: 0.35})} sg={40} />
  <RB p={[0.72, 0.15, 0.08]} s={[0.5, 0.05, 0.08]} rot={[0, -0.1, 0.12]} r={0.02} c="#C9693A" />
  {children}
</group>;
export const Espatula = () => <group rotation={[0.5, 0, 0]}><Cil p={[0, 0, 0.16]} r={0.018} h={0.42} m={P('#C9693A')} rot={[PI / 2, 0, 0]} /><RB p={[0, 0, 0.42]} s={[0.14, 0.02, 0.17]} r={0.01} c="#8C929C" /></group>;
