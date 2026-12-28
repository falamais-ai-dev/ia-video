import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';
import {Perita} from './perita.js';
import {boca,ensaio,trilha} from './vozes.js';
const W=1080,H=1920;
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;
const out=document.createElement('canvas');out.width=W;out.height=H;const cx=out.getContext('2d');document.body.append(out);
const small=document.createElement('canvas');small.width=135;small.height=240;const sx=small.getContext('2d');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,W/H,.1,60);
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
// cenário 2D pintado em código, já desfocado (uma textura só)
function bg(){const c=document.createElement('canvas');c.width=2048;c.height=2048;const g=c.getContext('2d');
 let k=g.createLinearGradient(0,0,0,1300);k.addColorStop(0,'#4ea6ea');k.addColorStop(1,'#d9f2ff');g.fillStyle=k;g.fillRect(0,0,2048,2048);
 const blob=(x,y,s,n,cols)=>{for(let i=0;i<n;i++){g.fillStyle=cols[Math.min(cols.length-1,Math.floor(i/n*cols.length))];const a=R()*6.28,d=Math.sqrt(R())*s;g.beginPath();g.arc(x+Math.cos(a)*d*1.5,y+Math.sin(a)*d*.8-(i/n)*s*.25,s*(.07+R()*.1),0,7);g.fill()}};
 for(let i=0;i<5;i++)blob(200+i*420,420+R()*350,150,40,['#dcefff','#ffffff']);
 for(let i=0;i<12;i++)blob(60+i*180,1230+R()*40,110,60,['#4f9a63','#6fbd6b','#9ad97c']);
 for(const [x,s] of[[330,330],[1750,360],[1080,230]]){g.strokeStyle='#6b4a44';g.lineWidth=s*.13;g.beginPath();g.moveTo(x,1420);g.lineTo(x-10,760);g.stroke();blob(x,720,s,420,['#d9709f','#f194bb','#ffb9d3','#ffdbe8'])}
 const c2=document.createElement('canvas');c2.width=c2.height=2048;const g2=c2.getContext('2d');g2.filter='blur(8px)';g2.drawImage(c,0,0);g.drawImage(c2,0,0);k=g.createLinearGradient(0,1330,0,2048);k.addColorStop(0,'#a6df7d');k.addColorStop(1,'#5fae5a');g.fillStyle=k;g.fillRect(0,1340,2048,708);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const back=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:bg(),toneMapped:false}));back.position.set(0,1.45,-4);scene.add(back);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,14),new THREE.MeshBasicMaterial({color:'#9bd977'}));floor.rotation.x=-Math.PI/2;floor.position.z=1;scene.add(floor);
const sh=new THREE.Mesh(new THREE.PlaneGeometry(30,14),new THREE.ShadowMaterial({color:'#1d5a4a',opacity:.4}));sh.rotation.x=-Math.PI/2;sh.position.set(0,.004,1);sh.receiveShadow=true;scene.add(sh);
const sun=new THREE.DirectionalLight('#fff4e2',2.7);sun.position.set(2.2,4,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});scene.add(sun,new THREE.AmbientLight('#cfe0ff',.9));
const N=70,pet=new THREE.InstancedMesh(new THREE.CircleGeometry(.018,6),new THREE.MeshBasicMaterial({color:'#ffc4da',side:2}),N),P=[...Array(N)].map(()=>[R()*5-2.5,R()*3,R()*4-2,R()*6.28,.25+R()*.3]);scene.add(pet);
const M={hips:'DEF-hips',spine:'DEF-spine001',chest:'DEF-spine002',upperChest:'DEF-spine003',neck:'DEF-neck',head:'DEF-head'};
for(const[s,S]of[['left','L'],['right','R']]){Object.assign(M,{[s+'Shoulder']:'DEF-shoulder'+S,[s+'UpperArm']:'DEF-upper_arm'+S,[s+'LowerArm']:'DEF-forearm'+S,[s+'Hand']:'DEF-hand'+S,[s+'UpperLeg']:'DEF-thigh'+S,[s+'LowerLeg']:'DEF-shin'+S,[s+'Foot']:'DEF-foot'+S,[s+'Toes']:'DEF-toe'+S});
 for(const[f,F]of[['Index','f_index'],['Middle','f_middle'],['Ring','f_ring'],['Little','f_pinky']])['Proximal','Intermediate','Distal'].forEach((n,i)=>M[s+f+n]=`DEF-${F}0${i+1}${S}`);
 ['Metacarpal','Proximal','Distal'].forEach((n,i)=>M[s+'Thumb'+n]=`DEF-thumb0${i+1}${S}`)}
