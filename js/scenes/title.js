/* Tela inicial: capa oficial (assets/ui/cover.jpg) cover-fit + movimento sutil + menu arcade na faixa roxa de baixo. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U;
  const S = {
    enter() {
      this.t = 0;
      const save = G.Save.data;
      const items = [
        { label: 'JOGAR', w: 176, onSelect: () => { G.Touch.goFullscreen(); if (!save.charChosen) G.Engine.setScene('select', { next: 'play' }); else G.Engine.setScene('game', { level: Math.min(10, save.unlocked) - 1, charId: save.char }); } },
        { label: 'PERSONAGEM', full: 'SELECIONAR PERSONAGEM', w: 196, onSelect: () => G.Engine.setScene('select', { next: 'title' }) },
        { label: 'FASES', w: 130, onSelect: () => G.Engine.setScene('levels') },
        { label: 'COMO JOGAR', w: 186, onSelect: () => G.Engine.setScene('howto') },
        { label: 'CRÉDITOS', w: 160, onSelect: () => G.Engine.setScene('credits') },
      ];
      this.menu = new G.UI.Menu(items, { x: 0, y: 0, w: 100, h: 50, gap: 0, cols: items.length });
      const gap = 10, tot = items.reduce((a, b) => a + b.w, 0) + gap * (items.length - 1); let x = (G.W - tot) / 2;
      items.forEach(it => { it.rect = { x, y: 482, w: it.w, h: 50 }; x += it.w + gap; });
      this.snd = new G.UI.Menu([{ type: 'slider', label: 'VOL', get: () => G.Audio.volume, set: v => G.Audio.setVolume(v) }, { getLabel: () => G.Audio.muted ? 'SOM: OFF' : 'SOM: ON', onSelect: () => G.Audio.toggleMute() }], { x: 0, y: 0, w: 100, h: 50, gap: 0, pointerOnly: true });
      this.snd.items[0].rect = { x: 698, y: 4, w: 156, h: 46 }; this.snd.items[1].rect = { x: 860, y: 4, w: 92, h: 46 };
      // confetes/brilhos flutuantes (poucos, deterministicos)
      this.spk = Array.from({ length: 16 }, (_, i) => ({ x: (i * 197 + 61) % 960, y: (i * 131 + 40) % 540, ph: i * 0.37, sp: 14 + (i % 5) * 6, r: 3 + (i % 3) * 1.5, c: ['#fff6a0', '#ffffff', '#ff9ad5', '#9ee7ff'][i % 4], star: i % 2 === 0 }));
      G.Audio.music('title');
    },
    update(dt) { this.t += dt; this.menu.update(dt); this.snd.update(dt); },
    btn(ctx, it, sel) {
      const r = it.rect, t = this.t, pop = sel ? 1 + 0.05 * U.peak75((t * 1.6) % 1) : 1;
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(pop, pop);
      const g = ctx.createLinearGradient(0, -r.h / 2, 0, r.h / 2);
      if (sel) { g.addColorStop(0, '#fff27a'); g.addColorStop(1, '#ffb800'); } else { g.addColorStop(0, '#9a4be0'); g.addColorStop(1, '#5a1fa0'); }
      D.outlinedRoundRect(ctx, -r.w / 2, -r.h / 2 + 3, r.w, r.h, 15, 'rgba(0,0,0,.4)', 0);
      D.outlinedRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 15, '#2a0a4a', 0);
      D.outlinedRoundRect(ctx, -r.w / 2 + 3, -r.h / 2 + 3, r.w - 6, r.h - 6, 12, g, 0);
      ctx.lineWidth = 3; ctx.strokeStyle = sel ? '#ffffff' : '#ffd400'; ctx.beginPath(); ctx.roundRect(-r.w / 2 + 4, -r.h / 2 + 4, r.w - 8, r.h - 8, 11); ctx.stroke();
      D.text(ctx, it.getLabel ? it.getLabel() : it.label, 0, 1, { size: it.w < 100 ? 17 : 21, color: sel ? '#3a0a5a' : '#fff', stroke: sel ? '#fff6b0' : '#2a0a4a', lw: sel ? 3 : 6, shadow: false, maxW: r.w - 18 });
      ctx.restore();
    },
    draw(ctx) {
      const t = this.t, im = G.Sprites.cover, W = G.W, H = G.H;
      const p = U.ease75(Math.min(1, t / 1.0));
      if (im) {
        // Ken Burns lento 1.00 -> 1.04 (vai e volta) + entrada com ease75
        const kb = 1 + 0.04 * (0.5 - 0.5 * Math.cos(t * 0.35)), z = kb * (1 + 0.1 * (1 - p));
        const s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z, dw = im.naturalWidth * s, dh = im.naturalHeight * s;
        const dx = Math.sin(t * 0.21) * 5;
        ctx.save(); ctx.globalAlpha = Math.min(1, p * 2.2); ctx.drawImage(im, (W - dw) / 2 + dx, (H - dh) / 2 - Math.sin(t * 0.17) * 3, dw, dh); ctx.restore();
        // brilho passando pelo logo a cada ~5s
        const ph = (t % 5.5) / 1.3;
        if (t > 1 && ph < 1) {
          const e = U.ease75(ph), x = -200 + e * (W + 400), a = 0.28 * U.peak75(ph);
          const g = ctx.createLinearGradient(x - 90, 0, x + 90, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(W / 2, H / 2); ctx.transform(1, 0, -0.35, 1, 0, 0); ctx.translate(-W / 2, -H / 2); ctx.fillStyle = g; ctx.fillRect(x - 90 - 200, 0, 380, H); ctx.restore();
        }
      } else D.vgrad(ctx, 0, 0, W, H, '#5a2bb5', '#e58bd0');
      // brilhos / confetes
      ctx.save();
      for (const s of this.spk) {
        const y = ((s.y - t * s.sp) % (H + 20) + H + 20) % (H + 20) - 10, x = s.x + Math.sin(t * 0.8 + s.ph * 6) * 12, tw = U.peak75(((t * 0.5 + s.ph) % 1));
        ctx.globalAlpha = Math.min(1, p) * (0.25 + 0.65 * tw); ctx.fillStyle = s.c;
        if (s.star) { const r = s.r * (0.6 + 0.8 * tw); ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.lineTo(x + r * 0.5, y - r * 0.5); ctx.lineTo(x + r * 2, y); ctx.lineTo(x + r * 0.5, y + r * 0.5); ctx.lineTo(x, y + r * 2); ctx.lineTo(x - r * 0.5, y + r * 0.5); ctx.lineTo(x - r * 2, y); ctx.lineTo(x - r * 0.5, y - r * 0.5); ctx.fill(); }
        else { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + s.ph * 9); ctx.fillRect(-s.r, -s.r * 0.5, s.r * 2, s.r); ctx.restore(); }
      }
      ctx.restore();
      // menu (entra deslizando com ease75)
      const mp = U.ease75(U.clamp((t - 0.5) / 0.7, 0, 1)); ctx.save(); ctx.globalAlpha = mp; ctx.translate(0, (1 - mp) * 40);
      this.menu.items.forEach((it, i) => this.btn(ctx, it, i === this.menu.index));
      ctx.restore();
      ctx.save(); ctx.globalAlpha = mp;
      const v = this.snd.items[0], r = v.rect, sel0 = this.snd.index === 0;
      D.outlinedRoundRect(ctx, r.x, r.y, r.w, r.h, 15, '#2a0a4a', 0); D.outlinedRoundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 12, '#5a1fa0', 0);
      ctx.lineWidth = 3; ctx.strokeStyle = '#ffd400'; ctx.beginPath(); ctx.roundRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 11); ctx.stroke();
      D.text(ctx, 'VOL', r.x + 36, r.y + r.h / 2 + 1, { size: 18, color: '#fff', stroke: '#2a0a4a', lw: 5, shadow: false });
      const bx = r.x + 70, bw = r.w - 90, by = r.y + r.h / 2; D.outlinedRoundRect(ctx, bx, by - 6, bw, 12, 6, '#2a0a4a', 0);
      const val = G.Audio.muted ? 0 : G.Audio.volume; if (val > 0.02) D.outlinedRoundRect(ctx, bx + 2, by - 4, Math.max(8, (bw - 4) * val), 8, 4, '#ffd400', 0);
      D.outlinedCircle(ctx, bx + 2 + (bw - 4) * val, by, 11, '#fff', 3);
      this.btn(ctx, this.snd.items[1], this.snd.index === 1 && false);
      ctx.restore();
    },
  };
  G.Engine.register('title', S);
})();
