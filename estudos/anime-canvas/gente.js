// Personagens: um único desenho de cada um, só com parâmetros. Por isso nunca mudam entre os cortes.
const B=require('./base');const {sin,cos,PI,lerp,clamp,curva,elipse,caixa,cel,tinta,risco,fita,dir,membro,LINHA,Path2D}=B;
const TARDE={pele:'#ffd3a4',peleS:'#ee9a83',peleL:'#fff3c8',ele:'#53293f',eleS:'#34183b',eleB:'#8b4658',eleL:'#ffb05e',ela:'#96472f',elaS:'#642a3a',elaB:'#cf7544',elaL:'#ffd483',cinza:'#b5a6b8',cinzaS:'#7b678f',cinzaL:'#ffe3b5',verm:'#ea3a3c',vermS:'#a3244e',vermL:'#ff9b62',mar:'#3a3c74',marS:'#292557',marL:'#e08a6c',jeans:'#4d6096',jeansS:'#353c74',jeansL:'#e0a58c',olhoB:'#fffaf0'};
const NOITE={pele:'#cdc3ee',peleS:'#8d80c9',peleL:'#eafcff',ele:'#33234f',eleS:'#20153c',eleB:'#54488a',eleL:'#8fd6ff',ela:'#643a5c',elaS:'#412449',elaB:'#97608a',elaL:'#a9e2ff',cinza:'#8388bd',cinzaS:'#565794',cinzaL:'#d3f2ff',verm:'#b4336b',vermS:'#74235d',vermL:'#e39bd8',mar:'#2c2d66',marS:'#1d1b48',marL:'#8fc7ff',jeans:'#38437f',jeansS:'#272a5c',jeansL:'#9cc9f5',olhoB:'#e9ecff'};
function olho(c,x,y,s,k,o){ // s=+1 olho do lado direito da tela; k = largura (perspectiva)
 const fem=o.quem=='ela',ab=o.abre,a=(fem?27:25.5)*k,hh=fem?31:22,top=lerp(17,-hh,ab),p=o.pal;c.save();c.translate(x,y);
 if(ab<.18){risco(c,`M${-a} 4Q0 ${o.feliz?-20:22} ${a} 4`,8);if(fem)risco(c,`M${s*a} 4l${s*9} ${o.feliz?6:-5}`,6);c.restore();return}
 const br=curva([[-s*a,8,1],[-s*a*.72,top*.62],[0,top],[s*a*.8,top*.6],[s*a*1.04,0,1],[s*a*.62,20],[0,25],[-s*a*.6,20]]);
 tinta(c,br,p.olhoB);c.save();c.clip(new Path2D(br));
 const ix=o.gx*10*k,iy=o.gy*9-1,rx=(fem?18.5:16.5)*k,ry=fem?26:20;let g=c.createLinearGradient(0,iy-ry,0,iy+ry);o.iris.forEach((q,i)=>g.addColorStop(i/(o.iris.length-1),q));c.fillStyle=g;c.fill(new Path2D(elipse(ix,iy,rx,ry)));risco(c,elipse(ix,iy,rx,ry),4);
 tinta(c,elipse(ix,iy+1,rx*.42,ry*.42),'#1d0d2b');c.globalAlpha=.75;tinta(c,elipse(ix,iy+ry*.68,rx*.6,ry*.17),o.brilho);c.globalAlpha=.35;tinta(c,caixa(-60,top-12,120,17),'#7a4a86');c.globalAlpha=1;
 tinta(c,elipse(ix-rx*.36,iy-ry*.42,rx*.36,ry*.3),'#fff');tinta(c,elipse(ix+rx*.42,iy+ry*.36,rx*.18,ry*.15),'#fff');c.restore();
 const e=fem?10:8; // cílio grosso com ponta
 tinta(c,curva([[-s*a*1.02,10,1],[-s*a*.72,top*.62-e*.5],[0,top-e],[s*a*.85,top*.66-e*.6],[s*(a*1.12+(fem?9:4)),fem?-13:-6,1],[s*a*1.06,4,1],[s*a*.76,top*.52+1],[0,top+2],[-s*a*.68,top*.55+1]]),LINHA);
 if(fem){tinta(c,`M${s*a*.55} ${top*.85-5}l${s*13} -13l${s*2} 18Z`,LINHA);tinta(c,`M${s*a*.95} ${top*.4}l${s*16} -7l${s*-6} 14Z`,LINHA)}
 risco(c,`M${s*a*.95} 9Q${s*a*.55} 25 ${-s*a*.1} 26`,3);risco(c,`M${-s*a*.6} ${top-9-e}Q${s*a*.15} ${top-17-e} ${s*a*.95} ${top*.7-8-e}`,2.5,p.peleS);c.restore()}
