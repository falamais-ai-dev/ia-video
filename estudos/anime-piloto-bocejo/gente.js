// Personagens: um único desenho de cada um, só com parâmetros. Por isso nunca mudam entre os cortes.
const B=require('./base');const {sin,cos,PI,lerp,clamp,curva,elipse,caixa,cel,tinta,risco,fita,dir,membro,LINHA,Path2D,FORA}=B;
const TARDE={pele:'#ffd3a4',peleS:'#ee9a83',peleL:'#fff3c8',ele:'#53293f',eleS:'#34183b',eleB:'#8b4658',eleL:'#ffb05e',ela:'#96472f',elaS:'#642a3a',elaB:'#cf7544',elaL:'#ffd483',cinza:'#b5a6b8',cinzaS:'#7b678f',cinzaL:'#ffe3b5',verm:'#ea3a3c',vermS:'#a3244e',vermL:'#ff9b62',mar:'#3a3c74',marS:'#292557',marL:'#e08a6c',jeans:'#4d6096',jeansS:'#353c74',jeansL:'#e0a58c',olhoB:'#fffaf0'};
const NOITE={pele:'#cdc3ee',peleS:'#8d80c9',peleL:'#eafcff',ele:'#33234f',eleS:'#20153c',eleB:'#54488a',eleL:'#8fd6ff',ela:'#643a5c',elaS:'#412449',elaB:'#97608a',elaL:'#a9e2ff',cinza:'#8388bd',cinzaS:'#565794',cinzaL:'#d3f2ff',verm:'#b4336b',vermS:'#74235d',vermL:'#e39bd8',mar:'#2c2d66',marS:'#1d1b48',marL:'#8fc7ff',jeans:'#38437f',jeansS:'#272a5c',jeansL:'#9cc9f5',olhoB:'#e9ecff'};
function olho(c,x,y,s,k,o){ // s=+1 olho do lado direito da tela; k = largura (perspectiva)
 const fem=o.quem=='ela',ab=o.abre,a=(fem?27:25.5)*k,hh=fem?31:22,top=lerp(17,-hh,ab),p=o.pal;c.save();c.translate(x,y);
 if(o.aperta){const e=o.aperta;risco(c,`M${-a} ${2-s*-3}Q0 ${8} ${a} ${2-s*3}`,8);risco(c,`M${-s*a*.9} 10l${-s*7} 6M${s*a} -4l${s*10} ${-6}M${s*a} 4l${s*12} 3`,4);if(o.lagrima)tinta(c,curva([[s*(a+4),6,1],[s*(a+11),19],[s*(a+4),26],[s*(a-3),19]]),'#dff6ff');c.restore();return}
 if(ab<.18){risco(c,`M${-a} 4Q0 ${o.feliz?-20:22} ${a} 4`,8);if(fem)risco(c,`M${s*a} 4l${s*9} ${o.feliz?6:-5}`,6);c.restore();return}
 const br=curva([[-s*a,8,1],[-s*a*.72,top*.62],[0,top],[s*a*.8,top*.6],[s*a*1.04,0,1],[s*a*.62,20-(o.semi||0)*13],[0,25-(o.semi||0)*17],[-s*a*.6,20-(o.semi||0)*13]]);
 tinta(c,br,p.olhoB);c.save();c.clip(new Path2D(br));
 const ix=o.gx*10*k,iy=o.gy*9-1,rx=(fem?18.5:16.5)*k,ry=fem?26:20;let g=c.createLinearGradient(0,iy-ry,0,iy+ry);o.iris.forEach((q,i)=>g.addColorStop(i/(o.iris.length-1),q));c.fillStyle=g;c.fill(new Path2D(elipse(ix,iy,rx,ry)));risco(c,elipse(ix,iy,rx,ry),4);
 tinta(c,elipse(ix,iy+1,rx*.42,ry*.42),'#1d0d2b');c.globalAlpha=.75;tinta(c,elipse(ix,iy+ry*.68,rx*.6,ry*.17),o.brilho);c.globalAlpha=.35;tinta(c,caixa(-60,top-12,120,17),'#7a4a86');c.globalAlpha=1;
 tinta(c,elipse(ix-rx*.36,iy-ry*.42,rx*.36,ry*.3),'#fff');tinta(c,elipse(ix+rx*.42,iy+ry*.36,rx*.18,ry*.15),'#fff');c.restore();
 const e=fem?10:8; // cílio grosso com ponta
 tinta(c,curva([[-s*a*1.02,10,1],[-s*a*.72,top*.62-e*.5],[0,top-e],[s*a*.85,top*.66-e*.6],[s*(a*1.12+(fem?9:4)),fem?-13:-6,1],[s*a*1.06,4,1],[s*a*.76,top*.52+1],[0,top+2],[-s*a*.68,top*.55+1]]),LINHA);
 if(fem){tinta(c,`M${s*a*.55} ${top*.85-5}l${s*13} -13l${s*2} 18Z`,LINHA);tinta(c,`M${s*a*.95} ${top*.4}l${s*16} -7l${s*-6} 14Z`,LINHA)}
 risco(c,`M${s*a*.95} ${9-(o.semi||0)*6}Q${s*a*.55} ${25-(o.semi||0)*17} ${-s*a*.1} ${26-(o.semi||0)*17}`,3);if(o.susto)tinta(c,elipse(0,0,.1,.1),LINHA);risco(c,`M${-s*a*.6} ${top-9-e}Q${s*a*.15} ${top-17-e} ${s*a*.95} ${top*.7-8-e}`,2.5,p.peleS);c.restore()}
