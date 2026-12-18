/* G.Enemy / G.Boss: logica generica (fisica, dano, knockback, status, morte). O comportamento vem de type.ai(e, scene, dt) e type.draw(ctx, e, t). */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, FX = G.FX, A = G.Anim, GRAV = 1500;
  class Enemy extends G.Entity {
    constructor(type, x, y, o = {}) {
      const sc = G.Combat.scene, idx = sc ? sc.levelIndex : 0, strong = !!o.strong;
      const hpMul = (1 + 0.09 * idx) * (strong ? 1.7 : 1) * (o.hpMul || 1);
      super({ x, y, hp: Math.round(type.maxHp * hpMul), rx: type.radius || 24, dy: 20, height: type.height || 115 });
      this.type = type; this.strong = strong; this.isBoss = false;
      this.speed = type.speed * (strong ? 1.12 : 1) * (1 + 0.02 * idx); this.damage = type.damage * (1 + 0.05 * idx) * (strong ? 1.35 : 1);
      this.score = Math.round(type.score * (strong ? 2 : 1)); this.kvx = 0; this.kvy = 0; this.hurtT = 0; this.hitFlash = 0;
      this.status = { sleepy: 0, stun: 0 }; this.cd = { attack: U.rand(0.3, 1.0) }; this.a = {}; this.atk = null; this.walkT = Math.random() * 6; this.deadT = 0; this.rot = 0; this.spin = 0; this.superArmor = false;
      this.dotT = 0; this.facing = sc && sc.player && sc.player.x < x ? -1 : 1; this.scale = o.scale || 1; this.tint = o.tint || null; this.hpBarT = 0;
      A.squashInit(this); if (type.init) type.init(this, sc);
    }
    get dying() { return this.state === 'dead'; }
    canAttack() { return this.status.sleepy <= 0 && this.status.stun <= 0 && this.state !== 'hurt' && this.state !== 'dead'; }
    canBeHit() { return this.hp > 0 && this.state !== 'dead' && !(this.introT > 0); }
    cancelAttack() { this.atk = null; if (this.state === 'windup' || this.state === 'attack' || this.state === 'recover') this.setState('idle'); }
    takeHit(info, s) {
      const dmg = Math.max(0, Math.round(info.damage)); this.hp -= dmg; this.hitFlash = 0.12; this.hpBarT = 2; A.punch(this, 0.3);
      if (info.status) for (const k in info.status) this.status[k] = Math.max(this.status[k] || 0, info.status[k]);
      if (this.hp <= 0) {
        if (this.isBoss && this.type.onZeroHp && this.type.onZeroHp(this, s, info)) { this.hp = Math.max(1, this.hp); return { dealt: dmg, killed: false }; }
        this.die(s, info); return { dealt: dmg, killed: true };
      }
      if (this.isBoss) this._bossHit(dmg, info, s);
      if (!this.superArmor) {
        this.cancelAttack(); this.kvx = info.dir * info.knockback * (this.type.knockResist != null ? this.type.knockResist : 1); this.hurtT = 0.3 + (info.stagger || 0);
        const launch = info.knockdown || info.kz || dmg >= this.maxHp * 0.4; if (launch) { this.vz = Math.max(this.vz, info.kz || 300); this.hurtT += 0.25; }
        this.setState('hurt'); if (info.dir) this.facing = -info.dir;
      } else this.kvx += info.dir * info.knockback * 0.15;
      return { dealt: dmg, killed: false };
    }
    die(s, info) {
      this.hp = 0; this.setState('dead'); this.deadT = 0; this.cancelAttack(); this.state = 'dead';
      const dir = info && info.dir || -this.facing; this.vz = 430; this.kvx = dir * 340; this.spin = dir * 9; this.z = Math.max(this.z, 0.1);
      G.Audio.sfx(this.isBoss ? 'boom' : 'enemyDeath'); s.onEnemyKilled(this, info);
    }
    update(dt, s) {
      this.stateT += dt; this.hitFlash -= dt; this.hpBarT -= dt; A.squash(this, dt);
      for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] -= dt;
      if (this.state === 'dead') {
        this.deadT += dt; this.x += this.kvx * dt; this.kvx *= 0.985;
        if (this.z > 0 || this.vz > 0) { this.vz -= GRAV * dt; this.z += this.vz * dt; this.rot += this.spin * dt; if (this.z <= 0) { this.z = 0; if (this.vz < -250) { this.vz = -this.vz * 0.35; FX.burst(this.x, this.y, { n: 4, colors: ['#fff'], speed: 80, life: 0.3, gravity: 0, size: 5 }); } else this.vz = 0; this.kvx *= 0.6; } }
        else { this.rot += (Math.round(this.rot / 1.57) * 1.57 - this.rot) * Math.min(1, dt * 8); }
        if (this.deadT > (this.isBoss ? 1.6 : 0.95)) { this.remove = true; FX.burst(this.x, this.y - 40, { n: 12, colors: ['#fff', '#d9c8ff', '#ffd400'], speed: 220, life: 0.45, size: 9, gravity: -60, shape: 'circle' }); FX.ring(this.x, this.y - 40, { r1: 10, r2: 60, color: '#fff', life: 0.3 }); }
        return;
      }
      const st = this.status;
      if (st.sleepy > 0) { st.sleepy -= dt; this.dotT += dt; if (this.dotT >= 0.5) { this.dotT = 0; this.hp -= Math.max(1, Math.round(this.maxHp * 0.02)); FX.dmg(this.x, this.y - this.height - 6, 1, { color: '#bfa8ff', size: 13 }); if (this.hp <= 0) { this.die(s, { dir: -this.facing }); return; } } }
      if (st.stun > 0) st.stun -= dt;
      if (this.z > 0 || this.vz > 0) { this.vz -= GRAV * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.vz = 0; A.punch(this, 0.25); } }
      this.x += this.kvx * dt; this.y += this.kvy * dt; this.kvx *= Math.pow(0.04, dt); this.kvy *= Math.pow(0.04, dt);
      this.vx = this.vy = 0;
      if (this.introT > 0) this.updateIntro(dt, s);
      else if (this.state === 'hurt') { this.hurtT -= dt; if (this.hurtT <= 0 && this.z <= 0) { this.setState('idle'); } }
      else if (st.stun > 0) { this.cancelAttack(); this.setState('stun'); }
      else {
        if (this.state === 'stun') this.setState('idle');
        if (this.type.ai) this.type.ai(this, s, dt);
        if (st.sleepy > 0) { this.vx *= 0.35; this.vy *= 0.35; if (this.atk) this.cancelAttack(); }
        if (this.state === 'idle' || this.state === 'walk') this.setState(Math.abs(this.vx) + Math.abs(this.vy) > 8 ? 'walk' : 'idle');
        if (this.isBoss) this.bossTick(dt, s);
      }
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (Math.abs(this.vx) + Math.abs(this.vy) > 8) this.walkT += dt * Math.hypot(this.vx, this.vy) / 30;
      const b = s.bounds; this.y = U.clamp(this.y, b.minY, b.maxY);
      if (!(this.introT > 0)) { const m = this.isBoss ? 50 : -80; this.x = U.clamp(this.x, s.camX + m, s.camX + G.W - m); this.x = U.clamp(this.x, 10, s.level.length - 10); } s.pushOut(this);
    }
    render(ctx, t) {
      const k = Math.max(0.4, 1 - this.z / 260), r = this.rx;
      G.D.shadow(ctx, this.x, this.y, (r + 12) * k, 10 * k, 0.28 * k + 0.1);
      if (this.state === 'dead' && this.deadT > 0.55 && Math.floor(this.deadT * 20) % 2) return;
      ctx.save();
      ctx.translate(this.x + (this.hitFlash > 0 ? Math.sin(this.hitFlash * 200) * 3 : 0), this.y - this.z);
      if (this.state === 'dead') { ctx.translate(0, -this.height / 2); ctx.rotate(this.rot); ctx.translate(0, this.height / 2); }
      ctx.scale(this.facing * this.sx * this.scale, this.sy * this.scale);
      if (this.hitFlash > 0 && 'filter' in ctx) ctx.filter = 'brightness(3)';
      this.type.draw(ctx, this, t);
      ctx.restore();
      const top = this.y - this.z - this.height * this.scale;
      if (this.state === 'windup') { const p = this.atk ? U.clamp(this.atk.t / this.atk.windup, 0, 1) : 0; G.D.text(ctx, '!', this.x, top - 12 - Math.sin(p * 9) * 3, { size: 26 + p * 10, color: '#ff2a2a', stroke: '#fff', lw: 5 }); }
      if (this.status.sleepy > 0) G.D.text(ctx, 'Zzz', this.x + 20, top - 6 + Math.sin(t * 4) * 3, { size: 18, color: '#bfa8ff', stroke: '#2a0a4a' });
      if (this.status.stun > 0 || this.state === 'stun') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; G.D.outlinedStar(ctx, this.x + Math.cos(a) * 22, top + 6 + Math.sin(a) * 5, 6, 3, 5, '#ffd400', 2, a); }
      if (!this.isBoss && this.state !== 'dead' && this.hpBarT > 0) G.D.bar(ctx, this.x - 22, top - 6, 44, 8, this.hp / this.maxHp, '#ff4a4a', { lw: 2 });
    }
  }
  /** Chefe: super armor, stagger acumulado, fases por HP, entrada com ease75. */
  class Boss extends Enemy {
    constructor(type, x, y) {
      super(type, x, y, {}); this.isBoss = true; this.superArmor = true; this.phase = 0; this.staggerAcc = 0; this.staggerT = 0;
      this.hp = this.maxHp = Math.round(type.maxHp * (1 + 0.04 * (G.Combat.scene ? G.Combat.scene.levelIndex : 0)));
      this.introT = 1.8; this.introDur = 1.8; this.entryX = x; this.x = x + 260; this.a = {}; this.damage = type.damage; this.score = type.score || 3000;
      this.rx = type.radius || 40; this.height = type.height || 150;
    }
    updateIntro(dt, s) {
      this.introT -= dt; const p = 1 - Math.max(0, this.introT) / this.introDur;
      const e = U.ease75(p); this.x = U.lerp(this.entryX + 260, this.entryX, e); this.facing = -1; this.setState('walk'); this.walkT += dt * 9;
      if (this.introT <= 0) { this.introT = 0; this.setState('idle'); s.onBossIntroEnd(this); }
    }
    _bossHit(dmg, info, s) {
      this.staggerAcc += dmg; this.staggerT = 1.6;
      if (this.staggerAcc > this.maxHp * 0.14 && !this.type.noStagger) { this.staggerAcc = 0; this.cancelAttack(); this.status.stun = Math.max(this.status.stun, 0.9); FX.text(this.x, this.y - this.height - 20, '¡ATORDOADO!', { color: '#ffd400', size: 18 }); }
      const th = this.type.phases; if (th && this.phase < th.length && this.hp / this.maxHp <= th[this.phase]) {
        this.phase++; this.cancelAttack(); G.Camera.shake(8, 0.4); FX.ring(this.x, this.y - 70, { r2: 160, color: '#ff3b3b', lw: 8 }); G.Audio.sfx('bossAppear');
        if (this.type.onPhase) this.type.onPhase(this, s, this.phase);
      }
    }
    bossTick(dt) { if (this.staggerT > 0) { this.staggerT -= dt; if (this.staggerT <= 0) this.staggerAcc = 0; } }
  }
  G.Enemy = Enemy; G.Boss = Boss;
})();