const L=new GLTFLoader();L.register(p=>new VRMLoaderPlugin(p));
let ual,chars=[];
const Q=()=>new THREE.Quaternion(),V=()=>new THREE.Vector3();
class Char{
 constructor(vrm){this.vrm=vrm;scene.add(vrm.scene);vrm.scene.traverse(o=>{o.frustumCulled=false;if(o.isMesh)o.castShadow=true});
  this.src=ual.src.clone(true);scene.add(this.src);this.src.visible=false;this.mix=new THREE.AnimationMixer(this.src);this.b={};for(const k in M)this.b[k]=this.src.getObjectByName(M[k]);
  this.play('A_TPose',0);this.rest={};for(const k in M)this.rest[k]=this.b[k].getWorldQuaternion(Q()).invert();this.hip0=this.b.hips.getWorldPosition(V());
  this.hipV=vrm.humanoid.getNormalizedBoneNode('hips').position.clone();this.k=this.hipV.y/this.hip0.y;}
 play(n,t){if(this.cur!==n){this.mix.stopAllAction();this.mix.clipAction(ual.clips[n]).reset().play();this.cur=n}this.mix.setTime(t%ual.clips[n].duration);this.src.updateMatrixWorld(true)}
 pose(n,t,extra,calma=0){this.play(n,t);const v0=this.vrm.meta?.metaVersion==='0',D={};
  for(const k in M)D[k]=this.b[k].getWorldQuaternion(Q()).multiply(this.rest[k]);
  // calma: pernas mais juntas e dedos soltos (o banco de movimentos é de jogo de ação)
  if(calma){for(const k in M)if(/Leg|Foot|Toes/.test(k))D[k].slerp(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),k[0]==='l'?.16:-.16),calma);
   for(const s of['left','right']){const h=D[s+'Hand'];for(const k in M)if(k.startsWith(s)&&/Proximal|Intermediate|Distal/.test(k)&&!/Thumb/.test(k)){const rel=h.clone().invert().multiply(D[k]);D[k]=h.clone().multiply(Q().slerp(rel,.38))}}}
  if(calma)for(const b of['neck','head'])D[b].slerp(Q(),.8);
  extra?.(D);if(v0)for(const k in M){D[k].x*=-1;D[k].z*=-1}
  const h=this.vrm.humanoid;for(const k in M){const n=h.getNormalizedBoneNode(k);if(!n)continue;let p=n.parent,pk=null;while(p&&!pk){pk=Object.keys(M).find(x=>h.getNormalizedBoneNode(x)===p);p=p.parent}
   n.quaternion.copy(pk?D[pk].clone().invert().multiply(D[k]):D[k])}
  const d=this.b.hips.getWorldPosition(V()).sub(this.hip0).multiplyScalar(this.k*(1-calma));if(v0){d.x*=-1;d.z*=-1}h.getNormalizedBoneNode('hips').position.copy(this.hipV).add(d)}
 face(t,talk,joy){const e=this.vrm.expressionManager;const b=t%2.7;e.setValue('blink',b<.16?Math.sin(b/.16*Math.PI):0);e.setValue('aa',talk?Math.max(0,.55*Math.sin(t*17)*Math.sin(t*5.3)+.25):0);e.setValue('happy',joy)}
 wind(t,p){for(const j of this.vrm.springBoneManager?.joints??[]){if(!/hair/i.test(j.bone.name))continue;j._g??=[j.settings.gravityPower,j.settings.gravityDir.clone()];const w=p*(.6+.4*Math.sin(t*3.1));const g=j._g[1].clone().multiplyScalar(j._g[0]).add(new THREE.Vector3(-w*.6,0,-w*.2));j.settings.gravityPower=g.length();j.settings.gravityDir.copy(g.normalize())}}
}
window.init=async names=>{const g=await L.loadAsync('ual.glb');ual={src:g.scene,clips:Object.fromEntries(g.animations.map(a=>[a.name,a]))};
 for(const n of names){const x=await L.loadAsync(n+'.vrm');const v=x.userData.vrm;VRMUtils.combineSkeletons(v.scene);VRMUtils.rotateVRM0(v);chars.push(new Char(v))}
 const gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};