function boca(c,x,y,m,p){let {w,h,s}=m,q=m.tor||0;c.save();c.translate(x,y);
 if(m.bocejo){const b=m.bocejo,ww=lerp(12,31,b),hh=lerp(4,58,b),d=curva([[-ww*.8,-6*b],[0,-13*b],[ww*.8,-6*b],[ww,hh*.45],[ww*.62,hh*.92],[0,hh],[-ww*.62,hh*.92],[-ww,hh*.45]]);risco(c,d,6.5);tinta(c,d,'#4f1030');c.save();c.clip(new Path2D(d));tinta(c,elipse(0,hh*.98,ww*.86,hh*.36),'#e8606e');tinta(c,elipse(0,hh*.92,ww*.6,hh*.2),'#ff8f92');tinta(c,curva([[-ww*.8,-14,1],[ww*.8,-14,1],[ww*.6,-1],[0,2],[-ww*.6,-1]]),'#fff8ee');tinta(c,curva([[-5,2,1],[5,2,1],[3,hh*.24],[0,hh*.3],[-3,hh*.24]]),'#a83352');c.restore();for(const e of[-1,1])risco(c,`M${e*(ww+11)} ${hh*.05}q${e*7} ${hh*.3} ${e*1} ${hh*.62}`,3.5,p.peleS);c.restore();return}
 if(m.dentes){const d=curva([[-w,-s*8-q*3,1],[0,s*3-2],[w,-s*8+q*3,1],[w*.8,h*.7],[0,h+s*4],[-w*.8,h*.7]]);risco(c,d,6);tinta(c,d,'#fff8ee');risco(c,`M${-w*.86} ${h*.36}Q0 ${h*.55+s*3} ${w*.86} ${h*.36}`,2.5,'#c9a3b8');c.restore();return}
 if(h<3){risco(c,m.onda?`M${-w} 0Q${-w*.6} -7 ${-w*.3} 0T${w*.3} 0T${w} 0`:`M${-w} ${-s*7-q*6}Q${q*4} ${s*9} ${w} ${-s*7+q*6}`,5);if(s>.3)risco(c,`M${w-2} ${-s*7-4+q*6}l5 4`,4);c.globalAlpha=.55;risco(c,`M${-w*.35} ${15+s*3}q${w*.35} 4 ${w*.7} 0`,4,p.peleS);c.globalAlpha=1;c.restore();return}
 const d=curva([[-w,-s*6-q*5,1],[-w*.4,-s*1-2],[w*.4,-s*1-2],[w,-s*6+q*5,1],[w*.72,h*.62],[0,h],[-w*.72,h*.62]]);risco(c,d,6);tinta(c,d,'#6d1838');c.save();c.clip(new Path2D(d));tinta(c,elipse(0,h*1.02,w*.7,h*.42),'#f2707a');if(h>9&&w>15)tinta(c,caixa(-w,-14,2*w,14+Math.min(8,h*.28)),'#fff8ee');c.restore();c.globalAlpha=.6;risco(c,`M${-w*.4} ${h+9}q${w*.4} 5 ${w*.8} 0`,4,p.peleS);c.globalAlpha=1;c.restore()}
/* cabeça: t = virar (-1..1), n = subir/baixar, r = inclinar */
function cabeca(c,o){if(o.vista=='costas')return deCostas(c,o);if(o.vista=='perfil')return dePerfil(c,o);const p=o.pal,t=o.t,n=o.n||0,ele=o.quem=='ele',v=o.vento,T=o.time;
 const tx=t*30,ny=n*16,bg=t*15;
 const bq=(o.boca.bocejo||0)*24+Math.min(9,(o.boca.h||0)*.3),q=ele?[96,90,64,60,108,140]:[98,86,60,50,101,125],rosto=curva([[-100+t*10,-50],[-q[0]+t*8,18],[-q[1]+t*8,q[2]],[-q[3]+t*14,q[4]+bq*.6],[t*24-(ele?14:5),q[5]+n*3+bq],[t*24+(ele?16:7),q[5]+n*3+bq],[q[3]+t*14,q[4]+bq*.6],[q[1]+t*8,q[2]],[q[0]+t*8,18],[100+t*10,-50],[60,-125],[-60,-125]]);
 // orelhas
 if(ele)for(const s of[-1,1]){const k=1-s*t*1.1;if(k>.45)cel(c,elipse(s*101-t*6,28-ny*.5,15*k,25),{cor:p.pele,sombra:p.peleS,ds:[8,-3]})}
 cel(c,rosto,{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[20,-8],dl:[-7,2],dentro:c=>{ // sombra da franja
   c.save();c.translate(4,17);tinta(c,franja(o),p.peleS);c.restore();
   if(o.meiaLuz){const l=o.meiaLuz,k=x=>l<0?x:-x;const M=[[-160,-140,1],[4,-140,1],[2,-30],[-4,10],[-12,34],[-6,62,1],[-22,70],[-34,48],[-62,40],[-66,58],[-40,84],[-16,92],[-10,118],[-4,150,1],[-160,150,1]].map(([x,y,z])=>[k(x)+tx*1.2,y+ny*.8,z]);c.globalAlpha=.92;tinta(c,curva(M),p.peleS);c.globalAlpha=1}
   c.globalAlpha=.5;tinta(c,elipse(t*26,142,44,13),p.peleS);c.globalAlpha=.7;tinta(c,elipse(tx*1.3+7,46+ny,4,9,.2),p.peleL);c.globalAlpha=1}});
 const kx=s=>1-Math.max(0,s*t)*.24,ex=s=>s*48*(1-Math.max(0,s*t)*.12)+tx;
 c.globalAlpha=.42;for(const s of[-1,1])tinta(c,elipse(s*62*(1-Math.max(0,s*t)*.2)+tx,66+ny,21*kx(s),10),'#f0607a');c.globalAlpha=1;
 if(o.frio){c.globalAlpha=.55;tinta(c,elipse(tx*1.35,62+ny,16,9),'#f0607a');c.globalAlpha=1}
 for(const s of[-1,1])olho(c,ex(s),22+ny,s,kx(s),o);
 risco(c,`M${tx*1.4+t*6} ${(ele?54:50)+ny}l${t>=0?6:-6} 11l${t>=0?-8:8} 2`,4,p.peleS=='#ee9a83'?'#b8565f':'#5f4f9f');
 boca(c,tx*1.15,(ele?92:86)+ny*.7,o.boca,p);
 const sb=o.sobra||[0,0],sob=al=>{c.globalAlpha=al;for(const s of[-1,1]){const x=ex(s),k=kx(s),y=-26+ny-((o.sobr||0)+sb[s<0?0:1])*9,i=(o.brava||0)*9,q=ele?9:6;tinta(c,curva([[x-s*26*k,y+i+3,1],[x,y-8],[x+s*30*k,y-i+4,1],[x,y-8+q]]),LINHA)}c.globalAlpha=1};
 sob(1);cabelo(c,o);sob(.35)}
