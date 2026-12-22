/* G.Mate: colega de apoio. Entra num salto, usa o poder dos dois lados e vai embora. */
(function () {
  const G = window.G = window.G || {}; const U = G.U, FX = G.FX, C = G.Combat;
  G.MATE_INFO = { pekinhas: 'Narizes para os dois lados', lucas: 'Cura 20% da sua vida', sheila: 'Perfume que deixa tonto', matheus: 'Arco-íris em duas faixas', ana: 'Bocejo que põe todos para dormir' };
  G.Mate = class {
    constructor(id, p, s) { const d = G.makeDummy(); Object.assign(this, d, { id, char: G.Characters[id], own: p, x: U.clamp(p.x - p.facing * 64, s.camX + 50, s.camX + G.W - 50), y: U.clamp(p.y + 14, s.bounds.minY, s.bounds.maxY), z: 360, vz: -200, facing: p.facing, t: 0, shots: 0, mode: 'in', dummy: false, isMate: true, sx: 1, sy: 1, remove: false }); this.state = 'fall'; G.Anim.squashInit(this); FX.text(this.x, this.y - 200, this.char.name.toUpperCase() + '!', { color: this.char.color, size: 30, life: 1.1 }); G.Audio.sfx('confirm'); }
    update(dt, s) {
      this.t += dt; this.stateT += dt; G.Anim.squash(this, dt); this.hair.x = Math.sin(this.t * 6) * 6;
      if (this.mode === 'in') { this.vz -= 2200 * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; this.vz = 0; this.mode = 'act'; this.t = 0; this.state = 'idle'; G.Anim.punch(this, 0.4); FX.dust(this.x, this.y, 0, 10); G.Camera.shake(5, 0.2); G.Audio.sfx('land'); C.hitArea({ x: this.x, y: this.y, rx: 95, depth: 40, z: 0, zTol: 70 }, { damage: 8, knockback: 260, kz: 240, heavy: true, posture: 12, move: 'colega', noEnergy: true }); if (this.id === 'lucas') { this.own.heal(this.own.maxHp * 0.2); FX.text(this.own.x, this.own.y - 180, '+VIDA', { color: '#38e54d', size: 28 }); FX.ring(this.own.x, this.own.y - 70, { r2: 130, color: '#ff9ad5', lw: 10 }); G.Audio.sfx('heart'); } } return; }
      if (this.mode === 'act') {
        const at = 0.16 + this.shots * 0.3, k = this.t - at; if (this.shots < 4 && k >= -0.13) { if (!this.mv) { this.facing = this.shots % 2 ? -this.own.facing : this.own.facing; this.state = 'attack'; this.mv = { id: 'fin', d: G.Moves.fin, t: 0, hit: 0.13, dur: 0.3 }; } this.mv.t = k + 0.13; if (k >= 0) { this.shots++; C.shotMul = this.id === 'lucas' ? 1.2 : 1.7; C.shotMove = 'colega'; const y = this.y; if (this.id === 'matheus') this.y = U.clamp(y + (this.shots > 2 ? 34 : -34), s.bounds.minY, s.bounds.maxY); this.char.basicAttack(this, s, 2); this.y = y; C.shotMul = 1; C.shotMove = 'poder'; if (this.id === 'sheila') for (const e of s.enemies) if (Math.abs(e.x - this.x) < 230 && Math.abs(e.y - this.y) < 80) e.posture += 13; G.Anim.punch(this, -0.2); } }
        else if (this.mv) { this.mv.t += dt; if (this.mv.t > 0.27) this.mv = null; } else this.state = 'victory';
        if (this.t > 1.75) { this.mode = 'out'; this.mv = null; this.state = 'jump'; this.vz = 900; G.Audio.sfx('jump'); FX.dust(this.x, this.y, 0, 6); } return;
      }
      this.z += this.vz * dt; if (this.z > 430) this.remove = true;
    }
    render(ctx, t) { const k = Math.max(0.3, 1 - this.z / 400); G.D.shadow(ctx, this.x, this.y, 34 * k, 10 * k, 0.3 * k); ctx.save(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.ellipse(this.x, this.y, 38, 12, 0, 0, 6.3); ctx.stroke(); ctx.restore(); ctx.save(); ctx.translate(this.x, this.y - this.z); ctx.scale(this.facing * this.sx, this.sy); this.char.draw(ctx, this, t); ctx.restore(); }
  };
})();
