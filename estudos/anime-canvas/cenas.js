// "O ar no 18" - 20 s. O tempo vem só do número do quadro.
const B=require('./base'),G=require('./gente'),A=require('./cenario'),fs=require('fs');
const {createCanvas,Path2D,W,H,PI,sin,cos,lerp,clamp,suave,trecho,mola,acaso,curva,elipse,caixa,cel,tinta,risco,fita,LINHA}=B;const {TARDE,NOITE}=G;
const FALA=JSON.parse(fs.readFileSync(__dirname+'/falas.json'));
const CORTE=[['controle',0],['olho',1.45],['ele',2.65],['ela',6.0],['perita',9.75],['frio',14.35],['edredom',17.1]],FIM=20;
const VOZ={ele:['f1',2.65],ela:['f2',6.0],perita:['f3',9.75],frio:['f4',14.45],edredom:['f5',17.35]};
const FORMA={a:[1,1],'á':[1,1],'ã':[.95,.9],e:[1.12,.55],'é':[1.1,.7],'ê':[1.1,.55],i:[1.15,.4],o:[.72,.8],'ó':[.8,.95],u:[.5,.5]};
function boca(id,t,o={}){const F=FALA[id],alvo=q=>{let r=[1,0];for(const[x,a,b]of F)if(q>=a-.03&&q<b+.02){const l=x.toLowerCase();r=FORMA[l]||('mbp .,!?'.includes(l)?[1,0]:/[a-zç]/.test(l)?[1,.3]:r)}return r};let w=0,h=0;for(let i=-2;i<=2;i++){const a=alvo(t+i*.022);w+=a[0]/5;h+=a[1]/5}const m=(o.max||26);return{w:(o.w||24)*lerp(1,w,.9),h:h*m<3?0:Math.max(6,h*m),s:o.s??.6}}
// força das sílabas: empurra corpo e gesto
function acento(id,t){let s=0;for(const[x,a,b]of FALA[id])if('aeiouáéêãóâ'.includes(x.toLowerCase())&&b-a>.09&&t>a)s+=Math.exp(-(t-a)*8)*sin((t-a)*16);return clamp(s,-1,1)}
const pisca=(t,l)=>{let a=1;for(const b of l){const d=Math.abs(t-b);if(d<.1)a=Math.min(a,clamp((d-.03)/.07))}return a};
const cam=(c,x,y,z,f,r=0)=>{c.save();c.translate(W/2,H/2);c.rotate(r||.006*sin(z*40+x*.02));c.scale(z,z);c.translate(-x,-y);f();c.restore()};
const em=(c,x,y,k,f)=>{c.save();c.translate(x,y);c.scale(k,k);f();c.restore()};
let ceuBorrado;
function prepara(){A.prepara();ceuBorrado=createCanvas(W,H);const x=ceuBorrado.getContext('2d');x.filter='blur(9px)';x.drawImage(A.CE.d,-40,-20,1300*1.02,1960);x.filter='none'}
const CENA={
controle(c,t){ // o dedo baixa o ar: 23 -> 18
 c.drawImage(ceuBorrado,-20-t*22,0,W+90,H+60);A.petalas(c,t,{n:16,sem:4,esc:1.5});
 const n=[23,22,21,20,19,18],ps=.22,dt=.17,i=clamp(Math.floor((t-ps)/dt)+1,0,5),ult=t-ps-(i-1)*dt,ap=i>0&&ult<.1?sin(ult/.1*PI):(i<5&&t>ps-.09&&t<ps?(t-ps+.09)/.09*.6:0),fim=mola(t-ps-4*dt,3,.3),tre=i==5?Math.exp(-(t-ps-4*dt)*6)*sin((t-ps)*60)*9:0;
 cam(c,540+tre,960-ap*7,1.02+t*.035+(i==5?.10*fim:0),()=>{const p=TARDE;c.save();c.translate(540,1010);c.rotate(-.10+.015*sin(t*2));
  // mão por trás
  cel(c,curva([[-150,560,1],[-230,300],[-250,60],[-150,-60],[150,-40],[310,130],[346,330],[344,560],[380,1300,1],[-190,1300,1]]),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[50,-10],dl:[-18,6],lw:11});
  cel(c,caixa(-172,-640,344,1130,70),{cor:'#fff4e4',sombra:'#cf9fc0',luz:'#ffffff',ds:[34,-8],dl:[-14,8],lw:12});
  cel(c,caixa(-126,-582,252,268,28),{cor:'#8ee6d4',sombra:'#58b6c2',ds:[0,16],lw:9});c.textAlign='center';c.font='800 168px Montserrat';const s=1+.16*Math.exp(-Math.max(0,ult)*14)*(i>0);c.save();c.translate(-8,-440);c.scale(s,s);c.fillStyle='#1f2a5a';c.fillText(String(n[i]),0,58);c.restore();c.font='800 54px Montserrat';c.fillText('°',104,-470);
  const b=(x,y,r,cor,s2)=>cel(c,elipse(x,y,r,r*.92),{cor,sombra:s2,luz:'#fff3c8',ds:[9,-6],dl:[-6,4],lw:8});b(-72,-226,40,'#ea3a3c','#a3244e');b(72,-226,40,'#ffc94d','#dd7a3c');b(0,-90,52,'#f0a0b8','#b9608f');tinta(c,'M0 -116L22 -78H-22Z','#7d3a78');b(0,58+ap*5,52-ap*3,'#7fb4ee','#4a6cc0');tinta(c,`M0 ${86+ap*5}L22 ${48+ap*5}H-22Z`,'#33307a');for(const[x,y]of[[-66,210],[66,210],[-66,300],[66,300]])b(x,y,27,'#e6c8d8','#a986b4');
  // dedos fecham pela esquerda e polegar aperta
  [[-20,1],[110,1.04],[238,1],[356,.88]].forEach(([y,k])=>cel(c,curva([[-300,y+16],[-262,y-42],[-180,y-48],[-108,y-26],[-92,y+12],[-120,y+44],[-200,y+56],[-270,y+54]]),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[14,-16],dl:[-8,10],lw:10,dentro:c=>{}}));
  const py=ap*22;c.save();c.translate(0,py);cel(c,curva([[330,560,1],[286,330],[226,190],[120,86],[40,24],[-24,20],[-44,62],[-8,120],[80,220],[130,340],[150,560,1]]),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[22,-26],dl:[-14,10],lw:11});tinta(c,'M146 440L319 470L344 660L120 660Z',p.pele);cel(c,curva([[-34,52],[-20,28],[30,32],[52,62],[30,82],[-8,82]]),{cor:'#ffe6cf',sombra:'#f2ab9a',ds:[8,-6],lw:6});risco(c,'M118 196Q150 180 176 196',6,p.peleS);c.restore();c.restore()});
 if(i==5){const q=t-ps-4*dt;if(q<.28){c.globalAlpha=(1-q/.28)*.8;for(let k=0;k<18;k++){const a=k/18*2*PI,r0=520+q*900;risco(c,`M${540+cos(a)*r0} ${760+sin(a)*r0}L${540+cos(a)*(r0+260)} ${760+sin(a)*(r0+260)}`,9,'#fff6dc')}c.globalAlpha=1}}
 A.petalas(c,t,{n:7,sem:8,esc:2.6});},
