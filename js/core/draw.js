/* G.D: helpers de desenho cartoon (contornos pretos grossos). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D = {
    LW: 4, INK: '#140a1e',
    FONT: '"Lilita One","Arial Black","Segoe UI",sans-serif',

    shade(hex, amt) { // amt -1..1 (clareia/escurece)
      let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      const f = v => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
      return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
    },
    hsl: (h, s, l, a = 1) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')',

    /** Preenche e contorna um caminho construido por fn(ctx). */
    outlinedPath(ctx, fn, fill, lw = D.LW, stroke = D.INK) {
      ctx.beginPath(); fn(ctx);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
    },
    outlinedEllipse(ctx, x, y, rx, ry, fill, lw = D.LW, rot = 0) {
      D.outlinedPath(ctx, c => c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2), fill, lw);
    },
    outlinedCircle(ctx, x, y, r, fill, lw = D.LW) { D.outlinedEllipse(ctx, x, y, r, r, fill, lw); },
    outlinedRect(ctx, x, y, w, h, fill, lw = D.LW) { D.outlinedPath(ctx, c => c.rect(x, y, w, h), fill, lw); },
    outlinedRoundRect(ctx, x, y, w, h, r, fill, lw = D.LW) {
      r = Math.min(r, w / 2, h / 2);
      D.outlinedPath(ctx, c => {
        c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
        c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
        c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
      }, fill, lw);
    },
    outlinedPoly(ctx, pts, fill, lw = D.LW, closed = true) {
      D.outlinedPath(ctx, c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (closed) c.closePath(); }, fill, lw);
    },
    outlinedStar(ctx, x, y, ro, ri, n, fill, lw = D.LW, rot = 0) {
      D.outlinedPath(ctx, c => { for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + i * Math.PI / n - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }, fill, lw);
    },
    heart(ctx, x, y, s, fill, lw = 3) {
      D.outlinedPath(ctx, c => { c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.5, y - s * 0.2, x, y + s * 0.9); }, fill, lw);
    },
    /** Membro: linha grossa com contorno preto. */
    limb(ctx, x1, y1, x2, y2, w, color, ol = 3) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = D.INK; ctx.lineWidth = w + ol * 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    },
    /** Olho cartoon; lx,ly = direcao do olhar (-1..1); blink 0..1 */
    eye(ctx, x, y, rx, ry, lx = 0, ly = 0, blink = 0, pupil = D.INK) {
      D.outlinedEllipse(ctx, x, y, rx, ry * (1 - blink * 0.9), '#fff', 3);
      if (blink < 0.7) D.outlinedEllipse(ctx, x + lx * rx * 0.35, y + ly * ry * 0.35, rx * 0.42, ry * 0.5 * (1 - blink), pupil, 0);
    },
    shadow(ctx, x, y, rx, ry, a = 0.3) {
      ctx.fillStyle = 'rgba(20,5,40,' + a + ')'; ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); ctx.fill();
    },
    vgrad(ctx, x, y, w, h, c0, c1) {
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    },

    /** Texto arcade: o = {size,color,stroke,lw,align,baseline,shadow,rot,scale,alpha,maxW} */
    text(ctx, str, x, y, o = {}) {
      const size = o.size || 24;
      ctx.save();
      ctx.translate(x, y);
      if (o.rot) ctx.rotate(o.rot);
      if (o.scale && o.scale !== 1) ctx.scale(o.scale, o.scale);
      if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      ctx.font = (o.italic ? 'italic ' : '') + '400 ' + size + 'px ' + D.FONT;
      ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.baseline || 'middle';
      ctx.lineJoin = 'round'; ctx.miterLimit = 2;
      let sx = 1;
      if (o.maxW) { const w = ctx.measureText(str).width; if (w > o.maxW) sx = o.maxW / w; }
      if (sx !== 1) ctx.scale(sx, 1);
      const lw = o.lw != null ? o.lw : Math.max(3, size / 5);
      if (o.shadow !== false && lw > 0) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(str, 0, size * 0.09 + 2); }
      if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = o.stroke || '#2a0a4a'; ctx.strokeText(str, 0, 0); }
      ctx.fillStyle = o.color || '#ffd400'; ctx.fillText(str, 0, 0);
      ctx.restore();
    },
    wrap(ctx, str, maxW, font) {
      if (font) ctx.font = font;
      const words = String(str).split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur); return lines;
    },
    /** Paragrafo com quebra; retorna a altura usada. */
    paragraph(ctx, str, x, y, maxW, lh, o = {}) {
      const size = o.size || 16;
      ctx.save(); ctx.font = '400 ' + size + 'px ' + D.FONT; const lines = D.wrap(ctx, str, maxW); ctx.restore();
      lines.forEach((l, i) => D.text(ctx, l, x, y + i * lh, Object.assign({ size, lw: 0, shadow: false, color: '#fff', align: 'left' }, o)));
      return lines.length * lh;
    },
    panel(ctx, x, y, w, h, o = {}) {
      D.outlinedRoundRect(ctx, x, y, w, h, o.r || 14, o.fill || 'rgba(42,10,74,.88)', o.lw != null ? o.lw : 4);
      if (o.inner !== false) { ctx.strokeStyle = o.stroke || 'rgba(255,212,0,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 5, y + 5, w - 10, h - 10, Math.max(2, (o.r || 14) - 4)) : ctx.rect(x + 5, y + 5, w - 10, h - 10); ctx.stroke(); }
    },
    /** Barra: frac 0..1 */
    bar(ctx, x, y, w, h, frac, color, o = {}) {
      frac = Math.max(0, Math.min(1, frac));
      D.outlinedRoundRect(ctx, x, y, w, h, h / 2, o.bg || '#2b1240', o.lw != null ? o.lw : 3);
      if (frac > 0) {
        const iw = Math.max(h * 0.6, (w - 4) * frac);
        ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 2, y + 2, w - 4, h - 4, h / 2) : ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip();
        ctx.fillStyle = color; ctx.fillRect(x + 2, y + 2, iw, h - 4);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 2, y + 3, iw, (h - 4) * 0.35);
        if (o.ghost != null) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 2 + iw, y + 2, Math.max(0, (w - 4) * o.ghost - iw), h - 4); }
        ctx.restore();
      }
    },
    /** Balao de fala com rabinho para baixo. */
    speech(ctx, x, y, w, h, text, o = {}) {
      D.outlinedPath(ctx, c => {
        const r = 12, L = x - w / 2, T = y - h, R = x + w / 2, B = y;
        c.moveTo(L + r, T); c.lineTo(R - r, T); c.quadraticCurveTo(R, T, R, T + r); c.lineTo(R, B - r); c.quadraticCurveTo(R, B, R - r, B);
        c.lineTo(x + 18, B); c.lineTo(x + (o.tail || 0), B + 16); c.lineTo(x - 2, B); c.lineTo(L + r, B); c.quadraticCurveTo(L, B, L, B - r); c.lineTo(L, T + r); c.quadraticCurveTo(L, T, L + r, T);
      }, o.fill || '#fff', 3);
      D.text(ctx, text, x, y - h / 2, { size: o.size || 15, color: o.color || '#2a0a4a', lw: 0, shadow: false, maxW: w - 14 });
    },
    /** Estrela de impacto estilo quadrinhos com palavra. */
    comicBurst(ctx, x, y, r, word, rot = 0, fill = '#ffd400') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      D.outlinedStar(ctx, 0, 0, r, r * 0.62, 11, fill, 4);
      D.text(ctx, word, 0, 0, { size: r * 0.5, color: '#e8341c', stroke: '#fff', lw: r * 0.1, shadow: false, rot: -0.08 });
      ctx.restore();
    },
  };
})();
