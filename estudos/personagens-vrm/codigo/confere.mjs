// boca (abertura) x volume da voz, quadro a quadro
import fs from 'fs';import {execSync} from 'child_process';fs.copyFileSync('code/vozes.js','/tmp/claude-0/vozes.mjs');const {trilha,boca}=await import('/tmp/claude-0/vozes.mjs');
const r=JSON.parse(fs.readFileSync('code/voz-real.json')),b=execSync('ffmpeg -v error -i voz.wav -ac 1 -ar 16000 -f f32le -',{maxBuffer:1e9}),a=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
const T=Object.values(r.falas).flatMap(f=>f.flatMap(trilha)),V=[],B=[];for(let i=0;i<a.length/16000*30;i++){const s=a.slice(Math.max(0,(i-1)/30*16000),(i+1)/30*16000);V.push(Math.sqrt(s.reduce((x,y)=>x+y*y,0)/s.length));B.push(Object.values(boca(T,i/30)).reduce((x,y)=>x+y))}
const c=(x,y)=>{const m=v=>v.reduce((p,q)=>p+q)/v.length,p=m(x),q=m(y);let n=0,d=0,e=0;x.forEach((v,i)=>{n+=(v-p)*(y[i]-q);d+=(v-p)**2;e+=(y[i]-q)**2});return n/Math.sqrt(d*e)};
for(const k of[-6,-4,-2,0,2,4,6])console.log(k,'quadros:',c(V.slice(10,-10),B.slice(10+k,B.length-10+k)).toFixed(2));
console.log('boca aberta no silêncio:',V.filter((v,i)=>v<.004&&B[i]>.25).length,'de',V.filter(v=>v<.004).length)
