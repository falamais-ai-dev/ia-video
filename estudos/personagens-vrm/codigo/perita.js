// Perita: a pera do canal, com a mesma sombra MToon dos personagens VRM e rosto desenhado em textura (boca por visema)
import * as THREE from 'three';
import {MToonMaterial} from '@pixiv/three-vrm';
const mt=(cor,sombra,o={})=>{const m=new MToonMaterial({color:new THREE.Color(cor),shadeColorFactor:new THREE.Color(sombra),shadingToonyFactor:.92,shadingShiftFactor:-.12,...o});return m};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export class Perita{
 constructor(){const g=this.scene=new THREE.Group();this.corpo=new THREE.Group();g.add(this.corpo);
  // perfil da pera (raio, altura); altura total ~1,3
  const pf=[[0,.0],[.20,.015],[.36,.09],[.455,.23],[.475,.38],[.435,.54],[.345,.70],[.265,.84],[.225,.97],[.19,1.08],[.115,1.155],[.03,1.165],[0,1.15]].map(p=>new THREE.Vector2(...p));
  const c=new THREE.SplineCurve(pf).getPoints(70).map(p=>new THREE.Vector2(Math.max(p.x,0),p.y));this.pf=c;
  const cv=this.cv=document.createElement('canvas');cv.width=2048;cv.height=1024;this.g=cv.getContext('2d');this.tex=new THREE.CanvasTexture(cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;
  const geo=new THREE.LatheGeometry(c,72,Math.PI);// u=.5 na frente (+z)
  const P=geo.attributes.position,U=geo.attributes.uv;for(let i=0;i<P.count;i++)U.setY(i,P.getY(i)/1.2);
  const m=mt('#ffffff','#e9a07a',{map:this.tex,shadeMultiplyTexture:this.tex});this.poe(geo,m,this.corpo,.007,'#5a2a10');
  this.base=this.pinta();
  // cabo e folha
  const cabo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,1.12,0),V(.01,1.24,0),V(.05,1.36,0)]),16,.026,10);this.poe(cabo,mt('#8a5a34','#5e3a2c'),this.corpo,.006,'#3a1f12');
  this.folha=new THREE.Group();this.folha.position.set(.035,1.28,0);this.corpo.add(this.folha);
  const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.08,.14,.26,.15,.40,.03);s.bezierCurveTo(.28,-.09,.10,-.09,0,0);const fg=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:24});
  const fp=fg.attributes.position;for(let i=0;i<fp.count;i++)fp.setZ(i,fp.getZ(i)+.35*fp.getX(i)**2);fg.computeVertexNormals();this.poe(fg,mt('#63b53a','#3a8440'),this.folha,.005,'#1f4a20');
  const nerv=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([.02,.12,.24,.37].map(x=>V(x,.03*Math.sin(x*8),.022+.35*x*x))),16,.0045,6);this.folha.add(new THREE.Mesh(nerv,new THREE.MeshBasicMaterial({color:'#b9e58a'})));this.folha.rotation.z=.35;
  // pernas e tênis
  this.pes=[];for(const s of[1,-1]){const p=new THREE.Group();p.position.set(s*.17,0,.02);g.add(p);
   this.poe(new THREE.CylinderGeometry(.036,.036,.2,14).translate(0,.14,0),mt('#6b4a34','#46302a'),p,.005,'#2c1a12');
   const sola=new THREE.CapsuleGeometry(.075,.11,6,18).rotateX(Math.PI/2).scale(1,.36,1).translate(0,.028,.045);this.poe(sola,mt('#ffffff','#c9c4dc'),p,.005,'#6b2742');
   const cab=new THREE.SphereGeometry(.075,24,16).scale(1,.85,1.55).translate(0,.062,.04);this.poe(cab,mt('#ef4f7c','#b32f66'),p,.005,'#6b2742');
   const bico=new THREE.SphereGeometry(.058,20,14).scale(1.12,.72,.9).translate(0,.055,.118);this.poe(bico,mt('#ffffff','#c9c4dc'),p,.004,'#6b2742');
   for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.0065,.05,4,8).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff'}));l.position.set(0,.126-.011*k,.035+.024*k);l.rotation.x=.4;p.add(l)}
   p.rotation.y=s*.28;this.pes.push(p)}
  // braços: tubo refeito por quadro; luvas com dedos
  this.bracos=[1,-1].map(s=>{const m=this.poe(new THREE.BufferGeometry(),mt('#6b4a34','#46302a'),this.corpo,.005,'#2c1a12');const l=this.luva(s);this.corpo.add(l);return{s,m,l}});
  const lu=this.lupa=new THREE.Group();this.poe(new THREE.TorusGeometry(.17,.021,14,56).translate(0,.30,0),mt('#fdfbf6','#bcb6d6'),lu,.005,'#4a3550');this.poe(new THREE.CapsuleGeometry(.024,.2,6,14).translate(0,.01,0),mt('#ef4f7c','#b32f66'),lu,.005,'#6b2742');
  const vd=new THREE.Mesh(new THREE.CircleGeometry(.155,40),new THREE.MeshBasicMaterial({color:'#dff4ff',transparent:true,opacity:.20,depthWrite:false,side:2}));vd.position.y=.30;lu.add(vd);
  const br=new THREE.Mesh(new THREE.PlaneGeometry(.028,.2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.55,depthWrite:false,side:2}));br.position.set(-.055,.315,.003);br.rotation.z=-.6;lu.add(br);
  this.bracos[1].l.add(lu);lu.position.set(0,.03,.055);
  this.scene.traverse(o=>{o.frustumCulled=false});this.olho=[0,0]}
 poe(geo,mat,pai,larg,corL){const m=new THREE.Mesh(geo,mat);m.castShadow=true;pai.add(m);
  // contorno: casca virada do avesso
  const c=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{w:{value:larg},c:{value:new THREE.Color(corL)}},vertexShader:'uniform float w;void main(){vec4 p=modelViewMatrix*vec4(position+normalize(normal)*w,1.);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});const o=new THREE.Mesh(geo,c);m.add(o);m.casca=o;return m}
 luva(s){const l=new THREE.Group(),b=mt('#ffffff','#c3bfe0'),L='#5a4a66';
  this.poe(new THREE.SphereGeometry(.062,22,16).scale(1,1.05,.72).translate(0,.055,0),b,l,.005,L);this.poe(new THREE.TorusGeometry(.036,.017,10,24).rotateX(Math.PI/2),b,l,.005,L);
  l.dedos=[];for(let i=0;i<4;i++){const d=new THREE.Group();d.position.set((i-1.5)*.030,.10-.006*Math.abs(i-1.5),0);this.poe(new THREE.CapsuleGeometry(.0175,.045,6,12).translate(0,.026,0),b,d,.004,L);d.rotation.z=-(i-1.5)*.16;l.add(d);l.dedos.push(d)}
  const p=new THREE.Group();p.position.set(-s*.045,.045,.01);this.poe(new THREE.CapsuleGeometry(.0185,.04,6,12).translate(0,.024,0),b,p,.004,L);p.rotation.z=s*.9;l.add(p);return l}
 pinta(){const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');const k=g.createLinearGradient(0,1024,0,0);k.addColorStop(0,'#f08a1c');k.addColorStop(.28,'#f8ad22');k.addColorStop(.6,'#fdd03a');k.addColorStop(.92,'#ffe566');k.addColorStop(1,'#c9dc5a');g.fillStyle=k;g.fillRect(0,0,2048,1024);
  // brilho chapado e pintinhas
  g.fillStyle='rgba(255,250,205,.75)';g.beginPath();g.ellipse(810,300,20,72,.18,0,7);g.fill();g.beginPath();g.ellipse(792,412,12,20,.1,0,7);g.fill();
  let s=9;const R=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle='rgba(190,100,20,.35)';for(let i=0;i<150;i++){const x=R()*2048,y=120+R()*850;if(Math.abs(x-1024)<330&&y>330&&y<800)continue;g.beginPath();g.ellipse(x,y,2+R()*2.5,3+R()*3,0,0,7);g.fill()}return c}
 // rosto: x em torno de 1024 (frente), y do topo
 rosto(e){const g=this.g;g.drawImage(this.base,0,0);const L='#5a2a10',cy=470,ab=Math.max(0,1-e.pisca);
  g.save();g.translate(1024,0);g.scale(.92,1);
  g.fillStyle='rgba(240,95,70,.42)';for(const s of[1,-1]){g.beginPath();g.ellipse(s*208,cy+112,46,24,0,0,7);g.fill()}
  for(const s of[1,-1]){const x=s*106,rx=66,ry=78*(1+.12*(e.susto||0));g.save();g.translate(x,cy);
   if(ab>.12){g.beginPath();g.ellipse(0,ry*(1-ab)*.6,rx,ry*ab,0,0,7);g.save();g.clip();g.fillStyle='#fff';g.fillRect(-90,-110,180,220);g.fillStyle='rgba(150,150,205,.55)';g.beginPath();g.ellipse(0,-ry*.98,rx*1.25,ry*.52,0,0,7);g.fill();
    const ix=e.olho[0]*20,iy=8+e.olho[1]*-16;g.translate(ix,iy);let k=g.createLinearGradient(0,-60,0,60);k.addColorStop(0,'#2e130a');k.addColorStop(.5,'#6d3415');k.addColorStop(1,'#d98a3c');g.fillStyle='#2a1108';g.beginPath();g.ellipse(0,0,46,58,0,0,7);g.fill();g.fillStyle=k;g.beginPath();g.ellipse(0,1,40,52,0,0,7);g.fill();
    g.fillStyle='#1c0a05';g.beginPath();g.ellipse(0,-3,19,25,0,0,7);g.fill();g.fillStyle='rgba(255,205,130,.75)';g.beginPath();g.ellipse(0,34,24,10,0,0,7);g.fill();
    g.fillStyle='#fff';g.beginPath();g.ellipse(-16,-24,14,17,0,0,7);g.fill();g.beginPath();g.ellipse(17,22,7,8,0,0,7);g.fill();g.restore()}
   // cílio de cima
   g.strokeStyle=L;g.lineCap='round';g.lineWidth=13;g.beginPath();const y0=ry*(1-ab)*.6;if(ab>.12)g.ellipse(0,y0,rx,ry*ab,0,Math.PI*1.08,Math.PI*1.92);else{g.moveTo(-rx,34);g.quadraticCurveTo(0,34+(e.alegre?-46:26),rx,34)}g.stroke();
   if(ab>.12){g.lineWidth=5;g.beginPath();g.ellipse(0,y0,rx,ry*ab,0,Math.PI*.2,Math.PI*.8);g.stroke()}
   g.lineWidth=19;g.strokeStyle='#4a2410';g.beginPath();const sb=-118-26*(e.sobr||0);g.moveTo(-48*s*-1*-1,sb+(e.franze||0)*22);g.quadraticCurveTo(0,sb-24,50*s,sb+6);g.stroke();g.restore()}
  // boca por visema: largura e abertura
  const b=e.boca,w=70*(1+.25*(b.ih+b.ee)-.45*b.ou-.3*b.oh),h=Math.min(84,Math.max(b.aa*120,b.ih*55,b.ee*75,b.ou*62,b.oh*100)),y=cy+128;
  if(h<5){g.strokeStyle=L;g.lineWidth=9;g.beginPath();g.moveTo(-w,y-12);g.quadraticCurveTo(0,y+34,w,y-12);g.stroke()}
  else{const o=b.ou+b.oh>.5;g.beginPath();if(o)g.ellipse(0,y+h*.45,w*.8,h*.75,0,0,7);else{g.moveTo(-w,y-8);g.quadraticCurveTo(0,y+10,w,y-8);g.bezierCurveTo(w*.85,y+h*1.35,-w*.85,y+h*1.35,-w,y-8);g.closePath()}g.save();g.clip();g.fillStyle='#8c2a2e';g.fillRect(-150,y-60,300,260);g.fillStyle='#f28a86';g.beginPath();g.ellipse(0,y+h*1.05,w*.62,h*.42,0,0,7);g.fill();if(!o){g.fillStyle='#fff';g.beginPath();g.moveTo(-w,y-10);g.quadraticCurveTo(0,y+8,w,y-10);g.lineTo(w*.8,y+7);g.quadraticCurveTo(0,y+26,-w*.8,y+7);g.fill()}g.restore();g.strokeStyle=L;g.lineWidth=8;g.lineJoin='round';g.stroke()}
  g.restore();this.tex.needsUpdate=true}
 // e: {pisca,olho,boca,sobr,...}; p: {y,estica,tomba,maoE,maoD:[x,y,z],girE,girD:[x,y,z]}
 update(t,e,p){this.rosto(e);const q=p.estica??1;this.corpo.position.set(0,.16+(p.y||0),0);this.corpo.scale.set(1/Math.sqrt(q),q,1/Math.sqrt(q));this.corpo.rotation.set(p.inclina||0,p.vira||0,p.tomba||0);
  this.folha.rotation.z=.35+.10*Math.sin(t*2.1)+(1-q)*1.6-(p.vy||0)*.10;this.folha.rotation.x=.12*Math.sin(t*1.7+1);
  for(const f of this.pes){f.position.y=Math.max(0,(p.y||0)*.92);f.rotation.x=Math.min(.5,(p.y||0)*2.2)}
  for(const b of this.bracos){const s=b.s,m=V(...(s>0?p.maoE:p.maoD)),o=V(s*.40,.52,.10),me=o.clone().lerp(m,.5).add(V(s*.10,-.10,.02));const c=new THREE.CatmullRomCurve3([o,me,m]);const n=new THREE.TubeGeometry(c,18,.026,10);b.m.geometry.dispose();b.m.geometry=n;b.m.casca.geometry=n;b.l.position.copy(m);b.l.rotation.set(...(s>0?p.girE:p.girD));
   const f=s>0?(p.fechaE||0):1;b.l.dedos.forEach((d,i)=>{d.rotation.x=f*1.9;d.scale.y=1-.35*f})}}
}