function boca(c,x,y,m,p){let {w,h,s}=m;c.save();c.translate(x,y);if(h<3){risco(c,`M${-w} ${-s*7}Q0 ${s*9} ${w} ${-s*7}`,5);if(s>.3)risco(c,`M${w-2} ${-s*7-4}l5 4`,4);c.restore();return}
 const d=curva([[-w,-s*6,1],[-w*.4,-s*1-2],[w*.4,-s*1-2],[w,-s*6,1],[w*.72,h*.62],[0,h],[-w*.72,h*.62]]);risco(c,d,6);tinta(c,d,'#7c1f3e');c.save();c.clip(new Path2D(d));tinta(c,elipse(0,h*1.02,w*.7,h*.42),'#f2707a');if(h>9)tinta(c,caixa(-w,-14,2*w,14+Math.min(8,h*.28)),'#fff8ee');c.restore();c.restore()}
/* cabeça: t = virar (-1..1), n = subir/baixar, r = inclinar */
function cabeca(c,o){const p=o.pal,t=o.t,n=o.n||0,ele=o.quem=='ele',v=o.vento,T=o.time;
 const tx=t*30,ny=n*16,bg=t*15;
 const q=ele?[96,90,64,60,108,140]:[98,86,60,50,101,125],rosto=curva([[-100+t*10,-50],[-q[0]+t*8,18],[-q[1]+t*8,q[2]],[-q[3]+t*14,q[4]],[t*24-(ele?14:5),q[5]+n*3],[t*24+(ele?16:7),q[5]+n*3],[q[3]+t*14,q[4]],[q[1]+t*8,q[2]],[q[0]+t*8,18],[100+t*10,-50],[60,-125],[-60,-125]]);
 // orelhas
 if(ele)for(const s of[-1,1]){const k=1-s*t*1.1;if(k>.45)cel(c,elipse(s*101-t*6,28-ny*.5,15*k,25),{cor:p.pele,sombra:p.peleS,ds:[8,-3]})}
 cel(c,rosto,{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[20,-8],dl:[-7,2],dentro:c=>{ // sombra da franja
   c.save();c.translate(4,17);tinta(c,franja(o),p.peleS);c.restore()}});
 const kx=s=>1-Math.max(0,s*t)*.24,ex=s=>s*48*(1-Math.max(0,s*t)*.12)+tx;
 c.globalAlpha=.42;for(const s of[-1,1])tinta(c,elipse(s*62*(1-Math.max(0,s*t)*.2)+tx,66+ny,21*kx(s),10),'#f0607a');c.globalAlpha=1;
 if(o.frio){c.globalAlpha=.55;tinta(c,elipse(tx*1.35,62+ny,16,9),'#f0607a');c.globalAlpha=1}
 for(const s of[-1,1])olho(c,ex(s),22+ny,s,kx(s),o);
 risco(c,`M${tx*1.4+t*6} ${(ele?54:50)+ny}l${t>=0?6:-6} 11l${t>=0?-8:8} 2`,4,p.peleS=='#ee9a83'?'#b8565f':'#5f4f9f');
 boca(c,tx*1.15,(ele?92:86)+ny*.7,o.boca,p);
 const sob=al=>{c.globalAlpha=al;for(const s of[-1,1]){const x=ex(s),k=kx(s),y=-26+ny-(o.sobr||0)*9,i=(o.brava||0)*9,q=ele?9:6;tinta(c,curva([[x-s*26*k,y+i+3,1],[x,y-8],[x+s*30*k,y-i+4,1],[x,y-8+q]]),LINHA)}c.globalAlpha=1};
 sob(1);cabelo(c,o);sob(.35)}
