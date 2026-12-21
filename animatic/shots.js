// ===== roteiro: cada plano = câmera + poses + efeitos =====
S({d:3.6,name:'Abertura: ruínas ao pôr do sol',
 cam:[cm(0,0,-110,.62),cm(3.6,0,-120,.76,0,0,'lin')],
 K:[kk(0,'idleK',-300),kk(3.6,'idleK',-290,{e:'lin',py:3})],H:[hh(0,'idleH',300),hh(3.6,'idleH',296,{e:'lin',py:2})],fx:[]});
S({d:2.2,name:'Olhos vermelhos do guerreiro',
 cam:[cm(0,296,-270,2.9),cm(2.2,296,-272,3.5,0,5,'lin')],
 K:[kk(0,'idleK',-290)],H:[hh(0,'idleH',296),hh(1.1,'idleH',296,{eye:1,aura:.3}),hh(2.2,'idleH',296,{eye:1,aura:1,e:'lin'})],
 fx:[{k:'flash',t0:1.1,d:.25,c:'rgba(255,40,40,',a:.45},{k:'speed',t0:1.5,t1:2.2,a:.35}],txt:[{t0:.25,t1:2.1,s:'Já acabou?'}]});
S({d:2.0,name:'Cavaleiro responde',
 cam:[cm(0,-290,-285,2.8),cm(2,-290,-285,3.2,0,3,'lin')],
 K:[kk(0,'idleK',-290,{glow:0}),kk(2,'idleK',-290,{glow:1,e:'lin'})],H:[hh(0,'idleH',296)],
 fx:[{k:'flash',t0:.1,d:.18,a:.3}],txt:[{t0:.15,t1:1.9,s:'Ainda não!|Esta espada não quebra!'}]});
{const fx=[{k:'speed',t0:0,t1:2.4,a:.5,m:'h'},...dusts(-300,90,.1,2.2,.18)];
 S({d:2.4,name:'Investida do cavaleiro',
 cam:[cm(0,-170,-110,.85),cm(2.4,150,-110,1.0,0,3,'lin')],
 K:runKF(0,-300,90,0,2.4,.16,(t,n,x)=>kk(t,n,x,{e:'lin',glow:1})),
 H:[hh(0,'idleH',300),hh(1.4,'slashBack',300,{e:'out'})],fx});}
S({d:2.0,name:'Golpe vertical e esquiva',
 cam:[cm(0,140,-130,1.15),cm(.55,140,-130,1.15),cm(.65,160,-120,1.25,0,14,'snap'),cm(2,170,-120,1.3,0,0,'lin')],
 K:[kk(0,'windup',-10),kk(.5,'windup',-10,{e:'lin'}),kk(.62,'slashDown',20,{e:'snap'}),kk(2,'slashDown',22,{e:'lin'})],
 H:[hh(0,'idleH',300),hh(.35,'dodge',330,{e:'snap'}),hh(.62,'dodge',392),hh(1.3,'slashBack',380)],
 fx:[{k:'impact',t0:.62,x:318,y:-10,s:160},{k:'ring',t0:.62,x:318,y:-6,s:260},{k:'crack',t0:.62,x:318,y:4,n:6,d:.35},{k:'dust',t0:.62,x:318,y:0,n:8},{k:'flash',t0:.62,d:.15,a:.7},{k:'speed',t0:.55,t1:.9,a:.6}]});
