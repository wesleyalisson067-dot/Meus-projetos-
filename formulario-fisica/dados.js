/* Dados das fórmulas, solucionador e formatação (compartilhados pela página). */
const PI=Math.PI,S=d=>Math.sin(d*PI/180),C=d=>Math.cos(d*PI/180),x=String.raw;
/* ---------- fórmulas: [nome, TeX, variáveis {chave:[símbolo, nome, unidade, padrão]}, resíduo, incógnita, nota] ---------- */
const g10=['g','aceleração da gravidade','m/s²',10];
const AREAS=[
{id:'cinematica',n:'Cinemática',demo:'proj',b:'Descreve o movimento sem perguntar a causa: posição, velocidade e aceleração ao longo do tempo.',f:[
['Velocidade média',x`v_m=\dfrac{\Delta s}{\Delta t}`,{vm:['v<sub>m</sub>','velocidade média','m/s',20],ds:['Δs','deslocamento','m',100],dt:['Δt','intervalo de tempo','s',5]},o=>o.vm-o.ds/o.dt,'vm','Para passar de m/s para km/h, multiplique por 3,6.'],
['MRU: função horária',x`s=s_0+v\,t`,{s:['s','posição final','m',150],s0:['s<sub>0</sub>','posição inicial','m',50],v:['v','velocidade constante','m/s',10],t:['t','tempo','s',10]},o=>o.s-(o.s0+o.v*o.t),'s'],
['Aceleração média',x`a_m=\dfrac{\Delta v}{\Delta t}`,{am:['a<sub>m</sub>','aceleração média','m/s²',2],dv:['Δv','variação da velocidade','m/s',20],dt:['Δt','intervalo de tempo','s',10]},o=>o.am-o.dv/o.dt,'am'],
['MRUV: função da velocidade',x`v=v_0+a\,t`,{v:['v','velocidade final','m/s',30],v0:['v<sub>0</sub>','velocidade inicial','m/s',10],a:['a','aceleração','m/s²',2],t:['t','tempo','s',10]},o=>o.v-(o.v0+o.a*o.t),'v'],
['MRUV: função horária da posição',x`s=s_0+v_0\,t+\dfrac{a\,t^2}{2}`,{s:['s','posição final','m',200],s0:['s<sub>0</sub>','posição inicial','m',0],v0:['v<sub>0</sub>','velocidade inicial','m/s',10],a:['a','aceleração','m/s²',2],t:['t','tempo','s',10]},o=>o.s-(o.s0+o.v0*o.t+o.a*o.t*o.t/2),'s'],
['Equação de Torricelli',x`v^2=v_0^2+2\,a\,\Delta s`,{v:['v','velocidade final','m/s',30],v0:['v<sub>0</sub>','velocidade inicial','m/s',10],a:['a','aceleração','m/s²',2],ds:['Δs','deslocamento','m',200]},o=>o.v*o.v-(o.v0*o.v0+2*o.a*o.ds),'v','Use quando o problema não fala de tempo.'],
['Queda livre: altura',x`h=\dfrac{g\,t^2}{2}`,{h:['h','altura de queda','m',45],g:g10,t:['t','tempo de queda','s',3]},o=>o.h-o.g*o.t*o.t/2,'h','Sem resistência do ar, todos os corpos caem com a mesma aceleração.'],
['Queda livre: velocidade final',x`v=\sqrt{2\,g\,h}`,{v:['v','velocidade ao chegar','m/s',30],g:g10,h:['h','altura de queda','m',45]},o=>o.v*o.v-2*o.g*o.h,'v'],
['Lançamento oblíquo: alcance',x`A=\dfrac{v_0^2\,\sin 2\theta}{g}`,{A:['A','alcance horizontal','m',40],v0:['v<sub>0</sub>','velocidade de lançamento','m/s',20],th:['θ','ângulo com a horizontal','°',45],g:g10},o=>o.A-o.v0*o.v0*S(2*o.th)/o.g,'A','O alcance é máximo em 45°; ângulos complementares (30° e 60°) dão o mesmo alcance.'],
['Lançamento oblíquo: altura máxima',x`H=\dfrac{v_0^2\,\sin^2\theta}{2\,g}`,{H:['H','altura máxima','m',10],v0:['v<sub>0</sub>','velocidade de lançamento','m/s',20],th:['θ','ângulo com a horizontal','°',45],g:g10},o=>o.H-(o.v0*S(o.th))**2/(2*o.g),'H'],
['Lançamento oblíquo: tempo de voo',x`t_v=\dfrac{2\,v_0\,\sin\theta}{g}`,{tv:['t<sub>v</sub>','tempo total de voo','s',2.8],v0:['v<sub>0</sub>','velocidade de lançamento','m/s',20],th:['θ','ângulo com a horizontal','°',45],g:g10},o=>o.tv-2*o.v0*S(o.th)/o.g,'tv'],
['MCU: velocidade linear',x`v=\omega\,R`,{v:['v','velocidade linear','m/s',10],w:['ω','velocidade angular','rad/s',2],R:['R','raio da trajetória','m',5]},o=>o.v-o.w*o.R,'v'],
['Velocidade angular',x`\omega=\dfrac{2\pi}{T}=2\pi f`,{w:['ω','velocidade angular','rad/s',3.14],T:['T','período','s',2]},o=>o.w-2*PI/o.T,'w'],
['Frequência e período',x`f=\dfrac{1}{T}`,{f:['f','frequência','Hz',.5],T:['T','período','s',2]},o=>o.f*o.T-1,'f','60 rpm = 1 Hz.'],
['Aceleração centrípeta',x`a_{cp}=\dfrac{v^2}{R}=\omega^2 R`,{acp:['a<sub>cp</sub>','aceleração centrípeta','m/s²',20],v:['v','velocidade linear','m/s',10],R:['R','raio da trajetória','m',5]},o=>o.acp-o.v*o.v/o.R,'acp']]},
{id:'dinamica',n:'Dinâmica',b:'As causas do movimento: as três leis de Newton e as forças que aparecem no dia a dia.',f:[
['Segunda lei de Newton',x`F_R=m\,a`,{F:['F<sub>R</sub>','força resultante','N',20],m:['m','massa','kg',4],a:['a','aceleração','m/s²',5]},o=>o.F-o.m*o.a,'F','Primeira lei: sem força resultante, o corpo mantém velocidade constante. Terceira lei: ação e reação têm mesma intensidade e sentidos opostos.'],
['Peso',x`P=m\,g`,{P:['P','peso','N',700],m:['m','massa','kg',70],g:g10},o=>o.P-o.m*o.g,'P','Massa não muda de planeta; o peso muda.'],
['Força de atrito',x`F_{at}=\mu\,N`,{Fat:['F<sub>at</sub>','força de atrito','N',30],mu:['μ','coeficiente de atrito','',.3],N:['N','força normal','N',100]},o=>o.Fat-o.mu*o.N,'Fat','O atrito estático máximo usa μₑ, que é maior que o cinético μ꜀.'],
['Lei de Hooke',x`F_{el}=k\,x`,{F:['F<sub>el</sub>','força elástica','N',20],k:['k','constante elástica','N/m',200],xx:['x','deformação da mola','m',.1]},o=>o.F-o.k*o.xx,'F'],
['Força centrípeta',x`F_{cp}=\dfrac{m\,v^2}{R}`,{F:['F<sub>cp</sub>','força centrípeta','N',800],m:['m','massa','kg',1000],v:['v','velocidade','m/s',20],R:['R','raio da curva','m',500]},o=>o.F-o.m*o.v*o.v/o.R,'F'],
['Plano inclinado: componente do peso',x`P_x=m\,g\,\sin\theta`,{Px:['P<sub>x</sub>','componente paralela ao plano','N',50],m:['m','massa','kg',10],g:g10,th:['θ','inclinação do plano','°',30]},o=>o.Px-o.m*o.g*S(o.th),'Px'],
['Plano inclinado: normal',x`N=m\,g\,\cos\theta`,{N:['N','força normal','N',86.6],m:['m','massa','kg',10],g:g10,th:['θ','inclinação do plano','°',30]},o=>o.N-o.m*o.g*C(o.th),'N'],
['Momento de uma força (torque)',x`M=F\,d`,{M:['M','momento','N·m',30],F:['F','força','N',60],d:['d','braço de alavanca','m',.5]},o=>o.M-o.F*o.d,'M'],
['Equilíbrio da alavanca',x`F_1\,d_1=F_2\,d_2`,{F1:['F<sub>1</sub>','força 1','N',200],d1:['d<sub>1</sub>','braço 1','m',.5],F2:['F<sub>2</sub>','força 2','N',50],d2:['d<sub>2</sub>','braço 2','m',2]},o=>o.F1*o.d1-o.F2*o.d2,'F2']]},
{id:'energia',n:'Trabalho e energia',demo:'energy',b:'Energia não se cria nem se destrói: muda de forma. Sem atrito, a energia mecânica se conserva.',f:[
['Trabalho de uma força',x`\tau=F\,d\,\cos\theta`,{tau:['τ','trabalho','J',173],F:['F','força','N',20],d:['d','deslocamento','m',10],th:['θ','ângulo entre F e d','°',30]},o=>o.tau-o.F*o.d*C(o.th),'tau'],
['Energia cinética',x`E_c=\dfrac{m\,v^2}{2}`,{Ec:['E<sub>c</sub>','energia cinética','J',400],m:['m','massa','kg',2],v:['v','velocidade','m/s',20]},o=>o.Ec-o.m*o.v*o.v/2,'Ec'],
['Energia potencial gravitacional',x`E_p=m\,g\,h`,{Ep:['E<sub>p</sub>','energia potencial','J',200],m:['m','massa','kg',2],g:g10,h:['h','altura','m',10]},o=>o.Ep-o.m*o.g*o.h,'Ep'],
['Energia potencial elástica',x`E_{el}=\dfrac{k\,x^2}{2}`,{E:['E<sub>el</sub>','energia elástica','J',1],k:['k','constante elástica','N/m',200],xx:['x','deformação','m',.1]},o=>o.E-o.k*o.xx*o.xx/2,'E'],
['Teorema da energia cinética',x`\tau_R=\Delta E_c=\dfrac{m\,v^2}{2}-\dfrac{m\,v_0^2}{2}`,{tau:['τ<sub>R</sub>','trabalho resultante','J',300],m:['m','massa','kg',2],v:['v','velocidade final','m/s',20],v0:['v<sub>0</sub>','velocidade inicial','m/s',10]},o=>o.tau-o.m*(o.v*o.v-o.v0*o.v0)/2,'tau'],
['Conservação da energia mecânica',x`m\,g\,h_0+\dfrac{m\,v_0^2}{2}=m\,g\,h+\dfrac{m\,v^2}{2}`,{h0:['h<sub>0</sub>','altura inicial','m',20],v0:['v<sub>0</sub>','velocidade inicial','m/s',0],h:['h','altura final','m',0],v:['v','velocidade final','m/s',20],g:g10},o=>o.g*o.h0+o.v0*o.v0/2-o.g*o.h-o.v*o.v/2,'v','A massa se cancela: a velocidade não depende dela.'],
['Potência média',x`P=\dfrac{\tau}{\Delta t}`,{P:['P','potência','W',50],tau:['τ','trabalho','J',500],dt:['Δt','intervalo de tempo','s',10]},o=>o.P-o.tau/o.dt,'P','1 cv ≈ 735 W; 1 HP ≈ 746 W.'],
['Potência e velocidade',x`P=F\,v`,{P:['P','potência','W',3000],F:['F','força','N',150],v:['v','velocidade','m/s',20]},o=>o.P-o.F*o.v,'P'],
['Rendimento',x`\eta=\dfrac{P_{util}}{P_{total}}`,{eta:['η','rendimento','',.8],Pu:['P<sub>u</sub>','potência útil','W',800],Pt:['P<sub>t</sub>','potência total','W',1000]},o=>o.eta-o.Pu/o.Pt,'eta','Multiplique por 100 para ter em porcentagem.']]},
{id:'impulso',n:'Impulso e quantidade de movimento',b:'Em colisões e explosões, a quantidade de movimento do sistema isolado se conserva.',f:[
['Quantidade de movimento',x`Q=m\,v`,{Q:['Q','quantidade de movimento','kg·m/s',30],m:['m','massa','kg',3],v:['v','velocidade','m/s',10]},o=>o.Q-o.m*o.v,'Q'],
['Impulso',x`I=F\,\Delta t`,{I:['I','impulso','N·s',50],F:['F','força média','N',500],dt:['Δt','duração do contato','s',.1]},o=>o.I-o.F*o.dt,'I'],
['Teorema do impulso',x`I=\Delta Q=m\,v-m\,v_0`,{I:['I','impulso','N·s',20],m:['m','massa','kg',2],v:['v','velocidade final','m/s',15],v0:['v<sub>0</sub>','velocidade inicial','m/s',5]},o=>o.I-o.m*(o.v-o.v0),'I'],
['Colisão perfeitamente inelástica',x`m_1 v_1+m_2 v_2=(m_1+m_2)\,v'`,{m1:['m<sub>1</sub>','massa 1','kg',2],v1:['v<sub>1</sub>','velocidade 1','m/s',6],m2:['m<sub>2</sub>','massa 2','kg',1],v2:['v<sub>2</sub>','velocidade 2','m/s',0],vf:['v′','velocidade final conjunta','m/s',4]},o=>o.m1*o.v1+o.m2*o.v2-(o.m1+o.m2)*o.vf,'vf','Os corpos saem grudados; parte da energia cinética vira calor e deformação.'],
['Coeficiente de restituição',x`e=\dfrac{v_{afast}}{v_{aprox}}`,{e:['e','coeficiente de restituição','',.5],va:['v<sub>afast</sub>','velocidade relativa de afastamento','m/s',3],vp:['v<sub>aprox</sub>','velocidade relativa de aproximação','m/s',6]},o=>o.e-o.va/o.vp,'e','e = 1: elástica; 0 < e < 1: parcialmente elástica; e = 0: perfeitamente inelástica.']]},
{id:'gravitacao',n:'Gravitação',b:'A mesma força que derruba a maçã mantém a Lua e os satélites em órbita.',f:[
['Lei da gravitação universal',x`F=\dfrac{G\,M\,m}{d^2}`,{F:['F','força gravitacional','N',9800],G:['G','constante gravitacional','N·m²/kg²',6.67e-11],M:['M','massa 1 (Terra)','kg',5.97e24],m:['m','massa 2','kg',1000],d:['d','distância entre os centros','m',6.37e6]},o=>o.F-o.G*o.M*o.m/(o.d*o.d),'F'],
['Gravidade na superfície',x`g=\dfrac{G\,M}{R^2}`,{g:['g','aceleração da gravidade','m/s²',9.8],G:['G','constante gravitacional','N·m²/kg²',6.67e-11],M:['M','massa do planeta','kg',5.97e24],R:['R','raio do planeta','m',6.37e6]},o=>o.g-o.G*o.M/(o.R*o.R),'g'],
['Terceira lei de Kepler',x`\dfrac{T^2}{r^3}=\dfrac{4\pi^2}{G\,M}`,{T:['T','período da órbita','s',86164],r:['r','raio da órbita','m',4.22e7],G:['G','constante gravitacional','N·m²/kg²',6.67e-11],M:['M','massa do astro central','kg',5.97e24]},o=>o.T*o.T*o.G*o.M-4*PI*PI*o.r**3,'T','O exemplo é um satélite geoestacionário: dá uma volta por dia.'],
['Velocidade orbital',x`v=\sqrt{\dfrac{G\,M}{r}}`,{v:['v','velocidade orbital','m/s',7700],G:['G','constante gravitacional','N·m²/kg²',6.67e-11],M:['M','massa do astro central','kg',5.97e24],r:['r','raio da órbita','m',6.77e6]},o=>o.v*o.v-o.G*o.M/o.r,'v','O exemplo é a Estação Espacial, a cerca de 400 km de altitude.'],
['Velocidade de escape',x`v_e=\sqrt{\dfrac{2\,G\,M}{R}}`,{v:['v<sub>e</sub>','velocidade de escape','m/s',11200],G:['G','constante gravitacional','N·m²/kg²',6.67e-11],M:['M','massa do planeta','kg',5.97e24],R:['R','raio do planeta','m',6.37e6]},o=>o.v*o.v-2*o.G*o.M/o.R,'v']]},
{id:'hidrostatica',n:'Hidrostática',b:'Fluidos em repouso: pressão aumenta com a profundidade e todo corpo mergulhado recebe empuxo.',f:[
['Densidade',x`d=\dfrac{m}{V}`,{d:['d','densidade','kg/m³',1000],m:['m','massa','kg',2],V:['V','volume','m³',.002]},o=>o.d*o.V-o.m,'d','Água: 1000 kg/m³ = 1 g/cm³.'],
['Pressão',x`p=\dfrac{F}{A}`,{p:['p','pressão','Pa',5000],F:['F','força perpendicular','N',100],A:['A','área','m²',.02]},o=>o.p*o.A-o.F,'p','1 atm ≈ 1,01×10⁵ Pa ≈ 76 cmHg.'],
['Teorema de Stevin',x`p=p_0+\rho\,g\,h`,{p:['p','pressão no ponto','Pa',2e5],p0:['p<sub>0</sub>','pressão na superfície','Pa',1e5],rho:['ρ','densidade do líquido','kg/m³',1000],g:g10,h:['h','profundidade','m',10]},o=>o.p-(o.p0+o.rho*o.g*o.h),'p','A cada 10 m de água, a pressão aumenta cerca de 1 atm.'],
['Empuxo (Arquimedes)',x`E=\rho_L\,V_{sub}\,g`,{E:['E','empuxo','N',20],rho:['ρ<sub>L</sub>','densidade do líquido','kg/m³',1000],V:['V<sub>sub</sub>','volume submerso','m³',.002],g:g10},o=>o.E-o.rho*o.V*o.g,'E'],
['Princípio de Pascal (prensa hidráulica)',x`\dfrac{F_1}{A_1}=\dfrac{F_2}{A_2}`,{F1:['F<sub>1</sub>','força no êmbolo menor','N',100],A1:['A<sub>1</sub>','área menor','m²',.01],F2:['F<sub>2</sub>','força no êmbolo maior','N',5000],A2:['A<sub>2</sub>','área maior','m²',.5]},o=>o.F1*o.A2-o.F2*o.A1,'F2'],
['Peso aparente',x`P_{ap}=P-E`,{Pap:['P<sub>ap</sub>','peso aparente','N',60],P:['P','peso real','N',80],E:['E','empuxo','N',20]},o=>o.Pap-(o.P-o.E),'Pap']]},
{id:'termologia',n:'Termologia e calorimetria',b:'Temperatura mede a agitação das partículas; calor é energia em trânsito por causa de uma diferença de temperatura.',f:[
['Celsius e Fahrenheit',x`\dfrac{T_C}{5}=\dfrac{T_F-32}{9}`,{TC:['T<sub>C</sub>','temperatura em °C','°C',100],TF:['T<sub>F</sub>','temperatura em °F','°F',212]},o=>o.TC/5-(o.TF-32)/9,'TF'],
['Celsius e Kelvin',x`T_K=T_C+273`,{TK:['T<sub>K</sub>','temperatura em kelvin','K',300],TC:['T<sub>C</sub>','temperatura em °C','°C',27]},o=>o.TK-(o.TC+273),'TK','Não existe temperatura abaixo de 0 K (zero absoluto).'],
['Dilatação linear',x`\Delta L=L_0\,\alpha\,\Delta T`,{dL:['ΔL','variação do comprimento','m',.0012],L0:['L<sub>0</sub>','comprimento inicial','m',10],al:['α','coeficiente linear','°C⁻¹',1.2e-5],dT:['ΔT','variação de temperatura','°C',10]},o=>o.dL-o.L0*o.al*o.dT,'dL'],
['Dilatação superficial',x`\Delta A=A_0\,\beta\,\Delta T\quad(\beta=2\alpha)`,{dA:['ΔA','variação da área','m²',.0024],A0:['A<sub>0</sub>','área inicial','m²',10],be:['β','coeficiente superficial','°C⁻¹',2.4e-5],dT:['ΔT','variação de temperatura','°C',10]},o=>o.dA-o.A0*o.be*o.dT,'dA'],
['Dilatação volumétrica',x`\Delta V=V_0\,\gamma\,\Delta T\quad(\gamma=3\alpha)`,{dV:['ΔV','variação do volume','m³',.0036],V0:['V<sub>0</sub>','volume inicial','m³',10],ga:['γ','coeficiente volumétrico','°C⁻¹',3.6e-5],dT:['ΔT','variação de temperatura','°C',10]},o=>o.dV-o.V0*o.ga*o.dT,'dV'],
['Calor sensível',x`Q=m\,c\,\Delta T`,{Q:['Q','quantidade de calor','cal',5000],m:['m','massa','g',200],c:['c','calor específico','cal/(g·°C)',1],dT:['ΔT','variação de temperatura','°C',25]},o=>o.Q-o.m*o.c*o.dT,'Q','Água: c = 1 cal/(g·°C). 1 cal ≈ 4,18 J.'],
['Calor latente',x`Q=m\,L`,{Q:['Q','quantidade de calor','cal',16000],m:['m','massa','g',200],L:['L','calor latente','cal/g',80]},o=>o.Q-o.m*o.L,'Q','Gelo: L_fusão = 80 cal/g. Água: L_vaporização = 540 cal/g. A temperatura não muda durante a mudança de fase.'],
['Capacidade térmica',x`C=\dfrac{Q}{\Delta T}=m\,c`,{C:['C','capacidade térmica','cal/°C',200],Q:['Q','quantidade de calor','cal',5000],dT:['ΔT','variação de temperatura','°C',25]},o=>o.C*o.dT-o.Q,'C'],
['Trocas de calor (equilíbrio)',x`m_1 c_1 (T-T_1)+m_2 c_2 (T-T_2)=0`,{m1:['m<sub>1</sub>','massa 1','g',200],c1:['c<sub>1</sub>','calor específico 1','cal/(g·°C)',1],T1:['T<sub>1</sub>','temperatura inicial 1','°C',80],m2:['m<sub>2</sub>','massa 2','g',300],c2:['c<sub>2</sub>','calor específico 2','cal/(g·°C)',1],T2:['T<sub>2</sub>','temperatura inicial 2','°C',20],T:['T','temperatura de equilíbrio','°C',44]},o=>o.m1*o.c1*(o.T-o.T1)+o.m2*o.c2*(o.T-o.T2),'T','Num sistema isolado, a soma dos calores trocados é zero.'],
['Fluxo de calor (Fourier)',x`\Phi=\dfrac{k\,A\,\Delta T}{e}`,{Phi:['Φ','fluxo de calor','W',400],k:['k','condutividade térmica','W/(m·K)',.8],A:['A','área','m²',2],dT:['ΔT','diferença de temperatura','K',20],e:['e','espessura','m',.08]},o=>o.Phi*o.e-o.k*o.A*o.dT,'Phi']]},
{id:'termodinamica',n:'Gases e termodinâmica',demo:'gas',b:'Gases ideais e máquinas térmicas: como calor vira trabalho e por que nenhuma máquina tem 100% de rendimento.',f:[
['Equação de Clapeyron',x`p\,V=n\,R\,T`,{p:['p','pressão','Pa',1.013e5],V:['V','volume','m³',.0224],n:['n','número de mols','mol',1],R:['R','constante dos gases','J/(mol·K)',8.31],T:['T','temperatura absoluta','K',273]},o=>o.p*o.V-o.n*o.R*o.T,'p','Temperatura sempre em kelvin. Com p em atm e V em litros, use R = 0,082 atm·L/(mol·K).'],
['Lei geral dos gases',x`\dfrac{p_1 V_1}{T_1}=\dfrac{p_2 V_2}{T_2}`,{p1:['p<sub>1</sub>','pressão inicial','atm',1],V1:['V<sub>1</sub>','volume inicial','L',10],T1:['T<sub>1</sub>','temperatura inicial','K',300],p2:['p<sub>2</sub>','pressão final','atm',2],V2:['V<sub>2</sub>','volume final','L',6],T2:['T<sub>2</sub>','temperatura final','K',360]},o=>o.p1*o.V1*o.T2-o.p2*o.V2*o.T1,'T2','Isotérmica: T constante (Boyle). Isobárica: p constante (Charles). Isocórica: V constante (Gay-Lussac).'],
['Trabalho em transformação isobárica',x`\tau=p\,\Delta V`,{tau:['τ','trabalho do gás','J',200],p:['p','pressão','Pa',1e5],dV:['ΔV','variação de volume','m³',.002]},o=>o.tau-o.p*o.dV,'tau','No gráfico p×V, o trabalho é a área sob a curva.'],
['Primeira lei da termodinâmica',x`\Delta U=Q-\tau`,{dU:['ΔU','variação da energia interna','J',300],Q:['Q','calor recebido','J',500],tau:['τ','trabalho realizado pelo gás','J',200]},o=>o.dU-(o.Q-o.tau),'dU'],
['Energia interna de gás monoatômico',x`U=\dfrac{3}{2}\,n\,R\,T`,{U:['U','energia interna','J',3740],n:['n','número de mols','mol',1],R:['R','constante dos gases','J/(mol·K)',8.31],T:['T','temperatura absoluta','K',300]},o=>o.U-1.5*o.n*o.R*o.T,'U'],
['Rendimento de máquina térmica',x`\eta=\dfrac{\tau}{Q_q}=1-\dfrac{Q_f}{Q_q}`,{eta:['η','rendimento','',.3],tau:['τ','trabalho útil','J',300],Qq:['Q<sub>q</sub>','calor da fonte quente','J',1000]},o=>o.eta*o.Qq-o.tau,'eta'],
['Ciclo de Carnot',x`\eta_{max}=1-\dfrac{T_f}{T_q}`,{eta:['η','rendimento máximo','',.5],Tf:['T<sub>f</sub>','temperatura da fonte fria','K',300],Tq:['T<sub>q</sub>','temperatura da fonte quente','K',600]},o=>o.eta-(1-o.Tf/o.Tq),'eta','Segunda lei: nenhuma máquina operando entre essas fontes supera Carnot.']]},
{id:'optica',n:'Óptica geométrica',demo:'lens',b:'A luz anda em linha reta, reflete em espelhos e muda de direção ao trocar de meio.',f:[
['Índice de refração',x`n=\dfrac{c}{v}`,{n:['n','índice de refração','',1.5],c:['c','velocidade da luz no vácuo','m/s',3e8],v:['v','velocidade da luz no meio','m/s',2e8]},o=>o.n*o.v-o.c,'n','Ar ≈ 1,0; água ≈ 1,33; vidro ≈ 1,5; diamante ≈ 2,4.'],
['Lei de Snell-Descartes',x`n_1\,\sin\theta_1=n_2\,\sin\theta_2`,{n1:['n<sub>1</sub>','índice do meio 1','',1],t1:['θ<sub>1</sub>','ângulo de incidência','°',45],n2:['n<sub>2</sub>','índice do meio 2','',1.5],t2:['θ<sub>2</sub>','ângulo de refração','°',28.1]},o=>o.n1*S(o.t1)-o.n2*S(o.t2),'t2','Ângulos medidos a partir da normal.'],
['Ângulo limite',x`\sin L=\dfrac{n_{menor}}{n_{maior}}`,{L:['L','ângulo limite','°',41.8],nm:['n<sub>menor</sub>','índice do meio menos refringente','',1],nM:['n<sub>maior</sub>','índice do meio mais refringente','',1.5]},o=>S(o.L)*o.nM-o.nm,'L','Acima de L ocorre reflexão total: é assim que funciona a fibra óptica.'],
['Associação de espelhos planos',x`N=\dfrac{360^\circ}{\alpha}-1`,{N:['N','número de imagens','',5],al:['α','ângulo entre os espelhos','°',60]},o=>o.N-(360/o.al-1),'N'],
['Foco do espelho esférico',x`f=\dfrac{R}{2}`,{f:['f','distância focal','cm',10],R:['R','raio de curvatura','cm',20]},o=>o.f-o.R/2,'f'],
['Equação de Gauss (espelhos e lentes)',x`\dfrac{1}{f}=\dfrac{1}{p}+\dfrac{1}{p'}`,{f:['f','distância focal','cm',10],p:['p','distância do objeto','cm',30],pp:['p′','distância da imagem','cm',15]},o=>1/o.f-1/o.p-1/o.pp,'pp','Sinais: f > 0 para espelho côncavo e lente convergente; p′ > 0 indica imagem real.'],
['Aumento linear',x`A=\dfrac{i}{o}=-\dfrac{p'}{p}`,{A:['A','aumento','',-.5],pp:['p′','distância da imagem','cm',15],p:['p','distância do objeto','cm',30]},o=>o.A+o.pp/o.p,'A','A < 0: imagem invertida; |A| > 1: imagem maior.'],
['Vergência (grau da lente)',x`V=\dfrac{1}{f}`,{V:['V','vergência','di (“graus”)',2],f:['f','distância focal','m',.5]},o=>o.V*o.f-1,'V','Óculos de +2 graus têm lente convergente com f = 0,5 m.']]},
{id:'ondulatoria',n:'Ondulatória e MHS',demo:'wave',b:'Ondas transportam energia sem transportar matéria. Molas e pêndulos oscilam em movimento harmônico simples.',f:[
['Equação fundamental da ondulatória',x`v=\lambda\,f`,{v:['v','velocidade da onda','m/s',340],la:['λ','comprimento de onda','m',.5],f:['f','frequência','Hz',680]},o=>o.v-o.la*o.f,'v','Som no ar ≈ 340 m/s. Luz no vácuo = 3×10⁸ m/s. Na refração, a frequência não muda.'],
['Velocidade numa corda (Taylor)',x`v=\sqrt{\dfrac{F}{\mu}}`,{v:['v','velocidade da onda','m/s',100],F:['F','tração na corda','N',100],mu:['μ','densidade linear','kg/m',.01]},o=>o.v*o.v-o.F/o.mu,'v'],
['Harmônicos: corda e tubo aberto',x`f_n=\dfrac{n\,v}{2L}`,{fn:['f<sub>n</sub>','frequência do harmônico','Hz',170],n:['n','número do harmônico (1, 2, 3…)','',1],v:['v','velocidade da onda','m/s',340],L:['L','comprimento','m',1]},o=>o.fn-o.n*o.v/(2*o.L),'fn'],
['Harmônicos: tubo fechado',x`f_n=\dfrac{n\,v}{4L}\quad(n\ \text{ímpar})`,{fn:['f<sub>n</sub>','frequência do harmônico','Hz',85],n:['n','harmônico ímpar (1, 3, 5…)','',1],v:['v','velocidade do som','m/s',340],L:['L','comprimento do tubo','m',1]},o=>o.fn-o.n*o.v/(4*o.L),'fn'],
['Efeito Doppler',x`f'=f\,\dfrac{v\pm v_o}{v\mp v_f}`,{fo:['f′','frequência percebida','Hz',720],f:['f','frequência emitida','Hz',680],v:['v','velocidade do som','m/s',340],vo:['v<sub>o</sub>','velocidade do observador','m/s',0],vf:['v<sub>f</sub>','velocidade da fonte','m/s',19]},o=>o.fo*(o.v-o.vf)-o.f*(o.v+o.vo),'fo','Na calculadora, use v_o e v_f positivos quando observador e fonte se aproximam um do outro.'],
['Nível de intensidade sonora',x`\beta=10\,\log\dfrac{I}{I_0}`,{b:['β','nível sonoro','dB',60],I:['I','intensidade','W/m²',1e-6],I0:['I<sub>0</sub>','limiar de audição','W/m²',1e-12]},o=>o.b-10*Math.log10(o.I/o.I0),'b','A cada 10 dB, a intensidade fica 10 vezes maior.'],
['Período do sistema massa-mola',x`T=2\pi\sqrt{\dfrac{m}{k}}`,{T:['T','período','s',.63],m:['m','massa','kg',1],k:['k','constante elástica','N/m',100]},o=>o.T*o.T-4*PI*PI*o.m/o.k,'T'],
['Período do pêndulo simples',x`T=2\pi\sqrt{\dfrac{L}{g}}`,{T:['T','período','s',2],L:['L','comprimento do fio','m',1],g:g10},o=>o.T*o.T-4*PI*PI*o.L/o.g,'T','Vale para pequenas amplitudes; o período não depende da massa.'],
['MHS: velocidade máxima',x`v_{max}=\omega\,A`,{v:['v<sub>max</sub>','velocidade máxima','m/s',1],w:['ω','pulsação','rad/s',10],A:['A','amplitude','m',.1]},o=>o.v-o.w*o.A,'v'],
['MHS: aceleração máxima',x`a_{max}=\omega^2 A`,{a:['a<sub>max</sub>','aceleração máxima','m/s²',10],w:['ω','pulsação','rad/s',10],A:['A','amplitude','m',.1]},o=>o.a-o.w*o.w*o.A,'a']]},
{id:'eletrostatica',n:'Eletrostática',b:'Cargas em repouso: forças, campo elétrico, potencial e capacitores.',f:[
['Quantização da carga',x`Q=n\,e`,{Q:['Q','carga','C',1.6e-6],n:['n','número de elétrons','',1e13],e:['e','carga elementar','C',1.6e-19]},o=>o.Q-o.n*o.e,'Q'],
['Lei de Coulomb',x`F=\dfrac{k\,|Q|\,|q|}{d^2}`,{F:['F','força elétrica','N',.9],k:['k','constante eletrostática','N·m²/C²',9e9],Q:['Q','carga 1','C',1e-6],q:['q','carga 2','C',1e-5],d:['d','distância','m',.1]},o=>o.F*o.d*o.d-o.k*o.Q*o.q,'F','Cargas iguais se repelem; opostas se atraem. Dobrar a distância divide a força por 4.'],
['Campo elétrico',x`E=\dfrac{F}{q}`,{E:['E','campo elétrico','N/C',1000],F:['F','força elétrica','N',.002],q:['q','carga de prova','C',2e-6]},o=>o.E*o.q-o.F,'E'],
['Campo de carga pontual',x`E=\dfrac{k\,|Q|}{d^2}`,{E:['E','campo elétrico','N/C',9e5],k:['k','constante eletrostática','N·m²/C²',9e9],Q:['Q','carga fonte','C',1e-6],d:['d','distância','m',.1]},o=>o.E*o.d*o.d-o.k*o.Q,'E'],
['Potencial elétrico',x`V=\dfrac{k\,Q}{d}`,{V:['V','potencial','V',9e4],k:['k','constante eletrostática','N·m²/C²',9e9],Q:['Q','carga fonte','C',1e-6],d:['d','distância','m',.1]},o=>o.V*o.d-o.k*o.Q,'V','Potencial é escalar: some com sinal.'],
['Energia potencial elétrica',x`E_p=\dfrac{k\,Q\,q}{d}`,{Ep:['E<sub>p</sub>','energia potencial','J',.09],k:['k','constante eletrostática','N·m²/C²',9e9],Q:['Q','carga 1','C',1e-6],q:['q','carga 2','C',1e-6],d:['d','distância','m',.1]},o=>o.Ep*o.d-o.k*o.Q*o.q,'Ep'],
['Campo uniforme',x`U=E\,d`,{U:['U','diferença de potencial','V',200],E:['E','campo elétrico','V/m',1000],d:['d','distância entre placas','m',.2]},o=>o.U-o.E*o.d,'U'],
['Trabalho da força elétrica',x`\tau=q\,U`,{tau:['τ','trabalho','J',4e-4],q:['q','carga','C',2e-6],U:['U','diferença de potencial','V',200]},o=>o.tau-o.q*o.U,'tau'],
['Capacitância',x`C=\dfrac{Q}{U}`,{C:['C','capacitância','F',1e-5],Q:['Q','carga armazenada','C',1.2e-4],U:['U','tensão','V',12]},o=>o.C*o.U-o.Q,'C'],
['Energia no capacitor',x`E=\dfrac{C\,U^2}{2}=\dfrac{Q\,U}{2}`,{E:['E','energia armazenada','J',7.2e-4],C:['C','capacitância','F',1e-5],U:['U','tensão','V',12]},o=>o.E-o.C*o.U*o.U/2,'E'],
['Capacitor plano',x`C=\dfrac{\varepsilon_0\,A}{d}`,{C:['C','capacitância','F',8.85e-11],ep:['ε₀','permissividade do vácuo','F/m',8.85e-12],A:['A','área das placas','m²',.01],d:['d','distância entre placas','m',.001]},o=>o.C*o.d-o.ep*o.A,'C']]},
{id:'eletrodinamica',n:'Eletrodinâmica',demo:'circuit',b:'Cargas em movimento: corrente, resistência, potência e o consumo na conta de luz.',f:[
['Corrente elétrica',x`i=\dfrac{\Delta Q}{\Delta t}`,{i:['i','corrente','A',2],Q:['ΔQ','carga que passa','C',20],dt:['Δt','intervalo de tempo','s',10]},o=>o.i*o.dt-o.Q,'i'],
['Primeira lei de Ohm',x`U=R\,i`,{U:['U','tensão (ddp)','V',12],R:['R','resistência','Ω',6],i:['i','corrente','A',2]},o=>o.U-o.R*o.i,'U'],
['Segunda lei de Ohm',x`R=\dfrac{\rho\,L}{A}`,{R:['R','resistência','Ω',.17],rho:['ρ','resistividade','Ω·m',1.7e-8],L:['L','comprimento do fio','m',10],A:['A','área da seção','m²',1e-6]},o=>o.R*o.A-o.rho*o.L,'R','Fio mais longo: mais resistência. Fio mais grosso: menos resistência. Exemplo: cobre.'],
['Potência elétrica',x`P=U\,i`,{P:['P','potência','W',2200],U:['U','tensão','V',220],i:['i','corrente','A',10]},o=>o.P-o.U*o.i,'P'],
['Potência no resistor (corrente)',x`P=R\,i^2`,{P:['P','potência','W',24],R:['R','resistência','Ω',6],i:['i','corrente','A',2]},o=>o.P-o.R*o.i*o.i,'P'],
['Potência no resistor (tensão)',x`P=\dfrac{U^2}{R}`,{P:['P','potência','W',4400],U:['U','tensão','V',220],R:['R','resistência','Ω',11]},o=>o.P*o.R-o.U*o.U,'P'],
['Energia elétrica consumida',x`E=P\,\Delta t`,{E:['E','energia','kWh',99],P:['P','potência','kW',5.5],dt:['Δt','tempo de uso','h',18]},o=>o.E-o.P*o.dt,'E','Exemplo: chuveiro de 5500 W ligado 36 min por dia durante 30 dias. 1 kWh = 3,6×10⁶ J.'],
['Associação em série',x`R_{eq}=R_1+R_2+R_3`,{Req:['R<sub>eq</sub>','resistência equivalente','Ω',30],R1:['R<sub>1</sub>','resistor 1','Ω',10],R2:['R<sub>2</sub>','resistor 2','Ω',15],R3:['R<sub>3</sub>','resistor 3','Ω',5]},o=>o.Req-(o.R1+o.R2+o.R3),'Req','Em série, a corrente é a mesma em todos.'],
['Associação em paralelo',x`\dfrac{1}{R_{eq}}=\dfrac{1}{R_1}+\dfrac{1}{R_2}`,{Req:['R<sub>eq</sub>','resistência equivalente','Ω',4],R1:['R<sub>1</sub>','resistor 1','Ω',12],R2:['R<sub>2</sub>','resistor 2','Ω',6]},o=>1/o.Req-1/o.R1-1/o.R2,'Req','Em paralelo, a tensão é a mesma em todos; para dois resistores, R_eq = produto ÷ soma.'],
['Equação do gerador',x`U=\varepsilon-r\,i`,{U:['U','tensão nos terminais','V',10],eps:['ε','força eletromotriz','V',12],r:['r','resistência interna','Ω',1],i:['i','corrente','A',2]},o=>o.U-(o.eps-o.r*o.i),'U'],
['Lei de Pouillet',x`i=\dfrac{\varepsilon}{R+r}`,{i:['i','corrente','A',2],eps:['ε','força eletromotriz','V',12],R:['R','resistência externa','Ω',5],r:['r','resistência interna','Ω',1]},o=>o.i*(o.R+o.r)-o.eps,'i'],
['Equação do receptor',x`U=\varepsilon'+r'\,i`,{U:['U','tensão no receptor','V',14],eps:['ε′','força contraeletromotriz','V',12],r:['r′','resistência interna','Ω',1],i:['i','corrente','A',2]},o=>o.U-(o.eps+o.r*o.i),'U']]},
{id:'magnetismo',n:'Magnetismo e indução',b:'Correntes criam campos magnéticos, campos exercem força em cargas em movimento, e fluxo variável gera corrente.',f:[
['Força magnética numa carga',x`F=|q|\,v\,B\,\sin\theta`,{F:['F','força magnética','N',1.6e-14],q:['q','carga','C',1.6e-19],v:['v','velocidade','m/s',1e5],B:['B','campo magnético','T',1],th:['θ','ângulo entre v e B','°',90]},o=>o.F-o.q*o.v*o.B*S(o.th),'F','Sentido pela regra da mão direita (tapa). Carga parada ou paralela ao campo: força nula.'],
['Força magnética num fio',x`F=B\,i\,L\,\sin\theta`,{F:['F','força magnética','N',1],B:['B','campo magnético','T',.5],i:['i','corrente','A',4],L:['L','comprimento do fio no campo','m',.5],th:['θ','ângulo entre fio e B','°',90]},o=>o.F-o.B*o.i*o.L*S(o.th),'F'],
['Campo de fio retilíneo',x`B=\dfrac{\mu_0\,i}{2\pi\,d}`,{B:['B','campo magnético','T',2e-5],mu:['μ₀','permeabilidade do vácuo','T·m/A',4*PI*1e-7],i:['i','corrente','A',10],d:['d','distância ao fio','m',.1]},o=>o.B*2*PI*o.d-o.mu*o.i,'B'],
['Campo no centro da espira',x`B=\dfrac{\mu_0\,i}{2R}`,{B:['B','campo magnético','T',6.28e-5],mu:['μ₀','permeabilidade do vácuo','T·m/A',4*PI*1e-7],i:['i','corrente','A',10],R:['R','raio da espira','m',.1]},o=>o.B*2*o.R-o.mu*o.i,'B'],
['Campo no solenoide',x`B=\dfrac{\mu_0\,N\,i}{L}`,{B:['B','campo magnético','T',.0126],mu:['μ₀','permeabilidade do vácuo','T·m/A',4*PI*1e-7],N:['N','número de espiras','',1000],i:['i','corrente','A',2],L:['L','comprimento','m',.2]},o=>o.B*o.L-o.mu*o.N*o.i,'B'],
['Raio da trajetória no campo',x`R=\dfrac{m\,v}{|q|\,B}`,{R:['R','raio do movimento circular','m',5.7e-6],m:['m','massa (elétron)','kg',9.11e-31],v:['v','velocidade','m/s',1e6],q:['q','carga','C',1.6e-19],B:['B','campo magnético','T',1]},o=>o.R*o.q*o.B-o.m*o.v,'R'],
['Fluxo magnético',x`\Phi=B\,A\,\cos\theta`,{Phi:['Φ','fluxo magnético','Wb',.1],B:['B','campo magnético','T',.5],A:['A','área da espira','m²',.2],th:['θ','ângulo entre B e a normal','°',0]},o=>o.Phi-o.B*o.A*C(o.th),'Phi'],
['Lei de Faraday-Lenz',x`\varepsilon=-\dfrac{\Delta\Phi}{\Delta t}`,{eps:['|ε|','fem induzida','V',2],dPhi:['ΔΦ','variação do fluxo','Wb',.1],dt:['Δt','intervalo de tempo','s',.05]},o=>o.eps*o.dt-o.dPhi,'eps','O sinal negativo é a lei de Lenz: a corrente induzida se opõe à variação do fluxo.'],
['Fem na barra móvel',x`\varepsilon=B\,L\,v`,{eps:['ε','fem induzida','V',1],B:['B','campo magnético','T',.5],L:['L','comprimento da barra','m',.4],v:['v','velocidade da barra','m/s',5]},o=>o.eps-o.B*o.L*o.v,'eps'],
['Transformador',x`\dfrac{U_1}{U_2}=\dfrac{N_1}{N_2}`,{U1:['U<sub>1</sub>','tensão no primário','V',220],U2:['U<sub>2</sub>','tensão no secundário','V',11],N1:['N<sub>1</sub>','espiras no primário','',1000],N2:['N<sub>2</sub>','espiras no secundário','',50]},o=>o.U1*o.N2-o.U2*o.N1,'U2','Só funciona com corrente alternada. Num transformador ideal, U₁·i₁ = U₂·i₂.']]},
{id:'moderna',n:'Física moderna',b:'Fótons, dualidade onda-partícula, relatividade e radioatividade.',f:[
['Energia do fóton',x`E=h\,f`,{E:['E','energia do fóton','J',3.98e-19],h:['h','constante de Planck','J·s',6.63e-34],f:['f','frequência','Hz',6e14]},o=>o.E-o.h*o.f,'E'],
['Energia do fóton pelo comprimento de onda',x`E=\dfrac{h\,c}{\lambda}`,{E:['E','energia do fóton','J',3.98e-19],h:['h','constante de Planck','J·s',6.63e-34],c:['c','velocidade da luz','m/s',3e8],la:['λ','comprimento de onda','m',5e-7]},o=>o.E*o.la-o.h*o.c,'E','Luz visível vai de cerca de 400 nm (violeta) a 700 nm (vermelho).'],
['Efeito fotoelétrico',x`E_{c,max}=h\,f-W`,{Ec:['E<sub>c</sub>','energia cinética máxima','eV',1.84],h:['h','constante de Planck','eV·s',4.14e-15],f:['f','frequência da luz','Hz',1e15],W:['W','função trabalho do metal','eV',2.3]},o=>o.Ec-(o.h*o.f-o.W),'Ec','Abaixo da frequência de corte (f₀ = W/h), nenhum elétron sai, por mais intensa que seja a luz.'],
['Comprimento de onda de De Broglie',x`\lambda=\dfrac{h}{m\,v}`,{la:['λ','comprimento de onda','m',7.3e-10],h:['h','constante de Planck','J·s',6.63e-34],m:['m','massa (elétron)','kg',9.11e-31],v:['v','velocidade','m/s',1e6]},o=>o.la*o.m*o.v-o.h,'la'],
['Equivalência massa-energia',x`E=m\,c^2`,{E:['E','energia','J',9e13],m:['m','massa','kg',.001],c:['c','velocidade da luz','m/s',3e8]},o=>o.E-o.m*o.c*o.c,'E','Um grama de massa equivale a cerca de 21 mil toneladas de TNT.'],
['Fator de Lorentz',x`\gamma=\dfrac{1}{\sqrt{1-\dfrac{v^2}{c^2}}}`,{gm:['γ','fator de Lorentz','',1.667],v:['v','velocidade','m/s',2.4e8],c:['c','velocidade da luz','m/s',3e8]},o=>o.gm*Math.sqrt(Math.max(0,1-(o.v/o.c)**2))-1,'gm'],
['Dilatação do tempo',x`\Delta t=\gamma\,\Delta t_0`,{dt:['Δt','tempo para quem vê passar','s',10],gm:['γ','fator de Lorentz','',1.667],dt0:['Δt<sub>0</sub>','tempo próprio','s',6]},o=>o.dt-o.gm*o.dt0,'dt'],
['Contração do comprimento',x`L=\dfrac{L_0}{\gamma}`,{L:['L','comprimento medido','m',60],L0:['L<sub>0</sub>','comprimento próprio','m',100],gm:['γ','fator de Lorentz','',1.667]},o=>o.L*o.gm-o.L0,'L'],
['Decaimento radioativo (meia-vida)',x`m=\dfrac{m_0}{2^{\,t/T_{1/2}}}`,{m:['m','massa restante','g',25],m0:['m<sub>0</sub>','massa inicial','g',100],t:['t','tempo decorrido','anos',10],T:['T<sub>1/2</sub>','meia-vida','anos',5]},o=>o.m-o.m0/2**(o.t/o.T),'m','Exemplo: depois de 2 meias-vidas resta 1/4 da amostra.']]}
];

