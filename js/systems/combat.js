/* G.Combat: dano, hitboxes, projeteis, combo, energia. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, FX = G.FX;
  const C = G.Combat = {
    scene: null,
    HITKILL_BOSS_DAMAGE: 0.25,   // fracao do HP maximo do chefe
    combo: { count: 0, timer: 0, max: 0 },
    reset() { this.combo.count = 0; this.combo.timer = 0; this.combo.max = 0; },
    update(dt) { const c = this.combo; if (c.timer > 0) { c.timer -= dt; if (c.timer <= 0) c.count = 0; } },
    addEnergy(n) { const p = this.scene && this.scene.player; if (p && p.energyLock <= 0 && p.energy < 100) { const was = p.energy; p.energy = Math.min(100, p.energy + n); if (was < 100 && p.energy >= 100) { G.Audio.sfx('specialReady'); FX.text(p.x, p.y - p.height - 30, 'ESPECIAL PRONTO!', { color: '#ffd400', size: 20 }); } } },
    registerHit() {
      const c = this.combo; c.count++; c.timer = 2; if (c.count > c.max) c.max = c.count;
      const s = this.scene, p = s.player;
      if (c.count >= 5 && c.count % 5 === 0) { const b = c.count * 20; s.addScore(b); FX.text(p.x, p.y - p.height - 20, 'COMBO x' + c.count + '!', { color: '#ff8a00', size: 26, life: 1.1 }); }
    },
    targets(owner) {
      const s = this.scene, out = [];
      if (owner === 'player') { for (const e of s.enemies) out.push(e); if (s.boss) out.push(s.boss); for (const p of s.props) if (p.breakable) out.push(p); }
      else { out.push(s.player); }
      return out;
    },
    /** box: {x,y,rx,depth,z,zTol}. t: entidade com x,y,z,rx,dy */
    overlap(b, t) {
      return Math.abs(b.x - t.x) < b.rx + t.rx && Math.abs(b.y - t.y) < (b.depth || 28) + t.dy && Math.abs((b.z || 0) - t.z) < (b.zTol || 70);
    },
    /**
     * hit(target, o): o = {damage, source, dir, knockback, kz, status:{sleepy,stun}, hitKill, stagger, type, stop, shake, noEnergy, knockdown, quiet}
     */
    hit(target, o) {
      const s = this.scene; if (!target || !s || !target.canBeHit(o)) return false;
      const toPlayer = target === s.player, src = o.source || null;
      let dir = o.dir; if (dir == null) dir = src ? (target.x >= src.x ? 1 : -1) : 1;
      let dmg = o.damage || 0;
      if (!toPlayer && !o.raw) dmg *= s.player.damageMul();
      if (o.hitKill) {
        if (target.isBoss) dmg = Math.max(0, Math.min(target.maxHp * this.HITKILL_BOSS_DAMAGE, target.hp - 1));
        else if (target.maxHp != null && !target.isProp) dmg = target.hp;
      }
      const res = target.takeHit({ damage: dmg, dir, knockback: o.knockback != null ? o.knockback : 170, kz: o.kz || 0, status: o.status, stagger: o.stagger, hitKill: o.hitKill, type: o.type, source: src, knockdown: o.knockdown }, s);
      if (!res) return false;
      const hp = target.hitPos();
      if (!o.quiet) {
        if (res.dealt > 0 || !target.isBoss) FX.dmg(hp.x, hp.y - 20, res.dealt, { color: toPlayer ? '#ff6b6b' : '#fff' });
        FX.burst(hp.x, hp.y, { n: 6, colors: ['#fff', '#ffd400'], speed: 260, life: 0.25, size: 4, shape: 'spark', gravity: 0 });
        if (o.pow || dmg >= 14 || res.killed) FX.pow(hp.x - dir * 14, hp.y - 14, o.word, res.killed ? 1.3 : 1);
        if (!o.nosfx) G.Audio.sfx(target.isBoss ? 'bossHit' : (o.type === 'magic' ? 'hit2' : 'hit'));
        s.freeze(o.stop != null ? o.stop : (res.killed ? 0.09 : 0.05));
        if (o.shake !== 0) G.Camera.shake(o.shake || (res.killed ? 5 : 2.5), 0.15);
      }
      if (!toPlayer && !target.isProp) {
        this.registerHit();
        if (!o.noEnergy) this.addEnergy(o.energy != null ? o.energy : (res.killed ? 6 : 3));
        s.addScore(5);
      }
      if (toPlayer) { this.combo.count = 0; this.combo.timer = 0; }
      return true;
    },
    /** Acerta todos os alvos validos dentro de box. Retorna quantos. filter(t) opcional. */
    hitArea(box, o, owner = 'player', filter) {
      let n = 0; for (const t of this.targets(owner)) { if ((!filter || filter(t)) && this.overlap(box, t) && this.hit(t, Object.assign({}, o, { dir: o.dir != null ? o.dir : (t.x >= box.x ? 1 : -1) }))) n++; } return n;
    },
    /** Hit em tudo que esta na tela (para especiais HIT KILL). onlyOnScreen true por padrao. */
    hitAll(o, owner = 'player', filter) {
      const s = this.scene; let n = 0;
      for (const t of this.targets(owner)) {
        if (t.isProp) continue; if (filter && !filter(t)) continue;
        if (owner === 'player' && (t.x < s.camX - 40 || t.x > s.camX + G.W + 40)) continue;
        if (this.hit(t, Object.assign({ dir: t.x >= s.player.x ? 1 : -1 }, o))) n++;
      }
      return n;
    },
    shoot(o) { const p = new C.Projectile(o); this.scene.addProjectile(p); return p; },

    /** Projetil generico.
     *  {x,y,z,vx,vy,vz?,owner:'player'|'enemy',w(meia largura),depth,zTol,damage,pierce(0=some no 1o acerto),life,maxDist,
     *   returnTo(entidade: bumerangue),hitInterval(s, multi-hit),gravity,knockback,kz,status,type,source,draw(ctx,pr,t),onHit(pr,t),onUpdate(pr,dt),onDie(pr),hit:{extra opts}} */
    Projectile: class {
      constructor(o) {
        Object.assign(this, { z: 0, vx: 0, vy: 0, vz: 0, w: 16, depth: 18, zTol: 120, damage: 5, pierce: 0, life: 2, owner: 'player', age: 0, gravity: 0, knockback: 170, hitSet: new Map(), dead: false, dir: 1, isProj: true, phase: 'out', travelled: 0 }, o);
        this.dir = o.dir != null ? o.dir : (this.vx < 0 ? -1 : 1);
      }
      update(dt, s) {
        this.age += dt; this.life -= dt; if (this.life <= 0) return this.die();
        if (this.onUpdate) this.onUpdate(this, dt);
        if (this.returnTo) {
          if (this.phase === 'out' && (this.travelled > this.maxDist)) { this.phase = 'back'; this.hitSet.clear(); }
          if (this.phase === 'back') {
            const r = this.returnTo, dx = r.x - this.x, dy = r.y - 40 - this.y, d = Math.hypot(dx, dy) || 1, sp = this.backSpeed || 520;
            this.vx = dx / d * sp; this.vy = dy / d * sp; if (d < 30) return this.die(true);
          }
        }
        this.vz -= this.gravity * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
        this.travelled += Math.hypot(this.vx, this.vy) * dt;
        if (this.z < 0 && this.gravity) { this.z = 0; if (!this.bounce) return this.die(); this.vz = -this.vz * 0.5; }
        const s2 = C.scene; if (this.x < s2.camX - 350 || this.x > s2.camX + G.W + 350) return this.die(true);
        const box = { x: this.x, y: this.y, rx: this.w, depth: this.depth, z: this.z, zTol: this.zTol };
        for (const t of C.targets(this.owner)) {
          const last = this.hitSet.get(t);
          if (last !== undefined && (!this.hitInterval || this.age - last < this.hitInterval)) continue;
          if (!C.overlap(box, t)) continue;
          const o = Object.assign({ damage: this.damage, source: this.source || null, dir: this.vx !== 0 ? (this.vx > 0 ? 1 : -1) : this.dir, knockback: this.knockback, kz: this.kz, status: this.status, type: this.type, stagger: this.stagger }, this.hit);
          if (C.hit(t, o)) {
            this.hitSet.set(t, this.age); if (this.onHit) this.onHit(this, t);
            if (this.hitInterval) continue; if (this.pierce > 0) this.pierce--; else return this.die();
          }
        }
      }
      die(silent) { if (this.dead) return; this.dead = true; if (this.onDie) this.onDie(this, silent); }
      /** y de tela */
      get sy() { return this.y - this.z; }
      render(ctx, t) { ctx.save(); ctx.translate(this.x, this.y - this.z); ctx.scale(this.dir, 1); if (this.draw) this.draw(ctx, this, t); else { G.D.outlinedCircle(ctx, 0, -20, 8, '#ffd400', 3); } ctx.restore(); }
    },
  };
})();
