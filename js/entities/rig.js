/* G.Rig: renderiza os personagens jogaveis a partir dos PIXELS ORIGINAIS (assets/sprites), nunca por desenho procedural.
 * - Pekinhas/Lucas/Matheus: rig recortado (cabeca/torso/pernas/asas do manifest) animado por molas (G.Anim) conforme MOTION.md.
 * - Ana/Sheila: corpo composto = parte de cima original (ana_idle / sheila_clipboard...) + pernas recortadas das poses pequenas completas.
 * - Troca de pose (cross-fade 4 frames) para ataques/especiais usando as poses originais (pekinhas_fury, lucas_fairy, ana_scream...).
 * Variantes de pose: 'rig' (corpo base) | 'up:<nome>' (outra parte de cima) | 'img:<nome>' (pose inteira). */
(function () {
  const G = window.G = window.G || {};
  const U = G.U, A = G.Anim;
  const TAU = Math.PI * 2;
  const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const R = G.Rig = { H: 150 };

  /* ---------------------------------------------------------------- configuracao por personagem */
  // s: escala do rig; legs: perna composta (composite) ; uppers: partes de cima alternativas; poses: imagens inteiras
  const CFG = {
    pekinhas: {
      s: 0.34, legZ: 2, legAmp: 1, wig: 1,
      poses: { throw: { key: 'pekinhas_throw', bh: 83 }, fury: { key: 'pekinhas_fury', bh: 108, mul: 1.0 } },
    },
    lucas: {
      s: 0.33, legZ: 0, legAmp: 1, wings: 1,
      poses: { throw: { key: 'lucas_throw', bh: 87 }, fairy: { key: 'lucas_fairy', bh: 119, mul: 1.0, wings: { x: 26, y: -78, s: 0.7 } } },
    },
    matheus: {
      s: 0.46, legZ: 0, legAmp: 0.8,
      uppers: { scared: { key: 'matheus_scared', u: 0.62, hipX: 72, hipY: 168, dx: 0, dy: 4 } },
      poses: { throw: { key: 'matheus_throw', bh: 85 }, toilet: { key: 'matheus_toilet', bh: 123 } },
    },
    ana: {
      s: 0.3275, comp: true, legAmp: 0.9,
      legs: { key: 'ana_yawn_small', src: [24, 62, 36, 22], sc: 1.5, pivY: 2 },
      base: { parts: [['ana_head', 'head'], ['ana_torso', 'torso']], img: 'ana_idle', hipX: 168, hipY: 352 },
      uppers: { yawn: { key: 'ana_yawn', u: 0.64, hipX: 100, hipY: 166, dx: -4, dy: 2 } },
      poses: { yawnsmall: { key: 'ana_yawn_small', bh: 84 }, scream: { key: 'ana_scream', bh: 132 } },
      // cabecas alternativas (recortes das poses originais) trocadas SO no lugar da cabeca do rig, na mesma escala/ancora:
      // src = recorte [x,y,w,h]; k = escala relativa a ana_head; (ex,ey) = brinco na imagem alt; (tx,ty) = brinco em ana_head
      headAlt: {
        yawn: { key: 'ana_yawn', src: [2, 0, 176, 120], k: 1.67, ex: 78, ey: 109, tx: 107, ty: 236 },
        scream: { key: 'ana_scream', src: [0, 0, 103, 66], k: 3.0, ex: 33, ey: 45, tx: 107, ty: 252 },
      },
    },
    sheila: {
      s: 0.5731, comp: true, legAmp: 0.9,
      legs: { key: 'sheila_spray', src: [22, 65, 40, 22], sc: 1.62, pivY: 2 },
      base: { key: 'sheila_clipboard', u: 0.5731, hipX: 92, hipY: 164 },
      uppers: {
        sign: { key: 'sheila_idle', u: 0.30, hipX: 170, hipY: 396, dx: 0, dy: 0 },
        heart: { key: 'sheila_hearteyes', u: 0.5568, hipX: 66, hipY: 176, dx: 0, dy: 0 },
      },
      poses: { spray: { key: 'sheila_spray', bh: 87 }, signsmall: { key: 'sheila_sign_small', bh: 104 } },
    },
  };
  R.CFG = CFG;

  /* ---------------------------------------------------------------- construcao do corpo (cache) */
  const bodies = {};
  const IMG = k => G.Sprites && G.Sprites.imgs[k];
  const MAN = k => G.SPRITE_MANIFEST[k];

  /** corpo preferido: <id>_full (com pernas originais desenhadas) se existir no manifest; senao composto */
  function info(id) {
    const c = CFG[id], f = MAN(id + '_full');
    if (f && f.parts) return { comp: false, man: f, s: R.H / f.h * (c.fullMul || 1), full: true };
    if (c.comp) return { comp: true, man: MAN(id + '_idle'), s: c.s };
    return { comp: false, man: MAN(id + '_idle'), s: c.s };
  }
  R.info = info;
  function layerFromPart(part, s, role, z) {
    return { key: part.key, src: null, x: part.ax * s, y: part.ay * s, w: part.w * s, h: part.h * s, role, z, px: part.pivotX * s, py: part.pivotY * s };
  }
  /** camadas "upper" a partir de uma imagem unica, posicionadas de modo que (hipX,hipY) do sprite caia em (hx,hy) do mundo */
  function upperSingle(spec, hx, hy) {
    const m = MAN(spec.key), u = spec.u, w = m.w * u, h = m.h * u;
    return [{ key: spec.key, src: null, x: hx - spec.hipX * u + (spec.dx || 0), y: hy - spec.hipY * u + (spec.dy || 0), w, h, role: 'torso', z: 1, px: spec.hipX * u, py: spec.hipY * u }];
  }
  function buildLegs(id, c) {
    if (c.legs) { // composta: recorte de pose pequena
      const L = c.legs, sc = L.sc, w = L.src[2] * sc, h = L.src[3] * sc;
      return { key: L.key, src: L.src, x: -w / 2, y: -h, w, h, role: 'legs', z: 0, px: w / 2, py: L.pivY * sc, legs: true, shoeW: w };
    }
    const inf = info(id), P = inf.man.parts, s = inf.s;
    if (P.legs) { const l = layerFromPart(P.legs, s, 'legs', P.legs.z != null ? P.legs.z : c.legZ); l.legs = true; l.py = Math.min(l.py, l.h * 0.12); return l; }
    // pernas separadas (leg_l / leg_r)
    const ls = [];
    for (const k of Object.keys(P)) if (/^leg/i.test(k)) { const l = layerFromPart(P[k], s, /l$/i.test(k) ? 'legL' : 'legR', P[k].z || 0); l.legs = true; ls.push(l); }
    return ls;
  }
  function buildBody(id, upName) {
    const ck = id + '|' + (upName || ''), cached = bodies[ck]; if (cached) return cached;
    const c = CFG[id], inf = info(id), legs = buildLegs(id, c), layers = Array.isArray(legs) ? legs.slice() : [legs]; let hx, hy;
    if (inf.comp) { hx = 0; hy = legs.y + 4; }
    else { const tp = inf.man.parts.torso; hx = (tp.ax + tp.pivotX) * inf.s; hy = (tp.ay + tp.pivotY) * inf.s; }
    const up = upName && c.uppers && c.uppers[upName];
    if (up) { for (const l of upperSingle(up, hx, hy)) layers.push(l); }
    else if (inf.comp) {
      const b = c.base;
      if (b.parts) { // Ana: cabeca + torso originais
        const m = MAN(b.img), u = c.s;
        for (const [k, role] of b.parts) {
          const pk = MAN(id + '_idle').parts[role]; // x,y do manifest (canto no sprite completo)
          layers.push({ key: k, src: null, x: hx + (pk.x - b.hipX) * u, y: hy + (pk.y - b.hipY) * u, w: pk.w * u, h: pk.h * u, role, z: role === 'head' ? 3 : 1, px: pk.pivotX * u, py: pk.pivotY * u });
        }
        // pivo do torso = quadril
        for (const l of layers) if (l.role === 'torso') { l.px = hx - l.x; l.py = hy - l.y; }
      } else for (const l of upperSingle(b, hx, hy)) layers.push(l);
    } else {
      const P = inf.man.parts, s = inf.s;
      for (const role of ['wings', 'torso', 'head']) { const pt = P[role]; if (pt) layers.push(layerFromPart(pt, s, role, pt.z)); }
      // pivo de torso = quadril (world hx,hy)
      for (const l of layers) if (l.role === 'torso' || l.role === 'wings') { if (l.role === 'torso') { l.px = hx - l.x; l.py = hy - l.y; } }
    }
    layers.sort((a, b) => a.z - b.z);
    let top = 0; for (const l of layers) top = Math.min(top, l.y);
    const body = { layers, hx, hy, top, height: -top };
    return bodies[ck] = body;
  }
  R.bodyHeight = id => buildBody(id).height;

  /* ---------------------------------------------------------------- estado por personagem (molas, cross-fade) */
  function rstate(p, t) {
    let r = p._rig;
    if (!r) r = p._rig = { v: 'rig', prev: null, fade: 1, headS: A.mk(), wigS: A.mk(), wingS: A.mk(), lt: t, vzS: A.mk(), lx: 0, flap: 0, tint: null };
    return r;
  }

  /* ---------------------------------------------------------------- escolha de pose */
  function specialPose(id, p) {
    if (p.flags && p.flags.pose) return p.flags.pose;
    const st = p.stateT || 0; // previews (selecao): sequencia curta
    switch (id) {
      case 'pekinhas': return st > 0.25 ? 'img:fury' : 'rig';
      case 'lucas': return st > 0.2 ? 'img:fairy' : 'rig';
      case 'sheila': return st < 0.4 ? 'up:sign' : 'img:signsmall';
      case 'matheus': return st < 0.4 ? 'rig' : st < 0.9 ? 'img:toilet' : 'up:scared';
      case 'ana': return st < 0.35 ? 'rig' : 'img:scream';
    }
    return 'rig';
  }
  /** cabeca alternativa da Ana: bocejo no ataque; no especial inspira (yawn) e grita (scream) */
  function anaHead(p) {
    const f = p.flags && p.flags.head; if (f) return f;
    if (p.state === 'attack' && p.mv) return p.mv.t > p.mv.hit * 0.6 && !['jab1', 'jab2', 'kick', 'dash', 'air'].includes(p.mv.id) ? (p.mv.id.startsWith('charge') || p.mv.id === 'resolve' ? 'scream' : 'yawn') : null;
    if (p.state === 'attack') return (p.atkPh ? p.atkPh.p : 0) > 0.3 ? 'yawn' : null;
    if (p.state === 'special' && p.dummy) return (p.stateT || 0) < 0.35 ? null : 'scream';
    return null;
  }
  function decide(id, p) {
    const st = p.state, c = CFG[id];
    if (st === 'attack' && p.mv && id !== 'ana') {
      const m = p.mv, k = m.t / m.hit, post = k > 0.7 && m.t < m.dur * 0.8, i = m.id, thr = id === 'sheila' ? 'img:spray' : 'img:throw';
      if (i === 'dash') return id === 'pekinhas' ? 'img:fury' : id === 'lucas' ? 'img:fairy' : 'rig';
      if (i === 'air') return id === 'lucas' ? 'img:fairy' : 'rig';
      if (i === 'resolve') return post ? thr : (id === 'matheus' ? 'up:scared' : 'rig');
      if (i === 'jab1') return post && id !== 'sheila' ? thr : 'rig';
      if (i === 'jab2' || i === 'kick' || i === 'stomp' || i === 'aj2') return 'rig'; if (i === 'aj1') return post ? thr : 'rig'; if (i === 'spike') return id === 'lucas' ? 'img:fairy' : post ? thr : 'rig';
      return post ? thr : 'rig';
    }
    if (id === 'ana') return 'rig'; // Ana: corpo unico (mesma escala/pes); so a cabeca troca (headAlt)
    if (st === 'special') return specialPose(id, p);
    if (p.flags && p.flags.flying) return p.flags.pose || 'rig';
    if (st === 'attack') {
      const ph = p.atkPh ? p.atkPh.p : 0;
      if (id === 'ana') return ph > 0.3 ? 'up:yawn' : 'rig';
      if (ph > 0.58) return id === 'sheila' ? 'img:spray' : 'img:throw';
    }
    if (st === 'hurt' && id === 'matheus') return 'up:scared';
    return 'rig';
  }

  /* ---------------------------------------------------------------- movimento (parametros por frame) */
  const M = { ox: 0, oy: 0, rot: 0, sx: 1, sy: 1, tRot: 0, tSY: 1, tOX: 0, hRot: 0, hDY: 0, legA: 0, legPh: 0, spread: 0, lift: 0, wingA: 0, wingFlap: 0, rollA: 0, alpha: 1, hSX: 1, hSY: 1, kick: 0, kickA: 1.5 };
  function lean(p) { // inclinacao no golpe: antecipa para tras -> impacto (75%) para frente -> assenta
    if (p < 0.6) return -0.15 * Math.sin(p / 0.6 * Math.PI / 2);
    if (p < 0.75) return -0.15 + 0.4 * smooth((p - 0.6) / 0.15);
    const q = (p - 0.75) / 0.25; return 0.25 * (1 - smooth(q)) * (1 + 0.15 * Math.cos(q * 6)) ;
  }
  function lunge(p) { if (p < 0.5) return -4 * p / 0.5; if (p < 0.75) return -4 + 20 * smooth((p - 0.5) / 0.25); return 16 * (1 - smooth((p - 0.75) / 0.25)); }

  function motion(id, p, t, r, dt) {
    const c = CFG[id], st = p.state, wt = (p.walkT || 0) * 2, M2 = M;
    M2.ox = M2.oy = M2.rot = M2.tRot = M2.tOX = M2.hRot = M2.hDY = M2.legA = M2.spread = M2.lift = M2.wingA = M2.wingFlap = M2.rollA = M2.kick = 0; M2.kickA = 1.5;
    M2.sx = M2.sy = M2.tSY = M2.hSX = M2.hSY = 1; M2.alpha = 1; M2.legPh = wt;
    const idPh = id.length * 1.7, br = Math.sin(t * 2.6 + idPh);
    const air = p.z > 3 || st === 'jump' || st === 'fall';
    const comp = info(id).comp ? 1 : 0;
    let tRot = 0;
    // respirar (idle) – torso sobe/desce 1-2% e cabeca atrasa
    M2.tSY = 1 + 0.016 * br; M2.oy = br * 0.7; M2.hDY = Math.sin(t * 2.6 + idPh - 0.7) * 1.4;
    if (st === 'walk' || st === 'run') {
      const run = st === 'run', k = 0.5 + 0.5 * (p.moveMag || 0);
      M2.legA = (run ? 0.26 : 0.17) * k * c.legAmp; M2.oy = -Math.abs(Math.sin(wt)) * (run ? 6.5 : 3.6);
      tRot = (run ? 0.12 : 0.04) + Math.sin(wt) * 0.022; M2.tOX = (run ? 6 : 2); M2.tSY = 1 + Math.abs(Math.sin(wt)) * 0.02;
      M2.hDY = -Math.abs(Math.cos(wt)) * 2;
    }
    if (air) {
      const vz = p.vz || 0; M2.sy *= 1 + U.clamp(vz, -700, 700) / 5200; M2.sx *= 1 / (1 + U.clamp(vz, -700, 700) / 5200);
      M2.spread = 0.12 + Math.min(0.2, Math.abs(vz) / 2600); M2.lift = 0.1; tRot = vz > 0 ? -0.07 : 0.06; M2.legA = 0; M2.oy = 0;
    }
    if (st === 'attack' && p.mv) {
      // golpes: preparacao curtissima, impacto seco, e o corpo assenta depois
      const m = p.mv, a = Math.min(1, m.t / m.hit), post = m.t >= m.hit, r = post ? U.clamp((m.t - m.hit) / Math.max(0.05, Math.min(m.dur, 0.6) - m.hit), 0, 1) : 0, s = post ? Math.pow(1 - r, 1.6) : 0, hold = post ? 1 - Math.pow(r, 3) : a * a * 0.2, an = post ? 0 : Math.sin(a * Math.PI / 2);
      M2.legA = 0; M2.spread = 0.12; M2.oy = 0;
      switch (m.id) {
        case 'jab1': tRot = -0.2 * an + 0.3 * s; M2.tOX = -6 * an + 15 * s; M2.ox = 9 * s; M2.sx *= 1 + 0.13 * s; M2.sy *= 1 - 0.07 * s; M2.spread = 0.2 * hold; break;
        case 'jab2': tRot = -0.3 * an + 0.46 * s; M2.tOX = -8 * an + 20 * s; M2.ox = 12 * s; M2.hRot = 0.34 * s; M2.sx *= 1 + 0.12 * s; M2.sy *= 1 - 0.08 * s; M2.spread = 0.24 * hold; break;
        case 'kick': tRot = 0.2 * an - 0.42 * hold; M2.ox = 10 * s; M2.oy = -4 * s; M2.sy *= 1 - 0.12 * an + 0.1 * s; M2.sx *= 1 + 0.08 * an; M2.kick = hold; M2.kickA = 1.75; M2.hRot = -0.12 * hold; break;
        case 'fin': case 'charge1': case 'charge2': { const b = m.id === 'fin' ? 1 : 1.35; if (!post) M2.sx *= Math.cos(a * Math.PI * 2) || 0.05; else M2.sx *= 1 + 0.2 * s * b; M2.sy *= post ? 1 - 0.13 * s : 1 + 0.06 * an; tRot = -0.12 * an + 0.46 * s * b; M2.tOX = 18 * s * b; M2.ox = 14 * s; M2.oy = -10 * an; M2.spread = 0.32 * hold; break; }
        case 'shot': tRot = -0.22 * an + 0.22 * s; M2.tOX = -6 * an + 10 * s; M2.sx *= 1 + 0.08 * s; break;
        case 'shotfin': tRot = -0.3 * an + 0.34 * s; M2.tOX = 14 * s; M2.oy = -8 * an; M2.sx *= 1 + 0.12 * s; break;
        case 'aj1': tRot = -0.25 * an + 0.34 * s; M2.tOX = 16 * s; M2.spread = 0.34; M2.sx *= 1 + 0.14 * s; break;
        case 'aj2': M2.rot = -0.2 * hold; M2.kick = hold; M2.kickA = 1.6; tRot = -0.2 * hold; break;
        case 'spike': M2.rot = post ? 0.5 * s : -0.55 * an; tRot = post ? 0.4 * s : -0.3 * an; M2.sy *= post ? 1 - 0.1 * s : 1.1; M2.spread = 0.4; break;
        case 'stomp': M2.oy = post ? 0 : -26 * Math.sin(a * Math.PI * 0.8); M2.kick = post ? 0.5 * hold : 0.8 * an; M2.kickA = post ? 0.35 : 1.1; tRot = post ? 0.2 * s : -0.12 * an; M2.sy *= post ? 1 - 0.12 * s : 1; break;
        case 'throwIt': tRot = post ? 0.5 * s : -0.3 * an; M2.tOX = 16 * s; M2.sx *= 1 + 0.14 * s; break;
        case 'dash': M2.rot = 0.42 * (1 - r * r); M2.oy = -20 * (1 - r * r) - 4; M2.kick = 1 - r * r; M2.kickA = 1.35; M2.sx *= 1 + 0.16 * s; M2.sy *= 1 - 0.1 * s; tRot = 0.1; break;
        case 'air': M2.rot = -0.42; M2.kick = 1; M2.kickA = 1.05; M2.sx *= 0.95; M2.sy *= 1.08; break;
        case 'resolve': tRot = post ? 0.6 * s : -0.35 * an; M2.ox = post ? 18 * s : -8 * an; M2.oy = post ? 0 : -22 * Math.sin(a * Math.PI); M2.sx *= 1 + 0.2 * s; M2.sy *= post ? 1 - 0.15 * s : 1 + 0.12 * Math.sin(a * Math.PI); break;
      }
    } else if (st === 'carry') {
      if (p.moveMag > 0.1) { M2.legA = 0.2 * c.legAmp; M2.oy = -Math.abs(Math.sin(wt)) * 3; } tRot = -0.05; M2.sy *= 0.97;
    } else if (st === 'charge') {
      const q = Math.min(1, p.chargeT || 0); tRot = -0.2 * q; M2.sy *= 0.93; M2.sx *= 1.05; M2.ox += Math.sin(t * 70) * 1.8 * q; M2.spread = 0.2; if (p.moveMag > 0.1) M2.legA = 0.12;
    } else if (st === 'attack') {
      const ph = p.atkPh || { p: 0 }, fin = p.comboStep === 2 ? 1.35 : 1, q = ph.p;
      tRot = lean(q) * fin * (1 + comp * 0.3); M2.tOX = lunge(q) * fin; M2.ox = lunge(q) * 0.35 * fin;
      const pk = U.peak75(q); M2.sx *= 1 + 0.07 * pk * fin; M2.sy /= 1 + 0.07 * pk * fin; if (q < 0.6) { M2.oy += 2.2 * (q / 0.6); M2.sy *= 1 - 0.03 * q; }
      M2.spread = 0.1 + 0.05 * pk; M2.legA = 0; M2.legPh = 0;
    }
    if (st === 'hurt') {
      const k = U.peak75(Math.min(1, (p.stateT || 0) / 0.38)); tRot = -0.3 * k; M2.ox = -9 * k; M2.oy = -3 * k; M2.legA = 0; M2.hRot = -0.12 * k; M2.sx *= 1 + 0.05 * k; M2.sy /= 1 + 0.05 * k;
    }
    if (st === 'victory') {
      const j = Math.abs(Math.sin(t * 7)); M2.oy = -j * 18; tRot = Math.sin(t * 3.5) * 0.06; M2.hRot = Math.sin(t * 3.5 + 1) * 0.16;
      if (j < 0.12) { M2.sy *= 0.93; M2.sx *= 1.06; } else { M2.sy *= 1.04; M2.sx *= 0.97; }
      M2.spread = 0.08 * j;
    }
    if (st === 'defeat') { const q = Math.min(1, (p.stateT || 0) * 3.2); M2.rot = -1.5 * U.easeOutBack(q); M2.oy = 0; tRot = 0.1; M2.legA = 0; }
    if (st === 'down') { M2.rot = -1.5; M2.oy = -16; }
    if (st === 'getup') { const q = Math.min(1, (p.stateT || 0) / 0.22); M2.rot = -1.5 * (1 - q * q); M2.oy = -16 * (1 - q); M2.sy *= 1 + 0.1 * Math.sin(q * 3.14); }
    if (st === 'hurt' && p.ko) M2.rot = -Math.min(1.5, (p.stateT || 0) * 5);
    if (st === 'dodge') { const q = Math.min(1, (p.stateT || 0) / 0.32); M2.rollA = (id === 'x' ? 0 : 1) * q * TAU * -1; M2.sx *= 0.86; M2.sy *= 0.86; M2.oy = 0; }
    if (st === 'special' && p.flags && p.flags.charging) { M2.ox += Math.sin(t * 64) * 1.6; M2.sy *= 1 + Math.sin(t * 30) * 0.015; }
    if (p.flags && p.flags.inhale) { const k = p.flags.inhale; M2.sx *= 1 + 0.1 * k; M2.sy *= 1 + 0.06 * k; tRot -= 0.12 * k; }
    // follow-through: cabeca (e peruca / asas) por molas
    r.tRotS = tRot; M2.tRot = tRot;
    const hx = p.hair ? p.hair.x : 0, hy = p.hair2 ? p.hair2.x : 0;
    A.spring(r.headS, tRot + hx * 0.0035, 170, 9.5, dt);
    A.spring(r.wigS, hy * 0.004 + (st === 'walk' || st === 'run' ? Math.abs(Math.sin(wt)) * 0.03 : 0) + (st === 'attack' ? -tRot * 0.3 : 0), 190, 7, dt);
    M2.hRot += (r.headS.x - tRot) * 1.35;
    if (c.wig) { M2.hSX = 1 + r.wigS.x * 1.6; M2.hSY = 1 - r.wigS.x * 1.6; M2.hRot += Math.sin(t * 3.1) * 0.012; }
    if (c.wings) {
      const flying = (p.flags && p.flying) || air;
      A.spring(r.wingS, -(p.vz || 0) * 0.0005 + hx * 0.002, 150, 8, dt);
      const rate = air ? 15 : st === 'walk' || st === 'run' ? 7 : 2.4, amp = air ? 0.12 : st === 'walk' || st === 'run' ? 0.05 : 0.025;
      M2.wingA = r.wingS.x + Math.sin(t * rate) * amp; M2.wingFlap = 1 + Math.sin(t * rate + 0.5) * amp * 1.6;
    }
    return M2;
  }

  /* ---------------------------------------------------------------- desenho de camadas */
  function img(ctx, l, key) {
    const im = IMG(l.key); if (!im) return;
    if (l.src) ctx.drawImage(im, l.src[0], l.src[1], l.src[2], l.src[3], l.x, l.y, l.w, l.h);
    else ctx.drawImage(im, l.x, l.y, l.w, l.h);
  }
  function flashLayer(ctx, l, a) {
    if (a <= 0 || !IMG(l.key)) return; const sil = G.Sprites.silhouette(l.key); ctx.save(); ctx.globalAlpha *= Math.min(1, a);
    if (l.src) ctx.drawImage(sil, l.src[0], l.src[1], l.src[2], l.src[3], l.x, l.y, l.w, l.h); else ctx.drawImage(sil, l.x, l.y, l.w, l.h); ctx.restore();
  }
  function tinted(key, color) {
    G.Rig._tc = G.Rig._tc || {}; const ck = key + color; if (G.Rig._tc[ck]) return G.Rig._tc[ck];
    const im = IMG(key), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return G.Rig._tc[ck] = c;
  }
  R.tinted = tinted;

  /** Ana com cabeca alternativa: o torso perde a corneta (esta no recorte da cabeca) e o fio solto do topo */
  function id_ana_torso(l, m) { return m.headAlt && l.role === 'torso' && l.key === 'ana_torso_full'; }
  function drawBody(ctx, body, m, p, c, flash, tintKey) {
    const hx = body.hx, hy = body.hy;
    for (const l of body.layers) {
      ctx.save();
      if (l.role === 'legL' || l.role === 'legR') {
        const sg = l.role === 'legL' ? -1 : 1, a = Math.sin(m.legPh) * m.legA, b = Math.cos(m.legPh), px = l.x + l.px, py = l.y + l.py;
        ctx.translate(px, py); const kk = sg > 0 ? m.kick : 0; ctx.rotate(-sg * a + sg * m.spread * 0.9 - kk * m.kickA); ctx.scale(1, kk ? 1 + 0.75 * kk : 1 - (m.legA > 0 ? Math.max(0, sg * b) * m.legA * 0.55 : m.lift * 0.5)); ctx.translate(-px, -py);
        img(ctx, l); if (flash) flashLayer(ctx, l, flash); ctx.restore(); continue;
      }
      if (l.role === 'legs') {
        // pernas em duas metades que giram em oposicao em torno do quadril (ciclo de caminhada sem "patinar")
        const pxw = l.x + l.px, pyw = l.y + l.py, a = Math.sin(m.legPh) * m.legA, b = Math.cos(m.legPh);
        for (let h = 0; h < 2; h++) {
          const sgn = h ? 1 : -1; ctx.save(); ctx.translate(pxw, pyw);
          const kk = h ? m.kick : 0, rot = -sgn * a * 1.0 + sgn * m.spread * 0.9 - kk * m.kickA; ctx.rotate(rot);
          const liftK = kk ? -0.75 * kk : m.legA > 0 ? Math.max(0, (h ? -b : b)) * m.legA * 0.55 : m.lift * 0.5;
          ctx.scale(1, 1 - liftK); ctx.translate(-pxw, -pyw);
          // metade com 2px de sobreposicao, dividida no eixo do quadril
          ctx.beginPath(); if (h) ctx.rect(pxw - 1, l.y - 4, l.w + 8, l.h + 8); else ctx.rect(l.x - 4, l.y - 4, pxw - l.x + 5, l.h + 8); ctx.clip();
          img(ctx, l); if (flash) flashLayer(ctx, l, flash);
          ctx.restore();
        }
        ctx.restore(); continue;
      }
      // torso, asas, cabeca: transformacao do torso em torno do quadril
      ctx.translate(m.tOX, 0); ctx.translate(hx, hy); ctx.rotate(m.tRot); ctx.scale(1, m.tSY); ctx.translate(-hx, -hy);
      if (l.role === 'wings') { const wx = l.x + l.px, wy = l.y + l.py; ctx.translate(wx, wy); ctx.rotate(m.wingA); ctx.scale(m.wingFlap, 1 + (m.wingFlap - 1) * 0.4); ctx.translate(-wx, -wy); }
      if (l.role === 'head') { const wx = l.x + l.px, wy = l.y + l.py; ctx.translate(wx, wy + m.hDY); ctx.rotate(m.hRot + (m.headAlt === 'yawn' ? -0.1 : 0)); ctx.scale(m.hSX, m.hSY); ctx.translate(-wx, -wy); }
      const alt = l.role === 'head' && m.headAlt && c.headAlt && c.headAlt[m.headAlt];
      if (alt && IMG(alt.key)) { const sh = l.w / MAN(l.key).w, k = sh * alt.k; ctx.drawImage(IMG(alt.key), alt.src[0], alt.src[1], alt.src[2], alt.src[3], l.x + alt.tx * sh - alt.ex * k, l.y + alt.ty * sh - alt.ey * k, alt.src[2] * k, alt.src[3] * k); ctx.restore(); continue; }
      if (id_ana_torso(l, m)) { const q = l.w / 351; ctx.beginPath(); ctx.rect(l.x - 50, l.y - 50, l.w + 100, l.h + 100); ctx.rect(l.x + 238 * q, l.y + 140 * q, 130 * q, 74 * q); ctx.rect(l.x, l.y, l.w, 95 * q); ctx.rect(l.x, l.y + 95 * q, 238 * q, 168 * q); ctx.clip('evenodd'); }
      img(ctx, l); if (flash) flashLayer(ctx, l, flash);
      if (tintKey && (l.role === 'head' || l.role === 'torso') && IMG(l.key)) { ctx.globalAlpha *= tintKey.a; const tc = tinted(l.key, tintKey.c); ctx.drawImage(tc, l.x, l.y, l.w, l.h); }
      ctx.restore();
    }
  }

  function drawPoseImg(ctx, id, name, m, p, t, r, flash) {
    const c = CFG[id], d = c.poses[name]; if (!d || !IMG(d.key)) return;
    const f = MAN(d.key), sc = R.H / d.bh * (d.mul || 1), w = f.w * sc, h = f.h * sc, ax = f.anchorX * sc, ay = f.anchorY * sc;
    ctx.save();
    // pose pequena: leve inclinacao/lunge herdados do rig
    ctx.translate(m.ox + m.tOX * 0.8, m.oy); ctx.rotate(m.tRot * 0.5);
    if (name === 'fairy') ctx.translate(0, Math.sin(t * 6) * 3);
    if (name === 'fury') ctx.translate(Math.sin(t * 70) * 1.4, 0);
    if (d.wings) { // asas do Lucas (originais) batendo atras da pose de fada
      const wp = CFG.lucas, wl = buildBody('lucas').layers.find(l => l.role === 'wings'), fl = Math.sin(t * 16), ws = d.wings.s * (wl ? 1 : 1);
      if (wl && IMG(wl.key)) {
        const ww = MAN('lucas_wings'), s2 = d.wings.s * 0.55, cx = d.wings.x, cy = d.wings.y; ctx.save(); ctx.translate(cx, cy);
        ctx.translate(ax * 0 + 0, 0); ctx.scale(1 + fl * 0.12, 1 + fl * 0.04); ctx.rotate(fl * 0.05);
        ctx.drawImage(IMG('lucas_wings'), -ww.w * s2 / 2 + 2, -ww.h * s2 * 0.7, ww.w * s2, ww.h * s2); ctx.restore();
      }
    }
    ctx.translate(-ax + 0, 0);
    // desenha a partir do pe (ancora em y=0)
    ctx.translate(0, 0); ctx.drawImage(IMG(d.key), 0, -ay, w, h);
    if (flash) { ctx.save(); ctx.globalAlpha *= Math.min(1, flash); ctx.drawImage(G.Sprites.silhouette(d.key), 0, -ay, w, h); ctx.restore(); }
    ctx.restore();
  }

  function drawVariant(ctx, id, v, m, p, t, r, flash) {
    const c = CFG[id];
    ctx.save();
    ctx.translate(m.ox, m.oy);
    if (m.rollA) { ctx.translate(0, -60); ctx.rotate(m.rollA); ctx.translate(0, 60); }
    if (m.rot) ctx.rotate(m.rot);
    ctx.scale(m.sx, m.sy);
    if (v.startsWith('img:')) { ctx.restore(); ctx.save(); ctx.translate(0, 0); ctx.scale(m.sx, m.sy); drawPoseImg(ctx, id, v.slice(4), m, p, t, r, flash); ctx.restore(); return; }
    const up = v.startsWith('up:') ? v.slice(3) : null;
    const body = buildBody(id, up);
    const tk = p.flags && p.flags.tint && id === 'matheus' ? { c: p.flags.tint, a: p.flags.tintA != null ? p.flags.tintA : 0.5 } : null;
    drawBody(ctx, body, m, p, c, flash, tk);
    ctx.restore();
  }

  /* ---------------------------------------------------------------- API */
  R.draw = function (ctx, id, p, t) {
    const S = G.Sprites; if (!S || !S.ready || !CFG[id]) return false;
    const r = rstate(p, t), dt = Math.min(0.05, Math.max(0, t - r.lt)); r.lt = t;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const m = motion(id, p, t, r, dt);
    if (G.Puppet && G.Puppet.has(id)) { // Sheila e Ana: boneco articulado
      ctx.save(); ctx.translate(m.ox, m.oy * 0.4); if (m.rollA) { ctx.translate(0, -56); ctx.rotate(m.rollA); ctx.translate(0, 56); } if (m.rot) ctx.rotate(m.rot); ctx.scale(m.sx, m.sy); G.Puppet.draw(ctx, id, p, t, dt, m); ctx.restore(); return true;
    }
    m.headAlt = id === 'ana' ? anaHead(p) : null;
    const want = decide(id, p);
    if (want !== r.v) { r.prev = r.v; r.v = want; r.fade = 0; }
    if (r.fade < 1) r.fade = Math.min(1, r.fade + dt / (p.state === 'attack' ? 0.03 : 0.064));   // ~4 frames
    const flash = (p.state === 'hurt' && (p.stateT || 0) < 0.1) ? 0.9 : 0;
    ctx.save(); ctx.globalAlpha *= m.alpha;
    if (r.fade < 1 && r.prev) { drawVariant(ctx, id, r.prev, m, p, t, r, flash); ctx.globalAlpha *= U.easeInOut ? U.easeInOut(r.fade) : r.fade; }
    drawVariant(ctx, id, r.v, m, p, t, r, flash);
    if (p.state === 'attack' && p.mv) drawGag(ctx, id, p.mv, t);
    ctx.restore();
    return true;
  };

  /** objeto comico que estica no golpe (cada heroi tem o seu). ext 0..1 */
  function drawGag(ctx, id, mv, t) {
    const D = G.D, i = mv.id; if (i !== 'jab1' && i !== 'jab2') return; const a = mv.t / mv.hit, r = U.clamp((mv.t - mv.hit) / (mv.dur - mv.hit), 0, 1), ext = a < 1 ? smooth(Math.max(0, a * 2 - 1)) : r < 0.3 ? 1 : 1 - smooth((r - 0.3) / 0.7); if (ext <= 0.03) return;
    ctx.save(); ctx.translate(12 * ext, 0);
    if (id === 'pekinhas' && i === 'jab2') { // luva de boxe na mola
      const L = 26 + 78 * ext, y = -66; ctx.strokeStyle = D.INK; ctx.lineWidth = 8; ctx.lineJoin = 'round'; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(10, y); for (let j = 1; j < 9; j++) ctx.lineTo(10 + (L - 14) * j / 9, y + (j % 2 ? -9 : 9)); ctx.lineTo(L, y); ctx.stroke(); ctx.strokeStyle = '#c9d4e8'; ctx.lineWidth = 4; }
      D.outlinedRoundRect(ctx, L - 6, y - 12, 12, 24, 4, '#fff', 3.5); D.outlinedEllipse(ctx, L + 20, y, 20, 18, '#ff334b', 4); D.outlinedEllipse(ctx, L + 14, y - 12, 10, 7, '#ff5964', 3, -0.3); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(L + 25, y - 8, 6, 3, 0.4, 0, 7); ctx.fill();
    } else if (id === 'lucas' && i === 'jab2') { // varinha
      const g = U.lerp(-1.5, 0.15, a < 1 ? a * a : 1); ctx.save(); ctx.translate(22, -84); ctx.rotate(g); D.limb(ctx, 0, 0, 62, 0, 5, '#fff', 3); D.outlinedStar(ctx, 72, 0, 19, 9, 5, '#ffd400', 3.5, t * 6); ctx.restore(); if (!mv.sp) { mv.sp = 1; } 
    } else if (id === 'matheus' && i === 'jab2') { D.outlinedStar(ctx, 52, -112, 20 * ext, 9 * ext, 6, '#fff', 3, t * 5); }
    ctx.restore();
  }

  /* retrato: recorte quadrado do rosto da cabeca original */
  const PORT = {
    pekinhas: { key: 'pekinhas_head', cx: 156, cy: 100, span: 205 },
    lucas: { key: 'lucas_head', cx: 86, cy: 125, span: 200 },
    sheila: { key: 'sheila_h', cx: 100, cy: 112, span: 200 },
    matheus: { key: 'matheus_head', cx: 76, cy: 86, span: 156 },
    ana: { key: 'ana_h', cx: 158, cy: 190, span: 260 },
  };
  R.portrait = function (ctx, id, x, y, size, t) {
    const d = PORT[id], im = d && IMG(d.key); if (!im) return false;
    t = t || 0; const bob = Math.sin(t * 3 + id.length) * 0.012;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.translate(x, y); ctx.rotate(Math.sin(t * 2.2 + id.length) * 0.03);
    const s = size / d.span * (1 + bob); ctx.drawImage(im, -d.cx * s, -d.cy * s, im.naturalWidth * s, im.naturalHeight * s); ctx.restore(); return true;
  };
})();
