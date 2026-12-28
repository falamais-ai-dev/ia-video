// Laboratório da Perita e o beija-flor. Cor chapada, traço grosso, objetos exagerados.
const B=require('./base'),G=require('./gente');const {Path2D,W,H,PI,sin,cos,lerp,acaso,curva,elipse,caixa,cel,tinta,risco}=B;
const em=(c,x,y,k,f,r=0)=>{c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(k,k);f(c);c.restore()};
const V={verde:'#19b38a',verdeS:'#0f7a74',peito:'#fff3e2',peitoS:'#c9b8d6',garg:'#f0358a',gargS:'#a01c74',asa:'#3e5bb8',asaS:'#2c3a88'};
/* beija-flor olhando para a direita, ~420 de comprimento. asa: ângulo; olho 0..1; frio = cores apagadas */
function beija(c,o={}){const t=o.time||0,k=o.frio?{...V,verde:'#4c8f97',verdeS:'#35647e',garg:'#a8568c',gargS:'#74407a',peito:'#d9d3e6',asa:'#56659c',asaS:'#404b7e'}:V,a=o.asa??-.9;
 const asa=(q,cor,sm)=>{c.save();c.translate(-10,-28);c.rotate(q);const d=curva([[-34,10,1],[-20,-70],[20,-190],[86,-300,1],[72,-190],[104,-210,1],[78,-120],[96,-126,1],[62,-50],[34,14,1]]);cel(c,d,{cor:cor,sombra:sm,lw:9,faixa:.34});for(const[x,y,u,v]of[[14,-40,58,-196],[30,-26,72,-128]])risco(c,`M${x} ${y}L${u} ${v}`,5,sm);c.restore()};
 if(!o.fechada)asa(a+.5,k.asaS,k.asaS);
 // cauda
 cel(c,[curva([[-120,40,1],[-250,58],[-300,96,1],[-240,100],[-110,76,1]]),curva([[-120,30,1],[-250,18],[-312,34,1],[-250,62],[-110,66,1]])],{cor:k.asa,sombra:k.asaS,lw:9,reta:0,liso:1});
 // pés
 if(o.pes)for(const x of[-34,4])risco(c,`M${x} 84L${x-4} 132M${x-22} 136Q${x-4} 122 ${x+14} 136`,8,'#3a1f3e');
 // bico
 cel(c,curva([[150,-66,1],[250,-62],[372,-46,1],[250,-46],[150,-42,1]]),{cor:'#3a2446',lw:6});if(o.bico)risco(c,'M150 -34Q250 -30 340 -22',9);
 const corpo=curva([[-150,54,1],[-90,-10],[-10,-60],[40,-96],[90,-124],[142,-108],[166,-64],[150,-16],[104,14],[70,60],[0,92],[-80,84]]);
 cel(c,corpo,{cor:k.verde,lw:10,dentro:c=>{tinta(c,curva([[-150,90,1],[-70,40],[30,24],[80,-8],[170,-14],[180,120,1],[-150,120,1]]),k.peito);tinta(c,curva([[-150,110,1],[-60,72],[40,62],[120,20],[120,130,1],[-150,130,1]]),k.peitoS);tinta(c,curva([[172,-58,1],[120,-40],[78,-22],[58,10],[86,26],[130,14],[176,-20,1]]),k.garg);for(const[x,y]of[[96,-14],[120,-22],[144,-30],[86,6],[110,0],[134,-8]])risco(c,`M${x} ${y}q9 9 18 0`,4,k.gargS)}});
 for(const[x,y]of[[-60,-10],[-30,-28],[-84,16],[-44,14],[0,-46],[-8,-10]])risco(c,`M${x} ${y}q10 12 22 2`,5,k.verdeS);
 if((o.olho??1)>.15){tinta(c,elipse(108,-72,25,27*(o.olho??1)),B.LINHA);tinta(c,elipse(116,-80,9,10),'#fff');tinta(c,elipse(100,-62,5,6),'#fff')}else risco(c,'M84 -70Q108 -50 132 -70',8);
 if(o.fechada){c.save();c.translate(-26,-22);cel(c,curva([[56,-22,1],[20,-34],[-60,6],[-190,72,1],[-90,64],[-10,50],[50,20]]),{cor:k.asa,sombra:k.asaS,lw:9,liso:1});risco(c,'M20 6Q-50 26 -120 54M34 16Q-10 34 -50 44',5,k.asaS);c.restore()}else asa(a,k.asa,k.asaS)}
