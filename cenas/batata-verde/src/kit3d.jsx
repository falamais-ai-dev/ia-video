// Peças 3D low-poly reaproveitáveis do vídeo dos vikings (versão B, regra 20).
// Tudo feito com primitivas do three.js (sem modelos de terceiros): câmera por spline,
// capacetes, viking de brinquedo, barco, chamas, texturas desenhadas em canvas.
import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

export const W = 1080, H = 1920;
export const lerp = (a, b, p) => a + (b - a) * p;
export const c01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { const p = c01(x); return p * p * (3 - 2 * p); };
export const rnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const V = (a) => new THREE.Vector3(...a);

// ---------- câmera: spline Catmull-Rom pelos quadros-chave (nunca para) ----------
// keys: [{t, pos, look}] com t em segundos do vídeo
export const rig = (keys, fov = 42) => {
  const pc = new THREE.CatmullRomCurve3(keys.map((k) => V(k.pos)), false, 'catmullrom', 0.35);
  const lc = new THREE.CatmullRomCurve3(keys.map((k) => V(k.look)), false, 'catmullrom', 0.35);
  const n = keys.length - 1;
  const u = (t) => {
    if (t <= keys[0].t) return 0;
    for (let i = 0; i < n; i++) if (t <= keys[i + 1].t) return (i + (t - keys[i].t) / (keys[i + 1].t - keys[i].t)) / n;
    return 1;
  };
  const at = (t) => ({pos: pc.getPoint(u(t)), look: lc.getPoint(u(t))});
  const project = (t, p) => {
    const {pos, look} = at(t);
    const c = new THREE.PerspectiveCamera(fov, W / H, 0.1, 200);
    c.position.copy(pos); c.lookAt(look); c.updateMatrixWorld(); c.updateProjectionMatrix();
    const v = V(p).project(c);
    return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
  };
  const Cam = ({t}) => {
    const {camera} = useThree();
    const {pos, look} = at(t);
    camera.position.copy(pos);
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.lookAt(look);
    return null;
  };
  return {at, project, Cam, fov};
};

export const Lights = ({sun = [4, 8, 6], warm = '#fff0d2', amb = 1.0, shadowBox = 8}) => (
  <>
    <ambientLight intensity={amb} color="#fff4e0" />
    <hemisphereLight args={['#dff4ff', '#a8784c', 0.6]} />
    <directionalLight position={sun} intensity={2.0} color={warm} castShadow shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-shadowBox} shadow-camera-right={shadowBox} shadow-camera-top={shadowBox} shadow-camera-bottom={-shadowBox} shadow-bias={-0.0008} />
  </>
);

// caixa de a=[x0,y0,z0] até b=[x1,y1,z1]
export const Box = ({a, b, color, map, shadow = true, basic = false, opacity}) => {
  const s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} castShadow={shadow} receiveShadow={shadow}>
      <boxGeometry args={s} />
      {basic ? <meshBasicMaterial color={color} map={map} /> : <meshLambertMaterial color={color} map={map} transparent={opacity !== undefined} opacity={opacity ?? 1} />}
    </mesh>
  );
};

// tubo afinando (chifre): pontos da curva, raio da base e da ponta
export const hornGeo = (pts, r0, r1, seg = 28, rad = 12) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(V));
  const fr = curve.computeFrenetFrames(seg, false);
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, P = curve.getPointAt(u), r = lerp(r0, r1, Math.pow(u, 0.85)), N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      pos.push(P.x + r * (ca * N.x + sa * B.x), P.y + r * (ca * N.y + sa * B.y), P.z + r * (ca * N.z + sa * B.z));
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const mirror = (pts) => pts.map(([x, y, z]) => [-x, y, z]);