olho(c,t){ // olho dele bem de perto: abre, e o ar aparece no reflexo
 const p=TARDE,ab=trecho(t,.10,.30)*(1+.05*sin(t*9)*Math.exp(-t*4)),v=-.15-.65*trecho(t,.45,.8),z=1+.09*suave(t/1.2);
 const g=c.createLinearGradient(0,0,0,H);['#f0a088','#ffd0a0','#ffdcae','#f7a78d'].forEach((q,i)=>g.addColorStop(i/3,q));c.fillStyle=g;c.fillRect(0,0,W,H);
 cam(c,540,960,z,()=>{c.save();c.translate(540,1010);
  tinta(c,curva([[-700,-700,1],[-700,-250,1],[-420,-470],[-190,-330],[20,-480],[260,-360],[430,-440],[700,-200,1],[700,-700,1]]),p.peleS);
  {const g=c.createRadialGradient(0,0,20,0,0,430);g.addColorStop(0,'rgba(240,80,110,.55)');g.addColorStop(1,'rgba(240,80,110,0)');c.save();c.translate(-60,620);c.scale(1,.42);c.fillStyle=g;c.fillRect(-440,-440,880,880);c.restore();for(let i=0;i<4;i++)risco(c,`M${-190+i*90} 660l44 -96`,10,'#d9566e')}
  const top=lerp(120,-330,ab),mk=curva([[-440,60,1],[-330,top*.55],[-60,top],[250,top*.72],[450,-20,1],[330,190],[60,272],[-240,220]]);tinta(c,mk,p.olhoB);c.save();c.clip(new Path2D(mk));
  // íris com céu, prédio e ar-condicionado
  const ix=16+10*sin(t*3),iy=-22,rx=236,ry=300;let q=c.createLinearGradient(0,iy-ry,0,iy+ry);['#141a5c','#1d4fae','#38a6e4','#a5f0ee'].forEach((k,i)=>q.addColorStop(i/3,k));c.fillStyle=q;const ir=elipse(ix,iy,rx,ry);tinta(c,ir,q);c.save();c.clip(new Path2D(ir));
  for(let i=0;i<54;i++){const a=i/54*2*PI,r=.62+.2*((i*7)%5)/5;risco(c,`M${ix+cos(a)*rx*r} ${iy+sin(a)*ry*r}L${ix+cos(a)*rx*.97} ${iy+sin(a)*ry*.97}`,5+(i%3)*2,i%2?'#c9fbf4':'#173a94')}
  c.save();c.clip(new Path2D(elipse(ix,iy-18,rx*.80,ry*.62)));c.drawImage(A.CE.d,ix-420,iy-900,980,1280);const ent=mola(t-.32,2.2,.5);c.save();c.translate(ix-168,iy-110-(1-ent)*200);c.scale(.6,.6);A.ar(c,t,{arx:0,ary:0,num:'18',aberto:trecho(t,.5,.75)});c.restore();
  if(t>.6)for(let i=0;i<8;i++){const u=((t-.6)*2.2+i*.37)%1;c.globalAlpha=(1-u)*.9;risco(c,`M${ix-140+i*40} ${iy+u*150}q14 26 -4 54`,7,'#eafcff')}c.globalAlpha=1;c.restore();
  c.globalAlpha=.92;tinta(c,elipse(ix,iy+62,74-14*trecho(t,.5,.7),92-16*trecho(t,.5,.7)),'#1d0d2b');c.globalAlpha=1;c.restore();risco(c,ir,13);
  tinta(c,elipse(ix-104,iy-132,60,82,-.15),'#fff');tinta(c,elipse(ix+98,iy+128,30,38),'#fff');tinta(c,elipse(ix-20,iy+190,14,14),'#fff');c.globalAlpha=.8;tinta(c,elipse(ix,iy+246,130,22),'#eafff6');c.globalAlpha=.4;tinta(c,curva([[-500,top-60,1],[-330,top*.55-10],[-60,top-10],[250,top*.72-10],[500,-60,1],[250,top*.72+70],[-60,top+80],[-330,top*.55+80]]),'#6d3b86');c.globalAlpha=1;c.restore();
  tinta(c,curva([[-470,96,1],[-346,top*.55-34],[-60,top-62],[270,top*.72-54],[500,-66,1],[456,16,1],[250,top*.72+22],[-60,top+20],[-316,top*.55+26]]),LINHA);tinta(c,`M330 ${top*.45-30}l96 -84l-26 120Z`,LINHA);tinta(c,`M-370 ${top*.4}l-62 -48l22 96Z`,LINHA);
  risco(c,curva([[430,30],[330,196],[60,280],[-200,240]],false),11);risco(c,curva([[-400,top*.55-60],[-60,top-118],[300,top*.72-104],[440,-130]],false),7,'#b8506a');
  tinta(c,curva([[-430,-470,1],[-60,-590-40*ab],[440,-500,1],[430,-452,1],[-40,-500-40*ab],[-410,-400,1]]),LINHA);
  // franja dele ao vento
  const T=t,F=[[-700,-1100,1]];for(let i=0;i<8;i++){const x=-600+i*170,l=[-300,-420,-250,-470,-330,-520,-300,-240][i];F.push([x,-760],[x+70+v*150+sin(T*10+i*1.4)*(8+34*Math.abs(v)),l-60*Math.abs(v)+cos(T*9+i)*12,1])}F.push([760,-760],[760,-1100,1]);cel(c,curva(F),{cor:p.ele,sombra:p.eleS,luz:p.eleL,ds:[40,0],dl:[-13,3],lw:10});c.restore()});
 A.petalas(c,t,{n:16,sem:12,esc:1.7,forca:trecho(t,.5,.9)});if(t>.5)A.rajada(c,t,{y0:200,y1:1700,f:.5*trecho(t,.5,.8),n:6})},