let last=-1;
window.frame=(t,shots)=>{const a=performance.now();let i=shots.findIndex(s=>t<s.end);if(i<0)i=shots.length-1;const s=shots[i],st=i?shots[i-1].end:0,u=t-st;
 const zz=s.vz?s.vz*u-1:0;chars.forEach((c,j)=>{c.pose(s.a[j%s.a.length],u+(s.off??0)+j*.4);c.vrm.scene.position.x=chars.length>1?(j?.42:-.42):0;c.vrm.scene.position.z=zz;c.face(t+j*1.1,s.talk,s.joy??0);c.wind(t+j,s.wind??.15);
  if(i!==last){for(let n=0;n<25;n++)c.vrm.update(1/30)}else c.vrm.update(1/30)});last=i;
 const p=u/(s.end-st);const mix=(a,b)=>a.map((v,q)=>v+(b[q]-v)*p);cam.position.set(...mix(s.p0,s.p1));cam.position.z+=zz;const lk=mix(s.l0,s.l1);lk[2]+=zz;cam.lookAt(...lk);cam.fov=s.fov??30;cam.updateProjectionMatrix();
 const o=new THREE.Object3D();P.forEach((q,n)=>{o.position.set(q[0]-((t*.35+q[3])%2)*.8+Math.sin(t*2+q[3])*.1,(q[1]-t*q[4]+30)%3,q[2]);o.rotation.set(t*2+q[3],t*3+q[3],0);o.updateMatrix();pet.setMatrixAt(n,o.matrix)});pet.instanceMatrix.needsUpdate=true;
 const b=performance.now();r.render(scene,cam);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;cx.filter='none';cx.drawImage(r.domElement,0,0);
 sx.filter='blur(3px)';sx.drawImage(out,0,0,135,240);cx.globalCompositeOperation='soft-light';cx.globalAlpha=.45;cx.drawImage(small,0,0,W,H);
 cx.globalCompositeOperation='screen';cx.globalAlpha=1;const lg=cx.createRadialGradient(W*.95,0,0,W*.95,0,1300);lg.addColorStop(0,'rgba(255,240,205,.5)');lg.addColorStop(1,'rgba(255,240,205,0)');cx.fillStyle=lg;cx.fillRect(0,0,W,H);cx.getImageData(0,0,1,1);const c=performance.now();return [b-a,c-b]};
window.ver=(n,p,l,f)=>{chars.forEach((c,i)=>{c.vrm.scene.visible=i===n;if(i===n){c.pose("Idle_Loop",.5);c.vrm.scene.position.set(0,0,0);for(let k=0;k<25;k++)c.vrm.update(1/30)}});back.material.map=null;back.material.color.set("#9fc6e0");back.material.needsUpdate=true;pet.visible=false;cam.position.set(...p);cam.lookAt(...l);cam.fov=f;cam.updateProjectionMatrix();r.render(scene,cam);cx.globalCompositeOperation="source-over";cx.globalAlpha=1;cx.filter="none";cx.drawImage(r.domElement,0,0)};

// ---------- clipe com os três ----------
const E=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'ZYX'));
const sv=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const Z={idle:'Idle_Loop',fala:'Idle_Talking_Loop',danca:'Dance_Loop'};
/** braço direito acenando: k = quanto do aceno já entrou */
const acena=(D,k,t)=>{if(k<=0)return;const u=E(0,0,.62),f=E(0,0,-1.38+.34*Math.sin(t*9)).multiply(E(-Math.PI/2,0,0)),h=E(0,0,-1.42+.46*Math.sin(t*9-.6)).multiply(E(-Math.PI/2,0,0));
 for(const b in M)if(b.startsWith('right')&&!/Leg|Foot|Toes|Shoulder/.test(b)){const q=b==='rightUpperArm'?u:b==='rightLowerArm'?f:h;D[b].slerp(q,k)}};
