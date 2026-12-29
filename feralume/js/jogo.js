// Feralume: liga os módulos (menu, criador, mundo, jogador, inimigos) e roda o laço do jogo.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectar } from './qualidade.js';
import { Fisica } from './fisica.js';
import { Combate } from './combate.js';
import { Jogador } from './jogador.js';
import { CameraJogador } from './camera.js';
import { Ser } from './ia.js';
import { Ui } from './ui/ui.js';
import { Pessoa } from './gente/pessoa.js';
import { Terreno } from './mundo/terreno.js';
import { Ceu, configurarRenderer } from './mundo/ceu.js';
import { Construcoes } from './mundo/construcoes.js';
import { Flora } from './mundo/flora.js';
import { Pos } from './mundo/pos.js';
import { Regras } from './rpg/regras.js';
import { ligarHistoria } from './historia_mundo.js';
import { ligarNarrativa } from './rpg/historia.js';
import { Detalhes } from './mundo/detalhes.js';
import { Fauna } from './fauna.js';
import { ligarMoradores } from './mundo/moradores.js';
import { Som } from './som/som.js';
import { ligarColeta } from './mundo/coleta.js';
import { Fx } from './fx/fx.js';

const FUNDO_MASMORRA = 2500; // a masmorra fica fora do mapa (x=3000): ali o chão é só o das construções
const respiro = () => new Promise(r => requestAnimationFrame(r));

export async function iniciar(canvas) {
  const q = detectar(), op = new URLSearchParams(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: q.nivel !== 'baixa', powerPreference: 'high-performance', preserveDrawingBuffer: op.has('foto') });
  configurarRenderer(renderer, q);
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixel || (q.nivel === 'baixa' ? 1 : 1.5)));
  const camera = new THREE.PerspectiveCamera(58, 1, .08, 6000), cena = new THREE.Scene();
  const ajustar = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', ajustar); ajustar();

  const J = window.J = { q, renderer, camera, cena, inimigos: [], npcs: [], feras: [] };
  const palco = J.palco = criarPalco(renderer, q);
  const regras = J.regras = new Regras({ armazem: localStorage });
  const ui = new Ui(J); await ui.iniciar();
  J.som = new Som(J);

  // ---- menu e criação do personagem
  let cfg = null;
  let quadroAnt = performance.now();
  const lacoPalco = () => {
    if (J.jogando) return;
    const agora = performance.now(), dt = Math.min(.05, (agora - quadroAnt) / 1000); quadroAnt = agora;
    ui.atualizar(dt); palco.desenhar(dt); requestAnimationFrame(lacoPalco);
  };
  requestAnimationFrame(lacoPalco);
  // jogo salvo: a ficha do menu ou, se ela sumiu, a que foi junto no save
  const salvo = () => ler() || (regras.carregar() ? regras.e.cfg : null);
  if (op.has('direto')) { // ?direto continua o que houver; ?direto&novo (ou &povo=) começa do zero
    if (!op.has('novo') && !op.has('povo') && regras.vagas().some(Boolean)) { cfg = salvo(); J.continuar = !!cfg; }
    if (!cfg) { cfg = { povo: op.get('povo') || 'humano', roupa: 'prisioneiro' }; gravar(cfg); }
  } else {
    ui.fimCarregar?.();
    while (!cfg) {
      const escolha = await ui.menu();
      if (escolha === 'continuar') { cfg = salvo(); if (!cfg) ui.aviso('Ainda não há jogo salvo.'); else J.continuar = true; continue; }
      ui.nevoa?.limpar?.();
      cfg = await ui.criador();
      if (cfg) gravar(cfg);
    }
  }
  palco.fechar();
  await carregarMundo(J, cfg, ui, ajustar);
}

const ler = () => { try { return JSON.parse(localStorage.getItem('feralume_cfg')); } catch { return null; } };
const gravar = c => { try { localStorage.setItem('feralume_cfg', JSON.stringify(c)); } catch { /* sem armazenamento */ } };