function pontas(P,o,dx){const v=o.vento,T=o.time;return P.map(([x,y,k],i)=>{if(!k)return[x+dx,y];const g=Math.abs(v);return[x+dx+v*17+sin(T*9+i*1.3)*(2+g*7),y-g*4+cos(T*8+i*1.9)*(1+g*3),1]})}
function franja(o){const dx=o.t*18;return curva(o.quem=='ele'?
 pontas([[-100,-70],[-101,26,1],[-86,-26],[-74,16,1],[-58,-40],[-40,8,1],[-22,-46],[-4,14,1],[16,-48],[32,4,1],[48,-42],[70,12,1],[80,-30],[101,28,1],[102,-70],[0,-140]],o,dx):
 pontas([[-104,-60],[-100,14,1],[-84,-12],[-72,2,1],[-60,-18],[-46,-2,1],[-34,-22],[-18,0,1],[-6,-22],[10,-3,1],[20,-22],[36,0,1],[46,-18],[62,1,1],[70,-15],[98,16,1],[104,-60],[0,-150]],o,dx))}
function cabelo(c,o){const p=o.pal,t=o.t;
 if(o.quem=='ele'){const fora=pontas([[-101,38,1],[-110,-6],[-126,-8,1],[-117,-44],[-140,-56,1],[-117,-92],[-132,-118,1],[-92,-134],[-88,-164,1],[-40,-158],[-14,-184,1],[22,-162],[62,-176,1],[78,-140],[118,-140,1],[110,-100],[134,-84,1],[117,-56],[126,-26,1],[110,-8],[101,38,1]],o,-t*5);
  const dn=pontas([[82,-30],[70,12,1],[48,-42],[32,4,1],[16,-48],[-4,14,1],[-22,-46],[-40,8,1],[-58,-40],[-74,16,1],[-86,-26]],o,t*18);
  cel(c,curva([...fora,...dn]),{cor:p.ele,sombra:p.eleS,luz:p.eleL,ds:[30,-4],dl:[-6,3],dentro:c=>{const x=t*16;tinta(c,curva([[-70+x,-92,1],[-40+x,-122],[10+x,-128],[56+x,-112],[84+x,-82,1],[64+x,-92,1],[58+x,-74,1],[40+x,-100,1],[26+x,-82,1],[4+x,-106,1],[-14+x,-84,1],[-32+x,-104,1],[-48+x,-80,1]]),p.eleB)}});
  for(const [a,b] of[[-22,-90],[16,-94],[50,-86]])risco(c,`M${a+t*18} -46Q${a+t*16+4} -70 ${a*.7+t*12} ${b-12}`,3,p.eleS)}
 else{const lat=s=>[fita(s*101-t*4,-40,PI/2+s*.02,330,21,13,o.vento*.55,o.time,s*2),fita(s*88-t*2,-30,PI/2-s*.03,215,13,8,o.vento*.65,o.time,s+4)];
  for(const s of[-1,1])if(!o.presa)cel(c,lat(s),{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[13,0],dl:[-5,2]});
  const fora=[[-109,30,1],[-119,-20],[-113,-90],[-74,-142],[0,-162],[74,-142],[113,-90],[119,-20],[109,30,1]].map(([x,y,k])=>[x-t*5,y,k]);
  const dn=pontas([[98,16,1],[70,-15],[62,1,1],[46,-18],[36,0,1],[20,-22],[10,-3,1],[-6,-22],[-18,0,1],[-34,-22],[-46,-2,1],[-60,-18],[-72,2,1],[-84,-12],[-100,14,1]],o,t*18);
  cel(c,curva([...fora,...dn]),{cor:p.ela,sombra:p.elaS,luz:p.elaL,ds:[26,-4],dl:[-9,5],dentro:c=>{const x=t*16;tinta(c,curva([[-88+x,-78,1],[-60+x,-106],[0+x,-118],[60+x,-106],[92+x,-74,1],[74+x,-82,1],[60+x,-66,1],[44+x,-90,1],[24+x,-74,1],[6+x,-96,1],[-16+x,-74,1],[-36+x,-92,1],[-56+x,-66,1],[-70+x,-84,1]]),p.elaB)}});
  for(const a of[-62,-18,22,58])risco(c,`M${a+t*18} -22Q${a+t*16} -70 ${a*.55+t*10} -126`,3,p.elaS)}}