// ---------- capacete de ferro (reconstrução do tipo Gjermundbu) ----------
// horns: 0..1 (os chifres de figurino crescem); ghost: chifres transparentes ("de onde saiu?")
const IRON_HORN = [[0.78, 0.32, 0], [1.2, 0.42, 0.02], [1.5, 0.82, 0.06], [1.56, 1.32, 0.08], [1.38, 1.72, 0.06]];
export const IronHelmet = ({R = 0.5, horns = 0, ghost = 0, spectacle = true, color = '#868c94', hornColor = '#efe2c2', shine = 40}) => {
  const hg = useMemo(() => ({r: hornGeo(IRON_HORN.map((p) => p.map((v) => v * R)), 0.17 * R, 0.02 * R), l: hornGeo(mirror(IRON_HORN).map((p) => p.map((v) => v * R)), 0.17 * R, 0.02 * R)}), [R]);
  const mat = <meshPhongMaterial color={color} flatShading shininess={shine} specular="#9aa0a8" />;
  const hs = Math.max(0.0001, horns);
  return (
    <group>
      <group scale={[1, 1.12, 1]}>
        <mesh castShadow receiveShadow><sphereGeometry args={[R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat}</mesh>
        <mesh rotation={[0, 0, 0]} castShadow><torusGeometry args={[R * 1.01, R * 0.045, 6, 24, Math.PI]} />{mat}</mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[R * 1.01, R * 0.045, 6, 24, Math.PI]} />{mat}</mesh>
        <mesh position={[0, R * 1.02, 0]} castShadow><sphereGeometry args={[R * 0.08, 8, 6]} />{mat}</mesh>
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[R * 1.0, R * 0.06, 6, 28]} />{mat}</mesh>
      {spectacle && (
        <group position={[0, -R * 0.02, R * 0.97]}>
          {[-1, 1].map((s) => <mesh key={s} position={[s * R * 0.3, -R * 0.2, 0]} castShadow><torusGeometry args={[R * 0.2, R * 0.055, 6, 16]} />{mat}</mesh>)}
          <mesh position={[0, -R * 0.28, R * 0.02]} castShadow><boxGeometry args={[R * 0.1, R * 0.5, R * 0.08]} />{mat}</mesh>
        </group>
      )}
      {horns > 0 && (
        <group>
          {['r', 'l'].map((k) => <mesh key={k} geometry={hg[k]} position={[(k === 'r' ? 1 : -1) * R * 0.78 * (1 - hs), R * 0.32 * (1 - hs), 0]} scale={hs} castShadow><meshPhongMaterial color={hornColor} flatShading shininess={20} /></mesh>)}
        </group>
      )}
      {ghost > 0 && ['r', 'l'].map((k) => <mesh key={k} geometry={hg[k]}><meshBasicMaterial color="white" transparent opacity={ghost * 0.55} depthWrite={false} /></mesh>)}
    </group>
  );
};

// ---------- capacete de bronze com chifres (tipo Viksø, ~900 a.C.) ----------
const BR_HORN = [[0.8, 0.28, 0], [1.35, 0.4, 0.12], [1.85, 0.85, 0.28], [1.98, 1.5, 0.22], [1.72, 2.1, -0.02], [1.45, 2.3, -0.12]];
export const BronzeHelmet = ({R = 0.5, color = '#c39445', patina = '#8fae86'}) => {
  const hg = useMemo(() => ({r: hornGeo(BR_HORN.map((p) => p.map((v) => v * R)), 0.2 * R, 0.06 * R, 36), l: hornGeo(mirror(BR_HORN).map((p) => p.map((v) => v * R)), 0.2 * R, 0.06 * R, 36)}), [R]);
  const mat = <meshPhongMaterial color={color} flatShading shininess={50} specular="#e0c080" />;
  return (
    <group>
      <group scale={[1, 1.05, 1.05]}>
        <mesh castShadow receiveShadow><sphereGeometry args={[R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat}</mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[R * 1.03, R * 0.08, 6, 24, Math.PI]} /><meshPhongMaterial color={patina} flatShading /></mesh>
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[R, R * 0.05, 6, 28]} />{mat}</mesh>
      {/* "rosto" na frente: dois olhos e o bico */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * R * 0.24, R * 0.38, R * 0.86]} castShadow><sphereGeometry args={[R * 0.09, 8, 6]} /><meshPhongMaterial color={patina} flatShading /></mesh>)}
      <mesh position={[0, R * 0.25, R * 0.95]} rotation={[Math.PI / 2.4, 0, 0]} castShadow><coneGeometry args={[R * 0.08, R * 0.25, 6]} /><meshPhongMaterial color={patina} flatShading /></mesh>
      {['r', 'l'].map((k) => <mesh key={k} geometry={hg[k]} castShadow>{mat}</mesh>)}
      {['r', 'l'].map((k, i) => { const p = BR_HORN[BR_HORN.length - 1]; return <mesh key={k + 't'} position={[(i ? -1 : 1) * p[0] * R, p[1] * R, p[2] * R]}><sphereGeometry args={[R * 0.085, 8, 6]} />{mat}</mesh>; })}
    </group>
  );
};

