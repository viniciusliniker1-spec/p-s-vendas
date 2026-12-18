/* G.HUD: interface do jogo (compacta, topo). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U;
  G.HUD = {
    shownScore: 0, shownBoss: 1, ghostHp: 1,
    reset() { this.shownScore = 0; this.shownBoss = 1; this.ghostHp = 1; },
    draw(ctx, s) {
      const p = s.player, ch = p.char, t = G.Engine.time;
      this.shownScore += (s.score - this.shownScore) * 0.2; if (Math.abs(s.score - this.shownScore) < 1) this.shownScore = s.score;
      // retrato
      ctx.save(); D.outlinedCircle(ctx, 34, 34, 28, ch.color, 4); ctx.save(); ctx.beginPath(); ctx.arc(34, 34, 26, 0, 6.3); ctx.clip(); ch.drawPortrait(ctx, 34, 34, 60, t); ctx.restore(); ctx.restore();
      D.text(ctx, ch.name.toUpperCase(), 68, 13, { size: 14, align: 'left', lw: 4 });
      // HP
      const hpF = p.hp / p.maxHp; this.ghostHp = Math.max(hpF, this.ghostHp - 0.4 / 60);
      D.bar(ctx, 66, 24, 190, 16, hpF, hpF > 0.3 ? '#3ddc5a' : '#ff4040', { ghost: this.ghostHp });
      D.text(ctx, Math.ceil(p.hp) + '', 74, 32, { size: 11, align: 'left', lw: 3, color: '#fff', stroke: '#000', shadow: false });
      // Especial
      const full = p.energy >= 100, pulse = 0.5 + 0.5 * Math.sin(t * 10);
      if (full) { ctx.save(); ctx.globalAlpha = 0.5 * pulse; D.outlinedRoundRect(ctx, 62, 42, 198, 20, 10, '#fff27a', 0); ctx.restore(); }
      D.bar(ctx, 66, 46, 190, 12, p.energy / 100, full ? '#ffd400' : (p.energyLock > 0 ? '#7a6a9a' : '#a23ae0'), { lw: full ? 4 : 3 });
      if (full) D.text(ctx, G.Engine.isTouch ? 'ESPECIAL!' : 'K!', 160, 52, { size: 12 + pulse * 2, color: '#fff', stroke: '#a23ae0', lw: 4, shadow: false });
      // fase
      D.text(ctx, 'FASE ' + s.level.id + '  ·  ' + s.level.name.toUpperCase(), 480, 14, { size: 13, lw: 4, color: '#fff', maxW: 330 });
      // pontos
      D.text(ctx, String(Math.round(this.shownScore)).padStart(7, '0'), 890, 18, { size: 24, align: 'right', color: '#fff', lw: 6 });
      // combo
      const cb = G.Combat.combo;
      if (cb.count >= 2) { const k = 1 + 0.3 * U.peak75(Math.min(1, (2 - cb.timer) * 5 < 1 ? 1 - (2 - cb.timer) * 5 : 1)); D.text(ctx, 'COMBO x' + cb.count, 890, 52, { size: 20, align: 'right', color: '#ff8a00', stroke: '#fff', lw: 5, scale: 1 + 0.15 * Math.min(1, cb.timer > 1.8 ? 1 : 0) * k }); D.bar(ctx, 790, 66, 100, 6, cb.timer / 2, '#ff8a00', { lw: 2 }); }
      if (p.buffs.turbo > 0) D.text(ctx, 'TURBO ' + Math.ceil(p.buffs.turbo), 66, 76, { size: 12, align: 'left', color: '#ffb066' });
      if (p.buffs.star > 0) D.text(ctx, 'ESTRELA ' + Math.ceil(p.buffs.star), 66, p.buffs.turbo > 0 ? 92 : 76, { size: 12, align: 'left', color: '#fff27a' });
      // chefe
      const b = s.boss; if (b && b.introT <= 0 || (b && s.state === 'victory')) {
        const f = Math.max(0, b.hp / b.maxHp); this.shownBoss += (f - this.shownBoss) * 0.12; const w = 420, x = 480 - w / 2;
        D.text(ctx, b.type.name.toUpperCase(), x, 40, { size: 15, align: 'left', lw: 4, color: '#ff8a8a' });
        D.bar(ctx, x, 50, w, 16, f, '#e8341c', { ghost: this.shownBoss });
        if (b.type.phases) for (const th of b.type.phases) { ctx.fillStyle = '#000'; ctx.fillRect(x + w * th - 1, 50, 2, 16); }
      }
    },
  };
})();
