/* Overlay de pausa (usado pela cena de jogo). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D;
  G.PauseOverlay = {
    open(scene) {
      this.scene = scene; this.t = 0;
      const mk = () => [
        { label: 'CONTINUAR', onSelect: () => scene.resume() },
        { label: 'REINICIAR FASE', onSelect: () => { scene.resume(); G.Engine.setScene('game', { level: scene.levelIndex, charId: scene.charId }); } },
        { label: 'VOLTAR AO MENU', onSelect: () => { scene.resume(); G.Engine.setScene('title'); } },
      ].concat(G.UI.volumeItems());
      this.menu = new G.UI.Menu(mk(), { x: 330, y: 150, w: 300, h: 42, gap: 8 });
    },
    update(dt) {
      this.t += dt; this.menu.update(dt);
      if (G.Input.pressed('pause') || G.Input.pressed('back')) this.scene.resume();
    },
    draw(ctx) {
      const p = G.U.ease75(Math.min(1, this.t / 0.25));
      ctx.fillStyle = 'rgba(20,5,40,' + 0.72 * p + ')'; ctx.fillRect(0, 0, G.W, G.H);
      ctx.save(); ctx.translate(0, (1 - p) * -40); ctx.globalAlpha = p;
      D.text(ctx, 'PAUSADO', 480, 100, { size: 46, color: '#ffd400', lw: 9 });
      this.menu.draw(ctx); ctx.restore();
    },
  };
})();
