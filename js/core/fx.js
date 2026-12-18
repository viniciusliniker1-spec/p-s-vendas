/* G.FX: particulas (com pool), textos flutuantes, aneis, impactos "POW!". Coordenadas: x do mundo, y = Y DE TELA (ja descontado z). */
(function () {
  const G = window.G = window.G || {};
  const U = G.U;
  const MAX = 500;
  const parts = [], texts = [], rings = [], bursts = [];
  const pool = [];
  const WORDS = ['POW!', 'BAM!', 'ZAP!', 'BOOM!', 'PÁ!', 'CRASH!', 'WHAM!'];
  const FX = G.FX = {
    /** burst(x,y,{n,colors,speed,spread,angle,life,size,gravity,shape:'circle'|'star'|'rect'|'spark',drag}) */
    burst(x, y, o = {}) {
      const n = o.n || 10, cols = o.colors || [o.color || '#ffd400'];
      for (let i = 0; i < n && parts.length < MAX; i++) {
        const ang = (o.angle != null ? o.angle : 0) + (o.spread != null ? (Math.random() - 0.5) * o.spread : Math.random() * Math.PI * 2);
        const sp = (o.speed || 200) * (0.4 + Math.random() * 0.8);
        const p = pool.pop() || {};
        p.x = x; p.y = y; p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp - (o.up || 0);
        p.g = o.gravity != null ? o.gravity : 500; p.life = p.max = (o.life || 0.5) * (0.7 + Math.random() * 0.6);
        p.size = (o.size || 6) * (0.6 + Math.random() * 0.8); p.color = cols[(Math.random() * cols.length) | 0];
        p.shape = o.shape || 'circle'; p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 10; p.drag = o.drag || 0;
        p.grow = o.grow || 0;
        parts.push(p);
      }
    },
    text(x, y, str, o = {}) {
      texts.push({ x, y, str, vy: o.vy != null ? o.vy : -60, life: o.life || 0.9, max: o.life || 0.9, color: o.color || '#fff', size: o.size || 22, stroke: o.stroke || '#2a0a4a', pop: o.pop !== false });
    },
    dmg(x, y, n, o = {}) { FX.text(x + U.rand(-8, 8), y, String(Math.round(n)), { color: o.color || '#fff', size: o.size || (14 + Math.min(14, n * 0.5)), life: 0.7, vy: -90, stroke: o.stroke || '#b31212' }); },
    ring(x, y, o = {}) { rings.push({ x, y, r1: o.r1 || 10, r2: o.r2 || 80, life: o.life || 0.4, max: o.life || 0.4, color: o.color || '#fff', lw: o.lw || 6, fill: o.fill || null }); },
    pow(x, y, word, scale = 1) { bursts.push({ x, y, word: word || U.pick(WORDS), life: 0.42, max: 0.42, rot: U.rand(-0.4, 0.4), r: 34 * scale }); },
    confetti(x, y, n = 30, o = {}) {
      FX.burst(x, y, { n, colors: ['#ff3b6b', '#ffd400', '#2a9df4', '#2fb344', '#a23ae0', '#ff8a00'], speed: o.speed || 320, spread: o.spread || 6.28, angle: o.angle || 0, up: o.up != null ? o.up : 220, gravity: 520, life: 1.4, size: 6, shape: 'rect' });
    },
    clear() { while (parts.length) pool.push(parts.pop()); texts.length = 0; rings.length = 0; bursts.length = 0; },
    update(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.life -= dt;
        if (p.life <= 0) { pool.push(p); parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
        if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.grow) p.size += p.grow * dt;
      }
      for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.life -= dt; t.y += t.vy * dt; t.vy *= 0.94; if (t.life <= 0) texts.splice(i, 1); }
      for (let i = rings.length - 1; i >= 0; i--) { rings[i].life -= dt; if (rings[i].life <= 0) rings.splice(i, 1); }
      for (let i = bursts.length - 1; i >= 0; i--) { bursts[i].life -= dt; if (bursts[i].life <= 0) bursts.splice(i, 1); }
    },
    draw(ctx) {
      for (const r of rings) {
        const p = 1 - r.life / r.max, e = U.ease75(p), rad = U.lerp(r.r1, r.r2, e);
        ctx.globalAlpha = Math.max(0, 1 - p); ctx.lineWidth = r.lw * (1 - p * 0.7);
        ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, 6.283);
        if (r.fill) { ctx.fillStyle = r.fill; ctx.fill(); }
        ctx.strokeStyle = r.color; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const p of parts) {
        const a = Math.min(1, p.life / p.max * 2);
        ctx.globalAlpha = a; ctx.fillStyle = p.color;
        if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill(); }
        else if (p.shape === 'rect') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); ctx.restore(); }
        else if (p.shape === 'spark') { ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, p.size / 2); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke(); }
        else if (p.shape === 'star') { G.D.outlinedStar(ctx, p.x, p.y, p.size, p.size * 0.45, 5, p.color, 2, p.rot); }
      }
      ctx.globalAlpha = 1;
      for (const b of bursts) {
        const p = 1 - b.life / b.max, s = U.ease75(Math.min(1, p * 1.2)) * (p > 0.8 ? 1 - (p - 0.8) * 5 : 1);
        if (s > 0.02) G.D.comicBurst(ctx, b.x, b.y, b.r * (0.4 + s), b.word, b.rot);
      }
      for (const t of texts) {
        const p = 1 - t.life / t.max, sc = t.pop ? 1 + 0.5 * U.peak75(Math.min(1, p * 3)) : 1;
        G.D.text(ctx, t.str, t.x, t.y, { size: t.size, color: t.color, stroke: t.stroke, scale: sc, alpha: Math.min(1, t.life / t.max * 2.5) });
      }
    },
  };
})();
