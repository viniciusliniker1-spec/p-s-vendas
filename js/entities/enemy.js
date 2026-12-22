/* G.Enemy / G.Boss: agora com voo, quique na parede, boliche, queda, postura (fica tonto) e bloqueio. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, FX = G.FX, A = G.Anim, GRAV = 1400, DOWN = ['air', 'down', 'getup', 'dead'];
  class Enemy extends G.Entity {
    constructor(type, x, y, o = {}) {
      const sc = G.Combat.scene, idx = sc ? sc.levelIndex : 0, strong = !!o.strong, hpMul = 1.35 * (1 + 0.11 * idx) * (strong ? 1.7 : 1) * (o.hpMul || 1) * (sc && sc.hpMul || 1);
      super({ x, y, hp: Math.round(type.maxHp * hpMul), rx: type.radius || 24, dy: 20, height: type.height || 115 });
      this.type = type; this.strong = strong; this.isBoss = false; this.speed = type.speed * (strong ? 1.12 : 1) * (1 + 0.025 * idx); this.damage = type.damage * 1.15 * (1 + 0.075 * idx) * (strong ? 1.35 : 1) * (sc && sc.dmgMul || 1);
      this.score = Math.round(type.score * (strong ? 2 : 1)); this.kvx = 0; this.kvy = 0; this.hurtT = 0; this.hitFlash = 0; this.status = { sleepy: 0, stun: 0 }; this.cd = { attack: U.rand(0.3, 1.0) }; this.a = {}; this.atk = null;
      this.walkT = Math.random() * 6; this.deadT = 0; this.rot = 0; this.spin = 0; this.superArmor = false; this.dotT = 0; this.facing = sc && sc.player && sc.player.x < x ? -1 : 1; this.scale = o.scale || 1; this.tint = o.tint || null; this.hpBarT = 0;
      this.posture = 0; this.postureMax = (type.posture || 46) * (strong ? 1.5 : 1); this.dizzy = 0; this.juggle = 0; this.bowl = null; this.buffT = 0; this.shown = this.hp; A.squashInit(this); if (type.init) type.init(this, sc);
    }
    get dying() { return this.state === 'dead'; }
    canAttack() { return this.status.sleepy <= 0 && this.status.stun <= 0 && this.state !== 'hurt' && !DOWN.includes(this.state); }
    canBeHit(o) { return this.hp > 0 && this.state !== 'dead' && !(this.introT > 0) && !((this.state === 'down' || this.state === 'getup') && !(o && (o.otg || o.hitKill))); }
    cancelAttack() { this.atk = null; if (this.state === 'windup' || this.state === 'attack' || this.state === 'recover') this.setState('idle'); }
    /** arremesso: voa, gira e derruba quem estiver no caminho */
    goAir(vz, kvx) {
      this.cancelAttack(); this.superArmor = false; this.z = Math.max(this.z, 0.1); this.vz = vz; this.kvx = kvx; if (this.state !== 'air') { this.juggle = 0; this.rot = 0; } this.juggle++; this.state = ''; this.setState('air');
      this.spin = Math.abs(kvx) > 300 ? U.sign(kvx) * U.rand(6, 9) : U.sign(kvx || 1) * 2; this.bowl = Math.abs(kvx) > 300 ? new Set([this]) : null; this.walls = 0; this.bounced = false;
    }
    takeHit(info, s) {
      if (this.type.blocks && this.type.blocks(this, info)) { this.posture += info.posture * 0.5; A.punch(this, 0.12); this.kvx = info.dir * 60; if (this.posture >= this.postureMax) this.goDizzy(s); return { dealt: 0, blocked: true }; }
      const dmg = Math.max(0, Math.round(info.damage)); this.hp -= dmg; this.hitFlash = 0.075; this.hpBarT = 2.4; A.punch(this, info.heavy ? 0.36 : 0.22);
      if (info.status) for (const k in info.status) this.status[k] = Math.max(this.status[k] || 0, info.status[k]);
      if (this.hp <= 0) {
        if (this.isBoss && this.type.onZeroHp && this.type.onZeroHp(this, s, info)) { this.hp = Math.max(1, this.hp); this.dizzy = 0; this.posture = 0; return { dealt: dmg, killed: false }; }
        this.die(s, info); return { dealt: dmg, killed: true };
      }
      if (this.isBoss) this._bossHit(dmg, info, s);
      if (this.strong && !this.isBoss && this.state === 'windup' && !info.heavy && !info.gb) { this.posture += info.posture; return { dealt: dmg, killed: false }; }
      if (this.superArmor) { this.kvx += info.dir * info.knockback * 0.1; if (!this.isBoss) this.posture += info.posture * 0.6; return { dealt: dmg, killed: false }; }
      if (!this.isBoss && this.dizzy <= 0) this.posture += info.posture || 0;
      if (this.isBoss) { this.kvx = info.dir * info.knockback * (this.type.knockResist || 0.15); return { dealt: dmg, killed: false }; }
      const kr = this.type.knockResist != null ? this.type.knockResist : 1, kz = (info.kz || 0) * (kr < 1 ? 0.8 : 1);
      if (info.slam) { this.dizzy = 0; this.status.stun = 0; this.goAir(-880, info.dir * info.knockback); this.slam = true; this.bowl = null; this.spin = info.dir * 14; }
      else if (kz >= 150 || info.knockdown || (this.state === 'air' && this.z > 4)) { this.dizzy = 0; this.status.stun = 0; this.goAir(Math.max(kz * Math.max(0.55, 1 - this.juggle * 0.07), 190), info.dir * info.knockback * kr); }
      else { this.cancelAttack(); this.kvx = info.dir * info.knockback * 2.2 * kr; this.hurtT = 0.24 + (info.stagger || 0); this.state = ''; this.setState('hurt'); if (info.dir) this.facing = -info.dir; if (this.posture >= this.postureMax && this.dizzy <= 0) this.goDizzy(s); }
      return { dealt: dmg, killed: false };
    }
    goDizzy(s) {
      const T = this.isBoss ? 3.2 : 2.6; this.cancelAttack(); this.posture = 0; this.dizzy = T; this.status.stun = T; this.hurtT = 0; this.setState('stun'); G.Audio.sfx('dizzy');
      FX.text(this.x, this.y - this.height - 26, this.isBoss ? 'CHEFE TONTO!' : 'TONTO!', { color: '#ffd400', size: this.isBoss ? 28 : 20, life: 1.1 }); FX.ring(this.x, this.y - this.height * 0.5, { r1: 10, r2: 100, color: '#ffd400', lw: 7 }); if (this.isBoss && s) { s.slowmo(0.3, 0.45); G.View.focus(1.12, 0.6, this.x - s.camX, this.y - 90); }
    }
    die(s, info) {
      this.hp = 0; this.cancelAttack(); this.state = 'dead'; this.stateT = 0; this.deadT = 0; this.dizzy = 0; const dir = info && info.dir || -this.facing, was = this.z > 12, kb = info && info.knockback || 0;
      this.vz = Math.max(360, info && info.kz || 0); this.kvx = dir * Math.max(360, kb); this.spin = dir * 10; this.z = Math.max(this.z, 0.1); this.bowl = kb > 300 && !this.isBoss ? new Set([this]) : null; this.walls = 0;
      G.Audio.sfx(this.isBoss ? 'boom' : 'enemyDeath'); s.onEnemyKilled(this, info);
      const pe = G.Perks.n('protocolo'); if (pe && was && !this.isBoss && s.freeze) { FX.ring(this.x, this.y - this.z - 40, { r1: 20, r2: 130, color: '#ff8a00', lw: 14 }); G.Audio.sfx('boom'); G.Combat.hitArea({ x: this.x, y: this.y, rx: 110, depth: 60, z: 0, zTol: 220 }, { damage: 14 * pe, knockback: 420, kz: 280, heavy: true, move: 'explosao', type: 'bowl' }, 'player', t => t !== this); }
    }
    /** corpo em voo: paredes, outros clientes e caixas */
    fly(dt, s) {
      this.x += this.kvx * dt; this.kvx *= Math.pow(0.5, dt); this.vz -= GRAV * dt; this.z += this.vz * dt; this.rot += this.spin * dt;
      if (!s || !s.bounds || s.camX == null) return; const L = s.camX + 24, R = s.camX + G.W - 24;
      if ((this.x < L && this.kvx < 0) || (this.x > R && this.kvx > 0)) {
        this.x = U.clamp(this.x, L, R); const v = Math.abs(this.kvx); this.kvx *= -0.45; if (v > 330 && this.walls++ < 2) { this.vz = 300; this.spin *= -1; FX.hit(this.x, this.y - this.z - 60, 1.4, -U.sign(this.kvx)); FX.text(this.x + (this.x < s.camX + 480 ? 50 : -50), this.y - this.z - 120, 'PAREDÃO!', { color: '#ff8a00', size: 21 }); G.Camera.shake(7, 0.2, 1); G.Audio.sfx('wall'); s.freeze(0.06); G.Style.add('paredao', 9); if (this.state !== 'dead') { this.hp -= Math.round(this.maxHp * 0.12); this.hpBarT = 2; if (this.hp <= 0) this.die(s, { dir: U.sign(this.kvx), knockback: 200 }); } }
      }
      const bw = this.bowl; if (bw && Math.abs(this.kvx) > 190 && this.z < 110) for (const t of G.Combat.targets('player')) {
        if (bw.has(t) || !G.Combat.overlap({ x: this.x, y: this.y, rx: 24, depth: 20, z: this.z, zTol: 100 }, t)) continue; bw.add(t);
        if (G.Combat.hit(t, { damage: 10 * (1 + 0.6 * G.Perks.n('boliche')), raw: true, dir: U.sign(this.kvx), knockback: Math.min(620, Math.abs(this.kvx) * 0.8), kz: 260, heavy: true, posture: 24, move: 'boliche', type: 'bowl', stop: 0.045 }) && !t.isProp) { this.kvx *= 0.8; this.strikes = (this.strikes || 0) + 1; if (this.strikes >= 2) FX.text(this.x, this.y - this.z - 130, this.strikes >= 3 ? 'STRIKE!!' : 'BOLICHE!', { color: '#00e5ff', size: 20 + this.strikes * 3 }); s.addScore(60 * this.strikes); }
      }
    }
    update(dt, s) {
      this.stateT += dt; this.hitFlash -= dt; this.hpBarT -= dt; this.shown += (this.hp - this.shown) * Math.min(1, dt * 6); A.squash(this, dt);
      const bf = this.buffT > 0 ? 1.6 : 1; if (this.buffT > 0) this.buffT -= dt; for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] -= dt * bf;
      if (this.state === 'dead') {
        this.deadT += dt; if (this.z > 0 || this.vz > 0) { this.fly(dt, s); if (this.z <= 0) { this.z = 0; FX.dust(this.x, this.y, 0, 4); if (this.vz < -250) this.vz = -this.vz * 0.35; else this.vz = 0; this.kvx *= 0.6; } } else { this.kvx *= 0.9; this.x += this.kvx * dt; this.rot += (Math.round((this.rot - 1.57) / 3.14) * 3.14 + 1.57 - this.rot) * Math.min(1, dt * 14); }
        if (this.deadT > (this.isBoss ? 1.6 : 0.85)) { this.remove = true; FX.puff(this.x, this.y - 34, this.isBoss ? 1.8 : 1); } return;
      }
      const st = this.status; this.posture = Math.max(0, this.posture - dt * (this.isBoss ? 2.2 : 5));
      if (st.sleepy > 0) { st.sleepy -= dt; this.dotT += dt; if (this.dotT >= 0.5) { this.dotT = 0; this.hp -= Math.max(1, Math.round(Math.min(this.maxHp, 150) * 0.02)); if (this.hp <= 0) { this.die(s, { dir: -this.facing }); return; } } }
      if (st.stun > 0) { st.stun -= dt; if (this.dizzy > 0) this.dizzy -= dt; } else this.dizzy = 0;
      if (this.state === 'air') {
        this.fly(dt, s); if (this.state !== 'air') return;
        if (this.z <= 0) { this.z = 0; A.punch(this, 0.3); FX.dust(this.x, this.y, 0, 6); if (this.slam) { this.slam = false; this.vz = -760; FX.ring(this.x, this.y - 3, { r1: 14, r2: 170, color: '#ffd400', lw: 14, life: 0.35, flat: true }); FX.text(this.x, this.y - 90, 'CRAVADA!', { color: '#ff8a00', size: 26 }); G.Camera.shake(10, 0.25); G.Audio.sfx('boom'); s.freeze(0.05); G.Combat.hitArea({ x: this.x, y: this.y, rx: 110, depth: 48, z: 0, zTol: 60 }, { damage: 9, knockback: 340, kz: 280, heavy: true, posture: 22, move: 'cravada', type: 'bowl', stop: 0 }, 'player', q => q !== this && !q.isProp); } if (this.vz < -330 && !this.bounced) { this.bounced = true; this.vz = -this.vz * 0.42; this.z = 0.1; this.kvx *= 0.6; G.Audio.sfx('land'); } else { this.vz = 0; this.bowl = null; this.strikes = 0; this.setState('down'); G.Audio.sfx('land'); } }
        this.y = U.clamp(this.y, s.bounds.minY, s.bounds.maxY); return;
      }
      if (this.state === 'down') { this.x += this.kvx * dt; this.kvx *= Math.pow(0.002, dt); this.rot += (Math.round((this.rot - 1.57) / 3.14) * 3.14 + 1.57 - this.rot) * Math.min(1, dt * 18); if (this.stateT > 0.55 * (this.strong ? 0.7 : 1)) { this.rot = Math.atan2(Math.sin(this.rot), Math.cos(this.rot)); this.setState('getup'); } return; }
      if (this.state === 'getup') { this.rot *= Math.pow(0.0001, dt); if (this.stateT > 0.3) { this.rot = 0; this.juggle = 0; this.setState('idle'); this.cd.attack = Math.max(this.cd.attack, 0.35); if (this.posture >= this.postureMax) this.goDizzy(s); } return; }
      if (this.z > 0 || this.vz > 0) { this.vz -= GRAV * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.vz = 0; A.punch(this, 0.25); } }
      this.x += this.kvx * dt; this.y += this.kvy * dt; this.kvx *= Math.pow(0.006, dt); this.kvy *= Math.pow(0.04, dt); this.vx = this.vy = 0;
      if (this.introT > 0) this.updateIntro(dt, s);
      else if (this.state === 'hurt') { this.hurtT -= dt; if (this.hurtT <= 0 && this.z <= 0) this.setState('idle'); }
      else if (st.stun > 0) { this.cancelAttack(); this.setState('stun'); }
      else {
        if (this.state === 'stun') this.setState('idle');
        if (this.type.ai) this.type.ai(this, s, dt);
        if (st.sleepy > 0 && !this.isBoss) { this.vx *= 0.35; this.vy *= 0.35; if (this.atk) this.cancelAttack(); } else if (st.sleepy > 0) { this.vx *= 0.6; this.vy *= 0.6; }
        if (this.buffT > 0) { this.vx *= 1.3; this.vy *= 1.2; }
        if (this.state === 'idle' || this.state === 'walk') this.setState(Math.abs(this.vx) + Math.abs(this.vy) > 8 ? 'walk' : 'idle');
      }
      this.x += this.vx * dt; this.y += this.vy * dt; if (Math.abs(this.vx) + Math.abs(this.vy) > 8) this.walkT += dt * Math.hypot(this.vx, this.vy) / 30;
      // separacao: nao empilhar uns nos outros
      if (!this.isBoss) for (const o of s.enemies) if (o !== this && !DOWN.includes(o.state)) { const dx = this.x - o.x, dy = this.y - o.y; if (Math.abs(dx) < 40 && Math.abs(dy) < 18) { this.x += U.sign(dx || Math.random() - 0.5) * 46 * dt; this.y += U.sign(dy || Math.random() - 0.5) * 52 * dt; } }
      const b = s.bounds; this.y = U.clamp(this.y, b.minY, b.maxY);
      if (!(this.introT > 0)) { const m = this.isBoss ? 50 : -80; this.x = U.clamp(U.clamp(this.x, s.camX + m, s.camX + G.W - m), 10, s.level.length - 10); } s.pushOut(this);
    }
    render(ctx, t) {
      const k = Math.max(0.4, 1 - this.z / 260), r = this.rx, D = G.D, lying = DOWN.includes(this.state); D.shadow(ctx, this.x, this.y, (r + 12) * k, 10 * k, 0.28 * k + 0.1);
      if (this.state === 'dead' && this.deadT > 0.5 && Math.floor(this.deadT * 20) % 2) return;
      if (this.buffT > 0 && !lying) { ctx.save(); ctx.strokeStyle = '#ff3b9a'; ctx.lineWidth = 4; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 12); ctx.beginPath(); ctx.ellipse(this.x, this.y, r + 16, 13, 0, 0, 6.3); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.translate(this.x + (this.hitFlash > 0 ? Math.sin(this.hitFlash * 200) * 5 : 0), this.y - this.z);
      if (lying) { const h = this.height * this.scale, lie = Math.abs(Math.sin(this.rot)) * U.clamp(1 - this.z / 90, 0, 1); ctx.translate(0, -h / 2 + lie * (h / 2 - 24)); ctx.rotate(this.rot); ctx.translate(0, h / 2); }
      ctx.scale(this.facing * this.sx * this.scale, this.sy * this.scale); this.type.draw(ctx, this, t); ctx.restore(); if (lying) return;
      const top = this.y - this.z - this.height * this.scale;
      if (this.state === 'windup') { const p = this.atk ? U.clamp(this.atk.t / this.atk.windup, 0, 1) : 0; D.text(ctx, '!', this.x, top - 12 - Math.sin(p * 9) * 3, { size: 28 + p * 12, color: '#ff2a2a', stroke: '#fff', lw: 6 }); }
      if (this.status.sleepy > 0) D.text(ctx, 'Zzz', this.x + 20, top - 6 + Math.sin(t * 4) * 3, { size: 18, color: '#bfa8ff', stroke: '#2a0a4a' });
      if (this.dizzy > 0) { for (let i = 0; i < 4; i++) { const a = t * 6 + i * 1.57; D.outlinedStar(ctx, this.x + Math.cos(a) * 28, top + 4 + Math.sin(a) * 7, 8, 4, 5, '#ffd400', 2, a); } const b = 1 + 0.08 * Math.sin(t * 14); D.text(ctx, 'ATACAR!', this.x, top - 26, { size: 18 * b, color: '#fff', stroke: '#e8341c', lw: 6 }); }
      else if (this.state === 'stun') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; D.outlinedStar(ctx, this.x + Math.cos(a) * 22, top + 6 + Math.sin(a) * 5, 6, 3, 5, '#ffd400', 2, a); }
      if (!this.isBoss && this.hpBarT > 0) { D.bar(ctx, this.x - 25, top - 8, 50, 8, this.hp / this.maxHp, '#ff4a4a', { lw: 2, ghost: this.shown / this.maxHp }); if (this.posture > 2) { ctx.fillStyle = '#ffd400'; ctx.fillRect(this.x - 22, top + 2, 44 * Math.min(1, this.posture / this.postureMax), 3); } }
    }
  }
  class Boss extends Enemy {
    constructor(type, x, y) {
      super(type, x, y, {}); const sc = G.Combat.scene; this.isBoss = true; this.superArmor = true; this.phase = 0; this.hp = this.maxHp = Math.round(type.maxHp * 1.5 * (1 + 0.06 * (sc ? sc.levelIndex : 0)) * (sc && sc.hpMul || 1)); this.shown = this.hp;
      this.introT = 1.7; this.introDur = 1.7; this.entryX = x; this.x = x + 280; this.a = {}; this.damage = type.damage * 1.3 * (sc && sc.dmgMul || 1); this.score = type.score || 3000; this.rx = type.radius || 40; this.height = type.height || 150; this.staggerAcc = 0; this.postureMax = 190 + (type.rank || 0) * 14; this.posture = 0;
    }
    updateIntro(dt, s) { this.introT -= dt; const p = 1 - Math.max(0, this.introT) / this.introDur; this.x = U.lerp(this.entryX + 280, this.entryX, U.ease75(p)); this.facing = -1; this.setState('walk'); this.walkT += dt * 9; if (this.introT <= 0) { this.introT = 0; this.setState('idle'); s.onBossIntroEnd(this); } }
    _bossHit(dmg, info, s) {
      if (this.dizzy <= 0) { this.posture += (info.posture || 0) * (this.a.vulnNow ? 2 : 0.8); if (this.posture >= this.postureMax && !(this.a.xform != null)) { if (this.a.move) { this.a.move = null; this.a.alpha = 1; this.a.vulnNow = false; this.a.pose = null; } this.goDizzy(s); } }
      const th = this.type.phases; if (th && this.phase < th.length && this.hp / this.maxHp <= th[this.phase]) { this.phase++; this.cancelAttack(); G.Camera.shake(9, 0.4); FX.ring(this.x, this.y - 70, { r2: 180, color: '#ff3b3b', lw: 10 }); G.Audio.sfx('bossAppear'); if (this.type.onPhase) this.type.onPhase(this, s, this.phase); }
    }
    bossTick() { }
  }
  G.Enemy = Enemy; G.Boss = Boss;
})();
