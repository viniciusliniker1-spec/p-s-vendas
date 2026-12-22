/* G.EnemyAnim: animacao procedural SOBRE os sprites originais (client_*, boss_*, villain_silhouette).
 * Cada inimigo/chefe e uma imagem unica; aqui ganha: bob/inclinacao ao andar, respiracao, antecipacao (recuo+agachar+pulso vermelho),
 * impacto a 75% (estica + avanca + rastro), recuperacao com overshoot, recuo de dano + flash branco, pose client_hit.
 * Pernas procedurais so para os chefes (os recortes sao busto, sem pernas = "parte faltante").
 * Texto: use EA.text (anula o espelhamento de facing). Ver docs/MOTION.md. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, S = G.Sprites;
  const cache = {};
  // pernas dos clientes (px do sprite): quadril e divisao. A parte de baixo gira em duas metades = passo de verdade.
  const LEGS = { client_1: { hip: 104, mid: 39 }, client_2: { hip: 127, mid: 43, x0: 14, x1: 70 }, client_3: { hip: 108, mid: 37 }, client_4: { hip: 107, mid: 46 } };
  function split(ctx, src, mm, L, a, lift) {
    const X = -mm.anchorX, Y = -mm.anchorY, hy = Y + L.hip, mx = X + L.mid, x0 = L.x0 != null ? X + L.x0 : X, x1 = L.x1 != null ? X + L.x1 : X + mm.w;
    for (let h = 0; h < 2; h++) { const sg = h ? 1 : -1; ctx.save(); ctx.translate(mx, hy); ctx.rotate(sg * a); ctx.scale(1, 1 - Math.max(0, sg * lift)); ctx.translate(-mx, -hy); ctx.beginPath(); if (h) ctx.rect(mx - 0.6, hy - 5, x1 - mx + 1, mm.h); else ctx.rect(x0, hy - 5, mx - x0 + 0.6, mm.h); ctx.clip(); ctx.drawImage(src, X, Y, mm.w, mm.h); ctx.restore(); }
    ctx.save(); ctx.beginPath(); ctx.rect(X - 2, Y - 2, mm.w + 4, L.hip + 2); if (L.x0 != null) { ctx.rect(X - 2, hy, L.x0 + 2, mm.h); ctx.rect(x1, hy, mm.w, mm.h); } ctx.clip(); ctx.drawImage(src, X, Y, mm.w, mm.h); ctx.restore();
  }
  const EA = G.EnemyAnim = {
    /** variante colorida (tinta translucida so nos pixels do sprite) */
    tinted(key, color, amt) {
      const k = key + '|' + color + '|' + amt; if (cache[k]) return cache[k];
      const im = S.imgs[key]; if (!im) return null;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d');
      x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = amt; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
      return cache[k] = c;
    },
    /** silhueta chapada de uma cor */
    solid(key, color) { return EA.tinted(key, color, 1); },
    /** desenha texto sem espelhar (dentro de frame espelhado por facing/dir) */
    text(ctx, dir, str, x, y, o) { ctx.save(); ctx.translate(x, y); ctx.scale(dir || 1, 1); G.D.text(ctx, str, 0, 0, o); ctx.restore(); },
    /** pose procedural. Devolve objeto reutilizado em e.a._p */
    pose(e, t, o) {
      const a = e.a, P = a._p || (a._p = {}), w = o.weight || 0, st = e.state, seed = a.seed || (a.seed = Math.random() * 10);
      let ox = 0, oy = 0, rot = 0, sx = 1, sy = 1, red = 0, ghost = 0, hurt = false, idle = false;
      const atk = e.atk, tele = o.tele || 1;
      if (st === 'dead' || st === 'air' || st === 'down' || st === 'getup') { hurt = st !== 'getup'; if (st === 'air') { sx = 1.06; sy = 0.96; } }
      else if (st === 'hurt') { hurt = true; const k = U.clamp(e.stateT / 0.3, 0, 1); rot = -0.12 * (1 - k * 0.5); ox = -10 * (1 - k); sy = 1 - 0.06 * (1 - k); sx = 1 + 0.06 * (1 - k); }
      else if (st === 'stun') { rot = Math.sin(t * 14) * 0.09; oy = Math.abs(Math.sin(t * 10)) * -2; sy = 0.97; }
      else if (atk && (st === 'windup' || st === 'attack' || st === 'recover')) {
        const pz = a.pose || {};
        if (atk.t < atk.windup) {
          const an = U.clamp(atk.t / atk.windup, 0, 1), k = an * an, v = pz.w || 'back';
          if (v === 'back') { ox = -(8 + 12 * w) * k * tele; sy = 1 - 0.13 * k * tele; sx = 1 + 0.09 * k; rot = -0.2 * k * (1 - 0.3 * w) * tele; }
          else if (v === 'raise') { oy = -(6 + 6 * w) * k; sy = 1 + 0.08 * k; sx = 1 - 0.05 * k; rot = -0.08 * k; }
          else if (v === 'crouch') { sy = 1 - 0.2 * k; sx = 1 + 0.14 * k; oy = 2 * k; }
          else if (v === 'puff') { sx = sy = 1 + 0.12 * k; oy = -3 * k; }
          else if (v === 'lean') { ox = -14 * k; rot = -0.3 * k; sy = 1 - 0.1 * k; sx = 1.06; }
          red = k * (0.28 + 0.28 * Math.sin(t * 30)); ox += Math.sin(t * 70) * 1.3 * k;
        } else if (atk.t < atk.windup + atk.active) {
          const u = U.clamp((atk.t - atk.windup) / Math.max(0.01, atk.active), 0, 1), v = pz.a || 'lunge';
          ghost = 1;
          if (v === 'lunge') { ox = (18 + 16 * w) * (1 - 0.4 * u); sx = 1.2 - 0.06 * u; sy = 1 / sx; rot = 0.16; }
          else if (v === 'charge') { ox = 12; sx = 1.16; sy = 0.92; rot = 0.3; }
          else if (v === 'slam') { sx = 1.2; sy = 0.82; oy = 4; rot = 0.05; ghost = 0; }
          else if (v === 'up') { sx = 0.9; sy = 1.16; oy = -8; rot = -0.05; ghost = 0; }
          else if (v === 'spin') { rot = t * 22; sx = sy = 0.95; }
          else if (v === 'hold') { ox = 4; sy = 1.04; sx = 0.97; ghost = 0; }
        } else {
          const r = U.clamp((atk.t - atk.windup - atk.active) / Math.max(0.01, atk.recover), 0, 1), dec = 1 - r;
          ox = 14 * dec * dec; sx = 1 + 0.1 * dec * Math.cos(r * 9); sy = 1 / sx; rot = 0.07 * dec;
          if (a.vulnNow) { rot = Math.sin(t * 9) * 0.05; sy = 0.96 + Math.sin(t * 9) * 0.015; oy = 0; }
        }
      } else if (st === 'walk') {
        const c = Math.sin(e.walkT * 2), ab = Math.abs(c), fw = ((e.vx || 0) * e.facing) / Math.max(40, e.speed || 80);
        oy = -ab * (7 - 4.5 * w); sy = 1 + (ab - 0.5) * 0.08 * (1 - 0.4 * w); sx = 1 / sy;
        rot = c * (0.07 - 0.035 * w) + U.clamp(fw, -1, 1) * (0.06 + 0.04 * Math.min(1, (e.speed || 80) / 110));
        if (o.weight > 0.5) { const si = Math.floor(e.walkT * 2 / Math.PI); if (a.stepI !== si) { a.stepI = si; if (e.z <= 0 && G.FX && Math.abs(c) < 0.3) G.FX.burst(e.x - e.facing * 8, e.y - 2, { n: 3, colors: ['#e8dcc8'], speed: 60, life: 0.3, size: 4, gravity: -20, shape: 'circle' }); } }
      } else {
        const br = Math.sin(t * (2.6 - 1.1 * w) + seed);
        sy = 1 + br * (0.014 + 0.01 * w); sx = 1 - br * 0.009; oy = br * -0.8;
        if (e.status && e.status.sleepy > 0) { rot = 0.14; sy *= 0.96; }
        else { rot = Math.sin(t * 1.2 + seed) * (0.012 + 0.012 * w); const cyc = (t + seed) % (o.tauntEvery || 5.5); if (cyc < 0.55) { const p = cyc / 0.55, pk = U.peak75(p); oy -= pk * (6 + 6 * w); sy += pk * 0.05 - (cyc < 0.15 ? 0.05 : 0); } }
        idle = true;
      }
      P.ox = ox; P.oy = oy; P.rot = rot; P.sx = sx; P.sy = sy; P.red = red; P.ghost = ghost; P.hurt = hurt;
      if (o.idleFn && (idle || st === 'walk')) o.idleFn(P, t, e, idle);
      return P;
    },
    /** desenha o sprite com pose. o: {key,hitKey,hitFlip,h,weight,tint:[cor,amt],glow:[cor,amt],legs:{len,color,shoe,w},drawProps(ctx),alpha,tele,idleFn} */
    sprite(ctx, e, t, o) {
      if ('filter' in ctx) ctx.filter = 'none';
      const P = EA.pose(e, t, o), m = G.SPRITE_MANIFEST[o.key], im = S.imgs[o.key];
      const legLen = o.legs ? o.legs.len : 0;
      ctx.save();
      if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.translate(P.ox, P.oy);
      const piv = -o.h * 0.3 - legLen * 0.5; ctx.translate(0, piv); ctx.rotate(P.rot); ctx.translate(0, -piv); ctx.scale(P.sx, P.sy);
      const useHit = P.hurt && o.hitKey && S.imgs[o.hitKey];
      const key = useHit ? o.hitKey : o.key, mm = G.SPRITE_MANIFEST[key], img = S.imgs[key];
      if (!img) { // sprite nao carregou: placeholder simples (nunca deve ocorrer em jogo)
        G.D.outlinedRoundRect(ctx, -24, -o.h, 48, o.h, 12, '#c9a', 4);
      } else {
        const sc = useHit ? (o.h * (o.hitScale || 1)) / mm.h : o.h / mm.h, flip = useHit && o.hitFlip ? -1 : 1;
        const dx = 0, by = -legLen + (legLen ? 7 : 0);
        const put = (src, alpha, ex, ey, k) => {
          ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(ex, by + ey); ctx.scale(sc * flip * (k || 1), sc * (k || 1));
          if (LG && LA) split(ctx, src, mm, LG, LA, LF); else ctx.drawImage(src, -mm.anchorX, -mm.anchorY, mm.w, mm.h); ctx.restore();
        };
        const LG = !useHit && !legLen ? LEGS[key] : null; let LA = 0, LF = 0; if (LG) { if (e.state === 'walk') { LA = Math.sin(e.walkT * 2) * 0.34; LF = Math.cos(e.walkT * 2) * 0.2; } else if (e.state === 'attack') LA = -0.42; else if (e.state === 'windup') LA = -0.2; else if (e.state === 'recover') LA = -0.16; else if (e.state === 'air' || e.state === 'dead') LA = -0.3 + Math.sin(t * 26) * 0.45; else if (e.state === 'hurt') LA = -0.3; else if (e.state === 'down') LA = -0.25; else if (e.state === 'stun') LA = -0.14 + Math.sin(t * 9) * 0.06; }
        if (o.glow && !useHit && legLen) { // chefes: aura no chao (a silhueta ampliada atras parecia uma copia duplicada do chefe)
          const pul = 0.75 + 0.25 * Math.sin(t * 6); ctx.save(); ctx.globalAlpha *= o.glow[1] * pul * 1.4; ctx.fillStyle = o.glow[0]; ctx.beginPath(); ctx.ellipse(0, -4, o.h * 0.42, o.h * 0.1, 0, 0, 6.283); ctx.fill(); ctx.restore();
        } else if (o.glow && !useHit) { const g = EA.solid(key, o.glow[0]); if (g) { const pul = 0.75 + 0.25 * Math.sin(t * 6); put(g, o.glow[1] * pul, 0, -o.h * 0.04, 1.12); } }
        if (P.ghost && !useHit && !legLen) { const base = o.tint ? EA.tinted(key, o.tint[0], o.tint[1]) : img; for (let i = 3; i >= 1; i--) put(base, 0.13 * (4 - i), -i * 14, 0, 1); }
        if (legLen && o.legs.draw) o.legs.draw(ctx, e, t, P);
        const main = o.tint && !useHit ? EA.tinted(key, o.tint[0], o.tint[1]) : img;
        put(main, 1, dx, 0, 1);
        if (P.red > 0.02 && !useHit) { const r = EA.solid(key, '#ff1a1a'); if (r) put(r, Math.min(0.6, P.red), 0, 0, 1); }
        if (e.hitFlash > 0.03) { const w = EA.solid(key, '#ffffff'); if (w) put(w, Math.min(0.9, e.hitFlash * 9), 0, 0, 1); }
        if (e.a.vulnNow) { const w = EA.solid(key, '#ffe14a'); if (w) put(w, 0.14 + 0.1 * Math.sin(t * 12), 0, 0, 1); }
      }
      if (o.drawProps) { ctx.save(); o.drawProps(ctx, P, useHit); ctx.restore(); }
      ctx.restore();
      return P;
    },
    /** zona de perigo no chao (telegraph) em coordenadas locais (frame espelhado, +x = frente) */
    zone(ctx, e, ox, rx, ry, col) {
      if (!e.atk || e.atk.t >= e.atk.windup + e.atk.active) return;
      const k = U.clamp(e.atk.t / e.atk.windup, 0, 1), a = 0.18 + 0.3 * k * (0.6 + 0.4 * Math.sin(G.Engine.time * 26));
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col || '#ff2a2a'; ctx.beginPath(); ctx.ellipse(ox, -2, rx * (0.6 + 0.4 * k), ry * (0.6 + 0.4 * k), 0, 0, 6.283); ctx.fill();
      ctx.globalAlpha = Math.min(1, a * 2.2); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
    },
  };
})();

(function () {
  const G = window.G, EA = G.EnemyAnim;
  /** balao de fala (nao espelhado). dir = facing/dir do frame atual */
  EA.bubble = function (ctx, dir, x, y, str, o = {}) {
    const D = G.D, size = o.size || 13, w = o.w || Math.max(46, str.length * size * 0.62 + 18), h = o.h || size + 16, k = o.k != null ? o.k : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale((dir || 1) * k, k);
    D.outlinedRoundRect(ctx, -w / 2, -h / 2, w, h, 10, o.fill || '#fff', 3);
    D.outlinedPoly(ctx, [[-6, h / 2 - 2], [4, h / 2 - 2], [-2, h / 2 + 9]], o.fill || '#fff', 3);
    ctx.fillStyle = o.fill || '#fff'; ctx.fillRect(-5, h / 2 - 4, 8, 4);
    D.text(ctx, str, 0, 1, { size, color: o.color || '#c01010', lw: 0, shadow: false, maxW: w - 8 });
    ctx.restore();
  };
})();
