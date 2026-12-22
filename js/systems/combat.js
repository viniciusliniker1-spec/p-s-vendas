/* G.Combat: dano, hitboxes, projeteis, rebatida, combo e energia. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, FX = G.FX;
  const C = G.Combat = {
    scene: null, HITKILL_BOSS_DAMAGE: 0.15, shotMul: 1, shotMove: 'poder',
    combo: { count: 0, timer: 0, max: 0 },
    reset() { this.combo.count = 0; this.combo.timer = 0; this.combo.max = 0; this.shotMul = 1; },
    update(dt) { const c = this.combo; if (c.timer > 0) { c.timer -= dt; if (c.timer <= 0) c.count = 0; } },
    addEnergy(n) {
      const p = this.scene && this.scene.player; if (!p || p.energyLock > 0 || p.energy >= 100) return;
      p.energy = Math.min(100, p.energy + n * (1 + 0.3 * G.Perks.n('hora')) * (1 + G.Style.rank * 0.08));
      if (p.energy >= 100) { G.Audio.sfx('specialReady'); FX.text(p.x, p.y - p.height - 30, 'ESPECIAL PRONTO!', { color: '#ffd400', size: 20 }); FX.ring(p.x, p.y - 70, { r1: 20, r2: 110, color: '#ffd400', lw: 8 }); }
    },
    registerHit() {
      const c = this.combo; c.count++; c.timer = 2.4; if (c.count > c.max) c.max = c.count; G.HUD.comboPop();
      if (c.count >= 10 && c.count % 10 === 0) { const s = this.scene, b = c.count * 20; s.addScore(b); FX.text(s.player.x, s.player.y - 175, 'COMBO x' + c.count + '!', { color: '#ff8a00', size: 27, life: 1.1 }); }
    },
    targets(owner) {
      const s = this.scene, out = [];
      if (owner === 'player') { for (const e of s.enemies) out.push(e); if (s.boss) out.push(s.boss); for (const p of s.props) if (p.breakable) out.push(p); } else out.push(s.player);
      return out;
    },
    overlap(b, t) { return Math.abs(b.x - t.x) < b.rx + t.rx && Math.abs(b.y - t.y) < (b.depth || 28) + t.dy && Math.abs((b.z || 0) - t.z) < (b.zTol || 70); },
    /** hit(alvo, o): alem do dano, aplica postura (ate ficar tonto), impacto em camadas e estilo. */
    hit(target, o) {
      const s = this.scene; if (!target || !s) return false;
      const toP = target === s.player;
      if (toP && target.dodging && target.hp > 0) { target.perfect(s, o.source); return false; }
      if (!target.canBeHit(o)) return false;
      const src = o.source || null; let dir = o.dir; if (dir == null) dir = src ? (target.x >= src.x ? 1 : -1) : 1;
      let dmg = o.damage || 0, crit = false; const heavy = !!(o.heavy || o.pow || o.hitKill);
      if (!toP && !o.raw) {
        dmg *= s.player.damageMul(); const pc = 0.1 * G.Perks.n('critico');
        if (!target.isProp && s.player.counterT > 0 && !o.quiet && o.type !== 'bowl') { dmg *= 2; crit = true; s.player.counterT = 0; FX.text(target.x, target.y - target.height - 34, 'CONTRA-ATAQUE!', { color: '#00e5ff', size: 24, life: 1 }); }
        else if (pc && Math.random() < pc) { dmg *= 2; crit = true; }
        if (target.state === 'air') dmg *= Math.max(0.45, 1 - 0.07 * (target.juggle || 0));
      }
      if (o.hitKill) { if (target.isBoss) dmg = Math.max(0, Math.min(target.maxHp * this.HITKILL_BOSS_DAMAGE, target.hp - 1)); else if (target.maxHp != null && !target.isProp) dmg = target.hp; }
      const res = target.takeHit({ damage: dmg, dir, knockback: o.knockback != null ? o.knockback : 170, kz: o.kz || 0, status: o.status, stagger: o.stagger, hitKill: o.hitKill, type: o.type, source: src, knockdown: o.knockdown, posture: o.posture != null ? o.posture : (o.quiet ? 0 : 7), gb: o.gb || o.hitKill, heavy, slam: o.slam }, s);
      if (!res) return false;
      const hp = target.hitPos();
      if (res.blocked) { FX.hit(hp.x - dir * 24, hp.y, 0.8, -dir, '#9ec9ff'); FX.text(hp.x, hp.y - 50, 'BLOQUEOU!', { color: '#9ec9ff', size: 17, life: 0.6 }); G.Audio.sfx('block'); s.freeze(0.05); if (src === s.player) src.kvx = -dir * 180; return true; }
      if (!o.quiet) {
        const pw = res.killed ? 1.5 : heavy ? 1.25 : 0.85;
        if (res.dealt > 0 || !target.isBoss) FX.dmg(target, hp.x, hp.y - 24, res.dealt, { color: toP ? '#ff6b6b' : crit ? '#00e5ff' : '#fff', crit });
        FX.hit(hp.x - dir * 10, hp.y + U.rand(-10, 10), pw, dir, toP ? '#ff5a5a' : null);
        if ((heavy || res.killed) && !toP && !target.isProp && Math.random() < 0.3) FX.pow(hp.x - dir * 10, hp.y - 20, o.word, res.killed ? 1.25 : 1);
        if (!o.nosfx) G.Audio.hit(target.isBoss ? 2 : heavy || res.killed ? 1 : 0, o.type === 'magic');
        s.freeze(o.stop != null ? o.stop : res.killed ? 0.085 : heavy ? 0.07 : 0.04);
        const sh = o.shake != null ? o.shake : res.killed ? 6 : heavy ? 5 : 2; if (sh) G.Camera.shake(sh, 0.18, dir);
        if (heavy || res.killed) G.View.punch(res.killed ? 0.045 : 0.03, hp.x - s.camX, hp.y);
      }
      if (!toP && !target.isProp) {
        this.registerHit(); if (!o.quiet) G.Style.add(o.move || this.shotMove, heavy ? 4.6 : 2.6);
        if (!o.noEnergy) this.addEnergy(o.energy != null ? o.energy : (res.killed ? 3 : 1.35)); s.addScore(5 * G.Style.mul());
      }
      if (toP) { this.combo.count = 0; this.combo.timer = 0; G.Style.hurt(); }
      return true;
    },
    hitArea(box, o, owner = 'player', filter) {
      let n = 0; for (const t of this.targets(owner)) { if ((!filter || filter(t)) && this.overlap(box, t) && this.hit(t, Object.assign({}, o, { dir: o.dir != null ? o.dir : (t.x >= box.x ? 1 : -1) }))) n++; } return n;
    },
    hitAll(o, owner = 'player', filter) {
      const s = this.scene; let n = 0;
      for (const t of this.targets(owner)) { if (t.isProp || (filter && !filter(t))) continue; if (owner === 'player' && (t.x < s.camX - 40 || t.x > s.camX + G.W + 40)) continue; if (this.hit(t, Object.assign({ dir: t.x >= s.player.x ? 1 : -1 }, o))) n++; }
      return n;
    },
    /** golpe corporal devolve projeteis inimigos: "devolvido ao remetente" */
    reflect(p, box) {
      const s = this.scene; let n = 0;
      for (const pr of s.projectiles) {
        if (pr.owner !== 'enemy' || pr.dead || pr.w > 42 || Math.abs(pr.x - box.x) > box.rx + pr.w + 22 || Math.abs(pr.y - p.y) > 46) continue;
        const k = 1 + G.Perks.n('devolucao'), src = pr.source, tx = src && src.hp > 0 ? src : null, sp = Math.max(560, Math.hypot(pr.vx, pr.vy) * 1.9);
        const dx = tx ? tx.x - pr.x : p.facing * 300, dy = tx ? tx.y - pr.y : 0, d = Math.hypot(dx, dy) || 1;
        Object.assign(pr, { owner: 'player', vx: dx / d * sp, vy: dy / d * sp, life: 1.6, damage: Math.max(16, pr.damage * 1.8) * k, source: p, pierce: 0, onUpdate: null, knockback: 420, kz: 300, hit: { heavy: true, posture: 40, move: 'devolucao', gb: true }, reflected: true }); pr.hitSet.clear(); n++;
        FX.hit(pr.x, pr.y - pr.z, 1.3, p.facing, '#38e54d');
      }
      if (n) { G.Audio.sfx('parry'); FX.text(p.x + p.facing * 30, p.y - 170, 'DEVOLVIDO!', { color: '#38e54d', size: 26, life: 1 }); s.freeze(0.09); this.addEnergy(8); G.Style.add('devolucao', 12); G.View.punch(0.05, p.x - s.camX, p.y - 80); }
      return n;
    },
    shoot(o) { const p = new C.Projectile(o); this.scene.addProjectile(p); return p; },
    Projectile: class {
      constructor(o) {
        Object.assign(this, { z: 0, vx: 0, vy: 0, vz: 0, w: 16, depth: 18, zTol: 120, damage: 5, pierce: 0, life: 2, owner: 'player', age: 0, gravity: 0, knockback: 170, hitSet: new Map(), dead: false, dir: 1, isProj: true, phase: 'out', travelled: 0 }, o);
        this.dir = o.dir != null ? o.dir : (this.vx < 0 ? -1 : 1);
        if (this.owner === 'player') { this.damage *= C.shotMul * (1 + 0.25 * G.Perks.n('brinde')); this.mv = C.shotMove; }
      }
      update(dt, s) {
        this.age += dt; this.life -= dt; if (this.life <= 0) return this.die();
        if (this.onUpdate) this.onUpdate(this, dt);
        if (this.returnTo) {
          if (this.phase === 'out' && this.travelled > this.maxDist) { this.phase = 'back'; this.hitSet.clear(); }
          if (this.phase === 'back') { const r = this.returnTo, dx = r.x - this.x, dy = r.y - this.y, d = Math.hypot(dx, dy) || 1, sp = this.backSpeed || 520; this.vx = dx / d * sp; this.vy = dy / d * sp; if (d < 34) return this.die(true); }
        }
        this.vz -= this.gravity * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.travelled += Math.hypot(this.vx, this.vy) * dt;
        if (this.z < 0 && this.gravity) { this.z = 0; if (!this.bounce) return this.die(); this.vz = -this.vz * 0.5; }
        if (this.x < s.camX - 350 || this.x > s.camX + G.W + 350) return this.die(true);
        const box = { x: this.x, y: this.y, rx: this.w, depth: this.depth, z: this.z, zTol: this.zTol };
        for (const t of C.targets(this.owner)) {
          const last = this.hitSet.get(t); if (last !== undefined && (!this.hitInterval || this.age - last < this.hitInterval)) continue;
          if (!C.overlap(box, t)) continue;
          const o = Object.assign({ damage: this.damage, source: this.source || null, dir: this.vx !== 0 ? (this.vx > 0 ? 1 : -1) : this.dir, knockback: this.knockback, kz: this.kz, status: this.status, type: this.type, stagger: this.stagger, stop: this.stop, shake: this.shake, pow: this.pow, move: this.mv, posture: this.owner === 'player' ? (this.hitInterval ? 4 : 9) : 0 }, this.hit);
          if (C.hit(t, o)) { this.hitSet.set(t, this.age); if (this.onHit) this.onHit(this, t); if (this.hitInterval) continue; if (this.pierce > 0) this.pierce--; else return this.die(); }
          else if (this.owner === 'enemy' && this.dead) return;
        }
      }
      die(silent) { if (this.dead) return; this.dead = true; if (this.onDie) this.onDie(this, silent); if (!silent && this.owner === 'enemy') FX.burst(this.x, this.y - this.z, { n: 6, colors: ['#fff', '#d9c8ff'], speed: 120, life: 0.3, size: 5, gravity: 200 }); }
      get sy() { return this.y - this.z; }
      render(ctx, t) {
        if (this.owner === 'enemy') G.D.shadow(ctx, this.x, this.y, this.w * 0.8, 6, 0.22);
        ctx.save(); ctx.translate(this.x, this.y - this.z); if (this.reflected) { ctx.globalAlpha = 0.45; G.D.outlinedEllipse(ctx, 0, -18, 34, 24, '#38e54d', 0); ctx.globalAlpha = 1; } ctx.scale(this.dir, 1);
        if (this.draw) this.draw(ctx, this, t); else G.D.outlinedCircle(ctx, 0, -20, 8, '#ffd400', 3); ctx.restore();
      }
    },
  };
})();
