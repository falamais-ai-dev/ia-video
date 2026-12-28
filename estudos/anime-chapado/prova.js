const B=require('./base'),L=require('./laje'),G=require('./gente'),fs=require('fs');L.prepara();const {W,H}=B;const c=B.createCanvas(W*4,H),x=c.getContext('2d');let i=0;const q=f=>{const k=B.createCanvas(W,H),y=k.getContext('2d');f(y);x.drawImage(k,W*i++,0)};const em=(c,x,y,k,f)=>{c.save();c.translate(x,y);c.scale(k,k);f();c.restore()};
const b={time:1,vento:-.4,abre:1,gx:0,gy:0,t:0,boca:{w:18,h:0,s:.2}};
q(c=>{const p=L.K.tarde;L.fundo(c,1,{hz:1130,sol:[540,960,80],poste:[930,420]});L.mureta(c,{y:1130});em(c,205,640,.56,()=>G.pessoa(c,{...b,quem:'ele',pal:G.TARDE,vista:'perfil',lado:1}));em(c,880,650,.54,()=>G.pessoa(c,{...b,quem:'ela',pal:G.TARDE,vista:'perfil',lado:-1}));em(c,560,1850,1.05,()=>L.montanha(c,1,p));L.tampa(c,205,1560,190,p,c=>{em(c,30,120,.36,()=>G.perita(c,{...b,pal:G.TARDE,e:[2,3],d:[.6,1],abre:1}))})});
q(c=>{const p=L.K.por;L.fundo(c,1,{tom:'por',hz:1250,sol:[540,1190,110]});L.mureta(c,{y:1400,tom:'por'});L.varal(c,1,{p:[-40,180,1120,260],tom:'por'})});
q(c=>{const p=L.K.noite;L.fundo(c,1,{tom:'noite',hz:1100});L.mureta(c,{y:1180,tom:'noite'});L.varal(c,1,{p:[-40,180,1120,260],tom:'noite',on:1});L.tanque(c,420,1250,1.2,p,{agua:1})});
q(c=>{c.fillStyle='#8d3a70';c.fillRect(0,0,W,H);em(c,540,900,1.6,()=>L.gravador(c,{led:1}))});
fs.writeFileSync('prova.jpg',c.toBuffer('image/jpeg',88));
