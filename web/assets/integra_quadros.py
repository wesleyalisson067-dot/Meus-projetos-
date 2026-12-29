# Liga no jogo os quadros novos do herói (heroi/quadros.json) e os moradores (moradores/).
# Uso: python3 assets/integra_quadros.py [caminho do index.html]. Pode rodar de novo depois de regerar os quadros.
import json, os, re, sys
D=os.path.dirname(os.path.abspath(__file__))
alvo=sys.argv[1] if len(sys.argv)>1 else os.path.join(D,'..','index.html')
s=open(alvo,encoding='utf-8').read()
def lê(p): return json.dumps(json.load(open(os.path.join(D,p))),separators=(',',':'))
QUADROS='const QUADROS='+lê('heroi/quadros.json')+';'
MOR='const MOR='+lê('moradores/moradores.json')+';'
s,n=re.subn(r'const QUADROS=\{.*?\};',lambda m:QUADROS,s,count=1); assert n==1,'QUADROS'
if 'function recolorUp(' in s:  # já integrado: só atualiza os dados
    s,n=re.subn(r'const MOR=\{.*?\}\};',lambda m:MOR,s,count=1); assert n==1,'MOR'
    open(alvo,'w',encoding='utf-8').write(s); print('dados atualizados'); sys.exit()
def troca(a,b):
    global s
    assert s.count(a)==1,f'trecho não encontrado (ou repetido): {a[:70]}'
    s=s.replace(a,b)

# quadros deitados: o jogo desgira, pinta a aparência em pé e gira de volta
troca("return HEROF_CV[name]=c}\n  const im=HEROF_IMG[f]",
"""const r=QUADROS[f.slice(2)][11];if(!r)return HEROF_CV[name]=c;
    const u=document.createElement('canvas');u.width=h;u.height=w;const g=u.getContext('2d');if(r===90){g.translate(h,0);g.rotate(Math.PI/2)}else{g.translate(0,w);g.rotate(-Math.PI/2)}g.drawImage(c,0,0);return HEROF_CV[name]=u}
  const im=HEROF_IMG[f]""")
troca("function recolor(name,o){","""HEROF.hero_sleep='q_sleep1';HEROF.hero_dead='q_die9';
const rotCache=new WeakMap();
function recolor(name,o){
  const f=HEROF[name],r=f&&f.startsWith('q_')&&QUADROS[f.slice(2)][11],c=recolorUp(name,o);if(!r||!c)return c;
  let v=rotCache.get(c);if(v)return v;v=document.createElement('canvas');v.width=c.height;v.height=c.width;const g=v.getContext('2d');
  if(r===90){g.translate(0,c.width);g.rotate(-Math.PI/2)}else{g.translate(c.height,0);g.rotate(Math.PI/2)}g.drawImage(c,0,0);rotCache.set(c,v);return v}
function recolorUp(name,o){""")
troca("lying=name==='hero_dead'||name==='hero_sleep',","lying=false,")

# poses
troca("o.pose=null;const K=st.kind","o.pose=null;o.hand=null;const K=st.kind")
troca("if(K==='dead')return H('dead');if(K==='sleep')return H('sleep');",
"""const Q=(a,i)=>{const n=a+i,v=QUADROS[n],art=H('q_'+n);o.pose=null;if(v.length>12&&!v[11])o.hand=v.slice(12);return art},F=(a,k)=>Q(a,Math.min(8,Math.floor(k*8))+1);
  if(K==='dead')return Q('die',R&&R.pl.dead?Math.max(1,Math.min(9,Math.floor((CFG.respawn-R.pl.deadT)*9)+1)):9);
  if(K==='sleep')return Q('sleep',Math.floor(t*2.5)%8+1);
  if(K==='eat'||K==='drink')return F(K,p);""")
a=s.index("  if(K==='chop'){"); b=s.index("  if(K==='move'){ // 8 quadros")
s=s[:a]+"""  if(K==='chop')return F(st.mine?'mine':'chop',p);
  if(K==='shoot')return F('cast',p);
  if(K==='build')return F('build',(t*1.6+st.ph)%1);
  if(K==='pickup')return F('pickup',p);
"""+s[b:]
troca("pickup:'pickup'})[pl.atkKind]","pickup:'pickup',eat:'eat',drink:'drink'})[pl.atkKind]")
troca("pl.atkKind=best&&!best.isC?'chop':'attack';","pl.atkKind=best&&!best.isC?'chop':'attack';if(pl.atkKind==='chop')pl.atkAnim=.4;")
troca("invTake(S.inv,i,1);if(f.ret)","invTake(S.inv,i,1);R.pl.atkAnim=.8;R.pl.atkKind=(f.th&&!f.hu)||/water|potion|elixir|tonic|juice|brew/.test(s.id)?'drink':'eat';if(f.ret)")