S({d:2.4,name:'Contra-ataque: investida em três cortes',
 cam:[cm(0,110,-120,1.2),cm(.5,110,-120,1.2),cm(2.4,110,-125,1.28,0,6,'lin')],gh:{H:5},
 K:[kk(0,'guardK',-10),kk(.8,'guardK',-24),kk(1.05,'guardK',-12),kk(1.3,'guardK',-28),kk(1.7,'guardK',-34)],
 H:[hh(0,'slashBack',380),hh(.5,'dashLow',300,{e:'snap'}),hh(.78,'slashH',222,{e:'snap'}),hh(1.02,'slashDiagUp',212,{e:'snap'}),hh(1.28,'slashDiagEnd',206,{e:'snap'}),hh(1.55,'slashH',200,{e:'snap'}),hh(2.4,'slashBack',200)],
 fx:[{k:'speed',t0:.45,t1:.8,a:.55,m:'h'},
  {k:'slash',t0:.78,x:186,y:-110,r:120,a0:200,a1:340,c:'#d9b8ff',w:40},{k:'sparks',t0:.8,x:190,y:-110},{k:'flash',t0:.8,d:.1,a:.5},
  {k:'slash',t0:1.02,x:186,y:-110,r:130,a0:330,a1:190,c:'#ffffff',w:36},{k:'sparks',t0:1.04,x:190,y:-120},
  {k:'slash',t0:1.28,x:186,y:-110,r:140,a0:160,a1:360,c:'#d9b8ff',w:44},{k:'sparks',t0:1.3,x:188,y:-100},{k:'flash',t0:1.3,d:.1,a:.5},
  {k:'slash',t0:1.55,x:186,y:-110,r:120,a0:180,a1:360,c:'#ffffff',w:36},{k:'sparks',t0:1.58,x:188,y:-115},{k:'impact',t0:1.58,x:192,y:-110,s:120}]});
S({d:2.2,name:'Golpe de escudo: guerreiro é lançado',
 cam:[cm(0,150,-120,1.1),cm(.45,150,-120,1.1),cm(.55,190,-120,1.1,0,16,'snap'),cm(1.2,400,-150,.95,0,0,'out'),cm(2.2,430,-130,.95,0,0,'lin')],
 K:[kk(0,'guardK',-30),kk(.3,'guardK',-30,{e:'lin'}),kk(.42,'bash',20,{e:'snap'}),kk(2.2,'bash',24,{e:'lin'})],
 H:[hh(0,'slashDiagEnd',200),hh(.42,'slashDiagEnd',206,{e:'lin'}),hh(.55,'hit',270,{e:'snap'}),hh(1.0,'hit',480,{air:90,rot:-40,e:'lin'}),hh(1.22,'hit',518,{air:30,rot:-85,e:'in'}),hh(1.5,'down',530,{e:'out'})],col:{x:545,tb:1.2},
 fx:[{k:'impact',t0:.45,x:190,y:-120,s:170},{k:'ring',t0:.45,x:190,y:-110,s:300},{k:'flash',t0:.45,d:.18,a:.8},{k:'speed',t0:.5,t1:1.1,a:.6,m:'h'},
  {k:'impact',t0:1.22,x:520,y:-170,s:190},{k:'dust',t0:1.22,x:530,y:0,n:9},{k:'flash',t0:1.22,d:.15,a:.7},{k:'ring',t0:1.22,x:520,y:0,s:320}]});
S({d:2.6,name:'Guerreiro caído levanta',theme:'dark',
 cam:[cm(0,410,-60,1.5,0,0),cm(2.6,430,-110,1.35,0,2,'lin')],
 K:[kk(0,'walkA',60),kk(.5,'walkB',110,{e:'lin'}),kk(1.0,'walkA',160,{e:'lin'}),kk(1.5,'walkB',210,{e:'lin'}),kk(2.1,'walkA',250,{e:'lin'}),kk(2.6,'idleK',270,{e:'lin',glow:1})],
 H:[hh(0,'down',530),hh(.9,'kneel',520,{e:'io'}),hh(1.7,'rise',510,{e:'io',aura:.5,eye:1}),hh(2.6,'rise',505,{e:'lin',aura:.9,eye:1,py:24})],col:{x:545,tb:-5},
 fx:[{k:'dust',t0:.2,x:520,y:0,n:4}],txt:[{t0:.9,t1:2.5,s:'Isso... é tudo?'}]});
S({d:2.0,name:'Chute com câmera em órbita',
 cam:[cm(0,330,-120,1.3,-.1),cm(.7,330,-120,1.4,0,10,'out'),cm(2,340,-120,1.45,.12,0,'lin')],
 K:[kk(0,'walkB',200),kk(.5,'walkA',230,{e:'lin'}),kk(.65,'kick',240,{e:'snap'}),kk(1.3,'kick',240,{e:'lin'}),kk(1.8,'idleK',240,{e:'out'})],
 H:[hh(0,'rise',405,{aura:.9,eye:1,py:24}),hh(.7,'hit',430,{aura:.9,e:'snap'}),hh(1.05,'hit',520,{rot:-70,air:70,e:'lin'}),hh(1.55,'down',560,{e:'in'})],
 fx:[{k:'impact',t0:.7,x:420,y:-110,s:150},{k:'sparks',t0:.7,x:420,y:-110},{k:'flash',t0:.7,d:.15,a:.7},{k:'speed',t0:.65,t1:1.2,a:.5},{k:'dust',t0:1.55,x:560,y:0,n:6}]});
