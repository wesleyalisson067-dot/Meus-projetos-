import assert from 'node:assert/strict';import * as M from './musica.js';import {CIDADES} from './cidades.js';
const ok=n=>console.log('ok -',n);assert(M.TEMAS.length>=5+CIDADES.length);
for(const t of M.TEMAS){let a=0,b=0,n=0;for(let k=0;k<64;k++){const x=M.passo(t,k,.1),y=M.passo(t,k,1);a+=x.length;b+=y.length;for(const o of y)if(o.n!==undefined){n++;assert(o.n>=30&&o.n<=100,'nota fora: '+o.n);assert(t.e.includes(((o.n-t.r)%12+12)%12),'fora da escala')}}assert(b>a*4&&n>40)}
ok('cada mapa tem tema próprio, sempre na escala');ok('quanto mais ação, mais instrumentos');
