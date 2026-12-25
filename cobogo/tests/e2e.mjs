// Joga de verdade no Chromium: teclado, mouse, menus e duas abas online (WebSocket e P2P).
// Uso: npm run test:e2e   (SHOTS=pasta salva capturas de tela; um argumento filtra por nome)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createServer } from '../server/index.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { server } = createServer();
await new Promise((ok) => { server.listen(0, ok); });
const URL0 = `http://localhost:${server.address().port}/`, shots = process.env.SHOTS;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errors = [];
const only = process.argv[2];

async function page(opts = {}, url = URL0) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, ...opts }), p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.stack)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript(() => { localStorage['cobogo.settings'] ||= JSON.stringify({ quality: 'low' }); });
  await p.goto(url); await p.waitForFunction(() => window.cobogo);
  // Sem tela, o Chromium recentra o cursor capturado com saltos falsos. Nos testes a mira só muda por look() ou turn().
  await p.evaluate(() => { const i = cobogo.input; window.turn = i.look.bind(i); i.look = () => {}; });
  return p;
}
const me = (p) => p.evaluate(() => ({ ...cobogo.game.sim.me }));
const until = (p, f, a, timeout = 20000) => p.waitForFunction(f, a, { timeout, polling: 30 });
const snap = (p, n) => (shots ? p.screenshot({ path: path.join(shots, `${n}.png`) }) : null);
const live = (p) => until(p, () => cobogo.game?.sim.snap?.ph === 'live' && !cobogo.screen, null, 30000);
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const look = (p, yaw, pitch = 0) => p.evaluate(([y, q]) => { cobogo.input.yaw = y; cobogo.input.pitch = q; }, [yaw, pitch]);
const put = (p, o) => p.evaluate((v) => { const g = cobogo.game; Object.assign(g.session.match.players.get(g.sim.id).s, v); }, o);
/** Espera N ticks de simulação, seja qual for o FPS da máquina. */
const ticks = async (p, n) => { const t = await p.evaluate(() => cobogo.game.sim.tick); await until(p, (x) => cobogo.game.sim.tick >= x, t + n); };
/** Faz `act` e exige que `f` seja verdade em algum quadro seguinte (estados que duram pouco). */
const frame = async (p, f, act) => { const seen = p.waitForFunction(f, null, { timeout: 5000, polling: 'raf' }); await act(); await seen; };
/** Segura o botão esquerdo por N ticks. */
const click = async (p, n = 4) => { await p.mouse.down(); await ticks(p, n); await p.mouse.up(); await ticks(p, 6); };

async function step(name, f) {
  if (only && !name.includes(only)) return;
  const t = Date.now();
  try { await f(); console.log(`ok   ${name} (${Date.now() - t} ms)`); } catch (e) { console.log(`ERRO ${name}\n${e.stack}`); process.exitCode = 1; }
}

