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

  // ---------- Camera: tremor com direcao ----------
  G.Camera = {
    t: 0, dur: 0.001, i: 0, ox: 0, oy: 0, dx: 0, n: 0,
    shake(i, s, dir) { if (G.Save && G.Save.data.noShake) return; if (this.t <= 0 || i >= this.i * (this.t / this.dur)) { this.i = i; this.dur = s; this.t = s; this.dx = dir || 0; this.n = 0; } },
    update(dt) {
      if (this.t > 0) {
        this.t -= dt; this.n += dt * 60; const a = this.i * Math.pow(Math.max(0, this.t / this.dur), 1.4);
        this.ox = this.dx ? Math.cos(this.n * 1.9) * a * this.dx : (Math.random() * 2 - 1) * a; this.oy = (Math.random() * 2 - 1) * a * (this.dx ? 0.35 : 1);
      } else { this.ox = this.oy = 0; this.i = 0; }
    },
    reset() { this.t = 0; this.ox = this.oy = 0; this.i = 0; },
  };

  /* G.View: recorte da cena (sempre 960x540 logicos) que cabe na tela. Em pe mostra ~500 de largura, bem maior;
   * deitado usa a largura toda e corta o teto. z = zoom de impacto (punch) ou dramatico (focus). */
  const V = G.View = {
    x: 0, y: 0, w: 960, h: 540, k: 1, portrait: false, z: 1, fx: 480, fy: 380, fT: 0, fZ: 1,
    punch(a, x, y) { if (this.fT > 0) return; this.z = Math.min(1.16, Math.max(this.z, 1 + a)); if (x != null) { this.fx = x; this.fy = y; } },
    focus(z, dur, x, y) { this.fZ = z; this.fT = dur; this.tx = x; this.ty = y; },
    reset() { this.z = 1; this.fT = 0; this.x = 0; },
    update(dt) {
      if (this.fT > 0) { this.fT -= dt; this.z += (this.fZ - this.z) * Math.min(1, dt * 9); this.fx += (this.tx - this.fx) * Math.min(1, dt * 12); this.fy += (this.ty - this.fy) * Math.min(1, dt * 12); }
      else this.z += (1 - this.z) * Math.min(1, dt * 11);
    },
    follow(px, face, dt, snap) {
      const tgt = U.clamp(px - this.w / 2 + face * this.w * 0.09, 0, G.W - this.w);
      this.x = snap ? tgt : this.x + (tgt - this.x) * Math.min(1, dt * 5);
    },
  };

  const STEP = 1 / 60;
  const Engine = G.Engine = {
    canvas: null, ctx: null, scene: null, sceneName: '', time: 0, isTouch: false, active: false, q: 2,
    register(name, scene) { G.Scenes[name] = scene; scene.name = name; },
    /** cenas de canvas: so 'game'. Menus sao DOM (G.Screens). */
    setScene(name, params) { G.Screens.go(name, params || {}); },
    start(params) { const s = G.Scenes.game; if (this.scene && this.scene.exit) this.scene.exit(); this.scene = s; this.sceneName = 'game'; this.active = true; s.bg = null; this.resize(); s.enter(params); },
    stop() { if (this.scene && this.scene.exit) this.scene.exit(); this.scene = null; this.active = false; },
    init() {
      const c = this.canvas = document.getElementById('game'); this.ctx = c.getContext('2d', { alpha: false });
      this.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
      const rs = () => this.resize(); window.addEventListener('resize', rs); window.addEventListener('orientationchange', () => setTimeout(rs, 180));
      if (window.ResizeObserver) { const ro = new ResizeObserver(rs); ro.observe(document.documentElement); }
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.scene && this.scene.pause) this.scene.pause(); });
      this.resize(); let last = performance.now(), acc = 0;
      const frame = ts => {
        requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000)); last = ts; if (this.manual) return;
        // celular lento: baixa a resolucao em passos ate voltar a ficar fluido
        if (this.scene && !G.Screens.open && dt < 0.09) { this.ema = (this.ema || 0.0167) * 0.97 + dt * 0.03; if (this.ema > 0.0235 && this.q > 1 && (this.qT = (this.qT || 0) + dt) > 1.2) { this.q -= 0.25; this.qT = 0; this.ema = 0.0167; this.resize(); } }
        acc += dt; let n = 0; while (acc >= STEP && n < 5) { this.step(STEP); acc -= STEP; n++; } if (n === 5) acc = 0;
        if (n) this.render();
      };
      requestAnimationFrame(frame);
    },
    resize() {
      const W = window.innerWidth, H = window.innerHeight, app = document.getElementById('app'), hud = document.getElementById('hud'); if (!W || !H) return;
      const p = H > W * 1.02; V.portrait = p; app.classList.toggle('portrait', p); app.classList.toggle('landscape', !p); app.classList.toggle('touch', this.isTouch);
      let cw, ch;
      if (p) {
        const avail = H - Math.max(56, hud.offsetHeight || 64), deck = this.isTouch ? U.clamp(H * 0.27, 186, 250) : 60;
        const s = Math.max(W / 640, Math.min(W / 500, (avail - deck) / 540)); V.w = Math.min(G.W, W / s); V.h = Math.min(540, (avail - deck) / s); cw = W; ch = Math.round(V.h * s);
      } else {
        const a = W / H;
        if (a >= 16 / 9) { V.w = 960; V.h = Math.max(436, 960 / a); } else { V.h = 540; V.w = Math.max(700, 540 * a); }
        const s = Math.min(W / V.w, H / V.h); cw = Math.round(V.w * s); ch = Math.round(V.h * s);
      }
      V.y = 540 - V.h; const c = this.canvas, dpr = Math.min(this.q, window.devicePixelRatio || 1);
      c.style.width = cw + 'px'; c.style.height = ch + 'px'; const nw = Math.round(cw * dpr), nh = Math.round(ch * dpr);
      if (c.width !== nw || c.height !== nh) { c.width = nw; c.height = nh; }
      V.k = c.width / V.w; if (this.scene && this.scene.bg && this.scene.player) this.render();
    },
    step(dt) {
      this.time += dt; G.Camera.update(dt); V.update(dt);
      if (this.scene) this.scene.update(dt);
      if (G.Screens) G.Screens.tick(dt);
      if (G.Touch) G.Touch.update(); G.Input.endFrame();
    },
    render() {
      if (!this.scene) return; const ctx = this.ctx, k = V.k;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#1d1536'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      const z = V.z * (1 + G.Camera.i * 0.0016 * (G.Camera.t > 0 ? 1 : 0)), fx = U.clamp(V.fx, V.x, V.x + V.w), fy = U.clamp(V.fy, V.y, 540);
      ctx.setTransform(k * z, 0, 0, k * z, (fx - V.x - fx * z) * k, (fy - V.y - fy * z) * k);
      this.scene.draw(ctx);
    },
  };
})();