// ---- palco do criador: um boneco em estúdio, atrás das telas
function criarPalco(renderer, q) {
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .05, 60);
  cena.background = new THREE.Color('#17140f');
  cena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .45;
  const luz = (cor, i, x, y, z) => { const l = new THREE.DirectionalLight(cor, i); l.position.set(x, y, z); cena.add(l); };
  luz('#ffe4c4', 2.6, 1.6, 2.8, 2.4); luz('#8fb0ff', .5, -3, 1.6, 1.2); luz('#ffc58a', 2.2, -1.4, 2.4, -3);
  let pessoa = null, pedido = null, ocupado = false, giro = 0, dist = 1, area = 'corpo', quadro = null;
  const AREAS = { corpo: [.52, 1.15], tronco: [.75, .6], rosto: [.93, .24], costas: [.62, .9] };

  async function montar() {
    if (ocupado) return; ocupado = true;
    while (pedido) {
      const { cfg, mudou } = pedido; pedido = null;
      try {
        if (pessoa && !['povo', 'roupa', 'corpo', 'tudo'].includes(mudou)) await pessoa.aparencia(cfg);
        else {
          const nova = await Pessoa.criar(structuredClone(cfg), { q, lod: 0, heroi: true });
          pessoa?.dispose(); pessoa = nova; cena.add(pessoa.g);
        }
      } catch (e) { console.warn('palco', e); }
    }
    ocupado = false;
  }
  return {
    mostrar(cfg, o = {}) { pedido = { cfg, mudou: pedido && pedido.mudou !== o.mudou ? 'tudo' : o.mudou || 'tudo' }; if (o.area) area = o.area; if (o.quadro) quadro = o.quadro; montar(); },
    zoom(a, qd) { area = a; if (qd) quadro = qd; },
    girar(r) { giro += r; },
    aproximar(k) { dist = Math.min(1.6, Math.max(.6, dist * (1 - k * .1))); },
    fechar() { pedido = null; pessoa?.dispose(); pessoa = null; cam.clearViewOffset(); },
    desenhar(dt) {
      const W = innerWidth, H = innerHeight, alt = pessoa?.corpo?.altura || pessoa?.altura || 1.8, [f, m] = AREAS[area] || AREAS.corpo;
      cam.aspect = W / H; if (quadro) cam.setViewOffset(W, H, W / 2 - (quadro.x + quadro.w / 2), H / 2 - (quadro.y + quadro.h / 2), W, H);
      const d = (alt * m) / (2 * Math.tan(cam.fov * Math.PI / 360)) * dist * 1.1;
      cam.position.set(0, alt * f, d); cam.lookAt(0, alt * f, 0); cam.updateProjectionMatrix();
      if (pessoa) { pessoa.g.rotation.y = giro; pessoa.atualizar(dt, {}); }
      renderer.render(cena, cam);
    },
  };
}