await step('modo livre: movimento, armas, construção, edição', async () => {
  const p = await page();
  await p.click('[data-play=free]'); await live(p);
  assert.ok(await p.evaluate(() => cobogo.input.locked), 'mouse capturado');
  await put(p, { x: -18, y: 0, z: 26 }); await ticks(p, 5);
  const a = await me(p); await p.keyboard.down('KeyW'); await ticks(p, 30);
  assert.ok(a.z - (await me(p)).z > 1.5, 'W anda');
  await p.keyboard.down('ShiftLeft'); await ticks(p, 20); assert.ok(Math.abs((await me(p)).vz) > 7, 'Shift corre');
  await frame(p, () => cobogo.game.sim.me.y > 0.1, () => p.keyboard.press('Space')); await ticks(p, 60); // Espaço pula
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
  await put(p, { x: -18, y: 0, z: 26, vx: 0, vz: 0 }); await ticks(p, 5);
  await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); await ticks(p, 20); await frame(p, () => cobogo.game.sim.me.sl > 0, () => p.keyboard.down('KeyC')); await snap(p, 'slide'); // C desliza
  await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); await ticks(p, 60);
  assert.equal((await me(p)).cr, 1, 'C agacha'); await p.keyboard.up('KeyC'); await ticks(p, 10); assert.equal((await me(p)).cr, 0);

  const y0 = await p.evaluate(() => cobogo.input.yaw); 
  await p.evaluate(() => { cobogo.input.look = window.turn; dispatchEvent(new MouseEvent('mousemove', { movementX: 120, movementY: -20 })); cobogo.input.look = () => {}; }); await ticks(p, 3);
  assert.notEqual(await p.evaluate(() => cobogo.input.yaw), y0, 'mouse gira a mira');

  for (const [k, w, mag] of [['Digit2', 2, 6], ['Digit3', 3, 5], ['Digit4', 4, 12], ['Digit1', 1, 30]]) {
    await p.keyboard.press(k); await ticks(p, 20); assert.equal((await me(p)).wpn, w);
    await click(p, 3); assert.ok((await me(p)).ammo[w] < mag, `arma ${w} dispara`);
    await p.keyboard.press('KeyR'); await ticks(p, 5); assert.ok((await me(p)).rl > 0, 'R recarrega');
    await ticks(p, 165); assert.equal((await me(p)).ammo[w], mag);
  }
  await p.keyboard.press('Digit3'); await p.mouse.down({ button: 'right' }); await ticks(p, 30);
  assert.ok(await p.isVisible('#scope'), 'luneta do sniper'); await snap(p, 'sniper'); await p.mouse.up({ button: 'right' }); await p.keyboard.press('Digit1');

  await put(p, { x: -18, y: 0, z: 22 }); await look(p, 0); await ticks(p, 5);
  await p.keyboard.press('KeyQ'); await ticks(p, 5); assert.equal((await me(p)).tool, 1, 'Q entra na construção');
  await click(p); await ticks(p, 10); await snap(p, 'parede');
  const pieces = () => p.evaluate(() => [...cobogo.game.session.match.world.pieces.values()].map((q) => [q.key, q.mask, q.rot]));
  assert.deepEqual((await pieces()).map((q) => q[0]), ['w2,0,12,1']);
  await p.keyboard.press('KeyF'); await ticks(p, 4); assert.ok(await p.evaluate(() => !!cobogo.game.editing), 'F abre a edição');
  await snap(p, 'edicao'); await click(p, 3); await p.keyboard.press('KeyF'); await ticks(p, 6);
  assert.notEqual((await pieces())[0][1], 511, 'edição aplicada na autoridade'); await snap(p, 'editada');
  for (const [k, pre, yaw] of [['KeyX', 'c', Math.PI / 2], ['KeyV', 'f', Math.PI / 2], ['KeyB', 'c', -Math.PI / 2]]) {
    await look(p, yaw); await p.keyboard.press(k); await ticks(p, 4);
    const n = (await pieces()).length; await click(p, 2);
    const l = await pieces(); assert.equal(l.length, n + 1, `${k} constrói`); assert.equal(l[n][0][0], pre);
  }
  await snap(p, 'pecas');
  await look(p, 0); await ticks(p, 3); const n = (await pieces()).length; await p.keyboard.press('KeyG'); await ticks(p, 8);
  assert.ok((await pieces()).length < n, 'G demole'); await p.keyboard.press('KeyK'); await ticks(p, 6); assert.equal((await pieces()).length, 0, 'K limpa');
  await p.keyboard.press('KeyQ'); await ticks(p, 5); assert.equal((await me(p)).tool, 0);

  // Mira num alvo de treino e acerta
  await put(p, { x: -6, y: 0, z: -2 }); await p.keyboard.press('Digit1'); await p.mouse.down({ button: 'right' }); await ticks(p, 20);
  await look(p, Math.atan2(0.5, 11), -0.09); await ticks(p, 3); await p.mouse.down(); await ticks(p, 40); await snap(p, 'tiro'); await p.mouse.up(); await p.mouse.up({ button: 'right' }); await ticks(p, 4);
  assert.ok(await p.evaluate(() => cobogo.game.sim.snap.st.hits) > 0, 'acerta o alvo');
  await p.keyboard.press('KeyP'); await until(p, () => cobogo.screen === 'pause'); const t = await p.evaluate(() => cobogo.game.sim.tick); await wait(400);
  assert.equal(await p.evaluate(() => cobogo.game.sim.tick), t, 'pausa congela'); await snap(p, 'pausa');
  await wait(1300); await p.click('#resume'); await until(p, () => !cobogo.screen); await ticks(p, 5);
  await p.context().close();
});

