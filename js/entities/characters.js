/* G.Characters: dados dos 5 herois + desenho (G.Rig com os PIXELS ORIGINAIS) + ataques basicos + especiais (G.Specials).
 * Contrato em docs/SPEC.md. Nada de personagem procedural: so projeteis/efeitos sao desenhados em codigo (ou usam sprites de objetos). */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, U = G.U, A = G.Anim, FX = G.FX;
  G.Characters = {};
  /** boneco falso para previews (selecao) */
  G.makeDummy = function () { return { state: 'idle', stateT: 0, facing: 1, walkT: 0, z: 0, vz: 0, flags: {}, hair: { x: 0, v: 0 }, hair2: { x: 0, v: 0 }, atkPh: { p: 0, antic: 0, rec: 0, peak: 0 }, moveMag: 0, dummy: true, buffs: {}, comboStep: 0, invuln: 0, hp: 100 }; };

  const IM = k => G.Sprites && G.Sprites.imgs[k];
  /** desenha um sprite de objeto centrado na ancora do manifest */
  function spr(ctx, key, x, y, sc, rot, alpha, flipX) {
    const im = IM(key); if (!im) return; const m = G.SPRITE_MANIFEST[key], w = m.w * sc, h = m.h * sc;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flipX) ctx.scale(-1, 1); if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, -m.anchorX * sc, -m.anchorY * sc, w, h); ctx.restore();
  }
  G.spr = spr;
  /** historico de posicoes para rastro */
  function pushTrail(pr, n) { const a = pr.trailPts || (pr.trailPts = []); a.push(pr.x, pr.y - pr.z); if (a.length > n * 2) a.splice(0, 2); }
  function drawTrail(ctx, pr, colors, w) {
    const a = pr.trailPts; if (!a || a.length < 4) return; const cx = pr.x, cy = pr.y - pr.z, n = a.length / 2;
    ctx.save(); ctx.lineCap = 'round';
    for (let c = 0; c < colors.length; c++) {
      ctx.strokeStyle = colors[c]; ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i < n; i++) { const lx = (a[i * 2] - cx) * pr.dir, ly = a[i * 2 + 1] - cy + (c - (colors.length - 1) / 2) * w * 0.9; if (i) ctx.lineTo(lx, ly); else ctx.moveTo(lx, ly); }
      ctx.globalAlpha = 0.5; ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- ataques basicos */
  const ATK = {
    // NARIZ DE PALHACO: bumerangue (sprite nose_ball), perfura, volta; finalizador joga 2
    pekinhas(p, s, step) {
      const fin = step === 2, f = p.facing; G.Audio.sfx('throw'); G.Audio.tone(700, 0.18, 'sine', 0.18, 500);
      (fin ? [-20, 20] : [0]).forEach(dy => {
        G.Combat.shoot({ x: p.x + f * 30, y: p.y + dy, z: p.z + 84, vx: f * 600, owner: 'player', source: p, w: 22, depth: 26, damage: fin ? 11 : 8, pierce: 99, life: 2.4, maxDist: fin ? 300 : 250,
          returnTo: p, backSpeed: 680, knockback: fin ? 280 : 170, kz: fin ? 200 : 0, stagger: fin ? 0.2 : 0, pow: fin, shake: fin ? 4 : 2,
          onUpdate(pr) { pushTrail(pr, 9); pr.spin = (pr.spin || 0) + 0.45; },
          draw(ctx, pr) { drawTrail(ctx, pr, ['#ff4a4a'], 7); spr(ctx, 'nose_ball', 0, 0, fin ? 1.55 : 1.25, pr.spin); } });
      });
    },
    // COSMETICOS: creme, perfume e batom (procedural); perfura (acerta 2)
    lucas(p, s, step) {
      const fin = step === 2, f = p.facing, kinds = fin ? ['cream_jar', 'perfume_bottle', 'lipstick'] : [U.pick(['cream_jar', 'perfume_bottle', 'lipstick'])];
      G.Audio.sfx('throw'); G.Audio.tone(1200, 0.12, 'triangle', 0.14, 600); G.Audio.tone(1700, 0.1, 'sine', 0.1, -400, 0.05);
      kinds.forEach((k, i) => {
        G.Combat.shoot({ x: p.x + f * 28, y: p.y + (fin ? (i - 1) * 24 : 0), z: p.z + 92, vx: f * (fin ? 470 : 520), owner: 'player', source: p, w: 17, depth: 24, damage: fin ? 9 : 7, pierce: 1, life: fin ? 0.9 : 1.0, type: 'magic',
          knockback: fin ? 260 : 160, stagger: fin ? 0.15 : 0, pow: fin, shake: fin ? 3 : 1.5,
          onUpdate(pr, dt) { pushTrail(pr, 7); pr.spin = (pr.spin || 0) + dt * 14; if (Math.random() < 0.5) FX.burst(pr.x, pr.y - pr.z, { n: 1, colors: ['#ffd0ec', '#fff', '#ff9ad5'], speed: 40, life: 0.35, size: 4, gravity: 0, shape: 'star' }); },
          draw(ctx, pr) {
            drawTrail(ctx, pr, ['#ff9ad5'], 5);
            if (k === 'lipstick') { ctx.save(); ctx.rotate(pr.spin); D.outlinedRoundRect(ctx, -10, -5, 20, 10, 3, '#e02050', 2); D.outlinedRoundRect(ctx, -16, -4, 8, 8, 2, '#ffd400', 2); ctx.restore(); }
            else spr(ctx, k, 0, 0, 1.15, pr.spin);
          } });
      });
    },
    // BORRIFADA: nuvem rosa (sprite perfume_spray + particulas), curto alcance, multi-hit
    sheila(p, s, step) {
      const fin = step === 2, f = p.facing, dur = fin ? 0.62 : 0.44; G.Audio.sfx('throw'); G.Audio.noise(fin ? 0.4 : 0.25, 0.3, 5200, 0, 1, null, 'highpass'); G.Audio.tone(1500, 0.05, 'square', 0.08);
      G.Combat.shoot({ x: p.x + f * 40, y: p.y, z: p.z + 78, vx: f * (fin ? 250 : 300), owner: 'player', source: p, w: fin ? 62 : 46, depth: fin ? 38 : 30, damage: fin ? 5.5 : 4, pierce: 99, hitInterval: 0.11, life: dur, type: 'magic',
        knockback: fin ? 220 : 80, stagger: 0.05, shake: 1, stop: 0.02,
        onUpdate(pr, dt) { pr.vx *= 1 - dt * 1.6; FX.burst(pr.x + pr.dir * U.rand(0, 26), pr.y - pr.z + U.rand(-16, 16), { n: 2, colors: ['#ff9ad5', '#ffc6e6', '#ffffff'], speed: 50, life: 0.45, size: fin ? 11 : 8, gravity: -25, drag: 1.5, grow: 8 }); },
        draw(ctx, pr) { const k = pr.age / dur, sc = (fin ? 1.6 : 1.2) + k * 1.8, al = Math.max(0, 1 - k * k); spr(ctx, 'perfume_spray', 16 + k * 16, 0, sc, 0, al); spr(ctx, 'perfume_spray', 4 + k * 28, -8, sc * 0.7, 0.4, al * 0.8); } });
    },
    // ARCO-IRIS: sprite rainbow, leve curva (onda em z), perfura, rastro colorido
    matheus(p, s, step) {
      const fin = step === 2, f = p.facing; G.Audio.sfx('throw'); [660, 784, 988, 1319].forEach((fr, i) => G.Audio.tone(fr, 0.08, 'triangle', 0.12, 0, i * 0.035));
      const mk = (dz, ph) => G.Combat.shoot({ x: p.x + f * 34, y: p.y, z: p.z + 88 + dz, vx: f * 540, owner: 'player', source: p, w: fin ? 32 : 24, depth: 26, damage: fin ? 12 : 8, pierce: fin ? 5 : 3, life: 0.95, type: 'magic',
        knockback: fin ? 270 : 150, stagger: fin ? 0.15 : 0, pow: fin, shake: fin ? 3 : 1.5, base: 88 + dz, ph,
        onUpdate(pr) { pushTrail(pr, 12); pr.z = p.z + pr.base + Math.sin(pr.age * 9 + pr.ph) * 15; if (Math.random() < 0.4) FX.burst(pr.x, pr.y - pr.z, { n: 1, colors: ['#ff4a4a', '#ffd400', '#4aff6a', '#4ad0ff', '#c04aff'], speed: 30, life: 0.4, size: 4, gravity: 40, shape: 'star' }); },
        draw(ctx, pr) { drawTrail(ctx, pr, ['#ff4a4a', '#ffd400', '#3ddc5a', '#3aa0ff', '#b04aff'], 3); ctx.save(); ctx.rotate(Math.cos(pr.age * 9 + pr.ph) * 0.28); spr(ctx, 'rainbow', 0, 0, fin ? 1.55 : 1.2, 0); ctx.restore(); } });
      if (fin) { mk(24, 0); mk(-24, Math.PI); } else mk(0, 0);
    },
    // BOCEJO: onda de "Zzz" (sprite zzz + aneis sonoros), deixa sonolento
    ana(p, s, step) {
      const fin = step === 2, f = p.facing; G.Audio.sfx('throw'); G.Audio.tone(420, 0.35, 'sine', 0.2, -230); G.Audio.tone(300, 0.3, 'triangle', 0.12, -150, 0.12);
      G.Combat.shoot({ x: p.x + f * 16, y: p.y, z: p.z + 100, vx: f * (fin ? 290 : 250), owner: 'player', source: p, w: fin ? 80 : 56, depth: fin ? 44 : 36, damage: fin ? 5.5 : 3.5, pierce: 99, life: fin ? 1.1 : 0.9, type: 'magic',
        status: { sleepy: fin ? 6 : 4 }, knockback: 60, stagger: 0, shake: 0.5, stop: 0.02,
        onUpdate(pr) { if (Math.random() < 0.15) FX.burst(pr.x, pr.y - pr.z, { n: 1, colors: ['#b8c8ff', '#fff'], speed: 24, life: 0.6, size: 4, gravity: -40, shape: 'star' }); },
        draw(ctx, pr) {
          const k = pr.age;
          for (let i = 0; i < 3; i++) { const q = (k * 1.5 + i * 0.33) % 1; ctx.save(); ctx.globalAlpha = (1 - q) * 0.8; ctx.strokeStyle = i % 2 ? '#9db4ff' : '#dfe8ff'; ctx.lineWidth = 5 - q * 3; ctx.beginPath(); ctx.ellipse(q * 26, 0, 10 + q * 36, 14 + q * 44, 0, -1.1, 1.1); ctx.stroke(); ctx.restore(); }
          spr(ctx, 'zzz', 6 + Math.sin(k * 6) * 4, -20 - k * 16, fin ? 1.5 : 1.15, Math.sin(k * 5) * 0.1, Math.min(1, (pr.life + 0.1) * 3));
        } });
    },
  };

  /* ---------------------------------------------------------------- definicao */
  function add(id, def) {
    G.Characters[id] = Object.assign({
      id,
      draw: (ctx, p, t) => { if (!G.Rig.draw(ctx, id, p, t)) { ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(0, -70, 30, 0, 6.3); ctx.fill(); } },
      drawPortrait: (ctx, x, y, size, t) => G.Rig.portrait(ctx, id, x, y, size, t),
      basicAttack(p, s, step) { ATK[id](p, s, step); },
      special(p, s) { return new G.Specials[id](p, s); },
    }, def);
  }
  add('pekinhas', { name: 'Pekinhas', realName: 'Ricardo', color: '#2a8df0', tagline: 'O palhaço do pós-vendas', stats: { speed: 0.8, range: 0.5, power: 0.6, hp: 100 }, maxHp: 100, moveSpeed: 255, attackCooldown: 0.3,
    basicName: 'NARIZ DE PALHAÇO', basicDesc: 'Nariz-bumerangue: vai e volta atravessando clientes. Finalizador joga dois!', specialName: 'REAGE!', specialDesc: 'O telefone toca, ele surta e chove peça industrial na tela inteira.', specialty: 'Rápido · Dano em área' });
  add('lucas', { name: 'Lucas', realName: 'Lucas', color: '#ff6fb0', tagline: 'A fada de tutu', stats: { speed: 0.55, range: 0.9, power: 0.55, hp: 90 }, maxHp: 90, moveSpeed: 225, attackCooldown: 0.4,
    basicName: 'COSMÉTICOS', basicDesc: 'Cremes, perfumes e batons de longe. Perfura 2 clientes. Finalizador: três!', specialName: 'TRANSFORMAÇÃO EM FADA', specialDesc: 'Vira fada, voa e explode purpurina em área.', specialty: 'Alcance longo · Mágico' });
  add('sheila', { name: 'Sheila', realName: 'Sheila', color: '#ff8a1f', tagline: 'A oferta da prancheta', stats: { speed: 0.55, range: 0.3, power: 0.6, hp: 100 }, maxHp: 100, moveSpeed: 220, attackCooldown: 0.3,
    basicName: 'BORRIFADA DE PERFUME', basicDesc: 'Nuvem rosa de curto alcance que acerta várias vezes.', specialName: 'PROCURA-SE NAMORADO', specialDesc: 'Invoca o Namorado, que elimina clientes por 8 segundos.', specialty: 'Curto alcance · Invocação' });
  add('matheus', { name: 'Matheus', realName: 'Matheus', color: '#6cc04a', tagline: 'Sobrevivente da marmita', stats: { speed: 0.55, range: 0.85, power: 0.55, hp: 85 }, maxHp: 85, moveSpeed: 225, attackCooldown: 0.36,
    basicName: 'ARCO-ÍRIS', basicDesc: 'Arco-íris em curva que atravessa clientes. Finalizador lança dois.', specialName: 'INTOXICAÇÃO', specialDesc: 'Come a marmita suspeita e libera uma enxurrada de sujeira.', specialty: 'Alcance longo · Projéteis' });
  add('ana', { name: 'Ana', realName: 'Ana', color: '#c04ae0', tagline: 'Sono de aniversário', stats: { speed: 0.3, range: 0.5, power: 0.5, hp: 120 }, maxHp: 120, moveSpeed: 190, attackCooldown: 0.42,
    basicName: 'BOCEJO', basicDesc: 'Onda de Zzz: clientes ficam lentos, sem atacar e perdem vida.', specialName: 'SUPER GRITO', specialDesc: 'Inspira fundo e solta um grito sônico que atravessa a tela inteira.', specialty: 'Controle de multidão' });
  G.CharOrder = ['pekinhas', 'lucas', 'sheila', 'matheus', 'ana'];
})();
