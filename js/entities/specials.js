/* G.Specials: os 5 especiais (controllers). Todos seguem docs/MOTION.md: preparacao crescente -> CLIMAX (HIT KILL) em 75% da linha do tempo
 * -> resolucao nos 25% finais. Cada um tem cartao de titulo, slowmo/freeze/shake/flash e assinatura sonora propria (G.Audio.tone/noise).
 * Personagem em cena = pixels originais via p.flags.pose ('rig' | 'up:<parte>' | 'img:<pose>') lido por G.Rig.
 * CONTRATO de controller: { update(dt), draw?(ctx) (mundo), drawScreen?(ctx), done, allowMove?, moveMul?, vulnerable? }. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, FX = G.FX, D = G.D, AU = () => G.Audio;
  const note = (f, d, type, vol, delay, slide) => AU().tone(f, d, type || 'triangle', vol == null ? 0.2 : vol, slide || 0, delay || 0);
  const spr = (...a) => G.spr(...a);

  /* ---------- base ---------- */
  class Special {
    constructor(p, s, dur, cards) {
      this.p = p; this.s = s; this.t = 0; this.dur = dur; this.done = false; this.fired = false; this.allowMove = false; this.cards = cards || []; this.f = p.facing;
      p.flags.charging = true; p.flags.pose = null; AU().sfx('special');
    }
    get ph() { return this.t / this.dur; }
    update(dt) {
      if (!this._st) { this._st = 1; this.start && this.start(); }
      this.t += dt; this.step && this.step(dt);
      if (!this.fired && this.ph >= 0.75) { this.fired = true; this.p.flags.charging = false; this.impact(); }
      if (this.t >= this.dur) { this.finish(); this.done = true; }
    }
    finish() { const f = this.p.flags; f.pose = null; f.head = null; f.charging = false; f.flying = false; f.inhale = 0; f.tint = null; this.end && this.end(); }
    /** cartao de titulo grande (pt-BR) com entrada em ease75 */
    drawCards(ctx) {
      for (const c of this.cards) {
        const k = (this.t - c.a) / (c.b - c.a); if (k < 0 || k > 1) continue;
        const inP = Math.min(1, k / 0.22), outP = k > 0.78 ? (1 - k) / 0.22 : 1, sc = U.lerp(2.4, 1, U.easeOutCubic(inP)), y = c.y || 118;
        ctx.save(); ctx.globalAlpha = Math.max(0, outP) * Math.min(1, inP * 2.5);
        ctx.translate(480, y + G.View.y * 0.6); { const vs = Math.min(1, G.View.w / 900); ctx.scale(vs, vs); } ctx.rotate((c.rot || -0.04) * (1 - 0.4 * inP));
        ctx.fillStyle = 'rgba(15,0,35,.62)'; ctx.fillRect(-G.W, -46 * Math.min(1, inP * 1.4), G.W * 2, 92 * Math.min(1, inP * 1.4));
        ctx.fillStyle = c.color; ctx.fillRect(-G.W, -48, G.W * 2, 4); ctx.fillRect(-G.W, 44, G.W * 2, 4);
        D.text(ctx, c.text, 0, 0, { size: c.size || 58, color: c.color, stroke: '#1a0630', lw: 11, scale: sc, maxW: 900 });
        if (c.sub) D.text(ctx, c.sub, 0, 38, { size: 17, color: '#fff', lw: 4, scale: Math.min(1, 0.6 + inP) });
        ctx.restore();
      }
    }
    hitKill(filter, o) {
      return G.Combat.hitAll(Object.assign({ damage: 9999, hitKill: true, knockback: 420, kz: 380, stop: 0.02, shake: 0, word: 'HIT KILL!', pow: true, energy: 0 }, o), 'player', filter);
    }
    get cx() { return this.s.camX; }
  }

  const ease = U.easeOutCubic, e75 = U.ease75, pk = U.peak75;
  function speedLines(ctx, x, y, n, r0, r1, t, color, w) {
    ctx.strokeStyle = color; ctx.lineWidth = w || 3; ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.sin(i * 7.3) * 0.1, k = (t * 3 + i * 0.37) % 1, r = U.lerp(r0, r1, k); ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * (r + 30 + 50 * k), y + Math.sin(a) * (r + 30 + 50 * k)); }
    ctx.stroke();
  }
  function drawPhone(ctx, x, y, sc, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
    D.outlinedRoundRect(ctx, -16, -28, 32, 56, 7, '#2b2b3a', 4); D.outlinedRoundRect(ctx, -12, -22, 24, 34, 3, '#7ee8ff', 2);
    D.outlinedCircle(ctx, 0, 20, 4, '#ddd', 2); ctx.restore();
  }

  /* ================================================================ PEKINHAS - REAGE! */
  class Reage extends Special {
    constructor(p, s) { super(p, s, 2.9, [{ a: 0.95, b: 1.9, text: 'REAGE!', color: '#ff3b3b', size: 78, rot: -0.05, sub: 'Cliente: "eu quero falar com o gerente"' }]); }
    start() {
      this.items = []; const kinds = ['headphones', 'keyboard', 'gadget_box', 'gear', 'bolt', 'gear', 'bolt', 'keyboard', 'headphones'], b = this.s.bounds;
      for (let i = 0; i < 40; i++) { const land = this.dur * 0.75 - 0.15 + Math.random() * 0.55; this.items.push({ k: kinds[i % kinds.length], x: U.rand(40, 920), y: U.rand(b.minY, b.maxY), land, fall: 0.5 + Math.random() * 0.15, rot: Math.random() * 6, vr: U.rand(-8, 8), sc: U.rand(1.2, 1.9), hit: false }); }
      this.ring = 0; this.imp = 0; this.fx = [];
      [0, 0.32, 0.64].forEach(d => { AU().tone(1400, 0.05, 'square', 0.2, 0, d); AU().tone(1800, 0.05, 'square', 0.2, 0, d + 0.06); AU().tone(1400, 0.05, 'square', 0.2, 0, d + 0.12); AU().tone(1800, 0.05, 'square', 0.2, 0, d + 0.18); });
    }
    step(dt) {
      const p = this.p, t = this.t;
      p.flags.pose = t < 0.9 ? 'rig' : 'img:fury';
      if (t > 0.9 && !this.answered) { this.answered = true; AU().tone(500, 0.12, 'square', 0.25, -300); AU().tone(160, 0.5, 'sawtooth', 0.3, 80, 0.1); G.Camera.shake(5, 0.25); this.s.flash('#ff2a2a', 0.18); }
      if (t > 0.95) { G.Camera.shake(2 + 9 * U.clamp((t - 0.95) / 1.0, 0, 1), 0.08); if (Math.random() < 0.6) FX.burst(p.x + U.rand(-26, 26), p.y - U.rand(10, 150), { n: 1, colors: ['#ff3b3b', '#ff8a00', '#ffd400'], speed: 40, life: 0.45, size: 6, gravity: -140, shape: 'star' }); }
      if (t > 1.7 && !this.rum) { this.rum = true; AU().tone(70, 0.9, 'sawtooth', 0.3, 40); AU().noise(0.9, 0.18, 300, 0, 1); [220, 330, 440, 660].forEach((f, i) => AU().tone(f, 0.25, 'square', 0.14, 80, 0.15 * i)); }
      for (const it of this.items) { if (!it.hit && t >= it.land) { it.hit = true; FX.burst(it.x + this.cx, it.y - 6, { n: 6, colors: ['#ffd400', '#fff', '#ff8a00'], speed: 200, life: 0.3, size: 5, shape: 'spark', gravity: 300 }); if (Math.random() < 0.3) AU().tone(U.rand(200, 900), 0.06, 'square', 0.1, -100); } }
      if (this.imp > 0) this.imp -= dt;
    }
    impact() {
      const s = this.s, p = this.p; s.flash('#ffffff', 0.35); G.Camera.shake(20, 0.7); s.freeze(0.15); s.slowmo(0.35, 0.35); this.imp = 0.22;
      AU().sfx('boom'); AU().noise(0.7, 0.45, 900, 0, 1); AU().tone(60, 0.8, 'sawtooth', 0.4, -20); [1200, 900, 1500].forEach((f, i) => AU().tone(f, 0.18, 'square', 0.2, -500, i * 0.04));
      FX.ring(p.x, p.y - 70, { r2: 820, color: '#ff3b3b', lw: 24, life: 0.55 }); FX.ring(p.x, p.y - 70, { r2: 560, color: '#ffd400', lw: 12, life: 0.45 });
      this.hitKill(); FX.text(p.x, p.y - 200, 'HIT KILL!', { color: '#ffd400', size: 42, life: 1.3 }); FX.confetti(p.x, p.y - 100, 40);
    }
    draw(ctx) {
      const p = this.p, t = this.t, cx = this.cx, ph = this.ph;
      // aura vermelha
      if (t > 0.9) { const a = Math.min(1, (t - 0.9) / 0.5) * (this.fired ? Math.max(0, 1 - (this.t - this.dur * 0.75) / 0.5) : 1); ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.translate(p.x, p.y - 80); ctx.scale(1 + 0.05 * Math.sin(t * 25), 1); const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 130); g.addColorStop(0, 'rgba(255,60,40,.9)'); g.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = g; ctx.fillRect(-140, -140, 280, 280); ctx.restore();
        ctx.save(); ctx.globalAlpha = a * 0.7; speedLines(ctx, p.x, p.y - 80, 14, 70, 150, t, '#ff6a4a', 4); ctx.restore(); }
      // telefone tocando + balao TRIIIM
      if (t < 1.05) { const k = Math.min(1, t / 0.2), out = t > 0.9 ? 1 - (t - 0.9) / 0.15 : 1; ctx.save(); ctx.globalAlpha = Math.max(0, out); const sh = Math.sin(t * 60) * 5 * (1 - Math.floor(t / 0.32 % 2) * 0.0);
        drawPhone(ctx, p.x + this.f * 38 + sh, p.y - 190 - 6 * Math.abs(Math.sin(t * 30)), 1.1 * ease(k), Math.sin(t * 50) * 0.35);
        const pulse = 1 + 0.12 * Math.sin(t * 22); D.comicBurst(ctx, p.x + this.f * 6, p.y - 262, 52 * pulse * ease(k), 'TRIIIM!', Math.sin(t * 18) * 0.1, '#fff27a'); ctx.restore(); }
      // chuva de pecas industriais
      for (const it of this.items) {
        const start = it.land - it.fall; if (this.t < start || (it.hit && this.t > it.land + 0.5)) continue;
        const u = U.clamp((this.t - start) / it.fall, 0, 1), z = it.hit ? 0 : 560 * (1 - u * u), x = it.x + cx, y = it.y - z, rot = it.rot + this.t * it.vr * (it.hit ? 0.1 : 1);
        if (!it.hit) { ctx.globalAlpha = 0.25 * u; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, it.y, 22 * u + 4, 7 * u + 2, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.save(); ctx.globalAlpha = it.hit ? Math.max(0, 1 - (this.t - it.land) * 2) : 1;
        if (it.k === 'gear') { ctx.translate(x, y); D.outlinedStar(ctx, 0, 0, 20 * it.sc / 1.5, 14 * it.sc / 1.5, 9, '#9aa4b8', 3, rot); D.outlinedCircle(ctx, 0, 0, 7, '#5a6478', 3); }
        else if (it.k === 'bolt') { ctx.translate(x, y); ctx.rotate(rot); D.outlinedRoundRect(ctx, -5, -14, 10, 28, 3, '#c8ced8', 3); D.outlinedPoly(ctx, [[-10, -14], [10, -14], [10, -22], [-10, -22]].map(a => a), '#8a93a6', 3); }
        else spr(ctx, it.k, x, y, it.sc, rot);
        ctx.restore();
      }
    }
    drawScreen(ctx) {
      const t = this.t, ph = this.ph;
      if (t > 0.9) { const a = Math.min(0.55, (t - 0.9) * 0.5) * (this.fired ? Math.max(0, 1 - (t - this.dur * 0.75) * 1.2) : 1); const g = ctx.createRadialGradient(480, 270, 180, 480, 270, 620); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, 'rgba(200,0,0,' + a * 1.6 + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H); }
      if (this.imp > 0) { // quadro de impacto vermelho
        const k = this.imp / 0.22; ctx.fillStyle = 'rgba(255,30,30,' + (0.75 * k) + ')'; ctx.fillRect(0, 0, G.W, G.H);
        ctx.strokeStyle = 'rgba(0,0,0,' + k + ')'; ctx.lineWidth = 8; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; ctx.moveTo(480 + Math.cos(a) * 120, 270 + Math.sin(a) * 120); ctx.lineTo(480 + Math.cos(a) * 760, 270 + Math.sin(a) * 760); } ctx.stroke(); }
      this.drawCards(ctx);
    }
  }

  /* ================================================================ LUCAS - TRANSFORMACAO EM FADA */
  class Fada extends Special {
    constructor(p, s) { super(p, s, 3.2, [{ a: 0.1, b: 0.95, text: 'TRANSFORMAÇÃO EM FADA!', color: '#ff7ac8', size: 54, sub: 'Brilha, brilha, purpurina!' }]); this.allowMove = true; this.moveMul = 1.15; this.glitter = []; this.zMax = 82; this.wx = 0; this.wy = 0; }
    start() { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => note(f, 0.5, 'sine', 0.18, i * 0.09)); AU().noise(0.8, 0.12, 6000, 0.1, 1, null, 'highpass'); }
    step(dt) {
      const p = this.p, t = this.t, d = this.dur;
      p.flags.pose = t < 0.38 ? 'rig' : 'img:fairy'; p.flags.flying = t > 0.38;
      const up = ease(U.clamp((t - 0.3) / 0.7, 0, 1)), down = t > d - 0.5 ? ease(U.clamp((t - (d - 0.5)) / 0.5, 0, 1)) : 0;
      p.z = this.zMax * up * (1 - down) + (t > 1 && t < d - 0.5 ? Math.sin(t * 4) * 5 : 0); p.vz = 0;
      if (t > 0.3 && Math.random() < 0.9) { FX.burst(p.x + U.rand(-34, 34), p.y - p.z - U.rand(0, 140), { n: 2, colors: ['#ff9ad5', '#fff', '#ffe36a', '#d68cff'], speed: 70, life: 0.7, size: 6, gravity: 60, shape: 'star' }); }
      if (t > 0.5 && Math.random() < 0.12) note(U.pick([1568, 1760, 2093, 2349]), 0.12, 'sine', 0.08);
      if (t > 0.38 && t < 0.4) G.Camera.shake(3, 0.2);
      // ponta da varinha (aprox.)
      this.wx = p.x + this.f * 42; this.wy = p.y - p.z - 128 + Math.sin(t * 9) * 8;
      if (t > 0.45) FX.burst(this.wx, this.wy, { n: 1, colors: ['#fff', '#ffe36a'], speed: 30, life: 0.5, size: 5, gravity: 20, shape: 'star' });
      if (this.fired) { FX.burst(this.cx + U.rand(0, G.W), U.rand(-20, 160), { n: 2, colors: ['#ff9ad5', '#fff', '#ffe36a', '#b88cff'], speed: 60, life: 1.1, size: 7, gravity: 160, shape: 'star' }); }
    }
    impact() {
      const s = this.s, p = this.p; s.flash('#ffd0f0', 0.4); G.Camera.shake(12, 0.6); s.freeze(0.1);
      [1047, 1319, 1568, 2093].forEach((f, i) => note(f, 0.7, 'sine', 0.22, i * 0.03)); AU().noise(0.6, 0.25, 7000, 0, 1, null, 'highpass'); AU().sfx('boom');
      FX.ring(p.x, p.y - p.z - 60, { r2: 700, color: '#ff7ac8', lw: 26, life: 0.55 }); FX.ring(p.x, p.y - p.z - 60, { r2: 480, color: '#fff', lw: 10, life: 0.4 });
      FX.burst(p.x, p.y - p.z - 60, { n: 90, colors: ['#ff9ad5', '#fff', '#ffe36a', '#b88cff', '#7ee8ff'], speed: 520, life: 1.0, size: 8, gravity: 200, shape: 'star' });
      this.hitKill(t => Math.abs(t.x - p.x) < 640); FX.text(p.x, p.y - p.z - 190, 'HIT KILL!', { color: '#ffd400', size: 42, life: 1.3 });
    }
    end() { this.p.z = 0; this.p.vz = 0; }
    draw(ctx) {
      const p = this.p, t = this.t, a = this.fired ? Math.max(0, 1 - (t - this.dur * 0.75) * 1.6) : Math.min(1, t * 2.5);
      // coluna de luz rosa
      if (t < this.dur * 0.8) { ctx.save(); ctx.globalAlpha = 0.45 * a * (t < 0.9 ? 1 : 0.5); const g = ctx.createLinearGradient(p.x - 60, 0, p.x + 60, 0); g.addColorStop(0, 'rgba(255,150,220,0)'); g.addColorStop(0.5, 'rgba(255,220,245,1)'); g.addColorStop(1, 'rgba(255,150,220,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 60 - 20 * Math.sin(t * 8), -40, 120 + 40 * Math.sin(t * 8), p.y + 40); ctx.restore(); }
      // estrela brilhante na ponta da varinha
      if (t > 0.4) { ctx.save(); ctx.translate(this.wx, this.wy); ctx.rotate(t * 4); ctx.globalAlpha = 0.9; D.outlinedStar(ctx, 0, 0, 13 + 4 * Math.sin(t * 20), 5, 4, '#fff7a8', 0, 0); ctx.restore(); }
    }
    drawScreen(ctx) {
      const t = this.t, a = this.fired ? 0 : Math.min(0.28, t * 0.3); if (a > 0) { ctx.fillStyle = 'rgba(255,120,200,' + a + ')'; ctx.fillRect(0, 0, G.W, G.H); }
      this.drawCards(ctx);
    }
  }

  /* ================================================================ SHEILA - PROCURA-SE NAMORADO */
  class Namorado extends Special {
    constructor(p, s) { super(p, s, 2.3, [{ a: 0.08, b: 0.95, text: 'PROCURA-SE NAMORADO!', color: '#ff5a8a', size: 52, sub: 'Queima de estoque de namorada para 2026' }]); this.hearts = []; }
    start() { [523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 784, 1047].forEach((f, i) => note(f, 0.28, 'triangle', 0.18, i * 0.16)); [262, 330, 392, 330].forEach((f, i) => note(f, 0.6, 'sine', 0.1, i * 0.45)); }
    step(dt) {
      const p = this.p, t = this.t;
      p.flags.pose = t < 0.55 ? 'up:sign' : 'img:signsmall';
      if (t > 0.55 && !this.swapped) { this.swapped = true; AU().sfx('heart'); FX.burst(p.x, p.y - 100, { n: 10, colors: ['#ff5a8a', '#ff9ad5'], speed: 120, life: 0.6, size: 6, gravity: -60, shape: 'star' }); }
      if (t > 0.5 && Math.random() < 0.25) this.hearts.push({ x: p.x + U.rand(-50, 50), y: p.y - U.rand(60, 120), vy: U.rand(-60, -110), vx: U.rand(-20, 20), s: U.rand(6, 12), t: 0, ph: Math.random() * 6 });
      for (const h of this.hearts) { h.t += dt; h.y += h.vy * dt; h.x += Math.sin(h.t * 5 + h.ph) * 30 * dt + h.vx * dt; }
      this.hearts = this.hearts.filter(h => h.t < 1.5);
    }
    impact() {
      const s = this.s, p = this.p; s.flash('#ffc0d8', 0.3); G.Camera.shake(7, 0.35); s.freeze(0.08);
      AU().sfx('heart'); [784, 988, 1175, 1568].forEach((f, i) => note(f, 0.5, 'sine', 0.22, i * 0.05)); AU().noise(0.3, 0.2, 4000, 0, 1, null, 'highpass');
      const x = U.clamp(p.x + this.f * 150, this.cx + 60, this.cx + G.W - 60);
      FX.ring(x, p.y - 60, { r2: 190, color: '#ff5a8a', lw: 14, life: 0.45 }); FX.burst(x, p.y - 70, { n: 40, colors: ['#ff5a8a', '#ff9ad5', '#fff', '#ffe36a'], speed: 320, life: 0.8, size: 8, gravity: 100, shape: 'star' });
      this.s.addAlly(new Boyfriend(x, p.y + 4, p.facing, p));
      FX.text(x, p.y - 190, 'NAMORADO!', { color: '#ff7aa8', size: 34, life: 1.3 });
    }
    draw(ctx) { for (const h of this.hearts) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - h.t / 1.5); D.heart(ctx, h.x, h.y, h.s * (1 + 0.15 * Math.sin(h.t * 12)), '#ff4a7a', 2); ctx.restore(); } }
    drawScreen(ctx) { if (!this.fired) { const a = Math.min(0.2, this.t * 0.2); ctx.fillStyle = 'rgba(255,90,140,' + a + ')'; ctx.fillRect(0, 0, G.W, G.H); } this.drawCards(ctx); }
  }

  /** Aliado: o Namorado (sprite original 'boyfriend'); persegue e mata por toque (HIT KILL) por ~8 s, depois acena tchau. */
  class Boyfriend {
    constructor(x, y, facing, owner) {
      this.x = x; this.y = y; this.z = 340; this.vz = 0; this.facing = facing; this.owner = owner; this.t = 0; this.life = 8; this.mode = 'enter'; this.modeT = 0;
      this.swing = -1; this.swingT = 0; this.walkT = 0; this.cdBoss = new Map(); this.remove = false; this.sx = 1; this.sy = 1; this.rx = 20; this.dy = 20; this.height = 150; this.lastHeart = 0; this.byeSaid = false;
    }
    target(s) {
      let best = null, bd = 1e9; const lst = s.enemies.concat(s.boss ? [s.boss] : []);
      for (const e of lst) { if (!e.alive || e.state === 'dead' || e.x < s.camX - 60 || e.x > s.camX + G.W + 60) continue; if (e.isBoss && (this.cdBoss.get(e) || 0) > 0) continue; const d = Math.abs(e.x - this.x) + Math.abs(e.y - this.y) * 1.5; if (d < bd) { bd = d; best = e; } }
      return best;
    }
    update(dt, s) {
      if (s.player !== this.owner || s.allies.indexOf(this) < 0) { this.remove = true; return; } // so existe enquanto a Sheila dona do especial esta em cena
      this.t += dt; this.modeT += dt; for (const [k, v] of this.cdBoss) this.cdBoss.set(k, v - dt);
      const sp = 255;
      if (this.mode === 'enter') { this.vz -= 1700 * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.mode = 'chase'; this.modeT = 0; this.sx = 1.25; this.sy = 0.78; G.Camera.shake(6, 0.2); AU().sfx('land'); FX.burst(this.x, this.y - 2, { n: 10, colors: ['#e8dcc8', '#fff'], speed: 160, spread: 3.1, angle: -1.57 - 1.5, life: 0.4, size: 6, gravity: 0 }); } return; }
      this.sx += (1 - this.sx) * Math.min(1, dt * 12); this.sy += (1 - this.sy) * Math.min(1, dt * 12);
      this.life -= dt;
      if (this.mode === 'chase') {
        if (this.life <= 0) { this.mode = 'bye'; this.modeT = 0; AU().sfx('heart'); return; }
        const tg = this.target(s), wx0 = this.walkT;
        if (this.swing >= 0) { // golpe de bengala: antecipacao -> impacto 75% -> recuperacao
          this.swingT += dt; const d = 0.34;
          if (this.swing === 0 && this.swingT >= d * 0.75) { this.swing = 1; this.impact(s); }
          if (this.swingT >= d) this.swing = -1;
        } else if (tg) {
          const dx = tg.x - this.x, dy = tg.y - this.y; this.facing = dx >= 0 ? 1 : -1;
          const mvx = Math.abs(dx) > 46 ? Math.sign(dx) : 0, mvy = Math.abs(dy) > 12 ? Math.sign(dy) : 0;
          this.x += mvx * sp * dt; this.y = U.clamp(this.y + mvy * sp * 0.7 * dt, s.bounds.minY, s.bounds.maxY); if (mvx || mvy) this.walkT += dt * 12;
          if (Math.abs(dx) <= 70 && Math.abs(dy) <= 30) { this.swing = 0; this.swingT = 0; AU().tone(300, 0.1, 'sawtooth', 0.15, 500); }
        } else { // sem alvo: acompanha a Sheila
          const o = this.owner, dx = o.x - this.x; if (Math.abs(dx) > 90) { this.x += Math.sign(dx) * sp * 0.8 * dt; this.facing = dx > 0 ? 1 : -1; this.walkT += dt * 10; }
        }
        this.moving = this.walkT !== wx0; if (this.t - this.lastHeart > 0.22) { this.lastHeart = this.t; FX.burst(this.x - this.facing * 14, this.y - 80, { n: 1, colors: ['#ff5a8a', '#ff9ad5'], speed: 30, life: 0.7, size: 6, gravity: -50, shape: 'star' }); }
      } else if (this.mode === 'bye') {
        if (!this.byeSaid && this.modeT > 0.1) { this.byeSaid = true; [784, 659, 523].forEach((f, i) => note(f, 0.2, 'triangle', 0.18, i * 0.12)); }
        if (this.modeT > 1.25) { FX.burst(this.x, this.y - 70, { n: 24, colors: ['#ff5a8a', '#fff', '#ffe36a'], speed: 220, life: 0.7, size: 7, gravity: 40, shape: 'star' }); FX.ring(this.x, this.y - 70, { r2: 90, color: '#ff9ad5', lw: 8, life: 0.35 }); this.remove = true; }
      }
    }
    impact(s) {
      const box = { x: this.x + this.facing * 42, y: this.y, rx: 72, depth: 34, z: 0, zTol: 400 };
      const n = G.Combat.hitArea(box, { damage: 9999, hitKill: true, source: this, dir: this.facing, knockback: 400, kz: 320, stop: 0.07, shake: 5, word: 'HIT KILL!', pow: true, noEnergy: true }, 'player', t => !t.isProp && !(t.isBoss && (this.cdBoss.get(t) || 0) > 0));
      for (const t of s.boss ? [s.boss] : []) if (Math.abs(t.x - box.x) < 100 && Math.abs(t.y - this.y) < 50) this.cdBoss.set(t, 1.5);
      AU().tone(180, 0.12, 'square', 0.3, -80); FX.burst(box.x, this.y - 70, { n: 8, colors: ['#fff', '#ffd400'], speed: 260, life: 0.3, size: 5, shape: 'spark', gravity: 0 });
    }
    render(ctx, t) {
      const f = this.facing, sc = 1.34; let rot = 0, oy = 0, ox = 0, sx = this.sx, sy = this.sy;
      G.D.shadow(ctx, this.x, this.y, 30, 9, 0.28);
      if (this.mode === 'enter') { sy *= 1.12; }
      else if (this.mode === 'chase') {
        if (this.swing >= 0) { const q = this.swingT / 0.34; rot = q < 0.75 ? -0.28 * Math.sin(q / 0.75 * 1.57) + (q > 0.55 ? 0.7 * ((q - 0.55) / 0.2) : 0) : 0.42 * (1 - (q - 0.75) / 0.25); ox = q < 0.75 ? -4 * q : 14 * (1 - (q - 0.75) / 0.25); if (q >= 0.72 && q < 0.95) sx *= 1.08; }
        else { rot = 0.08 + Math.sin(this.walkT) * 0.04; oy = -Math.abs(Math.sin(this.walkT)) * 7; sy *= 1 + Math.abs(Math.sin(this.walkT)) * 0.03; }
      } else { rot = Math.sin(this.modeT * 14) * 0.13; oy = -Math.abs(Math.sin(this.modeT * 7)) * 5; }
      ctx.save(); ctx.translate(this.x + ox * f, this.y - this.z + oy); ctx.scale(f * sx, sy); if (this.mode === 'bye') rot = 0; else if (this.swing < 0) { rot = 0; oy = 0; }
      if (this.mode === 'chase' && this.swing >= 0 && this.swingT / 0.34 > 0.6) { ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(30, -70, 64, -1.9, 0.9); ctx.stroke(); ctx.restore(); }
      const pp = this.pp || (this.pp = { hair: { x: 0 } }), dtp = Math.min(0.05, Math.max(0, t - (this.lt || t))); this.lt = t; pp.z = this.z; pp.vz = this.vz; pp.walkT = this.walkT * 0.62; pp.moveMag = 1; pp.swing = this.swing >= 0 ? (this.swing === 0 && this.swingT < 0.17 ? 0 : 1) : null; pp.bye = this.mode === 'bye'; pp.state = this.mode === 'enter' ? 'fall' : this.mode === 'bye' ? 'idle' : this.moving ? 'run' : 'idle';
      G.Puppet.draw(ctx, 'boyfriend', pp, t, dtp, { tRot: 0, hRot: 0, hDY: 0 });
      ctx.restore();
      if (this.mode === 'bye' && !this.remove && this.modeT < 1.25 && this.owner && this.owner.specialCtl !== undefined) { const k = Math.min(1, this.modeT / 0.2); G.D.speech(ctx, this.x, this.y - 190, 120, 38, 'Tchau!', { size: 17 }); }
      if (this.mode === 'chase' && this.life < 1.6 && Math.floor(this.life * 8) % 2) { ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = '#fff'; ctx.fillRect(this.x - 4, this.y - 150, 8, 8); ctx.restore(); }
    }
  }

  /* ================================================================ MATHEUS - INTOXICACAO */
  class Intoxicacao extends Special {
    constructor(p, s) { super(p, s, 3.6, [{ a: 0.04, b: 0.5, text: 'INTOXICAÇÃO!', color: '#7dff4a', size: 66, rot: 0.04, sub: 'Quem mandou comer a marmita suspeita?' }]); this.poops = []; this.clouds = []; this.flies = []; }
    start() {
      for (let i = 0; i < 6; i++) this.flies.push({ a: Math.random() * 6, r: U.rand(16, 34), sp: U.rand(6, 11) });
      AU().tone(500, 0.12, 'square', 0.15, -200); AU().tone(380, 0.12, 'square', 0.15, -100, 0.14);
    }
    step(dt) {
      const p = this.p, t = this.t, f = this.f;
      p.flags.pose = t < 0.65 ? 'rig' : t < 1.55 ? 'img:toilet' : t < this.dur * 0.75 ? 'up:scared' : 'img:throw';
      const green = U.clamp((t - 1.35) / 0.9, 0, 1) * (this.fired ? Math.max(0, 1 - (t - this.dur * 0.75) * 1.5) : 1);
      p.flags.tint = '#4fd02a'; p.flags.tintA = 0.55 * green;
      p.flags.inhale = t > 1.55 && !this.fired ? 0.35 + 0.65 * Math.abs(Math.sin(t * 10)) * U.clamp((t - 1.55) / 0.6, 0, 1) : 0;
      if (t > 0.65 && t < 1.55 && Math.floor(t * 7) !== Math.floor((t - dt) * 7)) { AU().noise(0.07, 0.25, 700, 0, 1); AU().tone(140 + Math.random() * 40, 0.08, 'square', 0.18, -40); }
      if (t > 0.66 && !this.bit) { this.bit = true; AU().tone(900, 0.1, 'square', 0.2, -500); }
      if (t > 1.55 && t < this.dur * 0.75) { // barriga roncando
        G.Camera.shake(2 + 7 * U.clamp((t - 1.55) / 0.9, 0, 1), 0.08);
        if (Math.floor(t * 9) !== Math.floor((t - dt) * 9)) { AU().tone(70 + Math.random() * 40, 0.22, 'sawtooth', 0.28, -20); AU().noise(0.2, 0.18, 260, 0, 1); }
        if (Math.random() < 0.35) this.clouds.push({ x: p.x + f * U.rand(-10, 30), y: p.y - U.rand(40, 90), vx: U.rand(-40, 40), vy: U.rand(-70, -30), r: U.rand(10, 22), t: 0, life: 0.9 });
      }
      for (const c of this.clouds) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += 22 * dt; } this.clouds = this.clouds.filter(c => c.t < c.life);
      for (const q of this.poops) {
        if (q.dead) continue; q.vz -= 1100 * dt; q.z += q.vz * dt; q.x += q.vx * dt; q.y = U.clamp(q.y + q.vy * dt, this.s.bounds.minY, this.s.bounds.maxY); q.rot += q.vr * dt; q.t += dt;
        if (q.z <= 0) { q.z = 0; if (q.bounces < 1) { q.bounces++; q.vz = 260; q.vx *= 0.6; this.splat(q); } else { q.dead = true; this.splat(q, true); } }
      }
    }
    splat(q, big) { FX.burst(q.x, q.y - 4, { n: big ? 12 : 6, colors: ['#6bd13a', '#9be85a', '#7a4a24'], speed: 170, life: 0.5, size: 7, gravity: 400, spread: 3.2, angle: -1.57 }); this.clouds.push({ x: q.x, y: q.y - 12, vx: U.rand(-20, 20), vy: -40, r: 16, t: 0, life: 0.8 }); if (big) AU().noise(0.12, 0.2, 500, 0, 1); }
    impact() {
      const s = this.s, p = this.p, f = this.f; s.flash('#b8ff7a', 0.3); G.Camera.shake(16, 0.6); s.freeze(0.12); s.slowmo(0.4, 0.3);
      AU().noise(0.8, 0.5, 450, 0, 0.8); AU().tone(220, 0.7, 'sawtooth', 0.4, -190); AU().tone(110, 0.5, 'square', 0.3, -60, 0.05); AU().sfx('boom');
      for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 0.9, sp = U.rand(560, 860); this.poops.push({ x: p.x + f * 40, y: p.y + U.rand(-8, 8), z: 70 + U.rand(0, 30), vx: Math.cos(a) * sp * f, vy: Math.sin(a) * sp * 0.22 + U.rand(-40, 40), vz: 220 + U.rand(0, 280), rot: 0, vr: U.rand(-9, 9), t: 0, bounces: 0, dead: false, sc: U.rand(1.3, 1.9) }); }
      for (let i = 0; i < 14; i++) this.clouds.push({ x: p.x + f * U.rand(30, 150), y: p.y - U.rand(40, 120), vx: f * U.rand(80, 300), vy: U.rand(-60, 30), r: U.rand(18, 36), t: 0, life: 1.1 });
      this.hitKill(t => (t.x - p.x) * f > -140 && Math.abs(t.x - p.x) < 800);
      FX.text(p.x, p.y - 200, 'HIT KILL!', { color: '#ffd400', size: 42, life: 1.3 });
    }
    draw(ctx) {
      const p = this.p, t = this.t, f = this.f;
      // marmita suspeita no chao (procedural), antes de ser comida
      if (t < 0.7 && !this.fired) { const k = ease(Math.min(1, t / 0.25)), wob = Math.sin(t * 24) * 0.05 * (1 - k * 0.3); ctx.save(); ctx.translate(p.x + f * 78, p.y - 4); ctx.scale(k, k); ctx.rotate(wob);
        D.outlinedRoundRect(ctx, -26, -34, 52, 34, 6, '#c8d0dc', 4); D.outlinedRoundRect(ctx, -30, -42, 60, 12, 5, '#e8341c', 4); ctx.strokeStyle = D.INK || '#1a0a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -42, 14, Math.PI, 0); ctx.stroke();
        D.text(ctx, '?', 0, -64 - Math.abs(Math.sin(t * 9)) * 6, { size: 28, color: '#ffd400' }); ctx.restore();
        ctx.fillStyle = '#222'; for (const fl of this.flies) { const a = fl.a + t * fl.sp; ctx.beginPath(); ctx.arc(p.x + f * 78 + Math.cos(a) * fl.r, p.y - 52 + Math.sin(a * 1.3) * fl.r * 0.6, 2.2, 0, 6.3); ctx.fill(); } }
      for (const c of this.clouds) { ctx.save(); ctx.globalAlpha = 0.55 * (1 - c.t / c.life); ctx.fillStyle = '#7ad03a'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.3); ctx.arc(c.x + c.r * 0.7, c.y + c.r * 0.2, c.r * 0.75, 0, 6.3); ctx.arc(c.x - c.r * 0.6, c.y + c.r * 0.3, c.r * 0.65, 0, 6.3); ctx.fill(); ctx.restore(); }
      for (const q of this.poops) {
        if (q.dead && q.t > 1.6) continue; const x = q.x, y = q.y - q.z;
        ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 18, 6, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
        spr(ctx, 'poop_pile', x, y, q.sc, q.dead ? 0 : q.rot);
        if (!q.dead) { ctx.fillStyle = '#222'; for (let i = 0; i < 2; i++) { const a = q.t * 14 + i * 3; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 20, y - 14 + Math.sin(a * 1.4) * 10, 2.2, 0, 6.3); ctx.fill(); } }
      }
      // GROOOOL
      if (t > 1.55 && t < this.dur * 0.75 + 0.1) { const k = U.clamp((t - 1.55) / 0.2, 0, 1); ctx.save(); ctx.translate(p.x + f * 6, p.y - 190);
        const str = 'GROOOOL'; for (let i = 0; i < str.length; i++) D.text(ctx, str[i], (i - 3) * 20, Math.sin(t * 22 + i * 0.8) * 6, { size: 30 + 4 * Math.sin(t * 16 + i), color: '#9bff5a', stroke: '#14400a', lw: 7, rot: Math.sin(t * 18 + i) * 0.15, alpha: k });
        ctx.restore(); }
    }
    drawScreen(ctx) {
      const t = this.t; if (t > 1.5 && !this.fired) { const k = U.clamp((t - 1.5) / 0.9, 0, 1); const g = ctx.createRadialGradient(480, 270, 220, 480, 270, 620); g.addColorStop(0, 'rgba(60,160,20,0)'); g.addColorStop(1, 'rgba(60,160,20,' + 0.45 * k + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H); }
      this.drawCards(ctx);
    }
  }

  /* ================================================================ ANA - SUPER GRITO */
  class SuperGrito extends Special {
    constructor(p, s) { super(p, s, 2.6, [{ a: 0.05, b: 0.7, text: 'SUPER GRITO!', color: '#ff7ae0', size: 70, rot: -0.03, sub: 'Respira fundo...' }]); this.rings = []; this.sucks = []; }
    start() { AU().tone(180, 0.95, 'sine', 0.25, 820); AU().noise(0.9, 0.12, 1500, 0, 2, null, 'bandpass'); }
    step(dt) {
      const p = this.p, t = this.t, inh = U.clamp(t / 0.95, 0, 1);
      p.flags.head = t < 0.4 ? null : t < 1.0 ? 'yawn' : 'scream'; if (this.fired && t > this.dur * 0.75) p.flags.head = null;
      p.flags.inhale = this.fired ? 0 : inh; p.flags.charging = t > 1.0 && !this.fired;
      G.Camera.shake(this.fired ? 0 : 1 + 8 * U.clamp((t - 0.3) / 1.2, 0, 1), 0.08);
      if (t < 1.0 && Math.random() < 0.8) { const a = Math.random() * 6.28, r = U.rand(90, 190); this.sucks.push({ x: p.x + this.f * 18 + Math.cos(a) * r, y: p.y - 110 + Math.sin(a) * r * 0.7, t: 0 }); }
      for (const q of this.sucks) { q.t += dt; q.x += (this.p.x + this.f * 18 - q.x) * Math.min(1, dt * 7); q.y += (this.p.y - 100 - q.y) * Math.min(1, dt * 7); } this.sucks = this.sucks.filter(q => q.t < 0.4);
      if (t > 1.0 && !this.sc) { this.sc = true; AU().tone(760, 1.0, 'sawtooth', 0.28, -180); AU().tone(1140, 0.9, 'square', 0.12, -250); }
      if (t > 1.0 && t < this.dur * 0.75 && Math.floor(t * 18) !== Math.floor((t - dt) * 18)) AU().tone(740 + Math.sin(t * 40) * 80, 0.06, 'sawtooth', 0.12);
      for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < r.life);
    }
    impact() {
      const s = this.s, p = this.p; s.flash('#fff', 0.5); G.Camera.shake(22, 0.9); s.freeze(0.14); s.slowmo(0.45, 0.35);
      AU().tone(980, 0.9, 'sawtooth', 0.4, -300); AU().tone(1470, 0.9, 'square', 0.2, -400); AU().tone(490, 1.0, 'sawtooth', 0.3, -100); AU().noise(0.9, 0.4, 3000, 0, 1, null, 'highpass'); AU().sfx('boom');
      for (let i = 0; i < 5; i++) this.rings.push({ t: -i * 0.07, life: 0.9, c: ['#fff', '#ff7ae0', '#a8b8ff', '#ffd400', '#ff7ae0'][i], lw: 30 - i * 4 });
      this.hitKill(); FX.text(p.x, p.y - 210, 'HIT KILL!', { color: '#ffd400', size: 42, life: 1.4 });
    }
    draw(ctx) {
      const p = this.p, t = this.t, mx = p.x + this.f * 24, my = p.y - p.z - 100;
      ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.6; for (const q of this.sucks) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + (mx - q.x) * 0.25, q.y + (my - q.y) * 0.25); ctx.stroke(); } ctx.restore();
      for (const r of this.rings) { if (r.t < 0) continue; const k = r.t / r.life, rr = 40 + 1100 * ease(k); ctx.save(); ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = r.c; ctx.lineWidth = r.lw * (1 - k * 0.6); ctx.beginPath(); ctx.ellipse(mx, my + 10, rr * 0.8, rr * 0.55, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
      if (t > 1.0 && !this.fired) { speedLines(ctx, mx, my, 12, 60, 120, t * 2, '#ffb0f0', 4); }
    }
    drawScreen(ctx) {
      const t = this.t;
      if (this.fired) { const k = (t - this.dur * 0.75); if (k < 0.7) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k / 0.7); D.text(ctx, 'AAAAAAAA!', 480, 300, { size: 84, maxW: 880, color: '#fff', stroke: '#c0189a', lw: 14, scale: 0.8 + 0.5 * ease(Math.min(1, k * 4)), rot: Math.sin(t * 90) * 0.03 }); ctx.restore(); } }
      this.drawCards(ctx);
    }
  }

  G.Specials = Object.assign(G.Specials || {}, { pekinhas: Reage, lucas: Fada, sheila: Namorado, matheus: Intoxicacao, ana: SuperGrito, Boyfriend, Special });
  // compat: stub generico (usado por outros agentes/testes)
  class StubSpecial extends Special { constructor(p, s, color) { super(p, s, 1.3); this.color = color || '#ff4aa0'; } impact() { this.s.flash('#fff', 0.35); G.Camera.shake(14, 0.5); this.hitKill(); } }
  G.Specials.StubSpecial = StubSpecial; G.Specials.stub = c => (p, s) => new StubSpecial(p, s, c);
})();
