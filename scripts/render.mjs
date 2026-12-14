import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const [mode='still',file='scene.json',start,stop]=process.argv.slice(2);
if(!['still','check','frames','video'].includes(mode))throw Error('still | check | frames | video');
const raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),c=JSON.parse(raw);
const {width=1920,height=1080,fps=30,seconds=5}=c;
const n=Math.round(fps*seconds),lo=Number(start??0),hi=Number(stop??n-1);
if(![width,height,fps,n,lo,hi].every(Number.isInteger)||Math.min(width,height,fps,n)<1||width%2||height%2||lo<0||hi>=n||lo>hi)throw Error('Invalid dimensions, fps or frame range');
if(mode==='video'&&start!=null)throw Error('Use frames for partial updates');
if(!['room','studio','road','forest','city','valley'].includes(c.preset??'studio'))throw Error('Unknown preset');
if(c.preset==='city'&&c.road?.bend)throw Error('City only supports straight roads');
if(c.road&&(!(c.road.width==null||c.road.width>1)||!Number.isInteger(c.road.lanes??2)||(c.road.lanes??2)<1||(c.road.lanes??2)>12))throw Error('Invalid road');
const root=fs.realpathSync('.'),out=path.join('out',path.parse(file).name);
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{
  try{
    const url=decodeURIComponent(req.url.split('?')[0]);
    if(url==='/scene.json'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(raw)}
    const f=fs.realpathSync(path.resolve(root,'.'+url)),rel=path.relative(root,f);
    if(rel.startsWith('..')||path.isAbsolute(rel)||!fs.statSync(f).isFile())throw Error();
    res.writeHead(200,{'Content-Type':types[path.extname(f)]??'application/octet-stream'});
    fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404);res.end()}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;
try{
  const args=c.gpu?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  const channel=process.env.BROWSER_CHANNEL??(fs.existsSync(chromium.executablePath())?undefined:'chrome');
  browser=await chromium.launch({args,channel});
  const page=await browser.newPage({viewport:{width,height}});
  const origin='http://127.0.0.1:'+server.address().port;
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  page.on('pageerror',e=>console.error(e.message));
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
  await page.waitForFunction(()=>window.report||window.failed,null,{timeout:120000});
  const report=await page.evaluate(()=>{if(window.failed)throw Error(window.failed);return window.report});
  async function save(t,name){
    const data=await page.evaluate(t=>{window.frame(t);return document.querySelector('canvas').toDataURL().split(',')[1]},t);
    fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
  }
  if(mode==='check'||mode==='still'){
    report.samples=[];
    for(const t of mode==='check'?[0,.25,.5,.75,1]:[.5]){
      const visibility=report.models.length?await page.evaluate(t=>window.check(t),t):[];
      report.samples.push({t,visibility});
      await save(t,mode==='check'?'check-'+t:'still');
    }
    fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(report,null,2));console.log(report.samples.map(s=>JSON.stringify(s)),report.overlaps);
  }else{
    fs.mkdirSync(path.join(out,'frames'),{recursive:true});
    for(let i=lo;i<=hi;i++)await save(n===1?.5:i/(n-1),'frames/'+String(i).padStart(6,'0'));
    if(mode==='video'){
      const ff=spawnSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',path.join(out,'frames','%06d.png'),'-frames:v',String(n),'-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'scene.mp4')],{stdio:'inherit'});
      if(ff.status!==0)throw ff.error??Error('FFmpeg failed');
    }
  }
  console.log(out);
}finally{await browser?.close();server.close()}
