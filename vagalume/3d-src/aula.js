// Tutorial jogável: cada passo termina quando a pessoa faz a ação, sem prender ninguém.
const PODER={parafuso:['voar com a hélice','Solte e pouse para recarregar. Depois voe de novo'],mare:['correr com o jato','Corra de novo, agora contra uma parede: dá para subir correndo'],novela:['encolher. Continue segurando para quicar','Quique mais algumas vezes: cada quique sobe mais'],dobra:['subir num golpe de ar. Continue segurando para planar','Dê mais dois golpes de ar'],esquilo:['dar o bote. Com alguém por perto, ele rói o sapato','Dê mais um bote. Segurando, os saltos emendam e sobem mais'],galinha:['cacarejar e subir com o grito','Cacareje mais duas vezes. Segurando, as asas seguram a queda'],pintinho:['socar o chão e saltar','Soque de novo, perto de um carro para jogá-lo longe'],mola:['dar um pulo gigante','Continue segurando para emendar os pulos e subir mais']};
export function passos({toque,auto,heroi}){const L=[],b=toque?heroi.botao:'o botão do mouse ou E',anda={t:toque?'Use o joystick à esquerda para correr':'Ande com W A S D ou as setas',ok:c=>c.andou>8},pula={t:toque?'Toque em Pulo':'Aperte Espaço para pular',ok:c=>c.n('pulo')>=1},
  gira={t:`No ar, ${toque?'toque em Pulo':'aperte Espaço'} para uma manobra. A direção muda qual sai`,ok:c=>c.n('girou')>=1};
  const chao={t:`Corra e ${toque?'toque em Deslizar':'aperte C'}. Pule no meio do deslize para ir longe`,ok:c=>c.n('desliza')>=1};
  if(heroi.poder){const[p1,p2]=PODER[heroi.id];if(!auto)L.push(anda,pula,chao);
    const tb=toque?'Turbo':'F',dz=toque?'Deslizar':'C',vo=toque?'Voar':'E';
    L.push({t:`Segure ${auto?'a tela':b} para ${p1}`,ok:c=>c.n('poder')>=1},{t:p2,ok:c=>c.n('poder')>=(heroi.id==='mare'||heroi.id==='parafuso'?1:2)},auto?{t:'Arraste o dedo enquanto segura para virar',ok:c=>c.andou>40}:gira);
    if(heroi.id==='parafuso')L.push({t:`No ar, segure ${tb}${auto?'':toque?' com o joystick inclinado':' andando para a frente'} para acelerar`,ok:c=>c.n('turbo')>=1},...(auto?[]:[{t:`Agora segure ${tb} sem ${toque?'mexer no joystick':'andar'} para ficar parado no ar`,ok:c=>c.n('parou')>=1},{t:`Bem alto, segure ${dz} para mergulhar. Solte e segure ${vo} para voltar a subir`,ok:c=>c.n('retomada')>=1}]));
    if(heroi.id==='dobra'){const cv=toque?'Curva':'F',pl=toque?'Planar':'E';L.push({t:`Planando, segure ${cv}${auto?'':toque?' e vire o joystick':' e vire'} para uma volta fechada`,ok:c=>c.n('curva')>=1},...(auto?[]:[{t:`Bem alto, segure ${dz} para mergulhar. Solte e segure ${pl}: a queda vira velocidade`,ok:c=>c.n('embalo')>=1},{t:`Perto de um telhado, segure ${pl} e ${dz} juntos para pousar como folha. O anel marca o centro`,ok:c=>c.n('folha')+c.n('certeira')>=1}]))}}
  else if(auto)L.push({t:'Segure a tela para correr e balançar',ok:(c)=>c.n('cabo')>=1},{t:'Arraste o dedo para virar e balance mais duas vezes',ok:c=>c.n('cabo')>=3},{t:'Solte a tela na subida: isso dá impulso e uma manobra',ok:c=>c.n('perfeita')>=1||c.n('solta')>=8});
  else L.push(anda,pula,chao,{t:`Pule do telhado e, no ar, segure ${toque?'Cabo':b}. Ele prende no prédio do seu caminho`,ok:c=>c.n('cabo')>=1},
    {t:'Solte quando estiver subindo: uma soltura perfeita dá impulso',ok:c=>c.n('perfeita')>=1||c.n('solta')>=8},gira,
    {t:`Um toque em ${toque?'Puxão':'Q'} leva você até o losango verde`,ok:c=>c.n('chegou')>=1},
    {t:`No chão, segure ${toque?'Puxão':'Q'} para esticar os fios. Solte para se lançar`,ok:c=>c.n('lanca')>=1},
    {t:`Bem alto, segure ${toque?'Pulo':'Espaço'} para mergulhar. Solte e lance o cabo`,ok:c=>c.n('saida')>=1||c.n('engate')>=1},
    {t:'Varie as manobras para multiplicar o combo. Faça mais duas',ok:c=>c.n('girou')>=3});
  L.push({t:'Encoste numa parede e continue andando para escalar',ok:c=>c.n('ima')>=3});
  return L}
export function nova(cfg){const c={L:passos(cfg),i:0,andou:0,ev:{},n:e=>c.ev[e]||0,fim:false};return c}
export function tick(c,s,ev,dt){if(c.fim)return false;c.andou+=Math.hypot(s.vx,s.vz)*dt;for(const e of ev)c.ev[e]=(c.ev[e]||0)+1;
  if(!c.L[c.i].ok(c))return false;c.i++;c.ev={};c.andou=0;if(c.i>=c.L.length)c.fim=true;return true}
