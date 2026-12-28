// node clipe.js still T1,T2 prefixo   |   node clipe.js clip saida.mp4 [processos]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{spawn,execSync}=require('child_process');
const [,,modo,a1,a2]=process.argv,W=path.join(__dirname,'../www'),ROT=process.env.ROTEIRO?JSON.parse(fs.readFileSync(process.env.ROTEIRO)):null,FIM=ROT?ROT.cenas.at(-1).fim:10.4;
const abre=async()=>{const s=http.createServer((q,r)=>{const f=path.join(W,path.basename(q.url.split('?')[0])||'index.html');fs.existsSync(f)?r.end(fs.readFileSync(f)):(r.statusCode=404,r.end())}).listen(0);
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>m.type()=='error'&&console.error(m.text()));p.on('pageerror',e=>console.error(e));
 await p.goto(`http://localhost:${s.address().port}/index.html`);await p.evaluate(()=>init3());if(ROT)await p.evaluate(r=>roteiro(r),ROT);return{p,fecha:async()=>{await b.close();s.close()},q:async t=>Buffer.from(await p.evaluate(t=>{quadro(t);return jpg()},t),'base64')}};
(async()=>{if(modo=='still'){const x=await abre();for(const t of a1.split(',').map(Number))fs.writeFileSync(`${a2}-${t}.jpg`,await x.q(t));await x.fecha();return}
 const n=+(a2||3),N=Math.round(FIM*30),t0=Date.now(),partes=[];
 await Promise.all([...Array(n)].map(async(_,k)=>{const x=await abre(),i0=Math.round(N*k/n),i1=Math.round(N*(k+1)/n),f=`${a1}.${k}.mp4`;partes[k]=f;
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',f],{stdio:['pipe','inherit','inherit']});
  // aquece cabelo e molas 20 quadros antes da emenda
  for(let i=Math.max(0,i0-20);i<i1;i++){if(i<i0){await x.p.evaluate(t=>quadro(t),i/30);continue}if(!ff.stdin.write(await x.q(i/30)))await new Promise(r=>ff.stdin.once('drain',r))}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));await x.fecha()}));
 fs.writeFileSync(a1+'.txt',partes.map(f=>`file '${path.resolve(f)}'`).join('\n'));execSync(`ffmpeg -y -v error -f concat -safe 0 -i ${a1}.txt -c copy -movflags +faststart ${a1}`);for(const f of[...partes,a1+'.txt'])fs.unlinkSync(f);
 const s=(Date.now()-t0)/1000;console.log(JSON.stringify({quadros:N,processos:n,total_s:s,s_por_quadro:+(s/N).toFixed(3)}))})();
