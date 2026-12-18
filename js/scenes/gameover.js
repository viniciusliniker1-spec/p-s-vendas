/* Game over com mensagem aleatoria. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U;
  const S = {
    enter(p) {
      this.t = 0; this.p = p; this.msg = U.pick(G.Story.gameOver); this.dummy = G.makeDummy(); this.dummy.state = 'defeat'; G.Audio.stopMusic();
      this.menu = new G.UI.Menu([
        { label: 'TENTAR DE NOVO', onSelect: () => G.Engine.setScene('game', { level: p.level, charId: p.charId }) },
        { label: 'ESCOLHER PERSONAGEM', onSelect: () => G.Engine.setScene('select', { next: 'play' }) },
        { label: 'MENU', onSelect: () => G.Engine.setScene('title') },
      ], { x: 330, y: 290, w: 300, h: 46, gap: 12 });
    },
    update(dt) { this.t += dt; this.dummy.stateT += dt; if (this.t > 0.5) this.menu.update(dt); },
    draw(ctx) {
      const t = this.t; D.vgrad(ctx, 0, 0, G.W, G.H, '#1a0520', '#5a1040');
      D.text(ctx, 'GAME OVER', 480, 80, { size: 72, color: '#ff4a4a', lw: 14, scale: 0.5 + 0.5 * U.ease75(Math.min(1, t / 0.7)), rot: -0.04 });
      D.text(ctx, this.msg, 480, 160, { size: 20, color: '#fff', lw: 5, maxW: 840 }); D.text(ctx, 'Pontuação: ' + this.p.score, 480, 200, { size: 18, color: '#ffd400', lw: 4 });
      ctx.save(); ctx.translate(140, 420); ctx.scale(1.1, 1.1); G.Characters[this.p.charId].draw(ctx, this.dummy, t); ctx.restore();
      this.menu.draw(ctx);
    },
  };
  G.Engine.register('gameover', S);
})();