// ---------- viking de brinquedo (o "viking de desenho") ----------
export const ToyViking = ({horns = 1, tunic = '#2f6db5', beard = '#e2652a', cloak = '#8b6b4a', blink = 0}) => (
  <group>
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh position={[s * 0.13, 0.33, 0]} castShadow><cylinderGeometry args={[0.11, 0.11, 0.5, 10]} /><meshLambertMaterial color="#6b4a2b" flatShading /></mesh>
        <mesh position={[s * 0.13, 0.07, 0.04]} castShadow><boxGeometry args={[0.24, 0.14, 0.34]} /><meshLambertMaterial color="#3b2a1a" /></mesh>
        <mesh position={[s * 0.41, 0.97, 0]} rotation={[0, 0, s * 0.12]} castShadow><cylinderGeometry args={[0.085, 0.095, 0.62, 10]} /><meshLambertMaterial color={tunic} flatShading /></mesh>
        <mesh position={[s * 0.45, 0.63, 0.02]} castShadow><sphereGeometry args={[0.1, 10, 8]} /><meshLambertMaterial color="#f2c29b" flatShading /></mesh>
        <mesh position={[s * 0.36, 1.26, 0]} castShadow><sphereGeometry args={[0.14, 10, 8]} /><meshLambertMaterial color={cloak} flatShading /></mesh>
      </group>
    ))}
    <mesh position={[0, 0.94, 0]} castShadow><cylinderGeometry args={[0.3, 0.37, 0.8, 14]} /><meshLambertMaterial color={tunic} flatShading /></mesh>
    <mesh position={[0, 0.66, 0]} castShadow><cylinderGeometry args={[0.375, 0.375, 0.09, 14]} /><meshLambertMaterial color="#5a3a1e" /></mesh>
    <mesh position={[0, 0.66, 0.37]} castShadow><boxGeometry args={[0.13, 0.11, 0.04]} /><meshPhongMaterial color="#f2c230" shininess={80} /></mesh>
    <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.4, 0.5, 0.95, 16, 1, true, Math.PI / 2, Math.PI]} /><meshLambertMaterial color={cloak} side={THREE.DoubleSide} flatShading /></mesh>
    <mesh position={[0, 1.31, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.3, 0.1, 6, 16]} /><meshLambertMaterial color={cloak} flatShading /></mesh>
    {/* cabeça */}
    <mesh position={[0, 1.6, 0]} castShadow><sphereGeometry args={[0.28, 16, 12]} /><meshLambertMaterial color="#f2c29b" flatShading /></mesh>
    <mesh position={[0, 1.58, -0.04]} castShadow><sphereGeometry args={[0.285, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.6]} /><meshLambertMaterial color={beard} flatShading side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 1.59, 0.275]} castShadow><sphereGeometry args={[0.07, 10, 8]} /><meshLambertMaterial color="#e9a07c" flatShading /></mesh>
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh position={[s * 0.1, 1.665, 0.24]} scale={[1, 1 - blink, 1]}><sphereGeometry args={[0.036, 8, 6]} /><meshBasicMaterial color="#1b1b1b" /></mesh>
        <mesh position={[s * 0.105, 1.73, 0.235]} rotation={[0, 0, s * -0.25]}><boxGeometry args={[0.1, 0.03, 0.03]} /><meshLambertMaterial color={beard} /></mesh>
        <mesh position={[s * 0.1, 1.535, 0.255]} rotation={[0, 0, s * 0.5]} scale={[1.6, 0.7, 0.8]} castShadow><sphereGeometry args={[0.06, 8, 6]} /><meshLambertMaterial color={beard} flatShading /></mesh>
      </group>
    ))}
    <mesh position={[0, 1.45, 0.17]} scale={[1.1, 1, 0.8]} castShadow><sphereGeometry args={[0.25, 10, 8]} /><meshLambertMaterial color={beard} flatShading /></mesh>
    <mesh position={[0, 1.2, 0.3]} rotation={[Math.PI - 0.25, 0, 0]} scale={[1, 1, 0.6]} castShadow><coneGeometry args={[0.27, 0.62, 9]} /><meshLambertMaterial color={beard} flatShading /></mesh>
    <group position={[0, 1.7, 0]}><IronHelmet R={0.3} horns={horns} spectacle={false} color="#9aa1aa" /></group>
  </group>
);

