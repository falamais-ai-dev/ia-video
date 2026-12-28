// Céu desenhado uma vez só: nuvens altas em tons chapados, com borda recortada.
const B=require('./base');const {createCanvas,acaso,lerp,clamp,sin,cos,PI}=B;
const r0=acaso(7),P=new Float32Array(65536).map(()=>r0());
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(a,b)=>P[((a&255)<<8)|(b&255)];return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)};
const fb=(x,y)=>vn(x,y)*.55+vn(x*2.1,y*2.1)*.28+vn(x*4.3,y*4.3)*.17;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const TOM={tarde:[['#2f2a92','#5a34a8','#9a43b8','#e070b4','#ffb48e','#ffe6a6'],['#8a4fb8','#cf7fbe','#f7b3a4','#fde3b2']],por:[['#2a2080','#5b2a98','#a8389c','#f0596c','#ff9348','#ffd766'],['#7a3a9c','#c4588e','#ff9468','#ffd68a']]};
function ceu(w,h,noite,seed=11,tom='tarde'){const c=createCanvas(w,h),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,h);
 (noite?['#0b0f3a','#1a1f62','#35358c','#5a55b0','#7d7fd0']:TOM[tom][0]).forEach((q,i,a)=>g.addColorStop(i/(a.length-1),q));x.fillStyle=g;x.fillRect(0,0,w,h);
 const R=acaso(seed);for(let i=0;i<150;i++){x.globalAlpha=(noite?.9:.6)*R()*(1-i/220);x.fillStyle='#fff';x.beginPath();x.arc(R()*w,R()*h*(noite?.7:.4),1+R()*2,0,7);x.fill()}x.globalAlpha=1;
 if(noite){x.fillStyle='#f3f0ff';x.beginPath();x.arc(w*.30,h*.24,64,0,7);x.fill();x.fillStyle='#1c2166';x.beginPath();x.arc(w*.30+30,h*.24-16,56,0,7);x.fill()}
 const T=noite?['#3a3f92','#5b62b8','#8a91dc']:tom=='por'?['#b4508f','#ff9a72','#ffd48c']:['#b06cc0','#f2a9b4','#fff0c8'];
 const torre=(cx,base,alt,larg)=>{const bs=[];for(let y=0;y<alt;y+=30){const u=y/alt,l=larg*Math.pow(1-u,.6)*(.8+.3*R()),r=(64+R()*34)*(1-.42*u);for(let k=0;k<Math.max(2,Math.ceil(l/60));k++)bs.push([cx+(R()*2-1)*l,base-y+R()*24,r*(.8+.4*R())])}
  const cam=(cor,dx,dy,e,f)=>{x.fillStyle=cor;x.beginPath();for(const[a,b,r]of bs){if(f&&!f(a,b,r))continue;const X=cx+(a-cx)*1+dx,Y=b+dy;x.moveTo(X+r*e,Y);x.arc(X,Y,r*e,0,7)}x.fill()};
  cam(T[0],0,0,1);cam(T[2],16,-14,.90);
  // poucos gomos de sombra, sempre embaixo à esquerda da bola
  for(let k=0;k<bs.length;k+=5){const[a,b,r]=bs[k];if(b>base-alt*.12)continue;x.save();x.beginPath();x.arc(a+16,b-14,r*.86,0,7);x.clip();x.fillStyle=T[1];x.fillRect(a-r,b-r*1.3,r*2.6,r*2.6);x.fillStyle=T[2];x.beginPath();x.arc(a+16+r*.2,b-14-r*.26,r*.9,0,7);x.fill();x.restore()}};
 const m=noite?.62:1;torre(w*.80,h*1.02,h*.50*m,170);torre(w*.34,h*1.02,h*.74*m,200);torre(w*.57,h*1.03,h*.24*m,190);torre(w*.05,h*1.03,h*.26*m,170);torre(w*.99,h*1.03,h*.28*m,130);
 return c}
module.exports={ceu};
