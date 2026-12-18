/* Final do jogo apos a fase 10. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, I = G.Input;
  const S = {
    enter(p) { this.t = 0; this.i = 0; this.lt = 0; this.charId = p.charId || G.Save.data.char; this.dummy = G.makeDummy(); this.dummy.state = 'victory'; G.Save.set({ ended: true }); G.Audio.music('ending'); },
    update(dt) {
      this.t += dt; this.lt += dt; this.dummy.stateT += dt; this.dummy.hair.x = Math.sin(this.t * 4) * 8; G.FX.update(dt);
      if (Math.random() < 0.15) G.FX.confetti(U.rand(100, 860), -10, 3, { speed: 60, up: -50, spread: 1 });
      const line = G.Story.ending[this.i];
      if (I.confirm() || I.click) { if (this.lt * 30 < line.length) this.lt = 99; else { this.i++; this.lt = 0; G.Audio.sfx('select'); if (this.i >= G.Story.ending.length) G.Engine.setScene('credits', { after: 'title' }); } }
    },
    draw(ctx) {
      D.vgrad(ctx, 0, 0, G.W, G.H, '#ffb347', '#e55a9a'); const t = this.t;
      D.text(ctx, 'O CAOS ACABOU!', 480, 70, { size: 56, color: '#fff', stroke: '#6a1a8a', lw: 12, scale: 1 + 0.03 * Math.sin(t * 4) });
      ctx.save(); ctx.translate(480, 400); ctx.scale(1.8, 1.8); G.Characters[this.charId].draw(ctx, this.dummy, t); ctx.restore(); G.FX.draw(ctx);
      const line = G.Story.ending[Math.min(this.i, G.Story.ending.length - 1)]; D.panel(ctx, 100, 120, 760, 80, { r: 16 }); D.text(ctx, line.slice(0, Math.floor(this.lt * 30)), 480, 160, { size: 22, color: '#fff', lw: 0, shadow: false, maxW: 720 });
    },
  };
  G.Engine.register('ending', S);
})();
