/* G.Player: controle do jogador. Golpe: antecipacao -> IMPACTO em 75% da duracao -> recuperacao (MOTION.md). */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, I = G.Input, FX = G.FX, A = G.Anim;
  const GRAV = 1500;
  G.Player = class Player extends G.Entity {
    constructor(charDef, x, y) {
      super({ x, y, hp: charDef.maxHp, rx: 20, dy: 22, height: 150 });
      this.char = charDef; this.moveSpeed = charDef.moveSpeed;
      this.energy = 0; this.energyLock = 0; this.invuln = 0; this.hurtT = 0; this.kvx = 0; this.kvy = 0;
      this.comboStep = 0; this.comboTimer = 0; this.atkDur = 0.3; this.atkFired = false; this.atkBuffer = 0; this.atkPh = { p: 0 };
      this.dodgeCd = 0; this.dodgeDir = 1; this.dodgeDy = 0; this.jumpPending = 0; this.walkT = 0; this.moveMag = 0; this.run = false;
      this.buffs = { turbo: 0, star: 0 }; this.flags = {}; this.specialCtl = null; this.specialT = 0; this.blink = 0; this.lastGrounded = true;
      this.inputLocked = false; this.hair = A.mk(); this.hair2 = A.mk(); this.lastVx = 0;
      A.squashInit(this);
    }
    get dummy() { return false; }
    damageMul() { return (0.8 + 0.4 * (this.char.stats.power || 0.5)) * (this.buffs.star > 0 ? 2 : 1); }
    canBeHit() {
      if (G.debugGod) return false;
      return this.hp > 0 && this.invuln <= 0 && this.state !== 'dodge' && this.state !== 'defeat' && this.state !== 'victory' &&
        !(this.state === 'special' && !(this.specialCtl && this.specialCtl.vulnerable)) && this.buffs.star <= 0;
    }
    hitPos() { return { x: this.x, y: this.y - this.z - 80 }; }
    takeHit(info, s) {
      const dmg = Math.max(1, Math.round(info.damage)); this.hp = Math.max(0, this.hp - dmg);
      s.stats.damageTaken += dmg; this.invuln = 1.0; this.hurtT = 0.38; this.kvx = info.dir * Math.max(120, info.knockback); this.flash = 0.1;
      A.punch(this, 0.28);
      if (info.kz) this.vz = Math.max(this.vz, info.kz);
      G.Audio.sfx('hurt'); G.Camera.shake(6, 0.25); if (G.Touch) G.Touch.buzz(25);
      if (this.hp <= 0) { this.setState('defeat'); this.vz = 380; this.kvx = info.dir * 260; s.onPlayerDeath(); return { dealt: dmg, killed: true }; }
      if (this.state !== 'special') { this.endAttack(); this.setState('hurt'); }
      return { dealt: dmg, killed: false };
    }
    endAttack() { this.atkFired = true; }
    heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
    beginSpecial(s) {
      this.energy = 0; this.energyLock = 4; this.specialT = 0; this.setState('special'); this.kvx = 0; this.invuln = Math.max(this.invuln, 0.2);
      const ctl = this.char.special(this, s); this.specialCtl = ctl || null; if (ctl && !ctl.added) { s.addController(ctl); }
    }
    tryAttack(s) {
      if (['hurt', 'dodge', 'special', 'defeat', 'victory'].includes(this.state) || this.jumpPending > 0) return false;
      this.comboStep = this.comboTimer > 0 ? (this.comboStep + 1) % 3 : 0;
      this.atkDur = this.char.attackCooldown * (this.buffs.turbo > 0 ? 0.65 : 1) * (this.comboStep === 2 ? 1.3 : 1);
      this.atkFired = false; this.state = 'attack'; this.stateT = 0; this.comboTimer = this.atkDur + 0.5; this.atkBuffer = 0;
      return true;
    }
    update(dt, s) {
      this.stateT += dt; this.specialT += dt;
      for (const k of ['invuln', 'hurtT', 'dodgeCd', 'comboTimer', 'atkBuffer', 'energyLock', 'blink', 'flash']) if (this[k] > 0) this[k] -= dt;
      for (const k in this.buffs) if (this.buffs[k] > 0) this.buffs[k] -= dt;
      A.squash(this, dt);
      const st = this.state;
      // ---------- fisica vertical ----------
      let airborne = this.z > 0 || this.vz > 0;
      if (airborne) { this.vz -= GRAV * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.land(s); } }
      if (st === 'defeat') { this.x += this.kvx * dt; this.kvx *= 0.93; if (this.z <= 0 && this.vz === 0) this.kvx *= 0.8; return; }
      if (st === 'victory') return;
      const lock = this.inputLocked || s.inputLocked;
      let ax = lock ? 0 : I.axisX(), ay = lock ? 0 : I.axisY();
      let mag = Math.min(1, Math.hypot(ax, ay)); if (mag < 0.12) { mag = 0; ax = ay = 0; }
      const spd = this.moveSpeed * (this.buffs.turbo > 0 ? 1.25 : 1);
      let mx = 0, my = 0, canMove = true, mul = 1;
      if (mag > 0) { const k = 1 / Math.max(1, Math.hypot(ax, ay)); mx = ax * k; my = ay * k; }
      // ---------- estados ----------
      if (st === 'hurt') { canMove = false; this.x += this.kvx * dt; this.kvx *= 0.9; if (this.hurtT <= 0 && this.z <= 0) this.setState('idle'); }
      else if (st === 'dodge') {
        canMove = false; const dur = 0.4, p = Math.min(1, this.stateT / dur), v = 520 * (0.3 + 0.7 * U.peak75(p));
        this.x += this.dodgeDir * v * dt; this.y += this.dodgeDy * v * 0.5 * dt;
        if (Math.random() < 0.5) FX.burst(this.x - this.dodgeDir * 14, this.y - 6, { n: 1, colors: ['#fff'], speed: 40, life: 0.3, size: 5, gravity: -50 });
        if (this.stateT >= dur) { this.setState('idle'); }
      } else if (st === 'special') {
        const c = this.specialCtl; canMove = !!(c && c.allowMove); mul = c && c.moveMul || 1;
        if (!c || c.done || this.specialT > 12) { this.specialCtl = null; this.setState(this.z > 0 ? 'fall' : 'idle'); this.invuln = Math.max(this.invuln, 0.6); }
      } else {
        // pular
        if (!lock && I.pressed('jump') && this.z <= 0 && this.jumpPending <= 0 && st !== 'attack') { this.jumpPending = 0.07; A.punch(this, 0.3); }
        if (this.jumpPending > 0) { this.jumpPending -= dt; if (this.jumpPending <= 0) { this.vz = 560; this.z = 0.01; A.punch(this, -0.28); G.Audio.sfx('jump'); this.setState('jump'); } else canMove = false; }
        // esquiva
        if (!lock && I.pressed('dodge') && this.dodgeCd <= 0 && this.z <= 0 && this.jumpPending <= 0) {
          this.dodgeDir = Math.abs(ax) > 0.3 ? U.sign(ax) : this.facing; this.dodgeDy = Math.abs(ay) > 0.3 ? U.sign(ay) : 0; this.facing = this.dodgeDir;
          this.setState('dodge'); this.dodgeCd = 0.75; this.invuln = Math.max(this.invuln, 0.42); G.Audio.sfx('dodge'); A.punch(this, 0.2); this.endAttack();
        }
        // especial
        if (!lock && I.pressed('special') && this.state !== 'dodge' && this.energy >= 100) { this.beginSpecial(s); }
        // ataque
        if (this.state === 'attack') {
          mul = 0.5; this.atkPh = A.phase(this.stateT, this.atkDur, this.atkPh);
          if (!lock && I.pressed('attack')) this.atkBuffer = 0.25;
          if (!this.atkFired && this.stateT >= this.atkDur * 0.75) {   // IMPACTO em 75%
            this.atkFired = true; this.char.basicAttack(this, s, this.comboStep); A.punch(this, -0.18);
          }
          if (this.stateT >= this.atkDur) {
            if (!lock && (this.atkBuffer > 0 || I.down('attack'))) this.tryAttack(s);
            else this.setState(this.z > 0 ? (this.vz > 0 ? 'jump' : 'fall') : 'idle');
          }
        } else if (!lock && (I.pressed('attack') || (I.down('attack') && this.state !== 'dodge'))) this.tryAttack(s);
        if (this.state === 'attack' || this.state === 'special') { /* mantem */ }
        else if (this.z > 0) this.setState(this.vz > 0 ? 'jump' : 'fall');
        else if (this.state === 'jump' || this.state === 'fall') this.setState('idle');
      }
      // ---------- movimento ----------
      if (canMove) {
        const sp = spd * mul * (mag > 0 ? (0.45 + 0.55 * mag) : 0);
        this.vx = mx * sp; this.vy = my * sp * 0.72;
        if (this.state !== 'attack' && mx !== 0 && this.state !== 'hurt') this.facing = mx > 0 ? 1 : -1;
        else if (this.state === 'attack' && this.stateT < 0.05 && mx !== 0) this.facing = mx > 0 ? 1 : -1;
        this.x += this.vx * dt; this.y += this.vy * dt;
        const spdNow = Math.hypot(this.vx, this.vy / 0.72);
        this.moveMag = mag; this.run = mag > 0.7;
        if (spdNow > 5) this.walkT += dt * (spdNow / 32);
        if (this.z <= 0 && (this.state === 'idle' || this.state === 'walk' || this.state === 'run')) this.setState(mag > 0 ? (this.run ? 'run' : 'walk') : 'idle');
      } else { this.vx = this.vy = 0; this.moveMag = 0; }
      // seguimento (cabelo/asas) - molas
      const vxs = this.x - (this._px === undefined ? this.x : this._px); this._px = this.x;
      A.spring(this.hair, -this.facing * U.clamp(vxs * 8, -40, 40), 220, 11, dt);
      A.spring(this.hair2, this.vz * -0.02, 160, 9, dt);
      // limites
      const b = s.bounds; this.y = U.clamp(this.y, b.minY, b.maxY);
      this.x = U.clamp(this.x, Math.max(s.camX + 24, 20), Math.min(s.camX + G.W - 24, s.level.length - 20));
      s.pushOut(this);
    }
    land(s) {
      this.vz = 0; if (this.state === 'jump' || this.state === 'fall') { this.setState('idle'); }
      A.punch(this, 0.32); G.Audio.sfx('land'); FX.burst(this.x, this.y - 2, { n: 6, colors: ['#e8dcc8', '#fff'], speed: 90, spread: 3.1, angle: -1.57 - 1.5, life: 0.3, size: 5, gravity: 0 });
    }
    render(ctx, t, s) {
      const ch = this.char;
      D_shadow(ctx, this);
      if (this.invuln > 0 && this.state !== 'defeat' && Math.floor(this.invuln * 18) % 2 === 0 && this.state !== 'dodge' && this.state !== 'special') return;
      ctx.save(); ctx.translate(this.x, this.y - this.z);
      if (this.buffs.star > 0) { ctx.globalAlpha = 0.5; G.D.outlinedCircle(ctx, 0, -70, 60 + Math.sin(t * 20) * 4, 'hsla(' + (t * 400 % 360) + ',100%,60%,.35)', 0); ctx.globalAlpha = 1; }
      ctx.scale(this.facing * this.sx, this.sy);
      if (this.flash > 0 && 'filter' in ctx) ctx.filter = 'brightness(3)';
      ch.draw(ctx, this, t);
      ctx.restore();
      if (this.buffs.turbo > 0 && Math.random() < 0.4) FX.burst(this.x - this.facing * 20, this.y - 10, { n: 1, colors: ['#ffd400', '#fff'], speed: 30, life: 0.3, size: 4, gravity: 0, shape: 'spark' });
    }
  };
  function D_shadow(ctx, p) { const k = Math.max(0.4, 1 - p.z / 260); G.D.shadow(ctx, p.x, p.y, 34 * k, 10 * k, 0.28 * k + 0.1); }
})();
