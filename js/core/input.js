/* G.Input: teclado + toque virtual + ponteiro (mouse/toque nos menus). */
(function () {
  const G = window.G = window.G || {};
  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyJ: 'attack', KeyZ: 'attack', KeyK: 'special', KeyX: 'special', KeyL: 'dodge', KeyC: 'dodge', ShiftLeft: 'dodge',
    Escape: 'pause', KeyP: 'pause', Enter: 'confirm', NumpadEnter: 'confirm', Backspace: 'back',
  };
  const Input = G.Input = {
    held: {}, _p: {}, analog: { x: 0, y: 0 }, pointer: { x: -1, y: -1, down: false },
    click: null,        // {x,y} no frame do clique (coordenadas logicas 960x540)
    mouseMoved: false,
    down(a) { return !!this.held[a]; },
    pressed(a) { return !!this._p[a]; },
    axisX() { const d = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0); return Math.abs(this.analog.x) > Math.abs(d) ? this.analog.x : d; },
    axisY() { const d = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0); return Math.abs(this.analog.y) > Math.abs(d) ? this.analog.y : d; },
    /** Para botoes virtuais */
    vset(a, v) { if (v && !this.held[a]) this._p[a] = true; this.held[a] = v; },
    /** confirmar em menus */
    confirm() { return this._p.confirm || this._p.attack || this._p.jump; },
    back() { return this._p.back || this._p.pause; },
    endFrame() { this._p = {}; this.click = null; this.mouseMoved = false; },
    clear() { this.held = {}; this._p = {}; this.analog.x = this.analog.y = 0; },
  };
  window.addEventListener('keydown', e => {
    const a = KEYS[e.code];
    if (G.Audio) G.Audio.unlock();
    if (e.code === 'KeyM' && !e.repeat) { if (G.Audio) G.Audio.toggleMute(); }
    if (e.code === 'KeyF' && !e.repeat && document.fullscreenEnabled) { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    Input.vset(a, true);
  });
  window.addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) { Input.held[a] = false; e.preventDefault(); } });
  window.addEventListener('blur', () => Input.clear());
  // evitar scroll, zoom, menu de contexto
  ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  document.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('wheel', e => e.preventDefault(), { passive: false });

  /** Liga os eventos de ponteiro no canvas (chamado pelo main). */
  Input.bindCanvas = function (canvas) {
    const map = e => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * G.W, y: (e.clientY - r.top) / r.height * G.H };
    };
    canvas.addEventListener('pointerdown', e => {
      if (G.Audio) G.Audio.unlock();
      const p = map(e); Input.pointer.x = p.x; Input.pointer.y = p.y; Input.pointer.down = true;
      Input.click = { x: p.x, y: p.y }; Input.mouseMoved = e.pointerType === 'mouse';
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', e => {
      const p = map(e); Input.pointer.x = p.x; Input.pointer.y = p.y;
      if (e.pointerType === 'mouse') Input.mouseMoved = true;
    });
    const up = e => { Input.pointer.down = false; if (e.pointerType !== 'mouse') { Input.pointer.x = -1; Input.pointer.y = -1; } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { Input.pointer.x = -1; Input.pointer.y = -1; } });
  };
})();
