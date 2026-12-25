// Teclado, mouse e toque convertidos num único comando por tick.
import { B, WALL, RAMP, FLOOR, ROOF, WEAPONS } from '../shared/config.js';
import { settings } from './settings.js';

const HOLD = {
  KeyW: B.FWD, ArrowUp: B.FWD, KeyS: B.BACK, ArrowDown: B.BACK, KeyA: B.LEFT, ArrowLeft: B.LEFT, KeyD: B.RIGHT, ArrowRight: B.RIGHT,
  Space: B.JUMP, ShiftLeft: B.SPRINT, ShiftRight: B.SPRINT, KeyC: B.CROUCH,
};
const PIECE_KEYS = { KeyZ: WALL, KeyX: RAMP, KeyV: FLOOR, KeyB: ROOF };
export const isTouch = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.active = false;       // só captura quando a partida está em foco
    this.free = false;         // sem captura do ponteiro (navegador recusou)
    this.touch = isTouch();
    this.on = {};              // edit, demolish, clear, pause, mouse, tool
    this.held = 0; this.latch = 0; this.touchBits = 0;
    this.yaw = 0; this.pitch = 0; this.reset();

    addEventListener('keydown', (e) => this.#key(e, true));
    addEventListener('keyup', (e) => this.#key(e, false));
    addEventListener('blur', () => { this.held = 0; });
    addEventListener('mousemove', (e) => {
      if (!this.active || this.touch || (!this.locked && !this.free)) return;
      // Alguns navegadores soltam saltos enormes ao capturar o ponteiro
      if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
      this.look(e.movementX, e.movementY);
    });
    addEventListener('mousedown', (e) => {
      if (!this.active || this.touch || (!this.locked && !this.free)) return;
      e.preventDefault();
      if (this.on.mouse?.(e.button, true)) return;
      this.#set(e.button === 0 ? B.FIRE : e.button === 2 ? B.ADS : 0, true);
    });
    addEventListener('mouseup', (e) => {
      this.on.mouse?.(e.button, false);
      this.#set(e.button === 0 ? B.FIRE : e.button === 2 ? B.ADS : 0, false);
    });
    addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    addEventListener('wheel', (e) => {
      if (!this.active || (!this.locked && !this.free)) return;
      const d = e.deltaY > 0 ? 1 : 3;
      if (this.tool) this.setTool(((this.tool - 1 + d) % 4) + 1); else this.setWeapon(((this.weapon - 1 + d) % 4) + 1);
    }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) { this.held = 0; if (this.active && !this.free) this.on.pause?.(); }
    });
    this.#touchUi();
  }

  reset() { this.weapon = 1; this.tool = 0; this.lastTool = WALL; this.rot = 0; this.held = this.latch = this.touchBits = 0; this.pitch = 0; }

  async capture() {
    this.active = true;
    if (this.touch) return true;
    try {
      let p;
      try { p = this.canvas.requestPointerLock({ unadjustedMovement: true }); await p; } catch (e) {
        if (e?.name !== 'NotSupportedError') throw e;
        await this.canvas.requestPointerLock();
      }
      this.denied = 0;
      return true;
    } catch (e) {
      // SecurityError/InvalidState: quadro sem permissão. Outros: usuário acabou de sair, basta clicar de novo.
      if (!document.hasFocus() || (e?.name === 'NotAllowedError' && (this.denied = (this.denied || 0) + 1) < 3)) return false;
      this.free = true;
      return true;
    }
  }
  release() { this.active = false; this.held = this.latch = this.touchBits = 0; if (document.pointerLockElement) document.exitPointerLock(); }

  look(dx, dy) {
    const zoom = this.aiming ? settings.adsSens * (0.35 + 0.65 * WEAPONS[this.weapon].adsFov) : 1, k = 0.0022 * settings.sens * zoom;
    this.yaw -= dx * k;
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * k * (settings.invertY ? -1 : 1)));
  }
  kick(p, y) { this.pitch = Math.min(1.5, this.pitch + p); this.yaw += y; }
  get aiming() { return !!((this.held | this.touchBits) & B.ADS) && !this.tool; }

  setWeapon(w) { this.weapon = w; this.tool = 0; this.on.tool?.(); }
  setTool(t) { this.tool = t; if (t) this.lastTool = t; this.rot = 0; this.on.tool?.(); }

  #set(bit, down) { if (down) { this.held |= bit; this.latch |= bit; } else this.held &= ~bit; }

  #key(e, down) {
    if (e.target instanceof HTMLInputElement || !this.active) { if (!down) this.held &= ~(HOLD[e.code] || 0); return; }
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (HOLD[e.code]) { if (!e.repeat) this.#set(HOLD[e.code], down); return; }
    if (e.code === 'Tab') { this.on.board?.(down); return; }
    if (!down || e.repeat) return;
    if (/^(Digit|Numpad)[1-4]$/.test(e.code)) this.setWeapon(+e.code.slice(-1));
    else if (PIECE_KEYS[e.code]) this.setTool(PIECE_KEYS[e.code]);
    else if (e.code === 'KeyQ') this.setTool(this.tool ? 0 : this.lastTool);
    else if (e.code === 'KeyR') this.reload();
    else if (e.code === 'KeyF') this.on.edit?.();
    else if (e.code === 'KeyG') this.on.demolish?.();
    else if (e.code === 'KeyK') this.on.clear?.();
    else if ((e.code === 'Escape' || e.code === 'KeyP') && (this.free || this.touch || e.code === 'KeyP')) this.on.pause?.();
  }
  reload() {
    if (this.on.reload?.()) return;
    if (this.tool === RAMP) this.rot = (this.rot + 1) % 4; else this.latch |= B.RELOAD;
  }

  /** Comando do tick atual; toques rápidos entre dois ticks não se perdem. */
  command(editing) {
    let b = this.held | this.latch | this.touchBits;
    this.latch = 0;
    if (settings.autoSprint || this.touch) b |= B.SPRINT;
    if (editing) b &= ~(B.FIRE | B.ADS);
    return { b, y: this.yaw, p: this.pitch, w: this.weapon, t: this.tool, r: this.rot };
  }

  #touchUi() {
    if (!this.touch) return;
    document.documentElement.classList.add('touch');
    const ui = document.getElementById('touch'), stick = document.getElementById('stick'), knob = stick.firstElementChild;
    let move = null, look = null;
    const DIR = B.FWD | B.BACK | B.LEFT | B.RIGHT;
    const drag = (t) => {
      const dx = t.clientX - move.x, dy = t.clientY - move.y, l = Math.hypot(dx, dy), k = Math.min(1, 50 / (l || 1));
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      this.touchBits &= ~DIR;
      if (l > 14) { const a = Math.atan2(dy, dx); if (Math.sin(a) < -0.38) this.touchBits |= B.FWD; if (Math.sin(a) > 0.38) this.touchBits |= B.BACK; if (Math.cos(a) > 0.38) this.touchBits |= B.RIGHT; if (Math.cos(a) < -0.38) this.touchBits |= B.LEFT; }
    };
    ui.addEventListener('touchstart', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const btn = t.target.closest?.('[data-b]');
        if (btn) this.#touchButton(btn, true, t);
        if (btn && btn.dataset.b !== 'fire') continue;
        if (!btn && t.clientX < innerWidth * 0.42) { move = { id: t.identifier, x: t.clientX, y: t.clientY }; stick.style.left = `${t.clientX}px`; stick.style.top = `${t.clientY}px`; stick.classList.add('on'); } else if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY };
      }
    }, { passive: false });
    ui.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (move && t.identifier === move.id) drag(t);
        else if (look && t.identifier === look.id) { this.look((t.clientX - look.x) * 2.1, (t.clientY - look.y) * 2.1); look.x = t.clientX; look.y = t.clientY; }
      }
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        const btn = t.target.closest?.('[data-b]');
        if (btn) this.#touchButton(btn, false, t);
        if (move && t.identifier === move.id) { move = null; this.touchBits &= ~DIR; stick.classList.remove('on'); knob.style.transform = ''; }
        if (look && t.identifier === look.id) look = null;
      }
    };
    document.getElementById('slots').addEventListener('touchstart', (e) => {
      e.preventDefault();
      const btn = e.target.closest('[data-b]');
      if (btn && this.active) this.#touchButton(btn, true);
    }, { passive: false });
    ui.addEventListener('touchend', end); ui.addEventListener('touchcancel', end);
  }
  #touchButton(btn, down) {
    const k = btn.dataset.b, hold = { fire: B.FIRE, jump: B.JUMP, crouch: B.CROUCH }[k];
    if (!/^[wp]\d$/.test(k)) btn.classList.toggle('on', down);
    if (k === 'fire' && this.on.mouse?.(0, down)) return;
    if (hold) { if (down) { this.touchBits |= hold; this.latch |= hold; } else this.touchBits &= ~hold; return; }
    if (!down) return;
    if (k === 'ads') this.touchBits ^= B.ADS;
    else if (k === 'build') this.setTool(this.tool ? 0 : this.lastTool);
    else if (k === 'reload') this.reload();
    else if (k === 'edit') this.on.edit?.();
    else if (k === 'pause') this.on.pause?.();
    else if (k.startsWith('w')) this.setWeapon(+k[1]);
    else if (k.startsWith('p')) this.setTool(+k[1]);
  }
}
