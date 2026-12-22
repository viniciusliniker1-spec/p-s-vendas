/* G.Puppet: Sheila, Ana e o Namorado. Cabeca = arte original em alta; corpo = membros com joelho e cotovelo (cinematica inversa),
 * no mesmo traco. Nada de trocar o corpo inteiro por outra imagem no meio do golpe. Coordenadas: pes em (0,0), olhando para +x. */
(function () {
  const G = window.G = window.G || {}; const D = G.D, U = G.U, INK = '#140a1e', LW = 3.6;
  const im = k => G.Sprites.imgs[k], lerp = U.lerp;
  /** membro de 2 ossos; estica como desenho animado se a mao passar do alcance */
  function ik(x1, y1, x2, y2, L, bend) { const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 0.01; if (d >= L * 1.98) return [(x1 + x2) / 2, (y1 + y2) / 2]; const h = Math.sqrt(Math.max(0, L * L - d * d / 4)); return [(x1 + x2) / 2 - dy / d * h * bend, (y1 + y2) / 2 + dx / d * h * bend]; }
  function limb(ctx, a, k, b, w, col, shade) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const P = () => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(k[0] * 1.24 - (a[0] + b[0]) * 0.12, k[1] * 1.24 - (a[1] + b[1]) * 0.12, b[0], b[1]); };
    P(); ctx.strokeStyle = INK; ctx.lineWidth = w + LW * 2; ctx.stroke(); ctx.strokeStyle = shade || col; ctx.lineWidth = w; ctx.stroke(); if (shade) { ctx.save(); ctx.translate(w * 0.13, -w * 0.1); P(); ctx.strokeStyle = col; ctx.lineWidth = w * 0.66; ctx.stroke(); ctx.restore(); }
  }
  function shoe(ctx, x, y, r, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); D.outlinedPath(ctx, c => { c.moveTo(-9, 0); c.lineTo(-9, -8); c.quadraticCurveTo(-7, -13, 1, -12); c.quadraticCurveTo(6, -10, 13, -8.5); c.quadraticCurveTo(19, -6, 17.5, 0); c.closePath(); }, col, LW); ctx.fillStyle = 'rgba(255,190,170,.4)'; ctx.beginPath(); ctx.ellipse(7, -6, 4.5, 1.8, 0.15, 0, 7); ctx.fill(); ctx.restore(); }
  function hand(ctx, x, y, r, kind, skin) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r);
    if (kind === 'open') { for (const a of [-0.75, -0.2, 0.35]) { ctx.save(); ctx.rotate(a); D.outlinedEllipse(ctx, 9, 0, 6, 3.2, skin, 3); ctx.restore(); } ctx.save(); ctx.rotate(-1.75); D.outlinedEllipse(ctx, 7, 0, 5, 3, skin, 3); ctx.restore(); D.outlinedCircle(ctx, 0, 0, 7, skin, 3.2); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(3, 0, 5.6, 0, 7); ctx.fill(); }
    else { if (kind === 'thumb') { D.outlinedEllipse(ctx, -1, -10, 3.6, 7, skin, 3.2, 0.05); } D.outlinedEllipse(ctx, 0, 0, 8.4, 7.8, skin, 3.4); if (kind === 'thumb') { ctx.fillStyle = skin; ctx.fillRect(-3.4, -8, 5, 5); } ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); for (let i = -1; i < 2; i++) { ctx.moveTo(4, i * 3.6); ctx.lineTo(7.4, i * 3.6); } ctx.stroke(); }
    ctx.restore();
  }
  const CH = {
    sheila: { neck: -78, sh: -68, hip: -35, w: 14, shirt: '#ffa51a', shade: '#f47a00', pants: '#2459c8', pshade: '#173f98', shoe: '#6b3d30', skin: '#ffd092', sleeve: 0.42, arm: 17, leg: 19 },
    ana: { neck: -71, sh: -61, hip: -33, w: 12.5, shirt: '#ff45b0', shade: '#dc2584', pants: '#4356b8', pshade: '#2e3c8c', shoe: '#6b3d30', skin: '#fd8d41', sleeve: 1, cuff: '#ff9ddc', arm: 17, leg: 18 },
    boyfriend: { neck: -88, sh: -78, hip: -42, w: 17, shirt: '#9a5a22', shade: '#74400f', pants: '#7a584a', pshade: '#5a3d32', shoe: '#55281a', skin: '#f2b266', sleeve: 1, cuff: '#fff', arm: 20, leg: 23, suit: true },
  };
  // ---------------------------------------------------------------- objetos
  function clipboard(ctx, s) { ctx.save(); ctx.scale(s, s); D.outlinedRoundRect(ctx, -23, -62, 46, 62, 5, '#e8682c', 4); D.outlinedRect(ctx, -17, -53, 34, 47, '#fffaf0', 2.4); D.outlinedRoundRect(ctx, -11, -68, 22, 13, 4, '#ff8d80', 3.2); D.outlinedCircle(ctx, 0, -66, 2.4, INK, 0); for (let i = 0; i < 3; i++) { const y = -43 + i * 14; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-13, y - 4, 8, 8); ctx.strokeStyle = '#1fae35'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, y - 1); ctx.lineTo(-9, y + 2.5); ctx.lineTo(-3, y - 6); ctx.stroke(); ctx.strokeStyle = '#444'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1, y); ctx.lineTo(13, y); ctx.stroke(); } ctx.restore(); }
  function bottle(ctx, squeeze) { D.outlinedRoundRect(ctx, -9, -20, 18, 24, 6, '#ff7ac0', 3.4); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-5, -16, 4, 14); D.outlinedRect(ctx, -4, -27, 8, 7, '#fff', 3); D.outlinedPoly(ctx, [[-7, -36 + squeeze * 3], [13, -34 + squeeze * 3], [13, -28 + squeeze * 2], [-7, -27 + squeeze]], '#ffd6ee', 3); }
  function poster(ctx, t) { D.outlinedRect(ctx, -38, -92, 76, 92, '#ffe9b8', 4); D.text(ctx, 'PROCURA-SE', 0, -79, { size: 13, color: '#1a1020', lw: 0, shadow: false, maxW: 68 }); D.heart(ctx, 0, -50, 17 + Math.sin(t * 9) * 1.5, '#ff4a78', 3); ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.arc(0, -52, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -28, 16, 13, 0, Math.PI, 0); ctx.fill(); D.text(ctx, 'NAMORADO', 0, -11, { size: 12, color: '#c8184a', lw: 0, shadow: false, maxW: 66 }); }
  /** lingua de sogra: L = comprimento desenrolado */
  function horn(ctx, L) {
    const w0 = 3, w1 = 9; D.outlinedPoly(ctx, [[0, -w0], [L, -w1], [L, w1 - 2], [0, w0]], '#ff48c4', 3.2); ctx.save(); ctx.beginPath(); ctx.moveTo(2, -w0); ctx.lineTo(L - 1, -w1 + 1); ctx.lineTo(L - 1, w1 - 3); ctx.lineTo(2, w0); ctx.clip(); ctx.fillStyle = '#ffd84a'; for (let k = 8; k < L; k += 17) { ctx.beginPath(); ctx.moveTo(k, -12); ctx.lineTo(k + 7, -12); ctx.lineTo(k + 2, 12); ctx.lineTo(k - 5, 12); ctx.fill(); } ctx.restore();
    D.outlinedCircle(ctx, L + 3, -5, 10.5, '#ff48c4', 3.2); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); for (let a = 0; a < 8; a += 0.4) { const r = 7 - a * 0.8; ctx.lineTo(L + 3 + Math.cos(a) * r, -5 + Math.sin(a) * r); } ctx.stroke();
  }
  function balloon(ctx, hx, hy, bx, by) { ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + bx) / 2 - 4, (hy + by) / 2 + 9, bx, by); ctx.stroke(); const a = Math.atan2(by - hy, bx - hx); ctx.save(); ctx.translate(bx, by); ctx.rotate(a); D.outlinedPoly(ctx, [[-2, -5], [6, 0], [-2, 5]], '#e0261a', 3); D.outlinedEllipse(ctx, 23, 0, 21, 17.5, '#ff4a34', 3.8); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(28, -8, 6, 3, 0.3, 0, 7); ctx.fill(); ctx.restore(); }
  function cane(ctx) { ctx.lineCap = 'round'; const p = () => { ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, -8); ctx.arc(8, -8, 8, Math.PI, Math.PI * 1.95); ctx.stroke(); }; ctx.strokeStyle = INK; ctx.lineWidth = 11; p(); ctx.strokeStyle = '#c98a3c'; ctx.lineWidth = 4.8; p(); }

  // ---------------------------------------------------------------- poses. mao: relativa ao ombro; pe: relativo ao chao
  function base(id, p, t, m) {
    const c = CH[id], b = Math.sin(t * 2.6 + id.length), q = { af: [20, 14], ab: [-15, 16], ff: [10, 0, 0], fb: [-10, 0, 0], lean: m.tRot, head: m.hRot * 0.8, hy: b * 0.7, mouth: 0, horn: 0, prop: null, pr: 0, hf: 'fist', hb: 'fist', spray: 0, eyes: null, hs: 1, k: 18 };
    if (id === 'sheila') { q.prop = 'clip'; q.af = [17, 20 + b]; q.pr = 0.13 + b * 0.02; q.ab = [-15, 3 + b * 1.5]; q.hb = 'thumb'; }
    if (id === 'ana') { q.af = [25, -9 + b]; q.ab = [-25, 9 - b * 2]; q.hb = 'open'; const cyc = (t * 0.28) % 1; q.horn = 27 + (cyc > 0.86 ? Math.sin((cyc - 0.86) / 0.14 * Math.PI) * 26 : 0); q.head += Math.sin(t * 1.3) * 0.035; }
    if (id === 'boyfriend') { q.prop = 'cane'; q.af = [22, 20]; q.pr = 0; q.ab = [-14, 20]; }
    return q;
  }
  function legsRun(q, ph, A, H) { const f = (s) => { const a = ph + (s > 0 ? 0 : Math.PI), x = Math.cos(a) * A, up = Math.max(0, -Math.sin(a)); return [x * 1 + s * 2, -up * H, -Math.cos(a) * 0.35 * (up > 0 ? 1 : 0.4) + up * 0.5]; }; q.ff = f(1); q.fb = f(-1); }
  function pose(id, p, t, m) {
    const q = base(id, p, t, m), st = p.state, wt = (p.walkT || 0) * 2, air = p.z > 3 || st === 'jump' || st === 'fall', sh = id === 'sheila', an = id === 'ana';
    if (st === 'walk' || st === 'run') { const run = st === 'run', s = Math.cos(wt); legsRun(q, wt, run ? 21 : 13, run ? 15 : 8); q.hy = -Math.abs(Math.sin(wt)) * (run ? 5 : 2.5); q.lean = run ? 0.17 : 0.06; q.k = 40; if (sh) { q.ab = [-10 - s * 14, 8 - Math.abs(s) * 6]; q.hb = 'fist'; q.af = [15 + s * 4, 17]; q.pr = 0.2 + s * 0.06; } else { q.ab = [-20 - s * 7, 6 + s * 5]; } }
    if (air) { q.ff = [13, p.vz > 0 ? -13 : -4, -0.3]; q.fb = [-13, p.vz > 0 ? -4 : -12, 0.5]; q.lean = p.vz > 0 ? -0.06 : 0.09; q.ab = [-22, -14]; q.hb = 'open'; if (sh) q.af = [20, 6]; }
    if (st === 'attack' && p.mv) {
      const v = p.mv, a = v.t / v.hit, pre = a < 0.62, r = U.clamp((v.t - v.hit) / Math.max(0.05, Math.min(v.dur, 0.6) - v.hit), 0, 1), on = !pre && r < 0.55, i = v.id; q.k = pre || on ? 62 : 20; q.ff = [16, 0, 0]; q.fb = [-15, 0, 0]; if (on) q.hy = 3;
      const spray = () => { q.prop = 'spray'; if (pre) { q.af = [2, -4]; q.pr = -0.5; q.ab = [-10, 14]; } else if (on) { q.af = [37, -3]; q.pr = 0.05; q.spray = 1; q.ab = [-20, 2]; } else { q.af = [25, 8]; q.pr = 0; } };
      const yawn = big => { q.horn = 0; q.hf = 'open'; if (pre) { q.mouth = 0.45; q.head = -0.22; q.af = [16, -6]; q.ab = [-22, -10]; } else if (r < 0.8) { q.mouth = big ? 1 : 0.8; q.head = 0.1; q.af = big ? [-14, -20] : [20, -5]; q.ab = [-26, -16]; q.eyes = big ? 'tight' : null; } };
      if (i === 'jab1') { if (sh) { q.af = pre ? [-9, -27] : on ? [35, 3] : [22, 16]; q.pr = pre ? -1.5 : on ? 1.45 : 0.3; } else if (an) { q.horn = pre ? 10 : on ? 100 : 30; q.head = on ? 0.06 : -0.08; } }
      else if (i === 'jab2') { if (sh) { q.af = pre ? [-14, 20] : on ? [36, -8] : [22, 14]; q.pr = pre ? 2.4 : on ? 0.75 : 0.2; } else if (an) { q.bal = 1; q.horn = 0; q.af = pre ? [-14, -24] : on ? [30, 0] : [24, -4]; } }
      else if (i === 'kick') { if (!pre && r < 0.7) { q.ff = [58, -50, -0.75]; q.fb = [-4, 0, 0]; q.lean = -0.34; q.ab = [-24, -8]; if (sh) q.af = [10, 14]; } else { q.ff = [2, -6, 0.2]; q.lean = 0.16; } }
      else if (i === 'dash') { if (r < 0.8) { q.ff = [50, -34, -0.35]; q.fb = [6, -20, 0.6]; q.lean = -0.1; q.ab = [-26, -16]; q.hb = 'fist'; if (sh) { q.af = [-6, -22]; q.pr = -0.9; } } }
      else if (i === 'air' || i === 'spike') { q.ff = [22, 9, 0.35]; q.fb = [-2, -14, 0.3]; q.ab = [-24, -22]; q.hb = 'open'; q.lean = 0.1; if (i === 'spike') { q.af = pre ? [-4, -34] : [30, 18]; q.pr = pre ? -1.6 : 2.0; } else if (sh) { q.af = [16, -20]; q.pr = -0.3; } }
      else if (i === 'aj1' || i === 'aj2') { const w = i === 'aj1'; q.ff = [16, -12, 0]; q.fb = [-12, -16, 0.4]; if (sh) { q.af = pre ? (w ? [-8, -24] : [-10, 18]) : [36, w ? 0 : -8]; q.pr = pre ? (w ? -1.4 : 2.3) : w ? 1.4 : 0.7; } else { q.horn = pre ? 10 : on ? 92 : 30; } }
      else if (i === 'stomp') { q.ff = pre ? [14, -34, -0.2] : [24, 0, 0]; q.fb = [-8, 0, 0]; q.lean = pre ? -0.14 : 0.24; q.ab = [-24, -14]; }
      else if (i === 'throwIt') { q.prop = null; q.horn = 0; if (pre) { q.af = [4, -40]; q.ab = [-6, -40]; q.lean = -0.25; } else if (on) { q.af = [36, -4]; q.ab = [28, 0]; q.lean = 0.35; } }
      else if (i === 'resolve') { if (sh) { q.af = pre ? [8, -42] : on ? [34, 14] : [20, 16]; q.pr = pre ? -0.7 : on ? 1.9 : 0.2; q.ab = pre ? [0, -40] : [-18, 0]; } else { q.bal = 0; q.horn = 0; q.af = pre ? [6, -42] : [36, 8]; q.ab = pre ? [-6, -42] : [26, 12]; } }
      else if (sh) spray(); else if (an) yawn(i.startsWith('charge'));
    } else if (st === 'carry') { q.prop = null; q.horn = 0; q.af = [14, -40]; q.ab = [-14, -40]; q.hf = q.hb = 'open'; if (p.moveMag > 0.1) { legsRun(q, wt, 16, 10); q.hy = -Math.abs(Math.sin(wt)) * 3; } }
    else if (st === 'charge') { const j = Math.sin(t * 44) * 5; q.ff = [15, 0, 0]; q.fb = [-15, 0, 0]; q.hy = 5; q.k = 50; if (p.moveMag > 0.1) legsRun(q, wt, 12, 7); if (sh) { q.prop = 'spray'; q.af = [15, -14 + j]; q.pr = j * 0.05; q.ab = [6, 2 + j]; q.hb = 'fist'; } else { q.horn = 0; q.mouth = 0.35; q.head = -0.24; q.hs = 1 + Math.min(1, p.chargeT || 0) * 0.13; q.af = [-10, 10]; q.ab = [-22, 10]; } }
    else if (st === 'hurt') { q.af = [24, -20]; q.ab = [-24, -20]; q.hf = q.hb = 'open'; q.ff = [16, -5, -0.4]; q.fb = [-8, 0, 0]; q.head = -0.2; q.horn = 0; q.eyes = 'tight'; q.mouth = 0.5; q.k = 45; if (sh) q.pr = -0.6; }
    else if (st === 'down' || st === 'defeat') { q.af = [16, -20]; q.ab = [-16, -22]; q.hf = q.hb = 'open'; q.ff = [10, 0, 0.2]; q.fb = [-12, -4, 0]; q.horn = 0; q.eyes = 'tight'; q.prop = null; }
    else if (st === 'dodge') { q.ff = [8, -22, 0]; q.fb = [-6, -24, 0]; q.af = [8, 20]; q.ab = [-2, 22]; q.lean = 0.5; q.head = 0.35; q.horn = 0; q.k = 60; q.hb = 'fist'; }
    else if (st === 'victory') { const j = Math.abs(Math.sin(t * 7)); q.af = [22, -30 - j * 6]; q.ab = [-20, -28 - j * 6]; q.hb = sh ? 'thumb' : 'open'; q.ff = [11, -j * 6, 0]; q.fb = [-11, -j * 3, 0]; q.pr = Math.sin(t * 7) * 0.25; if (an) { q.af = [25, -9]; q.horn = 27 + j * 30; } }
    else if (st === 'special') {
      const T = p.stateT || 0; q.ff = [14, 0, 0]; q.fb = [-14, 0, 0]; if (sh) { q.prop = 'poster'; q.eyes = 'heart'; q.af = [30, 4 + Math.sin(t * 9) * 3]; q.pr = Math.sin(t * 6) * 0.08 + 0.06; q.ab = [-16, -12 + Math.sin(t * 9) * 4]; q.hb = 'thumb'; q.head = Math.sin(t * 6) * 0.1; }
      else { const h = p.flags && p.flags.head, scr = h === 'scream' || (p.dummy && T > 0.45); q.horn = 0; q.hf = q.hb = 'open'; if (scr) { q.mouth = 1.15 + Math.sin(t * 60) * 0.06; q.eyes = 'tight'; q.lean = 0.24; q.head = 0.05 + Math.sin(t * 70) * 0.03; q.af = [-8, 20]; q.ab = [-27, 0]; q.ff = [20, 0, 0]; q.fb = [-20, 0, 0]; } else { const n = p.flags && p.flags.inhale || T * 2; q.mouth = 0.4; q.head = -0.3 * Math.min(1, n); q.hs = 1 + 0.14 * Math.min(1, n); q.af = [20, -22]; q.ab = [-24, -20]; } }
    }
    if (id === 'boyfriend') { const s = p.swing; if (s != null && s >= 0) { q.k = 60; q.af = s < 0.5 ? [-6, -34] : [38, 2]; q.pr = s < 0.5 ? -2.3 : -1.2; q.ff = [20, 0, 0]; q.fb = [-18, 0, 0]; q.lean = s < 0.5 ? -0.22 : 0.3; } else if (p.bye) { q.af = [22, -30]; q.hf = 'open'; q.prop = null; q.ab = [-12, 20]; q.head = Math.sin(t * 10) * 0.08; q.wave = Math.sin(t * 15) * 0.5; } else if (st === 'run') { q.pr = 0.75; q.af = [18, 6]; } }
    return q;
  }
  const N = ['af', 'ab', 'ff', 'fb'], S1 = ['lean', 'head', 'hy', 'mouth', 'horn', 'pr', 'spray', 'hs'];
  function ease(p, q, dt) { let c = p._pup; if (!c || dt > 0.4) { c = p._pup = { v: {} }; for (const k of N) c.v[k] = q[k].slice(); for (const k of S1) c.v[k] = q[k]; return c.v; } const v = c.v, f = 1 - Math.exp(-dt * q.k); for (const k of N) for (let i = 0; i < q[k].length; i++) v[k][i] += (q[k][i] - v[k][i]) * f; for (const k of S1) v[k] += (q[k] - v[k]) * f; return v; }

  // ---------------------------------------------------------------- cabecas
  function headSheila(ctx, q, v, t, p) {
    const s = 0.392, A = im('sheila_h'), B = im('sheila_pony'); if (!A) return; // pescoco (px do sprite): (88,196)
    const sw = (p.hair ? p.hair.x : 0) * 0.012 + Math.sin(t * 2.6) * 0.03 + (p.hair2 ? p.hair2.x * 0.012 : 0);
    if (B) { ctx.save(); ctx.translate((17 - 88) * s, (66 - 196) * s); ctx.rotate(sw); ctx.drawImage(B, -88 * s, -24 * s, B.naturalWidth * s, B.naturalHeight * s); ctx.restore(); }
    ctx.drawImage(A, -88 * s, -196 * s, A.naturalWidth * s, A.naturalHeight * s);
    const E = [[82, 109], [143, 121]].map(e => [(e[0] - 88 + 0) * s, (e[1] - 196) * s]), bl = (t * 0.31) % 1 < 0.035;
    if (q.eyes === 'heart') for (const e of E) D.heart(ctx, e[0], e[1] - 1, 10 + Math.sin(t * 12) * 1.2, '#ff3d70', 2.6);
    else if (bl || q.eyes === 'tight') for (const e of E) { ctx.fillStyle = '#fbeedd'; ctx.beginPath(); ctx.ellipse(e[0], e[1] - 1, 5.2, 7.4, 0, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); if (q.eyes === 'tight') { ctx.moveTo(e[0] - 4, e[1] - 4); ctx.lineTo(e[0] + 3, e[1]); ctx.lineTo(e[0] - 4, e[1] + 4); } else { ctx.moveTo(e[0] - 4.5, e[1]); ctx.lineTo(e[0] + 4.5, e[1]); } ctx.stroke(); }
  }
  function headAna(ctx, q, v, t, p) {
    const s = 0.302, A = im('ana_h'); if (!A) return; const X = x => (x - 190) * s, Y = y => (y - 280) * s; // pescoco (190,280)
    ctx.drawImage(A, X(0), Y(0), A.naturalWidth * s, A.naturalHeight * s); const o = v.mouth;
    if (o < 0.12) { // biquinho soprando
      ctx.lineCap = 'round'; D.outlinedEllipse(ctx, X(247), Y(233), 4, 3.6, '#e8622a', 2.6); if (v.horn > 4) { ctx.save(); ctx.translate(X(252), Y(232)); ctx.rotate(-0.13 - q.lean * 0.4); horn(ctx, v.horn); ctx.restore(); }
    } else { const mx = X(222), my = Y(236), rx = 7 + o * 5, ry = 3 + o * 11.5; ctx.save(); D.outlinedEllipse(ctx, mx, my, rx, ry, '#7a1020', 3.4, -0.08); ctx.beginPath(); ctx.ellipse(mx, my, rx - 1.4, ry - 1.4, -0.08, 0, 7); ctx.clip(); ctx.fillStyle = '#ff6f7d'; ctx.beginPath(); ctx.ellipse(mx, my + ry * 0.75, rx * 0.8, ry * 0.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - rx * 0.7, my - ry, rx * 1.4, 3.6); ctx.restore(); }
    if (q.eyes === 'tight') { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (const e of [[153, 156], [215, 148]]) { ctx.beginPath(); ctx.moveTo(X(e[0]) - 6, Y(e[1]) - 9); ctx.lineTo(X(e[0]) + 5, Y(e[1]) - 5); ctx.stroke(); } }
  }
  function headBf(ctx) { const A = im('bf_head'); if (!A) return; const s = 0.33; ctx.drawImage(A, -128 * s, -222 * s, A.naturalWidth * s, A.naturalHeight * s); }

  /** desenha o boneco. m = parametros gerais do Rig (lean, etc.) */
  function draw(ctx, id, p, t, dt, m, headFn) {
    const c = CH[id], q = pose(id, p, t, m), v = ease(p, q, dt), hipY = c.hip + v.hy, L = v.lean, si = Math.sin(L), co = Math.cos(L), R = (x, y) => [x * co - (y - c.hip) * si, hipY + x * si + (y - c.hip) * co];
    const sf = R(c.w * 0.62, c.sh + 3), sb = R(-c.w * 0.66, c.sh + 3), hf = [sf[0] + v.af[0], sf[1] + v.af[1]], hb = [sb[0] + v.ab[0], sb[1] + v.ab[1]], neck = R(1, c.neck + 1);
    const leg = (hx, f, sh) => { const a = [hx, hipY + 1], b = [f[0], f[1] - 9], k = ik(a[0], a[1], b[0], b[1], c.leg * 0.6, -1); limb(ctx, a, k, b, id === 'boyfriend' ? 14 : 13, sh ? c.pshade : c.pants, c.pshade); shoe(ctx, f[0] - 2, f[1], f[2], c.shoe); };
    const arm = (s, h, bend, back, kind, rot) => { const k = ik(s[0], s[1], h[0], h[1], c.arm, bend), col = back ? c.shade : c.shirt; if (c.sleeve < 1) { limb(ctx, s, k, h, 8.5, c.skin); const e = [lerp(s[0], k[0], 0.62), lerp(s[1], k[1], 0.62)]; limb(ctx, s, [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], e, 13, col); } else { limb(ctx, s, k, h, id === 'boyfriend' ? 13 : 10.5, col, back ? null : c.shade); if (c.cuff) D.outlinedEllipse(ctx, lerp(k[0], h[0], 0.8), lerp(k[1], h[1], 0.8), 4.4, 7.4, c.cuff, 2.8, Math.atan2(h[1] - k[1], h[0] - k[0])); } hand(ctx, h[0], h[1], rot != null ? rot : Math.atan2(h[1] - k[1], h[0] - k[0]) + (kind === 'thumb' ? 1.3 : 0), kind, c.skin); };
    const prop = () => { if (!q.prop && !q.bal) return; ctx.save(); if (q.bal) { const a = Math.atan2(v.af[1], v.af[0]); balloon(ctx, hf[0], hf[1], hf[0] + Math.cos(a) * 24, hf[1] + Math.sin(a) * 24 - 4); ctx.restore(); return; } ctx.translate(hf[0], hf[1]); ctx.rotate(v.pr + L * 0.5); if (q.prop === 'clip') { ctx.translate(4, 12); clipboard(ctx, 0.92); } else if (q.prop === 'spray') { ctx.translate(3, 4); bottle(ctx, v.spray); } else if (q.prop === 'poster') { ctx.translate(20, 40); poster(ctx, t); } else if (q.prop === 'cane') cane(ctx); ctx.restore(); };
    // atras
    const bb = q.hb === 'thumb' ? 1 : -1; leg(-5.5, v.fb, true); arm(sb, hb, id === 'ana' ? -1 : bb, true, q.hb, q.hb === 'thumb' ? 0 : q.hb === 'open' ? Math.atan2(v.ab[1], v.ab[0]) : null);
    leg(5.5, v.ff, false);
    // tronco
    ctx.save(); ctx.translate(0, hipY); ctx.rotate(L); ctx.translate(0, -c.hip); const W = c.w, H0 = c.hip + 5, T0 = c.sh - 5;
    D.outlinedRoundRect(ctx, -W * 0.78, c.hip - 3, W * 1.56, 11, 5, c.pants, LW); D.limb(ctx, 1, c.neck + 4, 1, c.sh, 9, c.skin, 3);
    D.outlinedPath(ctx, k => { k.moveTo(-W * 0.62, T0); k.quadraticCurveTo(-W * 1.08, T0 + 3, -W * 0.98, T0 + 15); k.lineTo(-W * 0.88, H0); k.quadraticCurveTo(0, H0 + 5, W * 0.88, H0); k.lineTo(W * 0.98, T0 + 14); k.quadraticCurveTo(W * 1.08, T0 + 3, W * 0.62, T0); k.closePath(); }, c.shirt, LW);
    ctx.fillStyle = c.shade; ctx.beginPath(); ctx.moveTo(-W * 0.82, T0 + 14); ctx.lineTo(-W * 0.74, H0 - 0.5); ctx.quadraticCurveTo(-W * 0.4, H0 + 1.6, -W * 0.22, H0 + 1.6); ctx.quadraticCurveTo(-W * 0.45, (T0 + H0) / 2, -W * 0.36, T0 + 12); ctx.fill();
    if (c.suit) { D.outlinedPoly(ctx, [[-6, T0], [9, T0], [4, T0 + 27]], '#fff', 2.8); D.outlinedPoly(ctx, [[-7, T0 + 5], [1.5, T0 + 9], [-7, T0 + 13]], '#e0261a', 2.4); D.outlinedPoly(ctx, [[10, T0 + 5], [1.5, T0 + 9], [10, T0 + 13]], '#e0261a', 2.4); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(4, T0 + 26); ctx.lineTo(4, H0 + 1); ctx.stroke(); }
    else if (id === 'sheila') { D.outlinedPoly(ctx, [[-8, T0 - 1], [1, T0 + 8], [-6, T0 + 9]], '#ffbe45', 2.6); D.outlinedPoly(ctx, [[10, T0 - 1], [1, T0 + 8], [8, T0 + 9]], '#ffbe45', 2.6); }
    else { ctx.fillStyle = c.skin; ctx.beginPath(); ctx.moveTo(-5, T0 - 1); ctx.lineTo(8, T0 - 1); ctx.lineTo(2, T0 + 8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-6, T0 - 1); ctx.lineTo(2, T0 + 8); ctx.lineTo(9, T0 - 1); ctx.stroke(); }
    ctx.restore();
    // cabeca, depois braco da frente
    const front = q.prop === 'poster' || q.prop === 'clip'; if (front && q.prop === 'poster') prop();
    const drawHead = () => { ctx.save(); ctx.translate(neck[0], neck[1] + m.hDY * 0.5); ctx.rotate(L * 0.55 + v.head); ctx.scale(v.hs, v.hs); headFn(ctx, q, v, t, p); ctx.restore(); };
    drawHead(); if (q.prop !== 'poster') prop(); arm(sf, hf, 1, false, q.hf, q.wave != null ? -1.2 + q.wave : null);
  }
  G.Puppet = { has: id => id === 'sheila' || id === 'ana', draw(ctx, id, p, t, dt, m) { draw(ctx, id, p, t, dt, m, id === 'ana' ? headAna : id === 'sheila' ? headSheila : headBf); }, CH };
})();