S({d:2.2,name:'Ombro: o cavaleiro avança em cima dele',
 cam:[cm(0,250,-100,.95),cm(1.0,300,-100,1.0),cm(2.2,360,-110,1.1,0,0,'lin')],gh:{},
 K:[kk(0,'idleK',60),kk(.45,'tackle',100,{e:'snap'}),kk(1.1,'tackle',280,{e:'lin'}),kk(2.2,'idleK',300,{e:'out'})],
 H:[hh(0,'kneel',440),hh(.5,'rise',440,{aura:1,eye:1}),hh(1.1,'stagger',440,{aura:1,eye:1,e:'snap'}),hh(1.5,'hit',480,{e:'snap'}),hh(2.2,'kneel',500,{e:'out'})],
 fx:[{k:'speed',t0:.4,t1:1.2,a:.5,m:'h'},...dusts(100,280,.45,1.1,.15),{k:'impact',t0:1.12,x:430,y:-100,s:140}]});
S({d:2.8,name:'Energia roxa cortada ao meio',
 cam:[cm(0,280,-140,.9),cm(1.55,280,-140,.95,0,0,'lin'),cm(1.65,260,-140,1.1,0,18,'snap'),cm(2.8,260,-140,1.1,0,0,'out')],
 K:[kk(0,'idleK',60),kk(.9,'windup',60,{glow:1}),kk(1.5,'windup',60,{glow:1,e:'lin'}),kk(1.65,'slashDown',70,{e:'snap',glow:1}),kk(2.8,'slashDown',72,{e:'lin',glow:1})],
 H:[hh(0,'recover',480),hh(.5,'recover',480,{e:'lin'}),hh(.95,'energy',480,{e:'snap'}),hh(2.8,'energy',480,{e:'lin',aura:.6})],
 fx:[{k:'flash',t0:.95,d:.2,c:'rgba(180,90,255,',a:.7},{k:'proj',t0:1.0,t1:1.62,x0:420,x1:250,y0:-140,y1:-140,s:150},
  {k:'split',t0:1.66,x:250,y:-140,s:150},{k:'impact',t0:1.66,x:250,y:-140,s:220},{k:'flash',t0:1.66,d:.25,a:.9},{k:'ring',t0:1.66,x:250,y:-100,s:380,c:'rgba(200,140,255,'}]});
S({d:2.6,name:'Prensado contra o muro',wall:640,
 cam:[cm(0,330,-120,.95),cm(.7,330,-120,1.0),cm(1.5,500,-170,1.3,0,0,'io'),cm(1.62,520,-190,1.4,0,16,'snap'),cm(2.6,570,-250,2.2,0,0,'io')],
 K:[kk(0,'idleK',60),kk(.45,'lunge',240,{e:'snap'}),kk(.75,'grab',330,{e:'out'}),kk(1.5,'grab',468,{e:'io'}),kk(2.6,'grab',470,{e:'lin'})],
 H:[hh(0,'recover',480),hh(.7,'hit',500,{e:'out'}),hh(1.0,'pinned',560,{e:'io'}),hh(1.5,'pinned',624,{e:'io'}),hh(2.6,'pinned',626,{e:'lin',eye:.6})],
 fx:[{k:'speed',t0:.4,t1:.8,a:.5,m:'h'},{k:'impact',t0:1.5,x:640,y:-170,s:200},{k:'crack',t0:1.5,x:640,y:-170,n:9,d:.4,wall:1},{k:'flash',t0:1.5,d:.18,a:.7},{k:'dust',t0:1.5,x:640,y:0,n:8}],
 txt:[{t0:1.75,t1:2.55,s:'Fique no chão.'}]});
