/* Bootstrap + ganchos de depuracao. */
(function () {
  const G = window.G;
  G.Audio.init(); G.Engine.init(); G.Input.bindCanvas(G.Engine.canvas); G.Touch.init();
  G.debug = {
    startLevel(i, charId) { G.Audio.unlock(); G.Engine.pending = null; G.Engine.setScene('game', { level: i, charId: charId || G.Save.data.char }, true); return G.Engine.scene; },
    scene() { return G.Engine.scene; },
    killAll() { const s = G.Engine.scene; if (!s || !s.enemies) return; for (const e of s.enemies.concat(s.boss ? [s.boss] : [])) if (e.alive && e.state !== 'dead') e.die(s, { dir: 1 }); },
    setEnergy(n) { const s = G.Engine.scene; if (s && s.player) { s.player.energy = n; s.player.energyLock = 0; } },
    godMode(b) { G.debugGod = !!b; },
    skipDialog() { const s = G.Engine.scene; if (s && s.state === 'dialog') s.startPlay(); },
    unlockAll() { G.Save.set({ unlocked: 10 }); },
  };
  G.Engine.register('loading', { enter() { this.t = 0; G.Sprites.load(); }, update(dt) { this.t += dt; if (G.Sprites.ready && this.t > 0.2) G.Engine.setScene('title', {}, true); },
    draw(ctx) { const D = G.D, S = G.Sprites, p = S.total ? S.done / S.total : 1;
      if (S.cover) { if (!this.bg) { const c = this.bg = document.createElement('canvas'); c.width = 48; c.height = 27; c.getContext('2d').drawImage(S.cover, 0, 0, 48, 27); } ctx.imageSmoothingEnabled = true; ctx.drawImage(this.bg, 0, 0, G.W, G.H); ctx.fillStyle = 'rgba(20,6,50,.62)'; ctx.fillRect(0, 0, G.W, G.H); }
      else D.vgrad(ctx, 0, 0, G.W, G.H, '#3a1470', '#9a4ac0');
      D.text(ctx, 'PÓS VENDAS: DÊ GAYME', 480, 200, { size: 40, lw: 9 }); D.bar(ctx, 280, 280, 400, 22, p, '#ffd400'); D.text(ctx, 'Carregando... ' + Math.round(p * 100) + '%', 480, 330, { size: 16, lw: 4, color: '#fff' }); } });
  G.Engine.setScene('loading', {}, true);
})();
