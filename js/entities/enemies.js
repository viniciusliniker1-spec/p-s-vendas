/* G.EnemyTypes: 6 clientes. ARTE = sprites originais (client_1..4 + client_hit), animados por G.EnemyAnim.
 * IA: telegraph claro (windup >= 0.35s, maior nas fases iniciais), sistema de "fichas": no maximo 2 atacando ao mesmo tempo. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, AI = G.AI, EA = G.EnemyAnim, FX = G.FX;
  G.EnemyTypes = {};
  const sc = () => G.Combat.scene, lv = () => (sc() ? sc().levelIndex : 0);
  /** windup com piso de 0.35s e folga extra nas fases iniciais (mobile) */
  const W = base => Math.max(0.35, base * (1 + Math.max(0, 3 - lv()) * 0.12));
  /** fichas de ataque: no maximo 2 inimigos comuns em windup/attack/recover */
  function tokenOk(e, s) { let n = 0; for (const o of s.enemies) if (o !== e && o.atk && o.state !== 'dead') n++; return n < (lv() >= 3 ? 3 : 2); }
  G.EnemyTokens = { ok: tokenOk };

  /** aperto do "insistente": trava o jogador ~1s, escapa socando botoes (mash) */
  function holdPlayer(e, s, p) {
    if (p.inputLocked || p.hp <= 0) return;
    const I = G.Input; p.inputLocked = true;
    const c = { t: 0, mash: 0, done: false, update(dt) {
      this.t += dt; if (I.pressed('attack') || I.pressed('jump') || I.pressed('dodge')) { this.mash++; G.Anim.punch(p, 0.12); FX.burst(p.x, p.y - 80, { n: 2, colors: ['#fff'], speed: 90, life: 0.25, size: 4, gravity: 0 }); }
      const tx = e.x + e.facing * 38; if (p.state !== 'hurt') p.x += (tx - p.x) * Math.min(1, dt * 8);
      if (this.mash >= 4 || this.t > 0.95 || e.state === 'dead' || e.state === 'hurt' || e.state === 'stun' || e.remove || p.hp <= 0) { p.inputLocked = false; this.done = true; if (this.mash >= 4) FX.text(p.x, p.y - 150, 'SOLTOU!', { color: '#7dffb0', size: 22 }); }
    }, draw(ctx, t) { if (this.done) return; D.text(ctx, 'SEGURADO! APERTE!', p.x, p.y - p.z - 175 + Math.sin(t * 20) * 2, { size: 18, color: '#ffd400', stroke: '#7a1010', lw: 5 }); } };
    s.addController(c);
  }

  /** sprite por tipo */
  const SP = {
    irritado: { key: 'client_1', h: 134 },
    impaciente: { key: 'client_2', h: 140 },
    reclamao: { key: 'client_4', h: 136 },
    confuso: { key: 'client_1', h: 132, tint: ['#8a5cff', 0.36] },
    insistente: { key: 'client_3', h: 138 },
    vip: { key: 'client_4', h: 150, tint: ['#ffc928', 0.3], glow: ['#ffd400', 0.5] },
    juridico: { key: 'client_4', h: 142, tint: ['#2a5cff', 0.34] },
    influencer: { key: 'client_3', h: 136, tint: ['#ff3b9a', 0.34] },
    oculto: { key: 'client_2', h: 132, tint: ['#ffcf1a', 0.5], glow: ['#ffe14a', 0.6] },
  };
  const PROPS = {
    juridico(ctx, e, t, h) { // contrato gigante usado como escudo
      const open = e.state === 'windup' || e.state === 'attack' || e.state === 'recover' || e.state === 'stun' || e.state === 'hurt', k = open ? 1 : 0; ctx.save(); ctx.translate(open ? 6 : 32, open ? -h * 0.62 : -62 + Math.sin(t * 5) * 2); ctx.rotate(open ? -0.9 : 0.04);
      D.outlinedRoundRect(ctx, -20, -40, 40, 78, 4, '#fff', 4); D.outlinedRect(ctx, -20, -40, 40, 13, '#2a5cff', 3); for (let i = 0; i < 5; i++) { ctx.fillStyle = '#a8b0c8'; ctx.fillRect(-13, -20 + i * 9, i === 4 ? 14 : 26, 3.5); } D.outlinedCircle(ctx, 9, 27, 8, '#ff334b', 2.5); ctx.restore();
    },
    oculto(ctx, e, t, h) { D.outlinedRoundRect(ctx, -4, -h * 0.87, 44, 12, 5, '#1a1020', 3); EA.text(ctx, e.facing, '?', 0, -h - 18 + Math.sin(t * 6) * 4, { size: 32, color: '#ffe14a', lw: 6 }); for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i * 0.33) % 1; D.outlinedStar(ctx, -28 + i * 28, -30 - k * 90, 6 * (1 - k) + 1, 3 * (1 - k), 5, '#fff6a8', 1.5, t * 4); } },
    influencer(ctx, e, t, h) { const on = Math.floor(t * 2.5) % 2; ctx.save(); ctx.translate(0, -h - 20); D.outlinedRoundRect(ctx, -34, -11, 68, 22, 6, '#ff334b', 3.5); if (on) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-23, 0, 4.5, 0, 7); ctx.fill(); } EA.text(ctx, e.facing, 'AO VIVO', 5, 1, { size: 13, color: '#fff', lw: 0, shadow: false }); ctx.restore(); if (e.state === 'windup') { const k = U.clamp(e.atk.t / e.atk.windup, 0, 1); ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * k; D.outlinedStar(ctx, 34, -h * 0.72, 10 + 16 * k, 5 + 5 * k, 8, '#fff', 3, t * 5); ctx.restore(); } },
    irritado(ctx, e, t, h) { if (e.state === 'windup') { const k = Math.sin(t * 40) * 2; ctx.strokeStyle = '#e8201c'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const a of [0.3, 1.3]) { ctx.beginPath(); ctx.moveTo(22 + Math.cos(a) * 4, -h * 0.9 - Math.sin(a) * 4 + k); ctx.lineTo(22 + Math.cos(a) * 14, -h * 0.9 - Math.sin(a) * 14 + k); ctx.stroke(); } } },
    impaciente(ctx, e, t, h) {
      const cx = 26, cy = -h - 18, r = 15; D.outlinedCircle(ctx, cx, cy, r, '#fff', 3); D.outlinedCircle(ctx, cx, cy - r - 2, 3, '#ff8a00', 2);
      ctx.strokeStyle = '#140a1e'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t * 7) * 10, cy + Math.sin(t * 7) * 10); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 7); ctx.stroke();
      if (e.state === 'idle' || e.state === 'walk') { const tap = Math.abs(Math.sin(t * 14)); ctx.strokeStyle = '#ff8a00'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(30, -4, 10 + tap * 5, -1, 0.1); ctx.stroke(); }
    },
    reclamao(ctx, e, t, h, P) { const a = e.atk; if (a && e.state === 'windup') { const k = U.clamp(a.t / a.windup, 0, 1); EA.bubble(ctx, e.facing, 30, -h * 0.98 - 8 - k * 4, e.a.word || '!!', { size: 12, k: 0.4 + 0.6 * U.ease75(k), w: Math.max(60, (e.a.word || '').length * 8) }); } },
    confuso(ctx, e, t, h) {
      const y = -h - 22 + Math.sin(t * 4) * 3; ctx.save(); ctx.translate(0, y); ctx.rotate(Math.sin(t * 3) * 0.2); D.text(ctx, '?', 0, 0, { size: 34, color: '#ffe14a', stroke: '#3a1a6a', lw: 6 }); ctx.restore();
      for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; D.outlinedStar(ctx, Math.cos(a) * 26, -h - 4 + Math.sin(a) * 6, 5, 2.5, 5, '#fff', 2, a); }
    },
    insistente(ctx, e, t, h) {
      const ring = (t * 0.7) % 1; if (e.state === 'windup' || ring < 0.5) { const k = e.state === 'windup' ? 1 : U.peak75(ring / 0.5); EA.bubble(ctx, e.facing, 24, -h - 14, 'ALÔ?', { size: 14, k: 0.5 + 0.5 * k, color: '#2a6ad0' }); }
      ctx.strokeStyle = '#3a8aff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 2; i++) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 16 + i); ctx.beginPath(); ctx.arc(28, -h * 0.76, 9 + i * 6, -0.9, 0.9); ctx.stroke(); } ctx.globalAlpha = 1;
    },
    vip(ctx, e, t, h) {
      const y = -h * 0.81, x = -3; ctx.save(); ctx.translate(x, y);
      D.outlinedRoundRect(ctx, -29, -8, 25, 15, 6, '#0c0c12', 3); D.outlinedRoundRect(ctx, 4, -8, 25, 15, 6, '#0c0c12', 3); ctx.strokeStyle = D.INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-5, -3); ctx.lineTo(5, -3); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-24, -5, 7, 3); ctx.fillRect(9, -5, 7, 3); ctx.restore();
      for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i * 0.33) % 1; D.outlinedStar(ctx, -34 + i * 32, -h * (0.35 + i * 0.25) - k * 14, 5 * (1 - k) + 2, 2, 4, '#fff6a8', 1.5, t * 3); }
    },
  };
  function buildOpts(e, id) {
    const c = SP[id], o = { key: c.key, h: c.h, weight: 0, tint: c.tint, glow: c.glow, tele: 1 };
    o.drawProps = (ctx, P, useHit) => {
      const t = G.Engine.time; if (!useHit && PROPS[id]) PROPS[id](ctx, e, t, c.h, P);
      if (e.strong) { // marca de "forte": estrela vermelha pulsando + aura vermelha
        D.outlinedStar(ctx, -26, -c.h - 6 + Math.sin(t * 8) * 2, 10 + Math.sin(t * 10) * 1.5, 5, 5, '#ff3b2a', 2.5, t * 2);
      }
    };
    if (id === 'confuso') o.idleFn = (P, t) => { P.rot += Math.sin(t * 2.4) * 0.07; };
    if (id === 'impaciente') o.idleFn = (P, t) => { const tap = Math.abs(Math.sin(t * 14)); P.oy -= tap * 3; P.rot += Math.sin(t * 7) * 0.025; };
    return o;
  }
  function drawClient(ctx, e, t, id) {
    const o = e.a._o || (e.a._o = buildOpts(e, id));
    o.glow = e.strong ? ['#ff2a2a', 0.6] : SP[id].glow;
    if (e.state === 'windup' && id !== 'reclamao') EA.zone(ctx, e, id === 'insistente' ? 44 : 40, id === 'confuso' ? 70 : 50, 18, id === 'insistente' ? '#3a8aff' : '#ff2a2a');
    EA.sprite(ctx, e, t, o);
    const F = { irritado: ['#8b9a4a', '#f0b98a'], vip: ['#fff', '#e8b47e'], confuso: ['#8a72c8', '#e0b0c0'], insistente: ['#2a7ae0', '#f0b98a'], impaciente: ['#c8387a', '#ffcfa0'], juridico: ['#cfdcff', '#d8b4b4'] }[id];
    if (F && e.atk && (e.state === 'attack' || (e.state === 'recover' && e.atk.t < e.atk.windup + e.atk.active + 0.07)) && !(e.a.spin)) { // soco esticado
      const two = id === 'insistente' ? [-10, 12] : [0], u = id === 'impaciente' ? Math.abs(Math.sin(e.atk.t * 24)) : 1; for (const dy of two) { const y = -78 + dy, L = 40 + 34 * u; D.limb(ctx, 22, y + 4, 22 + L, y, 13, F[0], 3.5); D.outlinedCircle(ctx, 28 + L, y, 13, F[1], 4); if (!two[1]) { ctx.strokeStyle = D.INK; ctx.lineWidth = 2.5; for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(34 + L, y + i * 6); ctx.lineTo(40 + L, y + i * 6); ctx.stroke(); } } }
    }
  }

  /** nucleo: aproxima (ou espera em anel enquanto sem ficha), ataca com windup/impact/recover */
  function fight(e, s, dt, c) {
    const p = AI.player(s), a = e.a;
    if (e.atk) {
      const ph = AI.tick(e, dt); if (p && ph === 'windup' && e.atk.t < e.atk.windup * 0.55) AI.face(e, p);
      if (c.onPhase) c.onPhase(e, s, ph, dt, p);
      if (ph === 'end') { e.superArmor = false; if (c.onEnd && c.onEnd(e, s, p)) return; e.cd.attack = (c.cooldown || 1.1) * U.rand(0.9, 1.25); }
      return;
    }
    e.superArmor = false;
    if (!p) { e.vx = e.vy = 0; return; }
    const dx = Math.abs(p.x - e.x), dy = Math.abs(p.y - e.y);
    if (c.move) { if (c.move(e, s, dt, p, dx, dy)) return; }
    const go = e.cd.attack <= 0 && e.canAttack() && tokenOk(e, s);
    if (go) {
      const run = dx > 210 && c.runMul ? c.runMul : 1;
      AI.approach(e, p, e.speed * run, { stopX: c.range * 0.55 });
      if (dx < c.range && dy < (c.ry || 26) && p.z < 60) c.start(e, s, p);
    } else {
      AI.keepDistance(e, p, c.waitMin || 120, c.waitMax || 210, e.speed * 0.8);
      e.vy += Math.sin(G.Engine.time * 1.4 + (a.seed || 0)) * 40;
    }
  }
  const melee = (e, s, o = {}) => AI.meleeHit(e, s, Object.assign({ rx: 48, ox: 42, ry: 26 }, o));

  function reg(id, name, st, ai, extra) {
    G.EnemyTypes[id] = Object.assign({ id, name, radius: 22, height: SP[id].h, init(e) { e.a.seed = Math.random() * 10; if (e.strong) e.scale *= 1.08; }, draw: (ctx, e, t) => drawClient(ctx, e, t, id), ai }, st, extra);
  }

  // ---- irritado: corre e soca; forte encadeia 2o soco ----
  // ---- juridico: bloqueia de frente. Quebre com chute carregado, voadora, ou ataque pelas costas ----
  reg('juridico', 'Cliente Jurídico', { maxHp: 52, speed: 78, damage: 9, score: 210, posture: 60,
    blocks(e, info) { if (info.gb || info.hitKill || info.type === 'bowl' || e.dizzy > 0 || !['idle', 'walk'].includes(e.state)) return false; return info.dir === -e.facing; } }, (e, s, dt) => fight(e, s, dt, {
    range: 70, cooldown: 1.5, waitMin: 90, waitMax: 170,
    start(e) { AI.start(e, 'bash', W(0.62), 0.16, 0.6); },
    onPhase(e, s, ph) { if (ph === 'impact') { melee(e, s, { damage: e.damage, knockback: 300, rx: 52, ox: 48 }); G.Anim.punch(e, -0.18); } if (ph === 'impact' || ph === 'active') e.vx = e.facing * 190; },
  }));

  // ---- cliente oculto: nao ataca, so foge. Pegue antes que saia da loja! ----
  reg('oculto', 'Cliente Oculto', { maxHp: 58, speed: 205, damage: 0, score: 900, posture: 60, knockResist: 0.6 }, (e, s, dt) => {
    const p = AI.player(s), a = e.a; a.t = (a.t || 0) + dt; if (!p) return; if (a.t > 12) { e.vx = (a.dir || (a.dir = e.x > s.camX + 480 ? 1 : -1)) * 330; e.facing = a.dir; if (a.t > 14.5) { e.remove = true; FX.text(e.x, e.y - 160, 'FUGIU!', { color: '#fff', size: 24 }); } return; }
    if (a.t > 1.2 && (a.c = (a.c || 0) - dt) <= 0) { a.c = 2.6; s.spawnItem('coin', e.x, e.y); }
    const dx = e.x - p.x, near = Math.abs(dx) < 250; if (near || !a.go) { const L = s.camX + 90, R = s.camX + G.W - 90; a.go = [near ? (e.x > R - 70 ? L + 220 : e.x < L + 70 ? R - 220 : e.x + Math.sign(dx || 1) * 220) : U.rand(L, R), U.clamp(p.y > 430 ? 356 + Math.random() * 40 : 505 - Math.random() * 40, s.bounds.minY, s.bounds.maxY)]; }
    if (Math.abs(a.go[0] - e.x) < 16) { a.go = null; a.rest = 0.55; } if ((a.rest = (a.rest || 0) - dt) > 0) { e.vx = e.vy = 0; AI.face(e, p); return; } AI.moveTo(e, a.go[0], a.go[1], e.speed); if (Math.abs(e.vx) > 5) e.facing = Math.sign(e.vx);
  });

  // ---- influencer: transmite ao vivo e deixa os outros mais rapidos. Prioridade maxima! ----
  const TAGS = ['#EXPOSED', '1 ESTRELA!', '#CANCELADO', 'MARQUEM ELES!'];
  reg('influencer', 'Cliente Influencer', { maxHp: 40, speed: 96, damage: 7, score: 230, posture: 34 }, (e, s, dt) => {
    for (const o of s.enemies) if (o !== e && o.hp > 0 && o.type.id !== 'influencer' && !o.isBoss && Math.abs(o.x - e.x) < 420) o.buffT = 0.3;
    fight(e, s, dt, { range: 0, cooldown: 2.6, move(e, s, dt, p, dx, dy) { if (e.cd.attack <= 0 && e.canAttack() && tokenOk(e, s) && dx < 420 && dy < 90) { e.a.word = U.pick(TAGS); AI.start(e, 'post', W(0.7), 0.1, 0.3); return true; } AI.keepDistance(e, p, 210, 320, e.speed); e.vy += Math.sin(G.Engine.time * 1.7 + e.a.seed) * 50; return true; },
      onPhase(e, s, ph) { if (ph === 'impact') { G.Audio.sfx('throw'); for (const k of [-0.25, 0.25]) AI.fire(e, s, Object.assign(balloon(e.a.word, e.damage), { x: e.x + e.facing * 34, z: 88, speed: 250 })).vy += k * 220; } }, start() { } });
  });

  // ---- irritado: corre e soca; forte encadeia 2o soco ----
  reg('irritado', 'Cliente Irritado', { maxHp: 36, speed: 92, damage: 8, score: 100 }, (e, s, dt) => fight(e, s, dt, {
    range: 62, runMul: 1.55, cooldown: 1.15,
    start(e) { e.a.chain = false; AI.start(e, 'punch', W(0.5), 0.14); },
    onPhase(e, s, ph) { if (ph === 'impact') { melee(e, s, { damage: e.damage, knockback: 230 }); G.Anim.punch(e, -0.18); } if (ph === 'impact' || ph === 'active') e.vx = e.facing * 140; },
    onEnd(e, s) { if (e.strong && !e.a.chain) { e.a.chain = true; AI.start(e, 'punch2', 0.38, 0.14); return true; } },
  }));

  // ---- impaciente: rapido, rajadas de golpes curtos ----
  reg('impaciente', 'Cliente Impaciente', { maxHp: 28, speed: 135, damage: 6, score: 120 }, (e, s, dt) => fight(e, s, dt, {
    range: 58, runMul: 1.2, cooldown: 0.75, waitMin: 90, waitMax: 170,
    start(e) { e.a.jab = 0; AI.start(e, 'flurry', W(0.38), 0.42, 0.18); },
    onPhase(e, s, ph, dt) {
      if (ph === 'impact' || ph === 'active') { e.vx = e.facing * 70; e.a.jab -= dt; if (e.a.jab <= 0) { e.a.jab = 0.14; G.Anim.punch(e, -0.2); melee(e, s, { damage: e.damage * 0.8, knockback: 140, once: !e.strong ? true : false, rx: 44, ox: 36 }); FX.burst(e.x + e.facing * 46, e.y - 74, { n: 3, colors: ['#fff', '#ffd400'], speed: 150, life: 0.2, size: 4, shape: 'spark', gravity: 0 }); } }
    },
  }));

  // ---- reclamao: mantem distancia, joga baloes de fala ----
  const WORDS = ['RECLAMAÇÃO!', 'PROCON!', 'CADÊ MEU PEDIDO?', 'QUERO FALAR COM O GERENTE!'];
  function balloon(word, dmg) {
    return {
      damage: dmg, w: 34, depth: 22, zTol: 80, speed: 215, life: 3.2, type: 'enemy', knockback: 150,
      draw(ctx, pr, t) { // texto SEM espelhar: o render do projetil espelha por dir, entao contra-espelha
        ctx.scale(pr.dir, 1); const bob = Math.sin(pr.age * 9) * 2, wd = Math.max(70, word.length * 8.5 + 16);
        ctx.save(); ctx.rotate(Math.sin(pr.age * 7) * 0.06); ctx.translate(0, -22 + bob); EA.bubble(ctx, 1, 0, 0, word, { size: 12, w: wd, h: 28 }); ctx.restore();
      },
    };
  }
  reg('reclamao', 'Cliente Reclamão', { maxHp: 30, speed: 80, damage: 7, score: 140 }, (e, s, dt) => fight(e, s, dt, {
    range: 0, cooldown: 2.3, runMul: 1,
    move(e, s, dt, p, dx, dy) {
      if (!(e.cd.attack <= 0 && e.canAttack() && tokenOk(e, s) && dx < 560 && dy < 100)) { AI.keepDistance(e, p, 230, 330, e.speed); e.vy += Math.sin(G.Engine.time * 1.3 + e.a.seed) * 35; return true; }
      AI.keepDistance(e, p, 230, 330, e.speed);
      if (dx >= 200 && dx <= 360) { e.a.word = U.pick(WORDS); AI.start(e, 'shoot', W(0.62), 0.1, 0.25); return true; }
      return true;
    },
    onPhase(e, s, ph) {
      if (ph === 'impact') {
        const w = e.a.word || 'PROCON!', spreads = e.strong ? [-0.22, 0, 0.22] : [0]; G.Anim.punch(e, -0.15); G.Audio.sfx('throw');
        for (const k of spreads) { const b = balloon(w, e.damage); AI.fire(e, s, Object.assign(b, { x: e.x + e.facing * 34, z: 90 })).vy += k * 220; }
      }
    },
    start() {},
  }));

  // ---- confuso: imprevisivel (zigue-zague, soco no ar, giro tonto) ----
  reg('confuso', 'Cliente Confuso', { maxHp: 30, speed: 90, damage: 6, score: 110 }, (e, s, dt) => fight(e, s, dt, {
    range: 70, cooldown: 1.0, waitMin: 80, waitMax: 200,
    move(e, s, dt, p, dx, dy) {
      const a = e.a; a.zz = (a.zz || 0) + dt; a.mt = (a.mt || 0) - dt;
      if (a.mt <= 0) { a.mt = U.rand(0.7, 1.7); a.mode = U.pick(['zig', 'zig', 'dizzy', 'away', 'zig']); a.dir = U.pick([-1, 1]); }
      if (a.mode === 'dizzy') { e.vx = e.vy = 0; return true; }
      if (a.mode === 'away') { e.vx = -Math.sign(p.x - e.x) * e.speed * 0.6; e.vy = Math.sin(a.zz * 6) * e.speed * 0.5; e.facing = Math.sign(e.vx) || e.facing; return true; }
      if (a.mode === 'zig' && !(e.cd.attack <= 0 && dx < 110)) { AI.face(e, p); e.vx = Math.sign(p.x - e.x) * e.speed * 0.75; e.vy = Math.sin(a.zz * 5.5) * e.speed * 0.9; return true; }
      return false;
    },
    start(e, s, p) {
      const spin = Math.random() < 0.45; e.a.spin = spin;
      if (!spin && Math.random() < 0.3) e.facing = -e.facing; // soca o ar
      e.a.pose = spin ? { w: 'crouch', a: 'spin' } : null; AI.start(e, spin ? 'spin' : 'wild', W(spin ? 0.6 : 0.5), spin ? 0.4 : 0.14);
    },
    onPhase(e, s, ph) { if (ph === 'impact' || (ph === 'active' && e.a.spin && Math.floor(e.atk.t * 12) % 3 === 0)) { if (e.a.spin) { if (e.atk) e.atk.hit = false; melee(e, s, { rx: 64, ox: 0, damage: e.damage, knockback: 200 }); } else melee(e, s, { damage: e.damage, knockback: 200 }); } },
    onEnd(e) { e.a.pose = null; },
  }));

  // ---- insistente: mais vida, agarra e segura brevemente ----
  reg('insistente', 'Cliente Insistente', { maxHp: 70, speed: 78, damage: 10, score: 180, posture: 70, knockResist: 0.75 }, (e, s, dt) => fight(e, s, dt, {
    range: 66, cooldown: 1.7, waitMin: 110, waitMax: 190,
    start(e) { AI.start(e, 'grab', W(0.58), 0.14, 0.95); e.atk.keepMove = false; },
    onPhase(e, s, ph, dt, p) {
      if (ph === 'impact') { G.Anim.punch(e, -0.15); if (melee(e, s, { rx: 46, ox: 40, damage: e.damage, knockback: 40 }) && p) holdPlayer(e, s, p); }
      if (ph === 'recover' || ph === 'active') e.vx = 0;
    },
  }));

  // ---- vip: duro e agressivo; super armor nos golpes "touro" ----
  reg('vip', 'Cliente VIP', { maxHp: 95, speed: 110, damage: 13, score: 260, radius: 26, posture: 95, knockResist: 0.7 }, (e, s, dt) => fight(e, s, dt, {
    range: 72, runMul: 1.35, cooldown: 0.85,
    start(e) {
      if (Math.random() < 0.5) { e.a.bull = true; e.a.pose = { w: 'lean', a: 'charge' }; e.superArmor = true; AI.start(e, 'bull', W(0.5), 0.3, 0.3); e.atk.armor = true; }
      else { e.a.bull = false; e.a.pose = null; AI.start(e, 'jab', W(0.4), 0.14); }
    },
    onPhase(e, s, ph) {
      if (e.a.bull) { e.superArmor = true; if (ph === 'impact') melee(e, s, { rx: 56, ox: 46, damage: e.damage * 1.25, knockback: 320, kz: 180 }); if (ph === 'impact' || ph === 'active') e.vx = e.facing * 260; }
      else if (ph === 'impact') { melee(e, s, { damage: e.damage, knockback: 240 }); G.Anim.punch(e, -0.18); }
    },
    onEnd(e) { e.superArmor = false; e.a.pose = null; },
  }));
})();