function pontas(P,o,dx){const v=o.vento,T=o.time;return P.map(([x,y,k],i)=>{if(!k)return[x+dx,y];const g=Math.abs(v);return[x+dx+v*17+sin(T*9+i*1.3)*(2+g*7),y-g*4+cos(T*8+i*1.9)*(1+g*3),1]})}
function deCostas(c,o){const p=o.pal,ele=o.quem=='ele';if(ele)for(const s of[-1,1])cel(c,elipse(s*102,26,13,24),{cor:p.pele,sombra:p.peleS,ds:[8,-3]});
 cel(c,curva([[-98,-40],[-94,40],[-60,104],[60,104],[94,40],[98,-40]]),{cor:ele?p.pele:p.elaS,sombra:p.peleS,luz:p.peleL,ds:[40,0]});
 if(ele)cel(c,curva(pontas([[-104,44,1],[-113,-6],[-128,0,1],[-121,-54],[-110,-98],[-128,-110,1],[-92,-140],[-56,-160],[-52,-184,1],[-16,-171],[34,-172],[70,-188,1],[78,-158],[100,-130],[129,-126,1],[117,-90],[119,-48],[134,-22,1],[112,-4],[104,44,1],[86,56],[66,96,1],[34,74],[4,110,1],[-26,74],[-60,100,1],[-82,56]],o,0)),{cor:p.ele,sombra:p.eleS,luz:p.eleL,ds:[34,-6],dl:[-9,4],dentro:c=>{tinta(c,curva([[-60,-104,1],[-10,-132],[50,-122],[84,-80,1],[50,-98,1],[34,-72,1],[8,-104,1],[-14,-76,1],[-34,-100,1]]),p.eleB);for(const[x,y]of[[-60,-10],[-20,10],[26,0],[66,-16]])tinta(c,curva([[x-12,y-50,1],[x+4,y],[x+6,y+56,1],[x-10,y+10]]),p.eleS)}});
 else{const g=[];for(let i=0;i<9;i++){const u=i/8*2-1;g.push(fita(u*90,-40-40*(1-u*u),PI/2-u*.03,500+50*(1-u*u),32,18,o.vento*.7,o.time,i*.8))}cel(c,g,{cor:p.ela,lw:12,sombra:null});g.forEach((d,i)=>{if(i%2)tinta(c,d,p.elaS)});for(let i=1;i<8;i+=3)risco(c,g[i],3,p.elaB);cel(c,curva([[-106,40,1],[-119,-20],[-113,-90],[-74,-142],[0,-162],[74,-142],[113,-90],[119,-20],[106,40,1],[60,20],[0,30],[-60,20]]),{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[30,-4],dl:[-10,5],lw:0,dentro:c=>tinta(c,curva([[-84,-70,1],[-40,-108],[30,-112],[90,-70,1],[60,-78,1],[40,-54,1],[14,-84,1],[-10,-58,1],[-36,-82,1],[-60,-54,1]]),p.elaB)});risco(c,'M-110 20Q-122 -30 -113 -90Q-90 -160 0 -162Q90 -160 113 -90Q122 -30 110 20',6)}}
