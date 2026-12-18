/* G.AI: helpers de IA reutilizaveis para inimigos e chefes.
 * Ataque = windup (antecipacao/telegraph) -> active (impacto, a 75% do total) -> recover. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, C = () => G.Combat;
  const AI = G.AI = {
    player(s) { return s.player && s.player.hp > 0 ? s.player : null; },
    face(e, t) { if (Math.abs(t.x - e.x) > 6) e.facing = t.x > e.x ? 1 : -1; },
    dist(e, t) { return Math.hypot(t.x - e.x, (t.y - e.y) * 1.6); },
    ready(e, name) { return !(e.cd[name] > 0); },
    setCd(e, name, sec) { e.cd[name] = sec; },
    /** vai ate (tx,ty); retorna distancia restante. opts {stopX, stopY} */
    moveTo(e, tx, ty, speed, o = {}) {
      const dx = tx - e.x, dy = ty - e.y, sx = o.stopX != null ? o.stopX : 4, sy = o.stopY != null ? o.stopY : 4;
      e.vx = Math.abs(dx) > sx ? Math.sign(dx) * speed : 0; e.vy = Math.abs(dy) > sy ? Math.sign(dy) * Math.min(speed * 0.75, Math.abs(dy) * 5) : 0;
      return Math.hypot(dx, dy);
    },
    /** aproxima-se do alvo ficando a ~stopX de distancia horizontal */
    approach(e, t, speed, o = {}) {
      const stop = o.stopX != null ? o.stopX : 50, side = o.side || (e.x < t.x ? -1 : 1);
      AI.face(e, t); return AI.moveTo(e, t.x + side * stop, t.y, speed, { stopX: 8, stopY: o.stopY != null ? o.stopY : 8 });
    },
    retreat(e, t, speed) { e.vx = (e.x < t.x ? -1 : 1) * speed; e.vy = 0; AI.face(e, t); },
    /** mantem distancia horizontal entre min e max do alvo */
    keepDistance(e, t, min, max, speed) {
      const dx = t.x - e.x, ad = Math.abs(dx); AI.face(e, t);
      e.vx = ad < min ? -Math.sign(dx) * speed : ad > max ? Math.sign(dx) * speed : 0;
      const dy = t.y - e.y; e.vy = Math.abs(dy) > 10 ? Math.sign(dy) * speed * 0.6 : 0;
      return ad;
    },
    wander(e, dt, speed) {
      const a = e.a; a.wt = (a.wt || 0) - dt; if (a.wt <= 0) { a.wt = U.rand(0.6, 1.6); a.wx = U.rand(-1, 1); a.wy = U.rand(-0.6, 0.6); }
      e.vx = a.wx * speed; e.vy = a.wy * speed;
    },
    /** inicia um ataque */
    start(e, name, windup, active, recover) {
      e.atk = { name, t: 0, windup, active, recover: recover != null ? recover : windup / 3, hit: false, started: false };
      e.atk.total = e.atk.windup + e.atk.active + e.atk.recover; e.vx = e.vy = 0; e.setState('windup');
    },
    /** avanca o ataque. Retorna 'windup'|'impact' (1 frame, quando comeca a fase ativa)|'active'|'recover'|'end'|null */
    tick(e, dt) {
      const a = e.atk; if (!a) return null; a.t += dt; e.vx = e.vy = (a.keepMove ? e.vx : 0);
      if (a.t < a.windup) { e.setState('windup'); return 'windup'; }
      if (a.t < a.windup + a.active) { e.setState('attack'); if (!a.started) { a.started = true; return 'impact'; } return 'active'; }
      if (a.t < a.total) { e.setState('recover'); return 'recover'; }
      e.atk = null; e.setState('idle'); return 'end';
    },
    /** fase 0..1 do ataque atual (para draws): {p, peak, antic, rec} ou null */
    phase(e) { return e.atk ? G.Anim.phase(e.atk.t, e.atk.total) : null; },
    /** acerto corpo-a-corpo na frente do inimigo (1x por ataque se once) */
    meleeHit(e, s, o = {}) {
      const p = AI.player(s); if (!p) return false; if (o.once !== false) { if (e.atk && e.atk.hit) return false; if (e.atk) e.atk.hit = true; }
      const box = { x: e.x + e.facing * (o.ox != null ? o.ox : 40), y: e.y, rx: o.rx || 46, depth: o.ry || 26, z: e.z, zTol: 55 };
      if (!C().overlap(box, p)) return false;
      return C().hit(p, { damage: (o.damage || e.damage), source: e, dir: e.facing, knockback: o.knockback || 200, kz: o.kz || 0, type: 'enemy', pow: o.pow });
    },
    /** IA corpo-a-corpo completa. cfg {speed, range, ry, windup, active, recover, cooldown, hitRx, hitOx, knockback, stopX, damage, dashSpeed} */
    melee(e, s, dt, cfg = {}) {
      const p = AI.player(s), sp = cfg.speed || e.speed;
      if (e.atk) { const ph = AI.tick(e, dt); if (ph === 'impact' || (ph === 'active' && cfg.multiHit)) { AI.meleeHit(e, s, { rx: cfg.hitRx, ox: cfg.hitOx, ry: cfg.ry, damage: cfg.damage, knockback: cfg.knockback, kz: cfg.kz, once: !cfg.multiHit }); G.Anim.punch(e, -0.15); }
        if (ph === 'windup' || ph === 'active') { if (cfg.lunge) e.vx = e.facing * cfg.lunge * (ph === 'active' ? 1 : 0); }
        if (ph === 'end') e.cd.attack = cfg.cooldown || 1; return; }
      if (!p) { e.vx = e.vy = 0; return; }
      const range = cfg.range || 70, ry = cfg.ry || 26, stop = cfg.stopX != null ? cfg.stopX : range * 0.6;
      AI.approach(e, p, sp, { stopX: stop });
      const dx = Math.abs(p.x - e.x), dy = Math.abs(p.y - e.y);
      if (dx < range && dy < ry && e.cd.attack <= 0 && e.canAttack() && p.z < 60) AI.start(e, 'melee', cfg.windup || 0.45, cfg.active || 0.14, cfg.recover);
    },
    /** cria projetil inimigo mirando o alvo. cfg {speed, damage, text, draw, w, life, gravity, vz, z} */
    fire(e, s, cfg = {}) {
      const p = AI.player(s) || { x: e.x + e.facing * 100, y: e.y }, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, sp = cfg.speed || 260;
      return C().shoot(Object.assign({ x: e.x + e.facing * 30, y: e.y, z: cfg.z != null ? cfg.z : 70, vx: dx / d * sp, vy: dy / d * sp * 0.5, owner: 'enemy', w: 18, depth: 20, zTol: 90, damage: e.damage, source: e, life: 3, knockback: 150, type: 'enemy' }, cfg));
    },
    /** IA a distancia: mantem distancia e atira. cfg {min,max,windup,cooldown,speed,text,draw,...} */
    ranged(e, s, dt, cfg = {}) {
      const p = AI.player(s);
      if (e.atk) { const ph = AI.tick(e, dt); if (p) AI.face(e, p); if (ph === 'impact') AI.fire(e, s, cfg); if (ph === 'end') e.cd.attack = cfg.cooldown || 2.2; return; }
      if (!p) { e.vx = e.vy = 0; return; }
      const d = AI.keepDistance(e, p, cfg.min || 220, cfg.max || 320, cfg.moveSpeed || e.speed);
      if (e.cd.attack <= 0 && e.canAttack() && d < (cfg.shootRange || 520) && Math.abs(p.y - e.y) < 90) AI.start(e, 'shoot', cfg.windup || 0.6, 0.1, cfg.recover);
    },
  };
})();
