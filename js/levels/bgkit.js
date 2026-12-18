/* G.BG (onda 2, agente C): kit de cenarios. Camadas estaticas pre-renderizadas em canvases offscreen (tile por largura),
 * parallax por camX, detalhes animados leves por frame (sem shadowBlur). Props compartilhados, cartao de titulo e dicas do tutorial.
 * Estilo: contornos pretos grossos, cores saturadas, luz quente, profundidade (far / mid / floor / front). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U;
  const K = G.BG = { active: null };
  const INK = D.INK;

  // ---------- camadas offscreen ----------
  K.scale = () => Math.min(2, Math.max(1, G.Engine && G.Engine.canvas ? G.Engine.canvas.width / G.W : 1));
  K.layer = function (w, h, fn) {
    const k = K.scale(), cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
    const c = cv.getContext('2d'); c.scale(k, k); fn(c, w, h); return { cv, w, h };
  };
  K.blit = function (ctx, L, camX, f, y) {
    const x0 = -Math.floor((camX * f) % L.w); for (let x = x0; x < G.W; x += L.w) ctx.drawImage(L.cv, x, y || 0, L.w, L.h);
  };
  K.rng = function (seed) { return G.U.mulberry32(seed); };

  /** Monta um fundo a partir de uma especificacao. */
  K.make = function (spec) {
    const bg = { props: Object.assign({}, K.props, spec.props || {}), hazards: Object.assign({}, K.hazardDraw, spec.hazards || {}), L: null, spec };
    function ensure() {
      if (bg.L) return;
      if (K.active && K.active !== bg) K.active.L = null; K.active = bg;
      const s = spec, r = K.rng(spec.seed || 7);
      bg.L = {
        far: K.layer(s.far.w || 1280, 305, (c, w, h) => s.far.draw(c, w, h, r)),
        mid: K.layer(s.mid.w || 960, 310, (c, w, h) => s.mid.draw(c, w, h, r)),
        floor: K.layer(s.floor.w || 240, 245, (c, w, h) => s.floor.draw(c, w, h, r)),
        vig: K.layer(G.W, G.H, (c) => K.vignette(c, s.vig || '#2a0a4a', s.vigA == null ? 0.38 : s.vigA)),
      };
    }
    bg.ensure = ensure;
    bg.drawFar = function (ctx, camX, t) { ensure(); K.blit(ctx, bg.L.far, camX, spec.far.f || 0.12, 0); if (spec.far.anim) spec.far.anim(ctx, camX, t); };
    bg.drawMid = function (ctx, camX, t) { ensure(); K.blit(ctx, bg.L.mid, camX, spec.mid.f || 0.45, 0); if (spec.mid.anim) spec.mid.anim(ctx, camX, t); };
    bg.drawFloor = function (ctx, camX, t) { ensure(); K.blit(ctx, bg.L.floor, camX, 1, 300); if (spec.floor.anim) spec.floor.anim(ctx, camX, t); };
    bg.drawFront = function (ctx, camX, t) {
      ensure(); if (spec.front) spec.front(ctx, camX, t);
      ctx.drawImage(bg.L.vig.cv, 0, 0, G.W, G.H);
      const sc = G.Engine.scene; if (!sc || !sc.level) return;
      if (spec.tutorial && sc.state === 'play') K.tutorial(ctx, sc);
      K.titleCard(ctx, sc);
    };
    return bg;
  };

  K.vignette = function (c, col, a) {
    const g = c.createRadialGradient(480, 280, 300, 480, 280, 620); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, K.rgba(col, a)); c.fillStyle = g; c.fillRect(0, 0, G.W, G.H);
    D.vgrad(c, 0, 500, G.W, 40, 'rgba(0,0,0,0)', K.rgba(col, a * 0.8));
  };
  K.rgba = function (hex, a) { let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  K.glow = function (c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, K.rgba(col, a)); g.addColorStop(1, K.rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  K.haze = function (c, y, h, col, a, w) { D.vgrad(c, 0, y, w || 1280, h, K.rgba(col, 0), K.rgba(col, a)); };

  // ---------- pecas de cenario (desenhadas em pre-render; origem = canto/ pes conforme nota) ----------
  const R = (c, x, y, w, h, f, lw) => D.outlinedRect(c, x, y, w, h, f, lw == null ? 3 : lw);
  const RR = (c, x, y, w, h, r, f, lw) => D.outlinedRoundRect(c, x, y, w, h, r, f, lw == null ? 3 : lw);
  K.R = R; K.RR = RR;
  K.wall = function (c, w, y0, y1, c0, c1, base) {
    D.vgrad(c, 0, y0, w, y1 - y0, c0, c1);
    if (base) { c.fillStyle = base; c.fillRect(0, y1 - 18, w, 18); c.fillStyle = INK; c.fillRect(0, y1 - 20, w, 3); c.fillRect(0, y1 - 2, w, 3); }
  };
  K.city = function (c, x, y, w, h, cols, rnd, lit) { // skyline de silhuetas
    let px = x; while (px < x + w) { const bw = 30 + rnd() * 50, bh = h * (0.35 + rnd() * 0.65), col = cols[Math.floor(rnd() * cols.length)];
      D.outlinedRect(c, px, y + h - bh, bw, bh, col, 3);
      for (let wy = y + h - bh + 10; wy < y + h - 12; wy += 16) for (let wx = px + 7; wx < px + bw - 9; wx += 14) { c.fillStyle = rnd() < (lit || 0.3) ? '#ffe9a0' : 'rgba(255,255,255,.28)'; c.fillRect(wx, wy, 6, 8); }
      px += bw - 2; }
  };
  K.window = function (c, x, y, w, h, o) {
    o = o || {}; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    D.vgrad(c, x, y, w, h, o.sky ? o.sky[0] : '#7ec8ff', o.sky ? o.sky[1] : '#d8f0ff');
    if (o.sun) { K.glow(c, x + w * 0.7, y + h * 0.35, h * 0.7, '#fff2a8', 0.9); D.outlinedCircle(c, x + w * 0.7, y + h * 0.35, h * 0.12, '#fff6c0', 0); }
    if (o.city) K.city(c, x - 5, y + h * 0.3, w + 10, h * 0.7, o.city, o.rnd || K.rng(3), 0.2);
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(x + w * 0.1, y); c.lineTo(x + w * 0.35, y); c.lineTo(x + w * 0.05, y + h); c.lineTo(x - w * 0.2, y + h); c.fill();
    c.restore(); D.outlinedRect(c, x, y, w, h, null, o.lw || 4);
    if (o.bars !== false) { c.strokeStyle = o.frame || INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * 0.5); c.lineTo(x + w, y + h * 0.5); c.stroke(); }
  };
  K.monitor = function (c, x, y, w, h, scr) { RR(c, x, y, w, h, 3, '#2a2a3a', 3); R(c, x + 3, y + 3, w - 6, h - 8, scr || '#6ae0ff', 2); R(c, x + w / 2 - 4, y + h, 8, 7, '#555', 2); R(c, x + w / 2 - 12, y + h + 6, 24, 4, '#333', 2); };
  K.desk = function (c, x, fy, w, o) { // fy = chao; x = esquerda
    o = o || {}; const th = o.h || 44, top = o.top || '#c98a4a';
    R(c, x + 6, fy - th + 8, 8, th - 8, o.leg || '#7a4a22', 3); R(c, x + w - 14, fy - th + 8, 8, th - 8, o.leg || '#7a4a22', 3);
    R(c, x, fy - th, w, 10, top, 3);
    if (o.monitor !== false) K.monitor(c, x + w * 0.5 - 20, fy - th - 34, 40, 28, o.scr);
    if (o.papers) { R(c, x + 10, fy - th - 8, 22, 8, '#fff', 2); R(c, x + w - 34, fy - th - 12, 18, 12, '#ffe9a0', 2); }
  };
  K.plant = function (c, x, fy, s) { s = s || 1; RR(c, x - 14 * s, fy - 22 * s, 28 * s, 22 * s, 4, '#c0602a', 3); for (let i = -2; i <= 2; i++) D.outlinedEllipse(c, x + i * 9 * s, fy - 40 * s - Math.abs(i) * -3 * s, 8 * s, 19 * s, i % 2 ? '#2fb344' : '#1f9a38', 3, i * 0.4); };
  K.box = function (c, x, y, w, h, col) { R(c, x, y, w, h, col || '#c98f4f', 3); c.fillStyle = 'rgba(255,230,160,.8)'; c.fillRect(x + w / 2 - 3, y, 6, h); R(c, x, y, w, Math.min(10, h * 0.3), null, 2); };
  K.clock = function (c, x, y, r, face) { D.outlinedCircle(c, x, y, r, face || '#fff', 4); c.strokeStyle = INK; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); c.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); c.stroke(); } };
  K.hands = function (c, x, y, r, t, spd) { c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 3; const a = t * spd; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a / 12 - 1.57) * r * 0.5, y + Math.sin(a / 12 - 1.57) * r * 0.5); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#d02020'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - 1.57) * r * 0.75, y + Math.sin(a - 1.57) * r * 0.75); c.stroke(); };
  K.sign = function (c, x, y, w, h, text, bg, fg, size) { RR(c, x, y, w, h, 6, bg, 4); D.text(c, text, x + w / 2, y + h / 2 + 1, { size: size || h * 0.5, color: fg || '#fff', lw: 0, shadow: false, maxW: w - 12 }); };
  K.trophy = function (c, x, fy, s) { s = s || 1; R(c, x - 12 * s, fy - 8 * s, 24 * s, 8 * s, '#7a4a22', 3); R(c, x - 3 * s, fy - 22 * s, 6 * s, 14 * s, '#d99a00', 3); D.outlinedPath(c, k => { k.moveTo(x - 14 * s, fy - 48 * s); k.lineTo(x + 14 * s, fy - 48 * s); k.quadraticCurveTo(x + 12 * s, fy - 22 * s, x, fy - 22 * s); k.quadraticCurveTo(x - 12 * s, fy - 22 * s, x - 14 * s, fy - 48 * s); }, '#ffd400', 3); D.outlinedStar(c, x, fy - 36 * s, 6 * s, 3 * s, 5, '#fff', 1.5); };
  K.shelf = function (c, x, fy, w, h, rows, rnd, cols) { // estante de metal com caixas
    const rh = h / rows; cols = cols || ['#c98f4f', '#e0a85a', '#b57a3a', '#d9a066'];
    R(c, x, fy - h, 7, h, '#3a7bd6', 3); R(c, x + w - 7, fy - h, 7, h, '#3a7bd6', 3);
    for (let r = 0; r < rows; r++) { const y = fy - rh * (r + 1);
      let bx = x + 9; while (bx < x + w - 14) { const bw = 20 + rnd() * 22, bh = rh * (0.45 + rnd() * 0.4); if (bx + bw > x + w - 10) break; if (rnd() < 0.88) K.box(c, bx, y - bh, bw, bh, cols[Math.floor(rnd() * cols.length)]); bx += bw + 3; }
      R(c, x, y - 1, w, 6, '#ff9a1f', 3); }
  };
  K.cooler = function (c, x, fy) { RR(c, x - 14, fy - 44, 28, 44, 5, '#e8f0ff', 3); RR(c, x - 11, fy - 82, 22, 38, 8, '#8fd8ff', 3); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 7, fy - 76, 4, 22); R(c, x - 5, fy - 38, 10, 5, '#e8341c', 2); };
  K.pillar = function (c, x, y, w, h, col) { R(c, x, y, w, h, col, 4); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 5, y + 2, 6, h - 4); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w - 10, y + 2, 6, h - 4); };
  K.lamp = function (c, x, y, len, col) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke(); D.outlinedPath(c, k => { k.moveTo(x - 22, y + len + 14); k.lineTo(x - 9, y + len); k.lineTo(x + 9, y + len); k.lineTo(x + 22, y + len + 14); k.closePath(); }, col || '#ffd400', 3); };
  K.floorGrid = function (c, w, h, o) { // piso em perspectiva: tile seamless de largura w
    D.vgrad(c, 0, 0, w, h, o.c0, o.c1);
    c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    c.strokeStyle = o.line || 'rgba(40,10,30,.35)'; c.lineWidth = 3;
    const sp = o.spacing || 120, sl = o.slant == null ? 60 : o.slant;
    for (let i = -2; i <= Math.ceil(w / sp) + 2; i++) { c.beginPath(); c.moveTo(i * sp + sl * 0.2, 0); c.lineTo(i * sp - sl, h); c.stroke(); }
    const rows = o.rows || [40, 90, 150, 220]; for (const y of rows) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    if (o.checker) { c.fillStyle = o.checker; for (let r = 0; r < rows.length; r++) { const y0 = r ? rows[r - 1] : 0; for (let i = -2; i <= Math.ceil(w / sp) + 2; i++) if ((i + r) % 2 === 0) { const x0 = i * sp, k0 = (y0 / h), k1 = rows[r] / h; c.beginPath(); c.moveTo(x0 + sl * 0.2 - (sl * 1.2) * k0, y0); c.lineTo(x0 + sp + sl * 0.2 - (sl * 1.2) * k0, y0); c.lineTo(x0 + sp + sl * 0.2 - (sl * 1.2) * k1, rows[r]); c.lineTo(x0 + sl * 0.2 - (sl * 1.2) * k1, rows[r]); c.closePath(); c.fill(); } } }
    c.restore();
    D.vgrad(c, 0, 0, w, 26, 'rgba(0,0,0,.35)', 'rgba(0,0,0,0)'); // sombra da parede
    c.fillStyle = INK; c.fillRect(0, 0, w, 3);
  };

  // ---------- animados (por frame; baratos) ----------
  /** silhuetas de gente caminhando no fundo. n pessoas, y = pes, col, f = fator parallax */
  K.walkers = function (ctx, camX, t, o) {
    const n = o.n || 5, f = o.f || 0.12, span = o.span || 1500;
    for (let i = 0; i < n; i++) {
      const v = (i % 2 ? -1 : 1) * (22 + (i * 7) % 18), sx = ((i * 331 + t * v - camX * f) % span + span) % span - 120, s = o.s || 1, ph = t * 7 + i * 2, y = o.y;
      ctx.save(); ctx.translate(sx, y); ctx.scale(v < 0 ? -s : s, s);
      ctx.fillStyle = o.col || 'rgba(40,20,70,.55)'; ctx.fillRect(-5, -22, 4, 22 + Math.sin(ph) * 3); ctx.fillRect(1, -22, 4, 22 - Math.sin(ph) * 3);
      ctx.beginPath(); ctx.ellipse(0, -36, 9, 15, 0, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(0, -56, 7.5, 0, 6.3); ctx.fill();
      if (i % 3 === 0) ctx.fillRect(6, -34, 8, 10);
      ctx.restore();
    }
  };
  K.paperFly = function (ctx, camX, t, o) { // folhas voando
    const n = o.n || 6; for (let i = 0; i < n; i++) {
      const sp = 60 + (i * 37) % 70, x = ((i * 211 - t * sp * (o.dir || 1) - camX * 0.3) % 1100 + 1100) % 1100 - 70, y = (o.y0 || 90) + ((i * 53) % (o.h || 160)) + Math.sin(t * 2 + i) * 14, r = t * 3 + i;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(r) * 0.8); ctx.scale(Math.cos(r * 1.3) * 0.5 + 0.55, 1);
      ctx.fillStyle = o.col || '#fff'; ctx.fillRect(-8, -10, 16, 20); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-8, -10, 16, 20);
      ctx.fillStyle = 'rgba(40,40,80,.45)'; ctx.fillRect(-5, -6, 10, 2); ctx.fillRect(-5, -1, 10, 2); ctx.fillRect(-5, 4, 7, 2); ctx.restore();
    }
  };
  K.led = function (ctx, x, y, t, col, rate, ph) { const on = Math.sin(t * (rate || 6) + (ph || 0)) > 0; ctx.fillStyle = on ? col : 'rgba(30,10,40,.8)'; ctx.fillRect(x - 2, y - 2, 4, 4); if (on) { ctx.globalAlpha = 0.3; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.globalAlpha = 1; } };
  K.fan = function (ctx, x, y, r, t, spd) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#3a3a52'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.3); ctx.fill(); ctx.rotate(t * spd); ctx.fillStyle = '#6a6a8a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.ellipse(r * 0.5, 0, r * 0.5, r * 0.16, 0, 0, 6.3); ctx.fill(); ctx.stroke(); } ctx.restore(); };

  // ---------- props compartilhados (origem nos pes) ----------
  K.props = {
    caixa(c, p) { D.outlinedRect(c, -26, -48, 52, 48, '#c98f4f', 4); c.fillStyle = '#e9c88c'; c.fillRect(-4, -48, 8, 48); D.outlinedRect(c, -26, -48, 52, 12, null, 3); D.text(c, 'FRÁGIL', 0, -20, { size: 9, color: '#a02020', lw: 0, shadow: false }); },
    palete(c) { for (let i = 0; i < 3; i++) D.outlinedRect(c, -34 + i * 24, -14, 20, 14, '#b57a3a', 3); D.outlinedRect(c, -34, -22, 68, 8, '#d49a52', 3); },
    barril(c) { D.outlinedRoundRect(c, -18, -50, 36, 50, 8, '#3b7bd6', 4); c.fillStyle = '#ffd400'; c.fillRect(-18, -36, 36, 6); c.fillRect(-18, -16, 36, 6); },
    planta(c) { K.plant(c, 0, 0, 1.1); },
    impressora(c, p, t) { D.outlinedRoundRect(c, -30, -40, 60, 40, 6, '#d8d8e8', 4); D.outlinedRect(c, -20, -52, 40, 12, '#fff', 3); D.outlinedRect(c, -14, -12, 28, 5, '#222', 2); K.led(c, 22, -30, t || 0, '#4cff6a', 4, p.x); },
    empilhadeira(c) { // parada, solida
      D.outlinedRect(c, 36, -112, 8, 112, '#555', 3); D.outlinedRect(c, 50, -80, 34, 6, '#999', 3); D.outlinedRect(c, 44, -112, 5, 112, '#777', 2);
      D.outlinedRoundRect(c, -52, -50, 92, 36, 8, '#ffb000', 4); D.outlinedRect(c, -46, -92, 4, 44, '#333', 3); D.outlinedRect(c, -12, -92, 4, 44, '#333', 3); D.outlinedRect(c, -50, -98, 46, 8, '#ffb000', 3);
      D.outlinedRoundRect(c, -40, -80, 26, 22, 4, '#bfe6ff', 3); D.outlinedCircle(c, -30, -10, 14, '#222', 4); D.outlinedCircle(c, 22, -10, 14, '#222', 4); D.outlinedCircle(c, -30, -10, 5, '#999', 2);
      c.fillStyle = '#222'; for (let i = 0; i < 4; i++) c.fillRect(-52 + i * 10, -34, 5, 5); },
    contratos(c) { for (let i = 0; i < 5; i++) { D.outlinedRect(c, -22 + (i % 2) * 3, -10 - i * 9, 44, 9, i % 2 ? '#fff' : '#f4f0d8', 3); } D.outlinedRect(c, -10, -58, 20, 6, '#e8341c', 2); },
    bebedouro(c, p, t) { K.cooler(c, 0, 0); c.fillStyle = '#fff'; const b = (Math.sin((t || 0) * 3 + p.x) + 1) * 0.5; c.globalAlpha = 0.7; c.beginPath(); c.arc(-1, -62 + b * 10, 3, 0, 6.3); c.fill(); c.globalAlpha = 1; },
    arquivo(c) { D.outlinedRoundRect(c, -22, -66, 44, 66, 4, '#8a95a8', 4); for (let i = 0; i < 3; i++) { D.outlinedRect(c, -17, -60 + i * 20, 34, 16, '#a9b4c6', 3); D.outlinedRect(c, -6, -54 + i * 20, 12, 4, '#333', 2); } },
    totem(c, p, t) { D.outlinedRoundRect(c, -16, -72, 32, 72, 6, '#2a60c0', 4); D.outlinedRect(c, -12, -66, 24, 22, '#111', 3); D.text(c, String(40 + (Math.floor((t || 0) / 3) + Math.floor(p.x)) % 59), 0, -55, { size: 14, color: '#ff4a4a', lw: 0, shadow: false }); D.outlinedRect(c, -9, -36, 18, 8, '#fff', 2); },
    servidor(c, p, t) { D.outlinedRoundRect(c, -22, -78, 44, 78, 4, '#2a2540', 4); for (let i = 0; i < 5; i++) { D.outlinedRect(c, -17, -72 + i * 14, 34, 10, '#3d3660', 2); K.led(c, 10, -67 + i * 14, t || 0, i % 2 ? '#4cff6a' : '#ff3a3a', 3 + i, p.x + i); } },
    carrinho(c) { D.outlinedRect(c, -30, -22, 60, 8, '#777', 3); K.box(c, -24, -52, 26, 30, '#c98f4f'); K.box(c, 4, -42, 22, 20, '#e0a85a'); D.outlinedCircle(c, -22, -7, 7, '#222', 3); D.outlinedCircle(c, 22, -7, 7, '#222', 3); D.outlinedPath(c, k => { k.moveTo(30, -22); k.lineTo(36, -56); }, null, 4); },
    cone(c) { D.outlinedPoly(c, [[-14, 0], [14, 0], [6, -42], [-6, -42]], '#ff7a1a', 3); c.fillStyle = '#fff'; c.fillRect(-9, -26, 18, 7); D.outlinedRect(c, -17, -4, 34, 6, '#c85a10', 3); },
    trofeu(c) { K.trophy(c, 0, 0, 1.25); },
    cadeira(c) { D.outlinedRect(c, -4, -24, 8, 24, '#444', 3); D.outlinedRoundRect(c, -20, -42, 40, 20, 6, '#2a60c0', 3); D.outlinedRoundRect(c, -18, -80, 36, 40, 8, '#2a60c0', 3); },
  };
  K.hazardDraw = {
    poca(c, h, t) { c.globalAlpha = 0.8; D.outlinedEllipse(c, 0, 0, h.w, h.d, '#8fd8ff', 3); c.globalAlpha = 0.6; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-h.w * 0.3, -h.d * 0.25, h.w * 0.25, h.d * 0.18, 0, 0, 6.3); c.fill(); c.globalAlpha = 1;
      c.save(); c.translate(h.w * 0.55, -h.d * 0.3); D.outlinedPoly(c, [[-12, 0], [12, 0], [6, -34], [-6, -34]], '#ffd400', 3); D.text(c, '!', 0, -17, { size: 16, color: '#222', lw: 0, shadow: false }); c.restore(); },
  };

  // ---------- cartao de titulo da fase (curva 75%) ----------
  K.titleCard = function (ctx, sc) {
    if (sc.state !== 'dialog' || !sc.dlg) return;
    if (sc._cardFor !== sc.dlg) { sc._cardFor = sc.dlg; sc._card0 = G.Engine.time; sc._cardOut = null; }
    const T = G.Engine.time - sc._card0; let out = 1;
    if (sc.dlg.i > 0) { if (sc._cardOut == null) sc._cardOut = G.Engine.time; out = 1 - U.clamp((G.Engine.time - sc._cardOut) / 0.3, 0, 1); if (out <= 0) return; }
    const L = sc.level, p = U.clamp(T / 0.9, 0, 1), e = U.ease75(p), pk = U.peak75(p);
    ctx.save(); ctx.globalAlpha = out; ctx.translate((1 - e) * -980 - (1 - out) * 300, 0);
    ctx.fillStyle = 'rgba(30,5,60,.82)'; ctx.fillRect(0, 96, G.W, 150);
    ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(G.W, 96); ctx.lineTo(G.W, 103); ctx.lineTo(0, 103); ctx.fill(); ctx.fillRect(0, 239, G.W, 7);
    // raios atras do emblema
    ctx.save(); ctx.translate(130, 171); ctx.rotate(T * 0.6); ctx.fillStyle = 'rgba(255,212,0,.22)'; for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(120, -18); ctx.lineTo(120, 18); ctx.fill(); } ctx.restore();
    ctx.save(); ctx.translate(130, 171); ctx.scale(1 + 0.22 * pk, 1 + 0.22 * pk); ctx.rotate(-0.08 + 0.1 * pk);
    D.outlinedCircle(ctx, 0, 0, 58, '#e8341c', 6); D.outlinedCircle(ctx, 0, 0, 46, '#ff8a00', 3);
    D.text(ctx, 'FASE', 0, -22, { size: 20, color: '#fff', lw: 5, shadow: false }); D.text(ctx, String(L.id), 0, 14, { size: 54, color: '#ffd400', lw: 9, shadow: false }); ctx.restore();
    D.text(ctx, L.name.toUpperCase(), 215, 150, { size: 40, align: 'left', color: '#fff', lw: 9, maxW: 700, scale: 1 }); D.text(ctx, L.subtitle, 217, 196, { size: 22, align: 'left', color: '#ffd400', lw: 5, maxW: 690 });
    if (pk > 0.02) { ctx.globalAlpha = out * pk * 0.25; ctx.fillStyle = '#fff'; ctx.fillRect(-300, 96, G.W + 600, 150); }
    ctx.restore();
  };

  // ---------- dicas do tutorial (adaptam a toque x teclado) ----------
  K.pointer = function (ctx, x, y, ang, t) { const b = Math.sin(t * 8) * 6; ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.translate(b, 0); D.outlinedPoly(ctx, [[0, 0], [-26, -16], [-26, -6], [-48, -6], [-48, 6], [-26, 6], [-26, 16]], '#ffd400', 4); ctx.restore(); };
  K.tutorial = function (ctx, sc) {
    const T = G.Engine.time, tc = G.Engine.isTouch, pl = sc.player;
    let tut = sc._tut; if (!tut || sc.time < tut.last) tut = sc._tut = { x0: pl.x, moved: false, att: false, dodge: 0, dodgeT: 0, spec: 0, specT: 0, last: 0, attT: 0, attDone: false };
    tut.last = sc.time;
    if (Math.abs(pl.x - tut.x0) > 220 || sc.time > 10) tut.moved = true;
    if (sc.stats.kills >= 2) tut.attDone = true;
    let tip = null, ptr = null;
    if (pl.energy >= 100 && tut.spec < 2) { tut.specT += 1 / 60; if (pl.state === 'special' || tut.specT > 7) tut.spec = 2; tip = tc ? 'Barra cheia? Toque ESPECIAL!' : 'Barra cheia? Aperte K: ESPECIAL!'; ptr = tc ? [838, 335, 0] : null; }
    else if (tut.dodge === 0 && sc.enemies.some(e => e.state === 'windup') && sc.time > 8) { tut.dodge = 1; }
    if (!tip && tut.dodge === 1 && tut.dodge < 2) { tut.dodgeT += 1 / 60; if (tut.dodgeT > 3.5) tut.dodge = 2; tip = tc ? 'ESQUIVA te deixa invencível!' : 'L: ESQUIVA te deixa invencível!'; ptr = tc ? [740, 367, 0] : null; }
    if (!tip && !tut.moved) { tip = tc ? 'Arraste o polegar para andar' : 'Use WASD ou as setas para andar'; if (tc) { const k = (T * 0.9) % 1; ctx.save(); ctx.globalAlpha = 0.55; D.outlinedCircle(ctx, 150, 420, 46, 'rgba(255,255,255,.25)', 4); D.outlinedCircle(ctx, 150 + 30 * Math.sin(k * 6.28), 420 + 6 * Math.sin(k * 12.56), 20, '#ffd400', 3); ctx.restore(); } }
    if (!tip && !tut.attDone && (sc.enemies.length || sc.activeWave) && tut.moved) { tip = tc ? 'Toque ATAQUE! Segure para combos' : 'Aperte J para atacar (segure = combo)'; ptr = null; }
    if (!tip) return;
    const a = 0.75 + 0.25 * Math.sin(T * 6);
    ctx.save(); D.panel(ctx, 480 - 270, 80, 540, 46, { r: 14 }); D.text(ctx, tip, 480, 104, { size: 22, color: '#ffd400', lw: 5, shadow: false, maxW: 500, scale: 1 + 0.03 * Math.sin(T * 6), alpha: a }); ctx.restore();
    if (ptr) K.pointer(ctx, ptr[0], ptr[1], 0, T);
  };
})();
