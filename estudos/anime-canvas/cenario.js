// Quarto: sempre o mesmo, de dia e de noite. Coordenadas do mundo; a câmera é que muda.
const B=require('./base');const {sin,cos,PI,lerp,clamp,curva,elipse,caixa,cel,tinta,risco,fita,LINHA,Path2D,acaso}=B;
const {ceu}=require('./nuvem');
const C={d:{par:'#b0527f',parS:'#7d3a78',parL:'#e98a80',mad:'#5b2c5e',madL:'#ff9d62',cort:'#ffd0b0',cortS:'#d8839a',cortL:'#fff4cf',ar:'#fff1df',arS:'#cf9fc0',arL:'#ffffff',col:'#f3b7a4',colS:'#b96a96',colL:'#fff0c6',cid:'#6b3a86',cid2:'#4a2a6e',jan:'#ffd36b'},
 n:{par:'#2b2c6c',parS:'#1d1c50',parL:'#4a56a4',mad:'#1a1742',madL:'#7cb8f0',cort:'#6f77bd',cortS:'#464a93',cortL:'#c9ecff',ar:'#b4bce6',arS:'#6d73b6',arL:'#effbff',col:'#7e86cc',colS:'#4c4f9b',colL:'#d6f3ff',cid:'#23245f',cid2:'#161743',jan:'#ffd98a'}};
let CE={};const prepara=()=>{CE.d=ceu(1300,1700,false);CE.n=ceu(1300,1700,true)};
const R=acaso(5),PRED=[...Array(17)].map((_,i)=>({x:i*78-60+R()*20,h:70+R()*170,w:62+R()*46,cx:R()<.4,j:[...Array(6)].map(()=>[R(),R(),R()<.45])}));
const ventil=(t)=>t;
/* cam: {x,y,z} mundo; janela de x=60..880, y=250..1500 */
function quarto(c,T,o){const k=o.noite?'n':'d',p=C[k],v=o.vento||0;const X0=60,X1=880,Y0=250,Y1=1480;
 c.fillStyle=p.par;c.fillRect(-900,-900,3400,4200);
 // luz da janela na parede, em faixa chapada
 tinta(c,'M900 -900L2500 -900L2500 900L900 1500Z',p.parS);tinta(c,curva([[930,520,1],[1500,360,1],[1500,1040,1],[930,1300,1]]),p.parL);tinta(c,'M1190 380h16v860h-16ZM930 830L1500 690v16L930 846Z',p.parS);
 c.save();c.beginPath();c.rect(X0,Y0,X1-X0,Y1-Y0);c.clip();
 const px=(o.px||0);c.drawImage(CE[k],-160+px*.12-T*5,40+(o.py||0)*.1);
 for(const [q,cor,f,b]of[[0,p.cid,.25,60],[1,p.cid2,.45,0]])PRED.forEach((e,i)=>{if((i%2)!=q)return;const x=e.x+px*f*.3,y=Y1-e.h-b;tinta(c,caixa(x,y,e.w,900),cor);if(e.cx){tinta(c,caixa(x+12,y-34,34,26),cor);risco(c,`M${x+16} ${y}v-10M${x+42} ${y}v-10`,4,cor)}else risco(c,`M${x+e.w*.7} ${y}v-46m-12 10h24`,3,cor);tinta(c,caixa(x+e.w-5,y,5,900),o.noite?'#5a7fd0':'#ff9d62');e.j.forEach(([a,d,l])=>{if(l)tinta(c,caixa(x+8+Math.floor(a*3)*17,y+18+Math.floor(d*5)*26,9,13),p.jan)})});
 for(const [y,q]of[[1120,34],[1165,46]])risco(c,`M-200 ${y}Q400 ${y+q*2+sin(T*2)*3} 1100 ${y-30}`,4,p.cid2);
 petalas(c,T,{...o,area:[X0,Y0,X1,Y1],n:o.noite?26:30,esc:.6,sem:3});c.restore();
 // caixilho
 const m=(x,y,w,h)=>cel(c,caixa(x,y,w,h),{cor:p.mad,luz:p.madL,dl:w>h?[0,7]:[-7,0],lw:4});m(X0-26,Y0-26,X1-X0+52,28);m(X0-26,Y0,28,Y1-Y0);m(X1-2,Y0,28,Y1-Y0);m(456,Y0,24,Y1-Y0);m(X0,560,X1-X0,18);m(X0-60,Y1,X1-X0+120,36);
 // varão e cortinas ao vento
 risco(c,'M-60 196H1010',16);risco(c,'M-60 193H1010',7,p.madL);
 for(const s of[-1,1]){const x0=s<0?-50:790,w=s<0?150:190,P=[],Q=[],n=9,vv=v*(s<0?.8:1);for(let i=0;i<=n;i++){const u=i/n,y=205+u*1390-Math.abs(vv)*u*u*150,d=vv*u*u*330+sin(T*5-u*5+s)*(8+Math.abs(vv)*48)*u;P.push([x0+d,y]);Q.unshift([x0+w+d*1.12+u*22,y+sin(T*4+s)*8*u])}P[n][2]=1;Q[0][2]=1;P[0][2]=1;Q[n][2]=1;
  c.globalAlpha=.94;cel(c,curva([...P,...Q]),{cor:p.cort,sombra:p.cortS,luz:p.cortL,ds:[34,0],dl:[-12,2],lw:6,dentro:c=>{for(const a of[.38,.7]){const L=[],M=[];for(let i=0;i<=n;i++){const u=i/n,q=P[i],r=Q[n-i];L.push([lerp(q[0],r[0],a),lerp(q[1],r[1],a)]);M.unshift([lerp(q[0],r[0],a+.03+u*.09),lerp(q[1],r[1],a)])}tinta(c,curva([...L,...M]),p.cortS)}}});c.globalAlpha=1}
 if(o.semar!==1)ar(c,T,o,p)}
