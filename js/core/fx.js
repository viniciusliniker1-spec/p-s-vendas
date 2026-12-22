/* G.FX: particulas (com pool), textos flutuantes, aneis, impactos "POW!". Coordenadas: x do mundo, y = Y DE TELA (ja descontado z). */
(function () {
  const G = window.G = window.G || {};
  const U = G.U;
  const MAX = 500;
  const parts = [], texts = [], rings = [], bursts = [], arcs = [], hits = [], ghosts = [], stamps = [], gpool = [];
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
    /** dano somado por alvo: um numero so, que cresce enquanto o combo continua */
    dmg(t, x, y, n, o = {}) {
      n = Math.round(n); let d = t && t._dn; if (d && d.life > 0.12) { d.sum += n; d.str = String(d.sum); d.life = d.max = 0.75; d.x = x; d.y = Math.min(d.y, y); d.pt = 0; d.size = Math.min(46, 20 + Math.sqrt(d.sum) * 2.3); d.color = o.crit ? o.color : d.color; d.vy = -26; return; }
      d = { x: x + U.rand(-6, 6), y, str: String(n), sum: n, vy: -60, life: 0.75, max: 0.75, color: o.color || '#fff', size: Math.min(46, 18 + Math.sqrt(n) * 2.6), stroke: '#8a0f2a', pop: true, pt: 0 }; texts.push(d); if (t) t._dn = d;
    },
    /** estrela de impacto cartoon + riscos na direcao do golpe */
    hit(x, y, s, dir, color) {
      hits.push({ x, y, s, dir, color: color || '#ffd400', t: 0, dur: 0.17 + s * 0.05, rot: Math.random() * 6 });
      FX.burst(x, y, { n: Math.round(4 + s * 5), colors: ['#fff', color || '#ffd400', '#ff8a00'], speed: 300 + s * 160, angle: dir >= 0 ? 0 : Math.PI, spread: 2.1, life: 0.26, size: 5 + s * 2, shape: 'spark', gravity: 0, drag: 4 });
    },
    arc(x, y, dir, kind, color, s) { arcs.push({ x, y, dir, kind, color, s, t: 0, dur: kind === 'jab' ? 0.14 : 0.21 }); },
    dust(x, y, dir, n) { FX.burst(x, y - 3, { n, colors: ['#ffffff', '#e4d8f4', '#cbb9e6'], speed: 90 + n * 8, angle: dir ? (dir > 0 ? -0.35 : Math.PI + 0.35) : -Math.PI / 2, spread: dir ? 0.9 : 2.9, life: 0.38, size: 8, gravity: -30, drag: 4, grow: 10 }); },
    puff(x, y, s = 1) { FX.burst(x, y, { n: 14, colors: ['#fff', '#e4d8ff', '#ffd400'], speed: 210 * s, life: 0.42, size: 13 * s, gravity: -60, drag: 4 }); FX.burst(x, y, { n: 6, colors: ['#ffd400', '#ff8a00'], speed: 260 * s, life: 0.5, size: 7, gravity: 200, shape: 'star' }); FX.ring(x, y, { r1: 10, r2: 70 * s, color: '#fff', life: 0.26 }); },
    gather(x, y, color) { const a = Math.random() * 6.28, r = 90; if (parts.length < MAX) { const p = pool.pop() || {}; Object.assign(p, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * 300, vy: -Math.sin(a) * 300, g: 0, life: 0.27, max: 0.27, size: 6, color, shape: 'spark', rot: 0, vr: 0, drag: 0, grow: 0 }); parts.push(p); } },
    stamp(x, y, str) { stamps.push({ x, y, str, t: 0 }); },
    /** sombra colorida do heroi (rastro da esquiva e da voadora) */
    ghost(p, color) {
      if (ghosts.length > 5) return; const c = gpool.pop() || document.createElement('canvas'); if (!c.width || c.width !== 240) { c.width = 240; c.height = 220; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 240, 220);
      const kd = p.kd; x.translate(120, 195); x.scale(p.facing * p.sx, p.sy); p.char.draw(x, p, G.Engine.time); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 0.85; x.globalCompositeOperation = 'source-atop'; x.fillStyle = color; x.fillRect(0, 0, 240, 220); x.globalAlpha = 1;
      ghosts.push({ c, x: p.x, y: p.y - p.z, t: 0 });
    },
    /** desenhado ATRAS dos personagens */
    drawBack(ctx) { for (const g of ghosts) { ctx.globalAlpha = 0.5 * (1 - g.t / 0.24); ctx.drawImage(g.c, g.x - 120, g.y - 195); } ctx.globalAlpha = 1; },
    ring(x, y, o = {}) { rings.push({ x, y, r1: o.r1 || 10, r2: o.r2 || 80, life: o.life || 0.4, max: o.life || 0.4, color: o.color || '#fff', lw: o.lw || 6, fill: o.fill || null, flat: !!o.flat }); },
    pow(x, y, word, scale = 1) { if (bursts.length > 1) return; bursts.push({ x, y, word: word || U.pick(WORDS), life: 0.42, max: 0.42, rot: U.rand(-0.4, 0.4), r: 34 * scale }); },
    confetti(x, y, n = 30, o = {}) {
      FX.burst(x, y, { n, colors: ['#ff3b6b', '#ffd400', '#2a9df4', '#2fb344', '#a23ae0', '#ff8a00'], speed: o.speed || 320, spread: o.spread || 6.28, angle: o.angle || 0, up: o.up != null ? o.up : 220, gravity: 520, life: 1.4, size: 6, shape: 'rect' });
    },
    clear() { while (parts.length) pool.push(parts.pop()); texts.length = 0; rings.length = 0; bursts.length = 0; arcs.length = hits.length = ghosts.length = stamps.length = 0; },
    update(dt) {
      for (const [l, d] of [[arcs, 0], [hits, 0], [ghosts, 0.24], [stamps, 1.05]]) for (let i = l.length - 1; i >= 0; i--) { const e = l[i]; e.t += dt; if (e.t >= (d || e.dur)) { if (e.c) gpool.push(e.c); l.splice(i, 1); } }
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
        const p = 1 - r.life / r.max, e = U.easeOutCubic(p), rad = U.lerp(r.r1, r.r2, e);
        ctx.globalAlpha = Math.max(0, 1 - p); ctx.lineWidth = r.lw * (1 - p * 0.7);
        ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, r.flat ? rad * 0.36 : rad, 0, 0, 6.283);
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
      for (const a of arcs) { // riscos do golpe: meia-lua que afina
        const p = a.t / a.dur, e = U.easeOutCubic(p), w = 1 - p; ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.dir * a.s, a.s); ctx.globalAlpha = Math.min(1, w * 1.8);
        const A0 = { jab: [-0.55, 0.45, 62, 13], up: [1.0, -1.25, 74, 24], wide: [-1.9, 1.0, 84, 28], line: [-0.5, 0.5, 78, 22] }[a.kind] || [-0.5, 0.5, 60, 14], s0 = U.lerp(A0[0], A0[1], Math.max(0, e - 0.55) * 1.6), s1 = U.lerp(A0[0], A0[1], Math.min(1, e * 1.15)), r = A0[2] * (0.86 + 0.2 * e), th = A0[3] * w, cc = s1 < s0;
        if (a.kind === 'jab' || a.kind === 'line') { const L = 34 + 62 * e; ctx.fillStyle = a.color; ctx.beginPath(); ctx.moveTo(L - 66 * w, -th * 0.5); ctx.quadraticCurveTo(L, -th, L + 26, 0); ctx.quadraticCurveTo(L, th, L - 66 * w, th * 0.5); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(0, 0, r, s0, s1, cc); ctx.arc(-th * 0.7, 0, Math.max(1, r - th * 0.55), s1, s0, !cc); ctx.closePath(); ctx.fillStyle = a.color; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3 * w; ctx.beginPath(); ctx.arc(0, 0, r, s0, s1, cc); ctx.stroke(); }
        ctx.restore();
      }
      for (const h of hits) {
        const p = h.t / h.dur, k = (0.55 + 0.75 * U.easeOutCubic(Math.min(1, p * 2))) * h.s, w = p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55; ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot);
        G.D.outlinedStar(ctx, 0, 0, 30 * k, 12 * k * w, 8, h.color, 3 * w); G.D.outlinedStar(ctx, 0, 0, 18 * k * w, 7 * k * w, 8, '#fff', 0, 0.3); ctx.restore();
      }
      for (const m of stamps) {
        const p = m.t / 1.05, a = Math.min(1, m.t / 0.1), sc = m.t < 0.1 ? 2.6 - 1.6 * a : 1 + 0.06 * Math.exp(-(m.t - 0.1) * 12); ctx.save(); ctx.translate(m.x, m.y - 30 - 24 * p); ctx.rotate(-0.16); ctx.scale(sc, sc); ctx.globalAlpha = p > 0.75 ? (1 - p) * 4 : a;
        ctx.fillStyle = 'rgba(255,255,255,.92)'; G.D.outlinedRoundRect(ctx, -96, -26, 192, 52, 9, '#fff', 0); ctx.strokeStyle = '#1c9c2e'; ctx.lineWidth = 6; ctx.strokeRect(-88, -19, 176, 38); G.D.text(ctx, m.str, 0, 1, { size: 32, color: '#1c9c2e', lw: 0, shadow: false, maxW: 164 }); ctx.restore();
      }
      for (const b of bursts) {
        const p = 1 - b.life / b.max, s = U.ease75(Math.min(1, p * 1.2)) * (p > 0.8 ? 1 - (p - 0.8) * 5 : 1);
        if (s > 0.02) G.D.comicBurst(ctx, b.x, b.y, b.r * (0.4 + s), b.word, b.rot);
      }
      for (const t of texts) {
        if (t.pt != null) t.pt += 1 / 60; const p = 1 - t.life / t.max, sc = t.pt != null ? 1 + 0.55 * Math.exp(-t.pt * 16) : t.pop ? 1 + 0.5 * U.peak75(Math.min(1, p * 3)) : 1;
        G.D.text(ctx, t.str, t.x, t.y, { size: t.size, color: t.color, stroke: t.stroke, scale: sc, alpha: Math.min(1, t.life / t.max * 2.5) });
      }
    },
  };
})();