function cabeloTras(c,o){const p=o.pal,g=[];for(let i=0;i<8;i++){const u=i/7*2-1;g.push(fita(u*88-o.t*8,-30-30*(1-u*u),PI/2+u*-.06,o.presa?220:430+40*(1-u*u),34,20,o.vento*.8,o.time,i*.8))}cel(c,g,{cor:p.elaS,lw:12});for(let i=1;i<7;i+=2)risco(c,g[i],2.5,p.ela)}
/* mão no pulso; dedos para -y */
function mao(c,q,a,tipo,p,esp=1,extra){c.save();c.translate(q[0],q[1]);c.rotate(a);c.scale(esp,1);
 const dedos=(L)=>{for(const[x1,y1,x2,y2,x3,y3,w]of L){const d=`M${x1} ${y1}Q${x2} ${y2} ${x3} ${y3}`;risco(c,d,w+11)}for(const[x1,y1,x2,y2,x3,y3,w]of L){const d=`M${x1} ${y1}Q${x2} ${y2} ${x3} ${y3}`;risco(c,d,w,p.pele)}for(const[x1,y1,x2,y2,x3,y3,w]of L)risco(c,`M${x1+w*.3} ${y1}Q${x2+w*.3} ${y2} ${x3+w*.28} ${y3}`,4,p.peleL)};
 const palma=curva([[-22,10,1],[-31,-22],[-31,-56],[0,-66],[31,-56],[30,-22],[20,10,1]]),op={cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[13,-4],dl:[-5,2],lw:6};
 if(tipo=='aponta'||tipo=='punho'){if(tipo=='aponta')dedos([[-19,-50,-22,-92,-20,-122,18]]);cel(c,palma,op);if(tipo=='aponta')tinta(c,caixa(-28,-62,18,16),p.pele);dedos([...(tipo=='punho'?[[-21,-56,-18,-68,-17,-40,17]]:[]),[-2,-58,2,-72,1,-40,17],[14,-54,19,-66,17,-38,16],[27,-46,33,-56,29,-32,14]]);dedos([[-26,-16,-22,-40,6,-32,17]])}
 else if(tipo=='aberta'){dedos([[-22,-50,-32,-84,-37,-108,16],[-7,-56,-10,-96,-11,-124,17],[9,-56,13,-94,16,-120,16],[23,-48,33,-76,39,-98,14]]);dedos([[-24,-14,-48,-28,-58,-54,17]]);cel(c,palma,op);tinta(c,curva([[-27,-52],[-10,-66],[10,-66],[27,-50],[10,-44],[-10,-44]]),p.pele);tinta(c,curva([[-30,-20],[-34,-28],[-20,-40],[-16,-16]]),p.pele);risco(c,'M-14 -8Q-2 -26 -16 -44',3,p.peleS)}
 else if(tipo=='controle'){cel(c,palma,op);cel(c,caixa(-19,-150,38,140,12),{cor:'#fff6e8',sombra:'#c9a9c4',luz:'#ffffff',ds:[10,0],lw:6});cel(c,caixa(-12,-140,24,28,4),{cor:'#8fe3d6',lw:3});for(const[x,y]of[[-6,-98],[7,-98],[-6,-84],[7,-84]])tinta(c,elipse(x,y,4,4),'#e2574c');dedos([[27,-52,8,-56,-8,-52,16],[29,-36,10,-38,-9,-35,16],[27,-20,10,-22,-6,-19,15]]);dedos([[-26,-20,-32,-46,-12,-70,17]])}
 else if(tipo=='agarra'){dedos([[-20,-20,-24,-50,-22,-66,17],[-3,-22,-4,-56,-3,-74,17],[14,-20,16,-54,15,-70,16],[29,-14,32,-42,31,-56,15]]);tinta(c,caixa(-26,-28,58,22,8),p.pele)}
 c.restore()}
