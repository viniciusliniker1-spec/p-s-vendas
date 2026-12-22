/* G.LevelHz (onda 2, agente C): fabricas de hazards com TELEGRAPH claro (reacao lenta no toque).
 * Todas retornam uma "def" para G.Hazard (core): os campos update/render da def sobrescrevem os metodos do G.Hazard.
 * Ciclo: antecipacao legivel (0-75%) -> IMPACTO em 75% -> recuperacao (MOTION.md). Dano so durante state==='play'.
 *  - strike: objeto cai / choque / telefone toca com onda (alvo marcado no chao com anel + sombra crescente).
 *  - sweep: veiculo/rajada cruza a tela por uma faixa (aviso de ~1.6s com faixa + setas + "!"), pode ser pulado/esquivado.
 *  - belt: esteira que empurra (inverte com aviso). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, FX = G.FX;
  const H = G.LevelHz = {};
  const INK = D.INK;
  const playing = s => s.state === 'play' && s.player && s.player.hp > 0;
  const hurt = (s, h, dmg, dir, kb) => G.Combat.hit(s.player, { damage: dmg, dir, knockback: kb || 150, type: 'hazard' });
  /** o cenario nao escolhe lado: atraia o cliente para debaixo da caixa */
  const crush = (s, x, y, rx, d, dir, kb, set) => G.Combat.hitArea({ x, y, rx, depth: d, z: 0, zTol: 70 }, { damage: 30, raw: true, dir, knockback: kb, kz: 330, heavy: true, gb: true, posture: 45, move: 'cenario', type: 'bowl', noEnergy: true, stop: 0.03 }, 'player', t => { if (t.isProp || (set && set.has(t))) return false; if (set) set.add(t); return true; });
  const pace = s => (s.boss && s.boss.introT <= 0 ? 0.6 : 1); // menos frequente na luta de chefe

  // ---------- desenhos de objetos que caem ----------
  const OBJ = {
    caixa(c) { D.outlinedRect(c, -26, -52, 52, 52, '#c98f4f', 4); c.fillStyle = '#e9c88c'; c.fillRect(-4, -52, 8, 52); D.text(c, 'FRÁGIL', 0, -22, { size: 9, color: '#a02020', lw: 0, shadow: false }); },
    pasta(c) { for (let i = 0; i < 4; i++) D.outlinedRect(c, -26 + (i % 2) * 4, -12 - i * 12, 52, 12, ['#ffd400', '#2a9df4', '#e8341c', '#2fb344'][i], 3); D.outlinedRect(c, -20, -62, 40, 8, '#fff', 2); },
    relogio(c, t) { D.outlinedCircle(c, 0, -34, 26, '#fff7e0', 4); D.outlinedCircle(c, -16, -58, 8, '#e8341c', 3); D.outlinedCircle(c, 16, -58, 8, '#e8341c', 3); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -34); c.lineTo(0, -50); c.moveTo(0, -34); c.lineTo(10, -30); c.stroke(); },
    trofeu(c) { D.outlinedRect(c, -16, -10, 32, 10, '#7a4a22', 3); D.outlinedRect(c, -4, -30, 8, 20, '#d99a00', 3); D.outlinedPath(c, k => { k.moveTo(-22, -68); k.lineTo(22, -68); k.quadraticCurveTo(20, -30, 0, -30); k.quadraticCurveTo(-20, -30, -22, -68); }, '#ffd400', 3); },
    contrato(c) { for (let i = 0; i < 4; i++) { c.save(); c.rotate((i - 1.5) * 0.18); D.outlinedRect(c, -20, -50, 40, 50, '#fff', 3); c.fillStyle = '#556'; c.fillRect(-14, -40, 28, 3); c.fillRect(-14, -32, 28, 3); c.fillRect(-14, -24, 18, 3); c.restore(); } D.outlinedRect(c, -8, -16, 16, 10, '#e8341c', 2); },
    peca(c) { D.outlinedRoundRect(c, -24, -44, 48, 44, 6, '#4a4a60', 4); D.outlinedCircle(c, 0, -22, 12, '#ffd400', 3); D.outlinedCircle(c, 0, -22, 4, '#222', 2); },
  };
  H.OBJ = OBJ;

  /** Impacto no chao: objeto cai / choque eletrico / telefone com onda sonora. */
  H.strike = function (o) {
    o = Object.assign({ kind: 'caixa', w: 36, d: 20, damage: 8, warn: 1.5, first: 6, min: 4.5, max: 7.5, lead: 130 }, o);
    return {
      type: 'strike', x: -999, y: 430, w: o.w, d: o.d, damage: o.damage,
      update(dt, s) {
        if (this.st === undefined) { this.st = 'idle'; this.tm = o.first; this.a = 0; this.did = false; }
        if (this.st === 'idle') {
          if (!playing(s)) return; this.tm -= dt * pace(s);
          if (this.tm <= 0) { const p = s.player; this.x = U.clamp(p.x + U.rand(-o.lead, o.lead), s.camX + 90, s.camX + G.W - 90); this.y = U.clamp(p.y + U.rand(-45, 45), s.bounds.minY + 6, s.bounds.maxY - 6); this.st = 'warn'; this.a = 0; this.did = false; this.beep = 0; G.Audio.sfx('tick'); }
        } else if (this.st === 'warn') {
          this.a += dt; const p = this.a / o.warn; if (this.a >= this.beep) { this.beep += o.warn / 4; if (p < 0.7) G.Audio.sfx('tick'); }
          if (!this.did && p >= 0.75) { this.did = true; G.Audio.sfx(o.kind === 'choque' ? 'special' : 'boom'); G.Camera.shake(o.kind === 'telefone' ? 6 : 5, 0.22);
            FX.burst(this.x, this.y - 6, { n: 12, colors: o.kind === 'choque' ? ['#fff', '#4ad8ff', '#ffd400'] : ['#e9c88c', '#c98f4f', '#fff'], speed: 220, life: 0.45, size: 6, shape: o.kind === 'choque' ? 'spark' : 'rect', gravity: 500 });
            crush(s, this.x, this.y, this.w + 6, this.d, null, 260);
            const pl = s.player; if (pl.hp > 0 && pl.z < 30 && Math.abs(pl.x - this.x) < this.w + 14 && Math.abs(pl.y - this.y) < this.d + 14) hurt(s, this, this.damage, pl.x >= this.x ? 1 : -1, 160); }
          if (this.a >= o.warn) { this.st = 'rest'; this.a = 0; }
        } else if (this.st === 'rest') { this.a += dt; if (this.a > 0.7) { this.st = 'idle'; this.tm = U.rand(o.min, o.max); } }
      },
      render(ctx, t) {
        if (this.st !== 'warn' && this.st !== 'rest') return;
        const w = this.w, d = this.d; ctx.save(); ctx.translate(this.x, this.y);
        if (this.st === 'rest') { // restos
          const k = 1 - this.a / 0.7; ctx.globalAlpha = k;
          if (o.kind === 'choque') { ctx.strokeStyle = '#4ad8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.8, d * 0.8, 0, 0, 6.3); ctx.stroke(); }
          else { D.outlinedRect(ctx, -w * 0.7, -10, w * 0.5, 10, '#c98f4f', 3); D.outlinedRect(ctx, w * 0.1, -8, w * 0.6, 8, '#e9c88c', 3); ctx.rotate(0.3); D.outlinedRect(ctx, -6, -18, 18, 8, '#fff', 2); }
          ctx.restore(); return;
        }
        const p = this.a / o.warn, e = U.ease75(Math.min(1, p / 0.75)), blink = Math.sin(t * (10 + 14 * p)) > 0, imp = p >= 0.75;
        // zona alvo: anel + preenchimento crescente (telegraph)
        ctx.fillStyle = o.kind === 'choque' ? (blink ? 'rgba(255,230,60,.5)' : 'rgba(40,40,40,.45)') : 'rgba(255,40,40,' + (0.14 + 0.4 * e) + ')';
        ctx.beginPath(); ctx.ellipse(0, 0, w, d, 0, 0, 6.3); ctx.fill();
        ctx.strokeStyle = blink ? '#fff' : '#ff3030'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, w * (1.15 - 0.15 * e), d * (1.15 - 0.15 * e), 0, 0, 6.3); ctx.stroke();
        if (!imp) D.text(ctx, '!', 0, -d - 54 - Math.sin(t * 12) * 3, { size: 38, color: '#ffd400', stroke: '#e8341c', lw: 7, shadow: false });
        if (o.kind === 'choque') {
          if (imp) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); let x = -w + i * (w / 2), y = -90; ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += U.rand(-12, 12); y += 15; ctx.lineTo(x, y); } ctx.stroke(); } ctx.fillStyle = 'rgba(120,230,255,.45)'; ctx.beginPath(); ctx.ellipse(0, 0, w, d, 0, 0, 6.3); ctx.fill(); }
          else { ctx.strokeStyle = '#4ad8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w * 0.6, 0); for (let i = 1; i <= 6; i++) ctx.lineTo(-w * 0.6 + i * w * 0.2, Math.sin(t * 30 + i) * 6 * e); ctx.stroke(); }
        } else if (o.kind === 'telefone') {
          const sh = !imp ? Math.sin(t * 50) * (2 + 3 * e) : 0; ctx.save(); ctx.translate(sh, 0); D.outlinedRoundRect(ctx, -22, -20, 44, 20, 6, '#222', 4); D.outlinedRoundRect(ctx, -26, -32, 52, 14, 7, '#e8341c', 4); ctx.restore();
          if (!imp) { D.text(ctx, 'TRIIIM!', 0, -d - 22, { size: 18, color: '#fff', stroke: '#222', lw: 5, shadow: false, rot: Math.sin(t * 40) * 0.1 }); for (let k = 0; k < 2; k++) { ctx.strokeStyle = 'rgba(255,212,0,' + (1 - ((p * 3 + k * 0.5) % 1)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -20, 30 + ((p * 3 + k * 0.5) % 1) * 40, 18 + ((p * 3 + k * 0.5) % 1) * 24, 0, 0, 6.3); ctx.stroke(); } }
          else { const q = (p - 0.75) / 0.25; ctx.strokeStyle = 'rgba(255,255,255,' + (1 - q) + ')'; ctx.lineWidth = 8 * (1 - q) + 2; ctx.beginPath(); ctx.ellipse(0, 0, w * (0.5 + q), d * (0.5 + q), 0, 0, 6.3); ctx.stroke(); }
        } else {
          const k = U.clamp((p - 0.35) / 0.4, 0, 1), off = -(1 - k * k) * 430; // cai com aceleracao: chega no chao em 75%
          D.shadow(ctx, 0, 0, w * (0.35 + 0.6 * k), d * (0.3 + 0.55 * k), 0.15 + 0.3 * k);
          if (p > 0.3 && !imp) { ctx.save(); ctx.translate(0, off); ctx.rotate((1 - k) * 0.4); (OBJ[o.kind] || OBJ.caixa)(ctx, t); ctx.restore(); }
          if (imp) { const q = (p - 0.75) / 0.25; ctx.save(); ctx.scale(1 + 0.4 * (1 - q), 1 - 0.3 * (1 - q)); ctx.globalAlpha = 1 - q; (OBJ[o.kind] || OBJ.caixa)(ctx, t); ctx.restore(); D.text(ctx, 'POW!', 0, -60 - q * 20, { size: 26, color: '#ffd400', stroke: '#e8341c', lw: 6, alpha: 1 - q, shadow: false }); }
        }
        ctx.restore();
      },
    };
  };

  // ---------- veiculos/rajadas que cruzam a tela ----------
  function drawForklift(c, t) {
    D.outlinedRect(c, 36, -112, 8, 112, '#555', 3); D.outlinedRect(c, 44, -16, 56, 7, '#999', 3); D.outlinedRect(c, 44, -36, 56, 7, '#999', 3);
    D.outlinedRoundRect(c, -56, -52, 96, 36, 8, '#ffb000', 4); D.outlinedRect(c, -50, -96, 4, 46, '#333', 3); D.outlinedRect(c, -14, -96, 4, 46, '#333', 3); D.outlinedRect(c, -54, -102, 50, 8, '#ffb000', 3);
    D.outlinedRoundRect(c, -42, -84, 26, 24, 4, '#bfe6ff', 3); D.outlinedCircle(c, -32, -12, 15, '#222', 4); D.outlinedCircle(c, 20, -12, 15, '#222', 4); D.outlinedCircle(c, -32, -12, 5, '#999', 2);
    D.outlinedPoly(c, [[-30, -108], [-18, -108], [-24, -122]], Math.sin(t * 16) > 0 ? '#ff2a1a' : '#a01010', 2);
    D.outlinedRect(c, 46, -66, 40, 28, '#c98f4f', 3);
  }
  function drawCart(c, t) { D.outlinedRect(c, -40, -26, 80, 10, '#777', 3); for (let i = 0; i < 3; i++) D.outlinedRect(c, -36 + i * 26, -56, 24, 30, '#c98f4f', 3); D.outlinedRect(c, -30, -84, 30, 28, '#e0a85a', 3); D.outlinedCircle(c, -28, -10, 9, '#222', 3); D.outlinedCircle(c, 28, -10, 9, '#222', 3); }
  function drawPapers(c, t) { for (let i = 0; i < 12; i++) { const px = -60 + (i * 37) % 120, py = -70 + (i * 23) % 70 + Math.sin(t * 9 + i) * 6, r = t * 7 + i; c.save(); c.translate(px, py); c.rotate(r); c.scale(Math.cos(r * 0.7) * 0.5 + 0.6, 1); c.fillStyle = '#fff'; c.fillRect(-9, -11, 18, 22); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-9, -11, 18, 22); c.fillStyle = '#889'; c.fillRect(-5, -6, 10, 2); c.fillRect(-5, 0, 10, 2); c.restore(); } }
  function drawLaser(c, t) { c.fillStyle = 'rgba(255,40,70,.35)'; c.fillRect(-14, -150, 28, 150); c.fillStyle = '#ff3a5a'; c.fillRect(-4, -150, 8, 150); c.fillStyle = '#fff'; c.fillRect(-1.5, -150, 3, 150); D.outlinedRoundRect(c, -18, -162, 36, 16, 6, '#2a2540', 3); }
  const VEH = { empilhadeira: drawForklift, carrinho: drawCart, papeis: drawPapers, laser: drawLaser };

  /** Faixa por onde passa: aviso -> corre -> some. dir alterna a cada passagem. */
  H.sweep = function (o) {
    o = Object.assign({ kind: 'empilhadeira', d: 36, hw: 62, damage: 10, speed: 520, warn: 1.7, first: 8, min: 7, max: 11, tall: 0, label: 'CUIDADO!' }, o);
    return {
      type: 'sweep', x: -999, y: 430, w: 10, d: o.d, damage: o.damage,
      update(dt, s) {
        if (this.st === undefined) { this.st = 'idle'; this.tm = o.first; this.a = 0; this.dir = 1; this.ly = 430; }
        if (this.st === 'idle') { if (!playing(s)) return; this.tm -= dt * pace(s); if (this.tm <= 0) { const p = s.player; this.ly = o.fixedY || U.clamp(p.y + U.rand(-30, 30), s.bounds.minY + o.d * 0.6, s.bounds.maxY - o.d * 0.6); this.dir = -this.dir; this.st = 'warn'; this.a = 0; this.beep = 0; this.hit = false; this.set = new Set(); G.Audio.sfx('tick'); } }
        else if (this.st === 'warn') { this.a += dt; if (this.a >= this.beep) { this.beep += 0.3; G.Audio.sfx('tick'); } this.y = this.ly; if (this.a >= o.warn) { this.st = 'run'; this.x = this.dir > 0 ? s.camX - 150 : s.camX + G.W + 150; G.Audio.sfx('boom'); G.Camera.shake(3, 0.3); } }
        else if (this.st === 'run') {
          this.x += this.dir * o.speed * dt; this.y = this.ly; const pl = s.player; if (playing(s)) crush(s, this.x, this.ly, o.hw * 0.7, o.d * 0.6, this.dir, 640, this.set);
          if (!this.hit && playing(s) && pl.z < 30 + o.tall && Math.abs(pl.x - this.x) < o.hw && Math.abs(pl.y - this.y) < o.d + 10) { this.hit = true; hurt(s, this, this.damage, this.dir, 330); FX.pow(pl.x, pl.y - 80, 'BAM!', 1); }
          if (this.dir > 0 ? this.x > s.camX + G.W + 180 : this.x < s.camX - 180) { this.st = 'idle'; this.tm = U.rand(o.min, o.max); }
        }
      },
      render(ctx, t) {
        if (this.st !== 'warn' && this.st !== 'run') return; const sc = G.Engine.scene, cx = sc.camX, y = this.ly, d = o.d;
        if (this.st === 'warn') {
          const p = this.a / o.warn, blink = Math.sin(t * (10 + 16 * p)) > 0;
          ctx.save(); ctx.fillStyle = blink ? 'rgba(255,60,40,.38)' : 'rgba(255,212,0,.3)'; ctx.fillRect(cx, y - d, G.W, d * 2);
          ctx.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 18; i++) { const sx = cx + ((i * 60 - t * 90 * this.dir) % (G.W + 60) + G.W + 60) % (G.W + 60) - 30; ctx.beginPath(); ctx.moveTo(sx, y - d); ctx.lineTo(sx + 22, y - d); ctx.lineTo(sx + 2, y + d); ctx.lineTo(sx - 20, y + d); ctx.fill(); }
          ctx.fillStyle = '#e8341c'; ctx.fillRect(cx, y - d - 3, G.W, 3); ctx.fillRect(cx, y + d, G.W, 3);
          // setas e aviso na borda de entrada
          const ex = this.dir > 0 ? cx + 70 : cx + G.W - 70; ctx.translate(ex, y); ctx.scale(this.dir, 1);
          const pul = 1 + 0.12 * Math.sin(t * 14); ctx.scale(pul, pul); D.outlinedPoly(ctx, [[-40, -26], [8, -26], [8, -46], [52, 0], [8, 46], [8, 26], [-40, 26]], blink ? '#ffd400' : '#ff7a1a', 5);
          ctx.restore(); ctx.save(); D.text(ctx, o.label, ex, y - d - 28, { size: 22, color: '#fff', stroke: '#e8341c', lw: 6, shadow: false }); if (o.tall === 0 && d > 60) D.text(ctx, 'PULE OU ESQUIVE!', ex, y + d + 20, { size: 15, color: '#ffd400', lw: 5, shadow: false }); ctx.restore();
        } else {
          ctx.save(); ctx.translate(this.x, y); ctx.scale(this.dir, 1); if (o.kind === 'laser') { for (let k = -d; k <= d; k += 20) { ctx.save(); ctx.translate(0, k); VEH.laser(ctx, t); ctx.restore(); } }
          else { D.shadow(ctx, 0, 0, 70, 12, 0.3); (VEH[o.kind] || drawForklift)(ctx, t);
            ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-70 - i * 30, -20 - i * 14); ctx.lineTo(-130 - i * 30, -20 - i * 14); ctx.stroke(); } }
          ctx.restore();
        }
      },
    };
  };

  /** Esteira que empurra quem esta em cima; inverte o sentido com aviso (setas piscando + texto). */
  H.belt = function (o) {
    o = Object.assign({ x: 500, y: 430, w: 190, d: 34, speed: 95, flip: 6, warn: 1.0 }, o);
    return {
      type: 'belt', x: o.x, y: o.y, w: o.w, d: o.d, damage: 0, interval: 99,
      update(dt, s) {
        if (this.dir === undefined) { this.dir = 1; this.tm = o.flip; this.off = 0; }
        this.tm -= dt; if (this.tm <= 0) { this.dir = -this.dir; this.tm = o.flip; G.Audio.sfx('select'); } this.off += this.dir * o.speed * dt;
        if (this.tm < o.warn) return; // parada breve na inversao (telegraph)
        const mv = (e) => { if (e.z < 10 && Math.abs(e.x - this.x) < this.w && Math.abs(e.y - this.y) < this.d + 6) { e.x += this.dir * o.speed * dt; } };
        if (s.player.hp > 0 && s.state === 'play') mv(s.player); for (const e of s.enemies) if (e.state !== 'dead') mv(e);
      },
      render(ctx, t) {
        const w = this.w, d = this.d, warn = this.tm < o.warn; ctx.save(); ctx.translate(this.x, this.y);
        D.outlinedRect(ctx, -w - 8, -d - 8, w * 2 + 16, d * 2 + 16, '#ffd400', 4); ctx.save(); ctx.beginPath(); ctx.rect(-w, -d, w * 2, d * 2); ctx.clip();
        ctx.fillStyle = '#3a3a48'; ctx.fillRect(-w, -d, w * 2, d * 2); ctx.strokeStyle = warn ? (Math.sin(t * 24) > 0 ? '#ff3a1a' : '#ffd400') : '#8a8aa0'; ctx.lineWidth = 6;
        const sp = 44, o2 = ((this.off % sp) + sp) % sp; for (let x = -w - sp; x < w + sp; x += sp) { const xx = x + o2; ctx.beginPath(); ctx.moveTo(xx - 10 * this.dir, -d + 4); ctx.lineTo(xx + 10 * this.dir, 0); ctx.lineTo(xx - 10 * this.dir, d - 4); ctx.stroke(); }
        ctx.restore(); D.outlinedRect(ctx, -w, -d, w * 2, d * 2, null, 4);
        if (warn) D.text(ctx, 'INVERTE!', 0, -d - 22, { size: 18, color: '#fff', stroke: '#e8341c', lw: 5, shadow: false }); ctx.restore();
      },
    };
  };
})();
