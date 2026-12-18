/* G.UI: menus (teclado + mouse + toque), slider de volume, utilitarios de retangulos. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, I = G.Input;
  const UI = G.UI = {
    hit(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; },
    /** Botao arcade. state: {sel, press(0..1), anim(0..1)} */
    drawButton(ctx, r, label, sel, t, o = {}) {
      const pop = sel ? 1 + 0.05 * U.peak75((t * 1.6) % 1) : 1;
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(pop * (r.pop || 1), pop * (r.pop || 1));
      const dis = o.disabled;
      const g = ctx.createLinearGradient(0, -r.h / 2, 0, r.h / 2);
      if (dis) { g.addColorStop(0, '#6d6480'); g.addColorStop(1, '#4a4260'); }
      else if (sel) { g.addColorStop(0, '#fff27a'); g.addColorStop(1, '#ffb800'); }
      else { g.addColorStop(0, '#9a4be0'); g.addColorStop(1, '#5a1fa0'); }
      D.outlinedRoundRect(ctx, -r.w / 2, -r.h / 2 + 3, r.w, r.h, 14, 'rgba(0,0,0,.35)', 0);
      D.outlinedRoundRect(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 14, g, 4);
      D.text(ctx, label, 0, 1, { size: o.size || Math.min(26, r.h * 0.5), color: sel ? '#3a0a5a' : (dis ? '#aaa' : '#fff'), stroke: sel ? '#fff6b0' : '#2a0a4a', lw: sel ? 0 : 5, shadow: !sel, maxW: r.w - 24 });
      if (sel && !dis) { D.outlinedPoly(ctx, [[-r.w / 2 - 16 - 4 * Math.sin(t * 8), 0], [-r.w / 2 - 4, -11], [-r.w / 2 - 4, 11]], '#ffd400', 3); }
      ctx.restore();
    },
    /** Menu vertical/grade. items: [{label|getLabel, onSelect, type:'slider', get, set, disabled}] ; layout:{x,y,w,h,gap,cols} */
    Menu: class {
      constructor(items, L) {
        this.items = items; this.L = Object.assign({ x: 0, y: 0, w: 260, h: 44, gap: 10, cols: 1 }, L); this.index = 0; this.t = 0; this.drag = -1;
        this.layout();
      }
      layout() {
        const L = this.L; this.items.forEach((it, i) => { const c = i % L.cols, r = Math.floor(i / L.cols); it.rect = { x: L.x + c * (L.w + L.gap), y: L.y + r * (L.h + L.gap), w: L.w, h: L.h }; });
      }
      activate(i) { const it = this.items[i]; if (!it || it.disabled) { return; } if (it.type === 'slider') return; if (G.Audio) G.Audio.sfx('confirm'); if (it.onSelect) it.onSelect(); }
      update(dt) {
        this.t += dt; const n = this.items.length, L = this.L; let moved = false; const kb = !L.pointerOnly;
        const step = (d) => { let i = this.index; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!this.items[i].disabled || true) break; } if (i !== this.index) { this.index = i; moved = true; G.Audio.sfx('select'); } };
        if (!kb) { } else if (L.cols === 1) { if (I.pressed('up')) step(-1); if (I.pressed('down')) step(1); }
        else {
          if (I.pressed('left')) step(-1); if (I.pressed('right')) step(1);
          if (I.pressed('up') && this.index - L.cols >= 0) { this.index -= L.cols; G.Audio.sfx('select'); }
          if (I.pressed('down') && this.index + L.cols < n) { this.index += L.cols; G.Audio.sfx('select'); }
        }
        const cur = this.items[this.index];
        if (kb && cur && cur.type === 'slider') {
          if (I.pressed('left')) { cur.set(Math.max(0, cur.get() - 0.1)); G.Audio.sfx('tick'); }
          if (I.pressed('right')) { cur.set(Math.min(1, cur.get() + 0.1)); G.Audio.sfx('tick'); }
        }
        const px = I.pointer.x, py = I.pointer.y;
        if (I.mouseMoved) this.items.forEach((it, i) => { if (UI.hit(it.rect, px, py) && this.index !== i) { this.index = i; } });
        if (I.click) this.items.forEach((it, i) => { if (UI.hit(it.rect, I.click.x, I.click.y)) { this.index = i; if (it.type === 'slider') this.drag = i; else this.activate(i); } });
        if (this.drag >= 0) {
          if (!I.pointer.down) this.drag = -1; else { const it = this.items[this.drag], r = it.rect, v = U.clamp((px - (r.x + 70)) / (r.w - 90), 0, 1); if (Math.abs(v - it.get()) > 0.001) it.set(v); }
        }
        if (kb && I.confirm() && cur && cur.type !== 'slider') this.activate(this.index);
      }
      draw(ctx) {
        this.items.forEach((it, i) => {
          const sel = i === this.index, lab = it.getLabel ? it.getLabel() : it.label;
          if (it.type === 'slider') this.drawSlider(ctx, it, sel, lab);
          else UI.drawButton(ctx, it.rect, lab, sel, this.t, { disabled: it.disabled, size: it.size });
        });
      }
      drawSlider(ctx, it, sel, lab) {
        const r = it.rect; D.outlinedRoundRect(ctx, r.x, r.y, r.w, r.h, 14, sel ? '#fff27a' : '#5a1fa0', 4);
        D.text(ctx, lab, r.x + 14, r.y + r.h / 2, { size: 17, align: 'left', color: sel ? '#3a0a5a' : '#fff', stroke: '#2a0a4a', lw: sel ? 0 : 4, shadow: false });
        const bx = r.x + 70, bw = r.w - 90, v = it.get();
        D.outlinedRoundRect(ctx, bx, r.y + r.h / 2 - 6, bw, 12, 6, '#2b1240', 3);
        D.outlinedRoundRect(ctx, bx, r.y + r.h / 2 - 6, Math.max(8, bw * v), 12, 6, '#2fb344', 3);
        D.outlinedCircle(ctx, bx + bw * v, r.y + r.h / 2, 11, '#fff', 3);
      }
    },
    /** Itens padrao de som para menus. */
    volumeItems() {
      return [
        { type: 'slider', label: 'VOLUME', getLabel: () => 'VOL', get: () => G.Audio.volume, set: v => G.Audio.setVolume(v) },
        { getLabel: () => G.Audio.muted ? 'SOM: DESLIGADO' : 'SOM: LIGADO', onSelect: () => G.Audio.toggleMute() },
      ];
    },
    /** Botao pequeno de mudo (canto da tela). */
    soundButton(ctx, x, y, t) {
      const r = { x, y, w: 44, h: 44 }; ctx.save();
      D.outlinedCircle(ctx, x + 22, y + 22, 21, G.Audio.muted ? '#6d6480' : '#2fb344', 4);
      D.outlinedPoly(ctx, [[x + 11, y + 18], [x + 18, y + 18], [x + 26, y + 11], [x + 26, y + 33], [x + 18, y + 26], [x + 11, y + 26]], '#fff', 2);
      if (G.Audio.muted) { ctx.strokeStyle = '#e8341c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 10, y + 10); ctx.lineTo(x + 34, y + 34); ctx.stroke(); }
      else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 27, y + 22, 7, -0.9, 0.9); ctx.stroke(); }
      ctx.restore(); return r;
    },
  };
})();