function dePerfil(c,o){const p=o.pal,ele=o.quem=='ele',m=o.boca,q=Math.min(26,m.h||0)*.55,n=(o.n||0),lab=m.h>3?1:0;c.save();c.scale(o.lado||1,1);c.rotate(n*.32);
 const F=ele?[[62,-120],[90,-66],[93,-24],[84,6],[96,30],[118,50,1],[95,63],[101,77,1],[90,84,1],[97,95+q],[86,106+q],[93,128+q],[72,146+q],[20,128+q*.6],[-34,86],[-50,20],[-60,-60]]:[[60,-118],[88,-70],[91,-28],[80,6],[92,30],[110,46,1],[90,60],[97,73,1],[86,80,1],[93,90+q],[82,100+q],[86,116+q],[66,130+q],[16,112+q*.6],[-34,74],[-50,20],[-60,-60]];
 cel(c,curva(F),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[34,-10],dl:o.lado<0?[8,3]:[-8,3],dentro:c=>{tinta(c,curva([[-60,-120,1],[100,-120,1],[92,-22],[70,-26,1],[56,0,1],[40,-30],[18,4,1],[0,-20],[-20,40,1],[-70,40,1]]),p.peleS);if(lab)tinta(c,curva([[104,79,1],[58,82,1],[70,92+q*.8],[104,94+q,1]]),'#6d1838')}});
 c.globalAlpha=.42;tinta(c,elipse(46,64,22,10),'#f0607a');c.globalAlpha=1;
 if(!lab)risco(c,`M92 85Q74 ${86-m.s*3} 62 ${84-m.s*9}`,5);
 // olho de lado
 const ab=o.abre,yy=20;c.save();c.translate(66,yy);if(ab<.18)risco(c,'M-26 6Q-4 16 16 6',8);else{const h=(ele?20:28)*ab,br=curva([[-24,4,1],[-10,-h*.8],[12,-h],[17,0],[10,20],[-12,17]]);tinta(c,br,p.olhoB);c.save();c.clip(new Path2D(br));const g=c.createLinearGradient(0,-24,0,22);o.iris.forEach((k,i)=>g.addColorStop(i/3,k));const ix=6+o.gx*4;tinta(c,elipse(ix,o.gy*7,10,ele?20:25),g);risco(c,elipse(ix,o.gy*7,10,ele?20:25),4);tinta(c,elipse(ix+2,o.gy*7,4.5,10),'#1d0d2b');tinta(c,elipse(ix-2,-9+o.gy*7,4.5,7),'#fff');c.restore();tinta(c,curva([[-32,6,1],[-12,-h*.8-7],[12,-h-7],[22,-h*.7,1],[14,-h+3],[-10,-h*.8+3]]),LINHA);if(!ele){tinta(c,`M-22 ${-h*.4}l-18 -6l10 14Z`,LINHA);tinta(c,`M14 ${-h}l12 -9l-3 14Z`,LINHA)}risco(c,'M-14 20Q0 24 10 21',3)}c.restore();
 const sy=-24-(o.sobr||0)*9,br2=(o.brava||0)*8;tinta(c,curva([[36,sy+4-br2*.3,1],[62,sy-8],[88,sy+2+br2,1],[62,sy]]),LINHA);
 if(ele){cel(c,elipse(-26,34,17,26,-.15),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[8,-3]});risco(c,'M-20 24q-14 6 -6 20',4,p.peleS);
  cel(c,curva(pontas([[112,-6,1],[102,-60],[92,-104],[104,-134,1],[60,-152],[10,-168],[-14,-190,1],[-46,-162],[-88,-134],[-116,-134,1],[-112,-96],[-120,-50],[-140,-26,1],[-118,-6],[-112,30],[-118,56,1],[-88,62],[-66,92,1],[-50,50],[-44,14],[-34,-6],[-14,42,1],[-4,-22],[16,-40],[40,8,1],[50,-40],[84,2,1],[86,-40]],o,0)),{cor:p.ele,sombra:p.eleS,luz:p.eleL,ds:[30,-14],dl:[-8,5],dentro:c=>{tinta(c,curva([[-70,-104,1],[-20,-134],[40,-126],[70,-94,1],[40,-104,1],[22,-78,1],[0,-108,1],[-24,-80,1],[-44,-104,1]]),p.eleB);for(const[x,y]of[[-70,-20],[-30,-40],[14,-50]])tinta(c,curva([[x-10,y-40,1],[x+4,y],[x,y+44,1],[x-12,y+6]]),p.eleS)}})}
 else{cel(c,[fita(-10,-20,PI/2+.04,330,24,12,(o.vento||0)*(o.lado||1)*.6,o.time,1),fita(-40,-20,PI/2+.05,390,30,15,(o.vento||0)*(o.lado||1)*.6,o.time,2)],{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[14,0],dl:[-6,2]});
  cel(c,curva(pontas([[94,-4,1],[98,-60],[78,-118],[26,-154],[-40,-154],[-96,-112],[-116,-40],[-108,50,1],[-60,40],[8,36,1],[14,-14],[34,2,1],[44,-20],[60,0,1],[70,-20]],o,0)),{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[26,-14],dl:[-9,5],dentro:c=>tinta(c,curva([[-84,-60,1],[-50,-106],[10,-118],[70,-84,1],[46,-92,1],[28,-66,1],[2,-94,1],[-20,-64,1],[-44,-90,1],[-62,-54,1]]),p.elaB)})}
 c.restore()}
function franja(o){const dx=o.t*18;return curva(o.quem=='ele'?
 pontas([[-101,-70],[-101,28,1],[-86,-30],[-66,20,1],[-46,-46],[-28,12,1],[-6,-54],[20,18,1],[32,-52],[60,12,1],[64,-40],[92,20,1],[101,-70],[0,-140]],o,dx):
 pontas([[-104,-60],[-100,14,1],[-84,-12],[-72,2,1],[-60,-18],[-46,-2,1],[-34,-22],[-18,0,1],[-6,-22],[10,-3,1],[20,-22],[36,0,1],[46,-18],[62,1,1],[70,-15],[98,16,1],[104,-60],[0,-150]],o,dx))}
function cabelo(c,o){const p=o.pal,t=o.t;
 if(o.quem=='ele'){const fora=pontas([[-101,40,1],[-111,-6],[-127,2,1],[-121,-54],[-110,-98],[-128,-110,1],[-92,-140],[-56,-160],[-52,-184,1],[-16,-171],[34,-172],[70,-188,1],[78,-158],[100,-130],[129,-126,1],[117,-90],[119,-48],[134,-26,1],[111,-4],[101,40,1]],o,-t*5);
  const dn=pontas([[90,-34],[92,20,1],[64,-40],[60,12,1],[32,-52],[20,18,1],[-6,-54],[-28,12,1],[-46,-46],[-66,20,1],[-86,-30]],o,t*18);
  cel(c,curva([...fora,...dn]),{cor:p.ele,sombra:p.eleS,luz:p.eleL,ds:[30,-4],dl:[-6,3],dentro:c=>{const x=t*16;tinta(c,curva([[-70+x,-92,1],[-40+x,-122],[10+x,-128],[56+x,-112],[84+x,-82,1],[64+x,-92,1],[58+x,-74,1],[40+x,-100,1],[26+x,-82,1],[4+x,-106,1],[-14+x,-84,1],[-32+x,-104,1],[-48+x,-80,1]]),p.eleB)}});
  for(const[a,b,w]of[[-72,-66,17],[-10,-76,20],[60,-64,17]])tinta(c,curva([[a+t*18-w,b-54,1],[a+t*18+2,b-20],[a+t*18+4,b+34,1],[a+t*18-w*.9,b-8]]),p.eleS);
  for(const [a,b] of[[-22,-90],[16,-94],[50,-86],[-54,-88]])risco(c,`M${a+t*18} -46Q${a+t*16+4} -70 ${a*.7+t*12} ${b-12}`,3,p.eleS)}
 else{const lat=s=>[fita(s*101-t*4,-40,PI/2+s*.02,330,21,13,o.vento*.55,o.time,s*2),fita(s*88-t*2,-30,PI/2-s*.03,215,13,8,o.vento*.65,o.time,s+4)];
  for(const s of[-1,1])if(!o.presa)cel(c,lat(s),{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[13,0],dl:[-5,2]});
  const fora=[[-109,30,1],[-119,-20],[-113,-90],[-74,-142],[0,-162],[74,-142],[113,-90],[119,-20],[109,30,1]].map(([x,y,k])=>[x-t*5,y,k]);
  const dn=pontas([[98,16,1],[70,-15],[62,1,1],[46,-18],[36,0,1],[20,-22],[10,-3,1],[-6,-22],[-18,0,1],[-34,-22],[-46,-2,1],[-60,-18],[-72,2,1],[-84,-12],[-100,14,1]],o,t*18);
  cel(c,curva([...fora,...dn]),{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[26,-4],dl:[-9,5],dentro:c=>{const x=t*16;tinta(c,curva([[-88+x,-78,1],[-60+x,-106],[0+x,-118],[60+x,-106],[92+x,-74,1],[74+x,-82,1],[60+x,-66,1],[44+x,-90,1],[24+x,-74,1],[6+x,-96,1],[-16+x,-74,1],[-36+x,-92,1],[-56+x,-66,1],[-70+x,-84,1]]),p.elaB)}});
  for(const[a,w]of[[-74,10],[-32,12],[8,12],[44,11]])tinta(c,curva([[a*.7+t*14,-120,1],[a+t*18-w,-70],[a+t*18-2,-12,1],[a+t*18+w*.4,-66]]),p.elaS);
  for(const a of[-62,-18,22,58])risco(c,`M${a+t*18} -22Q${a+t*16} -70 ${a*.55+t*10} -126`,3,p.elaS)}}