// ---------- barco viking ----------
export const Longship = ({len = 4.4}) => {
  const L = len / 2;
  const prow = useMemo(() => hornGeo([[L * 0.82, 0.05, 0], [L * 1.02, 0.35, 0], [L * 1.08, 0.85, 0], [L * 0.98, 1.15, 0], [L * 0.88, 1.12, 0]], 0.13, 0.05), [L]);
  const stern = useMemo(() => hornGeo([[-L * 0.82, 0.05, 0], [-L * 1.02, 0.35, 0], [-L * 1.06, 0.7, 0], [-L * 0.98, 0.9, 0]], 0.13, 0.05), [L]);
  const sail = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f6efe0' : '#d6283a'; x.fillRect(i * 32, 0, 32, 256); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group>
      <mesh scale={[L, 0.55, 0.62]} castShadow receiveShadow><sphereGeometry args={[1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshLambertMaterial color="#8a5a32" side={THREE.DoubleSide} flatShading /></mesh>
      <mesh scale={[L, 1, 0.62]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1, 0.05, 6, 40]} /><meshLambertMaterial color="#5d3a1e" /></mesh>
      <mesh geometry={prow} castShadow><meshLambertMaterial color="#8a5a32" flatShading /></mesh>
      <mesh geometry={stern} castShadow><meshLambertMaterial color="#8a5a32" flatShading /></mesh>
      {[-1, 1].map((side) => [-0.6, -0.3, 0, 0.3, 0.6].map((k, i) => (
        <group key={side + '_' + i} position={[k * L, -0.02, side * 0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.2, 0.2, 0.05, 14]} /><meshLambertMaterial color={['#e63946', '#ffd166', '#f1faee', '#2a9d8f', '#e63946'][i]} /></mesh>
          <mesh position={[0, side * 0.03, 0]}><cylinderGeometry args={[0.06, 0.06, 0.06, 10]} /><meshPhongMaterial color="#c9c9c9" shininess={60} /></mesh>
        </group>
      )))}
      <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.05, 0.06, 2.9, 8]} /><meshLambertMaterial color="#6b4423" /></mesh>
      <mesh position={[0, 2.62, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 2.2, 8]} /><meshLambertMaterial color="#6b4423" /></mesh>
      <mesh position={[0, 1.72, -2.1]}>
        <cylinderGeometry args={[2.2, 2.2, 1.75, 24, 1, true, -0.5, 1.0]} />
        <meshLambertMaterial map={sail} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// chamas: cones que tremem (determinístico pelo quadro)
