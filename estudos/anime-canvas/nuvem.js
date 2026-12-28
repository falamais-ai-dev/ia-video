// Céu desenhado uma vez só: nuvens altas em tons chapados, com borda recortada.
const B=require('./base');const {createCanvas,acaso,lerp,clamp,sin,cos,PI}=B;
const r0=acaso(7),P=new Float32Array(65536).map(()=>r0());
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(a,b)=>P[((a&255)<<8)|(b&255)];return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)};
const fb=(x,y)=>vn(x,y)*.55+vn(x*2.1,y*2.1)*.28+vn(x*4.3,y*4.3)*.17;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function ceu(w,h,noite,seed=11){const c=createCanvas(w,h),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,h);
 (noite?['#0b0f3a','#1a1f62','#35358c','#5a55b0','#7d7fd0']:['#33248a','#6034a8','#a344b4','#ec7fae','#ffc890','#ffedb0']).forEach((q,i,a)=>g.addColorStop(i/(a.length-1),q));x.fillStyle=g;x.fillRect(0,0,w,h);
 const R=acaso(seed);for(let i=0;i<150;i++){x.globalAlpha=(noite?.9:.6)*R()*(1-i/220);x.fillStyle='#fff';x.beginPath();x.arc(R()*w,R()*h*(noite?.7:.4),1+R()*2,0,7);x.fill()}x.globalAlpha=1;
 if(noite){x.fillStyle='#f3f0ff';x.beginPath();x.arc(w*.30,h*.24,64,0,7);x.fill();x.fillStyle='#1c2166';x.beginPath();x.arc(w*.30+30,h*.24-16,56,0,7);x.fill()}
 // torres: colunas de bolas
 const bolas=[];const torre=(cx,base,alt,larg)=>{for(let i=0;i<alt/20;i++){const u=i/(alt/20),y=base-u*alt,l=larg*Math.pow(1-u,.62)*(.75+.5*R());const n=2+Math.floor(3*(1-u));for(let k=0;k<n;k++)bolas.push([cx+(R()*2-1)*l,y+(R()-.5)*40,(52+R()*62)*(1-.52*u)*(larg/190)])}};
 torre(w*.36,h*.98,h*(noite?.40:.80),250);torre(w*.74,h*.98,h*(noite?.32:.56),240);torre(w*.56,h,h*.30,220);torre(w*.05,h,h*.32,190);torre(w*.98,h,h*.36,150);
 const im=x.getImageData(0,0,w,h),D=im.data,T=(noite?['#232767','#2f3580','#4a50a4','#8f98dc']:['#a457b4','#d684b8','#ffc9a2','#fff0c2']).map(hex);
 const Z=new Float32Array(w*h).fill(-1),NX=new Float32Array(w*h),NY=new Float32Array(w*h);
 bolas.forEach(([bx,by,r],k)=>{const z0=k%7*6;for(let j=Math.max(0,by-r|0);j<Math.min(h,by+r);j++)for(let i=Math.max(0,bx-r|0);i<Math.min(w,bx+r);i++){const a=(i-bx)/r,b=(j-by)/r,q=1-a*a-b*b;if(q>0){const z=Math.sqrt(q)*r+z0,o=j*w+i;if(z>Z[o]){Z[o]=z;NX[o]=a;NY[o]=b}}}});
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const wx=(fb(i/58,j/58)-.5)*62+(fb(i/17,j/17)-.5)*12,wy=(fb(i/58+50,j/58)-.5)*62,a=clamp(Math.round(i+wx),0,w-1),b=clamp(Math.round(j+wy),0,h-1),o=b*w+a;if(Z[o]<0)continue;let l=NX[o]*.55-NY[o]*.62+(fb(i/64,j/64)-.5)*1.0-(j/h-.55)*.15;const q=l>.34?3:l>-.05?2:l>-.42?1:0,k=(j*w+i)*4;let C=T[q];const m=clamp((j/h-.72)/.28)*.6,F=noite?[122,124,205]:[255,226,170];for(let e=0;e<3;e++)D[k+e]=lerp(C[e],F[e],m)}
 x.putImageData(im,0,0);return c}
module.exports={ceu};