/** os dois braços para cima, comemorando */
const viva=(D,k,t)=>{if(k<=0)return;for(const s of['right','left']){const g=s==='right'?1:-1,w=.12*Math.sin(t*8+(g>0?0:1));for(const b in M)if(b.startsWith(s)&&!/Leg|Foot|Toes|Shoulder/.test(b)){const q=b.endsWith('UpperArm')?E(0,0,g*(-.75+w)):E(0,0,g*(-1.25+w*1.6)).multiply(E(-Math.PI/2,0,0));D[b].slerp(q,k)}}};
const vira=(D,y,x=0,z=0)=>{for(const[b,k]of[['neck',.4],['head',1]])D[b].premultiply(E(x*k,y*k,z*k))};
let per,fund=[],plano;
window.init3=async()=>{const x=await init(['Ele','Ela']);per=new Perita();per.scene.scale.setScalar(.84);scene.add(per.scene);
 const T=new THREE.TextureLoader();for(const n of[1,2,3]){const t=await T.loadAsync(`praca${n}.png`);t.colorSpace=THREE.SRGBColorSpace;fund.push(t)}
 back.visible=floor.visible=false;plano=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:fund[0],toneMapped:false,depthWrite:false}));plano.renderOrder=-10;scene.add(cam);cam.add(plano);return x};