ele(c,t){ // "Dezoito!": braço sobe com o controle, o ar responde com a rajada
 const a=acento('f1',t),su=mola(t-.12,2.1,.42),ri=mola(t-1.62,2.6,.4),v=-.12-.62*trecho(t,.75,1.1)*(1-.45*trecho(t,1.9,2.7)),fx=mola(t-1.6,1.5,.75),z=1.0+.05*suave(t/3.3)+.30*fx;
 cam(c,560+14*t-60*fx,930-6*t+50*fx,z,()=>{A.quarto(c,t,{vento:v,forca:Math.abs(v),num:'18',aberto:trecho(t,.5,.75),px:-20*t,arx:480,ary:70});
  if(t>.7)jato(c,t,760,250,trecho(t,.7,1));
  em(c,430,850+10*sin(t*2),1.5,()=>G.pessoa(c,{quem:'ele',pal:TARDE,time:t,vento:v,t:lerp(.55*su,-.12,ri)+.05*a,n:lerp(-.55*su,.05,ri)-.12*a,r:.05*su-.10*ri+.05*a+.02*sin(t*2.3),abre:pisca(t,[.08,1.55,2.75])*(1-.0*ri),gx:lerp(.75*su,0,ri),gy:lerp(-.6*su,0,ri),sobr:.7*su,boca:boca('f1',t,{s:.8,max:30}),resp:sin(t*2.6),corpo:-.03*su+.05*ri+.02*a,est:1+.02*a-.035*Math.exp(-Math.pow((t-.10)/.06,2))-.04*Math.exp(-Math.pow((t-1.56)/.07,2)),
   dir:[lerp(lerp(.28,2.25,su),.62,ri)+.05*a,lerp(lerp(.55,2.75,su),2.9,ri)+.10*a,'controle',{mao:lerp(.0,-.25,ri)}],esq:[lerp(.22,.75,ri)+.03*a,lerp(.1,2.75,ri)-.1*a,ri>.5?'punho':'aberta']}))});
 A.petalas(c,t,{n:16,sem:31,esc:1.7,forca:Math.abs(v)});A.rajada(c,t,{y0:300,y1:1800,f:.75*Math.max(0,(-v-.2)*1.6),n:9})},
