// Roda o Animador inteiro em Node (sem navegador) e mede: janela dos golpes, pé escorregando, saltos de pose. uso: node ferramentas/anim_medir.mjs [golpes|pes|tudo]
import { register } from 'module'; import fs from 'fs';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:new URL('../vendor/three/three.module.js','${import.meta.url}').href,shortCircuit:true}:n(s,c)}`));
globalThis.fetch = async u => new Response(fs.readFileSync(new URL(u)));
const THREE = await import('three'), K = await import('../js/gente/corpo.js'), { Animador } = await import('../js/gente/animacao.js'), { ARMAS_GOLPES } = await import('../js/combate.js');
await K.carregarCorpo(); await Animador.carregar();
export function boneco() { const co = new K.Corpo({ musculo: .6 }), e = new K.Esqueleto(co), g = new THREE.Group(); g.add(e.raiz); return { co, e, g, A: new Animador(e, co) }; }
const V = (H, n, o = new THREE.Vector3()) => o.setFromMatrixPosition(H.e.o[n].matrixWorld);
const q = process.argv[2] || 'tudo', dt = 1 / 60;
if (q === 'golpes' || q === 'tudo') {
  console.log('golpe                   dur   ini   fim  | pico_ponta  v(m/s)  %da_energia_na_janela');
  for (const arma in ARMAS_GOLPES) {
    const T = ARMAS_GOLPES[arma], L = [...T.leves.map((d, i) => [`ataque_${arma}_${i + 1}`, d]), [`pesado_${arma}`, T.pesado]];
    for (const [nome, d] of L) {
      if (arma === 'arco' && /pesado/.test(nome)) continue;
      const H = boneco(); H.A.estado.arma = arma; for (let i = 0; i < 40; i++) { H.A.atualizar(dt); }
      H.A.tocar(nome, { dur: d.dur, fade: .07 }); const G = H.A.pega('d'), tip = new THREE.Vector3(), ant = new THREE.Vector3(), Q = new THREE.Quaternion(), vs = [];
      for (let i = 0; i <= Math.ceil(d.dur / dt); i++) {
        H.A.atualizar(dt); H.g.updateMatrixWorld(true);
        const b = /nenhuma/.test(arma) ? (/_1|_3/.test(nome) ? 'hand_l' : 'hand_r') : 'hand_r';
        if (arma === 'nenhuma') { V(H, b, tip); if (/_4/.test(nome)) V(H, 'ball_r', tip); } else { H.e.o.hand_r.getWorldQuaternion(Q); tip.copy(G.pos).add(new THREE.Vector3(0, .8, 0).applyQuaternion(G.quat)).applyMatrix4(H.e.o.hand_r.matrixWorld); }
        if (i) vs.push([(i + .5) * dt - dt, tip.distanceTo(ant) / dt]); ant.copy(tip);
      }
      if (process.env.PERFIL?.split(',').includes(nome)) console.log(nome, vs.map(([t, v]) => t.toFixed(2) + ':' + v.toFixed(0)).join(' '));
      let m = [0, 0], et = 0, ej = 0; for (const [t, v] of vs) { if (v > m[1]) m = [t, v]; et += v * v; if (t >= d.ini - .02 && t <= d.fim + .02) ej += v * v; }
      console.log(nome.padEnd(22), ...[d.dur, d.ini, d.fim].map(x => x.toFixed(2).padStart(5)), ' |', m[0].toFixed(2).padStart(6), m[1].toFixed(1).padStart(8), String(Math.round(100 * ej / et)).padStart(8) + (m[0] < d.ini - .03 ? '  CEDO' : m[0] > d.fim + .03 ? '  TARDE' : ''));
    }
  }
}
if (q === 'pes' || q === 'tudo') {
  console.log('vel(m/s) direção  escorregão médio do pé apoiado (m/s)  p95');
  for (const [nome, ang] of [['frente', 0], ['lado', Math.PI / 2], ['trás', Math.PI]]) for (const v of [.7, 1.5, 2.6, 3.8, 5, 6.6]) {
    if (ang && v > 3.8) continue; const H = boneco(), A = H.A, s = []; A.estado.vel.set(Math.sin(ang) * v, 0, Math.cos(ang) * v); const p = new THREE.Vector3(), ant = {};
    for (let i = 0; i < 400; i++) { H.g.position.x += Math.sin(ang) * v * dt; H.g.position.z += Math.cos(ang) * v * dt; A.atualizar(dt); H.g.updateMatrixWorld(true); for (const l of 'lr') { V(H, 'ball_' + l, p); if (i > 120 && ant[l] && p.y < .045 && ant[l].y < .045) s.push(Math.hypot(p.x - ant[l].x, p.z - ant[l].z) / dt); (ant[l] ||= new THREE.Vector3()).copy(p); } }
    s.sort((a, b) => a - b); console.log(String(v).padStart(5), nome.padEnd(8), (s.reduce((a, b) => a + b, 0) / s.length || 0).toFixed(2).padStart(8), (s[s.length * .95 | 0] || 0).toFixed(2).padStart(8), 'amostras', s.length);
  }
}