export const Fire = ({frame, s = 1}) => (
  <group scale={s}>
    {[0, 1, 2, 3, 4].map((i) => {
      const k = 1 + 0.18 * Math.sin(frame / 2.3 + i * 1.7) + 0.1 * Math.sin(frame / 1.3 + i);
      const a = (i / 5) * Math.PI * 2;
      return <mesh key={i} position={[Math.cos(a) * 0.09 * (i ? 1 : 0), 0.22 * k, Math.sin(a) * 0.09 * (i ? 1 : 0)]} scale={[1, k, 1]}><coneGeometry args={[i ? 0.1 : 0.15, i ? 0.42 : 0.6, 6]} /><meshBasicMaterial color={i ? '#ffb02e' : '#ff5a1f'} transparent opacity={0.92} /></mesh>;
    })}
    <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.06, 0.3, 6]} /><meshBasicMaterial color="#fff3a0" /></mesh>
    {[0, 1, 2].map((i) => <mesh key={'l' + i} position={[0, 0.03, 0]} rotation={[0, i * 1.05, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.42, 6]} /><meshLambertMaterial color="#5a3a1e" /></mesh>)}
  </group>
);

export const Pine = ({h = 2.2}) => (
  <group>
    <mesh position={[0, h * 0.12, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, h * 0.25, 6]} /><meshLambertMaterial color="#6b4423" /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[0, h * (0.35 + i * 0.22), 0]} castShadow><coneGeometry args={[h * (0.28 - i * 0.07), h * 0.38, 7]} /><meshLambertMaterial color={['#2f6b3a', '#357a42', '#3f8a4c'][i]} flatShading /></mesh>)}
  </group>
);

export const Birch = ({h = 2.4}) => (
  <group>
    <mesh position={[0, h * 0.4, 0]} castShadow><cylinderGeometry args={[0.06, 0.08, h * 0.8, 6]} /><meshLambertMaterial color="#f1efe8" /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[(i - 1) * 0.25, h * (0.8 + (i % 2) * 0.12), (i - 1) * 0.1]} castShadow><icosahedronGeometry args={[0.42, 0]} /><meshLambertMaterial color={['#9cc65a', '#b4d46a', '#86b84c'][i]} flatShading /></mesh>)}
  </group>
);

// textura de tábuas (palco, mesa)
export const usePlanks = (base = '#b5793f', line = '#8a5a2c', rep = [4, 4]) => useMemo(() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256); x.fillStyle = line;
  for (let i = 0; i < 8; i++) { x.fillRect(0, i * 32, 256, 3); x.fillRect(((i * 97) % 256), i * 32, 3, 32); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; return t;
}, [base, line, rep[0], rep[1]]);

// textura de imagem: carregar FORA do ThreeCanvas (o delayRender dentro dele não segura o quadro)
export const useImgTex = (src) => {
  const [handle] = useState(() => delayRender('textura ' + src));
  const [tex, setTex] = useState(null);
  useEffect(() => {
    new THREE.TextureLoader().load(staticFile(src), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; setTex(t); continueRender(handle); });
  }, [src, handle]);
  return tex;
};

// geometria de faixa ondulada (ondas de palco, cortina)
export const waveShape = (w, h, amp, per, phase = 0) => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0);
  for (let i = 0; i <= 60; i++) { const x = -w / 2 + (i / 60) * w; s.lineTo(x, h + amp * Math.sin((x / per) * Math.PI * 2 + phase)); }
  s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(s, {depth: 0.08, bevelEnabled: false});
};
export const curtainGeo = (w, h, folds) => {
  const g = new THREE.PlaneGeometry(w, h, folds * 6, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w) * folds * Math.PI * 2) * 0.09);
  g.computeVertexNormals(); return g;
};