await step('duelo contra bot: rodadas, vitória, derrota e revanche', async () => {
  const p = await page(); await p.click('[data-go=duel]'); await snap(p, 'dificuldade'); await p.click('[data-diff=hard]');
  await until(p, () => cobogo.game?.sim.snap?.ph === 'countdown'); await live(p);
  await ticks(p, 240); await snap(p, 'duelo');
  const win = (id) => p.evaluate((i) => { const m = cobogo.game.session.match, [a, b] = [...m.players.values()]; m.hurt(i ? b : a, 999, i ? a : b); }, id);
  const over = () => p.evaluate(() => cobogo.game.over);
  const play = async (who) => { for (let i = 0; i < 12 && !(await over()); i++) { await live(p); await win(who); await until(p, () => cobogo.game.over || cobogo.game.sim.snap.ph !== 'live'); if (i === 0 && who) await snap(p, 'ponto'); await until(p, () => cobogo.game.over || cobogo.game.sim.snap.ph === 'countdown'); } };
  await play(1); await until(p, () => cobogo.screen === 'end');
  assert.equal(await p.textContent('#end-title'), 'Vitória'); assert.match(await p.textContent('#end-score'), /^5 – \d$/); await snap(p, 'vitoria');
  await p.click('#again'); await live(p); assert.equal(await p.evaluate(() => cobogo.game.sim.snap.rd), 1);
  await play(0); await until(p, () => cobogo.screen === 'end');
  assert.equal(await p.textContent('#end-title'), 'Derrota'); await snap(p, 'derrota');
  await p.click('#to-menu'); assert.ok(await p.isVisible('[data-screen=home]')); await p.context().close();
});

await step('treino contra três bots', async () => {
  const p = await page(); await p.click('[data-go=training]'); await p.click('[data-diff=hard]'); await live(p);
  await until(p, () => cobogo.game.sim.snap.st.deaths > 0, null, 60000); await snap(p, 'treino');
  await until(p, () => cobogo.game.sim.me.alive === 1); await p.context().close();
});

async function duel(a, b, tag) {
  await Promise.all([a, b].map((p) => until(p, () => cobogo.game?.ready, null, 30000)));
  await wait(300);
  for (const p of [a, b]) if (await p.evaluate(() => cobogo.screen === 'pause')) await p.click('#resume');
  await Promise.all([live(a), live(b)]);
  const foe = (p) => p.evaluate(() => { const s = cobogo.game.sim, q = [...s.players.values()].find((x) => x.id !== s.id); return { ...q.cur, name: q.name }; });
  assert.equal((await foe(a)).name, 'Beto'); assert.equal((await foe(b)).name, 'Ana');
  const f0 = await foe(b); await a.keyboard.down('KeyW'); await a.keyboard.down('KeyD'); await wait(900); await a.keyboard.up('KeyW'); await a.keyboard.up('KeyD'); await wait(700);
  const f1 = await foe(b), sa = await me(a);
  assert.ok(Math.hypot(f1.x - f0.x, f1.z - f0.z) > 1, 'adversário vê o movimento'); assert.ok(Math.hypot(f1.x - sa.x, f1.z - sa.z) < 0.2, 'posições iguais');
  await a.keyboard.press('KeyZ'); await wait(150); await a.mouse.down(); await wait(250); await a.mouse.up(); await wait(600);
  const list = (p) => p.evaluate(() => [...cobogo.game.sim.world.pieces.keys()].sort());
  assert.ok((await list(a)).length > 0); assert.deepEqual(await list(a), await list(b), 'construções iguais nas duas telas');
  await a.keyboard.press('Digit1'); await wait(300);
  // Ana acompanha Beto com a mira e atira até eliminar
  await a.evaluate(() => {
    const g = cobogo.game;
    window.aimbot = setInterval(() => {
      const q = [...g.sim.players.values()].find((x) => x.id !== g.sim.id).cur, c = cobogo.view.camera.position;
      if (!q) return;
      const dx = q.x - c.x, dy = q.y + 1 - c.y, dz = q.z - c.z;
      cobogo.input.yaw = Math.atan2(-dx, -dz); cobogo.input.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    }, 8);
  });
  await a.keyboard.down('KeyW'); await a.mouse.down(); await snap(a, `${tag}-a`); await snap(b, `${tag}-b`);
  await until(b, () => cobogo.game.sim.snap.sc.some((q) => q[1] > 0), null, 90000);
  await a.mouse.up(); await a.keyboard.up('KeyW'); await a.evaluate(() => clearInterval(window.aimbot)); await wait(300);
  const sc = (p) => p.evaluate(() => cobogo.game.sim.snap.sc.map((q) => q[1]));
  assert.deepEqual(await sc(a), await sc(b)); assert.ok(await a.evaluate(() => cobogo.game.sim.ping) > 0);
  await b.context().close();
  await until(a, () => cobogo.screen === 'end', null, 40000); assert.equal(await a.textContent('#end-title'), 'Vitória'); assert.match(await a.textContent('#end-text'), /saiu/);
  assert.ok(await a.isDisabled('#again')); await a.context().close();
}
const named = async (p, n) => { await p.fill('#name', n); await p.dispatchEvent('#name', 'change'); await p.click('[data-go=online]'); await p.waitForSelector('#create:visible'); };

