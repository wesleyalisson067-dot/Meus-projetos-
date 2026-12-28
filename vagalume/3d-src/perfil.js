// Perfil salvo no aparelho, em duas cópias: se uma estragar, a outra vale.
const A='vagalume3d-perfil',B=A+'-copia';
export const vazio=()=>({v:1,aula:false,melhorCombo:0,manobras:0,quedas:0});
const le=(k,ls)=>{try{const o=JSON.parse(ls.getItem(k)||'null');return o&&typeof o==='object'&&o.v?o:null}catch(e){return null}};
// Só aceita campos conhecidos, do tipo certo e com números possíveis.
export function limpa(o,base=vazio()){if(!o||typeof o!=='object')return base;for(const k in base){const a=base[k],b=o[k];if(Array.isArray(a)){if(Array.isArray(b))base[k]=b}else if(a&&typeof a==='object'){if(b&&typeof b==='object'&&!Array.isArray(b))base[k]={...a,...b}}else if(typeof b===typeof a&&(typeof b!=='number'||(Number.isFinite(b)&&b>=0)))base[k]=b}return base}
export const carrega=(ls,base)=>limpa(le(A,ls)||le(B,ls),base);
export function salva(p,ls){try{const t=JSON.stringify(p);ls.setItem(A,t);ls.setItem(B,t);return true}catch(e){return false}}