/* braço: ombro, ângulo do braço, ângulo do antebraço (0 = para baixo, + = para fora/cima no lado s) */
function braco(c,o,s,A,Bz,tipo,extra={}){const p=o.pal,ele=o.quem=='ele',L=ele?200:172,F=ele?185:165,k=ele?1:.82;const om=[s*(ele?146:112),ele?252:242],g=a=>PI/2-s*a,cv=dir(om,g(A),L),pu=dir(cv,g(Bz),F);
 const op={cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[15,-5],dl:[-7,2]};
 if(extra.frente){const h=[lerp(cv[0],pu[0],.5),lerp(cv[1],pu[1],.5)];cel(c,membro(cv,h,pu,35*k,31*k,23*k),op);const u=dir(cv,g(A)+PI,62),e=g(A);tinta(c,curva([[cv[0]-sin(e)*31,cv[1]+cos(e)*31],[cv[0]+cos(e)*24,cv[1]+sin(e)*24],[cv[0]+sin(e)*31,cv[1]-cos(e)*31],[u[0]+sin(e)*33,u[1]-cos(e)*33,1],[u[0]-sin(e)*33,u[1]+cos(e)*33,1]]),p.pele)}
 else cel(c,membro(om,cv,pu,42*k,36*k,23*k),op);
 if(tipo)mao(c,pu,g(Bz)+PI/2+(extra.mao||0),tipo,p,extra.esp||(ele?1:.88));
 const fim=dir(om,g(A),L*(ele?.62:.55)),bal=(o.vento||0)*6,N=(q,r)=>[q[0]-sin(g(A))*r,q[1]+cos(g(A))*r];if(extra.frente)return;const cor=ele?['cinza','cinzaS','cinzaL']:['mar','marS','marL'];
 cel(c,curva([N(om,-46*k),N(om,46*k),[...N(fim,55*k+bal),1],[...N(fim,-55*k+bal*.5),1]]),{cor:p[cor[0]],sombra:p[cor[1]],luz:p[cor[2]],ds:[18,-6],dl:[-7,2]});return{cv,pu}}
function tronco(c,o){const p=o.pal,ele=o.quem=='ele',v=o.vento*7,T=o.time,r=(o.resp||0)*4,on=i=>sin(T*8+i)*Math.abs(o.vento)*6;
 cel(c,curva(ele?[[-52,70,1],[-51,176],[-92,206],[-60,262,1],[60,262,1],[92,206],[51,176],[52,70,1]]:[[-34,70,1],[-33,172],[-72,202],[-46,250,1],[46,250,1],[72,202],[33,172],[34,70,1]]),{cor:p.pele,sombra:p.peleS,luz:p.peleL,ds:[16,40],dl:[-6,0],dentro:c=>tinta(c,curva([[-80,60,1],[-60,150],[0,178],[60,150],[80,60,1]]),p.peleS)});
 if(ele){cel(c,curva([[-142,560,1],[-150,1100,1],[150,1100,1],[142,560,1]]),{cor:p.jeans,sombra:p.jeansS,luz:p.jeansL});
  cel(c,curva([[-66,190,1],[-138,210-r],[-172,246],[-154+v*.3,390],[-150+v+on(0),600],[-158+v*2+on(1),668,1],[0+v*2+on(2),682],[158+v*2+on(3),668,1],[146+v+on(1),600],[152+v*.3,390],[172,246],[138,210-r],[66,190,1],[0,226]]),{cor:p.cinza,sombra:p.cinzaS,luz:p.cinzaL,ds:[46,-10],dl:[-11,3],dentro:c=>{tinta(c,curva([[70,430,1],[20,470],[-60+v,560,1],[10,500]]),p.cinzaS);tinta(c,curva([[-20,640,1],[60,600],[120+v,520,1],[80,610]]),p.cinzaS)}});risco(c,'M-66 190Q0 262 66 190',5);risco(c,'M-74 194Q0 280 74 194',3,p.cinzaS)}
 else{cel(c,curva([[-128,600,1],[-150,1100,1],[150,1100,1],[128,600,1]]),{cor:p.jeans,sombra:p.jeansS,luz:p.jeansL});
  cel(c,curva([[-54,188,1],[-100,206-r],[-132,240],[-120,370],[-112+v*.4,480],[-134+v+on(0),610],[-140+v*2+on(1),680,1],[0+v*2+on(2),694],[140+v*2+on(3),680,1],[134+v+on(1),610],[112+v*.4,480],[122,370],[132,240],[100,206-r],[54,188,1],[0,222]]),{cor:p.verm,sombra:p.vermS,luz:p.vermL,ds:[40,-10],dl:[-10,3],dentro:c=>{tinta(c,curva([[-160,180,1],[-52,186,1],[-84,300],[-124,400,1],[-170,300,1]]),p.mar);tinta(c,curva([[160,180,1],[52,186,1],[84,300],[124,400,1],[170,300,1]]),p.mar);tinta(c,curva([[80,480,1],[20,510],[-50+v,590,1],[10,540]]),p.vermS)}});risco(c,'M-54 188Q0 256 54 188',9,p.mar);risco(c,'M-58 188Q0 266 58 188',4)}}
