/* G.Prop (caixas/obstaculos, quebraveis ou solidos) e G.Hazard (areas de perigo). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, FX = G.FX;
  // Desenhos padrao (o fundo da fase pode sobrescrever em G.Backgrounds[id].props[type]).
  const defaults = {
    caixa(ctx, p) { D.outlinedRect(ctx, -26, -48, 52, 48, '#c98f4f', 4); ctx.fillStyle = '#e9c88c'; ctx.fillRect(-4, -48, 8, 48); D.outlinedRect(ctx, -26, -48, 52, 12, null, 3); D.text(ctx, 'FRÁGIL', 0, -20, { size: 9, color: '#a02020', lw: 0, shadow: false }); },
    palete(ctx) { for (let i = 0; i < 3; i++) D.outlinedRect(ctx, -34 + i * 24, -14, 20, 14, '#b57a3a', 3); D.outlinedRect(ctx, -34, -22, 68, 8, '#d49a52', 3); },
    barril(ctx) { D.outlinedRoundRect(ctx, -18, -50, 36, 50, 8, '#3b7bd6', 4); ctx.fillStyle = '#ffd400'; ctx.fillRect(-18, -36, 36, 6); ctx.fillRect(-18, -16, 36, 6); },
    planta(ctx) { D.outlinedRoundRect(ctx, -14, -22, 28, 22, 4, '#c0602a', 3); for (let i = -1; i <= 1; i++) D.outlinedEllipse(ctx, i * 12, -40 - Math.abs(i) * -4, 9, 20, '#2fb344', 3, i * 0.5); },
    impressora(ctx) { D.outlinedRoundRect(ctx, -30, -40, 60, 40, 6, '#d8d8e8', 4); D.outlinedRect(ctx, -20, -50, 40, 10, '#fff', 3); D.outlinedRect(ctx, -14, -12, 28, 4, '#222', 2); },
    empilhadeira(ctx) { D.outlinedRoundRect(ctx, -50, -50, 90, 40, 8, '#ffb000', 4); D.outlinedRect(ctx, -40, -90, 36, 42, null, 4); D.outlinedRect(ctx, 40, -100, 8, 100, '#555', 3); D.outlinedCircle(ctx, -30, -8, 14, '#222', 4); D.outlinedCircle(ctx, 22, -8, 14, '#222', 4); },
  };
  G.PropDefaults = defaults;
  G.Prop = class Prop {
    /** def: {type,x,y,breakable,hp,drop,solid,w,d,h} */
    constructor(def) {
      Object.assign(this, { breakable: false, solid: false, w: 26, d: 14, h: 50, hp: 30, drop: null, type: 'caixa' }, def);
      this.maxHp = this.hp; this.z = 0; this.rx = this.w; this.dy = this.d + 8; this.height = this.h; this.isProp = true; this.remove = false; this.shakeT = 0; this.sx = 1; this.sy = 1; this.sq = G.Anim.mk();
      if (!this.breakable && def.solid === undefined) this.solid = true;
    }
    canBeHit() { return this.breakable && this.hp > 0; }
    hitPos() { return { x: this.x, y: this.y - this.h * 0.6 }; }
    takeHit(info, s) {
      this.hp -= Math.max(1, info.damage); this.shakeT = 0.2; G.Anim.punch(this, 0.18); if (info.heavy) this.hp -= 14;
      const hp = this.hitPos(); FX.burst(hp.x, hp.y, { n: 6, colors: ['#e9c88c', '#c98f4f'], speed: 160, life: 0.4, size: 5, shape: 'rect' });
      if (this.hp <= 0) { this.remove = true; this.broke(s); return { dealt: info.damage, killed: true }; }
      return { dealt: info.damage, killed: false };
    }
    broke(s) {
      if (s.tipDone) s.tipDone('caixa');
      G.Audio.sfx('hit2'); FX.burst(this.x, this.y - 25, { n: 16, colors: ['#e9c88c', '#c98f4f', '#8a5a2a'], speed: 280, life: 0.7, size: 7, shape: 'rect' }); FX.pow(this.x, this.y - 50, 'CRASH!', 1.1);
      const d = this.drop === true ? G.Items.roll() : this.drop; if (d) s.spawnItem(d, this.x, this.y);
      s.addScore(20);
    }
    update(dt) { if (this.shakeT > 0) this.shakeT -= dt; G.Anim.squash(this, dt); }
    render(ctx, t, bg) {
      D.shadow(ctx, this.x, this.y, this.w + 8, 9, 0.28);
      ctx.save(); ctx.translate(this.x + (this.shakeT > 0 ? Math.sin(this.shakeT * 120) * 3 : 0), this.y); ctx.scale(this.sx, this.sy);
      const fn = (bg && bg.props && bg.props[this.type]) || defaults[this.type] || defaults.caixa; fn(ctx, this, t); ctx.restore();
    }
  };
  /** Area de perigo no chao: causa dano em intervalos enquanto o jogador (no chao) esta dentro. {type,x,y,w,d,damage,interval} */
  G.Hazard = class Hazard {
    constructor(def) { Object.assign(this, { type: 'poca', w: 60, d: 20, damage: 6, interval: 1, t: 0, tick: 0.5 }, def); this.remove = false; this.sy = this.y; }
    update(dt, s) {
      this.t += dt; this.tick -= dt; const p = s.player;
      if (this.tick <= 0 && p.hp > 0 && p.z < 20 && Math.abs(p.x - this.x) < this.w && Math.abs(p.y - this.y) < this.d + 10) { this.tick = this.interval; G.Combat.hit(p, { damage: this.damage, dir: p.x >= this.x ? 1 : -1, knockback: 120, type: 'hazard' }); }
    }
    render(ctx, t, bg) {
      const fn = bg && bg.hazards && bg.hazards[this.type];
      ctx.save(); ctx.translate(this.x, this.y);
      if (fn) fn(ctx, this, t); else { ctx.globalAlpha = 0.65; D.outlinedEllipse(ctx, 0, 0, this.w, this.d, this.type === 'fogo' ? '#ff6a00' : '#52c0e8', 3); ctx.globalAlpha = 1; }
      ctx.restore();
    }
  };
})();
