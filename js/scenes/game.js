/* Cena de jogo: belt-scroller. Camera lateral, ondas com trava, chefe, itens, pausa, resultados. */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, D = G.D, FX = G.FX, I = G.Input, C = G.Combat;
  const byY = (a, b) => a.y - b.y;
  const S = {
    usesTouch: true,
    enter(params) {
      const li = U.clamp(params.level || 0, 0, G.Levels.length - 1);
      this.levelIndex = li; this.level = G.Levels[li]; this.charId = params.charId || G.Save.data.char;
      this.bg = G.Backgrounds[this.level.bg] || G.Backgrounds.generic;
      C.scene = this; C.reset(); FX.clear(); G.Camera.reset(); G.HUD.reset();
      this.bounds = { minY: 340, maxY: 515 }; this.camX = 0; this.camMax = this.level.length - G.W;
      this.enemies = []; this.boss = null; this.projectiles = []; this.allies = []; this.items = []; this.controllers = []; this.hazards = [];
      this.props = (this.level.props || []).map(d => new G.Prop(d)); this.hazards = (this.level.hazards || []).map(d => new G.Hazard(d));
      this.player = new G.Player(G.Characters[this.charId], 140, 430);
      this.score = 0; this.time = 0; this.stats = { kills: 0, damageTaken: 0, coins: 0 };
      this.waves = (this.level.waves || []).slice().sort((a, b) => a.at - b.at); this.waveIdx = 0; this.activeWave = null; this.queue = []; this.waveClock = 0;
      this.freezeT = 0; this.slowT = 0; this.slowF = 1; this.flashC = '#fff'; this.flashT = 0; this.flashD = 0.2; this.banners = []; this.bossLine = null;
      this.paused = false; this.inputLocked = false; this.goT = 0; this.stateT = 0; this.dlg = null;
      const intro = this.level.intro || [];
      if (intro.length) { this.state = 'dialog'; this.dlg = { lines: intro, i: 0, t: 0 }; this.inputLocked = true; } else this.startPlay();
      G.Audio.music(this.level.music); this.syncTouch();
    },
    exit() { G.Touch.show(false); I.clear(); },
    syncTouch() { G.Touch.show(!this.paused && this.state !== 'dialog'); },
    startPlay() {
      this.state = 'play'; this.stateT = 0; this.inputLocked = false; this.dlg = null; this.syncTouch();
      this.banner('FASE ' + this.level.id, this.level.name.toUpperCase(), 2.0);
    },
    pause() { if (this.paused || !(this.state === 'play' || this.state === 'bossIntro')) return; this.paused = true; G.PauseOverlay.open(this); I.clear(); G.Touch.show(false); G.Audio.sfx('select'); },
    resume() { this.paused = false; I.clear(); this.syncTouch(); },

    // ------------- API para modulos -------------
    spawnEnemy(typeId, x, y, o) { const t = G.EnemyTypes[typeId] || G.EnemyTypes.irritado; const e = new G.Enemy(t, x, y, o); this.enemies.push(e); return e; },
    spawnBoss(typeId, x, y) {
      const t = G.BossTypes[typeId] || G.BossTypes.walter1; const b = new G.Boss(t, x, y || 430); this.boss = b; this.state = 'bossIntro'; this.stateT = 0;
      this.banner(t.name.toUpperCase(), t.title, 2.6, '#ff3b3b'); G.Audio.sfx('bossAppear'); G.Audio.music('boss'); G.Camera.shake(6, 0.6); return b;
    },
    spawnItem(type, x, y) { const it = new G.Item(type, x, y); this.items.push(it); return it; },
    addProjectile(p) { this.projectiles.push(p); return p; },
    addAlly(a) { this.allies.push(a); return a; },
    addController(c) { c.added = true; this.controllers.push(c); return c; },
    freeze(s) { this.freezeT = Math.max(this.freezeT, s); },
    flash(color, s) { this.flashC = color; this.flashT = this.flashD = s; },
    slowmo(f, s) { this.slowF = f; this.slowT = s; },
    addScore(n) { this.score += Math.round(n); },
    banner(title, sub, dur, color) { this.banners.push({ title, sub, t: 0, dur: dur || 2, color: color || '#ffd400' }); },
    /** empurra a entidade para fora de props solidos */
    pushOut(e) {
      if (e.z > 40) return;
      for (const p of this.props) {
        if (!p.solid || p.remove) continue; const dx = e.x - p.x, dy = e.y - p.y, ox = p.w + e.rx * 0.5 - Math.abs(dx), oy = p.d + 8 - Math.abs(dy);
        if (ox > 0 && oy > 0) { if (ox < oy * 2.2) e.x += (dx >= 0 ? 1 : -1) * ox; else e.y += (dy >= 0 ? 1 : -1) * oy; }
      }
    },
    onEnemyKilled(e, info) {
      if (e.isBoss) return this.onBossDefeated(e);
      this.stats.kills++; const pts = e.score * (1 + Math.min(C.combo.count, 20) * 0.05); this.addScore(pts);
      FX.text(e.x, e.y - e.height - 14, '+' + Math.round(pts), { color: '#ffd400', size: 16, life: 0.8 });
      if (Math.random() < (e.strong ? 0.6 : 0.26)) this.spawnItem(G.Items.roll(e.strong), e.x, e.y);
      C.addEnergy(5);
    },
    onBossDefeated(b) {
      this.addScore(b.score); this.state = 'victory'; this.stateT = 0; this.inputLocked = true; G.Audio.stopMusic(); G.Audio.sfx('victory');
      for (const e of this.enemies) if (e.alive && e.state !== 'dead') e.die(this, { dir: 1 });
      this.slowmo(0.35, 1.3); this.flash('#fff', 0.5); G.Camera.shake(12, 0.8); FX.confetti(b.x, b.y - 100, 70);
      FX.ring(b.x, b.y - 80, { r2: 400, color: '#ffd400', lw: 14, life: 0.7 });
      this.spawnItem('heart', b.x - 40, b.y + 10); this.spawnItem('coin', b.x + 30, b.y + 20); this.spawnItem('coin', b.x + 60, b.y);
      this.bossLine = { text: b.type.defeatLine || '...', t: 2.4, x: b.x, y: b.y - b.height - 30 };
      this.player.setState('victory'); this.player.invuln = 99; this.syncTouch();
    },
    onBossIntroEnd(b) { this.state = 'play'; this.bossLine = { text: b.type.intro || '', t: 2.4, x: b.x, y: b.y - b.height - 30 }; },
    onPlayerDeath() {
      this.state = 'defeat'; this.stateT = 0; this.inputLocked = true; G.Audio.stopMusic(); G.Audio.sfx('defeat'); this.slowmo(0.4, 0.8); G.Touch.show(false);
    },
    finish() {
      const p = this.player, hpF = p.hp / p.maxHp, par = this.level.parTime || 180;
      const timeBonus = Math.max(0, Math.round((par - this.time) * 8)), noDmg = this.stats.damageTaken === 0 ? 1500 : 0, hpBonus = Math.round(hpF * 1000);
      const total = this.score + timeBonus + noDmg + hpBonus;
      const stars = 1 + (hpF >= 0.4 ? 1 : 0) + (hpF >= 0.7 && C.combo.max >= 8 ? 1 : 0);
      const newBest = G.Save.submit(this.levelIndex, { score: total, stars });
      G.Save.set({ char: this.charId });
      G.Engine.setScene('results', { level: this.levelIndex, charId: this.charId, res: { base: this.score, timeBonus, noDmg, hpBonus, total, kills: this.stats.kills, time: this.time, maxCombo: C.combo.max, hpF, stars, newBest } });
    },

    // ------------- loop -------------
    update(dt) {
      if (this.paused) { G.PauseOverlay.update(dt); return; }
      if (this.state === 'dialog') return this.updateDialog(dt);
      if ((I.pressed('pause')) && (this.state === 'play' || this.state === 'bossIntro')) { this.pause(); return; }
      if (this.freezeT > 0) { this.freezeT -= dt; return; }
      let gd = dt; if (this.slowT > 0) { this.slowT -= dt; gd = dt * this.slowF; }
      this.stateT += dt; if (this.state !== 'defeat') this.time += gd;
      C.update(gd);
      this.player.update(gd, this);
      for (const c of this.controllers) c.update(gd);
      for (const e of this.enemies) e.update(gd, this);
      if (this.boss) this.boss.update(gd, this);
      for (const a of this.allies) a.update(gd, this);
      for (const p of this.projectiles) p.update(gd, this);
      for (const it of this.items) it.update(gd, this);
      for (const p of this.props) p.update(gd);
      for (const h of this.hazards) h.update(gd, this);
      this.cleanup();
      if (this.state === 'play') this.updateWaves(gd);
      this.updateCamera(gd);
      FX.update(gd);
      if (this.flashT > 0) this.flashT -= dt;
      for (const b of this.banners) b.t += dt; this.banners = this.banners.filter(b => b.t < b.dur);
      if (this.bossLine) { this.bossLine.t -= dt; if (this.bossLine.t <= 0) this.bossLine = null; }
      if (this.goT > 0) this.goT -= dt;
      if (this.state === 'victory' && this.stateT > 3.6) { this.state = 'done'; this.finish(); }
      if (this.state === 'defeat' && this.stateT > 2.4) { this.state = 'done'; G.Engine.setScene('gameover', { level: this.levelIndex, charId: this.charId, score: this.score }); }
    },
    cleanup() {
      const f = a => { let j = 0; for (let i = 0; i < a.length; i++) { if (!(a[i].remove || a[i].dead || a[i].done)) a[j++] = a[i]; } a.length = j; };
      f(this.enemies); f(this.projectiles); f(this.items); f(this.props); f(this.controllers); f(this.allies);
      if (this.boss && this.boss.remove) this.boss = this.state === 'victory' || this.state === 'done' ? this.boss : null;
    },
    updateDialog(dt) {
      const d = this.dlg; d.t += dt; const line = d.lines[d.i], text = typeof line === 'string' ? line : line.text;
      if (I.confirm() || I.click) { if (d.t * 40 < text.length) d.t = 99; else { d.i++; d.t = 0; G.Audio.sfx('select'); if (d.i >= d.lines.length) this.startPlay(); } }
      FX.update(dt);
    },
    updateCamera(dt) {
      const nextW = this.waves[this.waveIdx]; let max = this.level.length - G.W;
      if (this.activeWave) max = Math.min(max, this.activeWave.at); else if (nextW && nextW.lock) max = Math.min(max, nextW.at);
      this.camMax = Math.max(max, this.camX);
      const tgt = Math.min(this.camMax, Math.max(0, this.player.x - 380));
      if (tgt > this.camX) this.camX += (tgt - this.camX) * Math.min(1, dt * 6);
      if (this.camX > this.camMax) this.camX = this.camMax;
    },
    updateWaves(dt) {
      const nextW = this.waves[this.waveIdx];
      if (!this.activeWave && nextW && this.camX >= nextW.at - 3) { this.startWave(nextW); }
      if (this.queue.length) {
        this.waveClock += dt;
        for (let i = 0; i < this.queue.length;) { const q = this.queue[i]; if (this.waveClock >= q.at && this.enemies.length < 8) { this.doSpawn(q); this.queue.splice(i, 1); } else i++; }
      }
      if (this.activeWave && !this.queue.length && this.enemies.length === 0) { this.activeWave = null; this.waveIdx++; this.goT = 4; G.Audio.sfx('pickup'); FX.text(this.player.x, this.player.y - 190, 'ONDA LIMPA!', { color: '#7dffb0', size: 24, life: 1.1 }); }
      if (!nextW && !this.activeWave && !this.boss && this.enemies.length === 0 && !this.queue.length && this.camX >= this.camMax - 3) this.spawnBoss(this.level.boss, this.level.bossX || this.level.length - 160, 430);
    },
    startWave(w) {
      if (w.lock) { this.activeWave = w; } else this.waveIdx++;
      this.waveClock = 0; let n = 0;
      for (const g of w.enemies) for (let k = 0; k < (g.count || 1); k++) this.queue.push({ type: g.type, strong: g.strong, at: (g.delay || 0) + k * 0.7 + n * 0.05, side: g.side });
      if (w.lock) this.banner('ONDA ' + (this.waveIdx + 1) + '/' + this.waves.length, 'Clientes se aproximam!', 1.3, '#ff8a00');
    },
    doSpawn(q) {
      const left = q.side ? q.side === 'l' : Math.random() < 0.5, x = left ? this.camX - 40 : this.camX + G.W + 40, y = U.rand(this.bounds.minY, this.bounds.maxY);
      this.spawnEnemy(q.type, Math.max(5, x), y, { strong: q.strong });
    },

    // ------------- desenho -------------
    draw(ctx) {
      const t = G.Engine.time, bg = this.bg;
      ctx.save(); ctx.translate(G.Camera.ox, G.Camera.oy);
      bg.drawFar(ctx, this.camX, t); bg.drawMid(ctx, this.camX, t); bg.drawFloor(ctx, this.camX, t);
      ctx.save(); ctx.translate(-Math.round(this.camX), 0);
      for (const h of this.hazards) h.render(ctx, t, bg);
      const list = this._dl || (this._dl = []); list.length = 0;
      list.push(this.player);
      for (const a of this.enemies) list.push(a); if (this.boss) list.push(this.boss);
      for (const a of this.props) list.push(a); for (const a of this.items) list.push(a); for (const a of this.projectiles) list.push(a); for (const a of this.allies) list.push(a);
      list.sort(byY);
      for (const d of list) {
        if (d.x < this.camX - 160 || d.x > this.camX + G.W + 160) continue;
        if (d.render) d.render(ctx, t, d === this.player ? this : bg); else if (d.draw) { ctx.save(); ctx.translate(d.x, d.y - (d.z || 0)); d.draw(ctx, t); ctx.restore(); }
      }
      for (const c of this.controllers) if (c.draw) { ctx.save(); c.draw(ctx, t); ctx.restore(); }
      if (this.bossLine && this.boss) { const bl = this.bossLine; D.speech(ctx, this.boss.x, this.boss.y - this.boss.height - 36, 300, 44, bl.text, { size: 13 }); }
      FX.draw(ctx);
      ctx.restore();
      if (bg.drawFront) bg.drawFront(ctx, this.camX, t);
      ctx.restore();
      for (const c of this.controllers) if (c.drawScreen) { ctx.save(); c.drawScreen(ctx, t); ctx.restore(); }
      if (this.flashT > 0) { ctx.globalAlpha = Math.min(1, this.flashT / this.flashD); ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
      if (this.player.hp / this.player.maxHp < 0.25 && this.player.hp > 0) { const a = 0.15 + 0.1 * Math.sin(t * 8); const g = ctx.createRadialGradient(480, 270, 250, 480, 270, 560); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,0,0,' + a * 2 + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H); }
      G.HUD.draw(ctx, this);
      this.drawGo(ctx, t); this.drawHints(ctx, t); this.drawBanners(ctx);
      if (this.state === 'dialog') this.drawDialog(ctx);
      if (this.state === 'victory' && this.stateT > 0.9) { const p = Math.min(1, (this.stateT - 0.9) / 0.8); D.text(ctx, 'FASE COMPLETA!', 480, 250, { size: 56, color: '#ffd400', lw: 11, scale: 0.4 + 0.6 * U.ease75(p), rot: -0.05, alpha: Math.min(1, p * 3) }); }
      if (this.state === 'defeat') { ctx.fillStyle = 'rgba(20,0,0,' + Math.min(0.5, this.stateT * 0.3) + ')'; ctx.fillRect(0, 0, G.W, G.H); }
      if (this.paused) G.PauseOverlay.draw(ctx);
    },
    drawGo(ctx, t) {
      if (this.state !== 'play' || this.activeWave || this.enemies.length || this.queue.length || this.camX >= this.camMax - 20 || this.waveIdx === 0 && this.time < 3) return;
      const k = Math.floor(t * 3) % 2; if (!k) return; ctx.save(); ctx.translate(880 + Math.sin(t * 8) * 8, 270);
      D.outlinedPoly(ctx, [[-40, -20], [10, -20], [10, -40], [50, 0], [10, 40], [10, 20], [-40, 20]], '#ffd400', 5); D.text(ctx, 'VAI!', -10, 0, { size: 20, color: '#e8341c', stroke: '#fff', lw: 4, shadow: false }); ctx.restore();
    },
    drawHints(ctx, t) {
      if (!this.level.tutorial || this.state !== 'play') return; const tc = G.Engine.isTouch, T = this.time;
      const hints = tc ? ['Arraste na esquerda para andar', 'ATAQUE: segure para combo!', 'PULO e ESQUIVA (invencível!)', 'Encha a barra e use ESPECIAL!']
        : ['WASD / Setas: andar', 'J: atacar (segure para combo)', 'ESPAÇO: pular  ·  L: esquivar (invencível!)', 'Encha a barra e aperte K: ESPECIAL!'];
      const i = Math.floor(T / 5); if (i >= hints.length || T < 1.5) return; const a = Math.min(1, (5 - T % 5) * 2, (T % 5) * 2);
      ctx.save(); ctx.globalAlpha = Math.max(0, a); D.panel(ctx, 480 - 230, 470, 460, 38, { r: 12 }); D.text(ctx, hints[i], 480, 490, { size: 17, color: '#fff', lw: 0, shadow: false, maxW: 430 }); ctx.restore();
    },
    drawBanners(ctx) {
      for (const b of this.banners) {
        const p = b.t / b.dur, inP = U.ease75(Math.min(1, b.t / 0.5)), out = Math.min(1, (b.dur - b.t) / 0.3);
        ctx.save(); ctx.globalAlpha = Math.max(0, out); ctx.translate((1 - inP) * -700, 0);
        ctx.fillStyle = 'rgba(30,5,60,.75)'; ctx.fillRect(0, 190, G.W, 86); ctx.fillStyle = b.color; ctx.fillRect(0, 190, G.W, 5); ctx.fillRect(0, 271, G.W, 5);
        D.text(ctx, b.title, 480, 224, { size: 44, color: b.color, lw: 9, maxW: 860 }); D.text(ctx, b.sub || '', 480, 258, { size: 18, color: '#fff', lw: 4, maxW: 800 }); ctx.restore();
      }
    },
    drawDialog(ctx) {
      const d = this.dlg, line = d.lines[d.i], who = typeof line === 'string' ? null : line.who, text = typeof line === 'string' ? line : line.text;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, G.W, G.H);
      D.panel(ctx, 80, 360, 800, 130, { r: 18 });
      if (who) D.text(ctx, who, 110, 384, { size: 18, align: 'left', color: '#ff8a00' });
      const n = Math.min(text.length, Math.floor(d.t * 40)); D.paragraph(ctx, text.slice(0, n), 110, who ? 416 : 410, 740, 26, { size: 21 });
      D.text(ctx, G.Engine.isTouch ? 'TOQUE PARA CONTINUAR ▶' : 'ENTER / J ▶', 850, 472, { size: 13, align: 'right', color: '#ffd400', lw: 3, alpha: 0.6 + 0.4 * Math.sin(G.Engine.time * 6) });
    },
  };
  G.Engine.register('game', S);
})();
