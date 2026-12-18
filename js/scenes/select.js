/* Selecao de personagem: 5 cartoes, preview animado grande, atributos, ataque/especial. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, I = G.Input, UI = G.UI;
  const CARD = { w: 168, h: 118, y: 402, gap: 10 };
  const S = {
    enter(params) {
      this.next = params.next || 'title'; this.t = 0; this.sel = Math.max(0, G.CharOrder.indexOf(G.Save.data.char)); this.pt = 0; this.dummy = G.makeDummy(); this.pop = 1;
      this.cards = G.CharOrder.map((id, i) => ({ x: 480 - (5 * CARD.w + 4 * CARD.gap) / 2 + i * (CARD.w + CARD.gap), y: CARD.y, w: CARD.w, h: CARD.h }));
      this.btnOk = { x: 700, y: 352, w: 240, h: 40 }; this.btnBack = { x: 20, y: 14, w: 120, h: 34 };
      G.Audio.music('select');
    },
    pick(i) { if (i !== this.sel) { this.sel = i; this.pt = 0; this.pop = 0; G.Audio.sfx('select'); } },
    confirm() { const id = G.CharOrder[this.sel]; G.Save.set({ char: id, charChosen: true }); G.Audio.sfx('confirm'); if (this.next === 'play') G.Engine.setScene('game', { level: Math.min(10, G.Save.data.unlocked) - 1, charId: id }); else G.Engine.setScene('title'); },
    update(dt) {
      this.t += dt; this.pt += dt; this.pop = Math.min(1, this.pop + dt * 3);
      if (I.pressed('left')) this.pick((this.sel + 4) % 5); if (I.pressed('right')) this.pick((this.sel + 1) % 5);
      if (I.confirm()) this.confirm(); if (I.pressed('back') || (I.pressed('pause'))) { G.Audio.sfx('back'); G.Engine.setScene('title'); }
      if (I.click) {
        const c = I.click; this.cards.forEach((r, i) => { if (UI.hit(r, c.x, c.y)) { if (i === this.sel && c.y > 0) this.confirm(); else this.pick(i); } });
        if (UI.hit(this.btnOk, c.x, c.y)) this.confirm(); if (UI.hit(this.btnBack, c.x, c.y)) { G.Audio.sfx('back'); G.Engine.setScene('title'); }
      }
      // demo em loop: idle -> ataque x2 -> especial -> idle
      const d = this.dummy, c = this.pt % 4.6, was = d.state; d.stateT += dt;
      d.state = c < 0.8 ? 'idle' : c < 1.2 ? 'attack' : c < 1.6 ? 'idle' : c < 2.0 ? 'attack' : c < 2.6 ? 'idle' : c < 3.9 ? 'special' : 'idle';
      if (d.state !== was || (d.state === 'attack' && c % 0.4 < dt)) { d.stateT = 0; } d.comboStep = c > 1.6 && c < 2.0 ? 2 : 0;
      d.atkPh = G.Anim.phase(d.stateT, 0.4, d.atkPh); d.hair.x = Math.sin(this.t * 3) * 8;
    },
    draw(ctx) {
      const t = this.t, id = G.CharOrder[this.sel], ch = G.Characters[id];
      D.vgrad(ctx, 0, 0, G.W, G.H, '#3a1470', '#9a4ac0');
      for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.arc((i * 97 + t * 15) % 1000 - 20, 60 + (i * 53) % 330, 20 + (i % 4) * 14, 0, 6.3); ctx.fill(); }
      D.text(ctx, 'ESCOLHA SEU HERÓI', 480, 34, { size: 36, lw: 8 });
      UI.drawButton(ctx, this.btnBack, '◀ VOLTAR', false, t, { size: 14 });
      // palco
      ctx.fillStyle = ch.color; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(230, 362, 170, 34, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; D.shadow(ctx, 230, 362, 110, 20, 0.35);
      const pop = U.ease75(this.pop); ctx.save(); ctx.translate(230, 360); ctx.scale(1.55 * (0.7 + 0.3 * pop), 1.55 * (1.3 - 0.3 * pop)); ch.draw(ctx, this.dummy, t); ctx.restore();
      if (this.dummy.state === 'attack' && this.dummy.stateT > 0.25 && this.dummy.stateT < 0.38) { D.text(ctx, 'POW!', 360 + (this.dummy.stateT - 0.25) * 600, 230, { size: 30, color: '#ffd400', lw: 7, rot: -0.2 }); }
      if (this.dummy.state === 'special') { const p = Math.min(1, this.dummy.stateT / 1.3); if (p > 0.75) D.text(ctx, 'HIT KILL!', 230, 120, { size: 40, color: '#ffd400', lw: 9, scale: 0.6 + 0.6 * U.peak75(p) }); }
      // painel de info
      D.panel(ctx, 400, 70, 540, 270, { r: 18 });
      D.text(ctx, ch.name.toUpperCase(), 424, 100, { size: 38, align: 'left', color: ch.color === '#2a8df0' ? '#6cc0ff' : ch.color, lw: 8 });
      D.text(ctx, id === 'pekinhas' ? '(Ricardo) · Personagem principal' : ch.tagline, 424, 134, { size: 14, align: 'left', color: '#fff', lw: 3 });
      const bars = [['VELOCIDADE', ch.stats.speed, '#2a9df4'], ['ALCANCE', ch.stats.range, '#2fb344'], ['PODER', ch.stats.power, '#e8341c'], ['VIDA', ch.maxHp / 120, '#ff6b8a']];
      bars.forEach((b, i) => { D.text(ctx, b[0], 424, 164 + i * 24, { size: 12, align: 'left', lw: 3 }); D.bar(ctx, 530, 155 + i * 24, 150, 15, b[1] * U.ease75(Math.min(1, this.pt * 2)), b[2], { lw: 3 }); });
      D.text(ctx, ch.specialty.toUpperCase(), 700, 100, { size: 13, color: '#ff8a00', lw: 3, align: 'left' });
      D.text(ctx, 'ATAQUE: ' + ch.basicName, 424, 266, { size: 15, align: 'left', color: '#7dffb0', lw: 4, maxW: 500 });
      D.paragraph(ctx, ch.basicDesc, 424, 288, 500, 18, { size: 13 });
      D.text(ctx, 'ESPECIAL: ' + ch.specialName, 424, 316, { size: 15, align: 'left', color: '#ffd400', lw: 4, maxW: 500 });
      ctx.save(); D.paragraph(ctx, ch.specialDesc, 424, 336, 500, 16, { size: 12 }); ctx.restore();
      UI.drawButton(ctx, this.btnOk, 'ESCOLHER ▶', true, t, { size: 20 });
      // cartoes
      this.cards.forEach((r, i) => {
        const cid = G.CharOrder[i], c = G.Characters[cid], sel = i === this.sel, up = sel ? -10 : 0;
        ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + up); if (sel) ctx.scale(1.06, 1.06);
        D.outlinedRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 16, sel ? c.color : '#4a2a7a', 5);
        if (sel) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-r.w / 2 - 3, -r.h / 2 - 3, r.w + 6, r.h + 6, 18) : ctx.rect(-r.w / 2, -r.h / 2, r.w, r.h); ctx.stroke(); }
        ctx.save(); ctx.beginPath(); ctx.rect(-r.w / 2 + 4, -r.h / 2 + 4, r.w - 8, r.h - 36); ctx.clip(); c.drawPortrait(ctx, 0, -r.h / 2 + 46 + (sel ? Math.sin(t * 4) * 2 : 0), 78, t); ctx.restore();
        D.text(ctx, c.name.toUpperCase(), 0, r.h / 2 - 17, { size: 17, lw: 5, color: sel ? '#fff' : '#d8c8f0' }); ctx.restore();
      });
    },
  };
  G.Engine.register('select', S);
})();
