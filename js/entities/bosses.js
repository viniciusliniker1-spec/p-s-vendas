/* G.BossTypes: 10 chefes. ARTE = sprites originais (boss_walter/pcp/exped/comercial, villain_silhouette) animados por G.EnemyAnim.
 * Os recortes dos chefes sao busto (sem pernas): pernas/sapatos procedurais = "parte faltante". Efeitos/projeteis/objetos = procedural.
 * Estrutura: tabela de golpes por grupo; executor unico (run) com windup -> impacto (75%) -> recuperacao, janelas de vulnerabilidade
 * apos golpes grandes, fase 2 a 50% (mais rapido + golpe novo). misto = 2 corpos em revezamento (1 Boss + 1 "parceiro" que repassa dano a mesma barra).
 * final = 3 etapas via onZeroHp (silhueta -> revelacao -> desespero). Textos de intro/derrota/revelacao vem de G.Story / G.FINAL_BOSS_REVEAL. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, AI = G.AI, EA = G.EnemyAnim, FX = G.FX, A = G.Anim;
  G.BossTypes = {};
  const C = () => G.Combat, sc = () => G.Combat.scene, SPR = () => G.SPRITE_MANIFEST;
  const REV = () => G.FINAL_BOSS_REVEAL || { name: 'O GERENTE DO CAOS', title: 'Dono do Protocolo Infinito', quote: 'Seu chamado é muito importante para nós...', line: 'Seu chamado é muito importante para nós', revealLines: ['Surpresa! Sou eu, o Gerente do Caos!'], stageLines: [], defeatLine: 'Chamado... encerrado?' };
  const rnd = U.rand;

  // ======================= helpers de controllers/efeitos =======================
  const add = c => { sc().addController(c); return c; };
  /** zona de aviso no chao (elipse ou retangulo), pisca acelerando */
  function zone(o) {
    return add({ t: 0, done: false, update(dt) { this.t += dt; if (this.t >= o.dur) this.done = true; if (o.follow) { o.x = o.follow.x; o.y = o.follow.y; } },
      draw(ctx, t) {
        const k = U.clamp(this.t / o.dur, 0, 1), bl = 0.55 + 0.45 * Math.sin(this.t * (12 + 20 * k)); ctx.save(); ctx.fillStyle = o.color || '#ff2a2a'; ctx.globalAlpha = (0.1 + 0.24 * k) * bl;
        if (o.kind === 'rect') { ctx.fillRect(o.x, o.y - o.h / 2, o.w, o.h); ctx.globalAlpha = 0.5 + 0.4 * k; ctx.strokeStyle = o.stroke || '#fff'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -this.t * 90; ctx.strokeRect(o.x, o.y - o.h / 2, o.w, o.h); }
        else { const r = o.rx * (0.7 + 0.3 * k); ctx.beginPath(); ctx.ellipse(o.x, o.y, r, r * (o.ry / o.rx), 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = 0.5 + 0.4 * k; ctx.strokeStyle = o.stroke || '#fff'; ctx.lineWidth = 3; ctx.stroke(); }
        ctx.restore();
      } });
  }
  /** objeto arremessado/caindo com marcador de pouso. o:{x0,y0,z0,x,y,T,arc,r,dmg,draw(ctx,k,t),onLand,spin} */
  function lob(b, s, o) {
    const c = { t: 0, done: false, update(dt) { this.t += dt; if (this.t >= o.T) { this.done = true; land(b, s, o); } },
      draw(ctx, t) {
        const k = U.clamp(this.t / o.T, 0, 1), x = U.lerp(o.x0, o.x, k), y = U.lerp(o.y0, o.y, k), z = U.lerp(o.z0, 0, k) + (o.arc || 0) * 4 * k * (1 - k);
        const bl = 0.5 + 0.5 * Math.sin(this.t * (14 + 16 * k)); ctx.save(); ctx.fillStyle = o.color || '#ff2a2a'; ctx.globalAlpha = (0.15 + 0.3 * k) * (0.6 + 0.4 * bl); ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * (0.6 + 0.4 * k), o.r * 0.45 * (0.6 + 0.4 * k), 0, 0, 6.283); ctx.fill();
        ctx.globalAlpha = 0.8; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.globalAlpha = 0.3 * (1 - k); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, 14 + z * 0.02, 5, 0, 0, 6.283); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(x, y - z); if (o.spin) ctx.rotate(this.t * o.spin); o.draw(ctx, k, t); ctx.restore();
      } };
    return add(c);
  }
  function land(b, s, o) {
    const p = s.player; FX.ring(o.x, o.y - 6, { r1: 8, r2: o.r * 1.2, color: o.ringColor || '#fff', lw: 6, life: 0.3 }); FX.burst(o.x, o.y - 10, { n: 10, colors: o.burst || ['#fff', '#ffd400'], speed: 220, life: 0.45, size: 6, gravity: 500, up: 100 });
    G.Audio.sfx('boom'); G.Camera.shake(4, 0.2);
    if (p && p.hp > 0 && p.z < 50) { const dx = Math.abs(p.x - o.x), dy = Math.abs(p.y - o.y); if (dx < o.r + 12 && dy < o.r * 0.5 + 18) C().hit(p, { damage: o.dmg, source: b, dir: p.x >= o.x ? 1 : -1, knockback: 260, kz: 180, type: 'enemy', pow: true }); }
    if (o.onLand) o.onLand(o.x, o.y);
  }
  /** onda de choque no chao (anel): pule para desviar */
  function shock(b, s, o) {
    return add({ r: 10, done: false, hit: false, update(dt) {
      this.r += o.speed * dt; const p = s.player;
      if (!this.hit && p && p.hp > 0 && p.z < 40) { const ex = p.x - o.x, ey = (p.y - o.y) / 0.42, d = Math.hypot(ex, ey); if (Math.abs(d - this.r) < o.thick) { this.hit = C().hit(p, { damage: o.dmg, source: b, dir: ex >= 0 ? 1 : -1, knockback: 300, kz: 150, type: 'enemy', pow: true }); if (this.hit && o.stun) lockPlayer(p, o.stun, 'ATORDOADO!'); } }
      if (this.r > o.R) this.done = true;
    }, draw(ctx) { const a = U.clamp(1 - this.r / o.R, 0, 1); ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * a; ctx.lineWidth = 12 * (0.5 + a); ctx.strokeStyle = o.color || '#ffd400'; ctx.beginPath(); ctx.ellipse(o.x, o.y, this.r, this.r * 0.42, 0, 0, 6.283); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore(); } });
  }
  /** trava o jogador por dur s (escapa socando botoes) */
  function lockPlayer(p, dur, label) {
    if (p.inputLocked || p.hp <= 0) return; const I = G.Input; p.inputLocked = true;
    add({ t: 0, mash: 0, done: false, update(dt) { this.t += dt; if (I.pressed('attack') || I.pressed('jump') || I.pressed('dodge')) this.mash++; if (this.t > dur || this.mash >= 4 || p.hp <= 0) { p.inputLocked = false; this.done = true; } },
      draw(ctx, t) { if (!this.done) D.text(ctx, label + ' APERTE!', p.x, p.y - p.z - 175 + Math.sin(t * 20) * 2, { size: 17, color: '#ffd400', stroke: '#7a1010', lw: 5 }); } });
  }
  /** raio horizontal na faixa y */
  function beam(b, s, o) {
    return add({ t: 0, done: false, hit: false, update(dt) {
      this.t += dt; const p = s.player;
      if (this.t > o.delay && !this.hit && p && p.hp > 0 && p.z < 70 && Math.abs(p.y - o.y) < o.w + 8 && (p.x - o.x) * o.dir > -20) this.hit = C().hit(p, { damage: o.dmg, source: b, dir: o.dir, knockback: 240, type: 'enemy', pow: true });
      if (this.t > o.delay + o.dur) this.done = true;
    }, draw(ctx) {
      const live = this.t > o.delay, k = live ? U.clamp(1 - (this.t - o.delay) / o.dur, 0, 1) : 0, x2 = o.x + o.dir * 1100;
      ctx.save(); const h = live ? o.w * (0.7 + 0.3 * Math.sin(this.t * 60)) * (0.4 + 0.6 * Math.min(1, k * 3)) : 3;
      ctx.fillStyle = live ? '#ff1a3a' : 'rgba(255,40,70,.6)'; ctx.fillRect(Math.min(o.x, x2), o.y - h - 40, Math.abs(x2 - o.x), h * 2); if (live) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.min(o.x, x2), o.y - h * 0.4 - 40, Math.abs(x2 - o.x), h * 0.8); }
      ctx.restore();
    } });
  }
  function proj(b, o) { return C().shoot(Object.assign({ x: b.x, y: b.y, z: 60, vx: 0, vy: 0, owner: 'enemy', w: 30, depth: 22, zTol: 70, damage: b.damage, source: b, life: 4, knockback: 180, type: 'enemy', dir: 1 }, o)); }
  const gx = (s, side) => side > 0 ? s.camX + G.W - 40 : s.camX + 40;
  const lanes = n => { const bd = sc().bounds, out = []; for (let i = 0; i < n; i++) out.push(U.lerp(bd.minY + 8, bd.maxY - 4, (i + 0.5) / n)); return out; };
  const lbl = (b, str, col) => FX.text(b.x, b.y - b.height - 8, str, { color: col || '#ffd400', size: 20, life: 0.9, vy: -40 });
  const puff = (x, y, col) => { FX.burst(x, y, { n: 10, colors: col || ['#fff', '#d9c8ff'], speed: 160, life: 0.4, size: 9, gravity: -40 }); FX.ring(x, y, { r1: 8, r2: 55, color: '#fff', life: 0.28, lw: 5 }); };
  const meleeB = (b, s, o) => AI.meleeHit(b, s, Object.assign({ rx: 70, ox: 55, ry: 34 }, o));

  // ---- desenhos procedurais de objetos (nao espelhados: projeteis usam dir:1) ----
  const paper = (ctx, w, h, label, col, fs) => { D.outlinedRoundRect(ctx, -w / 2, -h / 2, w, h, 4, col || '#fff', 3); ctx.strokeStyle = '#8a8aa0'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2 + 10 + i * 7); ctx.lineTo(w / 2 - 6, -h / 2 + 10 + i * 7); ctx.stroke(); } if (label) D.text(ctx, label, 0, -h / 2 + 5, { size: fs || 9, color: '#222', lw: 0, shadow: false }); };
  const box = (ctx, s) => { D.outlinedRect(ctx, -s, -s, s * 2, s * 2, '#d9a35a', 3.5); ctx.fillStyle = '#f2d9a0'; ctx.fillRect(-s * 0.18, -s, s * 0.36, s * 2); ctx.strokeStyle = D.INK; ctx.lineWidth = 2; ctx.strokeRect(-s * 0.18, -s, s * 0.36, s * 2); };
  const cup = ctx => { D.outlinedPoly(ctx, [[-11, -14], [11, -14], [8, 12], [-8, 12]], '#fff', 3); ctx.fillStyle = '#7a4a22'; ctx.fillRect(-9, -11, 18, 5); D.outlinedPoly(ctx, [[-11, -2], [11, -2], [10, 4], [-10, 4]], '#c9602a', 2); ctx.strokeStyle = D.INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(13, -2, 6, -1.4, 1.4); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3, -18); ctx.quadraticCurveTo(-8, -26, -2, -32); ctx.stroke(); };
  const ticket = (ctx, w, h, txt) => { D.outlinedRoundRect(ctx, -w / 2, -h / 2, w, h, 4, '#fff6c8', 3); ctx.fillStyle = '#ff3b3b'; ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, 7); D.text(ctx, txt || 'PROTOCOLO', 0, 3, { size: 8, color: '#222', lw: 0, shadow: false }); D.text(ctx, '#' + ((w * 977) | 0), 0, h / 2 - 7, { size: 8, color: '#a00', lw: 0, shadow: false }); };
  const forklift = (ctx, dir, t) => {
    ctx.save(); ctx.scale(dir, 1); D.outlinedRect(ctx, -52, -44, 78, 34, '#ffc400', 4); D.outlinedRect(ctx, -22, -76, 44, 32, '#ffc400', 4); ctx.fillStyle = 'rgba(160,220,255,.8)'; ctx.fillRect(-16, -70, 32, 20);
    D.outlinedRect(ctx, 24, -86, 7, 78, '#555', 3); D.outlinedPoly(ctx, [[31, -18], [82, -14], [82, -8], [31, -8]], '#999', 3); for (const x of [-34, 12]) { D.outlinedCircle(ctx, x, -10, 14, '#222', 3); D.outlinedCircle(ctx, x, -10, 5, '#aaa', 2); }
    ctx.fillStyle = '#111'; for (let i = 0; i < 4; i++) ctx.fillRect(-50 + i * 18, -44, 9, 6); D.outlinedCircle(ctx, -6, -86, 6, ['#ff3b3b', '#ffd400'][Math.floor(t * 10) % 2], 2); ctx.restore();
  };
  const pallet = ctx => { D.outlinedRect(ctx, -34, -24, 68, 10, '#b97a3a', 3); D.outlinedRect(ctx, -34, -6, 68, 10, '#b97a3a', 3); for (const x of [-30, -6, 20]) D.outlinedRect(ctx, x, -14, 14, 10, '#9a5e24', 2.5); box(ctx, 14); };
  const noteG = (ctx, col) => { ctx.fillStyle = col; D.outlinedCircle(ctx, 0, 6, 7, col, 3); ctx.strokeStyle = D.INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(6, -22); ctx.lineTo(16, -16); ctx.stroke(); };

  // ======================= sprites / pernas / props =======================
  const GR = {
    walter: { key: 'boss_walter', h: 156, legs: { pants: '#1b1b26', shoe: '#0c0c10' }, eye: [-8, -116] },
    pcp: { key: 'boss_pcp', h: 156, legs: { pants: '#2c3a60', shoe: '#5a3a22' } },
    exped: { key: 'boss_exped', h: 156, legs: { pants: '#2a3a5a', shoe: '#c88a2a' } },
    comercial: { key: 'boss_comercial', h: 158, legs: { pants: '#1f2a66', shoe: '#14141a' } },
  };
  const LEG = 46;
  function legsDraw(c, hMul) {
    return (ctx, e, t, P) => {
      const mv = e.state === 'walk' || e.introT > 0, s = mv ? Math.sin(e.walkT * 2) : 0, L = LEG * hMul;
      for (const sd of [-1, 1]) {
        const ph = s * sd, fx = sd * 16 + ph * 15, lift = mv ? Math.max(0, -Math.cos(e.walkT * 2) * sd) * 8 : 0;
        D.limb(ctx, sd * 13, -L + 10, fx, -9 - lift, 19, c.pants, 3.5); D.outlinedEllipse(ctx, fx + 6, -6 - lift, 17, 9, c.shoe, 3.5);
      }
    };
  }
  /** posicao local a partir de px do sprite */
  function lp(key, h, legLen, px, py) { const m = SPR()[key], k = h / m.h; return [(px - m.anchorX) * k, -legLen + 7 + (py - m.anchorY) * k]; }
  const T = (ctx, b, str, x, y, o) => EA.text(ctx, b.facing, str, x, y, o);

  function propsFor(b, g, o) {
    return (ctx, P) => {
      const t = G.Engine.time, a = b.a, at = b.atk, mv = a.move, id = mv && mv.id, h = o.h, ant = at && b.state === 'windup' ? U.clamp(at.t / at.windup, 0, 1) : 0;
      if (a.vulnNow) { T(ctx, b, 'ATACA!', 0, -b.height - 12 + Math.sin(t * 10) * 3, { size: 22, color: '#ffe14a', stroke: '#7a1010', lw: 6 }); D.outlinedStar(ctx, 0, -b.height - 46, 12, 6, 5, '#ffe14a', 3, t * 3); }
      if (g === 'walter' && (id === 'charge' || id === 'dbl') && ant > 0.3) { const [x, y] = lp(o.key, h, LEG * (o.hm || 1), 45, 54); ctx.save(); ctx.globalAlpha = ant; D.outlinedStar(ctx, x, y, 12 + 8 * ant, 3, 4, '#fff', 2, t * 2); ctx.restore(); }
      if (g === 'exped' && (id === 'box' || id === 'cargo') && b.state !== 'recover') { const k = b.state === 'windup' ? U.ease75(ant) : 1; ctx.save(); ctx.translate(14, U.lerp(-60, -b.height - 22, k)); box(ctx, 21); ctx.restore(); }
      if (g === 'exped' && id === 'tape' && b.state !== 'recover') { ctx.save(); ctx.translate(46, -86); D.outlinedRect(ctx, -12, -8, 30, 14, '#ff8a00', 3); D.outlinedRect(ctx, 12, -4, 14, 8, '#ddd', 2); ctx.restore(); }
      if (g === 'walter' && id === 'coffee' && b.state !== 'recover') { ctx.save(); ctx.translate(40, U.lerp(-60, -b.height + 4, U.ease75(ant))); cup(ctx); ctx.restore(); }
      if (g === 'comercial' && (id === 'contract' || id === 'burst') && b.state !== 'recover') { ctx.save(); ctx.translate(42, -b.height * 0.6 - ant * 20); ctx.rotate(-0.2 + Math.sin(t * 9) * 0.05); ctx.scale(1 + 0.3 * ant, 1 + 0.3 * ant); paper(ctx, 34, 42, 'CONTRATO', '#fff', 7); ctx.restore(); }
      if (g === 'pcp' && (id === 'gantt' || id === 'deadline') && ant > 0.2) { ctx.save(); ctx.translate(-34, -b.height * 0.55); ctx.globalAlpha = Math.min(1, ant * 1.5); for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ff5a5a', '#5ad0ff', '#7dff9a'][i]; ctx.fillRect(-12 + i * 6, -14 + i * 9, 20 + ant * 16, 6); } ctx.restore(); }
    };
  }
  function bossOpts(b, g) {
    const c = GR[g], v = b.type.variant || {}, hm = v.h || 1, o = { key: c.key, h: c.h * hm, weight: 0.8, tele: 1.35, tauntEvery: 4.2, hm, tint: v.tint, glow: v.glow };
    o.legs = { len: LEG * hm, draw: legsDraw(c.legs, hm) }; o.drawProps = propsFor(b, g, o); return o;
  }
  function drawBoss(ctx, b, t) {
    const g = b.a.group || (b.type.group === 'misto' ? 'walter' : b.type.group);
    if (g === 'final') return drawFinal(ctx, b, t);
    if (!b.a._o || b.a._og !== g) { b.a._o = bossOpts(b, g); b.a._og = g; }
    const o = b.a._o; o.alpha = b.a.swapT > 0 ? 0.5 + 0.5 * Math.sin(t * 50) : (b.a.alpha != null && b.a.alpha < 1 ? b.a.alpha : null); if (b.a.glowCol) o.glow = [b.a.glowCol, 0.5]; else if (b.type.variant) o.glow = b.type.variant.glow;
    if (b.state === 'windup' && b.a.move && b.a.move.zoneR) EA.zone(ctx, b, b.a.move.zoneR[0], b.a.move.zoneR[1], b.a.move.zoneR[2], b.a.move.zoneR[3]);
    EA.sprite(ctx, b, t, o);
  }

  // ======================= executor de golpes =======================
  const spMul = b => (b.phase > 0 ? 0.8 : 1) * (b.type.rank != null ? 1 - b.type.rank * 0.03 : 1);
  function pickMove(b, s, p, noReach) {
    const a = b.a, tbl = a.table(b), dx = Math.abs(p.x - b.x), dy = Math.abs(p.y - b.y), cand = []; let tot = 0;
    for (const m of tbl) {
      if ((m.minPhase || 0) > b.phase) continue; if (m.adv && !a.adv) continue; if (m.stage != null && m.stage !== a.stage) continue; if (noReach && m.reach) continue;
      if (m.cond && !m.cond(b, s, p, dx, dy)) continue; const w = m.w * (m.id === a.lastId ? 0.25 : 1); cand.push([m, w]); tot += w;
    }
    if (!cand.length) return tbl[0]; let r = Math.random() * tot; for (const [m, w] of cand) { r -= w; if (r <= 0) return m; } return cand[0][0];
  }
  function startMove(b, s, p, m) {
    const a = b.a, sp = spMul(b); a.move = m; a.lastId = m.id; a.next = null; a.chase = 0;
    AI.start(b, m.id, Math.max(0.42, m.wind * sp), m.act, m.rec * (m.big ? 1 : (0.85 + 0.15 * sp))); a.pose = m.pose || null;
    if (p) AI.face(b, p); if (m.name) lbl(b, m.name);
    if (m.begin) m.begin(b, s, p, b.atk.windup);
  }
  function endMove(b, s, p) {
    const a = b.a, m = a.move; a.move = null; a.alpha = 1; a.vulnNow = false; b.superArmor = true; a.pose = null; b.vx = b.vy = 0;
    const nx = m && m.end ? m.end(b, s, p) : null;
    if (nx) { const m2 = a.table(b).find(q => q.id === nx); if (m2 && p) { startMove(b, s, p, m2); return; } }
    b.cd.attack = (b.phase > 0 ? rnd(0.5, 0.85) : rnd(0.95, 1.4)) * (1 - (b.type.rank || 0) * 0.04);
  }
  function run(b, s, dt) {
    const a = b.a, p = AI.player(s), I = a.table;
    if (!a.ready) { a.ready = true; if (b.type.setup) b.type.setup(b, s); }
    if (!a.init) { a.init = true; a.seed = Math.random() * 10; A.punch(b, 0.3); FX.ring(b.x, b.y - 4, { r1: 10, r2: 150, color: '#ffd400', lw: 8, life: 0.4 }); G.Camera.shake(6, 0.3); G.Audio.sfx('boom'); if (b.type.onReady) b.type.onReady(b, s); }
    if (a.armorT > 0) a.armorT -= dt; if (a.swapT > 0) a.swapT -= dt;
    if (b.type.pre && b.type.pre(b, s, dt, p)) return;
    if (!b.atk && a.move) endMove(b, s, p);
    if (b.atk) {
      const m = a.move; if (!m) { AI.tick(b, dt); return; } const ph = AI.tick(b, dt);
      if (p && ph === 'windup' && b.atk && b.atk.t < b.atk.windup * 0.55 && !m.noFace) AI.face(b, p);
      if (ph === 'windup' && m.windupTick) m.windupTick(b, s, p, dt);
      if (ph === 'impact') { if (m.impact) m.impact(b, s, p); G.Anim.punch(b, -0.12); }
      if ((ph === 'active' || ph === 'impact') && m.active) m.active(b, s, p, dt);
      if (ph === 'recover' && m.recTick) m.recTick(b, s, p, dt);
      if (m.big && ph === 'recover' && !(a.armorT > 0)) { a.vulnNow = true; b.superArmor = false; } else { a.vulnNow = false; b.superArmor = true; }
      if (ph === 'end') endMove(b, s, p);
      return;
    }
    b.superArmor = true; a.vulnNow = false;
    if (!p) { b.vx = b.vy = 0; return; }
    if (a.gate && a.gate(b, s)) { AI.keepDistance(b, p, 240, 340, b.speed * 0.8); b.vy += Math.sin(G.Engine.time * 1.1 + a.seed) * 30; return; }
    const sp = b.speed * (b.phase > 0 ? 1.2 : 1), dx = Math.abs(p.x - b.x), dy = Math.abs(p.y - b.y);
    if (!a.next) a.next = pickMove(b, s, p);
    let m = a.next;
    if (b.cd.attack > 0 || !b.canAttack()) {
      if (m.reach) AI.approach(b, p, sp * 0.55, { stopX: m.reach * 0.9 }); else { const d = m.dist || [200, 330]; AI.keepDistance(b, p, d[0], d[1], sp * 0.65); }
      b.vy += Math.sin(G.Engine.time * 1.2 + a.seed) * 24; return;
    }
    if (m.cond && !m.cond(b, s, p, dx, dy)) { a.next = pickMove(b, s, p); m = a.next; }
    if (m.reach) {
      AI.approach(b, p, sp, { stopX: m.reach * 0.55 }); a.chase = (a.chase || 0) + dt;
      if (dx < m.reach && dy < (m.ry || 32) && p.z < 70) startMove(b, s, p, m); else if (a.chase > 2.6) { a.next = pickMove(b, s, p, true); a.chase = 0; }
    } else {
      const d = m.dist; if (d && (dx < d[0] * 0.7 || dx > d[1] * 1.3) && (a.chase = (a.chase || 0) + dt) < 1.6) AI.keepDistance(b, p, d[0], d[1], sp); else startMove(b, s, p, m);
    }
  }
  const stdMelee = { id: 'swat', w: 1.4, reach: 96, ry: 34, wind: 0.58, act: 0.16, rec: 0.45, pose: { w: 'back', a: 'lunge' }, zoneR: [58, 70, 22], impact(b, s) { meleeB(b, s, { damage: b.damage, knockback: 300 }); G.Audio.sfx('hit'); } };

  // ======================= golpes por grupo =======================
  const MOVES = {
    // ---- Amigos do Walter ----
    walter: [
      { id: 'charge', name: 'INVESTIDA!', w: 3, minPhase: 0, wind: 0.85, act: 0.7, rec: 0.95, big: true, dist: [250, 440], pose: { w: 'lean', a: 'charge' },
        begin(b, s, p) { b.a.ly = p.y; const dir = p.x >= b.x ? 1 : -1; zone({ kind: 'rect', x: dir > 0 ? b.x : b.x - 760, y: p.y, w: 760, h: 54, dur: b.atk.windup + 0.05 }); },
        impact() { G.Audio.sfx('dodge'); },
        active(b, s, p, dt) { b.vx = b.facing * 540; b.vy = (b.a.ly - b.y) * 5; if (b.atk) meleeB(b, s, { rx: 56, ox: 24, damage: b.damage * 1.3, knockback: 380, kz: 200 }); if (Math.random() < 0.5) FX.burst(b.x - b.facing * 30, b.y - 4, { n: 1, colors: ['#e8dcc8'], speed: 60, life: 0.3, size: 7, gravity: -20 }); },
        end(b) { if (b.phase > 0 && !b.a.again) { b.a.again = true; return 'charge'; } b.a.again = false; } },
      { id: 'shout', name: 'PSIU, VEM CÁ!', w: 2.2, wind: 0.85, act: 0.35, rec: 0.6, dist: [120, 300], pose: { w: 'puff', a: 'hold' },
        cond: (b, s, p, dx) => dx < 340, begin(b, s) { zone({ kind: 'ellipse', x: b.x, y: b.y, rx: 230, ry: 100, dur: b.atk.windup, color: '#ffb000' }); },
        impact(b, s) { G.Audio.sfx('bossAppear'); G.Camera.shake(5, 0.3); lbl(b, 'CONVERSINHA!'); shock(b, s, { x: b.x, y: b.y, R: 250, speed: 560, thick: 30, dmg: b.damage * 0.55, stun: 0.65, color: '#ffb000' }); b.cd.attack = 0.4; } },
      { id: 'summon', name: 'CHAMA A GALERA!', w: 1.5, wind: 0.8, act: 0.3, rec: 1.1, big: true, pose: { w: 'raise', a: 'up' }, cond: (b, s) => s.enemies.length <= 2,
        impact(b, s) { G.Audio.sfx('bossAppear'); for (const sd of [-1, 1]) { const e = s.spawnEnemy(U.pick(b.phase > 0 ? ['impaciente', 'irritado', 'reclamao'] : ['irritado', 'impaciente']), gx(s, sd), rnd(s.bounds.minY, s.bounds.maxY)); puff(e.x, e.y - 40); } } },
      { id: 'coffee', name: 'CAFÉ QUENTE!', w: 2.6, wind: 0.65, act: 0.2, rec: 0.55, dist: [200, 380], pose: { w: 'raise', a: 'lunge' },
        begin(b, s, p) { b.a.tx = p.x + p.facing * 20; b.a.ty = p.y; zone({ kind: 'ellipse', x: b.a.tx, y: b.a.ty, rx: 52, ry: 24, dur: b.atk.windup + 0.85 }); },
        impact(b, s) { const n = b.phase > 0 ? 2 : 1; G.Audio.sfx('throw'); for (let i = 0; i < n; i++) { const tx = i ? b.a.tx + 90 * (Math.random() < 0.5 ? -1 : 1) : b.a.tx, ty = i ? U.clamp(b.a.ty + rnd(-50, 50), s.bounds.minY, s.bounds.maxY) : b.a.ty; if (i) zone({ kind: 'ellipse', x: tx, y: ty, rx: 52, ry: 24, dur: 0.85 }); lob(b, s, { x0: b.x + b.facing * 40, y0: b.y, z0: 120, x: tx, y: ty, T: 0.85, arc: 150, r: 52, dmg: b.damage * 0.9, draw: ctx => cup(ctx), spin: 5, burst: ['#7a4a22', '#fff'], ringColor: '#c9602a' }); } } },
      { id: 'dbl', name: 'REUNIÃO RELÂMPAGO!', w: 1.4, minPhase: 1, adv: false, wind: 0.7, act: 0.9, rec: 0.9, big: true, dist: [220, 360], pose: { w: 'crouch', a: 'spin' },
        begin(b) { zone({ kind: 'ellipse', x: b.x, y: b.y, rx: 120, ry: 50, dur: b.atk.windup }); },
        active(b, s) { if (b.atk) { b.atk.hit = false; if (Math.floor(b.atk.t * 7) % 2 === 0 && !b.a.sw) { b.a.sw = 1; meleeB(b, s, { rx: 100, ox: 0, damage: b.damage, knockback: 320 }); FX.ring(b.x, b.y - 50, { r1: 20, r2: 110, color: '#ffd400', lw: 6, life: 0.25 }); } else if (Math.floor(b.atk.t * 7) % 2 === 1) b.a.sw = 0; } } },
      stdMelee,
    ],
    // ---- Colegas do PCP ----
    pcp: [
      { id: 'gantt', name: 'BARRAS DE GANTT!', w: 3, wind: 0.85, act: 0.4, rec: 0.7, dist: [260, 420], pose: { w: 'raise', a: 'lunge' },
        begin(b, s, p) { const n = b.phase > 0 ? 4 : 3; b.a.ys = lanes(n); b.a.dir = p.x >= b.x ? 1 : -1; for (const y of b.a.ys) zone({ kind: 'rect', x: b.a.dir > 0 ? b.x : b.x - 900, y, w: 900, h: 38, dur: b.atk.windup, color: '#35a8ff' }); },
        impact(b, s) { G.Audio.sfx('throw'); const cols = ['#ff5a5a', '#35a8ff', '#7dff9a', '#ffd400']; b.a.ys.forEach((y, i) => { const w = 60 + (i % 2) * 28, col = cols[i % 4]; proj(b, { x: b.x + b.a.dir * 40, y, vx: b.a.dir * (330 + (b.phase > 0 ? 70 : 0)), w, depth: 20, zTol: 60, z: 8, life: 4, damage: b.damage * 0.9, draw(ctx, pr) { ctx.translate(0, -16); D.outlinedRoundRect(ctx, -w, -13, w * 2, 26, 6, col, 3); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w + 6, -9, w * 2 - 12, 6); D.text(ctx, 'TAREFA ' + (i + 1), 0, 1, { size: 10, color: '#fff', stroke: '#222', lw: 3, shadow: false }); } }); }); } },
      { id: 'slam', name: 'NOTEBOOK SLAM!', w: 2.4, wind: 0.8, act: 0.3, rec: 1.0, big: true, dist: [140, 300], pose: { w: 'raise', a: 'slam' },
        begin(b) { zone({ kind: 'ellipse', x: b.x, y: b.y, rx: 260, ry: 110, dur: b.atk.windup, color: '#35a8ff' }); },
        impact(b, s) { G.Audio.sfx('boom'); G.Camera.shake(9, 0.4); FX.pow(b.x + b.facing * 50, b.y - 30, 'BAM!', 1.3); shock(b, s, { x: b.x, y: b.y, R: 280, speed: 480, thick: 28, dmg: b.damage * 1.1, color: '#35a8ff' }); if (b.phase > 0) shock(b, s, { x: b.x, y: b.y, R: 280, speed: 300, thick: 24, dmg: b.damage, color: '#7dff9a' }); } },
      { id: 'replan', name: 'REPLANEJANDO...', w: 2.2, wind: 0.95, act: 0.35, rec: 0.7, big: false, noFace: true, dist: [150, 360], pose: { w: 'puff', a: 'slam' },
        begin(b, s, p) { const side = Math.random() < 0.5 ? -1 : 1; let tx = U.clamp(p.x + side * 100, s.camX + 70, s.camX + G.W - 70); b.a.rx = tx; b.a.ry = p.y; b.a.fade = true; zone({ kind: 'ellipse', x: tx, y: p.y, rx: 66, ry: 28, dur: b.atk.windup + 0.35, color: '#c05aff' }); },
        windupTick(b) { b.a.alpha = 1 - U.clamp(b.atk.t / b.atk.windup, 0, 1) * 0.8; },
        impact(b, s, p) { puff(b.x, b.y - 60, ['#c05aff', '#fff']); b.x = b.a.rx; b.y = b.a.ry; b.a.alpha = 1; AI.face(b, p); puff(b.x, b.y - 60, ['#c05aff', '#fff']); G.Audio.sfx('dodge'); },
        active(b, s) { if (b.atk && b.atk.t > b.atk.windup + 0.16) meleeB(b, s, { rx: 72, ox: 0, ry: 34, damage: b.damage, knockback: 300 }); }, end(b) { b.a.alpha = 1; } },
      { id: 'rain', name: 'CHUVA DE PLANILHAS!', w: 2.4, wind: 0.8, act: 0.3, rec: 0.9, big: true, pose: { w: 'raise', a: 'up' },
        impact(b, s, p) { G.Audio.sfx('throw'); const n = b.phase > 0 ? 9 : 7, bd = s.bounds; for (let i = 0; i < n; i++) { const tx = i < 3 ? p.x + rnd(-80, 80) : rnd(s.camX + 80, s.camX + G.W - 80), ty = i < 3 ? U.clamp(p.y + rnd(-40, 40), bd.minY, bd.maxY) : rnd(bd.minY, bd.maxY); setTimeout0(i * 0.1, () => lob(b, s, { x0: tx, y0: ty, z0: 430, x: tx, y: ty, T: 1.0, arc: 0, r: 40, dmg: b.damage * 0.8, spin: 2, draw: ctx => paper(ctx, 30, 38, 'XLS', '#e6ffe6', 9), burst: ['#fff', '#7dff9a'] })); } } },
      { id: 'deadline', name: 'PRAZO!', w: 2, minPhase: 1, wind: 0.7, act: 0.3, rec: 0.7, dist: [200, 360], pose: { w: 'raise', a: 'lunge' },
        impact(b, s, p) { G.Audio.sfx('throw'); for (let i = -2; i <= 2; i++) { const ang = Math.atan2((p.y - b.y) * 0.6, p.x - b.x) + i * 0.2; proj(b, { x: b.x + b.facing * 40, y: b.y, vx: Math.cos(ang) * 300, vy: Math.sin(ang) * 180, w: 24, damage: b.damage * 0.7, draw(ctx, pr) { ctx.translate(0, -20); ctx.rotate(pr.age * 5); paper(ctx, 28, 28, 'D-0', '#fff27a', 9); } }); } } },
      stdMelee,
    ],
    // ---- Colegas da Expedicao ----
    exped: [
      { id: 'box', name: 'CAIXA VOANDO!', w: 3, wind: 0.75, act: 0.2, rec: 0.55, dist: [200, 400], pose: { w: 'raise', a: 'up' },
        begin(b, s, p) { b.a.tx = p.x; b.a.ty = p.y; zone({ kind: 'ellipse', x: p.x, y: p.y, rx: 56, ry: 26, dur: b.atk.windup + 0.95 }); },
        impact(b, s, p) { G.Audio.sfx('throw'); const n = b.phase > 0 ? 2 : 1; for (let i = 0; i < n; i++) { const tx = i ? U.clamp(p.x + p.facing * 110, s.camX + 60, s.camX + G.W - 60) : b.a.tx, ty = i ? p.y : b.a.ty; if (i) zone({ kind: 'ellipse', x: tx, y: ty, rx: 56, ry: 26, dur: 0.95 }); lob(b, s, { x0: b.x, y0: b.y, z0: 170, x: tx, y: ty, T: 0.95, arc: 190, r: 56, dmg: b.damage, spin: 6, draw: ctx => box(ctx, 21), burst: ['#d9a35a', '#f2d9a0'] }); } } },
      { id: 'fork', name: 'EMPILHADEIRA!', w: 2.6, wind: 1.0, act: 0.2, rec: 1.05, big: true, dist: [150, 350], noFace: false, pose: { w: 'raise', a: 'lunge' },
        begin(b, s, p) { const n = b.phase > 0 ? 2 : 1, ys = n === 1 ? [p.y] : [p.y, U.clamp(p.y + (p.y > 430 ? -75 : 75), s.bounds.minY, s.bounds.maxY)]; b.a.ys = ys; b.a.dir = p.x >= s.camX + G.W / 2 ? -1 : 1; for (const y of ys) { zone({ kind: 'rect', x: s.camX - 40, y, w: G.W + 80, h: 60, dur: b.atk.windup, color: '#ffb000', stroke: '#222' }); } },
        impact(b, s) { G.Audio.sfx('dodge'); b.a.ys.forEach((y, i) => { const dir = b.a.dir * (i ? -1 : 1), x0 = dir > 0 ? s.camX - 100 : s.camX + G.W + 100; setTimeout0(i * 0.45, () => { proj(b, { x: x0, y, vx: dir * 640, w: 66, depth: 28, zTol: 80, z: 0, life: 3, damage: b.damage * 1.25, knockback: 380, kz: 200, pierce: 9, draw(ctx, pr, t) { forklift(ctx, Math.sign(pr.vx) || 1, t); } }); }); }); } },
      { id: 'pallet', name: 'MURO DE PALETES!', w: 2, wind: 0.85, act: 0.2, rec: 0.75, dist: [200, 400], pose: { w: 'crouch', a: 'slam' },
        begin(b, s, p) { const ls = lanes(4), gap = Math.floor(Math.random() * 4); b.a.ls = ls; b.a.gap = gap; b.a.dir = p.x >= b.x ? 1 : -1; ls.forEach((y, i) => { if (i !== gap) zone({ kind: 'rect', x: b.a.dir > 0 ? b.x : b.x - 800, y, w: 800, h: 40, dur: b.atk.windup, color: '#b97a3a' }); }); },
        impact(b, s) { G.Audio.sfx('boom'); G.Camera.shake(6, 0.3); b.a.ls.forEach((y, i) => { if (i === b.a.gap) return; proj(b, { x: b.x + b.a.dir * 50, y, vx: b.a.dir * (300 + (b.phase > 0 ? 60 : 0)), w: 38, depth: 22, zTol: 38, z: 0, life: 4, damage: b.damage * 0.9, draw: ctx => pallet(ctx) }); }); } },
      { id: 'tape', name: 'FITA ADESIVA!', w: 2.2, wind: 0.6, act: 0.7, rec: 0.55, dist: [200, 360], pose: { w: 'back', a: 'lunge' },
        active(b, s, p, dt) { const a = b.a; a.tt = (a.tt || 0) - dt; if (a.tt <= 0 && p) { a.tt = b.phase > 0 ? 0.14 : 0.2; G.Audio.sfx('throw'); const ang = Math.atan2((p.y - b.y) * 0.5, 100 * b.facing) + rnd(-0.25, 0.25); proj(b, { x: b.x + b.facing * 54, y: b.y, z: 80, vx: Math.cos(ang) * 460, vy: Math.sin(ang) * 260, w: 20, depth: 16, damage: b.damage * 0.55, life: 1.6, draw(ctx, pr) { ctx.translate(0, -20); ctx.rotate(Math.atan2(pr.vy, pr.vx)); D.outlinedRoundRect(ctx, -16, -4, 32, 8, 4, '#e8d8a0', 2.5); } }); } } },
      { id: 'cargo', name: 'CARGA SOLTA!', w: 2, minPhase: 1, wind: 0.8, act: 0.3, rec: 0.9, big: true, pose: { w: 'raise', a: 'up' },
        impact(b, s, p) { G.Audio.sfx('throw'); const bd = s.bounds; for (let i = 0; i < 8; i++) { const tx = i < 3 ? p.x + rnd(-90, 90) : rnd(s.camX + 70, s.camX + G.W - 70), ty = i < 3 ? U.clamp(p.y + rnd(-45, 45), bd.minY, bd.maxY) : rnd(bd.minY, bd.maxY); setTimeout0(i * 0.1, () => lob(b, s, { x0: tx, y0: ty, z0: 440, x: tx, y: ty, T: 1.0, arc: 0, r: 46, dmg: b.damage * 0.85, spin: 1.5, draw: ctx => box(ctx, 20), burst: ['#d9a35a', '#f2d9a0'] })); } } },
      stdMelee,
    ],
    // ---- Comercial ----
    comercial: [
      { id: 'contract', name: 'CONTRATO!', w: 3, wind: 0.75, act: 0.3, rec: 0.6, dist: [220, 400], pose: { w: 'raise', a: 'lunge' },
        impact(b, s, p) { G.Audio.sfx('throw'); const n = b.phase > 0 ? 3 : 2; for (let i = 0; i < n; i++) proj(b, { x: b.x + b.facing * 44, y: b.y + (i - (n - 1) / 2) * 30, z: 70, vx: b.facing * 250, vy: 0, w: 26, damage: b.damage * 0.85, life: 4.2, onUpdate(pr, dt) { if (pr.age < 1.3 && s.player) { const dy = s.player.y - pr.y; pr.vy += U.clamp(dy * 2.2 - pr.vy, -140, 140) * Math.min(1, dt * 3); } }, draw(ctx, pr) { ctx.translate(0, -26); ctx.rotate(Math.sin(pr.age * 8) * 0.12); paper(ctx, 36, 44, 'CONTRATO', '#fff', 7); ctx.strokeStyle = '#2255cc'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, 12); ctx.quadraticCurveTo(-4, 4, 0, 12); ctx.quadraticCurveTo(6, 18, 12, 8); ctx.stroke(); } }); } },
      { id: 'promise', name: 'PROMESSA IMPOSSÍVEL!', w: 2.2, wind: 0.95, act: 0.3, rec: 1.1, big: true, pose: { w: 'puff', a: 'up' },
        begin(b, s, p) { const n = b.phase > 0 ? 4 : 3; b.a.pz = []; for (let i = 0; i < n; i++) { const x = i === 0 ? p.x : U.clamp(p.x + rnd(-260, 260), s.camX + 80, s.camX + G.W - 80), y = i === 0 ? p.y : rnd(s.bounds.minY, s.bounds.maxY); b.a.pz.push([x, y]); zone({ kind: 'ellipse', x, y, rx: 76, ry: 32, dur: b.atk.windup + 0.2, color: '#ff8a00' }); } FX.text(b.x, b.y - b.height - 34, 'VAI SAIR HOJE!', { color: '#fff', size: 18, life: 1.1 }); },
        impact(b, s) { G.Audio.sfx('boom'); for (const [x, y] of b.a.pz) { land(b, s, { x, y, r: 76, dmg: b.damage, burst: ['#ff8a00', '#ffd400', '#fff'], ringColor: '#ff8a00' }); FX.text(x, y - 60, '?!', { color: '#ffd400', size: 32, life: 0.8 }); } } },
      { id: 'spikes', name: 'META-GRÁFICO!', w: 2.6, wind: 0.7, act: 0.9, rec: 0.7, dist: [160, 360], pose: { w: 'crouch', a: 'slam' },
        begin(b, s, p) { b.a.dir = p.x >= b.x ? 1 : -1; b.a.ly = p.y; b.a.sx = 0; zone({ kind: 'rect', x: b.a.dir > 0 ? b.x : b.x - 700, y: p.y, w: 700, h: 56, dur: b.atk.windup + 0.4, color: '#2fb344' }); },
        active(b, s, p, dt) { const a = b.a; a.sx -= dt; if (a.sx <= 0 && (a.n || 0) < 9) { a.sx = b.phase > 0 ? 0.07 : 0.1; a.n = (a.n || 0) + 1; spike(b, s, b.x + a.dir * (60 + a.n * 62), a.ly, a.n); } },
        end(b) { b.a.n = 0; } },
      { id: 'vip', name: 'ATENDIMENTO VIP!', w: 1.4, wind: 0.8, act: 0.3, rec: 1.1, big: true, pose: { w: 'raise', a: 'up' }, cond: (b, s) => s.enemies.length <= 2 && !s.enemies.some(e => e.type.id === 'vip'),
        impact(b, s) { G.Audio.sfx('bossAppear'); const e = s.spawnEnemy('vip', gx(s, b.x > s.camX + G.W / 2 ? -1 : 1), rnd(s.bounds.minY, s.bounds.maxY), { strong: b.phase > 0 }); puff(e.x, e.y - 50, ['#ffd400', '#fff']); } },
      { id: 'burst', name: 'FECHA COMIGO!', w: 2, minPhase: 1, wind: 0.65, act: 0.5, rec: 0.7, reach: 220, ry: 36, pose: { w: 'lean', a: 'charge' },
        impact() { G.Audio.sfx('dodge'); }, active(b, s) { b.vx = b.facing * 380; if (b.atk) meleeB(b, s, { rx: 56, ox: 26, damage: b.damage * 1.2, knockback: 340, kz: 150 }); } },
      stdMelee,
    ],
  };
  /** pico do grafico (barra verde subindo) */
  function spike(b, s, x, y, i) {
    if (x < s.camX - 40 || x > s.camX + G.W + 40) return;
    add({ t: 0, done: false, hit: false, update(dt) { this.t += dt; const p = s.player; if (this.t > 0.4 && this.t < 0.8 && !this.hit && p && p.hp > 0 && p.z < 45 && Math.abs(p.x - x) < 30 && Math.abs(p.y - y) < 32) this.hit = C().hit(p, { damage: b.damage * 0.9, source: b, dir: p.x >= x ? 1 : -1, knockback: 220, kz: 260, type: 'enemy', pow: true }); if (this.t > 1.0) this.done = true; if (this.t > 0.4 && !this.pf) { this.pf = true; FX.burst(x, y - 6, { n: 5, colors: ['#7dff9a', '#fff'], speed: 160, life: 0.3, size: 5, gravity: 200, up: 120 }); G.Camera.shake(2, 0.08); } },
      draw(ctx) { const k = this.t < 0.4 ? 0 : U.clamp((this.t - 0.4) / 0.14, 0, 1), fall = this.t > 0.8 ? 1 - (this.t - 0.8) / 0.2 : 1, hh = (34 + i * 7) * k * fall; if (this.t < 0.4) { ctx.save(); ctx.globalAlpha = 0.4 + 0.4 * Math.sin(this.t * 40); ctx.fillStyle = '#ff2a2a'; ctx.beginPath(); ctx.ellipse(x, y, 20, 8, 0, 0, 6.283); ctx.fill(); ctx.restore(); return; } if (hh > 1) { ctx.save(); ctx.translate(x, y); D.outlinedPoly(ctx, [[-14, 0], [14, 0], [8, -hh], [-8, -hh]], '#2fb344', 3.5); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-8, -hh + 4, 5, hh - 8); D.outlinedPoly(ctx, [[-10, -hh], [10, -hh], [0, -hh - 14]], '#ff3b3b', 3); ctx.restore(); } } });
  }
  /** setTimeout em segundos de jogo (controller) */
  function setTimeout0(sec, fn) { if (sec <= 0) { fn(); return; } add({ t: 0, done: false, update(dt) { this.t += dt; if (this.t >= sec) { this.done = true; fn(); } } }); }

  // ======================= Boss Final =======================
  const F = {
    eyes: b => { const k = SPR().villain_silhouette, h = b.a._h || 215, s = h / k.h; return [[(70 - k.anchorX) * s, (49 - k.anchorY) * s], [(112 - k.anchorX) * s, (48 - k.anchorY) * s]]; },
  };
  MOVES.final = [
    { id: 'tdash', name: 'TELEPORTE!', stage: 0, w: 3, wind: 0.85, act: 0.55, rec: 0.7, noFace: true, pose: { w: 'crouch', a: 'charge' }, dist: [200, 400],
      begin(b, s, p) { const side = p.x > s.camX + G.W / 2 ? -1 : 1; b.a.dx = U.clamp(p.x - side * 330, s.camX + 70, s.camX + G.W - 70); b.a.dy = p.y; b.a.dir = p.x >= b.a.dx ? 1 : -1; zone({ kind: 'rect', x: s.camX, y: p.y, w: G.W, h: 56, dur: b.atk.windup + 0.05, color: '#a000ff' }); },
      windupTick(b) { b.a.alpha = 1 - U.clamp(b.atk.t / b.atk.windup, 0, 1) * 0.92; },
      impact(b, s) { puff(b.x, b.y - 90, ['#800040', '#ff1a3a']); b.x = b.a.dx; b.y = b.a.dy; b.facing = b.a.dir; b.a.alpha = 1; puff(b.x, b.y - 90, ['#800040', '#ff1a3a']); G.Audio.sfx('dodge'); },
      active(b, s) { if (b.atk && b.atk.t > b.atk.windup + 0.1) { b.vx = b.facing * 680; b.vy = (b.a.dy - b.y) * 6; meleeB(b, s, { rx: 56, ox: 30, damage: b.damage * 1.2, knockback: 360, kz: 200 }); } },
      end(b) { b.a.alpha = 1; if (b.phase > 0 && !b.a.again) { b.a.again = true; return 'tdash'; } b.a.again = false; } },
    { id: 'lasers', name: 'OLHOS LASER!', stage: 0, w: 2.4, wind: 1.0, act: 0.55, rec: 0.9, big: true, dist: [250, 420], pose: { w: 'puff', a: 'hold' },
      begin(b, s, p) { b.a.track = true; b.a.lys = [p.y]; b.a.ldir = p.x >= b.x ? 1 : -1; },
      windupTick(b, s, p) { if (b.atk.t < b.atk.windup - 0.28 && p) { b.a.lys[0] = p.y; if (b.a.lys[1] != null) b.a.lys[1] = U.clamp(p.y + b.a.off, s.bounds.minY, s.bounds.maxY); } else b.a.track = false; },
      impact(b, s) { G.Audio.sfx('boom'); G.Camera.shake(7, 0.5); const [e1] = F.eyes(b); for (const y of b.a.lys) beam(b, s, { x: b.x + b.facing * 30, y, dir: b.facing, w: 22, dur: 0.5, delay: 0, dmg: b.damage * 1.0 }); } },
    { id: 'orbs', name: 'ORBES DO CAOS!', stage: 0, w: 2, wind: 0.75, act: 0.3, rec: 0.6, dist: [260, 420], pose: { w: 'raise', a: 'lunge' },
      impact(b, s, p) { G.Audio.sfx('throw'); for (let i = -1; i <= 1; i++) { const ang = Math.atan2((p.y - b.y) * 0.5, p.x - b.x) + i * 0.3; proj(b, { x: b.x + b.facing * 50, y: b.y, z: 90, vx: Math.cos(ang) * 270, vy: Math.sin(ang) * 150, w: 24, damage: b.damage * 0.8, life: 4, draw(ctx, pr) { const r = 14 + Math.sin(pr.age * 12) * 2; ctx.translate(0, -30); D.outlinedCircle(ctx, 0, 0, r, '#2a0a1a', 3.5); ctx.fillStyle = '#ff1a3a'; ctx.beginPath(); ctx.ellipse(-5, -2, 4, 2.5, 0.3, 0, 6.283); ctx.ellipse(5, -2, 4, 2.5, -0.3, 0, 6.283); ctx.fill(); } }); } } },
    { id: 'slash', name: 'CORTE!', w: 1.4, reach: 110, ry: 36, wind: 0.55, act: 0.18, rec: 0.45, pose: { w: 'back', a: 'lunge' }, zoneR: [70, 70, 24, '#ff1a3a'], impact(b, s) { meleeB(b, s, { damage: b.damage, knockback: 320, rx: 80, ox: 60 }); G.Audio.sfx('hit'); } },
    // etapa 2 (revelado)
    { id: 'echoes', name: 'ECOS DOS CHEFES!', stage: 1, w: 3, wind: 1.0, act: 0.3, rec: 1.0, big: true, pose: { w: 'raise', a: 'up' },
      begin(b, s) { b.a.ys = lanes(4).sort(() => Math.random() - 0.5); b.a.ys.forEach((y, i) => zone({ kind: 'rect', x: s.camX, y, w: G.W, h: 46, dur: b.atk.windup + 0.2 + i * 0.35, color: '#a000ff' })); },
      impact(b, s) { G.Audio.sfx('bossAppear'); const ks = ['boss_walter', 'boss_pcp', 'boss_exped', 'boss_comercial']; b.a.ys.forEach((y, i) => setTimeout0(i * 0.35, () => { const dir = i % 2 ? -1 : 1, x0 = dir > 0 ? s.camX - 100 : s.camX + G.W + 100; puff(dir > 0 ? s.camX + 30 : s.camX + G.W - 30, y - 60, ['#a000ff', '#fff']); proj(b, { x: x0, y, vx: dir * (480 + (b.phase > 0 ? 70 : 0)), w: 46, depth: 24, zTol: 90, z: 0, life: 3.2, damage: b.damage * 1.0, pierce: 9, draw(ctx, pr, t) { const m = SPR()[ks[i]], im = G.Sprites.imgs[ks[i]]; if (!im) return; const k = 120 / m.h; ctx.save(); ctx.globalAlpha = 0.85; ctx.scale(Math.sign(pr.vx) * k, k); ctx.translate(0, -30 / k); ctx.drawImage(EA.tinted(ks[i], '#a000ff', 0.5) || im, -m.anchorX, -m.anchorY, m.w, m.h); ctx.restore(); ctx.strokeStyle = 'rgba(160,0,255,.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-Math.sign(pr.vx) * 30, -60); ctx.lineTo(-Math.sign(pr.vx) * 120, -60); ctx.stroke(); } }); })); } },
    { id: 'tickets', name: 'PROTOCOLO!', stage: 1, w: 2.4, wind: 0.8, act: 0.3, rec: 0.7, dist: [240, 420], pose: { w: 'raise', a: 'lunge' },
      impact(b, s, p) { G.Audio.sfx('throw'); const n = b.phase > 0 ? 7 : 5, base = Math.atan2((p.y - b.y) * 0.5, p.x - b.x); for (let i = 0; i < n; i++) { const ang = base + (i - (n - 1) / 2) * 0.2; proj(b, { x: b.x + b.facing * 50, y: b.y, z: 80, vx: Math.cos(ang) * 300, vy: Math.sin(ang) * 170, w: 22, damage: b.damage * 0.7, draw(ctx, pr) { ctx.translate(0, -24); ctx.rotate(pr.age * 6); ticket(ctx, 36, 24, 'PROTOCOLO'); } }); } } },
    { id: 'claw', name: 'ESCALONAMENTO!', stage: 1, w: 1.6, reach: 120, ry: 36, wind: 0.58, act: 0.18, rec: 0.5, pose: { w: 'back', a: 'lunge' }, zoneR: [80, 70, 26, '#ff1a3a'], impact(b, s) { meleeB(b, s, { damage: b.damage * 1.1, knockback: 360, rx: 90, ox: 60 }); G.Audio.sfx('hit'); } },
    { id: 'lasers2', name: 'OLHOS LASER!', stage: 1, w: 1.2, wind: 1.0, act: 0.55, rec: 0.9, big: true, dist: [250, 420], pose: { w: 'puff', a: 'hold' },
      begin(b, s, p) { b.a.track = true; b.a.lys = [p.y, U.clamp(p.y + (p.y > 430 ? -80 : 80), s.bounds.minY, s.bounds.maxY)]; b.a.off = b.a.lys[1] - p.y; },
      windupTick(b, s, p) { if (b.atk.t < b.atk.windup - 0.28 && p) { b.a.lys[0] = p.y; b.a.lys[1] = U.clamp(p.y + b.a.off, s.bounds.minY, s.bounds.maxY); } else b.a.track = false; },
      impact(b, s) { G.Audio.sfx('boom'); G.Camera.shake(7, 0.5); for (const y of b.a.lys) beam(b, s, { x: b.x + b.facing * 30, y, dir: b.facing, w: 22, dur: 0.5, delay: 0, dmg: b.damage }); } },
    // etapa 3 (desespero)
    { id: 'hold', name: 'FILA DE ESPERA...', stage: 2, w: 3, wind: 1.2, act: 0.3, rec: 1.2, big: true, noFace: true, pose: { w: 'puff', a: 'up' },
      begin(b, s, p) { b.a.hdir = p.x > s.camX + G.W / 2 ? -1 : 1; b.a.hx0 = b.a.hdir > 0 ? s.camX - 60 : s.camX + G.W + 60; add({ t: 0, done: false, update(dt) { this.t += dt; if (this.t > b.atk.windup + 0.15) this.done = true; }, draw(ctx, t) { const k = U.clamp(this.t / b.atk.windup, 0, 1); for (let i = 0; i < 9; i++) { const x = s.camX + 60 + i * 105, y = 300 + Math.sin(t * 6 + i) * 22; ctx.save(); ctx.globalAlpha = 0.5 * k; ctx.translate(x, y); ctx.rotate(Math.sin(t * 4 + i) * 0.3); noteG(ctx, ['#ff5a9a', '#5ad0ff', '#ffd400'][i % 3]); ctx.restore(); } ctx.save(); ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 20); ctx.fillStyle = '#a000ff'; ctx.fillRect(s.camX, s.bounds.minY - 30, G.W, s.bounds.maxY - s.bounds.minY + 50); ctx.restore(); } }); },
      impact(b, s) { G.Audio.sfx('bossAppear'); G.Camera.shake(8, 0.5); const dir = b.a.hdir, n = b.phase > 0 ? 2 : 1; for (let k = 0; k < n; k++) setTimeout0(k * 0.9, () => { add({ x: b.a.hx0, done: false, hit: false, update(dt) { this.x += dir * 430 * dt; const p = s.player; if (!this.hit && p && p.hp > 0 && p.z < 46 && Math.abs(p.x - this.x) < 36) this.hit = C().hit(p, { damage: b.damage * 0.9, source: b, dir, knockback: 280, kz: 160, type: 'enemy', pow: true }); if ((this.x - s.camX) * dir > (dir > 0 ? G.W + 90 : -90) && dir > 0 || (dir < 0 && this.x < s.camX - 90)) this.done = true; },
        draw(ctx, t) { ctx.save(); const bd = s.bounds; ctx.fillStyle = 'rgba(160,0,255,.35)'; ctx.fillRect(this.x - 22, bd.minY - 40, 44, bd.maxY - bd.minY + 60); for (let i = 0; i < 6; i++) { const y = bd.minY + i * 34 + Math.sin(t * 9 + i) * 8; ctx.save(); ctx.translate(this.x + Math.sin(t * 7 + i * 2) * 10, y); ctx.rotate(Math.sin(t * 5 + i) * 0.4); ctx.scale(1.4, 1.4); noteG(ctx, ['#ff5a9a', '#5ad0ff', '#ffd400'][i % 3]); ctx.restore(); } ctx.restore(); } }); }); } },
    { id: 'storm', name: 'TEMPESTADE DE PROTOCOLOS!', stage: 2, w: 3, wind: 0.85, act: 1.2, rec: 0.9, big: true, pose: { w: 'raise', a: 'up' },
      begin(b, s, p) { b.a.sv = 0; b.a.sw = 0; FX.text(b.x, b.y - b.height - 34, 'PROTOCOLO Nº 99999', { color: '#fff', size: 18, life: 1.2 }); },
      active(b, s, p, dt) { const a = b.a; a.sv -= dt; if (a.sv <= 0 && a.sw < 3) { a.sv = 0.4; a.sw++; G.Audio.sfx('throw'); const n = 10, off = a.sw * 0.2; for (let i = 0; i < n; i++) { const ang = off + i / n * Math.PI * 2; proj(b, { x: b.x, y: b.y, z: 90, vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 120, w: 20, damage: b.damage * 0.65, life: 3.5, draw(ctx, pr) { ctx.translate(0, -26); ctx.rotate(pr.age * 5); ticket(ctx, 34, 22, 'PROTOCOLO'); } }); } }
        a.sr = (a.sr || 0) - dt; if (a.sr <= 0 && p) { a.sr = 0.28; const tx = p.x + rnd(-120, 120), ty = U.clamp(p.y + rnd(-50, 50), s.bounds.minY, s.bounds.maxY); lob(b, s, { x0: tx, y0: ty, z0: 420, x: tx, y: ty, T: 0.9, arc: 0, r: 38, dmg: b.damage * 0.7, spin: 3, draw: ctx => ticket(ctx, 38, 26, 'URGENTE'), burst: ['#fff6c8', '#ff3b3b'] }); } },
      end(b) { b.a.sw = 0; } },
    { id: 'echoes3', name: 'ECOS DOS CHEFES!', stage: 2, w: 1.6, wind: 0.9, act: 0.3, rec: 0.9, big: true, pose: { w: 'raise', a: 'up' }, begin(b, s, p) { MOVES.final.find(m => m.id === 'echoes').begin(b, s, p); }, impact(b, s, p) { MOVES.final.find(m => m.id === 'echoes').impact(b, s, p); } },
    { id: 'tdash3', name: 'TELEPORTE!', stage: 2, w: 2, wind: 0.7, act: 0.5, rec: 0.55, noFace: true, pose: { w: 'crouch', a: 'charge' }, dist: [200, 400], begin(b, s, p) { MOVES.final[0].begin(b, s, p); }, windupTick(b) { MOVES.final[0].windupTick(b); }, impact(b, s, p) { MOVES.final[0].impact(b, s, p); }, active(b, s, p, dt) { MOVES.final[0].active(b, s, p, dt); }, end(b) { b.a.alpha = 1; } },
  ];
  // etapa 1 reutiliza o golpe 'lasers' (1 raio) e o 'lasers2' (2 raios) na etapa 2
  MOVES.final.find(m => m.id === 'lasers').begin = function (b, s, p) { b.a.track = true; b.a.lys = [p.y]; b.a.off = 0; };
  MOVES.final.find(m => m.id === 'lasers').windupTick = function (b, s, p) { if (b.atk.t < b.atk.windup - 0.28 && p) b.a.lys[0] = p.y; else b.a.track = false; };

  // final: desenho (silhueta -> revelado -> desespero)
  function drawFinal(ctx, b, t) {
    const a = b.a, st = a.stage || 0, h = 215 * (st > 0 ? 1.0 : 0.97); a._h = h;
    const o = a._o || (a._o = { key: 'villain_silhouette', h, weight: 0.9, tele: 1.3, tauntEvery: 3.6, hm: 1 });
    o.h = h; o.alpha = a.alpha != null && a.alpha < 1 ? a.alpha : null;
    o.tint = st === 0 ? null : (st === 1 ? ['#8a3ab0', 0.82] : ['#c0204a', 0.75]);
    o.glow = st === 0 ? ['#ff1a3a', 0.28] : st === 2 ? ['#ff2a2a', 0.55] : ['#a000ff', 0.35];
    o.drawProps = a._pr || (a._pr = (cx, P) => finalProps(cx, b, P));
    if (b.state === 'windup' && a.move && a.move.zoneR) EA.zone(ctx, b, a.move.zoneR[0], a.move.zoneR[1], a.move.zoneR[2], a.move.zoneR[3]);
    const hov = 12 + Math.sin(t * 2.2) * 4; ctx.save(); ctx.translate(0, -hov);
    if (st === 0 && Math.random() < 0.06 + (a.glitch || 0)) { const im = EA.solid('villain_silhouette', Math.random() < 0.5 ? '#ff0033' : '#00e0ff'); if (im) { ctx.globalAlpha = 0.5; const k = h / 169, ox = rnd(-12, 12); ctx.drawImage(im, -84 * k + ox, -168 * k, 169 * k, 169 * k); ctx.globalAlpha = 1; } }
    if (st === 2) ctx.translate(Math.sin(t * 60) * 1.5, 0);
    EA.sprite(ctx, b, t, o); ctx.restore();
  }
  function finalProps(ctx, b, P) {
    const a = b.a, st = a.stage || 0, t = G.Engine.time, k = (a._h || 215) / 169, X = px => (px - 84) * k, Y = py => (py - 168) * k;
    if (a.vulnNow) { EA.text(ctx, b.facing, 'ATACA!', 0, Y(-6) - 14 + Math.sin(t * 10) * 3, { size: 22, color: '#ffe14a', stroke: '#7a1010', lw: 6 }); }
    const eyes = [[X(70), Y(49)], [X(112), Y(48)]];
    if (st === 0) { // olhos vermelhos brilhando (mais forte ao carregar laser)
      const ch = b.state === 'windup' && a.move && /lasers/.test(a.move.id) ? U.clamp(b.atk.t / b.atk.windup, 0, 1) : 0;
      for (const [x, y] of eyes) { ctx.save(); const g = ctx.createRadialGradient(x, y, 1, x, y, 20 + ch * 26); g.addColorStop(0, 'rgba(255,60,60,' + (0.9 + ch * 0.1) + ')'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 20 + ch * 26, 0, 6.283); ctx.fill(); ctx.restore(); }
      return;
    }
    // ----- forma revelada: O GERENTE DO CAOS (procedural, contornos grossos) -----
    const hx = X(90), hy = Y(40), hr = 36 * k * 1.05, des = st === 2, atkG = b.state === 'windup' || b.state === 'attack';
    // camisa/gravata cobrindo o "?" do peito
    D.outlinedPoly(ctx, [[X(60), Y(86)], [X(120), Y(86)], [X(104), Y(150)], [X(76), Y(150)]], '#fff', 4);
    D.outlinedPoly(ctx, [[X(88), Y(90)], [X(97), Y(90)], [X(101), Y(138)], [X(92.5), Y(150)], [X(84), Y(138)]], des ? '#ff1a1a' : '#d01818', 3.5);
    D.outlinedRoundRect(ctx, X(100), Y(104), 20 * k, 11 * k, 3, '#ffe14a', 2.5); EA.text(ctx, b.facing, 'GERENTE', X(110), Y(110), { size: 6, color: '#222', lw: 0, shadow: false });
    // maos (luvas amarelas) - levantam ao atacar
    for (const sd of [-1, 1]) { const raise = atkG ? 26 * k : 0, bob = Math.sin(t * 4 + sd) * 3; D.outlinedCircle(ctx, X(84 + sd * 70), Y(118) - raise + bob, 15 * k, '#ffe14a', 4); }
    // cabeca
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.sin(t * 3) * 0.04 + (des ? Math.sin(t * 40) * 0.03 : 0));
    D.outlinedEllipse(ctx, -hr * 0.98, 4, 7, 11, '#f0b890', 3.5); D.outlinedEllipse(ctx, hr * 0.98, 4, 7, 11, '#f0b890', 3.5);
    D.outlinedEllipse(ctx, 0, 0, hr, hr * 0.98, des ? '#ffa890' : '#f6c8a0', 4.5);
    // cabelo grisalho espetado
    D.outlinedPath(ctx, c => { c.moveTo(-hr, -hr * 0.2); for (let i = 0; i <= 6; i++) { const ang = Math.PI + i / 6 * Math.PI, r = hr * (i % 2 ? 1.05 : 1.24); c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.95 - 4); } c.lineTo(hr, -hr * 0.2); c.quadraticCurveTo(0, -hr * 0.55, -hr, -hr * 0.2); }, '#d8d8e0', 4);
    // headset
    ctx.strokeStyle = D.INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -4, hr * 1.02, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); D.outlinedRoundRect(ctx, -hr * 1.12, -2, 11, 24, 4, '#333', 3); ctx.strokeStyle = D.INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-hr * 1.05, 20); ctx.quadraticCurveTo(-hr * 0.9, hr * 0.7, -hr * 0.35, hr * 0.62); ctx.stroke(); D.outlinedCircle(ctx, -hr * 0.3, hr * 0.62, 5, '#ff3b3b', 2.5);
    // sobrancelhas furiosas + olhos
    const ang = des ? 0.55 : 0.38; for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * hr * 0.4, -hr * 0.18); D.outlinedEllipse(ctx, 0, 0, hr * 0.27, hr * 0.3, '#fff', 3.5); ctx.restore(); ctx.strokeStyle = D.INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sd * hr * 0.75, -hr * (0.55 + ang * 0.35)); ctx.lineTo(sd * hr * 0.12, -hr * (0.55 - ang * 0.18)); ctx.stroke(); ctx.fillStyle = '#ff1a1a'; ctx.beginPath(); ctx.arc(sd * hr * 0.38 - Math.sign(b.facing) * 0, -hr * 0.16, hr * 0.12, 0, 6.283); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sd * hr * 0.38, -hr * 0.16, hr * 0.05, 0, 6.283); ctx.fill(); }
    // sorriso de atendimento (dentes) / grito no desespero
    if (des || atkG) { D.outlinedEllipse(ctx, 0, hr * 0.45, hr * 0.42, hr * (0.3 + 0.08 * Math.sin(t * 25)), '#5a0a14', 4); D.outlinedRect(ctx, -hr * 0.3, hr * 0.28, hr * 0.6, hr * 0.12, '#fff', 2.5); }
    else { D.outlinedPath(ctx, c => { c.moveTo(-hr * 0.5, hr * 0.3); c.quadraticCurveTo(0, hr * 0.85, hr * 0.5, hr * 0.3); c.quadraticCurveTo(0, hr * 0.42, -hr * 0.5, hr * 0.3); }, '#fff', 4); ctx.strokeStyle = D.INK; ctx.lineWidth = 2.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * hr * 0.17, hr * 0.4); ctx.lineTo(i * hr * 0.17, hr * 0.56); ctx.stroke(); } }
    if (des) { ctx.fillStyle = '#7ad4ff'; for (let i = 0; i < 2; i++) { const yy = -hr * 0.9 + ((t * 2 + i * 0.5) % 1) * hr * 0.5; ctx.beginPath(); ctx.ellipse((i ? 1 : -1) * hr * 1.0, yy, 4, 7, 0, 0, 6.283); ctx.fill(); } }
    ctx.restore();
  }

  // ======================= misto: 2 corpos =======================
  const TEAM = ['walter', 'pcp', 'exped', 'comercial'];
  function otherBody(b) { const s = sc(); if (!s) return null; if (b.isMistoPartner) return s.boss; return b.a.partner && !b.a.partner.remove && b.a.partner.state !== 'dead' ? b.a.partner : null; }
  function mistoGate(b, s) { const o = otherBody(b); return !!(o && (o.atk || (o.a.entering))) || b.a.entering; }
  function swapTag(lead, s, who) {
    // `who` perde o lugar: entra o proximo da bancada (visual: nuvem + piscar)
    const other = otherBody(lead) || lead; const used = [lead.a.group, other.a.group]; const free = TEAM.filter(g => !used.includes(g)); if (!free.length) return;
    const next = free[lead.a.benchI++ % free.length]; puff(who.x, who.y - 80, ['#fff', '#ffd400']); who.a.group = next; who.a.swapT = 0.6; who.a._o = null; who.a.next = null; who.a.lastId = null; A.punch(who, 0.35); FX.text(who.x, who.y - who.height - 10, 'TROCA!', { color: '#ffd400', size: 22 }); G.Audio.sfx('pickup');
  }
  function mkPartner(lead, s) {
    const T = G.EnemyTypes.mistoPartner, e = new G.Enemy(T, s.camX + G.W + 90, s.bounds.minY + 60);
    e.isBoss = true; e.isMistoPartner = true; e.superArmor = true; e.maxHp = lead.maxHp; e.hp = lead.hp; e.damage = lead.damage; e.speed = lead.speed; e.height = lead.height; e.rx = 40; e.score = 0; e.a.entering = true; e.a.group = lead.a.team[1]; e.facing = -1; e.bossTick = () => {};
    e.takeHit = function (info, sn) {
      const B = sn.boss; if (!B || B.state === 'dead' || this.state === 'dead') return null; const dmg = Math.max(0, Math.round(info.damage));
      B.hp -= dmg; this.hitFlash = 0.12; B.hitFlash = 0; this.hpBarT = 0; A.punch(this, 0.3); this.kvx += info.dir * info.knockback * 0.25;
      if (B.hp <= 0) { B.hp = 0; B.die(sn, info); return { dealt: dmg, killed: true }; }
      const th = B.type.phases; if (th && B.phase < th.length && B.hp / B.maxHp <= th[B.phase]) { B.phase++; G.Camera.shake(8, 0.4); FX.ring(B.x, B.y - 70, { r2: 160, color: '#ff3b3b', lw: 8 }); G.Audio.sfx('bossAppear'); B.type.onPhase(B, sn, B.phase); }
      return { dealt: dmg, killed: false };
    };
    e.die = function (sn, info) { Object.getPrototypeOf(this).die.call(this, { onEnemyKilled() {} }, info); };
    s.enemies.push(e); lead.a.partner = e; return e;
  }
  G.EnemyTypes.mistoPartner = { id: 'mistoPartner', name: 'Os Quatro Juntos', maxHp: 99999, speed: 78, damage: 12, score: 0, radius: 40, height: 186, draw: drawBoss, ai(e, s, dt) {
    const lead = s.boss; if (!lead || lead.state === 'dead') { e.vx = e.vy = 0; return; }
    e.maxHp = lead.maxHp; e.hp = Math.max(1, lead.hp); e.damage = lead.damage; e.phase = lead.phase; e.speed = lead.speed; const a = e.a;
    if (a.entering) { const tx = s.camX + G.W - 150; e.vx = -240; e.facing = -1; if (e.x <= tx) { a.entering = false; puff(e.x, e.y - 60); } return; }
    if (!a.table) { a.table = b => MOVES[b.a.group]; a.adv = true; a.gate = mistoGate; }
    run(e, s, dt);
  } };

  // ======================= registro dos 10 chefes =======================
  const T0 = (id, name, title, group, hp, dmg, speed, rank, v, intro, defeat) => {
    const t = G.BossTypes[id] = { id, name, title, group, maxHp: hp, speed, damage: dmg, score: 3000 + rank * 400, radius: 42, height: 206 * ((v && v.h) || 1), phases: [0.5], rank, variant: v || null, knockResist: 0.15,
      get intro() { const S = G.Story; return (S && S.bossIntro && S.bossIntro[id]) || intro; }, get defeatLine() { const S = G.Story; return (S && S.bossDefeat && S.bossDefeat[id]) || defeat; },
      setup(b) { b.a.table = bb => MOVES[bb.a.group || bb.type.group]; b.a.adv = /2$/.test(id); if (id !== 'misto' && id !== 'final') b.a.group = group; wrapHit(b); b.scale = 1; },
      draw: drawBoss, ai: run,
      onPhase(b, s, i) { lbl(b, 'MODO TURBO!', '#ff5a5a'); b.a.glowCol = '#ff3b3b'; b.a.armorT = 1.0; if (b.a.move) { b.a.move = null; } G.Anim.punch(b, 0.4); s.bossLine = { text: ['Chega de gentileza!', 'Agora é sério!', 'Você não sabe com quem está falando!'][rank % 3], t: 1.8, x: b.x, y: b.y - b.height - 30 }; } };
    return t;
  };
  /** vulnerabilidade: dano extra (x1.35) na janela pos-golpe grande + armadura curta depois */
  function wrapHit(b) {
    const base = G.Enemy.prototype.takeHit;
    b.takeHit = function (info, s) { if (this.a.vulnNow) { info = Object.assign({}, info, { damage: info.damage * 1.35 }); this.a.armorT = 1.1; } return base.call(this, info, s); };
    b.canBeHit = function () { return this.hp > 0 && this.state !== 'dead' && !(this.introT > 0) && !this.a.invul; };
  }
  const DEF = 'Ok, ok... abri o chamado.';
  T0('walter1', 'Amigos do Walter', 'Os Seguranças da Firma', 'walter', 620, 9, 74, 0, null, 'Walter mandou avisar: o senhor não tem hora marcada!', DEF);
  T0('walter2', 'Amigos do Walter 2', 'Reforço de Terno Preto', 'walter', 680, 11, 80, 1, { h: 1.07, tint: ['#ff2a2a', 0.18], glow: ['#ff3b3b', 0.3] }, 'Agora é pessoal. Walter pediu pra eu te "orientar".', DEF);
  T0('pcp1', 'Colegas do PCP', 'Planilha Viva', 'pcp', 700, 10, 72, 2, null, 'Isso aí não estava no cronograma!', DEF);
  T0('pcp2', 'Colegas do PCP 2', 'Gantt Furioso', 'pcp', 750, 12, 78, 3, { h: 1.07, tint: ['#7a2aff', 0.2], glow: ['#a050ff', 0.3] }, 'Seu pedido foi replanejado... para nunca.', DEF);
  T0('exped1', 'Colegas da Expedição', 'Rei da Doca', 'exped', 760, 12, 70, 4, null, 'Caminhão não espera ninguém!', DEF);
  T0('exped2', 'Colegas da Expedição 2', 'Empilhador Supremo', 'exped', 810, 14, 76, 5, { h: 1.07, tint: ['#ff6a00', 0.2], glow: ['#ffb000', 0.3] }, 'Cuidado com a carga frágil: você!', DEF);
  T0('comercial1', 'Comercial', 'Prometo Tudo', 'comercial', 850, 13, 74, 6, null, 'Eu prometi o prazo? Não prometi nada! (prometi)', DEF);
  T0('comercial2', 'Comercial 2', 'Meta Batida', 'comercial', 900, 15, 80, 7, { h: 1.07, tint: ['#ffd400', 0.18], glow: ['#ffe14a', 0.3] }, 'Fecha comigo ou fecha o olho!', DEF);
  for (const id of ['walter2', 'pcp2', 'exped2', 'comercial2']) { const t = G.BossTypes[id], g = t.group; t.setup = function (b) { b.a.table = bb => MOVES[bb.a.group || bb.type.group]; b.a.adv = true; b.a.group = g; wrapHit(b); b.scale = 1; }; }

  // misto
  const mt = T0('misto', 'Os Quatro Juntos', 'Assembleia do Caos', 'misto', 940, 12, 78, 8, null, 'Reunião de alinhamento: você é a pauta!', 'Encerrando reunião. Ata: apanhamos.');
  mt.phases = [0.66, 0.33];
  mt.setup = function (b) { b.a.team = TEAM.slice(); b.a.group = TEAM[0]; b.a.benchI = 0; b.a.table = bb => MOVES[bb.a.group]; b.a.adv = true; b.a.gate = mistoGate; wrapHit(b); b.a.tagT = 9; };
  mt.onReady = function (b, s) { mkPartner(b, s); };
  mt.pre = function (b, s, dt) {
    const a = b.a; a.tagT -= dt; const o = otherBody(b);
    if (a.tagT <= 0 && !b.atk && o && !o.atk && !o.a.entering) { a.tagT = 10; const who = Math.random() < 0.5 ? b : o; swapTag(b, s, who); }
    return false;
  };
  mt.onPhase = function (b, s, i) { lbl(b, 'TROCA DE TIME!', '#ff5a5a'); b.a.tagT = 0.4; b.a.armorT = 1.0; b.a.move = null; s.bossLine = { text: ['Vamos dividir a pauta!', 'Chamem o time inteiro!'][i - 1] || 'Alinhamento!', t: 1.8, x: b.x, y: b.y - b.height - 30 }; };

  // final
  const ft = T0('final', '???', '???', 'final', 330, 14, 70, 9, null, 'Seu chamado é muito importante para nós...', 'Chamado... encerrado?');
  Object.defineProperty(ft, 'name', { get() { const s = sc(), b = s && s.boss; return b && b.type === ft && b.a.stage > 0 ? REV().name : '???'; } });
  Object.defineProperty(ft, 'title', { get() { const s = sc(), b = s && s.boss; return b && b.type === ft && b.a.stage > 0 ? REV().title : 'O Dono do Caos'; } });
  Object.defineProperty(ft, 'defeatLine', { get() { return REV().defeatLine || 'Chamado... encerrado?'; } });
  Object.defineProperty(ft, 'intro', { get() { return (G.Story && G.Story.bossIntro && G.Story.bossIntro.final) || REV().quote; } });
  ft.height = 215; ft.radius = 46; ft.phases = [0.5]; ft.knockResist = 0.1;
  ft.setup = function (b) { b.a.table = bb => MOVES.final; b.a.group = 'final'; b.a.stage = 0; b.a.adv = true; wrapHit(b); b.scale = 1; b.a.glitch = 0; };
  ft.onReady = function (b, s) { const L = REV().stageLines || []; if (L[0]) s.bossLine = { text: L[0].replace(/^ETAPA \d — /, ''), t: 2.6, x: b.x, y: b.y - b.height - 30 }; };
  ft.pre = function (b, s, dt, p) {
    const a = b.a; if (a.xform == null) return false;
    a.xform += dt; b.vx = b.vy = 0; b.status.stun = 0; if (p) AI.face(b, p);
    const L = REV(), T = a.xdur;
    if (!a.xdone1 && a.xform > T * 0.45) { a.xdone1 = true; a.stage = a.xto; puff(b.x, b.y - 100, ['#a000ff', '#fff', '#ff1a3a']); FX.ring(b.x, b.y - 100, { r1: 20, r2: 320, color: '#fff', lw: 14, life: 0.6 }); s.flash('#fff', 0.45); G.Camera.shake(12, 0.6); G.Audio.sfx('boom'); s.banner(a.xto === 1 ? L.name : 'ETAPA 3', a.xto === 1 ? L.title : 'CHAMADO CRÍTICO', 2.6, '#ff3b3b'); const lines = a.xto === 1 ? L.revealLines : [L.stageLines && L.stageLines[2]]; s.bossLine = { text: ((lines && lines[0]) || L.quote || '').replace(/^ETAPA \d — /, ''), t: 3.2, x: b.x, y: b.y - b.height - 30 }; A.punch(b, 0.5); }
    a.glitch = a.xform < T * 0.45 ? 0.5 : 0; a.alpha = a.xform < T * 0.45 ? 0.6 + 0.4 * Math.sin(a.xform * 50) : 1;
    if (a.xform > T) { a.xform = null; a.invul = false; a.alpha = 1; a.xdone1 = false; a.armorT = 0.6; a.cd = 0; b.cd.attack = 0.8; if (a.xto === 1 && L.revealLines && L.revealLines[1]) s.bossLine = { text: L.revealLines[1], t: 2.6, x: b.x, y: b.y - b.height - 30 }; }
    return true;
  };
  ft.onPhase = function (b, s, i) { lbl(b, b.a.stage === 2 ? 'DESESPERO!' : 'MAIS RÁPIDO!', '#ff5a5a'); b.a.armorT = 1.0; b.a.move = null; };
  ft.onZeroHp = function (b, s) {
    const a = b.a;
    if (a.stage < 2) {
      a.xto = a.stage + 1; a.xform = 0; a.xdur = a.xto === 1 ? 3.0 : 2.2; a.invul = true; a.xdone1 = false; b.hp = b.maxHp; b.phase = 0; b.cancelAttack(); a.move = null; a.atk = null; b.status.stun = 0; b.status.sleepy = 0; b.staggerAcc = 0;
      s.slowmo(0.35, 1.2); s.flash('#fff', 0.3); G.Camera.shake(8, 0.6); G.Audio.sfx('bossAppear'); for (const e of s.enemies) if (e.alive && e.state !== 'dead') e.die(s, { dir: 1 }); return true;
    }
    // derrota final: explosao de tickets/papeis (o resto = nucleo: slow-mo, confete, resultados)
    for (let i = 0; i < 6; i++) setTimeout0(i * 0.12, () => { FX.burst(b.x + rnd(-50, 50), b.y - rnd(40, 160), { n: 12, colors: ['#fff6c8', '#ffffff', '#ff3b3b', '#fff'], speed: 380, life: 1.1, size: 10, gravity: 260, shape: 'rect', up: 120 }); FX.ring(b.x, b.y - 100, { r1: 10, r2: 200, color: '#ffd400', lw: 9, life: 0.45 }); });
    s.flash('#fff', 0.6); G.Camera.shake(16, 1.0); return false;
  };
})();