const OLHOS={ele:{iris:['#142a6e','#1e63c4','#46b8ee','#c4f6f0'],brilho:'#e6fff8'},ela:{iris:['#4a1a3c','#8a3a2a','#dd7a2c','#ffd76a'],brilho:'#fff2ae'}};
/* pessoa inteira; braços: [A,B,tipo,extra] esq/dir; ordem 'frente' = braço por cima do cabelo */
function pessoa(c,o){Object.assign(o,OLHOS[o.quem]);c.save();const ang=o.corpo||0;c.translate(0,900);c.rotate(ang);c.scale(1/Math.sqrt(o.est||1),o.est||1);c.translate(0,-900);
 const cb=()=>{c.save();c.translate(0,140);c.rotate(o.r||0);c.translate(0,-140)};
 if(o.quem=='ela'){cb();cabeloTras(c,o);c.restore()}
 if(o.tras)o.tras(c);const el=o.quem=='ele',fr=[];for(const[s,b]of[[-1,o.esq],[1,o.dir]])if(b){if(b[3]?.sobre)fr.push([s,b]);braco(c,o,s,b[0],b[1],b[3]?.sobre?null:b[2],b[3])}
 tronco(c,o);for(const s of[-1,1])tinta(c,elipse(s*(el?146:112),el?250:241,el?37:30,el?38:32),el?o.pal.cinza:o.pal.mar);
 for(const[s,b]of fr)braco(c,o,s,b[0],b[1],b[2],{...b[3],frente:1});if(o.meio)o.meio(c);
 cb();cabeca(c,o);c.restore();if(o.frente)o.frente(c);c.restore()}