ela(c,t){ // "Vinte e três. E eu chego junto com você."
 const a=acento('f2',t),de=mola(t-.22,2.3,.42),ab=mola(t-1.62,2.2,.42),v=-.46-.12*sin(t*1.9)-.14*trecho(t,1.5,2),z=1.20-.12*trecho(t,1.5,1.95)+.05*suave(t/3.7);
 cam(c,480-14*t,960,z,()=>{A.quarto(c,t+4,{vento:v*.8,forca:.3,num:'23',px:140+14*t,arx:395,ary:80});
  em(c,520,850+8*sin(t*2),1.5,()=>G.pessoa(c,{quem:'ela',pal:TARDE,time:t,vento:v,t:lerp(-.38,.12,ab)+.05*a,n:.05-.12*a,r:-.07+.13*ab+.05*a+.025*sin(t*2.1),abre:pisca(t,[.14,1.6,2.7])*(1-.12*(1-ab)),gx:lerp(-.35,.05,ab),gy:.05,sobr:lerp(.1,.7,ab),boca:boca('f2',t,{s:.9,max:25,w:21}),resp:sin(t*2.4),corpo:-.02+.04*ab+.02*a,est:1+.018*a-.035*Math.exp(-Math.pow((t-.17)/.06,2))-.04*Math.exp(-Math.pow((t-1.56)/.07,2)),
   esq:[lerp(lerp(.15,.62,de),.55,ab)+.03*a,lerp(lerp(.3,2.95,de),2.15,ab)+.09*a+.05*sin(t*5),ab>.45?'aberta':de>.35?'aponta':'punho',{esp:-.88}],dir:[lerp(.72,.30,ab)+.03*a,lerp(-1.0,2.45,ab)-.09*a,ab>.3?'aberta':null,{esp:.88}]}))});
 A.petalas(c,t,{n:18,sem:41,esc:1.7,forca:.3})},