function cabeloTras(c,o){const p=o.pal,g=[];for(let i=0;i<8;i++){const u=i/7*2-1;g.push(fita(u*88-o.t*8,-30-30*(1-u*u),PI/2+u*-.06,o.presa?220:430+40*(1-u*u),34,20,o.vento*.8,o.time,i*.8))}cel(c,g,{cor:p.elaS,lw:12});for(let i=1;i<7;i+=2)risco(c,g[i],2.5,p.ela)}
/* mão no pulso; dedos para -y */
function mao(c,q,a,tipo,p,esp=1,extra){c.save();c.translate(q[0],q[1]);c.rotate(a);c.scale(esp*1.02,1.02);
 const D=L=>L.map(([x1,y1,x2,y2,x3,y3,w])=>[`M${x1} ${y1}Q${x2} ${y2} ${x3} ${y3}`,w]);
 const palma=curva([[-20,16,1],[-27,-14],[-28,-46],[-14,-62],[14,-62],[27,-48],[25,-16],[20,16,1]]);
 // junto: tudo com um contorno só; depois as divisões finas
 const junto=(L,div=[],pal=true)=>{const d=D(L);d.forEach(([m,w])=>risco(c,m,w+10));if(pal)risco(c,palma,10);if(pal)tinta(c,palma,p.pele);d.forEach(([m,w])=>risco(c,m,w,p.pele));if(pal){c.save();c.clip(new Path2D(palma));c.save();c.translate(13,-3);c.fillStyle=p.peleS;c.fill(new Path2D(FORA+palma),'evenodd');c.restore();c.restore();const f=D(L)[0];}div.forEach(m=>risco(c,m,3.5));L.forEach(([x1,y1,x2,y2,x3,y3,w])=>{if(Math.hypot(x3-x1,y3-y1)>40)risco(c,`M${x1+w*.27} ${y1+(y3-y1)*.25}Q${x2+w*.27} ${y2} ${x3+w*.24} ${y3}`,3.2,p.peleL)})};
 const solo=L=>{for(const[m,w]of D(L)){risco(c,m,w+9);risco(c,m,w,p.pele)}};
 if(tipo=='aponta'||tipo=='punho'){junto([...(tipo=='aponta'?[[-18,-50,-20,-86,-18,-112,17]]:[]),[-17,-52,-17,-56,-16,-58,18],[0,-56,0,-60,1,-62,18],[16,-52,17,-56,17,-56,17]],['M-8 -70Q-9 -54 -7 -40','M9 -70Q8 -54 9 -40','M-22 -40Q-8 -34 24 -38']);solo([[-24,-18,-22,-34,4,-30,16]])}
 else if(tipo=='aberta'){junto([[-19,-48,-25,-76,-29,-99,15],[-6,-54,-8,-88,-9,-115,16],[8,-54,11,-86,14,-111,15],[20,-46,27,-70,32,-90,13],[-20,-12,-38,-24,-47,-46,16]],['M-13 -62l0 -8','M1 -64l0 -8','M14 -60l2 -8']);risco(c,'M-14 -6Q-4 -22 -16 -38',3,p.peleS);risco(c,'M-10 -44Q6 -48 18 -40',3,p.peleS)}
 else if(tipo=='solta'){junto([[-17,-46,-24,-72,-16,-94,15],[-5,-52,-9,-82,-2,-104,16],[8,-52,8,-80,10,-100,15],[19,-44,21,-64,19,-82,13]],['M-11 -60Q-14 -76 -9 -90','M2 -62Q0 -80 5 -94','M14 -58Q15 -70 15 -80']);solo([[-23,-12,-31,-34,-20,-58,15]]);tinta(c,elipse(-18,-10,9,12),p.pele)}
 else if(tipo=='controle'){junto([]);cel(c,caixa(-19,-150,38,140,12),{cor:'#fff6e8',sombra:'#c9a9c4',luz:'#ffffff',ds:[10,0],lw:6});cel(c,caixa(-12,-140,24,28,4),{cor:'#8fe3d6',lw:3});solo([[25,-50,8,-54,-8,-50,15],[27,-35,10,-37,-9,-34,15],[25,-20,10,-22,-6,-19,14]]);solo([[-24,-16,-30,-44,-12,-66,16]])}
 else if(tipo=='agarra'){junto([[-17,-22,-20,-44,-18,-60,16],[-2,-24,-3,-50,-2,-66,16],[13,-22,14,-48,13,-62,15],[25,-16,27,-36,26,-50,13]],['M-10 -30L-10 -56','M6 -30L6 -58','M20 -26L20 -48'],false);tinta(c,caixa(-25,-30,54,20,8),p.pele)}
 // pulso contínuo
 tinta(c,curva([[-19,26,1],[-19.5,4],[-22,-14,1],[20,-14,1],[18.5,4],[18,26,1]]),p.pele);tinta(c,curva([[-19,26,1],[-19.5,4],[-23,-14,1],[-10,-14,1],[-9,26,1]]),p.peleS);c.restore()}