S({d:2.4,name:'A aura explode',wall:640,theme:'dark',
 cam:[cm(0,626,-265,3.0,0,0),cm(1.6,626,-265,3.4,0,3,'lin'),cm(1.62,626,-265,2.2,0,24,'snap'),cm(2.4,626,-230,1.6,0,0,'out')],
 K:[kk(0,'grab',470)],
 H:[hh(0,'pinned',626,{eye:.6}),hh(.9,'pinned',626,{eye:1,aura:.7,e:'lin'}),hh(1.6,'pinned',626,{eye:1,aura:1,e:'lin'}),hh(1.9,'charge',626,{e:'snap'})],
 fx:[{k:'neg',t0:1.6,d:.12},{k:'flash',t0:1.7,d:.4,a:.95},{k:'speed',t0:1.7,t1:2.4,a:.65},{k:'ring',t0:1.7,x:626,y:-120,s:420,c:'rgba(190,120,255,'}],
 txt:[{t0:.35,t1:1.55,s:'Ainda... não.'}]});
S({d:2.2,name:'Disparada: o cavaleiro recua pela primeira vez',theme:'dark',
 cam:[cm(0,480,-110,.8),cm(.7,480,-110,.85),cm(2.2,360,-110,1.0,0,5,'lin')],gh:{H:6},
 K:[kk(0,'grab',470),kk(.3,'stagger',440,{e:'snap'}),kk(.95,'guardK',430,{e:'out'}),kk(1.1,'stagger',360,{e:'snap'}),kk(2.2,'guardK',340,{e:'out'})],
 H:[hh(0,'charge',626),hh(.45,'dashLow',580,{e:'snap'}),hh(.95,'slashH',488,{e:'snap'}),hh(1.3,'slashDiagUp',430,{e:'snap'}),hh(2.2,'slashBack',420,{e:'out'})],
 fx:[{k:'speed',t0:.4,t1:1.0,a:.6,m:'h'},{k:'slash',t0:.95,x:450,y:-120,r:150,a0:190,a1:350,c:'#d9b8ff',w:46},{k:'impact',t0:.98,x:455,y:-120,s:170},{k:'sparks',t0:.98,x:455,y:-120},{k:'flash',t0:.98,d:.15,a:.7},{k:'ring',t0:.98,x:455,y:-60,s:300}]});
S({d:2.4,name:'Hero salta por cima do cavaleiro',
 cam:[cm(0,330,-120,.95,-.05),cm(.7,300,-220,.95,0,0,'io'),cm(1.3,260,-120,1.0,.08,10,'out'),cm(2.4,250,-120,1.1,0,0,'lin')],gh:{H:4},
 K:[kk(0,'guardK',300),kk(1.0,'guardK',300,{e:'lin'}),kk(1.1,'guardK',300,{f:-1}),kk(1.5,'stagger',292,{f:-1,e:'snap'}),kk(2.4,'guardK',270,{f:-1,e:'out'})],
 H:[hh(0,'slashBack',420),hh(.3,'jump',380,{e:'snap'}),hh(.65,'tuck',330,{rot:180,air:190,e:'out'}),hh(1.0,'flip',250,{rot:340,air:120,e:'in'}),hh(1.15,'slashH',230,{rot:360,e:'snap'}),hh(2.4,'slashH',228,{rot:360,e:'lin'})],
 fx:[{k:'speed',t0:.3,t1:1.0,a:.4},{k:'slash',t0:1.15,x:290,y:-120,r:130,a0:330,a1:190,c:'#d9b8ff',w:44},{k:'impact',t0:1.2,x:295,y:-120,s:160},{k:'sparks',t0:1.2,x:295,y:-120},{k:'flash',t0:1.2,d:.12,a:.6}]});
S({d:2.4,name:'Estocada e giro em volta da lâmina',
 cam:[cm(0,150,-120,1.05),cm(.6,160,-130,1.15,-.06,0),cm(1.3,130,-140,1.3,.06,0,'io'),cm(2.4,110,-125,1.2,0,6,'lin')],gh:{H:5},
 K:[kk(0,'guardK',40),kk(.45,'guardK',40,{e:'lin'}),kk(.55,'thrustK',90,{e:'snap'}),kk(1.7,'thrustK',95,{e:'lin'}),kk(2.4,'idleK',90,{e:'out'})],
 H:[hh(0,'idleH',330,{aura:.8,eye:1}),hh(.45,'dodge',320,{aura:.8,eye:1}),hh(.7,'jump',270,{rot:-120,e:'snap',aura:.8,eye:1}),hh(1.0,'tuck',200,{rot:-300,air:120,aura:.8,eye:1}),hh(1.3,'slashH',130,{rot:-360,aura:.8,eye:1,e:'snap'}),hh(2.4,'slashH',126,{rot:-360,aura:.8,eye:1,e:'lin'})],
 fx:[{k:'speed',t0:.55,t1:.9,a:.5},{k:'slash',t0:1.3,x:150,y:-110,r:150,a0:200,a1:350,c:'#d9b8ff',w:50},{k:'slash',t0:1.38,x:150,y:-120,r:120,a0:210,a1:340,c:'#fff',w:30},{k:'impact',t0:1.34,x:145,y:-120,s:170},{k:'flash',t0:1.34,d:.14,a:.7}]});
