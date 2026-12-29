// Ajuste automático da qualidade. Só mexe no que está valendo agora; o nível que a pessoa escolheu nunca é trocado.
// passo: 1 baixa a resolução; 2 também desliga sombra de canto e reflexos; 3 baixa mais a resolução. queda: quantos níveis abaixo do escolhido.
const RUIM=50,BOM=55,JANELA=2.5;
export function cria(){let L=[],soma=0,aquece=0,bom=0,ini=0,teto=0,sonda=0,espera=20,subiu=1e9,tentou=false,falhou=false;
  return{passo:0,queda:0,
    // quadros por segundo que o aparelho não passa em nível nenhum; 0 se não há esse limite
    get teto(){return teto},set teto(v){teto=v},
    zera(){this.passo=this.queda=0;L=[];soma=bom=ini=teto=sonda=0;espera=20;subiu=1e9;tentou=falhou=false},
    // depois de começar, voltar ou trocar de nível, os primeiros quadros são de preparo e não contam
    quente(s=3){aquece=Math.max(aquece,s);L=[];soma=0},
    parado(){L=[];soma=0},
    // real: duração do quadro em segundos; nivel: o escolhido (0 Baixo a 3 Ultra). Devolve o que mudou, ou null
    quadro(real,nivel){if(aquece>0){aquece-=real;return null}L.push(real);soma+=real;if(soma<JANELA||L.length<4)return null;
      // um engasgo isolado não é lentidão: os quadros mais longos da janela ficam de fora
      const n=L.length,o=L.sort((a,b)=>a-b).slice(0,n<20?n:n-2-Math.floor(n*.05)),q=o.length/o.reduce((a,b)=>a+b,0),t=soma;L=[];soma=0;subiu+=t;
      // baixar a resolução não adiantou: experimenta níveis menores antes de culpar o aparelho
      if(sonda){if(q>=ini*1.1){sonda=ini=0;if(tentou)falhou=true;return'fica'}
        if(this.queda<nivel){sonda++;this.queda++;return'sonda'}
        this.queda-=sonda;sonda=this.passo=0;teto=q;ini=0;return'limite'}
      if(q>=RUIM){teto=0;bom=q>=BOM?bom+t:0;if(this.passo&&bom>=espera){this.passo--;bom=ini=subiu=0;return'volta'}return null}
      bom=0;if(teto&&q>teto*.85)return null;teto=0;ini||=q;if(subiu<15){espera=Math.min(240,espera*2);subiu=1e9}
      const g=Math.max(0,nivel-this.queda);
      if(this.passo>=(g>1?2:3)){
        // nem no menor nível ganhou: quem limita é o aparelho (economia de bateria, tela a 30), não a imagem
        if(ini>=27&&q<ini*1.1){if(g){sonda=g>2?2:1;this.queda+=sonda;this.passo=1;return'sonda'}this.passo=0;teto=q;ini=0;return'limite'}
        if(!g)return null;this.queda++;this.passo=1;ini=0;if(tentou)falhou=true;return'nivel'}
      this.passo++;return this.passo===2&&g>1?'efeitos':'resolucao'},
    // subir um nível inteiro recarrega materiais; por isso só ao começar ou voltar da pausa, e só enquanto não falhar
    tenta(){if(!this.queda||falhou||this.passo>1||bom<20)return false;this.queda--;this.passo=1;bom=ini=0;tentou=true;return true}}}