/* braço: ombro, ângulo do braço, ângulo do antebraço (0 = para baixo, + = para fora/cima no lado s) */
function braco(c,o,s,A,Bz,tipo,extra={}){const p=o.pal,ele=o.quem=='ele',L=ele?200:172,F=ele?185:165,k=ele?1:.82;const om=[extra.ox??s*(ele?146:112),ele?252:242],g=a=>PI/2-s*a,cv=dir(om,g(A),L),pu=dir(cv,g(Bz),F);
 const op={cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[15,-5],dl:[-7,2]};
 if(extra.frente){const h=[lerp(cv[0],pu[0],.5),lerp(cv[1],pu[1],.5)];cel(c,membro(cv,h,pu,35*k,31*k,23*k),op);const u=dir(cv,g(A)+PI,62),e=g(A);tinta(c,curva([[cv[0]-sin(e)*31,cv[1]+cos(e)*31],[cv[0]+cos(e)*24,cv[1]+sin(e)*24],[cv[0]+sin(e)*31,cv[1]-cos(e)*31],[u[0]+sin(e)*33,u[1]-cos(e)*33,1],[u[0]-sin(e)*33,u[1]+cos(e)*33,1]]),p.pele)}
 else cel(c,membro(om,cv,pu,42*k,36*k,23*k),op);
 if(tipo)mao(c,pu,g(Bz)+PI/2+(extra.mao||0),tipo,p,extra.esp||(ele?1:.88));
 const fim=dir(om,g(A),L*(ele?.62:.55)),bal=(o.vento||0)*6,N=(q,r)=>[q[0]-sin(g(A))*r,q[1]+cos(g(A))*r];if(extra.frente)return;const cor=ele?['cinza','cinzaS','cinzaL']:['mar','marS','marL'];
 cel(c,curva([N(om,-46*k),N(om,46*k),[...N(fim,55*k+bal),1],[...N(fim,-55*k+bal*.5),1]]),{cor:p[cor[0]],sombra:p[cor[1]],luz:p[cor[2]],ds:[18,-6],dl:[-7,2]});return{cv,pu}}
function pernas(c,o){const p=o.pal,el=o.quem=='ele',q=el?1:.88,pz=o.peso??.6,Lp=o.pernas||(pz>0?[[.20,.08],[.0,-.02]]:[[.0,-.02],[.20,.08]]),op={cor:p.jeans,sombra:p.jeansS,luz:p.jeansL,ds:[24,-6],dl:[-8,2]};
 for(const s of[-1,1]){const[a,b]=Lp[s<0?0:1],h=[s*72*q,700],j=dir(h,PI/2-s*a,300),t=dir(j,PI/2-s*b,300);
  const vx=o.pe??s*.5;cel(c,curva([[t[0]-34,t[1]-22],[t[0]+34,t[1]-22],[t[0]+38+vx*30,t[1]+20],[t[0]+46+vx*34,t[1]+58,1],[t[0]-46+vx*34,t[1]+58,1],[t[0]-38+vx*14,t[1]+20]]),{cor:el?'#f4efe6':'#f3d9e0',sombra:p.cinzaS,luz:'#fff',ds:[12,-6],lw:7});tinta(c,caixa(t[0]-44+vx*34,t[1]+48,88,10,4),el?p.mar:p.verm);
  cel(c,membro(h,j,t,72*q,52*q,41*q),op);risco(c,`M${j[0]-26} ${j[1]-8}q26 14 50 2`,4,p.jeansS)}
 cel(c,curva([[-138*q,600,1],[-146*q,740],[-20,790,1],[20,790,1],[146*q,740],[138*q,600,1]]),{...op,lw:0});risco(c,'M0 700L0 792',5)}
function tronco(c,o){const p=o.pal,ele=o.quem=='ele',v=o.vento*7,T=o.time,r=(o.resp||0)*4,on=i=>sin(T*8+i)*Math.abs(o.vento)*6;
 cel(c,curva(ele?[[-52,70,1],[-51,176],[-92,206],[-60,262,1],[60,262,1],[92,206],[51,176],[52,70,1]]:[[-34,70,1],[-33,172],[-72,202],[-46,250,1],[46,250,1],[72,202],[33,172],[34,70,1]]),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[16,40],dl:[-6,0],dentro:c=>tinta(c,curva([[-80,60,1],[-60,150],[0,178],[60,150],[80,60,1]]),p.peleS)});
 if(ele){pernas(c,o);
  cel(c,curva([[-66,190,1],[-138,210-r],[-172,246],[-154+v*.3,390],[-150+v+on(0),600],[-158+v*2+on(1),668,1],[0+v*2+on(2),682],[158+v*2+on(3),668,1],[146+v+on(1),600],[152+v*.3,390],[172,246],[138,210-r],[66,190,1],[0,226]]),{cor:p.cinza,sombra:p.cinzaS,luz:p.cinzaL,ds:[46,-10],dl:[-11,3],dentro:c=>{tinta(c,curva([[70,430,1],[20,470],[-60+v,560,1],[10,500]]),p.cinzaS);tinta(c,curva([[-20,640,1],[60,600],[120+v,520,1],[80,610]]),p.cinzaS)}});risco(c,'M-66 190Q0 262 66 190',5);risco(c,'M-74 194Q0 280 74 194',3,p.cinzaS)}
 else{pernas(c,o);
  cel(c,curva([[-54,188,1],[-100,206-r],[-132,240],[-120,370],[-112+v*.4,480],[-134+v+on(0),610],[-140+v*2+on(1),680,1],[0+v*2+on(2),694],[140+v*2+on(3),680,1],[134+v+on(1),610],[112+v*.4,480],[122,370],[132,240],[100,206-r],[54,188,1],[0,222]]),{cor:p.verm,sombra:p.vermS,luz:p.vermL,ds:[40,-10],dl:[-10,3],dentro:c=>{tinta(c,curva([[-160,180,1],[-52,186,1],[-84,300],[-124,400,1],[-170,300,1]]),p.mar);tinta(c,curva([[160,180,1],[52,186,1],[84,300],[124,400,1],[170,300,1]]),p.mar);tinta(c,curva([[80,480,1],[20,510],[-50+v,590,1],[10,540]]),p.vermS)}});risco(c,'M-54 188Q0 256 54 188',9,p.mar);risco(c,'M-58 188Q0 266 58 188',4)}}