function ar(c,T,o,p=C[o.noite?'n':'d']){c.save();c.translate(o.arx??690,o.ary??-20);const ab=o.aberto??1;
 cel(c,caixa(0,0,560,178,26),{cor:p.ar,sombra:p.arS,luz:p.arL,ds:[12,-26],dl:[-10,6],lw:8});risco(c,'M20 112H540',4,p.arS);
 tinta(c,caixa(40,124,480,14+22*ab,7),'#2b1743');for(let i=0;i<9;i++)tinta(c,caixa(62+i*52,130,5,8+14*ab),p.arS);c.save();c.translate(40,128+22*ab);c.transform(1,0,0,1,0,0);cel(c,caixa(0,0,480,12+6*ab,6),{cor:p.ar,sombra:p.arS,ds:[0,-6],lw:5});c.restore();
 if(o.num){c.font='700 46px Montserrat';c.fillStyle=o.noite?'#9ff4ff':'#2fb8c9';c.textAlign='center';c.fillText(o.num,470,80)}tinta(c,elipse(410,64,6,6),o.luz||'#53d08a');
 c.restore()}
/* pétalas de ipê-rosa de dia, cristais de gelo à noite; posição só depende do tempo */
function petalas(c,T,o){const R=acaso(o.sem||9),[x0,y0,x1,y1]=o.area||[0,0,1080,1920],w=x1-x0+160,h=y1-y0+160,TT=o.tp??T;for(let i=0;i<(o.n||26);i++){const a=R(),b=R(),e=(.5+R()*1)*(o.esc||1),vv=.6+R()*.8,f=R()*7,vx=-(130+(o.forca||0)*600)*vv,vy=(95-(o.forca||0)*30)*vv*(o.noite?.7:1);const x=x0-80+(((a*w+vx*TT+sin(T*1.7+f)*30)%w)+w)%w,y=y0-80+(((b*h+vy*TT)%h)+h)%h;c.save();c.translate(x,y);c.rotate(f+T*vv*2.6);
 if(o.noite){c.globalAlpha=.85;for(let k=0;k<3;k++){c.rotate(PI/3);risco(c,`M${-11*e} 0H${11*e}`,3*e,'#dff6ff')}}else{c.scale(e,e*(.45+.55*Math.abs(cos(T*3*vv+f))));const d=curva([[0,-15],[13,-6],[12,9],[0,15,1],[-12,9],[-13,-6]]);tinta(c,d,'#ff9fc4');tinta(c,curva([[0,-15],[13,-6],[12,9],[0,15,1],[4,0]]),'#ffd9e6')}c.restore()}c.globalAlpha=1}
/* vento: riscos curvos rápidos */
function rajada(c,T,o){const R=acaso(o.sem||21);for(let i=0;i<(o.n||9);i++){const y=o.y0+R()*(o.y1-o.y0),l=160+R()*300,vel=1500+R()*1200,w=2100,x=1080+300-((R()*w+vel*T)%w),q=R();c.globalAlpha=o.f*(.35+.5*q);const s=sin(T*6+i)*16;risco(c,`M${x} ${y}Q${x+l*.5} ${y-26+s} ${x+l} ${y+s}`,3+q*6,o.cor||'#fff4dc')}c.globalAlpha=1}
function cama(c,T,p,o={}){const y=o.y||1500;cel(c,curva([[-300,y+60,1],[-60,y-10],[300,y+14],[700,y-14],[1100,y+20],[1500,y+50,1],[1500,y+900,1],[-300,y+900,1]]),{cor:p.col,sombra:p.colS,luz:p.colL,ds:[0,-150],dl:[0,14],lw:9,dentro:c=>{for(const[a,b,d]of[[-40,120,420],[430,80,330],[180,250,520],[760,210,380]])tinta(c,curva([[a,y+b,1],[a+d*.5,y+b+34],[a+d,y+b-6,1],[a+d*.5,y+b+58]]),p.colS)}})}
module.exports={quarto,ar,petalas,rajada,cama,prepara,C,CE};
