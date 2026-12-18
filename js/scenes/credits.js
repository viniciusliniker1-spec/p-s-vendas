/* Creditos (tambem usada apos o final). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, I = G.Input, UI = G.UI;
  const S = {
    enter(p) { this.t = 0; this.after = p.after || 'title'; this.btn = { x: 20, y: 14, w: 120, h: 34 }; this.dummies = G.CharOrder.map(() => G.makeDummy()); G.Audio.music('ending'); },
    leave() { G.Audio.sfx('back'); G.Engine.setScene('title'); },
    update(dt) { this.t += dt; this.dummies.forEach((d, i) => { d.stateT += dt; d.state = 'victory'; d.hair.x = Math.sin(this.t * 3 + i) * 8; }); if (I.pressed('back') || I.pressed('pause') || (I.click && UI.hit(this.btn, I.click.x, I.click.y)) || (this.t > 22)) this.leave(); },
    draw(ctx) {
      D.vgrad(ctx, 0, 0, G.W, G.H, '#2a0a4a', '#8a3ab0'); const lines = G.Story.credits; const y0 = 560 - this.t * 36;
      lines.forEach((l, i) => { const y = y0 + i * 110; D.text(ctx, l[0], 480, y, { size: i === 0 ? 46 : 28, color: i === 0 ? '#ffd400' : '#fff', lw: 8, maxW: 880 }); if (l[1]) D.text(ctx, l[1], 480, y + 38, { size: 18, color: '#d8c8ff', lw: 4, maxW: 880 }); });
      G.CharOrder.forEach((id, i) => { ctx.save(); ctx.translate(100 + i * 190, 530); ctx.scale(0.6, 0.6); G.Characters[id].draw(ctx, this.dummies[i], this.t + i); ctx.restore(); });
      UI.drawButton(ctx, this.btn, '◀ MENU', true, this.t, { size: 14 });
    },
  };
  G.Engine.register('credits', S);
})();
