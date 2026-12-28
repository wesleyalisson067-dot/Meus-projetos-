// Tutorial jogável: cada passo termina quando a pessoa faz a ação, sem prender ninguém.
export function passos({toque,auto,heroi}){const L=[];
  if(auto){L.push({t:'Segure a tela para correr e balançar',ok:(c)=>c.n('cabo')>=1},{t:'Arraste o dedo para virar e balance mais duas vezes',ok:c=>c.n('cabo')>=3},{t:'Solte a tela na subida: isso dá impulso e uma manobra',ok:c=>c.n('perfeita')>=1||c.n('solta')>=8})}
  else L.push({t:toque?'Use o joystick à esquerda para correr':'Ande com W A S D ou as setas',ok:c=>c.andou>8},
    {t:toque?'Toque em Pulo':'Aperte Espaço para pular',ok:c=>c.n('pulo')>=1},
    {t:`Pule do telhado e, no ar, segure ${toque?'Cabo':'o botão do mouse ou E'}`,ok:c=>c.n('cabo')>=1},
    {t:'Solte quando estiver subindo: uma soltura perfeita dá impulso',ok:c=>c.n('perfeita')>=1||c.n('solta')>=8},
    {t:`No ar, ${toque?'toque em Pulo':'aperte Espaço'} para uma manobra. A direção muda qual sai`,ok:c=>c.n('girou')>=1},
    {t:'Varie as manobras para multiplicar o combo. Faça mais duas',ok:c=>c.n('girou')>=3});
  L.push({t:'Encoste numa parede e continue andando para escalar',ok:c=>c.n('ima')>=3});
  if(heroi.poder)L.push({t:`${toque?`Segure ${heroi.botao}`:'Aperte Q ou o botão direito'}: ${heroi.txt.charAt(0).toLowerCase()+heroi.txt.slice(1)}`,ok:c=>c.n('poder')>=1});
  return L}
export function nova(cfg){const c={L:passos(cfg),i:0,andou:0,ev:{},n:e=>c.ev[e]||0,fim:false};return c}
export function tick(c,s,ev,dt){if(c.fim)return false;c.andou+=Math.hypot(s.vx,s.vz)*dt;for(const e of ev)c.ev[e]=(c.ev[e]||0)+1;
  if(!c.L[c.i].ok(c))return false;c.i++;c.ev={};c.andou=0;if(c.i>=c.L.length)c.fim=true;return true}
