// Ferramentas de traço: formas em curva, sombra chapada, luz de borda e linha limpa.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const W=1080,H=1920,PI=Math.PI,sin=Math.sin,cos=Math.cos;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,u)=>a+(b-a)*u;
const suave=u=>{u=clamp(u);return u*u*(3-2*u)};
const trecho=(t,a,b)=>suave((t-a)/(b-a));
const mola=(t,f=2.4,z=.4)=>{if(t<=0)return 0;const w=2*PI*f,d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(cos(d*t)+z*w/d*sin(d*t))};
// semente fixa: mudar um detalhe não muda o resto
const acaso=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const f=n=>n.toFixed(1);
// curva suave pelos pontos; [x,y,1] = canto vivo
function curva(p,fecha=true){const n=p.length,g=i=>fecha?p[(i+n)%n]:p[clamp(i,0,n-1)],tg=i=>{const q=g(i);if(q[2])return[0,0];const a=g(i-1),b=g(i+1);return[(b[0]-a[0])/6,(b[1]-a[1])/6]};
 let d=`M${f(p[0][0])} ${f(p[0][1])}`;for(let i=0;i<(fecha?n:n-1);i++){const a=g(i),b=g(i+1),u=tg(i),v=tg(i+1);d+=`C${f(a[0]+u[0])} ${f(a[1]+u[1])} ${f(b[0]-v[0])} ${f(b[1]-v[1])} ${f(b[0])} ${f(b[1])}`}return d+(fecha?'Z':'')}
const elipse=(x,y,rx,ry,r=0)=>{const c=cos(r),s=sin(r);return`M${f(x-rx*c)} ${f(y-rx*s)}A${f(rx)} ${f(ry)} ${f(r*180/PI)} 1 0 ${f(x+rx*c)} ${f(y+rx*s)}A${f(rx)} ${f(ry)} ${f(r*180/PI)} 1 0 ${f(x-rx*c)} ${f(y-rx*s)}Z`};
const caixa=(x,y,w,h,r=0)=>r?`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-2*r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h-2*r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`:`M${x} ${y}h${w}v${h}h${-w}Z`;
const FORA='M-6000 -6000H6000V6000H-6000Z';
const LINHA='#2b1743';
/* cel: linha + cor chapada + lasca de sombra (esquerda) + lasca de luz (direita) */
function cel(c,ds,o){ds=[].concat(ds);const ps=ds.map(d=>new Path2D(d)),lw=o.lw??7;c.lineJoin='round';c.lineCap='round';
 if(lw){c.strokeStyle=o.linha||LINHA;c.lineWidth=lw;ps.forEach(p=>c.stroke(p))}
 ps.forEach((p,i)=>{c.fillStyle=o.cor;c.fill(p);if(!o.sombra&&!o.luz&&!o.dentro)return;c.save();c.clip(p);
  const lasca=(cor,x,y)=>{c.save();c.translate(x,y);c.fillStyle=cor;c.fill(new Path2D(FORA+ds[i]),'evenodd');c.restore()};
  if(o.sombra&&!o.liso){const q=(ds[i].match(/-?\d*\.?\d+(?:e-?\d+)?/g)||[]).map(Number);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let k=0;k+1<q.length;k+=2){x0=Math.min(x0,q[k]);x1=Math.max(x1,q[k]);y0=Math.min(y0,q[k+1]);y1=Math.max(y1,q[k+1])}const w=x1-x0,h=y1-y0,D=o.ds||[26,-8];if(o.reta!==0&&w>90&&h>60&&Math.abs(D[0])>=Math.abs(D[1])){const u=x0+w*(o.faixa||.2);c.fillStyle=o.sombra;c.beginPath();c.moveTo(x0-20,y0-20);c.lineTo(u+w*.05,y0-20);c.lineTo(u-w*.05,y1+20);c.lineTo(x0-20,y1+20);c.fill()}else if(o.reta===0||h>60&&Math.abs(D[1])>Math.abs(D[0]))lasca(o.sombra,...D)}
  if(o.dentro)o.dentro(c,i);if(o.luz&&o.brilho)lasca(o.luz,...(o.dl||[-9,3]));c.restore()});}
const tinta=(c,d,cor)=>{c.fillStyle=cor;c.fill(new Path2D(d))};
const risco=(c,d,lw,cor=LINHA)=>{c.strokeStyle=cor;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(d))};
// mecha/fita que se curva com o vento: raiz, ângulo, comprimento, larguras
function fita(x,y,ang,len,w0,w1,ven,t,fase,amp=.22,ponta=true){const n=9,L=[],R=[];let px=x,py=y;for(let i=0;i<=n;i++){const s=i/n;let a=ang+amp*(.25+Math.abs(ven))*sin(t*7-s*4+fase)*s;const alvo=ven>0?0:PI;a=lerp(a,alvo+.25*sin(t*8-s*5+fase),clamp(Math.abs(ven))*Math.min(1,s*1.5)*.85);const w=lerp(w0,w1,s)*(ponta&&s>.6?1-Math.pow((s-.6)/.4,1.6):1);L.push([px-sin(a)*w,py+cos(a)*w]);R.unshift([px+sin(a)*w,py-cos(a)*w]);px+=cos(a)*len/n;py+=sin(a)*len/n}if(ponta){L[n][2]=1;R.shift()}return curva([...L,...R])}
const dir=(p,a,l)=>[p[0]+cos(a)*l,p[1]+sin(a)*l];
// membro com dobra redonda: a -> b -> c
function membro(a,b,c,ra,rb,rc){const u=Math.atan2(b[1]-a[1],b[0]-a[0]),v=Math.atan2(c[1]-b[1],c[0]-b[0]);const N=(p,g,r)=>[p[0]-sin(g)*r,p[1]+cos(g)*r];let m=v-u;while(m>PI)m-=2*PI;while(m<-PI)m+=2*PI;const g=u+m/2;
 const k=1/Math.max(.55,cos(m/2)),lado=s=>[N(a,u,s*ra),N([lerp(a[0],b[0],.55),lerp(a[1],b[1],.55)],u,s*lerp(ra,rb,.5)),N(b,g,s*rb*(s*m>0?Math.min(1,k*.8):Math.min(1.35,k))),N([lerp(b[0],c[0],.4),lerp(b[1],c[1],.4)],v,s*rb*.98),N(c,v,s*rc)];return curva([...lado(1),...lado(-1).reverse()])}
module.exports={createCanvas,Path2D,W,H,PI,sin,cos,clamp,lerp,suave,trecho,mola,acaso,curva,elipse,caixa,cel,tinta,risco,fita,dir,membro,LINHA,FORA};