S({d:2.2,name:'Rasteira e salto do cavaleiro',
 cam:[cm(0,200,-90,1.1),cm(.9,200,-120,1.2,0,0,'out'),cm(2.2,200,-150,1.25,.05,8,'lin')],
 K:[kk(0,'guardK',60),kk(.5,'guardK',60,{e:'lin'}),kk(.7,'jump',70,{air:110,e:'snap'}),kk(1.0,'jump',75,{air:150,e:'out'}),kk(1.4,'slashDown',80,{air:20,e:'in'}),kk(2.2,'slashDown',80,{e:'lin'})],
 H:[hh(0,'dashLow',360),hh(.35,'dashLow',250,{e:'snap'}),hh(.62,'kick',150,{rot:75,py:90,e:'snap',aura:.8,eye:1}),hh(1.3,'kick',150,{rot:75,py:90,e:'lin',aura:.8,eye:1}),hh(1.55,'rise',160,{e:'out',aura:.8,eye:1})],
 fx:[{k:'speed',t0:.35,t1:.65,a:.5,m:'h'},{k:'dust',t0:.62,x:150,y:0,n:6},{k:'impact',t0:1.4,x:120,y:-10,s:150},{k:'crack',t0:1.4,x:120,y:4,n:5,d:.3},{k:'flash',t0:1.4,d:.12,a:.6}]});
S({d:2.4,name:'Mortal para trás e corte de energia',
 cam:[cm(0,260,-130,.9),cm(.9,280,-190,1.0,.06,0,'io'),cm(2.4,170,-140,1.1,0,8,'out')],
 K:[kk(0,'guardK',40),kk(1.45,'guardK',40,{e:'lin'}),kk(1.6,'stagger',16,{e:'snap'}),kk(2.4,'guardK',10,{e:'out'})],
 H:[hh(0,'idleH',340,{aura:.8,eye:1}),hh(.35,'flip',350,{rot:-180,air:150,e:'snap',aura:.8,eye:1}),hh(.8,'flip',370,{rot:-340,air:190,e:'out',aura:.8,eye:1}),hh(1.05,'energy',380,{rot:-360,air:120,e:'snap'}),hh(2.4,'energy',380,{rot:-360,e:'lin',air:0})],
 fx:[{k:'flash',t0:1.05,d:.2,c:'rgba(180,90,255,',a:.6},{k:'proj',t0:1.08,t1:1.55,x0:340,x1:60,y0:-260,y1:-190,s:130},{k:'impact',t0:1.58,x:50,y:-190,s:200},{k:'sparks',t0:1.58,x:50,y:-190},{k:'flash',t0:1.58,d:.18,a:.8},{k:'ring',t0:1.58,x:50,y:-150,s:300,c:'rgba(200,140,255,'}]});
S({d:2.2,name:'Onda de choque do escudo',
 cam:[cm(0,150,-90,1.0),cm(.9,150,-90,1.0),cm(1.0,160,-100,1.1,0,18,'snap'),cm(2.2,200,-120,1.0,0,0,'out')],
 K:[kk(0,'windup',0,{glow:1}),kk(.8,'windup',0,{e:'lin',glow:1}),kk(.95,'slashDown',20,{e:'snap',glow:1}),kk(2.2,'slashDown',24,{e:'lin',glow:1})],
 H:[hh(0,'idleH',340,{aura:.8,eye:1}),hh(.9,'idleH',340,{aura:.8,eye:1,e:'lin'}),hh(1.15,'jump',310,{e:'snap',aura:.8,eye:1}),hh(1.6,'slashH',210,{air:60,e:'out',aura:.8,eye:1})],
 fx:[{k:'impact',t0:.95,x:280,y:-10,s:200},{k:'crack',t0:.95,x:280,y:4,n:8,d:.5},{k:'ring',t0:.95,x:280,y:0,s:480},{k:'dust',t0:.95,x:300,y:0,n:10},{k:'flash',t0:.95,d:.2,a:.8},{k:'speed',t0:.95,t1:1.4,a:.6,m:'h'}]});
