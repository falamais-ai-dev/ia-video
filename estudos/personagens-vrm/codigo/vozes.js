// Boca pela fala: recebe letras com tempo (o "alignment" do ElevenLabs) e devolve os pesos dos visemas VRM em cada instante
const VG={a:'aa',á:'aa',à:'aa',â:'aa',ã:'aa',e:'ee',é:'ee',ê:'ee',i:'ih',í:'ih',y:'ih',o:'oh',ó:'oh',ô:'oh',õ:'oh',u:'ou',ú:'ou',w:'ou'};
const FECHA='mbp',MEIA='fvsztdnlrcgjxqkhç';
export const ZERO={aa:0,ih:0,ou:0,ee:0,oh:0};
export function trilha({characters:c,character_start_times_seconds:a,character_end_times_seconds:b}){
 let marca=false;// [excited] e afins são direção de voz, não fala
 return c.map((l,i)=>{l=l.toLowerCase();if(l==='[')marca=true;const m=marca;if(l===']')marca=false;if(m)return null;const v=VG[l];return{a:a[i],b:b[i],v:v??null,k:v?(v==='aa'?.85:v==='oh'?.75:.7):MEIA.includes(l)?.16:0,f:FECHA.includes(l)}}).filter(Boolean)}
export function boca(tr,t,s=.045){const o={...ZERO};let soma=0;if(!tr)return o;
 for(const x of tr){const d=t<x.a?x.a-t:t>x.b?t-x.b:0;if(d>s*2.2)continue;const w=Math.exp(-(d*d)/(2*s*s*.5))*(x.b-x.a+.02)*(x.f?2.4:1);soma+=w;if(x.v)o[x.v]+=w*x.k;else if(x.k)o.ih+=w*x.k}
 if(soma>0)for(const k in o)o[k]/=soma;return o}
/** sem áudio ainda: espalha as letras de uma frase num ritmo de fala, para teste */
export function ensaio(txt,t0,cps=15){const c=[...txt],a=[],b=[];let t=t0;for(const l of c){const d=/[,.!?]/.test(l)?.16:l===' '?.035:1/cps;a.push(t);t+=d;b.push(t)}return trilha({characters:c,character_start_times_seconds:a,character_end_times_seconds:b})}
