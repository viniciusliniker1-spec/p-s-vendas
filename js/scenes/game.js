/* Cena de jogo: ondas, chefe, checkpoint, dicas, Plantao Infinito. HUD, avisos e dialogos sao DOM (js/ui). */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, D = G.D, FX = G.FX, I = G.Input, C = G.Combat, V = G.View, byY = (a, b) => (a.char ? a.y + 6 : a.y) - (b.char ? b.y + 6 : b.y);
  const TIPS = [
    { id: 'move', t: ['Arraste o direcional para andar', 'WASD ou setas para andar'] },
    { id: 'chain', t: ['Toque ATACAR 4x: soco, soco, chute, poder!', 'Aperte J 4x: soco, soco, chute, poder!'] },
    { id: 'dodge', t: ['ESQUIVA na hora do golpe = ESQUIVA PERFEITA', 'L na hora do golpe = ESQUIVA PERFEITA'] },
    { id: 'dash', t: ['ESQUIVA e ATACAR em seguida = VOADORA', 'L e J em seguida = VOADORA'] },
    { id: 'air', t: ['PULAR e ATACAR = pula-pula na cabeça deles', 'ESPAÇO e J = pula-pula na cabeça deles'] },
    { id: 'aerial', t: ['Depois do CHUTE: PULAR e ATACAR 3x = CRAVADA', 'Depois do chute: ESPAÇO e J 3x = CRAVADA'] },
    { id: 'throw', t: ['Perto de uma caixa: ATACAR pega e arremessa', 'Perto de uma caixa: J pega e arremessa'], any: true },
    { id: 'mate', t: ['Toque no rosto do COLEGA para chamar reforço', 'Aperte I para chamar um colega'] },
    { id: 'charge', t: ['SEGURE ATACAR e solte: golpe carregado', 'SEGURE J e solte: golpe carregado'] },
    { id: 'resolve', t: ['Cliente TONTO? ATAQUE para carimbar RESOLVIDO', 'Cliente TONTO? J para carimbar RESOLVIDO'] },
  ];
  /** desafios: contam pelos nomes de golpe que ja passam pelo medidor NPS */
  const MIS = [
    { m: 'arremesso', n: 3, t: 'Acerte com objetos', lv: 0 }, { m: 'resolvido', n: 2, t: 'Carimbe RESOLVIDO', lv: 0 }, { m: 'boliche', n: 4, t: 'Derrube com boliche', lv: 0 }, { m: 'spike', n: 2, t: 'Crave no combo aéreo', lv: 0 },
    { m: 'perfeita', n: 2, t: 'Esquivas perfeitas', lv: 1 }, { m: 'devolucao', n: 2, t: 'Devolva reclamações', lv: 1 }, { m: 'paredao', n: 2, t: 'Jogue na parede', lv: 1 }, { m: 'air', n: 5, t: 'Pula-pula na cabeça', lv: 1 }, { m: 'cenario', n: 1, t: 'Use o cenário contra eles', lv: 4 }, { m: 'stomp', n: 2, t: 'Pise em quem caiu', lv: 1 },
  ];
  const S = {
    newMission() { const l = this.endless ? Math.max(1, this.levelIndex) : this.levelIndex, o = MIS.filter(q => q.lv <= l && (!this.mission || q.m !== this.mission.m) && !(this.endless && q.m === 'cenario')); this.mission = Object.assign({ c: 0 }, U.pick(o)); G.HUD.mission(this.mission); },
    missionHit(m) {
      const q = this.mission; if (!q || q.ok || q.m !== m || this.state === 'victory') return; q.c++; G.HUD.mission(q); if (q.c < q.n) return; q.ok = true; const p = this.player; this.addScore(1500); p.heal(p.maxHp * 0.25); p.energy = Math.min(100, p.energy + 50); p.mateCd = 0; G.Audio.sfx('perk'); FX.text(p.x, p.y - 200, 'DESAFIO CUMPRIDO!', { color: '#38e54d', size: 28, life: 1.6 }); FX.confetti(p.x, p.y - 120, 30); setTimeout(() => { if (this.mission === q) G.HUD.mission(null); }, 2600);
    },
    enter(p) {
      const end = !!p.endless; this.endless = end; const li = end ? 0 : U.clamp(p.level || 0, 0, G.Levels.length - 1); this.levelIndex = li; this.charId = p.charId || G.Save.data.char; this.params = p;
      G.Perks.run = end ? (p.keepRun ? G.Perks.run || {} : {}) : null; this.level = end ? G.Plantao.level() : G.Levels[li]; this.hpMul = this.dmgMul = 1; this.bgi = 0; this.bg = G.Backgrounds[this.level.bg] || G.Backgrounds.generic;
      C.scene = this; C.reset(); G.Style.reset(); FX.clear(); G.Camera.reset(); V.reset(); I.clear();
      this.bounds = { minY: 340, maxY: 515 }; this.camX = 0; this.camMax = this.level.length - G.W; this.enemies = []; this.boss = null; this.projectiles = []; this.allies = []; this.items = []; this.controllers = [];
      this.props = (this.level.props || []).map(d => new G.Prop(d)); this.hazards = (this.level.hazards || []).map(d => (d.constructor === Object ? new G.Hazard(d) : new G.Hazard(d)));
      this.player = new G.Player(G.Characters[this.charId], end ? 480 : 140, 430); this.score = 0; this.time = 0; this.stats = { kills: 0, damageTaken: 0, coins: 0 };
      this.waves = (this.level.waves || []).slice().sort((a, b) => a.at - b.at); this.waveIdx = 0; this.activeWave = null; this.queue = []; this.waveClock = 0; this.waveN = 0; this.nextT = 1.2; this.continued = !!p.resume;
      this.freezeT = 0; this.slowT = 0; this.slowF = 1; this.flashT = 0; this.flashD = 0.2; this.flashC = '#fff'; this.bossLine = null; this.paused = false; this.inputLocked = false; this.goT = 0; this.stateT = 0; this.dlg = null;
      this.tips = !end && li === 0 && !G.Save.data.tut ? TIPS.map(t => Object.assign({ n: 0 }, t)) : []; this.tipT = 0; this.x0 = 140;
      if (p.resume) { const w = p.resume.wave; this.waveIdx = w; this.score = Math.round(p.resume.score / 2); const at = w < this.waves.length ? this.waves[w].at : this.camMax; this.camX = Math.max(0, at - 120); this.player.x = this.camX + 300; this.props = this.props.filter(q => q.x > this.camX + 380); }
      V.follow(this.player.x - this.camX, 1, 0, true); G.HUD.reset(this); this.mission = null; this.oculto = end ? -1 : U.randi(1, Math.max(1, this.waves.length - 1)); this.newMission(); const intro = p.resume ? [] : this.level.intro || [];
      if (intro.length) { this.state = 'dialog'; this.dlg = { lines: intro, i: 0 }; this.inputLocked = true; G.HUD.dialog(intro[0], 0, intro.length); } else this.startPlay();
      G.Audio.music(this.level.music); G.Touch.show(true);
    },
    exit() { I.clear(); G.HUD.dialog(null); G.HUD.toast(null); },
    nextDialog() { if (!this.dlg) return; if (G.HUD.typing()) return; this.dlg.i++; G.Audio.sfx('select'); if (this.dlg.i >= this.dlg.lines.length) this.skipDialog(); else G.HUD.dialog(this.dlg.lines[this.dlg.i], this.dlg.i, this.dlg.lines.length); },
    skipDialog() { if (this.state !== 'dialog') return; G.HUD.dialog(null); this.startPlay(); },
    startPlay() { this.state = 'play'; this.stateT = 0; this.inputLocked = false; this.dlg = null; I.clear(); this.banner(this.endless ? 'PLANTÃO INFINITO' : 'FASE ' + this.level.id, this.endless ? this.level.subtitle : this.level.name, 1.8); },
    pause() { if (this.paused || G.Screens.open || !(this.state === 'play' || this.state === 'bossIntro')) return; this.paused = true; I.clear(); G.Audio.sfx('select'); G.Screens.show('pause'); },
    resume() { this.paused = false; I.clear(); },

    // ------------- API usada por herois, inimigos e chefes -------------
    spawnEnemy(id, x, y, o) { const e = new G.Enemy(G.EnemyTypes[id] || G.EnemyTypes.irritado, x, y, o); this.enemies.push(e); return e; },
    spawnBoss(id, x, y) { const t = G.BossTypes[id] || G.BossTypes.walter1, b = new G.Boss(t, x, y || 430); this.boss = b; this.state = 'bossIntro'; this.stateT = 0; this.banner(t.name, t.title, 2.4, '#ff334b', true); G.Audio.sfx('bossAppear'); G.Audio.music('boss'); G.Camera.shake(6, 0.6); return b; },
    spawnItem(type, x, y) { const it = new G.Item(type, x, y); this.items.push(it); return it; },
    addProjectile(p) { this.projectiles.push(p); return p; }, addAlly(a) { this.allies.push(a); return a; }, addController(c) { c.added = true; this.controllers.push(c); return c; },
    freeze(s) { this.freezeT = Math.max(this.freezeT, s); }, flash(c, s) { this.flashC = c; this.flashT = this.flashD = s; }, slowmo(f, s) { this.slowF = f; this.slowT = s; }, addScore(n) { this.score += Math.round(n); },
    banner(t, sub, dur, color, boss) { G.HUD.banner(t, sub, dur || 1.8, color || '#ffd000', boss); },
    pushOut(e) { if (e.z > 40) return; for (const p of this.props) { if (!p.solid || p.remove) continue; const dx = e.x - p.x, dy = e.y - p.y, ox = p.w + e.rx * 0.5 - Math.abs(dx), oy = p.d + 8 - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox < oy * 2.2) e.x += (dx >= 0 ? 1 : -1) * ox; else e.y += (dy >= 0 ? 1 : -1) * oy; } } },
    onEnemyKilled(e, info) {
      if (e.isBoss) return this.onBossDefeated(e); this.stats.kills++; const pts = e.score * (1 + Math.min(C.combo.count, 20) * 0.05) * G.Style.mul(); this.addScore(pts); FX.text(e.x, e.y - e.height - 14, '+' + Math.round(pts), { color: '#ffd400', size: 16, life: 0.8 });
      if (e.type.id === 'oculto') { for (let i = 0; i < 4; i++) this.spawnItem('coin', e.x + U.rand(-30, 30), e.y); this.spawnItem(U.pick(['cafe', 'estrela']), e.x, e.y); this.player.energy = Math.min(100, this.player.energy + 40); FX.text(e.x, e.y - 170, 'IDENTIFICADO!', { color: '#ffe14a', size: 30, life: 1.5 }); }
      if (Math.random() < (e.strong ? 0.6 : 0.24)) this.spawnItem(G.Items.roll(e.strong), e.x, e.y); const v = G.Perks.n('vale'); if (v) this.player.heal(3 * v);
      // ultimo da onda: um instante de camera lenta
      if (this.activeWave && !this.queue.length && this.enemies.every(o => o === e || o.state === 'dead') && !this.boss) { this.slowmo(0.3, 0.32); V.focus(1.09, 0.32, e.x - this.camX, e.y - 80); }
    },
    onBossDefeated(b) {
      this.addScore(b.score * G.Style.mul()); G.Audio.sfx('boom'); for (const e of this.enemies) if (e.alive && e.state !== 'dead') e.die(this, { dir: 1 }); for (const p of this.projectiles) if (p.owner === 'enemy') p.dead = true;
      this.slowmo(0.2, 1.0); V.focus(1.14, 1.0, b.x - this.camX, b.y - 90); this.flash('#fff', 0.35); G.Camera.shake(14, 0.8); FX.confetti(b.x, b.y - 100, 70); FX.ring(b.x, b.y - 80, { r2: 420, color: '#ffd400', lw: 18, life: 0.8 }); FX.stamp(b.x, b.y - 120, 'RESOLVIDO!'); this.bossLine = { text: b.type.defeatLine || '...', t: 2.4 };
      if (this.endless) { this.state = 'play'; G.Audio.music(this.level.music); this.spawnItem('heart', b.x - 40, b.y); this.spawnItem('cafe', b.x + 40, b.y); return; }
      this.state = 'victory'; this.stateT = 0; this.inputLocked = true; G.Audio.stopMusic(); G.Audio.sfx('victory'); this.player.mv = null; this.player.flags.charging = false; this.player.chargeT = 0; if (this.player.state !== 'special') this.player.setState('victory'); this.player.invuln = 99; if (G.Save.data.tut === false && this.levelIndex === 0) G.Save.set({ tut: true });
    },
    onBossIntroEnd(b) { this.state = 'play'; this.bossLine = { text: b.type.intro || '', t: 2.6 }; },
    onPlayerDeath() { this.state = 'defeat'; this.stateT = 0; this.inputLocked = true; G.Audio.stopMusic(); G.Audio.sfx('defeat'); this.slowmo(0.3, 0.9); V.focus(1.13, 1.4, this.player.x - this.camX, this.player.y - 60); },
    finish() {
      const p = this.player, f = p.hp / p.maxHp, par = this.level.parTime || 180, timeBonus = Math.max(0, Math.round((par - this.time) * 8)), noDmg = this.stats.damageTaken === 0 ? 1500 : 0, hpBonus = Math.round(f * 1000), total = this.score + timeBonus + noDmg + hpBonus;
      const goals = [true, !this.continued && f >= 0.4, !this.continued && G.Style.best >= 5], stars = goals.filter(Boolean).length, first = !G.Save.data.picks[this.levelIndex], newBest = G.Save.submit(this.levelIndex, { score: total, stars });
      G.Screens.show('results', { level: this.levelIndex, charId: this.charId, goals, stars, first, newBest, total, timeBonus, noDmg, hpBonus, base: this.score, kills: this.stats.kills, time: this.time, combo: C.combo.max, rank: G.Style.best, line: G.Story.victory(this.levelIndex, this.charId) });
    },

    // ------------- dicas da fase 1: so somem quando a pessoa faz -------------
    tipDone(id) { const t = this.tips.find(q => q.id === id); if (!t || t.ok) return; const cur = this.tips.find(q => !q.ok); t.ok = true; if (cur === t) { G.HUD.toast('Boa!', true); this.tipT = -0.9; G.Audio.sfx('pickup'); } if (this.tips.every(q => q.ok)) G.Save.set({ tut: true }); },
    updateTips(dt) {
      const cur = this.tips.find(q => !q.ok); if (!cur) { if (this.tips.length && this.tipT < 0) { this.tipT += dt; if (this.tipT >= 0) G.HUD.toast(null); } return; } this.tipT += dt; if (this.tipT < 0) return;
      if (cur.id === 'move' && Math.abs(this.player.x - this.x0) > 90) return this.tipDone('move'); if (cur.id === 'chain' && this.player.mv && this.player.mv.id === 'fin') return this.tipDone('chain');
      const ready = cur.id === 'move' || cur.any || this.enemies.some(e => e.state !== 'dead') || this.boss; G.HUD.toast(ready && this.state === 'play' ? cur.t[G.Engine.isTouch ? 0 : 1] : null); if (ready) cur.n += dt; if (cur.n > 14) { cur.ok = true; this.tipT = -0.6; }
    },

    // ------------- loop -------------
    update(dt) {
      if (this.paused || G.Screens.open || this.state === 'done') return; if (this.state === 'dialog') { FX.update(dt); return; }
      if (I.pressed('pause')) { this.pause(); return; } if (this.freezeT > 0) { this.freezeT -= dt; return; }
      let gd = dt; if (this.slowT > 0) { this.slowT -= dt; gd = dt * this.slowF; } this.stateT += dt; if (this.state !== 'defeat' && this.state !== 'victory') this.time += gd;
      C.update(gd); G.Style.update(gd); this.player.update(gd, this);
      for (const c of this.controllers.slice()) c.update(gd); for (const e of this.enemies.slice()) e.update(gd, this); if (this.boss) this.boss.update(gd, this);
      for (const a of this.allies) a.update(gd, this); for (const p of this.projectiles.slice()) p.update(gd, this); for (const it of this.items) it.update(gd, this); for (const p of this.props) p.update(gd); for (const h of this.hazards) h.update(gd, this);
      this.cleanup(); if (this.state === 'play') (this.endless ? this.updateEndless(gd) : this.updateWaves(gd)); this.updateCamera(gd); this.updateTips(dt); FX.update(gd);
      if (this.flashT > 0) this.flashT -= dt; if (this.bossLine) { this.bossLine.t -= dt; if (this.bossLine.t <= 0) this.bossLine = null; } if (this.goT > 0) this.goT -= dt;
      if (this.state === 'victory' && this.player.state !== 'victory' && this.player.state !== 'special') this.player.setState('victory');
      if (this.state === 'victory' && this.stateT > 3.0) { this.state = 'done'; this.finish(); }
      if (this.state === 'defeat' && this.stateT > 1.9) {
        this.state = 'done'; if (this.endless) { const b = G.Save.data.plantao, nb = this.waveN > b.wave || (this.waveN === b.wave && this.score > b.score); if (nb) G.Save.set({ plantao: { wave: this.waveN, score: this.score } }); G.Screens.show('gameover', { endless: true, wave: this.waveN, score: this.score, nb, charId: this.charId, kills: this.stats.kills }); }
        else G.Screens.show('gameover', { level: this.levelIndex, charId: this.charId, score: this.score, resume: { wave: this.boss ? this.waves.length : this.waveIdx, score: this.score }, atBoss: !!this.boss });
      }
    },
    cleanup() { const f = a => { let j = 0; for (let i = 0; i < a.length; i++) if (!(a[i].remove || a[i].dead || a[i].done)) a[j++] = a[i]; a.length = j; }; f(this.enemies); f(this.projectiles); f(this.items); f(this.props); f(this.controllers); f(this.allies); if (this.boss && this.boss.remove && this.state !== 'victory' && this.state !== 'done') this.boss = null; },
    updateCamera(dt) {
      if (!this.endless) { const nw = this.waves[this.waveIdx]; let max = this.level.length - G.W; if (this.activeWave) max = Math.min(max, this.activeWave.at); else if (nw && nw.lock) max = Math.min(max, nw.at); this.camMax = Math.max(max, this.camX); const tgt = Math.min(this.camMax, Math.max(0, this.player.x - 400)); if (tgt > this.camX) this.camX += Math.min((tgt - this.camX) * Math.min(1, dt * 6), 520 * dt); }
      const b = this.boss, px = this.player.x - this.camX; let f = px; if (this.state === 'bossIntro' && b) f = U.lerp(px, b.x - this.camX, 0.75); else if (this.state === 'play') { const n = b && b.hp > 0 ? b : null; if (n && Math.abs(n.x - this.player.x) < V.w * 1.1) f = px + U.clamp((n.x - this.player.x) * 0.36, -V.w * 0.3, V.w * 0.3); }
      V.follow(f, this.player.facing, dt);
    },
    cap() { return V.portrait ? 6 : 8; },
    runQueue(dt) { if (!this.queue.length) return; this.waveClock += dt; const alive = this.enemies.filter(e => e.state !== 'dead').length; let n = alive; for (let i = 0; i < this.queue.length;) { const q = this.queue[i]; if (this.waveClock >= q.at && n < this.cap()) { this.doSpawn(q); n++; this.queue.splice(i, 1); } else i++; } },
    updateWaves(dt) {
      const nw = this.waves[this.waveIdx]; if (!this.activeWave && nw && this.camX >= nw.at - 3) this.startWave(nw); this.runQueue(dt);
      if (this.activeWave && !this.queue.length && !this.enemies.length) { this.activeWave = null; this.waveIdx++; this.goT = 5; G.Audio.sfx('pickup'); this.player.heal(6); }
      if (!nw && !this.activeWave && !this.boss && !this.enemies.length && !this.queue.length && this.camX >= this.camMax - 3) this.spawnBoss(this.level.boss, this.level.bossX || this.level.length - 160, 430);
    },
    updateEndless(dt) {
      this.runQueue(dt); if (this.activeWave && !this.queue.length && !this.enemies.length && !(this.boss && this.boss.hp > 0) && !this.boss) { this.activeWave = null; this.nextT = 1.6; G.Audio.sfx('pickup'); this.player.heal(this.waveN > 10 ? 3 : 8); if (this.waveN % 3 === 0) { this.nextT = 1; G.Screens.show('perks', { endless: true }); } }
      if (!this.activeWave) { this.nextT -= dt; if (this.nextT <= 0) {
        this.waveN++; const n = this.waveN; this.levelIndex = Math.min(9, Math.floor(n / 2.5)); this.hpMul = 1 + Math.max(0, n - 6) * 0.055; this.dmgMul = 1 + Math.max(0, n - 6) * 0.05; if (n > 1 && n % 5 === 1) { this.bgi = (this.bgi + 1) % 10; this.bg = G.Backgrounds['fase' + (this.bgi + 1)] || this.bg; this.flash('#fff', 0.5); this.props = G.Plantao.props().map(d => new G.Prop(d)); }
        const bs = G.Plantao.boss(n); this.waveClock = 0; if (bs) { this.activeWave = { at: 0 }; this.spawnBoss(bs, 780, 430); } else this.startWave(G.Plantao.wave(n)); if (!bs) this.banner('ONDA ' + n, 'Recorde: ' + G.Save.data.plantao.wave, 1.2, '#ff7b00');
      } }
    },
    startWave(w) { if (w.lock) this.activeWave = w; else this.waveIdx++; this.waveClock = 0; let n = 0; for (const g of w.enemies) for (let k = 0; k < (g.count || 1); k++) this.queue.push({ type: g.type, strong: g.strong, at: (g.delay || 0) + k * 0.55 + n * 0.05, side: g.side }); G.HUD.wave(this); if (this.waveIdx === this.oculto || (this.endless && this.waveN > 2 && Math.random() < 0.22)) { this.oculto = -1; this.queue.push({ type: 'oculto', at: 2.2 }); } if (this.endless && this.waveN % 3 === 1 && this.waveN > 1) this.newMission(); },
    doSpawn(q) { const left = q.side ? q.side === 'l' : Math.random() < 0.4; if (q.type === 'oculto') this.banner('Cliente Oculto!', 'Pegue antes que ele fuja', 1.5, '#ffe14a'); this.spawnEnemy(q.type, Math.max(5, left ? this.camX - 40 : this.camX + G.W + 40), U.rand(this.bounds.minY, this.bounds.maxY), { strong: q.strong }); },

    // ------------- desenho -------------
    draw(ctx) {
      const t = G.Engine.time, bg = this.bg, x0 = this.camX + V.x, x1 = x0 + V.w; ctx.save(); ctx.translate(G.Camera.ox, G.Camera.oy);
      bg.drawFar(ctx, this.camX, t); bg.drawMid(ctx, this.camX, t); bg.drawFloor(ctx, this.camX, t); ctx.save(); ctx.translate(-Math.round(this.camX), 0);
      for (const h of this.hazards) h.render(ctx, t, bg); FX.drawBack(ctx);
      const L = this._dl || (this._dl = []); L.length = 0; L.push(this.player); for (const a of [this.enemies, this.props, this.items, this.projectiles, this.allies]) for (const e of a) L.push(e); if (this.boss) L.push(this.boss); L.sort(byY);
      for (const d of L) { if (d.x < x0 - 180 || d.x > x1 + 180) continue; if (d.render) d.render(ctx, t, d === this.player ? this : bg); else if (d.draw) { ctx.save(); ctx.translate(d.x, d.y - (d.z || 0)); d.draw(ctx, t); ctx.restore(); } }
      for (const c of this.controllers) if (c.draw) { ctx.save(); c.draw(ctx, t); ctx.restore(); }
      FX.draw(ctx); if (this.bossLine && this.boss && this.bossLine.text) { const w = Math.min(330, V.w * 0.72); D.speech(ctx, U.clamp(this.boss.x, x0 + w / 2 + 12, x1 - w / 2 - 12), Math.max(V.y + (V.portrait ? 118 : 178), this.boss.y - this.boss.height - 34), w, 46, this.bossLine.text, { size: 17 }); }
      ctx.restore(); if (bg.drawFront) bg.drawFront(ctx, this.camX, t); ctx.restore();
      for (const c of this.controllers) if (c.drawScreen) { ctx.save(); ctx.translate(V.x + V.w / 2 - 480, 0); c.drawScreen(ctx, t); ctx.restore(); }
      if (this.slowT > 0 && this.player.counterT > 0) { ctx.fillStyle = 'rgba(0,120,190,.2)'; ctx.fillRect(0, 0, G.W, G.H); }
      if (this.flashT > 0) { ctx.globalAlpha = Math.min(0.85, this.flashT / this.flashD); ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
      this.edges(ctx, t);
    },
    /** setas na borda: clientes fora da tela (vermelho = vai atacar) */
    edges(ctx, t) {
      if (this.state !== 'play') return; const a = V.x + 4, b = V.x + V.w - 4; for (const e of this.enemies.concat(this.boss ? [this.boss] : [])) { if (e.state === 'dead') continue; const x = e.x - this.camX, l = x < a - 8, r = x > b + 8; if (!l && !r) continue; const hot = e.state === 'windup', s = hot ? 1.25 + 0.15 * Math.sin(t * 26) : 0.9; ctx.save(); ctx.translate(l ? a + 14 : b - 14, U.clamp(e.y - 60, V.y + 120, 500)); ctx.scale(l ? -s : s, s); D.outlinedPoly(ctx, [[12, 0], [-8, -13], [-8, 13]], hot ? '#ff334b' : '#ffd000', 4); ctx.restore(); }
      if (!this.endless && !this.activeWave && !this.enemies.length && !this.queue.length && !this.boss && this.camX < this.level.length - G.W - 20 && this.waveIdx > 0 && Math.sin(t * 9) > -0.5) { ctx.save(); ctx.translate(b - 64 + Math.sin(t * 9) * 8, V.y + V.h * 0.45); D.outlinedPoly(ctx, [[-44, -19], [8, -19], [8, -38], [48, 0], [8, 38], [8, 19], [-44, 19]], '#ffd000', 5); D.text(ctx, 'VAI!', -12, 1, { size: 24, color: '#e8341c', lw: 0, shadow: false }); ctx.restore(); }
    },
  };
  G.Engine.register('game', S);
})();
