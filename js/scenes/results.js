/* Tela de resultados: contagem animada; a 3a estrela e o score final aterrissam em 75% da animacao. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U;
  const DUR = 3.2;
  const S = {
    enter(p) {
      this.t = 0; this.p = p; this.r = p.res; this.lv = G.Levels[p.level]; this.starsShown = 0; this.dummy = G.makeDummy(); this.dummy.state = 'victory'; G.Audio.music('victory');
      const last = p.level >= 9;
      this.menu = new G.UI.Menu([
        { label: last ? 'VER O FINAL ▶' : 'PRÓXIMA FASE ▶', onSelect: () => last ? G.Engine.setScene('ending', { charId: p.charId }) : G.Engine.setScene('game', { level: p.level + 1, charId: p.charId }) },
        { label: 'REPETIR FASE', onSelect: () => G.Engine.setScene('game', { level: p.level, charId: p.charId }) },
        { label: 'MENU', onSelect: () => G.Engine.setScene('title') },
      ], { x: 70, y: 440, w: 260, h: 44, gap: 20, cols: 3 });
      this.menu.L.w = 270; this.menu.layout();
      this.menu.items.forEach((it, i) => { it.rect.x = 40 + i * 300; });
    },
    update(dt) {
      this.t += dt; this.dummy.stateT += dt; this.dummy.hair.x = Math.sin(this.t * 4) * 8;
      for (let i = 0; i < 3; i++) if (this.starsShown <= i && i < this.r.stars && this.t >= DUR * (0.3 + 0.225 * i)) { this.starsShown = i + 1; G.Audio.sfx('star'); G.FX.burst(560 + i * 90, 190, { n: 10, colors: ['#ffd400', '#fff'], speed: 220, life: 0.5, shape: 'star', size: 6, gravity: 100 }); }
      G.FX.update(dt); if (this.t > DUR * 0.2) this.menu.update(dt);
    },
    draw(ctx) {
      const t = this.t, r = this.r; D.vgrad(ctx, 0, 0, G.W, G.H, '#2a0a4a', '#8a3ab0');
      D.text(ctx, 'FASE COMPLETA!', 480, 44, { size: 44, lw: 9, scale: 0.7 + 0.3 * U.ease75(Math.min(1, t / 0.6)) }); D.text(ctx, this.lv.name.toUpperCase(), 480, 84, { size: 18, color: '#fff', lw: 4 });
      ctx.save(); ctx.translate(140, 360); ctx.scale(1.4, 1.4); G.Characters[this.p.charId].draw(ctx, this.dummy, t); ctx.restore();
      D.panel(ctx, 270, 110, 330, 300, { r: 16 });
      const k = U.clamp(t / (DUR * 0.75), 0, 1), e = U.easeOutCubic(k), rows = [['PONTUAÇÃO', r.base], ['BÔNUS DE TEMPO', r.timeBonus], ['SEM DANO', r.noDmg], ['VIDA RESTANTE', r.hpBonus]];
      rows.forEach((rw, i) => { const a = U.clamp((t - i * 0.15) / 0.3, 0, 1); ctx.globalAlpha = a; D.text(ctx, rw[0], 290, 140 + i * 30, { size: 15, align: 'left', lw: 3 }); D.text(ctx, String(Math.round(rw[1] * e)), 580, 140 + i * 30, { size: 17, align: 'right', color: '#fff', lw: 4 }); });
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffd400'; ctx.fillRect(290, 262, 290, 3);
      const fin = k >= 1; D.text(ctx, 'TOTAL', 290, 292, { size: 20, align: 'left' }); D.text(ctx, String(Math.round(r.total * e)), 580, 292, { size: 32, align: 'right', color: '#ffd400', lw: 7, scale: fin ? 1 + 0.15 * U.peak75(Math.min(1, (t - DUR * 0.75) * 3)) : 1 });
      if (r.newBest && fin) D.text(ctx, 'NOVO RECORDE!', 435, 330, { size: 18, color: '#ff8a00', stroke: '#fff', lw: 5, scale: 1 + 0.1 * Math.sin(t * 10) });
      D.text(ctx, 'Inimigos: ' + r.kills + '   Tempo: ' + U.fmtTime(r.time), 435, 365, { size: 14, lw: 3 }); D.text(ctx, 'Maior combo: x' + r.maxCombo + '   Vida: ' + Math.round(r.hpF * 100) + '%', 435, 390, { size: 14, lw: 3 });
      for (let i = 0; i < 3; i++) { const on = i < this.starsShown, land = U.clamp((t - DUR * (0.3 + 0.225 * i)) / 0.35, 0, 1), s = on ? 1 + 0.9 * (1 - U.ease75(land)) : 1;
        ctx.save(); ctx.translate(670 + i * 90 - 0, 190); ctx.scale(s, s); ctx.rotate(on ? (1 - land) * 0.8 : 0); D.outlinedStar(ctx, 0, 0, 38, 17, 5, on ? '#ffd400' : '#3a2a5a', 5); ctx.restore(); }
      G.FX.draw(ctx); this.menu.draw(ctx);
    },
  };
  G.Engine.register('results', S);
})();
