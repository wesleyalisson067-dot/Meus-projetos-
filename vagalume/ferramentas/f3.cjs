require('./base.cjs')({width:844,height:390},async(p,put,run,shot)=>{
 await p.evaluate(()=>{window.G={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[G];window.bt=(k,v)=>{G.buttons[k]={pressed:v,value:+v}}});
 for(let i=0;i<4;i++){await p.evaluate(()=>bt(13,true));await p.waitForTimeout(250);await p.evaluate(()=>bt(13,false));await p.waitForTimeout(250);console.log(await p.evaluate(()=>document.activeElement.id||document.activeElement.innerText.slice(0,15)))}
 await p.evaluate(()=>{const v=vagalume,g={t:30,h:'mare',a:[3],p:[]};const b=[0,379,0];for(let i=0;i<150;i++)g.p.push(...(i?[4,2,-6]:[30,395,-60]));localStorage.setItem('vagalume3d-fantasmas',JSON.stringify({'0:0':g}))});await p.reload();await p.waitForTimeout(500);
 await p.evaluate(()=>{const v=vagalume;v.opt.ctl='joystick';v.jogar('fase',0);v.modo.andou=true;v.yaw=-.4;v.pitch=.05;for(let i=0;i<50;i++)v.update(1/60);v.yaw=-.4;v.update(1/60);v.draw()});await shot('f3');
 await p.evaluate(()=>{vagalume.pause();vagalume.mostra('ajustes')});await p.waitForTimeout(300);await shot('f3b')},true);
