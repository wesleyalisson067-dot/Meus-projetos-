const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');(async()=>{const R='/home/user/Meus-projetos-/vagalume',errs=[];
const T={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'},sv=http.createServer((q,r)=>{const f=path.join(R,q.url.split('?')[0]);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(d)})}).listen(8123);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),x=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),p=await x.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8123/3d.html');await p.evaluate(()=>navigator.serviceWorker.ready);const c=await x.newCDPSession(p);
const m=await c.send('Page.getAppManifest');console.log('manifesto',m.url,m.errors);console.log('instalável, impedimentos:',JSON.stringify((await c.send('Page.getInstallabilityErrors')).installabilityErrors));
sv.close();sv.closeAllConnections();await p.reload();console.log('sem servidor:',await p.title(),await p.evaluate(()=>!!window.vagalume));
await p.tap('#play');await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/land.png'});await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);console.log('girou, jogando:',await p.evaluate(()=>[vagalume.playing,innerWidth,document.getElementById('c').width]));
await p.evaluate(()=>vagalume.pause());console.log('pausa',await p.evaluate(()=>!vagalume.playing));
const f=await b.newPage();const fe=[];f.on('pageerror',e=>fe.push(e.message));f.on('console',m=>m.type()==='error'&&fe.push(m.text()));await f.goto('file://'+R+'/3d.html');await f.waitForTimeout(500);console.log('arquivo solto, erros:',fe);
console.log('erros',errs);await b.close()})()
