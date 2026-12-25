// Inicialização, telas e laço principal.
import { View } from './render/view.js';
import { Hud, esc } from './hud.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { settings, save } from './settings.js';
import { detect, online, local, NetError } from './net.js';
import { cleanName } from '../shared/session.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id), $$ = (q) => [...document.querySelectorAll(q)];

const KEYS = [
  ['Mouse', 'Mirar'], ['Clique esquerdo', 'Atirar ou construir'], ['Clique direito', 'Aproximar a mira'], ['W A S D', 'Mover'], ['Shift', 'Correr'], ['Espaço', 'Pular'],
  ['C', 'Agachar; correndo, desliza'], ['R', 'Recarregar; com a rampa, gira'], ['1 2 3 4', 'Rifle, escopeta, sniper, pistola'], ['Q', 'Entrar e sair do modo construção'],
  ['Z X V B', 'Parede, rampa, piso, telhado'], ['Roda', 'Trocar arma ou peça'], ['F', 'Editar a construção mirada; F de novo confirma'], ['G', 'Demolir a construção mirada'], ['K', 'Limpar construções (modo livre)'], ['Tab', 'Placar'], ['P ou Esc', 'Pausar'],
];

class App {
  constructor() {
    this.view = new View($('view')); this.hud = new Hud(); this.input = new Input($('view'));
    this.game = null; this.net = null; this.screen = 'home'; this.back = 'home'; this.pick = 'duel'; this.last = performance.now();
    this.#decorate(); this.#bind(); this.#settings();
    this.show('home');
    this.#posers();
    requestAnimationFrame((t) => this.#loop(t));
    const invite = new URLSearchParams(location.search).get('sala');
    if (invite) { $('code').value = invite.toUpperCase().slice(0, 5); this.show('online'); }
  }

  // ---------- Telas ----------

  show(name) {
    if (['controls', 'settings'].includes(name) && !['controls', 'settings'].includes(this.screen)) this.back = this.screen || 'home';
    this.screen = name;
    for (const p of $$('.panel')) p.hidden = p.dataset.screen !== name;
    $('menu').hidden = !name;
    $('menu').classList.toggle('dim', !!this.game?.ready);
    $('touch').hidden = !(this.input.touch && !name);
    if (name === 'online') this.#detect();
  }

  #decorate() {
    const c = document.createElement('canvas'), s = 96; c.width = s; c.height = s * 8;
    const g = c.getContext('2d'), cols = ['#f8f2e4', '#f5b52e', '#ee5a35', '#8fb6e6'];
    for (let i = 0; i < 8; i++) {
      const bg = cols[(i * 3 + 1) % 4], fg = i % 2 ? '#123a80' : cols[(i * 3 + 3) % 4];
      g.save(); g.translate(s / 2, s * i + s / 2); g.rotate(((i * 5) % 4) * Math.PI / 2); g.translate(-s / 2, -s / 2);
      for (const [r, f] of [[0, bg], [0.86, fg], [0.54, bg], [0.28, fg]]) { g.fillStyle = f; if (!r) g.fillRect(0, 0, s, s); else { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * r, 0, Math.PI / 2); g.fill(); } }
      g.restore();
    }
    document.documentElement.style.setProperty('--strip', `url(${c.toDataURL()})`);
    $('keys').innerHTML = KEYS.map(([k, t]) => `<kbd>${k}</kbd><span>${t}</span>`).join('');
  }

  /** Dois duelistas parados na praça enquanto o menu está aberto. */
  #posers() {
    const base = { y: 3, pitch: 0, vx: 0, vz: 0, gr: 1, cr: 0, sl: 0, rl: 0, ads: 0, alive: 1, tool: 0, eye: 1.6 };
    this.poses = [[-1, true, { ...base, x: 2.4, z: 2, yaw: Math.PI / 4 + 0.3, wpn: 1 }], [-2, false, { ...base, x: -2.4, z: -2, yaw: -Math.PI * 0.75 + 0.3, wpn: 2 }]];
  }

  #bind() {
    document.addEventListener('pointerdown', audio.unlock);
    document.addEventListener('keydown', audio.unlock);
    for (const b of $$('button')) b.addEventListener('click', () => audio.play('ui'));
    for (const b of $$('[data-go]')) b.onclick = () => {
      const go = b.dataset.go;
      if (go !== 'duel' && go !== 'training') { this.show(go); return; }
      this.pick = go;
      $('diff-title').textContent = b.querySelector('b').textContent;
      $('diff-text').textContent = go === 'duel' ? 'Vence quem fizer cinco pontos. Cada rodada dura até dois minutos.' : 'Três bots contra você por até cinco minutos. O primeiro lado a 15 abates vence.';
      this.show('diff');
    };
    for (const b of $$('[data-back]')) b.onclick = () => this.show(this.back);
    for (const b of $$('[data-diff]')) b.onclick = () => { save({ diff: b.dataset.diff }); this.playLocal(this.pick, b.dataset.diff); };
    for (const b of $$('[data-play]')) b.onclick = () => this.playLocal(b.dataset.play, settings.diff);
    $('name').value = settings.name;
    $('name').onchange = (e) => { save({ name: e.target.value.trim() ? cleanName(e.target.value) : '' }); e.target.value = settings.name; };
    $('create').onclick = () => this.#online(() => online.create(this.net, this.name));
    $('quick').onclick = () => this.#online(() => online.quick(this.net, this.name));
    $('join').onsubmit = (e) => {
      e.preventDefault();
      const code = $('code').value.trim().toUpperCase();
      if (!/^[A-Z2-9]{5}$/.test(code)) { $('net-error').textContent = 'O código tem 5 letras ou números.'; return; }
      this.#online(() => online.join(this.net, code, this.name));
    };
    $('server').value = settings.server;
    $('server-save').onclick = () => { save({ server: $('server').value.trim() }); this.#detect(); };
    $('lobby-cancel').onclick = () => { this.quit(); this.show('online'); };
    $('lobby-code').onclick = async () => {
      const u = new URL(location.href); u.searchParams.set('sala', this.code); u.hash = '';
      try { await navigator.clipboard.writeText(u.href); $('lobby-hint').textContent = 'Convite copiado. É só colar na conversa.'; } catch { $('lobby-hint').textContent = 'Não deu para copiar. Passe o código em voz alta ou por mensagem.'; }
    };
    $('resume').onclick = () => this.resume();
    $('fullscreen').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
    $('quit').onclick = $('to-menu').onclick = () => { this.quit(); this.show('home'); };
    $('again').onclick = () => this.#again();
    $('view').addEventListener('click', () => { if (this.game?.ready && !this.screen && !this.input.locked && !this.input.free) this.input.capture(); });
    addEventListener('beforeunload', (e) => { if (this.game?.online && this.game.ready && !this.game.over) e.preventDefault(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.game?.ready && !this.game.online && !this.screen) this.pause(); });
  }

  get name() { return settings.name || 'Jogador'; }

  #settings() {
    const fmt = { sens: (v) => v.toFixed(2), adsSens: (v) => v.toFixed(2), fov: (v) => `${v}°`, volume: (v) => `${Math.round(v * 100)}%` };
    for (const id of ['sens', 'adsSens', 'fov', 'volume']) {
      const el = $(id), out = el.previousElementSibling, draw = () => { out.textContent = fmt[id](+el.value); };
      el.value = settings[id]; draw();
      el.oninput = () => { save({ [id]: +el.value }); draw(); if (id === 'volume') audio.setVolume(settings.volume); };
    }
    $('quality').value = settings.quality;
    $('quality').onchange = (e) => { save({ quality: e.target.value }); this.view.setQuality(settings.quality); };
    for (const id of ['autoSprint', 'invertY']) { $(id).checked = settings[id]; $(id).onchange = (e) => save({ [id]: e.target.checked }); }
    audio.setVolume(settings.volume); this.view.setQuality(settings.quality);
  }

  // ---------- Partidas ----------

  playLocal(mode, diff) {
    this.quit();
    this.replay = () => this.playLocal(mode, diff);
    const { link, session, start } = local({ mode, diff }, this.name);
    this.game = new Game(this, { link, session, start });
  }

  async #detect() {
    const seq = (this.detecting = (this.detecting || 0) + 1);
    $('net-error').textContent = ''; $('net-kind').textContent = 'Verificando conexão…'; $('net-ready').hidden = true;
    let net;
    try { net = await detect(settings.server); } catch { net = null; $('net-error').textContent = 'Endereço de servidor inválido.'; }
    if (seq !== this.detecting) return;
    this.net = net; $('net-ready').hidden = !net; $('quick').hidden = net?.kind !== 'ws'; $('create').classList.toggle('main', net?.kind !== 'ws');
    $('net-kind').textContent = !net ? '' : net.kind === 'ws' ? 'Conectado por servidor dedicado.' : 'Conexão direta entre os dois navegadores. Quem cria a sala hospeda a partida.';
  }

  async #online(open) {
    if (this.connecting) return;
    this.connecting = true;
    this.quit();
    const buttons = $$('[data-screen=online] button'); buttons.forEach((b) => { b.disabled = true; });
    $('net-error').textContent = ''; $('net-kind').textContent = 'Conectando…';
    try {
      const r = await open();
      this.code = r.code; this.replay = null;
      $('lobby-code').textContent = r.code; $('lobby-code').hidden = !!r.quick;
      $('lobby-text').textContent = r.quick ? 'Procurando adversário na fila…' : 'Passe este código para o seu adversário.';
      $('lobby-hint').textContent = r.quick ? 'A partida começa sozinha.' : 'Toque no código para copiar o convite. A partida começa sozinha quando a pessoa entrar.';
      this.show('lobby');
      this.game = new Game(this, { link: r.link, early: r.early, online: true });
      const g = this.game, closed = g.sim.on.closed;
      g.sim.on.closed = () => { if (!g.ready && !g.closed) { this.quit(); this.show('online'); $('net-error').textContent = 'A conexão com a sala caiu.'; } else closed(); };
    } catch (e) {
      await this.#detect();
      $('net-error').textContent = e instanceof NetError ? e.message : 'Algo deu errado ao conectar.';
      if (!(e instanceof NetError)) console.error(e);
    } finally { this.connecting = false; buttons.forEach((b) => { b.disabled = false; }); }
  }

  /** Chamado quando a partida (ou revanche) começa de fato. */
  async onStart(game) {
    this.game ||= game;
    this.show(null);
    game.paused = false;
    const ok = await this.input.capture();
    if (!ok && this.game === game && !this.screen) this.pause('Clique para jogar', 'O navegador precisa de um clique para capturar o mouse.');
  }

  pause(title = 'Pausa', text = '') {
    const g = this.game;
    if (!g?.ready || g.over || this.screen) return;
    g.paused = !g.online;
    this.input.release();
    $('pause-title').textContent = title; $('pause-text').textContent = text || (g.online ? 'A partida online continua rolando.' : '');
    this.show('pause');
  }
  async resume() {
    if (!this.game) return;
    this.show(null);
    if (!(await this.input.capture())) { this.pause('Quase lá', 'O navegador bloqueou o mouse por um instante. Clique em Continuar de novo.'); return; }
    if (this.game) this.game.paused = false;
  }

  quit() { this.input.release(); this.game?.close(); this.game = null; }

  onEnd(e, game) {
    const sim = game.sim, won = e.team === sim.team, draw = e.team === 0;
    audio.play(won ? 'win' : 'lose');
    setTimeout(() => {
      if (this.game !== game || !game.over) return;
      this.input.release();
      const mine = e.board.filter((p) => p.team === sim.team), foes = e.board.filter((p) => p.team !== sim.team), sum = (l) => l.reduce((n, p) => n + p.score, 0);
      $('end-title').textContent = e.reason === 'lost' ? 'Conexão perdida' : draw ? 'Empate' : won ? 'Vitória' : 'Derrota';
      $('end-text').textContent = { left: 'O adversário saiu da partida.', lost: 'Não foi possível falar com o outro lado.', time: 'O tempo acabou.', rounds: 'Limite de rodadas atingido.', score: won ? 'A arena é sua.' : 'O rival chegou primeiro ao placar final.' }[e.reason] || '';
      $('end-score').textContent = e.board.length ? `${sum(mine)} – ${sum(foes)}` : '';
      $('end-table').innerHTML = e.board.length ? `<tr><th></th><th>Abates</th><th>Dano</th><th>Precisão</th><th>Peças</th></tr>${[...mine, ...foes].map((p) => `<tr><td>${esc(p.name)}</td><td>${Number(p.kills) || 0}</td><td>${Math.round(p.dmg) || 0}</td><td>${p.shots ? Math.round((p.hits / p.shots) * 100) || 0 : 0}%</td><td>${Number(p.builds) || 0}</td></tr>`).join('')}` : '';
      $$('.panel.end')[0].classList.toggle('lose', !won && !draw);
      const gone = e.reason === 'left' || e.reason === 'lost';
      $('again').disabled = game.online && gone;
      $('again').firstElementChild.textContent = game.online ? (gone ? 'Adversário saiu' : 'Pedir revanche') : 'Jogar de novo';
      this.show('end');
    }, 900);
  }
  #again() {
    if (this.game?.online) { this.game.sim.send({ t: 'rematch' }); $('again').disabled = true; $('again').firstElementChild.textContent = 'Esperando o adversário…'; return; }
    this.replay?.();
  }
  onRematch() { if (!$('again').disabled) $('again').firstElementChild.textContent = 'O rival quer revanche: aceitar'; }
  onOpponentGone() { $('again').disabled = true; $('again').firstElementChild.textContent = 'Adversário saiu'; }

  // ---------- Laço ----------

  #loop(t) {
    requestAnimationFrame((n) => this.#loop(n));
    const dt = Math.min(0.1, Math.max(0.0005, (t - this.last) / 1000));
    this.last = t;
    try {
      this.view.adapt(dt);
      if (this.game?.ready) this.game.frame(dt);
      else {
        for (const [id, mine, s] of this.poses) this.view.char(id, mine).update(s, dt);
        this.view.orbit(t / 1000);
      }
      this.view.render(dt);
    } catch (e) { if (!this.failed) { this.failed = true; console.error(e); } }
  }
}

try {
  window.cobogo = new App();
  $('load').classList.add('done');
} catch (e) {
  console.error(e);
  $('load').textContent = 'Não foi possível iniciar o WebGL neste navegador. Ative a aceleração gráfica e recarregue.';
}