S({d:2.2,name:'Lâminas cruzadas, rosto a rosto',theme:'dark',
 cam:[cm(0,70,-190,1.9),cm(2.2,70,-190,2.3,0,5,'lin')],
 K:[kk(0,'slashH',-10,{glow:1}),kk(2.2,'slashH',-4,{e:'lin',glow:1})],
 H:[hh(0,'slashH',150,{aura:1,eye:1,glow:1}),hh(2.2,'slashH',144,{e:'lin',aura:1,eye:1,glow:1})],
 fx:[{k:'sparks',t0:.1,x:70,y:-150},{k:'sparks',t0:.8,x:72,y:-155},{k:'sparks',t0:1.5,x:68,y:-150},{k:'flash',t0:.1,d:.12,a:.5},{k:'flash',t0:.8,d:.12,a:.5},{k:'flash',t0:1.5,d:.12,a:.5}]});
S({d:2.6,name:'Sequência de golpes em alta velocidade',theme:'dark',
 cam:[cm(0,40,-120,1.1),cm(.35,-20,-120,1.3,.08,0,'hold'),cm(.7,90,-140,1.2,-.08,0,'hold'),cm(1.05,10,-110,1.5,.04,0,'hold'),cm(1.4,60,-130,1.2,-.05,0,'hold'),cm(1.75,0,-120,1.4,.1,0,'hold'),cm(2.1,40,-125,1.1,0,12,'hold'),cm(2.6,40,-125,1.15,0,0,'lin')],gh:{H:6},
 K:[kk(0,'guardK',0,{glow:1}),kk(.35,'slashH',-10,{e:'snap',glow:1}),kk(.7,'guardK',10,{e:'snap',glow:1}),kk(1.05,'thrustK',0,{e:'snap',glow:1}),kk(1.4,'guardK',-10,{e:'snap',glow:1}),kk(1.75,'slashDown',-5,{e:'snap',glow:1}),kk(2.1,'stagger',-40,{e:'snap',glow:1,hurt:1}),kk(2.6,'guardK',-50,{e:'out',glow:1,hurt:1})],
 H:[hh(0,'slashH',190,{aura:1,eye:1}),hh(.35,'slashDiagUp',210,{e:'snap',aura:1,eye:1}),hh(.7,'slashDiagEnd',160,{e:'snap',aura:1,eye:1}),hh(1.05,'dashLow',230,{e:'snap',aura:1,eye:1}),hh(1.4,'slashH',150,{e:'snap',aura:1,eye:1}),hh(1.75,'slashDiagUp',170,{e:'snap',aura:1,eye:1}),hh(2.1,'slashH',90,{e:'snap',aura:1,eye:1}),hh(2.6,'slashBack',110,{e:'out',aura:1,eye:1})],
 fx:[{k:'slash',t0:.35,x:100,y:-120,r:150,a0:190,a1:350,c:'#d9b8ff',w:44},{k:'slash',t0:.7,x:90,y:-110,r:150,a0:340,a1:180,c:'#fff',w:40},{k:'slash',t0:1.05,x:110,y:-110,r:140,a0:200,a1:340,c:'#d9b8ff',w:38},{k:'slash',t0:1.4,x:90,y:-120,r:140,a0:150,a1:330,c:'#fff',w:44},{k:'slash',t0:1.75,x:90,y:-120,r:160,a0:200,a1:360,c:'#d9b8ff',w:50},
  {k:'sparks',t0:.38,x:90,y:-120},{k:'sparks',t0:.73,x:90,y:-120},{k:'sparks',t0:1.08,x:90,y:-110},{k:'sparks',t0:1.43,x:90,y:-120},{k:'impact',t0:1.78,x:60,y:-130,s:190},{k:'flash',t0:1.78,d:.2,a:.9},{k:'speed',t0:0,t1:2.1,a:.35},{k:'neg',t0:1.78,d:.08}]});