perita(c,t){ // explica: no máximo (rajada) ou desligado (calmaria)
 const a=acento('f3',t),max=trecho(t,2.25,2.5)*(1-trecho(t,3.52,3.62)),off=trecho(t,3.52,3.62),v=-.12-.85*max+.10*off,p=A.C.d;let alt=0,est=1+.02*sin(t*5)+.025*a;for(const s of[.05,1.36,3.56]){const w=t-s;if(w>-.12&&w<0)est-=.10*sin((w+.12)/.12*PI/2);else if(w>=0&&w<.36){alt+=150*4*(w/.36)*(1-w/.36);est+=.08*cos(w/.36*2*PI)}else if(w>=.36&&w<1)est-=.13*Math.exp(-(w-.36)*9)*cos((w-.36)*22)}
 const tr=max*sin(t*70)*3;cam(c,560+14*t+tr,960,1.0+.03*suave(t/4.5)+.05*max,()=>{A.quarto(c,t+9,{vento:v,forca:max,num:off>.5?'':'18',luz:off>.5?'#c23b4e':'#53d08a',aberto:1-off,px:-60-10*t,arx:470,ary:70});if(max>.02)jato(c,t,750,250,max*1.3);A.cama(c,t,p,{y:1500});
  const q=1-alt/420;c.globalAlpha=.55;tinta(c,elipse(590,1560,235*q,40*q),p.colS);c.globalAlpha=1;
  em(c,590,1560-alt,1.28,()=>G.perita(c,{pal:TARDE,time:t,vento:v,est,t:-.1+.35*sin(t*1.6)*(1-max)+.1*a,abre:pisca(t,[.9,3.5])*(1-.35*max),gx:.5*max,gy:-.5*max,sobr:.5+.5*max-.3*off,folha:-.5*max+.5*off*Math.exp(-(t-3.56)*3),corpo:.03*sin(t*2.6)-.10*max+.03*a,boca:boca('f3',t,{s:.8,max:26,w:23}),e:[2.05+.12*a+.1*sin(t*3)+.2*max,3.0+.2*a+.12*sin(t*3+1)],d:[lerp(lerp(.7,1.9,trecho(t,1.3,1.5)*(1-trecho(t,1.9,2.2))),.35,off)+.15*a+.5*max,lerp(1.3,2.6,trecho(t,1.3,1.5))*(1-off*.8)+.25*a+.2*max]}))});
 A.petalas(c,t,{n:22,sem:51,esc:1.7,forca:max,tp:t<3.55?t:3.55+(t-3.55)*.35});A.rajada(c,t,{y0:250,y1:1750,f:max,n:14})},