async function carregarMundo(J, cfg, ui) {
  const { q, renderer, camera, cena, regras } = J;
  ui.carregar(0, 'Desenhando o mapa');
  const terreno = J.terreno = new Terreno({ cena, q });
  await terreno.carregar(p => ui.carregar(p * .4, 'Erguendo as montanhas'));
  // dentro da masmorra o relevo não existe
  const chao = Object.create(terreno);
  chao.altura = (x, z) => x > FUNDO_MASMORRA ? -1000 : terreno.altura(x, z);
  chao.agua = (x, z) => x > FUNDO_MASMORRA ? -Infinity : terreno.agua(x, z);
  chao.lava = (x, z) => x <= FUNDO_MASMORRA && terreno.lava(x, z);
  chao.solo = (x, z) => x > FUNDO_MASMORRA ? 'pedra' : terreno.solo(x, z);
  J.terreno = chao; J._alt = chao.altura; // câmera, jogador e IA enxergam o mesmo chão

  const ceu = J.ceu = new Ceu({ cena, renderer, camera, q, terreno });
  await ceu.carregar(p => ui.carregar(.4 + p * .1, 'Acendendo o céu'));
  const fisica = J.fisica = new Fisica(chao);
  const obras = J.construcoes = new Construcoes({ cena, terreno: chao, fisica, q, renderer });
  await obras.carregar(p => ui.carregar(.5 + p * .35, 'Levantando as muralhas'));
  await obras.preparar('masmorra');
  J.fenos = obras.pontos.filter(p => p.tipo === 'feno');
  J.esconderijos = obras.pontos.filter(p => p.tipo === 'esconderijo').map(p => ({ x: p.x, z: p.z, r: p.dados?.r || 1.1 }));

  const flora = J.flora = new Flora({ cena, terreno: chao, q, fisica, renderer });
  await flora.carregar(p => ui.carregar(.85 + p * .03, 'Plantando as florestas'));
  // pedras, ruínas e acampamentos: se falharem, o jogo abre sem eles
  let detalhes = J.detalhes = new Detalhes({ cena, terreno: chao, q, fisica });
  await detalhes.carregar(p => ui.carregar(.87 + p * .01, 'Espalhando ruínas')).catch(e => { console.warn('detalhes', e); detalhes = null; });
  ui.carregar(.88, 'Dando vida ao personagem');
  new Combate(J);
  const povo = cfg.povo || 'humano';
  // o jogo começa na cela: veste trapos; o que estiver equipado no save entra depois (historia_mundo.js)
  const pessoa = await Pessoa.criar({ ...structuredClone(cfg), roupa: 'prisioneiro' }, { q, lod: 0, heroi: true }); cena.add(pessoa.g);
  const inicio = obras.pontos.find(p => p.tipo === 'spawn' && p.dados?.id === 'inicio') || { x: 0, y: 0, z: 0, ry: 0 };
  const jogador = J.jogador = new Jogador(J, pessoa, { povo, x: inicio.x, y: inicio.y, z: inicio.z, ry: inicio.ry });
  const visao = new CameraJogador(J);
  J.fx = new Fx({ cena, camera, q, fisica, J });
  ui.povo?.(povo);

  // guardas da masmorra
  const guardas = obras.pontos.filter(p => p.lugar === 'masmorra' && (p.tipo === 'guarda' || p.tipo === 'patrulha'));
  for (const [i, p] of guardas.entries()) {
    const d = p.dados || {};
    const s = new Ser(J, { x: p.x, y: p.y, z: p.z, ry: p.ry, time: 'rei', rota: d.rota, nome: d.nome, d: { arma: d.arma || 'espada' } });
    s.chave = 'masm' + i; // para o morto não voltar ao continuar
    try {
      s.pessoa = await Pessoa.criar({ povo: 'humano', seed: 40 + i, roupa: 'soldado_rei', armas: d.arma === 'arco' ? { e: 'arco_caca' } : { d: { lanca: 'lanca_guarda', machado: 'machado_lenha' }[d.arma] || 'espada_soldado' } }, { q, lod: 1 });
      cena.add(s.pessoa.g);
    } catch (e) { console.warn('guarda', e); continue; }
    J.inimigos.push(s);
  }

  // regras e história (o ouvinte precisa existir antes de começar)
  const historia = J.historia = ligarHistoria(J);
  let salvarAgora = () => {};
  const fauna = J.fauna = new Fauna(J); await fauna.carregar().catch(e => console.warn('fauna', e));
  ligarNarrativa(J); // cenas, dicas, cartas e epílogo (antes de começar a história)
  historia.comecar(cfg, povo); // jogo novo ou salvo
  const moradores = J.moradores = ligarMoradores(J); // jogo novo, ou o salvo quando J.continuar
  if (detalhes) { detalhes.ligarFlora(flora); detalhes.ligarJogo(J, regras); }
  const coleta = ligarColeta(J);
  salvarAgora = () => historia.salvar();

  J.atravessar = atravessar;
  async function atravessar(ponto) {
    const para = ponto.dados?.para, destino = para === 'masmorra' ? 'masmorra' : 'saida';
    await obras.preparar(destino);
    const s = obras.pontos.find(p => p.lugar === destino && p.tipo === 'spawn');
    if (s) jogador.teleportar(s.x, s.y, s.z, s.ry);
  }

  // porta ou alavanca ao alcance (a história também usa, para o botão mostrar "Abrir a porta")
  J.portaPerto = () => {
    let perto = null, md = 2.4;
    for (const p of obras.pontos) {
      if (!['porta', 'alavanca'].includes(p.tipo) || Math.abs(p.y - jogador.pos.y) > 2.5) continue;
      const d = Math.hypot(p.x - jogador.pos.x, p.z - jogador.pos.z); if (d < md) { md = d; perto = p; }
    }
    return perto;
  };
  J.usarPorta = perto => {
    const d = perto.dados;
    regras.emitir('interagiu', { alvo: d.id });
    if (perto.tipo === 'alavanca') { obras.porta(d.id, !obras.aberta(d.id)); if (d.abre) obras.porta(d.abre, true); return; }
    if (d.alavanca) { ui.aviso('Trancada. Procure a alavanca.'); return; }
    obras.porta(d.id, !obras.aberta(d.id));
  };
  jogador.aoInteragir = () => {
    if (historia.interagir()) return true;
    const perto = J.portaPerto(); if (!perto) return false;
    J.usarPorta(perto); return true;
  };
  jogador.aoMorrer = async () => {
    const r = await ui.morte({});
    if (r === 'menu') { location.reload(); return; }
    jogador.renascer?.(); await historia.renascer();
  };
  J.sairMenu = () => { salvarAgora(); location.reload(); };
  // efeitos de imagem: oclusão nos cantos, brilho e bordas lisas (desligados na qualidade baixa)
  const pos = J.pos = new Pos({ renderer, cena, camera, q });
  addEventListener('resize', () => pos.tamanho());

  ui.carregar(1, 'Pronto'); ui.fimCarregar();
  J.jogando = true; ui._jogando = true; ui.mudouPilha();
  ui.legenda?.('', 'Você acorda numa cela do rei. Abra a porta e fuja.', 7);

  // luz de preenchimento na masmorra: sem ela as pessoas ficam quase pretas contra a parede
  const fresta = new THREE.PointLight(0xffd9b4, 0, 9, 1.6); cena.add(fresta);
  let vidaAnt = jogador.vida, ant = performance.now(), atravessando = false, tPos = 0, tSemDano = 0;
  // um erro num quadro não pode congelar o jogo: o laço é agendado antes
  const quadro = () => {
    requestAnimationFrame(quadro);
    const agora = performance.now(), dtReal = Math.min(.05, (agora - ant) / 1000); ant = agora;
    const c = J.controles; c.atualizar(dtReal);
    if (!ui.pausado) {
      const dt = J.combate.tempo.passo(dtReal);
      jogador.atualizar(dt, c);
      tSemDano = jogador.vida < vidaAnt ? 0 : tSemDano + dt;
      if (tSemDano > 6 && !jogador.emCombate && jogador.vivo && jogador.vida < jogador.vidaMax * .6) jogador.vida = Math.min(jogador.vidaMax * .6, jogador.vida + jogador.vidaMax * .03 * dt);
      if (jogador.vida < vidaAnt) pos.dano((vidaAnt - jogador.vida) / 30); vidaAnt = jogador.vida;
      for (const s of J.inimigos) {
        const dist = s.pos.distanceTo(camera.position);
        if (s.pessoa) s.pessoa.g.visible = dist < 45;
        if (dist < 60) s.atualizar(dt, dist);
      }
      J.combate.atualizar(dt);
      J.fx.atualizar(dt);
      visao.atualizar(dtReal, c);
      const p = jogador.pos;
      regras.tick(dt);
      historia.atualizar(dt);
      fauna.atualizar(dt);
      coleta.atualizar(dt, p);
      moradores.atualizar(dt);
      if ((tPos += dt) > .33) { tPos = 0; regras.missoes.posicao(p.x, p.y, p.z); }
      obras.atualizar(dt, p, ceu);
      const dentro = p.x > FUNDO_MASMORRA;
      fresta.intensity = dentro ? 7 : 0; fresta.position.set((camera.position.x + p.x) / 2, p.y + 2.1, (camera.position.z + p.z) / 2);
      ceu.luzAmbiente(dentro || obras.dentro);
      terreno.malha.visible = terreno.cenaAgua.visible = !dentro;
      if (!dentro) terreno.atualizar(dt, camera, p);
      ceu.atualizar(dt, p, dentro ? 'masmorra' : terreno.bioma(p.x, p.z));
      flora.atualizar(dt, camera, p, ceu.vento);
      if (!dentro) detalhes?.atualizar(dt, camera, p);
      const saida = !atravessando && obras.pontos.find(o => o.tipo === 'saida' && !o.dados?.fechado && Math.abs(o.y - p.y) < 3 && Math.hypot(o.x - p.x, o.z - p.z) < (o.dados?.r || 1.6));
      if (saida) { atravessando = true; ui.transicao(() => atravessar(saida)).finally?.(() => setTimeout(() => { atravessando = false; }, 1500)); }
    }
    else if (J.cinema?.ativo) { visao.atualizar(dtReal, c); obras.atualizar(0, jogador.pos, ceu); ceu.atualizar(0, jogador.pos, jogador.pos.x > FUNDO_MASMORRA ? 'masmorra' : terreno.bioma(jogador.pos.x, jogador.pos.z)); } // a cena mostra o mundo parado
    ui.hud({ vida: jogador.vida, vidaMax: jogador.vidaMax, folego: jogador.folego, folegoMax: jogador.folegoMax, energia: jogador.energia, energiaMax: jogador.energiaMax, objetivo: regras.missoes.objetivoAtual(), poderes: J.fx.hudPoderes(), montado: jogador.estado === 'montado', fera: jogador.hudMontaria(), dom: jogador.hudDom() });
    ui.atualizar(dtReal);
    if (ui.precisaCena) pos.render(dtReal);
  };
  await respiro();
  requestAnimationFrame(quadro);
}