const OLHOS={ele:{iris:['#142a6e','#1e63c4','#46b8ee','#c4f6f0'],brilho:'#e6fff8'},ela:{iris:['#4a1a3c','#8a3a2a','#dd7a2c','#ffd76a'],brilho:'#fff2ae'}};
function corpoPerfil(c,o){const p=o.pal,el=o.quem=='ele',l=o.lado||1,q=el?1:.84,v=o.vento*7,m=P=>curva(P.map(([x,y,k])=>[x*l*q,y,k])),lg=o.longe||[.25,.55,'solta'],pt=o.perto||[-.08,.35,'solta'];
 const O=[o.dir,o.esq];braco(c,o,l,lg[0],lg[1],lg[2],{...lg[3],ox:28*l*q});
 const op={cor:p.jeans,sombra:p.jeansS,luz:p.jeansL,ds:[26,-6],dl:[-8,2]};const Lp=o.pernas||[[.10,.0],[-.06,-.14]];
 for(const k of[0,1]){const[a,b]=Lp[k],h=[(k?-8:14)*l,700],j=dir(h,PI/2-l*a,300),t=dir(j,PI/2-l*b,300);cel(c,curva([[t[0]-34*l,t[1]-24],[t[0]+30*l,t[1]-24],[t[0]+50*l,t[1]+12],[t[0]+98*l,t[1]+34],[t[0]+104*l,t[1]+58,1],[t[0]-42*l,t[1]+58,1]]),{cor:el?'#f4efe6':'#f3d9e0',sombra:p.cinzaS,luz:'#fff',ds:[12,-6]});tinta(c,caixa(Math.min(t[0]-42*l,t[0]+104*l),t[1]+48,146,10,4),el?p.mar:p.verm);cel(c,membro(h,j,t,76*q,54*q,40*q),op)}
 cel(c,m([[-52,60,1],[-58,170],[-70,230],[30,262,1],[44,190],[40,140],[52,96,1]]),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[14,40]});
 cel(c,m([[40,194,1],[74,250],[90,330],[82,470],[84+v*l,600],[92+v*2*l,672,1],[v*2*l,684],[-86+v*2*l,670,1],[-78+v*l,560],[-74,440],[-100,330],[-94,250],[-62,190,1],[-12,214]]),{cor:el?p.cinza:p.verm,sombra:el?p.cinzaS:p.vermS,luz:el?p.cinzaL:p.vermL,ds:[38,-10],dl:[-10,3],dentro:c=>{if(!el)tinta(c,m([[44,180,1],[52,280],[10,400,1],[-60,300],[-70,180,1]]),p.mar);tinta(c,m([[40,470,1],[0,500],[-60,580,1],[-10,524]]),el?p.cinzaS:p.vermS)}});
 risco(c,m([[-62,190],[-12,214],[40,194]]).replace(/Z$/,''),el?5:9,el?LINHA:p.mar);
 braco(c,o,l,pt[0],pt[1],pt[2],{...pt[3],ox:-16*l*q})}
/* pessoa inteira; braços: [A,B,tipo,extra] esq/dir; ordem 'frente' = braço por cima do cabelo */
function pessoa(c,o){Object.assign(o,OLHOS[o.quem]);c.save();const ang=o.corpo||0;c.translate(0,900);c.rotate(ang);c.scale(1/Math.sqrt(o.est||1),o.est||1);c.translate(0,-900);
 const cb=()=>{c.save();c.translate(0,140);c.rotate(o.r||0);c.translate(0,-140)};
 if(o.quem=='ela'&&o.vista!='costas'){cb();c.scale(o.vista=='perfil'?.62*(o.lado||1):1,1);if(o.vista=='perfil')c.translate(-70,0);cabeloTras(c,o);c.restore()}
 const pz=o.peso??.6;c.save();c.translate(0,640);c.rotate(-.035*pz);c.translate(0,-640);if(o.tras)o.tras(c);const el=o.quem=='ele',fr=[];if(o.vista!='perfil')for(const[s,b]of[[-1,o.esq],[1,o.dir]])if(b){if(b[3]?.sobre)fr.push([s,b]);braco(c,o,s,b[0],b[1],b[3]?.sobre?null:b[2],b[3])}
 if(o.vista=='perfil'){corpoPerfil(c,o);if(o.meio)o.meio(c);cb();cabeca(c,o);c.restore();if(o.frente)o.frente(c);c.restore();c.restore();return}
 tronco(c,o);for(const s of[-1,1])tinta(c,elipse(s*(el?146:112),el?250:241,el?37:30,el?38:32),el?o.pal.cinza:o.pal.mar);
 for(const[s,b]of fr)braco(c,o,s,b[0],b[1],b[2],{...b[3],frente:1});if(o.meio)o.meio(c);
 if(!o.semCabeca){cb();cabeca(c,o);c.restore()}if(o.frente)o.frente(c);c.restore();c.restore()}