frio(c,t){ // de noite, tremendo
 const a=acento('f4',t),tr=sin(t*2*PI*10)*(1+.5*sin(t*6)),v=-.32-.10*sin(t*3),z=1.05+.05*suave(t/2.7)+.24*trecho(t,.9,1.1),vi=mola(t-.95,2.2,.45);
 cam(c,550-10*t,940+30*trecho(t,.9,1.1),z,()=>{A.quarto(c,t+2,{noite:1,vento:v*.7,forca:.25,num:'18',px:-20,arx:480,ary:70});jato(c,t,760,250,.7,1);
  em(c,500+tr*2.6,870,1.5,()=>G.pessoa(c,{quem:'ele',pal:NOITE,frio:1,time:t,vento:v,t:lerp(.05,-.5,vi)+.012*tr,n:.15-.1*a,r:.05-.12*vi+.012*tr+.03*a,abre:pisca(t,[.5,1.9])*.92,gx:-.55*vi,gy:.1,sobr:.7,brava:-.75,boca:(m=>m.h?m:{w:20+1.5*tr,h:9,s:-.35})(boca('f4',t,{s:-.4,max:24})),resp:sin(t*4),corpo:.02*vi+.006*tr,est:.985+.012*a,
   esq:[.42+.02*tr,-1.80,'agarra',{sobre:1}],dir:[.42-.02*tr,-1.68,'agarra',{sobre:1}]}));
  // bafo
  for(let i=0;i<3;i++){const u=((t*.8+i/3)%1);c.globalAlpha=.42*(1-u);tinta(c,curva([[400-u*150,1010-u*60],[370-u*210,975-u*90],[325-u*230,1000-u*80],[345-u*200,1042-u*50]]),'#e6f7ff')}c.globalAlpha=1});
 A.petalas(c,t,{noite:1,n:26,sem:61,esc:1.6,forca:.35});A.rajada(c,t,{y0:300,y1:1800,f:.35,n:6,cor:'#cdeeff'})},