function galho(c,o={}){cel(c,curva([[-520,-30,1],[-300,-22],[-60,-34],[160,-18],[330,-26,1],[330,6,1],[150,18],[-70,6],[-300,20],[-520,16,1]]),{cor:'#9a5a48',lw:10});risco(c,'M-440 0q60 -10 120 0M-180 -10q70 10 140 -2M60 0q60 8 110 -4',5,'#6a3548');for(const[x,y,r,s]of[[-360,-30,-.8,1],[-120,-34,-1.7,.9],[250,-26,-.5,1.1],[300,4,.5,.9],[-250,18,2.4,.8]])em(c,x,y,s,c=>{cel(c,curva([[0,0,1],[34,-34],[92,-34],[136,0,1],[90,22],[36,20]]),{cor:'#5dbb4e',lw:8});risco(c,'M8 0Q60 -14 118 -2',4,'#2c7a5a')},r)}
const flor=(c,x,y,k,r=0)=>em(c,x,y,k,c=>{risco(c,'M0 0Q-20 120 10 300',16,'#2c7a5a');cel(c,curva([[-24,-8,1],[-60,-70],[-120,-96,1],[-60,-116],[0,-104],[60,-116],[120,-96,1],[60,-70],[24,-8,1]]),{cor:'#ff6a5a',lw:9});risco(c,'M0 -30V-84M-16 -34L-46 -84M16 -34L46 -84',6,'#b8304e');cel(c,curva([[-26,-14,1],[0,26],[26,-14,1]]),{cor:'#5dbb4e',lw:8})},r);
/* fundo de programa de TV: parede com zigue-zague, prateleiras, canos, janelão com o pôr do sol */
function lab(c,o={}){const T=o.time||0;tinta(c,caixa(-200,-200,W+400,H+400),'#20a5a0');
 for(let i=-1;i<9;i++){let d=`M-200 ${i*150-40}`;for(let k=0;k<14;k++)d+=`l55 ${k%2?55:-55}`;risco(c,d,34,'#1b918f')}
 // janela redonda
 const jx=o.jx??790,jy=o.jy??430;tinta(c,elipse(jx,jy,226,226),B.LINHA);cel(c,elipse(jx,jy,214,214),{cor:'#ff7a4a',lw:0});c.save();c.clip(new Path2D(elipse(jx,jy,180,180)));const g=c.createLinearGradient(0,jy-180,0,jy+180);['#5a34a8','#c454a8','#ffa97e','#ffe2a0'].forEach((q,i)=>g.addColorStop(i/3,q));c.fillStyle=g;c.fillRect(jx-200,jy-200,400,400);const cs=[[70,150,90],[130,90,70],[20,190,90],[110,40,46],[-150,190,80],[-90,210,70]];for(const[a,b,r]of cs)tinta(c,elipse(jx+a-9,jy+b+6,r,r),'#f2a9b4');for(const[a,b,r]of cs)tinta(c,elipse(jx+a+5,jy+b-5,r*.93,r*.93),'#fff0c8');c.restore();risco(c,elipse(jx,jy,180,180),9);risco(c,`M${jx} ${jy-180}V${jy+180}M${jx-180} ${jy}H${jx+180}`,24);risco(c,`M${jx} ${jy-180}V${jy+180}M${jx-180} ${jy}H${jx+180}`,10,'#ff7a4a');
 // canos
 for(const[d,k]of[['M-60 250H250V-60','#f0b948'],['M-60 320H330V-60','#e2559a']]){risco(c,d,50);risco(c,d,32,k)}
 for(const[x,y]of[[250,120],[330,180]]){cel(c,caixa(x-36,y,72,34,6),{cor:'#fff0d0',lw:8})}
 // prateleira com vidros
 const y=o.py??880;for(const[x0,w]of[[-40,420],[720,440]]){cel(c,caixa(x0,y,w,34,4),{cor:'#ff9a4a',lw:9});}
 const vidro=(x,cor,tp,s=1)=>em(c,x,y-4,s,c=>{const d=tp?curva([[-22,-170,1],[22,-170,1],[22,-104,1],[78,-14],[64,0,1],[-64,0,1],[-78,-14],[-22,-104,1]]):curva([[-34,-160,1],[34,-160,1],[34,-20],[20,0,1],[-20,0,1],[-34,-20]]);cel(c,d,{cor:'#d8f4ee',lw:9,liso:1,dentro:c=>{tinta(c,caixa(-100,tp?-62:-90,200,120),cor);for(const[a,b]of[[-20,-34],[14,-18],[4,-50]])tinta(c,elipse(a,b,8,8),'#fff6d8')}});risco(c,`M${tp?-30:-42} -170H${tp?30:42}`,14)});
 vidro(70,'#e2559a',1);vidro(196,'#ffcf4a',0);vidro(306,'#7a5ad0',1,.8);vidro(800,'#5dbb4e',0,1.05);vidro(920,'#ff6a5a',1,1.05);vidro(1040,'#3a9ae0',0,.9);
 // chão xadrez visto de frente, sem fuga
 const f=o.fy??1330;tinta(c,caixa(-200,f,W+400,H),'#5a34a8');for(let j=0;j<6;j++)for(let i=-1;i<10;i++)if((i+j)%2)tinta(c,caixa(i*130-40,f+j*130,130,130),'#6d45bd');cel(c,caixa(-200,f-34,W+400,40),{cor:'#ff7a4a',lw:9})}
