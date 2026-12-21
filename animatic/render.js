const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
const OUT=process.argv[2]||'/tmp/claude-0/s/606887859580/scratchpad/anim_noaudio.mp4';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:720,height:1280}});
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+process.cwd()+'/index.html');await p.evaluate(()=>window.READY);
 const ev=await p.evaluate(()=>{let acc=0,ev=[];for(const s of SH){for(const f of(s.fx||[])){if(['impact','neg'].includes(f.k))ev.push(['hit',acc+f.t0*FS]);if(['slash','proj'].includes(f.k))ev.push(['wh',acc+f.t0*FS])}ev.push(['cut',acc]);acc+=s.d*FS}return ev});
 fs.writeFileSync('events.json',JSON.stringify(ev));
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-i','-','-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p',OUT],{stdio:['pipe','inherit','inherit']});
 const N=70*24;const el=p.locator('#c');
 for(let i=0;i<N;i++){await p.evaluate(T=>frame(T),i/24);const buf=await el.screenshot({type:'png'});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%240===0)console.log('frame',i)}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done')})();