edredom(c,t){ // enrolada, vitoriosa; ele aparece no canto
 const a=acento('f5',t-.25),en=mola(t-.05,2.0,.5),v=-.16-.06*sin(t*2),p=A.C.n,fe=trecho(t,1.75,1.95),esp=mola(t-1.85,1.6,.72),lo=1-trecho(t,1.6,2.1);
 cam(c,560-90*lo,960+30*lo,1.0+.36*lo+.02*t,()=>{A.quarto(c,t+5,{noite:1,vento:v,forca:.2,num:'18',px:60,arx:480,ary:70});
  // ele espia por trás, querendo um pedaço
  em(c,930-90*esp+sin(t*63)*2,1010+(1-esp)*1400,1.15,()=>{c.save();c.rotate(-.16);G.pessoa(c,{quem:'ele',pal:NOITE,frio:1,time:t,vento:v,t:-.65,n:.25,r:-.05,abre:pisca(t,[2.35]),gx:-.8,gy:.35,sobr:.8,brava:-.9,boca:{w:18+sin(t*60)*2,h:8,s:-.5}});c.restore()});
  em(c,450,900+(1-en)*160,1.5,()=>{const r=.03*sin(t*1.8)+.03*a;c.save();c.translate(0,600);c.scale(1+.03*(1-en),1+.012*sin(t*2.6)+.02*a);c.translate(0,-600);
   G.pessoa(c,{quem:'ela',presa:1,pal:NOITE,time:t,vento:v,t:.15+.25*fe,n:.05,r:r-.06*fe,abre:fe>.4?0:pisca(t,[.12,.95]),feliz:fe>.4,gx:.1+.5*fe,gy:.05,sobr:.5,boca:t>1.75?{w:22,h:0,s:1.3}:boca('f5',t-.25,{s:.9,max:23,w:20})});
   const o=sin(t*2)*4;cel(c,curva([[-60,150,1],[-150,150+o],[-262,290],[-300,520],[-330,900],[-330,1300,1],[330,1300,1],[330,900],[300,520],[262,290],[150,150-o],[60,150,1],[20,214],[-20,214]]),{cor:'#f6c25b',sombra:'#b5688d',luz:'#fff2c0',ds:[70,-16],dl:[-16,6],lw:9,dentro:c=>{c.globalAlpha=.8;for(let i=-6;i<8;i++){risco(c,`M${i*110-300} 120L${i*110+300} 1100`,5,'#d98a52');risco(c,`M${i*110+300} 120L${i*110-300} 1100`,5,'#d98a52')}c.globalAlpha=1;tinta(c,curva([[-20,230,1],[-70,480],[-30,900],[-60,1300,1],[30,1300,1],[30,900],[10,480]]),'#b5688d')}});
   cel(c,curva([[-170,176],[-60,140,1],[0,206],[60,140,1],[170,176],[120,246],[0,286],[-120,246]]),{cor:'#ffe0a0',sombra:'#c98aa0',luz:'#fffbe0',ds:[24,-12],lw:8});
   for(const s of[-1,1])cel(c,[-1,0,1].map(i=>elipse(s*46+i*17,300+Math.abs(i)*3,11,17)),{cor:NOITE.pele,sombra:NOITE.peleS,ds:[5,-3],lw:9});c.restore()})});
 A.petalas(c,t,{noite:1,n:22,sem:71,esc:1.6,forca:.15});if(t>2){const q=mola(t-2,3,.35);em(c,250,600,q,()=>{for(const[x,y,s]of[[0,0,1],[60,-50,.6]]){c.save();c.translate(x,y-20*(t-2));c.scale(s,s);tinta(c,curva([[0,34,1],[-40,-6],[-22,-34],[0,-16,1],[22,-34],[40,-6]]),'#ff6f8f');c.restore()}})}}
};
function jato(c,t,x,y,f,n){for(let i=0;i<8;i++){const u=(t*1.5+i*.37)%1.25,xx=x-230+i*62,L=[],M=[],K=9;for(let k=0;k<=K;k++){const s=k/K,q=clamp(u-s*.42),w=(5+i%3*3)*sin(s*PI);const px=xx-q*q*520+16*sin(q*7+i),py=y+q*760;L.push([px-w,py,k==0||k==K]);M.unshift([px+w,py,k==0||k==K])}c.globalAlpha=clamp(f)*.62*clamp((1.25-u)*4);tinta(c,curva([...L,...M.slice(1,-1)]),n?'#cdeeff':'#fbf6ff')}c.globalAlpha=1}
let q,l;function desenha(c,T){let i=CORTE.length-1;while(T<CORTE[i][1]-1e-6)i--;const[n,t0]=CORTE[i];c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;CENA[n](c,T-t0);c.setTransform(1,0,0,1,0,0);
 // acabamento: brilho que vaza, luz quente de cima e canto escuro
 q=q||createCanvas(270,480);const x=q.getContext('2d');x.globalCompositeOperation='copy';x.filter='blur(9px) brightness(.9) contrast(1.35)';x.drawImage(c.canvas,0,0,270,480);x.filter='none';c.imageSmoothingQuality='high';c.globalCompositeOperation='screen';c.globalAlpha=.24;c.drawImage(q,0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='soft-light';const g=c.createLinearGradient(W,0,0,H);const nt=i>=5;g.addColorStop(0,nt?'rgba(150,215,255,.45)':'rgba(255,214,140,.55)');g.addColorStop(1,nt?'rgba(20,10,80,.4)':'rgba(90,20,120,.38)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}
module.exports={prepara,desenha,FIM,CORTE,VOZ};