/* ---------- solucionador numérico: encontra qualquer variável ---------- */
function solve(F,key,vals){
  const r=v=>{const o={...vals,[key]:v};return F.r(o)};
  const starts=[vals[key],1,10,.1,100,.01,1e3,-1,-10,1e6,1e-6,1e9,1e-9].filter(v=>isFinite(v)&&v!==0);
  for(const x0 of starts){
    let v=x0;
    for(let i=0;i<100;i++){
      const f=r(v);if(!isFinite(f))break;
      const h=Math.abs(v)*1e-6||1e-9,d=(r(v+h)-f)/h;if(!isFinite(d)||d===0)break;
      if(Math.abs(f)<=1e-10*Math.abs(d*v)||f===0)return v;
      let nv=v-f/d;if(!isFinite(nv))break;
      if(Math.abs(nv-v)<=1e-13*Math.abs(nv)){v=nv;const f2=r(v);if(Math.abs(f2)<=1e-8*Math.abs(d*v))return v;break}
      v=nv;
    }
  }
  return NaN;
}
const U=u=>u?(u==='°'?'°':' '+u):'';
const sup=n=>String(n).replace('-','−');
function fmt(v){
  if(!isFinite(v))return'—';if(v===0)return'0';
  const a=Math.abs(v);
  if(a>=1e5||a<1e-3){const e=Math.floor(Math.log10(a));let m=v/10**e;m=+m.toPrecision(3);return `${String(m).replace('.',',')}×10<sup>${sup(e)}</sup>`}
  return (+v.toPrecision(4)).toLocaleString('pt-BR',{maximumFractionDigits:6});
}
const fmtIn=v=>{const a=Math.abs(v);return(a!==0&&(a>=1e6||a<1e-3))?v.toExponential(3).replace(/\.?0+e/,'e'):String(+v.toPrecision(6))};
const plain=s=>s.replace(/<[^>]+>/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
