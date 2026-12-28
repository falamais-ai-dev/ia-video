// node ver.js nomes saida : corpo e rosto de cada modelo lado a lado
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const [,,names,out]=process.argv,W=path.join(__dirname,'../www');
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(W,path.basename(q.url.split('?')[0])||'index.html');fs.existsSync(f)?r.end(fs.readFileSync(f)):(r.statusCode=404,r.end())}).listen(0);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.error(e));
await p.goto(`http://localhost:${s.address().port}/index.html`);await p.evaluate(n=>init(n),names.split(','));const l=[];
for(let i=0;i<names.split(',').length;i++)for(const [k,a,o,f] of [['c',[.5,1.2,4],[0,.85,0],30],['r',[.15,1.5,1.3],[0,1.42,0],28]]){await p.evaluate(([i,a,o,f])=>ver(i,a,o,f),[i,a,o,f]);const n=`/tmp/v${i}${k}.jpg`;fs.writeFileSync(n,Buffer.from(await p.evaluate(()=>jpg()),'base64'));l.push([k,n])}
await b.close();s.close();const c=l.filter(x=>x[0]=='c').map(x=>x[1]),r=l.filter(x=>x[0]=='r').map(x=>x[1]),n=c.length;
const F=[...c,...r];execSync(`ffmpeg -v error -y ${F.map(f=>'-i '+f).join(' ')} -filter_complex "${n>1?F.slice(0,n).map((_,i)=>`[${i}]`).join('')+`hstack=${n}[a];`+F.slice(0,n).map((_,i)=>`[${i+n}]`).join('')+`hstack=${n}[b];[a][b]vstack`:'hstack'},scale=2000:-1" ${out}`)})();
