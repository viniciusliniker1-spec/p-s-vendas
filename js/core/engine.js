/* G.Engine, G.U (utils + curvas de movimento 75%), G.Camera (shake). Ver MOTION.md */
(function () {
  const G = window.G = window.G || {};
  G.W = 960; G.H = 540;
  G.Scenes = G.Scenes || {};

  const U = G.U = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a = 0, b = 1) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: arr => arr[Math.floor(Math.random() * arr.length)],
    sign: v => v < 0 ? -1 : 1,
    chance: p => Math.random() < p,
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    approach: (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target),
    easeOutCubic: p => 1 - Math.pow(1 - p, 3),
    easeInOut: p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2,
    easeOutBack: p => { const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
    fmtTime: s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
    shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    // ---- Curva padrao do jogo: pico em 75% (ver docs/MOTION.md) ----
    peak75: p => p <= 0 ? 0 : p >= 1 ? 0 : p <= 0.75 ? Math.pow(Math.sin(p / 0.75 * Math.PI / 2), 2) : Math.pow(Math.cos((p - 0.75) / 0.25 * Math.PI / 2), 2),
    ease75: p => p <= 0 ? 0 : p >= 1 ? 1 : p <= 0.75 ? 0.92 * Math.pow(Math.sin(p / 0.75 * Math.PI / 2), 2) : 0.92 + 0.08 * Math.sin((p - 0.75) / 0.25 * Math.PI / 2),
    remap75: (p, p0) => p <= p0 ? p / p0 * 0.75 : 0.75 + (p - p0) / (1 - p0) * 0.25,
  };

  // ---------- Camera shake ----------
  G.Camera = {
    t: 0, dur: 0.001, i: 0, ox: 0, oy: 0,
    shake(i, s) { if (this.t <= 0 || i >= this.i * (this.t / this.dur)) { this.i = i; this.dur = s; this.t = s; } },
    update(dt) {
      if (this.t > 0) { this.t -= dt; const a = this.i * Math.max(0, this.t / this.dur); this.ox = (Math.random() * 2 - 1) * a; this.oy = (Math.random() * 2 - 1) * a; }
      else { this.ox = this.oy = 0; this.i = 0; }
    },
    reset() { this.t = 0; this.ox = this.oy = 0; this.i = 0; },
  };

  const STEP = 1 / 60;
  const Engine = G.Engine = {
    canvas: null, ctx: null, scene: null, sceneName: '', time: 0, scale: 1, dpr: 1,
    pending: null, fade: 0, fadeDir: 0, FADE_OUT: 0.22, FADE_IN: 0.30, rotated: false,
    isTouch: false,
    register(name, scene) { G.Scenes[name] = scene; scene.name = name; },
    /** Troca de cena com wipe (saida rapida, entrada com pico em 75%). */
    setScene(name, params, instant) {
      if (this.pending) return;
      if (instant || !this.scene) { this._switch(name, params); return; }
      this.pending = { name, params }; this.fadeDir = 1; this.fade = 0;
    },
    _switch(name, params) {
      const old = this.scene;
      if (old && old.exit) old.exit();
      const s = G.Scenes[name];
      if (!s) { console.error('Cena inexistente', name); return; }
      this.scene = s; this.sceneName = name;
      if (G.Touch) G.Touch.show(!!s.usesTouch);
      if (s.enter) s.enter(params || {});
    },
    init() {
      const c = this.canvas = document.getElementById('game');
      this.ctx = c.getContext('2d');
      this.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || /[?&]touch=1/.test(location.search);
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 150));
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.scene && this.scene.pause) this.scene.pause(); });
      this.resize();
      let last = performance.now(), acc = 0;
      const frame = (ts) => {
        requestAnimationFrame(frame);
        let dt = Math.min(0.1, (ts - last) / 1000); last = ts;
        if (this.rotated) { if (this.scene && this.scene.pause) this.scene.pause(); return; }
        acc += dt;
        while (acc >= STEP) { this.step(STEP); acc -= STEP; }
        this.render();
      };
      requestAnimationFrame(frame);
    },
    resize() {
      const vw = window.innerWidth, vh = window.innerHeight;
      this.rotated = this.isTouch && vh > vw * 1.05;
      const r = document.getElementById('rotate'); if (r) r.classList.toggle('hidden', !this.rotated);
      const s = Math.min(vw / G.W, vh / G.H);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.floor(G.W * s), ch = Math.floor(G.H * s);
      this.canvas.style.width = cw + 'px'; this.canvas.style.height = ch + 'px';
      this.canvas.width = Math.floor(cw * this.dpr); this.canvas.height = Math.floor(ch * this.dpr);
      this.scale = s;
      if (G.Touch) G.Touch.layout();
    },
    step(dt) {
      this.time += dt;
      G.Camera.update(dt);
      if (this.fadeDir === 1) {
        this.fade += dt / this.FADE_OUT;
        if (this.fade >= 1) { this.fade = 1; const p = this.pending; this.pending = null; this._switch(p.name, p.params); this.fadeDir = -1; }
      } else if (this.fadeDir === -1) {
        this.fade -= dt / this.FADE_IN; if (this.fade <= 0) { this.fade = 0; this.fadeDir = 0; }
      }
      if (this.scene && this.scene.update && this.fadeDir !== 1) this.scene.update(dt);
      if (G.Touch) G.Touch.update();
      G.Input.endFrame();
    },
    render() {
      const ctx = this.ctx, k = this.canvas.width / G.W;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, G.W, G.H);
      if (this.scene && this.scene.draw) this.scene.draw(ctx);
      if (this.fade > 0) this.drawWipe(ctx);
    },
    /** Wipe diagonal: o avanco usa ease75 (chega a 92% em 75% do tempo). */
    drawWipe(ctx) {
      const p = this.fadeDir === 1 ? U.ease75(this.fade) : 1 - U.ease75(1 - this.fade);
      const W = G.W, H = G.H, edge = 80, x = -edge + (W + edge * 2) * p;
      ctx.save();
      ctx.fillStyle = '#2a0a4a';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, 0); ctx.lineTo(x - edge, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd400';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 26 - edge, H); ctx.lineTo(x - edge, H); ctx.closePath(); ctx.fill();
      ctx.restore();
    },
  };
})();
