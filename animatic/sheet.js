const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:720,height:1280}});
 p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
 await p.goto('file://'+process.cwd()+'/index.html');await p.evaluate(()=>window.READY);
 const info=await p.evaluate(()=>({d:window.SHOTS,fs:FS}));console.log(JSON.stringify(info));
 let acc=0;const pts=[];info.d.forEach((d,i)=>{pts.push([i,acc+d*info.fs*0.45]);acc+=d*info.fs});
 const sel=process.argv[2]?process.argv[2].split(',').map(Number):pts.map(x=>x[0]);
 for(const i of sel){const T=pts[i][1];await p.evaluate(T=>frame(T),T);await p.locator('#c').screenshot({path:`/tmp/claude-0/s/606887859580/scratchpad/frames/sh${String(i).padStart(2,'0')}.png`})}
 await b.close()})();