function bancada(c,y,o={}){cel(c,caixa(-60,y,W+120,54,8),{cor:'#ffcf4a',lw:10});tinta(c,caixa(-60,y+54,W+120,900),'#e2559a');for(let i=0;i<8;i++)tinta(c,caixa(-60+i*170,y+54,85,900),'#c83d88');risco(c,`M-60 ${y+54}H${W+60}`,10)}
/* medidor de coração: ponteiro 0..1 */
function medidor(c,p,o={}){const R=300;tinta(c,elipse(0,0,R+34,R+34),B.LINHA);tinta(c,elipse(0,0,R+22,R+22),'#ff7a4a');tinta(c,elipse(0,0,R-8,R-8),B.LINHA);tinta(c,elipse(0,0,R-18,R-18),'#fff3dc');const a0=PI*.8,a1=PI*2.2;const arc=(u,v,cor)=>{c.strokeStyle=cor;c.lineWidth=54;c.lineCap='butt';c.beginPath();c.arc(0,0,R-60,lerp(a0,a1,u),lerp(a0,a1,v));c.stroke()};arc(0,.34,'#3a9ae0');arc(.34,.68,'#ffcf4a');arc(.68,1,'#f0355a');for(let i=0;i<=12;i++){const w=lerp(a0,a1,i/12);risco(c,`M${cos(w)*(R-32)} ${sin(w)*(R-32)}L${cos(w)*(R-(i%3?66:92))} ${sin(w)*(R-(i%3?66:92))}`,i%3?6:10)}
 const w=lerp(a0,a1,p);c.save();c.rotate(w);cel(c,curva([[-40,-16,1],[R-70,-3,1],[R-70,3,1],[-40,16,1]]),{cor:'#f0355a',lw:9});c.restore();cel(c,elipse(0,0,34,34),{cor:'#3a2446',lw:8});em(c,0,150,1,c=>cel(c,curva([[0,56,1],[-66,-6],[-56,-52],[-20,-54],[0,-30,1],[20,-54],[56,-52],[66,-6]]),{cor:'#f0355a',lw:9}),0)}
// Perita apresentadora: jaleco e óculos na testa
function doutora(c,o){G.perita(c,o);const corpo=curva([[0,-62],[-120,-76],[-196,-190],[-176,-330],[-112,-450],[-88,-560],[-40,-624],[0,-632],[44,-622],[90,-560],[114,-450],[178,-330],[198,-190],[122,-76]]);c.save();c.rotate(o.corpo||0);const e=o.est||1;c.scale(1/Math.sqrt(e),e);
 c.save();c.clip(new Path2D(corpo));const j=curva([[-240,-236,1],[-62,-262,1],[0,-196,1],[62,-262,1],[240,-236,1],[240,0,1],[-240,0,1]]);tinta(c,j,'#fff8ee');tinta(c,curva([[-240,-262,1],[-140,-262,1],[-154,0,1],[-240,0,1]]),'#d8c8e4');risco(c,j,8);for(const s of[-1,1])cel(c,`M${s*62} -262L${s*96} -206L${s*66} -196L0 -132L0 -196Z`,{cor:'#fff8ee',lw:7});risco(c,'M0 -132V-50',7);for(const y of[-108,-78])tinta(c,elipse(20,y,7,7),'#e2559a');cel(c,caixa(-124,-150,62,46,6),{cor:'#fff8ee',lw:6});risco(c,'M-108 -150v-26M-90 -150v-20',9,'#f0355a');c.restore();risco(c,corpo,9);
 const tx=(o.t||0)*14;c.save();c.clip(new Path2D(corpo));risco(c,'M-140 -492Q0 -470 140 -492',34);risco(c,'M-140 -492Q0 -470 140 -492',20,'#e2559a');c.restore();for(const s of[-1,1]){cel(c,elipse(s*46+tx,-494,46,42),{cor:'#ffcf4a',lw:9});cel(c,elipse(s*46+tx,-494,30,27),{cor:'#a9e6f2',lw:7});risco(c,`M${s*46+tx-12} -500l12 -12`,6,'#fff')}c.restore()}
function raios(c,x,y,a,b,n=16,r=0){tinta(c,caixa(0,0,W,H),a);for(let i=0;i<n;i++){const w=r+i/n*2*PI,d=PI/n;c.fillStyle=b;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(w)*2600,y+sin(w)*2600);c.lineTo(x+cos(w+d)*2600,y+sin(w+d)*2600);c.fill()}}
function celular(c,o={}){cel(c,caixa(-150,-280,300,560,40),{cor:'#3a2446',lw:11,liso:1});tinta(c,caixa(-126,-246,252,492,20),'#20305e');cel(c,caixa(-74,-70,148,190,18),{cor:'#fff3dc',lw:10,liso:1});cel(c,caixa(-30,-98,60,30,6),{cor:'#fff3dc',lw:9,liso:1});tinta(c,caixa(-58,78,116,28,6),'#f0355a')}
module.exports={beija,galho,flor,lab,bancada,medidor,doutora,raios,celular,em};