const fundo=(i,dx,dy)=>{const d=30,h=2*d*Math.tan(cam.fov*Math.PI/360)*1.18;plano.material.map=fund[i];plano.scale.set(h*W/H,h,1);plano.position.set(dx*h,dy*h,-d)};
const FALAS=[['ele',.35,'Oi! Agora a nossa boca acompanha a fala.'],['ela',3.05,'E cada um vai ter a própria voz!'],['per',5.95,'Deixa comigo, eu investigo tudo!'],['ele',8.75,'Bora!'],['ela',8.8,'Bora!'],['per',8.7,'Bora!']];
const TR={};for(const[q,a,f]of FALAS)TR[q]=(TR[q]??[]).concat(ensaio(f,a,16));
window.falas=o=>{for(const q in o)TR[q]=o[q].flatMap(trilha)};
const pisca=(t,o)=>{const b=(t+o)%2.9;return b<.17?Math.sin(b/.17*Math.PI):0};
function rosto(c,t,o,joy,q){const e=c.vrm.expressionManager,b=boca(TR[q],t);for(const k in b)e.setValue(k,Math.min(1,b[k]*1.35)*(1-joy*.4));e.setValue('blink',joy>.6?0:pisca(t,o));e.setValue('happy',joy)}
let CENAS=[{fim:2.8,q:['ele'],b:0},{fim:5.3,q:['ela'],b:1},{fim:8.1,q:['per'],b:2},{fim:10.4,q:['ele','ela','per'],b:0}];
CENAS.forEach((c,i)=>c.tipo=i);window.roteiro=r=>{CENAS=r.cenas;for(const q in TR)TR[q]=[];falas(r.falas)};
let ant=-1;
window.quadro=t=>{let n0=CENAS.findIndex(s=>t<s.fim);if(n0<0)n0=CENAS.length-1;const s=CENAS[n0],i=s.tipo,a=n0?CENAS[n0-1].fim:0,u=t-a,p=u/(s.fim-a),ele=chars[0],ela=chars[1],tem=q=>s.q.includes(q);
 ele.vrm.scene.visible=tem('ele');ela.vrm.scene.visible=tem('ela');per.scene.visible=tem('per');pet.visible=true;
 const anda=(c,n)=>{for(let k=0;k<n;k++)c.vrm.update(1/30)},n=i!==ant?25:1;ant=i;
 if(i===0){const w=sv(.1,.45,u)*(1-sv(1.35,1.75,u));ele.vrm.scene.position.set(0,0,0);ele.pose(Z.fala,u+.4,D=>{acena(D,w,u);vira(D,.10*Math.sin(u*1.7),.05*Math.sin(u*4.3),-.05+.05*Math.sin(u*2.3))},.75);rosto(ele,t,.9,.0,'ele');cam.fov=27;cam.position.set(.36-.30*p,1.50,3.35-.40*p);cam.lookAt(-.13+.08*p,1.36,0);fundo(0,-.02+.03*p,0)}
 if(i===1){ela.vrm.scene.position.set(0,0,0);const v=sv(0,.45,u);ela.pose(Z.fala,u+1.7,D=>vira(D,-.55*(1-v)+.08*Math.sin(u*2),.05*Math.sin(u*4.6),.07*Math.sin(u*2.1)),.75);rosto(ela,t,-.4,0,'ela');cam.fov=25;cam.position.set(-.50+.30*p,1.40,2.45-.25*p);cam.lookAt(0,1.27,0);fundo(1,.03-.04*p,0)}
 if(i===2||i===3){let y=0,vy=0,q=1,x=0,z=0,vi=0,mE=[.52,.44,.16],mD=[-.56,.60,.30],gD=[.25,0,.10],gE=[0,0,-2.5];
  const pulo=(u0,d,h)=>{const k=(u-u0)/d;if(k>-.35&&k<0)q=1-.13*Math.sin((k+.35)/.35*Math.PI/2);else if(k>=0&&k<1){y=4*h*k*(1-k);vy=4*h*(1-2*k);q=1+.07*Math.cos(k*Math.PI)**2}else if(k>=1&&k<2)q=1-.15*Math.exp(-(k-1)*5)*Math.cos((k-1)*9)};
  per.scene.scale.setScalar(i===3?.60:.84);
  if(i===2){x=-.72*(1-sv(-.1,.5,u));pulo(0,.5,.32);const c=u%3.4,l=sv(1.0,1.35,c)*(1-sv(2.2,2.5,c));mD=[-.50+.26*l,.60+.03*l,.30+.24*l];gD=[.25,.0,.10-.12*l];mE=[.52-.02*l,.44+.42*sv(.6,.9,u)*(1-l),.16];gE=[0,0,-2.5+2.1*sv(.6,.9,u)*(1-l)];vi=.10*Math.sin(u*2.2)}
  else{x=0;z=.75;pulo(.35,.45,.26);if(u>1.0)pulo(1.15,.45,.26);const l=sv(.25,.5,u);mE=[.62,.44+.52*l,.14];gE=[0,0,-2.5+2.2*l];mD=[-.60,.60+.30*l,.24]}
  per.scene.position.set(x,0,z);const b=boca(TR.per,t);per.update(t,{pisca:pisca(t,1.6),olho:i===2?[.5*Math.sin(u*1.5),.1]:[0,.2],boca:b,sobr:.5+.4*Math.sin(t*5)*(b.aa+b.ee+b.oh),susto:i===3?.6:0},{y,vy,estica:q*(1+.012*Math.sin(t*4)),tomba:.05*Math.sin(t*2.4),vira:vi,maoE:mE,maoD:mD,girE:gE,girD:gD});
  if(i===2){cam.fov=27;cam.position.set(.35-.35*p,.85,4.5-.4*p);cam.lookAt(0,.66,0);fundo(2,-.02+.03*p,0)}
  else{const l=sv(.15,.5,u),sal=(u0)=>{const k=(u-u0)/.5;return k>0&&k<1?.62*k*(1-k):0};
   ele.vrm.scene.position.set(-.48,sal(.45),-.25);ela.vrm.scene.position.set(.50,sal(.55),-.25);
   ele.pose(Z.idle,u,D=>{viva(D,l,u);vira(D,.12,-.08)},.75);ela.pose(Z.idle,u+1,D=>{viva(D,l*.95,u+.3);vira(D,-.12,-.08)},.75);rosto(ele,t,2,l,'ele');rosto(ela,t,1,l,'ela');
   cam.fov=27;cam.position.set(0,1.15,7.3-.45*p);cam.lookAt(0,1.10,0);fundo(0,0,0)}}
 if(tem('ele')){ele.wind(t,.12);anda(ele,n)}if(tem('ela')){ela.wind(t+1,.14);anda(ela,n)}cam.updateProjectionMatrix();
 const o=new THREE.Object3D();P.forEach((q,n)=>{o.position.set(q[0]-((t*.35+q[3])%2)*.8+Math.sin(t*2+q[3])*.1,(q[1]-t*q[4]+30)%3,q[2]*.8-.7);o.rotation.set(t*2+q[3],t*3+q[3],0);o.updateMatrix();pet.setMatrixAt(n,o.matrix)});pet.instanceMatrix.needsUpdate=true;
 r.render(scene,cam);cx.globalCompositeOperation='source-over';cx.globalAlpha=1;cx.filter='none';cx.drawImage(r.domElement,0,0);
 sx.filter='blur(3px)';sx.drawImage(out,0,0,135,240);cx.globalCompositeOperation='soft-light';cx.globalAlpha=.30;cx.drawImage(small,0,0,W,H);
 cx.globalCompositeOperation='screen';cx.globalAlpha=1;const lg=cx.createRadialGradient(W*.95,0,0,W*.95,0,1300);lg.addColorStop(0,'rgba(255,240,205,.35)');lg.addColorStop(1,'rgba(255,240,205,0)');cx.fillStyle=lg;cx.fillRect(0,0,W,H)};
window.jpg=()=>out.toDataURL('image/jpeg',.95).slice(23);
