// uso: node render.cjs <ids separados por vírgula> still|video [quadros]   -> out/
const{chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process');
const ids=process.argv[2].split(','),mode=process.argv[3]||'still',N=+(process.argv[4]||96);
(async()=>{const s=http.createServer((q,a)=>{const f=path.join(__dirname,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':{html:'text/html',js:'text/javascript',json:'application/json'}[f.split('.').pop()]||''});a.end(fs.readFileSync(f))}).listen(0);await new Promise(r=>s.on('listening',r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});p.on('console',m=>m.type()==='error'&&console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${s.address().port}/`);await p.waitForFunction(()=>window.ready,null,{timeout:60000});
const grab=async(t,cam)=>{const[e,d]=await p.evaluate(([t,cam])=>{const e=frame(t,cam);return[e,document.querySelector('canvas').toDataURL('image/jpeg',.95)]},[t,cam]);return[e,Buffer.from(d.split(',')[1],'base64')]};
for(const id of ids){await p.evaluate(i=>load(i),id);fs.mkdirSync('out',{recursive:true});
 if(mode==='still'){const ts=[[0],[.25],[.5],[.5,[38,9,2]],[.5,[-14,12,-30]],[0,[38,9,2]]];for(let i=0;i<ts.length;i++){const[e,j]=await grab(...ts[i]);fs.writeFileSync(`out/${id}_${i}.jpg`,j);if(i<3&&Math.max(...e)>.08)console.log(id,i,e.map(x=>x.toFixed(2)).join())}}
 else{const f=cp.spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-i','-','-c:v','libx264','-crf','21','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart','-an',`out/${id}.mp4`],{stdio:['pipe','inherit','inherit']});for(let i=0;i<N;i++)f.stdin.write((await grab(i/N))[1]);f.stdin.end();await new Promise(r=>f.on('close',r));console.log(id,fs.statSync(`out/${id}.mp4`).size)}}
await b.close();s.close()})()
