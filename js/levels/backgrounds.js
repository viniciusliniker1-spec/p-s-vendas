/* G.Backgrounds (onda 2, agente C): 10 cenarios procedurais parallax (far / mid / floor / front), registrados como fase1..fase10 (+ 'generic').
 * Camadas estaticas pre-renderizadas (G.BG.layer); detalhes animados por frame sao leves (sem shadowBlur). Ver bgkit.js. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, K = G.BG, U = G.U, INK = D.INK;
  const R = K.R, RR = K.RR;
  const W = G.W;
  /** itera copias visiveis de um tile com parallax f */
  const tiles = (camX, f, w, fn) => { for (let x = -Math.floor((camX * f) % w); x < W; x += w) fn(x); };
  const BG = {};

  // ======================= 1. ESCRITORIO DE POS-VENDAS =======================
  BG.fase1 = K.make({
    seed: 11, tutorial: true, vig: '#5a1a00', vigA: 0.34,
    far: { w: 1280, f: 0.12,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#ffd7a0', '#ffb36b', '#e08a4a'); c.fillStyle = '#c85a22'; c.fillRect(0, 0, w, 22); c.fillStyle = INK; c.fillRect(0, 22, w, 3);
        for (let i = 0; i < 4; i++) { const x = 30 + i * 320; K.window(c, x, 52, 240, 170, { sky: ['#6fc0ff', '#ffe7b8'], sun: i % 2 === 0, city: ['#8d7fe0', '#a090ee', '#7a6cd0'], rnd: K.rng(5 + i), frame: '#ffffff' }); R(c, x - 8, 218, 256, 12, '#e8c8a0', 3); }
        K.glow(c, 640, 120, 420, '#fff2c0', 0.35);
        for (let i = 0; i < 4; i++) K.lamp(c, 190 + i * 320, 22, 14, '#ffd400');
        K.clock(c, 1180, 90, 26); K.sign(c, 1110, 130, 140, 34, 'Hoje é SEGUNDA', '#ffffff', '#e8341c', 16);
      },
      anim(ctx, camX, t) { K.walkers(ctx, camX, t, { n: 5, y: 292, f: 0.12, s: 0.9, col: 'rgba(120,40,20,.35)' }); tiles(camX, 0.12, 1280, x => K.hands(ctx, x + 1180, 90, 26, t, 0.2)); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        for (let i = 0; i < 4; i++) { const x = 14 + i * 240;
          R(c, x, 168, 150, 134, i % 2 ? '#2a60c0' : '#3a7bd6', 4); R(c, x, 168, 150, 14, '#ffd400', 3);
          R(c, x + 12, 194, 40, 30, '#fff7a8', 2); R(c, x + 60, 200, 34, 26, '#ffb6d0', 2); R(c, x + 102, 192, 36, 32, '#b8f0c0', 2);
          K.desk(c, x + 8, 300, 134, { top: '#d9a066', papers: true, scr: i % 2 ? '#8dffb0' : '#6ae0ff' });
          D.outlinedRoundRect(c, x + 56, 246, 38, 22, 6, '#222', 3); D.outlinedRoundRect(c, x + 60, 222, 30, 28, 6, '#d02020', 3);
          if (i === 1) K.plant(c, x + 176, 300, 1.2); if (i === 3) K.cooler(c, x + 184, 300); }
        K.sign(c, 300, 150, 190, 36, 'PÓS-VENDAS', '#e8341c', '#fff', 22); K.sign(c, 760, 128, 120, 28, 'CLIENTE FELIZ?', '#2fa84a', '#fff', 12);
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 4; i++) K.led(ctx, x + 14 + i * 240 + 134, 270, t, i % 2 ? '#ff3a3a' : '#4cff6a', 4 + i, i); }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#8a7aa8', c1: '#5a4a7a', line: 'rgba(30,10,50,.38)', checker: 'rgba(255,255,255,.07)', spacing: 120, slant: 70 }); } },
  });

  // ======================= 2. AREA DE ATENDIMENTO =======================
  BG.fase2 = K.make({
    seed: 22, vig: '#06303a', vigA: 0.36, hazards: {},
    far: { w: 1280, f: 0.12,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#fff1d0', '#ffd69a', '#2fa89a'); c.fillStyle = '#2f7fa8'; c.fillRect(0, 0, w, 20); c.fillStyle = INK; c.fillRect(0, 20, w, 3);
        for (let i = 0; i < 2; i++) { const x = 80 + i * 640; K.sign(c, x, 40, 280, 54, 'ATENDIMENTO', '#2f7fa8', '#fff', 34); K.window(c, x + 20, 112, 240, 110, { sky: ['#9ad8ff', '#ffffff'], city: ['#a0b8e8', '#8aa0d8'], rnd: K.rng(8 + i) }); }
        for (let i = 0; i < 4; i++) K.lamp(c, 160 + i * 320, 20, 12, '#fff2a8');
        K.glow(c, 640, 100, 400, '#fff6c8', 0.3);
      },
      anim(ctx, camX, t) { K.walkers(ctx, camX, t, { n: 4, y: 292, f: 0.12, s: 0.9, col: 'rgba(20,80,100,.3)' }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        const ppl = ['#e8341c', '#2a60c0', '#2fb344', '#9a3ae0', '#ff8a00'];
        for (let i = 0; i < 3; i++) { const x = 20 + i * 320; // balcao
          RR(c, x, 214, 260, 90, 8, '#2fa89a', 4); R(c, x - 8, 204, 276, 14, '#fff3d0', 4); R(c, x + 14, 160, 232, 46, 'rgba(190,240,255,.55)', 3);
          K.monitor(c, x + 40, 170, 40, 28, '#8dffb0'); K.monitor(c, x + 160, 172, 40, 28, '#6ae0ff'); D.outlinedCircle(c, x + 124, 200, 7, '#ffd400', 3);
          D.text(c, 'GUICHÊ ' + (i + 1), x + 130, 244, { size: 18, color: '#fff', lw: 0, shadow: false }); R(c, x + 20, 262, 220, 12, '#1f7a70', 2); }
        // fila de clientes (silhuetas cartunescas)
        for (let i = 0; i < 6; i++) { const px = 330 + (i % 3) * 36 + Math.floor(i / 3) * 320 + (i === 4 ? 0 : 0), fy = 300; const col = ppl[i % 5], x = (i * 156 + 120) % 900 + 20;
          RR(c, x - 12, fy - 52, 24, 40, 8, col, 3); D.outlinedCircle(c, x, fy - 62, 13, ['#f0c8a0', '#c98a5a', '#e0a878'][i % 3], 3); R(c, x - 10, fy - 14, 8, 14, '#333', 2); R(c, x + 2, fy - 14, 8, 14, '#333', 2);
          c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 6, fy - 62); c.lineTo(x - 2, fy - 67); c.moveTo(x + 6, fy - 62); c.lineTo(x + 2, fy - 67); c.stroke(); }
        for (let i = 0; i < 3; i++) { const x = 300 + i * 320 - 40; R(c, x - 3, 270, 6, 32, '#d9a000', 3); D.outlinedCircle(c, x, 268, 6, '#ffd400', 3); }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 3; i++) { const bx = x + 20 + i * 320 + 124, on = Math.sin(t * 5 + i) > 0; R(ctx, bx - 40, 116, 80, 28, '#111', 3); D.text(ctx, 'SENHA ' + (100 + (Math.floor(t / 4) * 3 + i * 17) % 90), bx, 130, { size: 14, color: '#ff4a4a', lw: 0, shadow: false }); ctx.fillStyle = on ? '#ffe45a' : '#ffd400'; ctx.beginPath(); ctx.arc(bx, 200, on ? 3 : 2, 0, 6.3); ctx.fill(); } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#e8d8b0', c1: '#c0aa7a', line: 'rgba(60,40,10,.28)', checker: 'rgba(47,168,154,.28)', spacing: 120, slant: 70 }); } },
  });

  // ======================= 3. SETOR PCP =======================
  BG.fase3 = K.make({
    seed: 33, vig: '#0a2a4a', vigA: 0.36,
    far: { w: 1280, f: 0.12,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#dbe8f5', '#a9c4e0', '#4a6a9a'); c.fillStyle = '#3a5a8a'; c.fillRect(0, 0, w, 20); c.fillStyle = INK; c.fillRect(0, 20, w, 3);
        for (let i = 0; i < 2; i++) { const x = 40 + i * 640; // quadro Gantt gigante
          R(c, x, 46, 580, 190, '#fff', 4); R(c, x, 46, 580, 24, '#3a5a8a', 4); D.text(c, 'CRONOGRAMA ' + (2031 + i), x + 290, 58, { size: 15, color: '#fff', lw: 0, shadow: false });
          const cols = ['#e8341c', '#2a9df4', '#2fb344', '#ff8a00', '#9a3ae0', '#ffd400'];
          for (let k = 0; k < 6; k++) { const bx = x + 90 + (k * 53) % 200, bw = 90 + (k * 71) % 200; c.fillStyle = '#556'; c.font = '700 11px Arial'; D.text(c, 'Tarefa ' + (k + 1), x + 44, 90 + k * 24, { size: 11, color: '#334', lw: 0, shadow: false }); R(c, bx, 80 + k * 24, bw, 14, cols[k], 2); }
          c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for (let k = 0; k < 12; k++) { c.beginPath(); c.moveTo(x + 80 + k * 41, 72); c.lineTo(x + 80 + k * 41, 234); c.stroke(); } }
      },
      anim(ctx, camX, t) { tiles(camX, 0.12, 1280, x => { for (let i = 0; i < 2; i++) { const bx = x + 40 + i * 640 + 100 + ((t * 20) % 460); ctx.fillStyle = '#e8341c'; ctx.fillRect(bx - 1.5, 72, 3, 162); D.text(ctx, 'HOJE', bx, 66, { size: 10, color: '#e8341c', lw: 0, shadow: false }); } }); K.walkers(ctx, camX, t, { n: 4, y: 294, f: 0.12, s: 0.9, col: 'rgba(30,50,100,.3)' }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        const pk = ['#fff27a', '#ffb6d0', '#b8f0c0', '#a8d8ff', '#ffc88a'];
        for (let i = 0; i < 4; i++) { const x = 16 + i * 240;
          if (i % 2 === 0) { R(c, x, 150, 170, 150, '#e8e0cc', 4); for (let k = 0; k < 30; k++) { const px = x + 10 + (k % 6) * 26, py = 160 + Math.floor(k / 6) * 26; R(c, px, py, 22, 22, pk[(k * 7 + i) % 5], 2); } }
          else { RR(c, x + 6, 200, 70, 100, 4, '#8a95a8', 4); for (let k = 0; k < 4; k++) { R(c, x + 12, 206 + k * 23, 58, 18, '#a9b4c6', 3); R(c, x + 33, 212 + k * 23, 16, 4, '#333', 2); } K.plant(c, x + 112, 300, 1.1); }
          K.desk(c, x + (i % 2 ? 84 : 14), 300, 140, { top: '#cfd8e8', leg: '#556', papers: true, scr: '#6ae0ff' });
          D.outlinedRoundRect(c, x + (i % 2 ? 150 : 82), 214, 26, 18, 8, '#222', 3); }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 4; i += 2) { const k = Math.floor(t * 2 + i) % 4; ctx.save(); ctx.translate(x + 16 + i * 240 + 40 + k * 26, 172); ctx.rotate(Math.sin(t * 6 + k) * 0.25); ctx.fillStyle = '#fff27a'; ctx.fillRect(-11, -11, 22, 22); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-11, -11, 22, 22); ctx.restore(); } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#7d8fb0', c1: '#4a5a7e', line: 'rgba(10,20,50,.4)', checker: 'rgba(255,255,255,.08)', spacing: 120, slant: 70 }); } },
  });

  // ======================= 4. PCP ACELERADO =======================
  BG.fase4 = K.make({
    seed: 44, vig: '#5a0a00', vigA: 0.45,
    far: { w: 1280, f: 0.12,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#ffb08a', '#e0583a', '#7a1a10'); c.fillStyle = '#7a1a10'; c.fillRect(0, 0, w, 20); c.fillStyle = INK; c.fillRect(0, 20, w, 3);
        for (let i = 0; i < 4; i++) { const x = 40 + i * 320;
          for (let k = 0; k < 3; k++) K.clock(c, x + 50 + k * 80, 100 + (k % 2) * 34, 30, '#fff7e0');
          K.sign(c, x, 210, 240, 50, 'PRA ONTEM!', '#e8341c', '#fff', 34); }
        K.glow(c, 640, 140, 480, '#ff7a3a', 0.35);
      },
      anim(ctx, camX, t) { tiles(camX, 0.12, 1280, x => { for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) K.hands(ctx, x + 40 + i * 320 + 50 + k * 80, 100 + (k % 2) * 34, 30, t, 2.2 + k); });
        K.walkers(ctx, camX, t, { n: 6, y: 294, f: 0.12, s: 0.9, col: 'rgba(80,10,0,.4)' }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        for (let i = 0; i < 4; i++) { const x = 20 + i * 240;
          K.desk(c, x + 10, 300, 140, { top: '#e8c890', leg: '#6a3a1a', papers: true, scr: '#ff8a8a' }); K.desk(c, x + 80, 300, 140, { top: '#d9a066', leg: '#6a3a1a', monitor: false });
          for (let k = 0; k < 4; k++) R(c, x + 86 + k * 10 + (k % 2) * 4, 262 - k * 4, 36, 6, k % 2 ? '#fff' : '#ffe9a0', 2);
          D.outlinedRoundRect(c, x + 130, 244, 26, 16, 5, '#111', 3); if (i % 2 === 0) { D.outlinedPoly(c, [[x + 190, 300], [x + 220, 300], [x + 205, 236]], '#ffd400', 3); D.text(c, '!', x + 205, 276, { size: 24, color: '#e8341c', lw: 0, shadow: false }); }
          R(c, x + 24, 150, 90, 34, '#111', 3); }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 4; i++) { const s = Math.max(0, 59 - Math.floor(t * 3 + i * 7) % 60); D.text(ctx, '00:' + String(s).padStart(2, '0'), x + 20 + i * 240 + 69, 167, { size: 20, color: '#ff3a3a', lw: 0, shadow: false }); }
        ctx.save(); for (let i = 0; i < 2; i++) { const bx = x + 70 + i * 480, a = t * 4 + i; ctx.fillStyle = 'rgba(255,40,20,' + (0.25 + 0.15 * Math.sin(a * 2)) + ')'; ctx.beginPath(); ctx.moveTo(bx, 62); ctx.lineTo(bx + Math.cos(a) * 120, 62 + 90); ctx.lineTo(bx + Math.cos(a + 0.5) * 120, 62 + 90); ctx.fill(); D.outlinedCircle(ctx, bx, 62, 11, Math.sin(a * 2) > 0 ? '#ff2a1a' : '#a01010', 3); } ctx.restore(); }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#9a5a50', c1: '#5a2a2a', line: 'rgba(40,0,0,.4)', checker: 'rgba(255,80,40,.1)', spacing: 120, slant: 70 }); } },
    front(ctx, camX, t) { ctx.save(); ctx.globalAlpha = 0.05 + 0.05 * Math.max(0, Math.sin(t * 4)); ctx.fillStyle = '#ff0000'; ctx.fillRect(0, 0, W, G.H); ctx.restore(); },
  });

  // ======================= 5. GALPAO LOGISTICO =======================
  BG.fase5 = K.make({
    seed: 55, vig: '#1a1030', vigA: 0.4,
    far: { w: 1280, f: 0.1,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#a8b4c8', '#d8c8a8', '#6a7a90'); c.fillStyle = '#4a5878'; c.fillRect(0, 0, w, 60); c.fillStyle = INK; c.fillRect(0, 60, w, 3);
        for (let i = 0; i < 8; i++) { const x = i * 160; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 80, 60); c.lineTo(x + 160, 0); c.stroke(); c.strokeStyle = '#7a8ab0'; c.lineWidth = 2; c.stroke(); }
        for (let i = 0; i < 4; i++) { const x = 70 + i * 320; R(c, x, 14, 110, 22, '#fff6c0', 3); c.fillStyle = 'rgba(255,246,190,.2)'; c.beginPath(); c.moveTo(x + 10, 36); c.lineTo(x + 100, 36); c.lineTo(x + 170, 300); c.lineTo(x - 60, 300); c.fill(); }
        const rr = K.rng(5); for (let i = 0; i < 5; i++) K.shelf(c, 20 + i * 256, 296, 220, 200, 4, rr, ['#d8b890', '#e8c8a0', '#c8a880']);
        K.haze(c, 60, 245, '#c8d0e8', 0.4);
      },
      anim(ctx, camX, t) { tiles(camX, 0.1, 1280, x => { K.fan(ctx, x + 400, 36, 22, t, 6); K.fan(ctx, x + 1040, 36, 22, t, 6); });
        const fx = ((t * 40 - camX * 0.1) % 1500 + 1500) % 1500 - 100; ctx.save(); ctx.translate(fx, 296); ctx.scale(0.55, 0.55); ctx.fillStyle = 'rgba(70,60,40,.5)'; ctx.fillRect(-30, -40, 50, 26); ctx.fillRect(14, -76, 5, 76); ctx.fillRect(-20, -60, 26, 22); ctx.beginPath(); ctx.arc(-18, -10, 9, 0, 6.3); ctx.arc(10, -10, 9, 0, 6.3); ctx.fill(); ctx.restore(); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        const rr = K.rng(9); K.sign(c, 380, 76, 200, 40, 'ZONA B · EXPEDIÇÃO', '#ffb000', '#222', 15);
        c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(480, 60); c.lineTo(480, 78); c.stroke();
        for (let i = 0; i < 3; i++) { const x = 6 + i * 320; K.shelf(c, x, 302, 260, 188, 4, rr); }
        for (let i = 0; i < 3; i++) { const x = 276 + i * 320; for (let k = 0; k < 3; k++) K.box(c, x + (k % 2) * 6, 300 - 30 - k * 30, 34, 30, k % 2 ? '#e0a85a' : '#c98f4f'); }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 3; i++) K.led(ctx, x + 14 + i * 320, 120, t, '#ffb000', 3, i); }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#8f8f9a', c1: '#5a5a6a', line: 'rgba(20,20,30,.3)', spacing: 240, slant: 90, rows: [60, 140] });
      c.fillStyle = '#ffd400'; c.fillRect(0, 118, w, 6); c.fillStyle = INK; c.fillRect(0, 116, w, 2); c.fillRect(0, 124, w, 2); for (let i = 0; i < 6; i++) { c.fillStyle = '#ffd400'; c.fillRect(i * 40, 226, 24, 5); } } },
  });

  // ======================= 6. DOCAS =======================
  BG.fase6 = K.make({
    seed: 66, vig: '#0a2a3a', vigA: 0.36,
    far: { w: 1280, f: 0.1,
      draw(c, w, h, r) {
        D.vgrad(c, 0, 0, w, 305, '#78c8ff', '#fff0cc'); K.city(c, 0, 90, w, 190, ['#b0a8d8', '#9a90c8', '#c0b8e8'], K.rng(2), 0.15);
        K.glow(c, 900, 90, 260, '#fff6b8', 0.8); D.outlinedCircle(c, 900, 90, 24, '#fff9d0', 0);
        c.fillStyle = '#6a7a90'; c.fillRect(0, 0, w, 30); c.fillStyle = INK; c.fillRect(0, 30, w, 3);
        K.haze(c, 150, 155, '#fff0cc', 0.5);
      },
      anim(ctx, camX, t) { K.walkers(ctx, camX, t, { n: 3, y: 292, f: 0.1, s: 0.8, col: 'rgba(60,50,110,.35)' }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        R(c, 0, 80, w, 222, '#9aa4b8', 4); c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 20; i++) c.fillRect(i * 48, 84, 4, 214);
        for (let i = 0; i < 3; i++) { const x = 20 + i * 320; // portao da doca com caminhao
          R(c, x, 100, 280, 202, '#2a2a3a', 4);
          if (i !== 1) { R(c, x + 14, 112, 252, 190, '#eef2f8', 4); R(c, x + 14, 112, 252, 22, '#e8341c', 3); c.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < 7; k++) c.fillRect(x + 22 + k * 35, 140, 3, 154); D.text(c, 'DÊ GAYME LOG', x + 140, 123, { size: 13, color: '#fff', lw: 0, shadow: false }); R(c, x + 26, 262, 22, 18, '#ff3a1a', 3); R(c, x + 232, 262, 22, 18, '#ff3a1a', 3); R(c, x + 6, 288, 268, 14, '#222', 3); }
          else { // portao fechado (rolo)
            R(c, x + 14, 112, 252, 190, '#b8c0d0', 4); for (let k = 0; k < 9; k++) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 14, 132 + k * 20); c.lineTo(x + 266, 132 + k * 20); c.stroke(); } D.text(c, 'DOCA ' + (i + 1), x + 140, 100 - 28, { size: 20, color: '#fff', stroke: '#222', lw: 5, shadow: false }); }
          R(c, x, 296, 280, 8, '#ffd400', 3); }
        for (let i = 0; i < 3; i++) K.sign(c, 20 + i * 320 + 100, 82, 80, 24, 'DOCA ' + (i + 1), '#ffb000', '#222', 13);
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 3; i++) { K.led(ctx, x + 20 + i * 320 + 15, 92, t, '#ff3a1a', 4, i); K.led(ctx, x + 20 + i * 320 + 265, 92, t, '#4cff6a', 4, i + 2); } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#9a9aa8', c1: '#62626e', line: 'rgba(20,20,30,.3)', spacing: 240, slant: 90, rows: [70, 150] });
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#222' : '#ffd400'; c.beginPath(); c.moveTo(i * 40 + 24, 0); c.lineTo(i * 40 + 44, 0); c.lineTo(i * 40 + 32, 14); c.lineTo(i * 40 + 12, 14); c.fill(); } } },
    props: {},
    hazards: {},
  });

  // ======================= 7. ESCRITORIO COMERCIAL =======================
  BG.fase7 = K.make({
    seed: 77, vig: '#2a0a00', vigA: 0.4,
    far: { w: 1280, f: 0.12,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#8a3a2a', '#5a2218', '#3a1410'); for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i * 80 + 38, 0, 4, 285); }
        c.fillStyle = '#ffd400'; c.fillRect(0, 22, w, 5); c.fillStyle = INK; c.fillRect(0, 27, w, 3);
        for (let i = 0; i < 2; i++) { const x = 60 + i * 640; K.window(c, x, 56, 250, 170, { sky: ['#ff9a4a', '#ffe08a'], sun: true, city: ['#7a3a5a', '#8a4a6a', '#6a2a4a'], rnd: K.rng(21 + i), frame: '#ffd400' }); K.window(c, x + 290, 56, 250, 170, { sky: ['#ff8a5a', '#ffd08a'], sun: false, city: ['#7a3a5a', '#6a2a4a'], rnd: K.rng(31 + i), frame: '#ffd400' }); }
        K.glow(c, 640, 110, 450, '#ffb050', 0.35); for (let i = 0; i < 4; i++) K.lamp(c, 160 + i * 320, 30, 12, '#ffd400');
      },
      anim(ctx, camX, t) { K.walkers(ctx, camX, t, { n: 4, y: 294, f: 0.12, s: 0.9, col: 'rgba(40,10,0,.45)' }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        for (let i = 0; i < 3; i++) { const x = 20 + i * 320; // estante de trofeus
          R(c, x, 140, 190, 160, '#6a3a1a', 4); R(c, x + 8, 148, 174, 144, '#3a1a0a', 3); for (let k = 0; k < 2; k++) { R(c, x + 6, 200 + k * 48, 178, 6, '#c98a4a', 3); }
          for (let k = 0; k < 3; k++) { K.trophy(c, x + 34 + k * 56, 198, 0.8); K.trophy(c, x + 34 + k * 56, 246, 0.7); } K.trophy(c, x + 62, 296, 1.1); K.trophy(c, x + 140, 296, 1.0);
          // mesa executiva
          R(c, x + 200, 244, 110, 14, '#b57a3a', 4); R(c, x + 210, 258, 12, 42, '#7a4a22', 3); R(c, x + 288, 258, 12, 42, '#7a4a22', 3); K.monitor(c, x + 230, 212, 44, 30, '#8dffb0');
          RR(c, x + 236, 262, 34, 36, 8, '#c02a2a', 3); }
        for (let i = 0; i < 3; i++) { const x = 220 + i * 320; R(c, x, 100, 70, 90, '#fff', 3); R(c, x, 100, 70, 14, '#e8341c', 3); for (let k = 0; k < 4; k++) R(c, x + 8 + k * 14, 180 - (k + 1) * 16, 10, (k + 1) * 16 - 4, '#2fb344', 2); }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 3; i++) { for (let k = 0; k < 3; k++) { const a = (Math.sin(t * 3 + i * 2 + k * 1.7) + 1) / 2; if (a > 0.85) { ctx.save(); ctx.translate(x + 20 + i * 320 + 34 + k * 56, 170 + (k % 2) * 8); ctx.fillStyle = '#fff'; ctx.fillRect(-1, -7, 2, 14); ctx.fillRect(-7, -1, 14, 2); ctx.restore(); } }
        const gx = x + 220 + i * 0; } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#b02a2a', c1: '#6a1414', line: 'rgba(30,0,0,.4)', checker: 'rgba(255,212,0,.1)', spacing: 120, slant: 70 });
      c.fillStyle = '#ffd400'; c.fillRect(0, 12, w, 4); c.fillRect(0, 232, w, 4); } },
    props: {},
  });

  // ======================= 8. COMERCIAL AMPLIADO =======================
  BG.fase8 = K.make({
    seed: 88, vig: '#1a0a3a', vigA: 0.38,
    far: { w: 1280, f: 0.12,
      draw(c, w, h, r) {
        K.wall(c, w, 0, 305, '#cbb8ff', '#8a78d8', '#4a3a9a'); c.fillStyle = '#3a2a8a'; c.fillRect(0, 0, w, 20); c.fillStyle = INK; c.fillRect(0, 20, w, 3);
        for (let i = 0; i < 2; i++) { const x = 40 + i * 640; R(c, x, 40, 280, 180, '#14102a', 5); R(c, x + 300, 40, 280, 180, '#14102a', 5); D.text(c, 'META DO MÊS', x + 140, 62, { size: 16, color: '#fff', lw: 0, shadow: false }); D.text(c, 'VENDAS', x + 440, 62, { size: 16, color: '#fff', lw: 0, shadow: false }); }
        K.sign(c, 540, 238, 200, 44, 'BATA A META!', '#ff8a00', '#fff', 26); K.glow(c, 640, 130, 440, '#d8c8ff', 0.3);
      },
      anim(ctx, camX, t) { tiles(camX, 0.12, 1280, x => { for (let i = 0; i < 2; i++) { const bx = x + 40 + i * 640;
        for (let k = 0; k < 6; k++) { const hgt = 30 + (Math.sin(t * 1.5 + k * 1.1 + i) + 1) * 40; ctx.fillStyle = ['#2fb344', '#2a9df4', '#ffd400'][k % 3]; ctx.fillRect(bx + 22 + k * 40, 205 - hgt, 28, hgt); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(bx + 22 + k * 40, 205 - hgt, 28, hgt); }
        ctx.strokeStyle = '#ff4a8a'; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k <= 12; k++) { const px = bx + 320 + k * 20, py = 190 - k * 8 - Math.sin(t * 2 + k) * 10; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } });
        K.walkers(ctx, camX, t, { n: 5, y: 296, f: 0.12, s: 0.9, col: 'rgba(30,20,90,.4)' }); K.paperFly(ctx, camX, t, { n: 5, y0: 70, h: 180 }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        for (let i = 0; i < 4; i++) { const x = 14 + i * 240; R(c, x, 190, 8, 112, '#8a78d8', 3); R(c, x + 170, 190, 8, 112, '#8a78d8', 3);
          K.desk(c, x + 6, 300, 170, { top: '#f0f0ff', leg: '#556', papers: true, scr: '#6ae0ff' }); K.monitor(c, x + 96, 214, 40, 28, '#ffd48a');
          D.outlinedRoundRect(c, x + 36, 246, 34, 18, 6, '#e8341c', 3); R(c, x + 40, 238, 26, 8, '#222', 2); RR(c, x + 40, 262, 36, 36, 8, '#2a60c0', 3);
          if (i % 2) { R(c, x + 190, 160, 40, 50, '#fff', 3); R(c, x + 190, 160, 40, 10, '#e8341c', 3); } else { K.plant(c, x + 205, 300, 1.2); } }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 4; i++) { const px = x + 14 + i * 240 + 53, on = (Math.floor(t * 4 + i) % 3) === 0; if (on) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2.5; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(px, 244, 18 + k * 8 + (t * 20) % 8, -2.4, -0.7); ctx.stroke(); } } } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#7a6ab8', c1: '#4a3a88', line: 'rgba(20,10,60,.4)', checker: 'rgba(255,255,255,.08)', spacing: 120, slant: 70 }); } },
    front(ctx, camX, t) { K.paperFly(ctx, camX * 1.4, t * 1.3, { n: 4, y0: 40, h: 90, dir: -1, col: '#fffbe8' }); },
  });

  // ======================= 9. GRANDE CENTRO CORPORATIVO =======================
  BG.fase9 = K.make({
    seed: 99, vig: '#0a1a4a', vigA: 0.34,
    far: { w: 1280, f: 0.1,
      draw(c, w, h, r) {
        D.vgrad(c, 0, 0, w, 305, '#5ab4ff', '#d8f0ff'); const rr = K.rng(4);
        for (let i = 0; i < 6; i++) { const x = i * 220 + rr() * 60, cw = 90 + rr() * 60; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, 60 + rr() * 80, cw, 22, 0, 0, 6.3); c.ellipse(x + 30, 50 + rr() * 80, cw * 0.6, 20, 0, 0, 6.3); c.fill(); }
        K.city(c, 0, 110, w, 190, ['#9ab0e8', '#86a0e0', '#aac0f0'], K.rng(12), 0.2);
        c.strokeStyle = INK; c.lineWidth = 5; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 160, 0); c.lineTo(i * 160, 305); c.stroke(); } for (const y of [90, 190]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 160 + 30, 0); c.lineTo(i * 160 + 80, 0); c.lineTo(i * 160 - 20, 305); c.lineTo(i * 160 - 70, 305); c.fill(); }
        c.fillStyle = '#2a3a6a'; c.fillRect(0, 0, w, 14); c.fillStyle = INK; c.fillRect(0, 14, w, 3);
      },
      anim(ctx, camX, t) { K.walkers(ctx, camX, t, { n: 6, y: 296, f: 0.1, s: 0.9, col: 'rgba(30,50,120,.3)' }); ctx.save(); ctx.globalAlpha = 0.07 + 0.04 * Math.sin(t); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(300, 0); ctx.lineTo(420, 0); ctx.lineTo(220, 305); ctx.lineTo(60, 305); ctx.fill(); ctx.restore(); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        const logos = [['PÓS-VENDAS', '#e8341c', 'fone'], ['PCP', '#2a60c0', 'gantt'], ['EXPEDIÇÃO', '#ff8a00', 'caixa'], ['COMERCIAL', '#2fa84a', 'grafico']];
        for (let i = 0; i < 4; i++) { const x = 20 + i * 240; K.pillar(c, x, 20, 34, 282, '#f0e8f8');
          R(c, x + 50, 40, 150, 200, logos[i][1], 4); R(c, x + 50, 40, 150, 14, '#ffd400', 3); const cx = x + 125, cy = 130;
          D.outlinedCircle(c, cx, cy, 44, '#fff', 4); const t = logos[i][2];
          if (t === 'fone') { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 22, Math.PI, 0); c.stroke(); R(c, cx - 28, cy - 4, 12, 22, '#e8341c', 3); R(c, cx + 16, cy - 4, 12, 22, '#e8341c', 3); }
          else if (t === 'gantt') { for (let k = 0; k < 3; k++) R(c, cx - 28 + k * 12, cy - 24 + k * 16, 40, 10, ['#e8341c', '#ffd400', '#2fb344'][k], 2); }
          else if (t === 'caixa') K.box(c, cx - 24, cy - 22, 48, 44, '#c98f4f');
          else { R(c, cx - 26, cy + 4, 12, 18, '#2fb344', 2); R(c, cx - 8, cy - 8, 12, 30, '#2a9df4', 2); R(c, cx + 10, cy - 22, 12, 44, '#ffd400', 2); }
          D.text(c, logos[i][0], x + 125, 208, { size: 17, color: '#fff', stroke: '#222', lw: 4, shadow: false, maxW: 136 }); D.text(c, 'DÊ GAYME CORP', x + 125, 228, { size: 9, color: '#fff', lw: 0, shadow: false });
          R(c, x + 78, 256, 94, 46, '#d8c8b0', 4); K.plant(c, x + 214, 300, 1.2); }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 4; i++) { const bx = x + 20 + i * 240 + 50; ctx.fillStyle = 'rgba(255,255,255,' + (0.1 + 0.08 * Math.sin(t * 2 + i)) + ')'; ctx.fillRect(bx + 8, 56, 12, 180); } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#f0e8f8', c1: '#b0a0d0', line: 'rgba(60,40,100,.28)', checker: 'rgba(120,100,180,.2)', spacing: 120, slant: 70 });
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(0, 6); c.lineTo(100, 6); c.lineTo(40, 70); c.lineTo(0, 70); c.fill(); } },
  });

  // ======================= 10. INSTALACAO MISTERIOSA =======================
  BG.fase10 = K.make({
    seed: 111, vig: '#1a0030', vigA: 0.6,
    far: { w: 1280, f: 0.1,
      draw(c, w, h, r) {
        D.vgrad(c, 0, 0, w, 305, '#1a0a3a', '#4a1050'); const rr = K.rng(10);
        for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(160,60,255,' + (0.05 + rr() * 0.07) + ')'; c.fillRect(i * 128 + 20, 0, 6 + rr() * 8, 305); }
        // vidro gigante com a silhueta do vilao
        R(c, 360, 40, 560, 230, '#0c0620', 6); K.glow(c, 640, 150, 280, '#ff2a4a', 0.35);
        c.fillStyle = '#05010c'; c.beginPath(); c.ellipse(640, 120, 62, 70, 0, 0, 6.3); c.fill(); D.outlinedPath(c, k => { k.moveTo(540, 270); k.quadraticCurveTo(540, 170, 640, 170); k.quadraticCurveTo(740, 170, 740, 270); k.closePath(); }, '#05010c', 0);
        c.fillStyle = '#05010c'; c.beginPath(); c.moveTo(560, 190); c.lineTo(500, 270); c.lineTo(780, 270); c.lineTo(720, 190); c.fill();
        c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(360, 40, 560, 230); c.beginPath(); c.moveTo(640, 40); c.lineTo(640, 270); c.stroke();
        c.fillStyle = '#240c40'; c.fillRect(0, 0, w, 16); c.fillStyle = INK; c.fillRect(0, 16, w, 3);
      },
      anim(ctx, camX, t) { tiles(camX, 0.1, 1280, x => { const blink = Math.sin(t * 0.7) > 0.93 ? 0.15 : 1, a = 0.7 + 0.3 * Math.sin(t * 3);
        ctx.save(); ctx.translate(x + 640, 112); ctx.globalAlpha = a; ctx.fillStyle = '#ff2a2a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 26, 0, 14, 7 * blink + 1, s * 0.25, 0, 6.3); ctx.fill(); } ctx.globalAlpha = 1; D.text(ctx, '?', 0, 44, { size: 36, color: '#ff2a2a', lw: 0, shadow: false, alpha: 0.5 }); ctx.restore(); }); } },
    mid: { w: 960, f: 0.45,
      draw(c, w, h, r) {
        for (let i = 0; i < 4; i++) { const x = 18 + i * 240;
          c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(x - 30, 40); c.quadraticCurveTo(x + 100, 110, x + 220, 36); c.stroke(); c.strokeStyle = i % 2 ? '#c03aff' : '#ff3a5a'; c.lineWidth = 4; c.stroke();
          RR(c, x + 6, 130, 90, 172, 5, '#2a2540', 4); RR(c, x + 110, 150, 90, 152, 5, '#241f3a', 4);
          for (let k = 0; k < 8; k++) { R(c, x + 12, 138 + k * 20, 78, 14, '#3d3660', 2); R(c, x + 116, 158 + k * 18, 78, 12, '#352e55', 2); } }
      },
      anim(ctx, camX, t) { tiles(camX, 0.45, 960, x => { for (let i = 0; i < 4; i++) { for (let k = 0; k < 8; k++) { K.led(ctx, x + 18 + i * 240 + 76, 145 + k * 20, t, k % 3 === 0 ? '#ff3a3a' : '#4cff6a', 2 + ((i * 8 + k) % 7), i * 8 + k); K.led(ctx, x + 18 + i * 240 + 180, 164 + k * 18, t, k % 2 ? '#c03aff' : '#4ad8ff', 3 + ((i * 5 + k) % 6), k); } if (Math.sin(t * 2 + i * 3) > 0.96) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 18 + i * 240 + 100 + Math.random() * 20, 70, 3, 3); } } }); } },
    floor: { w: 240, draw(c, w, h) { K.floorGrid(c, w, h, { c0: '#3a2a5a', c1: '#1a0a30', line: 'rgba(255,50,120,.55)', spacing: 60, slant: 40, rows: [30, 70, 120, 180] }); c.fillStyle = 'rgba(255,40,100,.1)'; c.fillRect(0, 0, w, h); } },
    front(ctx, camX, t) { // alarme vermelho pulsante + flicker telegrafado
      const al = 0.07 + 0.08 * Math.max(0, Math.sin(t * 3.2)); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = '#ff0020'; ctx.fillRect(0, 0, W, G.H);
      const cyc = (t % 9), fl = (cyc > 7.2 && cyc < 7.5 && Math.sin(cyc * 60) > 0) || (cyc > 8.1 && cyc < 8.25) ? 0.4 : (cyc > 6.8 && cyc < 7.2 ? 0.1 + 0.1 * Math.sin(cyc * 40) : 0);
      ctx.globalAlpha = fl; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, G.H); ctx.restore();
      if (cyc > 6.8 && cyc < 7.3) D.text(ctx, '⚠ ALERTA ⚠', 480, 150, { size: 26, color: '#ff4a4a', stroke: '#200', lw: 6, alpha: 0.7 }); },
  });

  // props tematicos extras por fundo
    G.Backgrounds = { generic: BG.fase1 };
  for (let i = 1; i <= 10; i++) G.Backgrounds['fase' + i] = BG['fase' + i];
})();
