/* G.Input: teclado + toque. Cada aperto fica guardado por alguns instantes (buffer), entao um toque dado
 * durante o golpe ou no congelamento do impacto nunca se perde. */
(function () {
  const G = window.G = window.G || {};
  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyJ: 'attack', KeyZ: 'attack', KeyK: 'special', KeyX: 'special', KeyL: 'dodge', KeyC: 'dodge', ShiftLeft: 'dodge', KeyI: 'mate', KeyU: 'mate', Escape: 'pause', KeyP: 'pause',
  };
  const I = G.Input = {
    held: {}, _p: {}, at: {}, analog: { x: 0, y: 0 },
    now() { return performance.now() / 1000; },
    down(a) { return !!this.held[a]; },
    pressed(a) { return !!this._p[a]; },
    /** houve aperto de 'a' nos ultimos w segundos? */
    buf(a, w = 0.2) { return this.at[a] != null && this.now() - this.at[a] < w; },
    eat(a) { this.at[a] = null; },
    axisX() { const d = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0); return Math.abs(this.analog.x) > Math.abs(d) ? this.analog.x : d; },
    axisY() { const d = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0); return Math.abs(this.analog.y) > Math.abs(d) ? this.analog.y : d; },
    vset(a, v) { if (v && !this.held[a]) { this._p[a] = true; this.at[a] = this.now(); } this.held[a] = v; },
    endFrame() { this._p = {}; },
    clear() { this.held = {}; this._p = {}; this.at = {}; this.analog.x = this.analog.y = 0; },
  };
  const playing = () => G.Engine && G.Engine.scene && !(G.Screens && G.Screens.open);
  window.addEventListener('keydown', e => {
    if (G.Audio) G.Audio.unlock(); if (e.code === 'KeyM' && !e.repeat) G.Audio.toggleMute();
    if (!playing()) { if (G.Screens) G.Screens.key(e); return; }
    if (G.Scenes.game.state === 'dialog') { if (!e.repeat && ['Enter', 'Space', 'KeyJ', 'Escape'].includes(e.code)) { e.preventDefault(); e.code === 'Escape' ? G.Scenes.game.skipDialog() : G.Scenes.game.nextDialog(); } return; }
    const a = KEYS[e.code]; if (!a) return; e.preventDefault(); if (!e.repeat) I.vset(a, true);
  });
  window.addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) I.held[a] = false; });
  window.addEventListener('blur', () => I.clear());
  ['gesturestart', 'contextmenu', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.screen')) e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerdown', () => G.Audio && G.Audio.unlock(), true);
})();