function perita(c,o){const p=o.pal,T=o.time,v=o.vento,e=o.est||1;c.save();c.rotate(o.corpo||0);c.scale(1/Math.sqrt(e),e);
 // origem nos pés
 const am={cor:'#ffc22e',sombra:'#ef7f2e',luz:'#fff2a0'},luva={cor:'#fff6ea',sombra:'#cfa6c6',luz:'#fff',ds:[10,-3],dl:[-5,2]};
 for(const s of[-1,1]){const x=s*62;risco(c,`M${x} -70L${x} -20`,34);risco(c,`M${x} -70L${x} -20`,22,'#8a4a33');cel(c,curva([[x-34,0,1],[x-32,-30],[x-4,-42],[x+30+s*6,-26],[x+38+s*8,0,1]]),{cor:'#f0568a',sombra:'#a92c74',luz:'#ffb3a8',ds:[12,-4],dl:[-6,2]});tinta(c,caixa(x-36,-9,76+s*4,10,4),'#fff6ea')}
 const brac=(s,a,b,fim)=>{const o0=[s*176,-300],m=dir(o0,PI/2-s*a,82),q=dir(m,PI/2-s*b,78),d=`M${o0}Q${m} ${q}`;risco(c,d,36);risco(c,d,24,'#8a4a33');risco(c,d,6,'#d98a52');c.save();c.translate(...q);c.rotate(PI-s*b);fim(c);c.restore()};
 const lupa=c=>{risco(c,'M0 0L0 -96',30);risco(c,'M0 0L0 -96',18,'#a83b6c');cel(c,elipse(0,-168,76,76),{cor:'#ffcf63',sombra:'#d9803f',luz:'#fff3b8',ds:[10,-3]});c.save();c.globalAlpha=.85;cel(c,elipse(0,-168,58,58),{cor:'#a9e6f2',sombra:'#6fb0dc',ds:[14,-12],lw:6});c.restore();tinta(c,curva([[-34,-180,1],[-14,-208],[8,-212,1],[-10,-190]]),'#fff');cel(c,elipse(0,-4,34,30),luva);risco(c,'M-20 -14Q0 -22 22 -14',4);risco(c,'M-18 2Q0 -6 20 2',4)};
 const mao=c=>{cel(c,[elipse(-22,-14,12,22,-.6),elipse(0,-26,31,31)],luva)};
 brac(-1,...o.e,o.itemE||lupa);
 if(o.dAtras)brac(1,...o.d,o.itemD||mao);
 const corpo=curva([[0,-62],[-120,-76],[-196,-190],[-176,-330],[-112,-450],[-88,-560],[-40,-624],[0,-632],[44,-622],[90,-560],[114,-450],[178,-330],[198,-190],[122,-76]]);
 cel(c,corpo,{...am,ds:[58,-16],dl:[-16,6],lw:9,dentro:c=>{c.globalAlpha=.8;for(const[x,y]of[[120,-150],[90,-110],[140,-210],[-60,-560],[20,-590],[-20,-110],[40,-95]])tinta(c,elipse(x,y,5,5),'#e8872e');c.globalAlpha=.9;tinta(c,elipse(-52,-505,17,36,.35),'#fff0a8');c.globalAlpha=1}});
 // folha e cabinho
 risco(c,'M0 -626Q4 -660 14 -678',22);risco(c,'M0 -626Q4 -660 14 -678',11,'#8a4a33');const fa=-.25+v*-.0+sin(T*(7+Math.abs(v)*9))*(.07+Math.abs(v)*.16)+(o.folha||0);c.save();c.translate(12,-664);if(o.murcha)c.rotate(1.25*o.murcha);if(v<-.4)c.scale(-1,1);c.rotate(fa);cel(c,curva([[0,0,1],[50,-52],[120,-50],[178,-8,1],[110,22],[46,20]]),{cor:'#5dbb4e',sombra:'#2c7a5a',luz:'#e6f58a',ds:[6,-18],dl:[-5,8]});risco(c,'M6 0Q80 -26 160 -10',4,'#2c7a5a');c.restore();
 if(!o.dAtras)brac(1,...o.d,o.itemD||mao);
 // rosto
 if(o.costas){c.restore();return}const tx=o.t*24;c.save();c.clip(new Path2D(corpo));c.translate(tx,-372);const ab=o.abre;for(const s of[-1,1]){c.save();c.translate(s*66,0);if(ab<.2)risco(c,o.boca.bocejo?`M-30 ${-4*s-4}Q0 14 30 ${4*s-4}`:'M-32 6Q0 -26 32 6',9);else{c.scale(1,ab);tinta(c,elipse(0,0,45,52),LINHA);const g=c.createLinearGradient(0,-48,0,48);['#3a1238','#7a2c2c','#e2822c','#ffe07a'].forEach((q,i)=>g.addColorStop(i/3,q));c.fillStyle=g;c.fill(new Path2D(elipse(0,2,37,44)));tinta(c,elipse(o.gx*6,o.gy*6+2,17,20),'#1d0d2b');tinta(c,elipse(-13,-18,14,16),'#fff');tinta(c,elipse(15,17,7,8),'#fff');c.scale(1,1/ab);risco(c,`M${s*36} ${-30*ab}l${s*17} -11`,7)}c.restore();c.globalAlpha=.6;tinta(c,elipse(s*122,52,25,14),'#ff6f7d');c.globalAlpha=1;risco(c,`M${s*40} ${-70-(o.sobr||0)*12}Q${s*66} ${-86-(o.sobr||0)*12} ${s*92} ${-70-(o.sobr||0)*8}`,8)}
 c.translate(0,54);c.scale(1.45,1.45);boca(c,0,0,o.boca,p);c.restore();c.restore()}
const LAMP={...NOITE,pele:'#e3bfc4',peleS:'#8a6fb4',peleL:'#ffe2ae',ele:'#3b2549',eleS:'#20153c',eleB:'#6d4470',eleL:'#ffb866',ela:'#7a4150',elaS:'#482647',elaB:'#b06a5e',elaL:'#ffcc80',cinza:'#9490b4',cinzaS:'#5a5590',cinzaL:'#ffd9a0',verm:'#cf3a58',vermS:'#7c265c',vermL:'#ffa56a',marL:'#e0a070',jeans:'#42497f',jeansL:'#d9a27a',olhoB:'#fff3e2'};
module.exports={TARDE,NOITE,LAMP,cabeca,pessoa,perita,mao};