function perita(c,o){const p=o.pal,T=o.time,v=o.vento,e=o.est||1;c.save();c.rotate(o.corpo||0);c.scale(1/Math.sqrt(e),e);
 // origem nos pés
 const am={cor:'#ffc22e',sombra:'#ef7f2e',luz:'#fff2a0'},luva={cor:'#fff6ea',sombra:'#cfa6c6',luz:'#fff',ds:[10,-3],dl:[-5,2]};
 for(const s of[-1,1]){const x=s*62;risco(c,`M${x} -70L${x} -20`,34);risco(c,`M${x} -70L${x} -20`,22,'#8a4a33');cel(c,curva([[x-34,0,1],[x-32,-30],[x-4,-42],[x+30+s*6,-26],[x+38+s*8,0,1]]),{cor:'#f0568a',sombra:'#a92c74',luz:'#ffb3a8',ds:[12,-4],dl:[-6,2]});tinta(c,caixa(x-36,-9,76+s*4,10,4),'#fff6ea')}
 const brac=(s,a,b,fim)=>{const o0=[s*176,-300],m=dir(o0,PI/2-s*a,82),q=dir(m,PI/2-s*b,78),d=`M${o0}Q${m} ${q}`;risco(c,d,36);risco(c,d,24,'#8a4a33');risco(c,d,6,'#d98a52');c.save();c.translate(...q);c.rotate(PI-s*b);fim(c);c.restore()};
 const lupa=c=>{risco(c,'M0 0L0 -96',30);risco(c,'M0 0L0 -96',18,'#a83b6c');cel(c,elipse(0,-168,76,76),{cor:'#ffcf63',sombra:'#d9803f',luz:'#fff3b8',ds:[10,-3]});c.save();c.globalAlpha=.85;cel(c,elipse(0,-168,58,58),{cor:'#a9e6f2',sombra:'#6fb0dc',ds:[14,-12],lw:6});c.restore();tinta(c,curva([[-34,-180,1],[-14,-208],[8,-212,1],[-10,-190]]),'#fff');cel(c,elipse(0,-4,34,30),luva);risco(c,'M-20 -14Q0 -22 22 -14',4);risco(c,'M-18 2Q0 -6 20 2',4)};
 const mao=c=>{cel(c,[elipse(-22,-14,12,22,-.6),elipse(0,-26,31,31)],luva)};
 brac(-1,...o.e,lupa);
 const corpo=curva([[0,-62],[-120,-76],[-196,-190],[-176,-330],[-112,-450],[-88,-560],[-40,-624],[0,-632],[44,-622],[90,-560],[114,-450],[178,-330],[198,-190],[122,-76]]);
 cel(c,corpo,{...am,ds:[58,-16],dl:[-16,6],lw:9,dentro:c=>{c.globalAlpha=.8;for(const[x,y]of[[120,-150],[90,-110],[140,-210],[-60,-560],[20,-590],[-20,-110],[40,-95]])tinta(c,elipse(x,y,5,5),'#e8872e');c.globalAlpha=.9;tinta(c,elipse(-52,-505,17,36,.35),'#fff0a8');c.globalAlpha=1}});
 // folha e cabinho
 risco(c,'M0 -626Q4 -660 14 -678',22);risco(c,'M0 -626Q4 -660 14 -678',11,'#8a4a33');const fa=-.25+v*-.0+sin(T*(7+Math.abs(v)*9))*(.07+Math.abs(v)*.16)+(o.folha||0);c.save();c.translate(12,-664);if(v<-.4)c.scale(-1,1);c.rotate(fa);cel(c,curva([[0,0,1],[50,-52],[120,-50],[178,-8,1],[110,22],[46,20]]),{cor:'#5dbb4e',sombra:'#2c7a5a',luz:'#e6f58a',ds:[6,-18],dl:[-5,8]});risco(c,'M6 0Q80 -26 160 -10',4,'#2c7a5a');c.restore();
 brac(1,...o.d,mao);
 // rosto
 const tx=o.t*24;c.save();c.translate(tx,-372);const ab=o.abre;for(const s of[-1,1]){c.save();c.translate(s*66,0);if(ab<.2)risco(c,'M-32 6Q0 -26 32 6',9);else{c.scale(1,ab);tinta(c,elipse(0,0,45,52),LINHA);const g=c.createLinearGradient(0,-48,0,48);['#3a1238','#7a2c2c','#e2822c','#ffe07a'].forEach((q,i)=>g.addColorStop(i/3,q));c.fillStyle=g;c.fill(new Path2D(elipse(0,2,37,44)));tinta(c,elipse(o.gx*6,o.gy*6+2,17,20),'#1d0d2b');tinta(c,elipse(-13,-18,14,16),'#fff');tinta(c,elipse(15,17,7,8),'#fff');c.scale(1,1/ab);risco(c,`M${s*36} ${-30*ab}l${s*17} -11`,7)}c.restore();c.globalAlpha=.6;tinta(c,elipse(s*122,52,25,14),'#ff6f7d');c.globalAlpha=1;risco(c,`M${s*40} ${-70-(o.sobr||0)*12}Q${s*66} ${-86-(o.sobr||0)*12} ${s*92} ${-70-(o.sobr||0)*8}`,8)}
 c.translate(0,54);c.scale(1.45,1.45);boca(c,0,0,o.boca,p);c.restore();c.restore()}
module.exports={TARDE,NOITE,pessoa,perita,mao};
