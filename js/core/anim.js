/* G.Anim: kit de animacao (ver docs/MOTION.md). Todas as curvas usam G.U.peak75/ease75. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U;
  const Anim = G.Anim = {
    /** Mola amortecida para follow-through (cabelo, asas, perucas).
     *  s = {x:0, v:0} (crie com G.Anim.mk()). Retorna s.x. k ~ 120-300, damp ~ 8-18. */
    mk(x = 0) { return { x, v: 0 }; },
    spring(s, target, k, damp, dt) {
      const steps = dt > 0.02 ? 2 : 1, h = dt / steps;
      for (let i = 0; i < steps; i++) { s.v += ((target - s.x) * k - s.v * damp) * h; s.x += s.v * h; }
      return s.x;
    },
    /** Fases de um golpe/acao de duracao dur (s) com impacto em 75%.
     *  out opcional (objeto reutilizado). Retorna {p, peak, ease, phase:'antic'|'impact'|'recover'|'done', antic, rec}
     *  antic: 0..1 durante antecipacao (acelera), rec: 0..1 durante recuperacao. */
    phase(t, dur, out) {
      const o = out || {};
      const p = U.clamp(t / dur, 0, 1);
      o.p = p; o.peak = U.peak75(p); o.ease = U.ease75(p);
      o.antic = U.clamp(p / 0.75, 0, 1); o.antic = o.antic * o.antic;
      o.rec = U.clamp((p - 0.75) / 0.25, 0, 1);
      o.phase = t >= dur ? 'done' : p < 0.72 ? 'antic' : p < 0.8 ? 'impact' : 'recover';
      return o;
    },
    /** Segundos ate o impacto (75%) para uma duracao dur. */
    impactTime: dur => dur * 0.75,
    /** Squash & stretch preservando volume. e.sx/e.sy sao lidos pelos draws (escala). */
    squashInit(e) { e.sx = 1; e.sy = 1; e._sqx = { x: 0, v: 0 }; },
    /** amount>0 achata (largo e baixo); amount<0 estica (alto e fino). */
    punch(e, amount) { if (!e._sqx) Anim.squashInit(e); e._sqx.x = amount; e._sqx.v = 0; },
    squash(e, dt) {
      if (!e._sqx) Anim.squashInit(e);
      const a = Anim.spring(e._sqx, 0, 380, 14, dt);
      e.sx = 1 + a; e.sy = 1 / (1 + a);
    },
    /** Rastro de posicoes (smear). */
    Trail: class {
      constructor(n = 8) { this.n = n; this.pts = []; }
      push(x, y) { this.pts.push(x, y); if (this.pts.length > this.n * 2) this.pts.splice(0, 2); }
      clear() { this.pts.length = 0; }
      /** desenha o rastro com alpha/largura decrescentes */
      draw(ctx, color, w) {
        const p = this.pts, n = p.length / 2; if (n < 2) return;
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = color;
        for (let i = 1; i < n; i++) {
          const f = i / n; ctx.globalAlpha = f * 0.6; ctx.lineWidth = w * f;
          ctx.beginPath(); ctx.moveTo(p[(i - 1) * 2], p[(i - 1) * 2 + 1]); ctx.lineTo(p[i * 2], p[i * 2 + 1]); ctx.stroke();
        }
        ctx.restore();
      }
    },
    /** Smear: desenha 'ghosts' esticados no sentido do movimento. fn(ctx) desenha o objeto na origem. */
    smear(ctx, x, y, vx, vy, fn, n = 3, k = 0.012) {
      for (let i = n; i >= 1; i--) { ctx.save(); ctx.globalAlpha *= 0.18 * (n - i + 1) / n; ctx.translate(x - vx * k * i, y - vy * k * i); fn(ctx); ctx.restore(); }
    },
    /** Pool generico para evitar alocacao por frame. */
    Pool: class {
      constructor(make, reset) { this.make = make; this.reset = reset; this.free = []; }
      get() { const o = this.free.pop() || this.make(); if (this.reset) this.reset(o); return o; }
      put(o) { this.free.push(o); }
    },
    /** Pulso 0..1..0 de progresso continuo (loop) - ex.: bob/respirar */
    breathe(t, speed = 2, amp = 1) { return Math.sin(t * speed) * amp; },
  };
})();
