/* G.Player: golpes com resposta imediata (acerto entre 0,06 e 0,17 s), cancelamentos, esquiva perfeita e golpe final.
 * MV: t em segundos. hit = momento do acerto; cancel = a partir daqui outro golpe pode comecar. Esquiva e pulo cancelam sempre apos o acerto. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, I = G.Input, FX = G.FX, A = G.Anim, C = () => G.Combat;
  const GRAV = 1650;
  const MV = G.Moves = {
    jab1: { dur: 0.27, hit: 0.06, cancel: 0.145, reach: 92, dmg: 6, kb: 60, pos: 9, stop: 0.04, fwd: 120, arc: 'jab' },
    jab2: { dur: 0.27, hit: 0.06, cancel: 0.145, reach: 96, dmg: 6.5, kb: 70, pos: 10, stop: 0.045, fwd: 120, arc: 'jab' },
    kick: { dur: 0.4, hit: 0.1, cancel: 0.25, reach: 108, dmg: 10, kb: 60, kz: 470, pos: 18, stop: 0.07, fwd: 170, heavy: true, arc: 'up' },
    fin: { dur: 0.52, hit: 0.17, cancel: 0.4, reach: 112, dmg: 11, kb: 640, kz: 300, pos: 30, stop: 0.1, fwd: 210, heavy: true, sig: 2, arc: 'wide' },
    shot: { dur: 0.32, hit: 0.09, cancel: 0.21, sig: 0, mul: 0.9 },
    shotfin: { dur: 0.46, hit: 0.13, cancel: 0.34, sig: 2 },
    dash: { dur: 0.42, hit: 0.03, act: 0.22, cancel: 0.3, reach: 84, dmg: 12, kb: 520, kz: 290, pos: 24, stop: 0.07, heavy: true, gb: true, arc: 'line' },
    air: { dur: 9, hit: 0.03, act: 9, reach: 70, dmg: 9, kb: 260, kz: 210, pos: 14, stop: 0.06, heavy: true, otg: true },
    charge1: { dur: 0.5, hit: 0.1, cancel: 0.36, reach: 118, dmg: 14, kb: 560, kz: 320, pos: 40, stop: 0.09, fwd: 160, heavy: true, gb: true, sig: 2, mul: 1.5, arc: 'wide' },
    charge2: { dur: 0.62, hit: 0.12, cancel: 0.46, reach: 150, dmg: 26, kb: 780, kz: 420, pos: 90, stop: 0.14, fwd: 240, heavy: true, gb: true, sig: 2, mul: 2.4, arc: 'wide', quake: true },
    // combo aereo (chute > PULAR > ATACAR 3x): a ultima crava no chao
    aj1: { dur: 0.26, hit: 0.05, cancel: 0.13, reach: 100, dmg: 6, kb: 40, kz: 330, pos: 8, stop: 0.045, air: true, arc: 'jab' },
    aj2: { dur: 0.26, hit: 0.05, cancel: 0.13, reach: 100, dmg: 7, kb: 40, kz: 340, pos: 8, stop: 0.05, air: true, arc: 'jab' },
    spike: { dur: 0.42, hit: 0.1, cancel: 0.42, reach: 112, dmg: 14, kb: 130, kz: 200, pos: 26, stop: 0.11, air: true, heavy: true, slam: true, arc: 'wide' },
    stomp: { dur: 0.4, hit: 0.15, cancel: 0.27, reach: 92, dmg: 10, kb: 70, kz: 330, pos: 16, stop: 0.07, heavy: true, otg: true },
    throwIt: { dur: 0.42, hit: 0.12, cancel: 0.32, fwd: 60, heavy: true },
    resolve: { dur: 0.72, hit: 0.3, cancel: 0.58, reach: 120, dmg: 0, stop: 0.16, heavy: true },
  };
  const CHAIN = ['jab1', 'jab2', 'kick', 'fin'];

  G.Player = class Player extends G.Entity {
    constructor(def, x, y) {
      super({ x, y, hp: def.maxHp + 25 * G.Perks.n('saude'), rx: 20, dy: 22, height: 150 });
      this.char = def; const cf = 1 + 0.1 * G.Perks.n('cafe'); this.moveSpeed = def.moveSpeed * 1.08 * cf; this.rate = cf * (1 + (def.stats.speed - 0.55) * 0.18);
      this.energy = 25; this.energyLock = 0; this.invuln = 0; this.hurtT = 0; this.kvx = 0; this.kvy = 0;
      this.mv = null; this.chain = 0; this.chainT = 0; this.shots = 0; this.hitSet = new Set(); this.comboStep = 0; this.atkPh = { p: 0 }; this.target = null;
      this.carry = null; this.airChain = 0; this.mateCd = 5; this.dodgeCd = 0; this.dodgeDir = 1; this.dodgeDy = 0; this.pfUsed = false; this.counterT = 0; this.chargeT = 0; this.walkT = 0; this.moveMag = 0; this.jumpT = 0; this.airHits = 0;
      this.buffs = { turbo: 0, star: 0 }; this.flags = {}; this.specialCtl = null; this.specialT = 0; this.inputLocked = false; this.revived = false; this.ghostT = 0;
      this.hair = A.mk(); this.hair2 = A.mk(); A.squashInit(this); this.stepN = 0;
    }
    damageMul() { return (0.82 + 0.4 * (this.char.stats.power || 0.5)) * (this.buffs.star > 0 ? 2 : 1); }
    get dodging() { return this.state === 'dodge' && this.stateT < 0.22; }
    canBeHit() {
      return !G.debugGod && this.hp > 0 && this.invuln <= 0 && this.buffs.star <= 0 && !['dodge', 'defeat', 'victory', 'down', 'getup'].includes(this.state) &&
        !(this.state === 'attack' && this.mv && this.mv.id === 'resolve') && !(this.state === 'special' && !(this.specialCtl && this.specialCtl.vulnerable));
    }
    hitPos() { return { x: this.x, y: this.y - this.z - 80 }; }
    heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
    /** esquivou no ultimo instante: camera lenta, energia e proximo golpe em dobro */
    perfect(s, src) {
      if (this.pfUsed) return; this.pfUsed = true; const b = G.Perks.n('banco');
      this.counterT = 1.6 + 0.6 * b; this.dodgeCd = 0; s.slowmo(0.28, 0.42 + 0.3 * b); G.View.focus(1.1, 0.35, this.x - s.camX, this.y - 90);
      FX.text(this.x, this.y - 172, 'ESQUIVA PERFEITA!', { color: '#00e5ff', size: 24, life: 1 }); FX.ring(this.x, this.y - 70, { r1: 20, r2: 170, color: '#00e5ff', lw: 9, life: 0.4 }); G.Audio.sfx('perfect'); C().addEnergy(10 + 15 * b); G.Style.add('perfeita', 14); s.tipDone('dodge');
    }
    takeHit(info, s) {
      const dmg = Math.max(1, Math.round(info.damage)); this.hp = Math.max(0, this.hp - dmg); s.stats.damageTaken += dmg; this.chargeT = 0; this.chain = 0; this.flags.charging = false;
      A.punch(this, 0.3); G.Audio.sfx('hurt'); G.Camera.shake(7, 0.25, info.dir); G.HUD.hurt(); if (G.Touch) G.Touch.buzz(30); this.kvx = info.dir * U.clamp(info.knockback, 120, 340);
      if (this.hp <= 0 && G.Perks.n('seguro') && !this.revived) { this.revived = true; this.hp = Math.round(this.maxHp * 0.4); this.invuln = 2.5; FX.text(this.x, this.y - 180, 'SEGURO ACIONADO!', { color: '#38e54d', size: 28, life: 1.6 }); FX.ring(this.x, this.y - 70, { r2: 260, color: '#38e54d', lw: 12 }); C().hitArea({ x: this.x, y: this.y, rx: 220, depth: 100, z: 0, zTol: 200 }, { damage: 10, knockback: 500, kz: 300, heavy: true }); G.Audio.sfx('heart'); }
      if (this.hp <= 0) { this.setState('defeat'); this.vz = 380; this.z = Math.max(this.z, 0.1); this.kvx = info.dir * 280; s.onPlayerDeath(); return { dealt: dmg, killed: true }; }
      if (this.carry) this.dropCarry(s);
      if (this.state !== 'special') {
        this.mv = null; const big = info.kz >= 150 || dmg >= 17 || this.z > 10; this.invuln = big ? 0 : 0.7; this.hurtT = 0.28;
        if (big) { this.vz = Math.max(info.kz || 0, 260); this.z = Math.max(this.z, 0.1); this.ko = true; this.invuln = 1.6; } this.state = ''; this.setState('hurt');
      }
      return { dealt: dmg, killed: false };
    }
    beginSpecial(s) {
      this.energy = 0; this.energyLock = 3; this.specialT = 0; this.mv = null; this.chargeT = 0; this.setState('special'); this.kvx = 0; C().shotMul = 1; G.Style.add('especial', 22); s.tipDone('special');
      const ctl = this.char.special(this, s); this.specialCtl = ctl || null; if (ctl && !ctl.added) s.addController(ctl);
    }
    /** alvo mais util perto do heroi, priorizando a direcao apontada */
    find(s, reach, ax) {
      let best = null, bs = 1e9; const dir = Math.abs(ax) > 0.3 ? U.sign(ax) : 0;
      for (const e of C().targets('player')) {
        if (e.isProp ? e.hp <= 0 : (e.state === 'dead' || e.state === 'down' || e.introT > 0)) continue;
        const dx = e.x - this.x, dy = Math.abs(e.y - this.y), ad = Math.abs(dx) - e.rx * 0.6; if (ad > reach || dy > 58) continue; const sd = U.sign(dx);
        if (dir && sd !== dir && Math.abs(dx) > 16) continue; const sc = ad + dy * 1.4 + (sd !== this.facing ? 34 : 0) + (e.isProp ? 70 : 0) - (e.dizzy > 0 ? 60 : 0); if (sc < bs) { bs = sc; best = e; }
      }
      return best;
    }
    findProp(s) { let b = null, bd = 78; for (const p of s.props) if (p.breakable && !p.remove && Math.abs(p.y - this.y) < 42) { const d = Math.abs(p.x - this.x) - p.w * 0.5; if (d < bd) { bd = d; b = p; } } return b; }
    startMove(id, s, tgt) {
      const d = MV[id], ax = I.axisX(), sp = this.rate * (this.buffs.turbo > 0 ? 1.4 : 1), k = id === 'air' ? 1 : sp;
      if (tgt && !tgt.isProp || tgt && Math.abs(tgt.x - this.x) < 60) this.facing = Math.abs(tgt.x - this.x) > 8 ? U.sign(tgt.x - this.x) : this.facing; else if (Math.abs(ax) > 0.3) this.facing = U.sign(ax);
      this.mv = { id, d, t: 0, hit: d.hit / k, dur: d.dur / k, cancel: (d.cancel || d.dur) / k, act: (d.act || 0) / k, fired: false, k };
      this.target = tgt || null; this.hitSet.clear(); this.state = 'attack'; this.stateT = 0; this.comboStep = d.sig === 2 || d.heavy ? 2 : 0; this.chargeT = 0; this.flags.charging = false;
      G.Audio.sfx(d.heavy ? 'whooshHeavy' : 'whoosh');
    }
    // ---- objetos: pega com ATACAR quando nao ha cliente por perto; ATACAR de novo arremessa ----
    pickUp(pr, s) { this.carry = pr; pr.remove = true; this.mv = null; this.chain = 0; this.chainT = 0; this.state = ''; this.setState('carry'); A.punch(this, 0.22); G.Audio.sfx('pickup'); FX.dust(pr.x, pr.y, 0, 5); I.eat('attack'); s.tipDone('throw'); }
    drawCarry(ctx, s, t, pr) { const f = (s.bg && s.bg.props && s.bg.props[pr.type]) || G.PropDefaults[pr.type] || G.PropDefaults.caixa; f(ctx, pr, t); }
    dropCarry(s) { const pr = this.carry; this.carry = null; if (!pr) return; pr.x = this.x + this.facing * 20; pr.y = this.y; pr.broke(s); }
    throwCarry(s) {
      const pr = this.carry, f = this.facing, me = this; if (!pr) return; this.carry = null; G.Audio.sfx('whooshHeavy');
      C().shoot({ x: this.x + f * 26, y: this.y, z: 118, vx: f * 760, vz: 40, gravity: 420, owner: 'player', source: this, w: 34, depth: 30, zTol: 150, damage: 25, pierce: 1, life: 1.4, knockback: 700, kz: 330, hit: { heavy: true, gb: true, posture: 48, move: 'arremesso', stop: 0.09, shake: 8 },
        onUpdate(q, dt) { q.rot = (q.rot || 0) + dt * 11; }, draw(ctx, q, t) { ctx.translate(0, 26); ctx.rotate(q.rot || 0); ctx.translate(0, pr.h / 2); me.drawCarry(ctx, s, t, pr); }, onDie(q) { pr.x = U.clamp(q.x, s.camX + 40, s.camX + G.W - 40); pr.y = q.y; pr.broke(s); C().hitArea({ x: q.x, y: q.y, rx: 80, depth: 44, z: 0, zTol: 120 }, { damage: 9, knockback: 380, kz: 260, heavy: true, posture: 20, move: 'arremesso', type: 'bowl', stop: 0 }, 'player', t => !t.isProp && !q.hitSet.has(t)); G.Camera.shake(6, 0.2); } });
    }
    airTarget(s) { let b = null, bd = 150; for (const e of s.enemies) if (e.state === 'air' && e.hp > 0) { const d = Math.abs(e.x - this.x) + Math.abs(e.y - this.y) * 0.8; if (d < bd) { bd = d; b = e; } } return b; }
    tryAir(s) {
      const t = this.airTarget(s); if (t && this.airChain < 3) { const id = ['aj1', 'aj2', 'spike'][this.airChain++]; this.startMove(id, s, t); this.vz = Math.max(this.vz, 60); if (id === 'spike') s.tipDone('aerial'); return; }
      if (this.airHits >= 3) return; this.startMove('air', s, null); this.vz = Math.min(this.vz, -60);
    }
    callMate(s) { if (this.mateCd > 0 || s.state !== 'play') return; const id = G.Save.mate(this.char.id); this.mateCd = this.mateMax = 18 * (1 - 0.2 * G.Perks.n('ramal')); s.addAlly(new G.Mate(id, this, s)); G.Style.add('colega', 10); s.tipDone('mate'); }
    tryAttack(s) {
      const ax = I.axisX(); let near = this.find(s, 128, ax);
      if ((!near || near.isProp) && this.chain === 0) {
        const pr = this.findProp(s); if (pr) return this.pickUp(pr, s);
        for (const e of s.enemies) if (e.state === 'down' && Math.abs(e.x - this.x) < 100 && Math.abs(e.y - this.y) < 44) { this.startMove('stomp', s, e); this.facing = U.sign(e.x - this.x) || this.facing; return; }
        near = null;
      }
      if (near && near.dizzy > 0 && Math.abs(near.x - this.x) < 120 + near.rx) { this.chain = 0; this.startMove('resolve', s, near); return; }
      if (this.chainT <= 0) { this.chain = 0; this.shots = 0; }
      if (near || this.chain > 0) { const id = CHAIN[this.chain]; this.chain = (this.chain + 1) % 4; this.shots = 0; this.startMove(id, s, near); }
      else { const id = this.shots % 3 === 2 ? 'shotfin' : 'shot'; this.shots++; this.startMove(id, s, null); }
    }
    /** momento do acerto */
    strike(s) {
      const m = this.mv, d = m.d, f = this.facing, boots = 1 + 0.35 * G.Perks.n('sapato') * (m.id === 'kick' || m.id === 'dash' ? 1 : 0);
      if (m.id === 'resolve') return this.doResolve(s);
      if (d.reach) {
        const R = d.reach * (boots > 1 ? 1.15 : 1), box = { x: this.x + f * R * 0.55, y: this.y, rx: R * 0.5, depth: 30, z: this.z, zTol: 115 };
        C().reflect(this, box);
        const dmg = d.dmg * (m.id === 'air' ? [1, 0.7, 0.45][Math.min(2, this.airHits)] : 1) * boots * (1 + 0.2 * G.Perks.n('carimbo'));
        for (const t of C().targets('player')) {
          if (this.hitSet.has(t) || !C().overlap(box, t)) continue;
          if (C().hit(t, { damage: dmg, dir: f, source: this, knockback: d.kb, kz: d.kz, posture: d.pos * boots, heavy: d.heavy, gb: d.gb, slam: d.slam, stop: d.stop, move: m.id, otg: d.otg, stagger: 0.08 })) {
            this.hitSet.add(t); if (d.air) this.vz = m.id === 'spike' ? 150 : 215; if (m.id === 'air') { this.airBounce(s); break; }
          }
        }
      }
    }
    fire(s) { const d = this.mv.d; C().shotMul = d.mul || 1; C().shotMove = this.mv.id.startsWith('charge') ? 'carga' : 'poder'; this.char.basicAttack(this, s, d.sig); C().shotMul = 1; C().shotMove = 'poder'; }
    airBounce(s) { this.vz = 470; this.airHits++; this.mv = null; this.setState('jump'); A.punch(this, -0.25); if (this.airHits >= 2) { FX.text(this.x, this.y - this.z - 150, 'PULA-PULA x' + this.airHits, { color: '#ffd400', size: 20 }); C().addEnergy(3); } s.tipDone('air'); }
    /** golpe final em cliente tonto: carimbo de RESOLVIDO e arremesso */
    doResolve(s) {
      const t = this.target, f = this.facing; if (!t || t.hp <= 0 || !(t.dizzy > 0)) return;
      const dmg = t.isBoss ? t.maxHp * 0.09 + 20 : t.maxHp * 0.7 + 12; t.dizzy = 0; t.status.stun = 0; t.posture = 0;
      FX.stamp(t.x, t.y - t.height * 0.6, 'RESOLVIDO!'); G.Audio.sfx('stamp'); s.tipDone('resolve');
      C().hit(t, { damage: dmg, raw: true, dir: f, source: this, knockback: t.isBoss ? 420 : 980, kz: t.isBoss ? 0 : 330, heavy: true, gb: true, stop: 0.15, shake: 11, posture: 0, move: 'resolvido', energy: 14 }); s.addScore(150 * G.Style.mul()); G.Style.add('resolvido', 16); G.View.punch(0.09, t.x - s.camX, t.y - 90);
    }
    update(dt, s) {
      this.stateT += dt; this.specialT += dt;
      for (const k of ['mateCd', 'invuln', 'hurtT', 'dodgeCd', 'chainT', 'energyLock', 'counterT', 'jumpT']) if (this[k] > 0) this[k] -= dt;
      for (const k in this.buffs) if (this.buffs[k] > 0) this.buffs[k] -= dt;
      A.squash(this, dt);
      if (this.z > 0 || this.vz > 0) {
        const dive = this.state === 'attack' && this.mv && this.mv.id === 'air', hov = this.state === 'attack' && this.mv && this.mv.d.air; if (hov) this.vz = Math.max(this.vz, -70); this.vz -= (hov ? 0.55 : 1) * GRAV * dt * (this.vz < 0 && !dive ? 1.15 : 1); if (dive) this.vz = Math.max(this.vz, -560);
        this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.land(s); }
      }
      const st = this.state;
      if (st === 'defeat') { this.x += this.kvx * dt; this.kvx *= this.z > 0 ? 0.985 : 0.85; this.limits(s); return; }
      if (st === 'victory') { this.kvx = 0; return; }
      const lock = this.inputLocked || s.inputLocked; let ax = lock ? 0 : I.axisX(), ay = lock ? 0 : I.axisY(), mag = Math.min(1, Math.hypot(ax, ay)); if (mag < 0.12) mag = ax = ay = 0;
      const nk = 1 / Math.max(1, Math.hypot(ax, ay)), mx = ax * nk, my = ay * nk, spd = this.moveSpeed * (this.buffs.turbo > 0 ? 1.3 : 1); let mul = 1, move = true;
      const held = !lock && I.down('attack');
      this.x += this.kvx * dt; this.kvx *= Math.pow(0.004, dt);

      if (!lock && I.buf('mate', 0.2) && !['hurt', 'down', 'special'].includes(st)) { I.eat('mate'); this.callMate(s); }
      if (st === 'carry' && this.carry && !lock && I.buf('dodge', 0.18)) this.dropCarry(s);
      const canAct = !lock && ['carry', 'idle', 'walk', 'run', 'jump', 'fall', 'charge'].includes(st);
      const mvv = st === 'attack' ? this.mv : null, freeCancel = mvv && (mvv.t > mvv.hit + 0.02) && mvv.id !== 'resolve';
      // ---- esquiva: cancela quase tudo ----
      if (!lock && I.buf('dodge', 0.18) && this.dodgeCd <= 0 && this.z <= 4 && (canAct || freeCancel || (mvv && mvv.t < mvv.hit * 0.6 && mvv.id !== 'resolve') || (st === 'down' && this.stateT > 0.1))) {
        I.eat('dodge'); this.dodgeDir = Math.abs(ax) > 0.25 ? U.sign(ax) : (Math.abs(ay) > 0.4 ? 0 : this.facing); this.dodgeDy = Math.abs(ay) > 0.3 ? U.clamp(ay * 1.3, -1, 1) : 0; if (this.dodgeDir) this.facing = this.dodgeDir;
        this.mv = null; this.chargeT = 0; this.flags.charging = false; this.pfUsed = false; this.ko = false; this.state = ''; this.setState('dodge'); this.dodgeCd = 0.42; this.kvx = 0; G.Audio.sfx('dodge'); A.punch(this, 0.24); FX.dust(this.x, this.y, -this.dodgeDir, 5); this.z = 0; this.vz = 0;
      } else if (!lock && I.buf('special', 0.25) && this.energy >= 100 && (canAct || freeCancel)) { I.eat('special'); if (this.carry) this.dropCarry(s); this.beginSpecial(s); }
      else if (!lock && I.buf('jump', 0.16) && this.z <= 0 && (canAct && st !== 'carry' || freeCancel) && this.jumpT <= 0) { I.eat('jump'); this.mv = null; this.chargeT = 0; this.flags.charging = false; this.vz = 640; this.z = 0.01; this.airHits = 0; this.airChain = 0; { const at = this.airTarget(s); if (at) { this.facing = U.sign(at.x - this.x) || this.facing; this.vx = U.clamp((at.x - this.facing * 56 - this.x) * 3.2, -420, 420); this.vz = 690; } } A.punch(this, -0.3); G.Audio.sfx('jump'); FX.dust(this.x, this.y, 0, 5); this.setState('jump'); this.jumpT = 0.1; }

      const now = this.state;
      if (now === 'hurt') {
        move = false; if (this.z > 0) this.x += this.kvx * dt * 0.6;
        if (this.z <= 0 && this.ko && this.vz <= 0) { this.ko = false; this.setState('down'); FX.dust(this.x, this.y, 0, 8); G.Audio.sfx('land'); } else if (this.hurtT <= 0 && this.z <= 0) this.setState('idle');
      } else if (now === 'down') { move = false; if (this.stateT > 0.42) this.setState('getup'); }
      else if (now === 'getup') { move = false; if (this.stateT > 0.22) { this.setState('idle'); this.invuln = Math.max(this.invuln, 0.7); } }
      else if (now === 'dodge') {
        move = false; const p = Math.min(1, this.stateT / 0.32), v = 700 * Math.pow(1 - p, 0.75) + 80; this.x += this.dodgeDir * v * dt; this.y += this.dodgeDy * v * 0.52 * dt;
        this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.045; FX.ghost(this, this.counterT > 0 ? '#00e5ff' : this.char.color); }
        if (!lock && I.buf('attack', 0.2) && this.stateT > 0.07) { I.eat('attack'); if (!this.dodgeDir) this.dodgeDir = this.facing; this.startMove('dash', s, null); this.facing = this.dodgeDir; s.tipDone('dash'); }
        else if (this.stateT >= 0.32) this.setState('idle');
      } else if (now === 'special') {
        const c = this.specialCtl; move = !!(c && c.allowMove); mul = c && c.moveMul || 1; if (!c || c.done || this.specialT > 12) { this.specialCtl = null; this.setState(this.z > 0 ? 'fall' : 'idle'); this.invuln = Math.max(this.invuln, 0.7); }
      } else if (now === 'carry') { mul = 0.82; if (!lock && I.buf('attack', 0.2) && this.stateT > 0.16) { I.eat('attack'); this.startMove('throwIt', s, null); } }
      else if (now === 'attack') { move = this.updateMove(dt, s, lock, held, mx, my); mul = 0; }
      else {
        if (!lock && I.buf('attack', 0.22)) {
          I.eat('attack'); if (this.z > 26) this.tryAir(s); else if (this.z <= 0) this.tryAttack(s);
        } else if (held && this.z <= 0 && !I.buf('attack')) {
          this.chargeT += dt * (1 + 0.35 * G.Perks.n('carga')); if (this.chargeT > 0.16 && this.state !== 'charge') { this.setState('charge'); G.Audio.sfx('charge'); }
          if (this.chargeT > 0.16) { this.flags.charging = true; const was = this.lvl || 0; this.lvl = this.chargeT > 1.0 ? 2 : this.chargeT > 0.45 ? 1 : 0; if (this.lvl > was) { FX.ring(this.x, this.y - 70, { r1: 90, r2: 24, color: this.lvl === 2 ? '#ff3b9a' : '#ffd400', lw: 8, life: 0.25 }); G.Audio.sfx('charge' + this.lvl); A.punch(this, 0.16); if (G.Touch) G.Touch.buzz(15); }
            if (Math.random() < 0.5) FX.gather(this.x, this.y - 70, this.lvl === 2 ? '#ff3b9a' : '#ffd400'); }
          mul = this.chargeT > 0.16 ? 0.4 : 1;
        } else if (this.chargeT > 0) {
          const l = this.chargeT > 1.0 ? 2 : this.chargeT > 0.45 ? 1 : 0; this.chargeT = 0; this.lvl = 0; this.flags.charging = false;
          if (l && this.z <= 0) { this.startMove(l === 2 ? 'charge2' : 'charge1', s, this.find(s, 190, ax)); s.tipDone('charge'); } else if (this.state === 'charge') this.setState('idle');
        }
        if (this.state !== 'attack' && this.state !== 'charge') { if (this.z > 0) this.setState(this.vz > 0 ? 'jump' : 'fall'); else if (this.state === 'jump' || this.state === 'fall') this.setState('idle'); }
      }
      // ---- movimento com aceleracao curta ----
      if (move) {
        const sp = spd * mul * (mag > 0 ? 0.45 + 0.55 * mag : 0), air = this.z > 0, a = air ? 7 : 17;
        this.vx += (mx * sp - this.vx) * Math.min(1, dt * a); this.vy += (my * sp * 0.72 - this.vy) * Math.min(1, dt * a);
        if (mul > 0 && Math.abs(mx) > 0.15) { const nf = mx > 0 ? 1 : -1; if (nf !== this.facing) { this.facing = nf; if (!air) { A.punch(this, -0.12); if (Math.abs(this.vx) > 120) FX.dust(this.x, this.y, -nf, 3); } } }
        this.x += this.vx * dt; this.y += this.vy * dt; const v = Math.hypot(this.vx, this.vy / 0.72); this.moveMag = mag; if (v > 5) this.walkT += dt * (v / 32);
        const sn = Math.floor(this.walkT * 2 / Math.PI); if (sn !== this.stepN) { this.stepN = sn; if (this.state === 'run') FX.dust(this.x - this.facing * 8, this.y, -this.facing, 1); }
        if (!air && ['idle', 'walk', 'run'].includes(this.state)) this.setState(mag > 0 ? (mag > 0.7 ? 'run' : 'walk') : 'idle');
      } else { this.vx *= 0.8; this.vy *= 0.8; this.moveMag = 0; }
      const vxs = this.x - (this._px === undefined ? this.x : this._px); this._px = this.x;
      A.spring(this.hair, -this.facing * U.clamp(vxs * 8, -40, 40), 220, 11, dt); A.spring(this.hair2, this.vz * -0.02, 160, 9, dt); this.limits(s); s.pushOut(this);
    }
    updateMove(dt, s, lock, held, mx, my) {
      const m = this.mv, d = m.d, f = this.facing; m.t += dt; this.atkPh.p = U.clamp(m.t / m.dur, 0, 1);
      if (m.id === 'air') { this.x += (f * 360 + mx * 60) * dt; this.vz = Math.min(this.vz, -300); this.strike(s); if (this.mv && Math.random() < 0.6) FX.ghost(this, this.char.color); return false; }
      const tg = this.target;
      if (m.t < m.hit && tg && tg.hp > 0) { // aproxima sozinho do alvo durante a preparacao
        const want = tg.x - f * (tg.isBoss ? 82 : 58), dx = U.clamp(want - this.x, -90, 90); if (dx * f > 0 || m.id === 'resolve') this.x += U.clamp(dx, -640 * dt, 640 * dt); if (d.air) this.z += U.clamp(tg.z + 4 - this.z, -420 * dt, 420 * dt); this.y += U.clamp(tg.y - this.y, -330 * dt, 330 * dt);
      } else if (m.t < m.hit + 0.06 && d.fwd) this.x += f * d.fwd * dt * (tg ? 0.4 : 1);
      if (m.id === 'dash') { const k = Math.max(0, 1 - m.t / m.dur); this.x += f * 760 * k * k * dt; this.ghostT -= dt; if (this.ghostT <= 0 && k > 0.3) { this.ghostT = 0.04; FX.ghost(this, this.char.color); } if (m.t >= m.hit && m.t < m.hit + m.act) this.strike(s); }
      if (!m.fired && m.t >= m.hit) {
        m.fired = true; A.punch(this, -0.16); if (d.arc) FX.arc(this.x + f * 26, this.y - 74, f, d.arc, d.heavy ? (m.id === 'charge2' ? '#ff3b9a' : '#ffd400') : '#ffffff', (d.reach || 90) / 95);
        if (d.sig != null) this.fire(s); if (m.id === 'throwIt') this.throwCarry(s); this.strike(s); if (this.mv !== m) return false;
        if (d.quake) { FX.ring(this.x + f * 60, this.y - 4, { r1: 20, r2: 260, color: '#ff3b9a', lw: 16, life: 0.45, flat: true }); G.Camera.shake(10, 0.35); G.Audio.sfx('boom'); C().hitArea({ x: this.x + f * 60, y: this.y, rx: 170, depth: 60, z: 0, zTol: 60 }, { damage: 8, knockback: 380, kz: 320, posture: 30, heavy: true, move: 'carga', stop: 0 }, 'player', t => !this.hitSet.has(t)); }
        this.chainT = m.dur - m.hit + 0.42;
      }
      if (m.t >= m.cancel && !lock) {
        if (I.buf('attack', 0.24)) { I.eat('attack'); if (d.air) { if (this.z > 10) this.tryAir(s); return false; } if (d.sig === 2 || m.id === 'dash') this.chain = 0; this.tryAttack(s); return false; }
        if (!d.air && Math.hypot(mx, my) > 0.4 && m.t > m.cancel + 0.05 && !held) { this.mv = null; this.setState('run'); return true; }
      }
      if (m.t >= m.dur) { this.mv = null; this.setState(this.z > 0 ? 'fall' : 'idle'); }
      return false;
    }
    limits(s) { const b = s.bounds; this.y = U.clamp(this.y, b.minY, b.maxY); this.x = U.clamp(this.x, Math.max(s.camX + 26, 20), Math.min(s.camX + G.W - 26, s.level.length - 20)); }
    land(s) {
      this.vz = 0; const dive = this.state === 'attack' && this.mv && this.mv.id === 'air';
      if (dive) { this.mv = null; this.setState('idle'); FX.ring(this.x, this.y - 2, { r1: 10, r2: 90, color: '#fff', lw: 7, life: 0.25, flat: true }); G.Camera.shake(3, 0.12); } else if (this.state === 'jump' || this.state === 'fall' || (this.state === 'attack' && this.mv && this.mv.d.air)) { this.mv = null; this.setState('idle'); }
      this.airHits = 0; this.airChain = 0; A.punch(this, 0.32); G.Audio.sfx('land'); FX.dust(this.x, this.y, 0, 6);
    }
    render(ctx, t, s) {
      const k = Math.max(0.4, 1 - this.z / 260); G.D.shadow(ctx, this.x, this.y, 36 * k, 11 * k, 0.3 * k + 0.1);
      // anel do heroi: sempre da para achar o personagem na confusao
      ctx.save(); ctx.strokeStyle = this.counterT > 0 ? '#00e5ff' : this.char.color; ctx.globalAlpha = 0.85; ctx.lineWidth = this.counterT > 0 ? 6 : 3.5; ctx.beginPath(); ctx.ellipse(this.x, this.y, 40, 13, 0, 0, 6.3); ctx.stroke(); ctx.restore();
      ctx.save(); if (this.invuln > 0 && !['defeat', 'dodge', 'special', 'down', 'getup'].includes(this.state) && Math.floor(this.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.4;
      ctx.translate(this.x, this.y - this.z);
      if (this.buffs.star > 0) { ctx.save(); ctx.globalAlpha = 0.45; G.D.outlinedCircle(ctx, 0, -72, 74 + Math.sin(t * 20) * 4, 'hsl(' + (t * 400 % 360) + ',100%,62%)', 0); ctx.restore(); }
      if (this.chargeT > 0.16) { const l = this.lvl || 0, r = 46 + Math.min(1, this.chargeT) * 34 + Math.sin(t * 34) * 3, g = ctx.createRadialGradient(0, -70, 8, 0, -70, r); g.addColorStop(0, l === 2 ? 'rgba(255,59,154,.75)' : 'rgba(255,212,0,.6)'); g.addColorStop(1, 'rgba(255,212,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -70, r, 0, 6.3); ctx.fill(); }
      ctx.scale(this.facing * this.sx, this.sy); this.char.draw(ctx, this, t); if (this.carry) { const th = this.state === 'attack', b = Math.sin(this.walkT * 2) * 0.05; ctx.translate(th ? 0 : 2, -146 + (th ? -6 : 0)); ctx.rotate(b); this.drawCarry(ctx, s, t, this.carry); } ctx.restore();
      if (this.buffs.turbo > 0 && Math.random() < 0.4) FX.burst(this.x - this.facing * 20, this.y - 20, { n: 1, colors: ['#ffd400', '#fff'], speed: 30, life: 0.3, size: 4, gravity: 0, shape: 'spark' });
    }
  };
})();