S({d:3.0,name:'Carga final',theme:'dark',
 cam:[cm(0,0,-120,.62),cm(3.0,0,-130,.8,0,4,'lin')],
 K:[kk(0,'guardK',-300,{glow:1}),kk(1.4,'windup',-300,{glow:1,e:'io'}),kk(3.0,'windup',-296,{glow:1,e:'lin'})],
 H:[hh(0,'charge',300),hh(1.4,'slashBack',300,{aura:1,eye:1,glow:1,e:'io'}),hh(3.0,'slashBack',296,{aura:1,eye:1,glow:1,e:'lin'})],
 fx:[{k:'speed',t0:1.2,t1:3,a:.3},{k:'ring',t0:.2,x:-300,y:0,s:180,d:.9,c:'rgba(255,210,110,'},{k:'ring',t0:.2,x:300,y:0,s:180,d:.9,c:'rgba(190,120,255,'},{k:'ring',t0:1.4,x:-300,y:0,s:220,d:.9,c:'rgba(255,210,110,'},{k:'ring',t0:1.4,x:300,y:0,s:220,d:.9,c:'rgba(190,120,255,'},{k:'crack',t0:.3,x:-300,y:4,n:5,d:.8},{k:'crack',t0:.3,x:300,y:4,n:5,d:.8}]});
{const fxs=[{k:'speed',t0:0,t1:1.0,a:.6,m:'h'},{k:'impact',t0:1.0,x:0,y:-120,s:300,d:.4},{k:'ring',t0:1.0,x:0,y:0,s:600},{k:'neg',t0:1.02,d:.1},{k:'neg',t0:1.16,d:.08},{k:'hold',t0:1.0,h:.5,d:.9},...dusts(-300,-20,.1,1.0,.18),...dusts(300,20,.1,1.0,.18)];
 S({d:2.2,name:'Choque final',
 cam:[cm(0,0,-110,.75),cm(1.0,0,-120,1.0,0,0,'lin'),cm(1.02,0,-120,1.2,0,30,'snap'),cm(2.2,0,-120,1.3,0,0,'out')],gh:{K:4,H:4},
 K:runKF(0,-300,-30,0,1.0,.14,(t,n,x)=>kk(t,n,x,{e:'lin',glow:1})).concat([kk(1.05,'slashDown',-24,{e:'snap',glow:1}),kk(2.2,'slashDown',-24,{e:'lin',glow:1})]),
 H:[hh(0,'dashLow',300,{aura:1,eye:1,glow:1}),hh(.9,'dashLow',40,{e:'lin',aura:1,eye:1,glow:1}),hh(1.05,'slashH',34,{e:'snap',aura:1,eye:1,glow:1}),hh(2.2,'slashH',34,{e:'lin',aura:1,eye:1,glow:1})],fx:fxs});}
S({d:3.2,name:'Elmo rachado',theme:'dark',
 cam:[cm(0,10,-130,.85),cm(1.6,10,-130,1.0,0,0,'io'),cm(1.8,-50,-285,2.4,0,0,'io'),cm(3.2,-50,-288,3.1,0,4,'lin')],
 K:[kk(0,'victory',-50,{glow:1}),kk(1.7,'victory',-50,{glow:1,e:'lin'}),kk(1.9,'victory',-50,{glow:1,hurt:1})],
 H:[hh(0,'beat',130),hh(3.2,'beat',130,{e:'lin',py:70})],
 fx:[{k:'hold',t0:0,h:.1,d:.9},{k:'flash',t0:1.95,d:.2,c:'rgba(190,120,255,',a:.5}],txt:[{t0:.6,t1:1.6,s:'Você... é forte.'},{t0:2.0,t1:3.1,s:'Acabou.',c:'#fff'}]});
S({d:3.6,name:'Final: pôr do sol',theme:'dark',
 cam:[cm(0,10,-110,.7),cm(3.6,10,-300,.58,0,0,'lin')],
 K:[kk(0,'victory',-50),kk(3.6,'victory',-50,{e:'lin',py:2})],H:[hh(0,'beat',130),hh(3.6,'beat',130,{e:'lin'})],
 fx:[{k:'black',t0:2.8,d:.8}]});