# ferramenta na mão dos quadros novos
troca("st.jp=pl.dodge>0?1-pl.dodge/CFG.dodgeTime:0;\n  // com uma espada",
"st.jp=pl.dodge>0?1-pl.dodge/CFG.dodgeTime:0;st.mine=!!(held()&&ITEMS[held().id].tool?.type==='pickaxe');\n  // com uma espada")
troca("['dead','sleep','hurt','pickup','build'].includes(fr)&&!swordSet;","['dead','sleep','hurt','pickup','build','eat','drink'].includes(fr)&&!swordSet&&!_o.hand;")
troca("  if(bakedAtk)drawWeapon(","""  if(_o.hand&&!swordSet){const d=h&&ITEMS[h.id],id=fr==='build'?'hammer':(fr==='chop'&&d&&(d.tool||d.weapon))||(fr==='shoot'&&d?.weapon?.ranged)?h.id:null;
    if(id&&ITEMS[id])handTool(id,art,P.x,y,flip,_o.hand)}
  if(bakedAtk)drawWeapon(""")

# moradores
troca("function drawNpc(n,t){",MOR+"""
const MORSHEET=new Image();MORSHEET.src='assets/moradores/moradores.png';
const morCache={},MORQ={elder:'ancia',merchant:'mercador',guard:'guarda',villager:'aldeao'};
function handTool(id,art,x,y,flip,hand){
  const ic=weaponArt(id);if(!ic)return;const k=(ITEMS[id].ic?26:36)/Math.max(ic.width,ic.height),w=ic.width*k,h=ic.height*k;
  ctx.save();ctx.translate(Math.round(x*D),Math.round(y*D));if(flip)ctx.scale(-1,1);
  ctx.translate(Math.round(hand[0]+(art._pad||0)-art.width/2),Math.round(hand[1]-art.height));ctx.rotate(hand[2]*Math.PI/180-Math.PI/4);ctx.drawImage(ic,-w*.22,-h*.82,w,h);ctx.restore()}
function morCanvas(name,look){
  const L=look||{},key=name+'|'+L.cloth+'|'+L.hair+'|'+L.skin;if(morCache[key])return morCache[key];
  const [x,y,w,h]=MOR.q[name],[c,g]=cvs(w,h);g.drawImage(MORSHEET,x,y,w,h,0,0,w,h);
  const map={},put=(k,ramp,at)=>{if(RAMP[ramp])MOR.pal[k].forEach((col,i)=>map[hex2(col).join()]=hex2(RAMP[ramp][i+at]))};
  if(name.startsWith('aldeao')){put('tunica',L.cloth,0);put('cabelo',L.hair,0)}put('pele',L.skin,1);
  const img=g.getImageData(0,0,w,h),d=img.data;for(let i=0;i<d.length;i+=4){const to=d[i+3]&&map[d[i]+','+d[i+1]+','+d[i+2]];if(to){d[i]=to[0];d[i+1]=to[1];d[i+2]=to[2]}}
  g.putImageData(img,0,0);return morCache[key]=c}
function drawMorador(n,t){
  const who=!n.who&&MORQ[n.role];if(!who||!MORSHEET.complete||!MORSHEET.naturalWidth)return false;
  let mode='idle',i=Math.floor(t*3+n.x*.1)%4;const busy=!n.moving&&n.act&&n.act!=='pickup';
  if(n.atk>0){mode='work';i=Math.floor((1-n.atk/.25)*8)}
  else if(n.moving||n.mv>.15){mode='walk';i=Math.floor((((n.walk%2)+2)%2)*4)}
  else if(busy){mode='work';i=Math.floor(((t*1.1+n.lag)%1)*8)}
  else if((who==='ancia'||who==='mercador')&&Math.floor((t+n.x)/7)%2){mode='work';i=Math.floor(t*6)}
  const name=who+'_'+mode+(((i%(mode==='idle'?4:8))+(mode==='idle'?4:8))%(mode==='idle'?4:8)+1),art=morCanvas(name,n.look),flip=n.face<0,y=n.y+5;
  shadow(n.x+1,n.y+3,n.kid?6:9);
  ctx.save();if(n.kid){const X=n.x*D,Y=y*D;ctx.translate(X,Y);ctx.scale(.72,.72);ctx.translate(-X,-Y)}
  blit(art,n.x,y,flip);
  const hand=MOR.q[name].slice(4);
  if(who==='aldeao'&&hand.length)handTool(n.job?(n.job==='farm'?'hoe':n.job==='build'?'hammer':'axe'):(n.r&&n.r.prof&&PROFS[n.r.prof].tool)||'hoe',art,n.x,y,flip,hand);
  ctx.restore();return true}
function drawNpc(n,t){""")
a=s.index("  const art=humPose(n.look,st,t);if(!art)return;\n  const flip=n.face<0"); b=s.index("  if(n.job&&n.carry){")
s=s[:a]+"  if(!drawMorador(n,t)){\n"+s[a:b]+"  }\n"+s[b:]
open(alvo,'w',encoding='utf-8').write(s); print('integrado em',alvo)
