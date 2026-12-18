/* Selecao de fases: 10 cartoes, bloqueio e estrelas. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, I = G.Input, UI = G.UI;
  const S = {
    enter() {
      this.t = 0; this.sel = Math.min(9, G.Save.data.unlocked - 1); this.btnBack = { x: 20, y: 14, w: 120, h: 34 };
      this.cards = []; for (let i = 0; i < 10; i++) this.cards.push({ x: 40 + (i % 5) * 180, y: 90 + Math.floor(i / 5) * 180, w: 168, h: 164 });
      G.Audio.music('select');
    },
    start(i) { if (i + 1 > G.Save.data.unlocked) { G.Audio.sfx('hurt'); this.shake = 0.3; return; } G.Audio.sfx('confirm'); G.Touch.goFullscreen(); G.Engine.setScene('game', { level: i, charId: G.Save.data.char }); },
    update(dt) {
      this.t += dt; if (this.shake > 0) this.shake -= dt;
      const n = 10; if (I.pressed('left')) { this.sel = (this.sel + n - 1) % n; G.Audio.sfx('select'); } if (I.pressed('right')) { this.sel = (this.sel + 1) % n; G.Audio.sfx('select'); }
      if (I.pressed('up') && this.sel >= 5) { this.sel -= 5; G.Audio.sfx('select'); } if (I.pressed('down') && this.sel < 5) { this.sel += 5; G.Audio.sfx('select'); }
      if (I.confirm()) this.start(this.sel); if (I.pressed('back') || I.pressed('pause')) { G.Audio.sfx('back'); G.Engine.setScene('title'); }
      if (I.click) { const c = I.click; this.cards.forEach((r, i) => { if (UI.hit(r, c.x, c.y)) { if (this.sel === i || true) { this.sel = i; this.start(i); } } }); if (UI.hit(this.btnBack, c.x, c.y)) { G.Audio.sfx('back'); G.Engine.setScene('title'); } }
    },
    draw(ctx) {
      const t = this.t; D.vgrad(ctx, 0, 0, G.W, G.H, '#3a1470', '#9a4ac0');
      D.text(ctx, 'FASES', 480, 40, { size: 40, lw: 8 }); UI.drawButton(ctx, this.btnBack, '◀ VOLTAR', false, t, { size: 14 });
      D.text(ctx, '★ ' + G.Save.totalStars() + '/30', 900, 40, { size: 22, align: 'right', lw: 5 });
      this.cards.forEach((r, i) => {
        const L = G.Levels[i], locked = i + 1 > G.Save.data.unlocked, sel = i === this.sel, st = G.Save.data.stars[i] || 0, best = G.Save.data.best[i];
        ctx.save(); ctx.translate(r.x + r.w / 2 + (sel && this.shake > 0 ? Math.sin(this.shake * 80) * 5 : 0), r.y + r.h / 2); if (sel) ctx.scale(1.05 + 0.02 * Math.sin(t * 6), 1.05 + 0.02 * Math.sin(t * 6));
        D.outlinedRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 14, locked ? '#4a4260' : (sel ? '#fff27a' : '#7a3ac0'), 5);
        D.text(ctx, String(i + 1), -r.w / 2 + 24, -r.h / 2 + 26, { size: 32, color: locked ? '#999' : '#fff', lw: 6 });
        if (locked) { D.outlinedRoundRect(ctx, -18, -14, 36, 30, 6, '#bbb', 4); D.outlinedPath(ctx, c => c.arc(0, -14, 12, Math.PI, 0), null, 5); D.outlinedCircle(ctx, 0, 0, 4, '#333', 2); }
        else { D.text(ctx, L.name.toUpperCase(), 0, -8, { size: 14, color: sel ? '#3a0a5a' : '#fff', stroke: sel ? '#fff6b0' : '#2a0a4a', lw: sel ? 0 : 4, maxW: r.w - 16, shadow: false }); D.text(ctx, L.subtitle, 0, 18, { size: 10, color: sel ? '#5a2a7a' : '#e8d8ff', lw: 0, shadow: false, maxW: r.w - 14 });
          for (let s = 0; s < 3; s++) D.outlinedStar(ctx, -34 + s * 34, 52, 13, 6, 5, s < st ? '#ffd400' : '#3a2a5a', 3);
          if (best) D.text(ctx, String(best), 0, 72 - 2, { size: 11, color: sel ? '#3a0a5a' : '#ffd', lw: 0, shadow: false }); }
        ctx.restore();
      });
      D.text(ctx, G.Engine.isTouch ? 'TOQUE NUMA FASE PARA JOGAR' : '←↑↓→ escolher  ·  ENTER jogar  ·  ESC voltar', 480, 520, { size: 13, lw: 3 });
    },
  };
  G.Engine.register('levels', S);
})();
