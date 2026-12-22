/* G.Items: coracao, bateria, moeda, itens raros (cafe turbo, estrela). scene.spawnItem(type,x,y) */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, FX = G.FX;
  const types = {
    heart: { label: '+VIDA', color: '#ff4a6b', apply(p, s) { p.heal(Math.round(p.maxHp * 0.25)); G.Audio.sfx('heart'); FX.text(p.x, p.y - 170, '+VIDA', { color: '#ff6b8a', size: 22 }); },
      draw(ctx) { D.heart(ctx, 0, -2, 11, '#ff3b5c', 3); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-7, -13, 4, 4); } },
    battery: { label: '+ENERGIA', apply(p) { G.Combat.addEnergy(40); G.Audio.sfx('pickup'); FX.text(p.x, p.y - 170, '+ENERGIA', { color: '#7dffb0', size: 22 }); },
      draw(ctx) { D.outlinedRoundRect(ctx, -9, -16, 18, 28, 4, '#2fb344', 3); D.outlinedRect(ctx, -4, -20, 8, 5, '#ddd', 2); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(-5, 0); ctx.lineTo(0, 0); ctx.lineTo(-2, 8); ctx.lineTo(5, -3); ctx.lineTo(0, -3); ctx.fill(); } },
    coin: { label: '+100', apply(p, s) { s.addScore(100); s.stats.coins++; G.Audio.sfx('coin'); FX.text(p.x, p.y - 170, '+100', { color: '#ffd400', size: 20 }); },
      draw(ctx, it, t) { const w = Math.abs(Math.cos(t * 5 + it.x)); D.outlinedEllipse(ctx, 0, -10, 11 * Math.max(0.25, w), 11, '#ffd400', 3); if (w > 0.5) D.text(ctx, '$', 0, -10, { size: 13, color: '#b87800', lw: 0, shadow: false }); } },
    cafe: { label: 'CAFÉ TURBO', rare: true, apply(p) { p.buffs.turbo = 10; G.Audio.sfx('special'); FX.text(p.x, p.y - 170, 'CAFÉ TURBO!', { color: '#ffb066', size: 26, life: 1.4 }); },
      draw(ctx) { D.outlinedRoundRect(ctx, -10, -22, 20, 20, 4, '#fff', 3); D.outlinedPath(ctx, c => { c.arc(12, -12, 6, -1.5, 1.5); }, null, 3); ctx.fillStyle = '#6b3a1a'; ctx.fillRect(-7, -19, 14, 5); D.text(ctx, '~', 0, -28, { size: 14, color: '#fff', lw: 3 }); } },
    estrela: { label: 'ESTRELA', rare: true, apply(p) { p.buffs.star = 8; G.Audio.sfx('victory'); FX.text(p.x, p.y - 170, 'INVENCÍVEL!', { color: '#fff27a', size: 26, life: 1.4 }); },
      draw(ctx, it, t) { D.outlinedStar(ctx, 0, -14, 16, 7, 5, '#ffd400', 3, Math.sin(t * 4) * 0.3); } },
  };
  G.Items = { types, roll(strong) { const r = Math.random(); if (r < 0.04 + (strong ? 0.04 : 0)) return Math.random() < 0.5 ? 'cafe' : 'estrela'; if (r < 0.34) return 'coin'; if (r < 0.64) return 'battery'; return 'heart'; } };
  G.Item = class Item {
    constructor(type, x, y) { this.type = type; this.def = types[type]; this.x = x; this.y = y; this.z = 30; this.vz = 260; this.vx = U.rand(-50, 50); this.life = this.def.rare ? 16 : 11; this.t = 0; this.remove = false; this.isItem = true; }
    update(dt, s) {
      this.t += dt; this.life -= dt; if (this.life <= 0) this.remove = true;
      if (this.z > 0 || this.vz > 0) { this.vz -= 1100 * dt; this.z += this.vz * dt; this.x += this.vx * dt; if (this.z <= 0) { this.z = 0; this.vz = this.vz < -150 ? -this.vz * 0.4 : 0; if (!this.vz) this.vx = 0; } }
      const p = s.player; if (this.t > 0.5 && p.hp > 0) { const dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy); if (d < 130 && d > 1) { this.x += dx / d * 330 * dt * (1 - d / 150); this.y += dy / d * 330 * dt * (1 - d / 150); } } if (p.hp > 0 && Math.abs(p.x - this.x) < 40 && Math.abs(p.y - this.y) < 32 && p.z < 60) { this.def.apply(p, s); FX.burst(this.x, this.y - 20, { n: 8, colors: ['#fff', '#ffd400'], speed: 200, life: 0.4, shape: 'star', size: 5, gravity: 0 }); this.remove = true; }
    }
    render(ctx, t) {
      if (this.life < 3 && Math.floor(this.life * 8) % 2) return;
      G.D.shadow(ctx, this.x, this.y, 12, 5, 0.3);
      ctx.save(); ctx.translate(this.x, this.y - this.z - 4 - Math.sin(this.t * 5) * 3); if (this.def.rare) { ctx.globalAlpha = 0.5; G.D.outlinedCircle(ctx, 0, -12, 20 + Math.sin(this.t * 8) * 3, '#fff6a0', 0); ctx.globalAlpha = 1; } this.def.draw(ctx, this, t); ctx.restore();
    }
  };
})();