await step('online por servidor: sala com código', async () => {
  const [a, b] = [await page(), await page()]; await named(a, 'Ana'); await named(b, 'Beto'); await snap(a, 'online');
  await b.fill('#code', 'ZZZZZ'); await b.click('#join .solid'); await until(b, () => /não encontrada/.test(document.getElementById('net-error').textContent));
  await a.click('#create'); await a.waitForSelector('#lobby-code:visible'); const code = await a.textContent('#lobby-code'); assert.match(code, /^[A-Z2-9]{5}$/); await snap(a, 'sala');
  await b.fill('#code', code); await b.click('#join .solid'); await duel(a, b, 'ws');
});

await step('online por servidor: partida rápida', async () => {
  const [a, b] = [await page(), await page()]; await named(a, 'Ana'); await named(b, 'Beto');
  await a.click('#quick'); await wait(500); await b.click('#quick'); await Promise.all([a, b].map((p) => until(p, () => cobogo.game?.ready)));
  await a.context().close(); await b.context().close();
});

await step('online P2P (WebRTC) com sinalização local', async () => {
  const { PeerServer } = require('peer');
  let http; await new Promise((ok) => { PeerServer({ port: 0, host: '127.0.0.1', path: '/' }, (s) => { http = s; ok(); }); });
  const u = `${URL0}?p2p=1&peer=127.0.0.1:${http.address().port}`;
  const [a, b] = [await page({}, u), await page({}, u)]; await named(a, 'Ana'); await named(b, 'Beto');
  await a.click('#create'); await a.waitForSelector('#lobby-code:visible'); const code = await a.textContent('#lobby-code');
  await b.fill('#code', code); await b.click('#join .solid'); await duel(a, b, 'p2p'); http.close();
});

await step('celular: menu e controles de toque', async () => {
  const p = await page({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await snap(p, 'cel-menu'); await p.tap('[data-play=free]'); await live(p); await snap(p, 'cel-jogo');
  await p.tap('[data-b=build]'); await ticks(p, 5); assert.equal((await me(p)).tool, 1);
  await p.tap('#slots [data-b=p2]'); await ticks(p, 5); assert.equal((await me(p)).tool, 2, 'toca na peça'); await p.tap('[data-b=build]'); await ticks(p, 30);
  await p.tap('[data-b=fire]'); await ticks(p, 5); assert.ok((await me(p)).ammo[1] < 30, 'toque atira');
  await p.context().close();
  const q = await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await snap(q, 'cel-retrato');
  assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await q.context().close();
});

const real = errors.filter((e) => !/ERR_|Failed to load resource/.test(e));
if (real.length) { console.log('Erros no console:\n', [...new Set(real)].join('\n')); process.exitCode = 1; }
await browser.close(); server.close(); setTimeout(() => process.exit(), 300);
