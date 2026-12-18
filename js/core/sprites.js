/* G.Sprites: carrega PNGs de G.SPRITE_MANIFEST (assets/sprites/manifest.js) e desenha com animacao procedural por cima.
 * Manifest: key -> {src,w,h,anchorX,anchorY(pes),parts?,faces?(1=olha p/ direita, -1=esquerda)}.
 * Convencao de chaves de personagens (tenta nesta ordem): <id>_<pose> | <id> | <id>_idle | char_<id>. Poses: idle, walk, attack, special, hurt, jump, victory, defeat.
 * Sem getImageData (file:// taint): flash branco via cache offscreen com source-in. */
(function () {
  const G = window.G = window.G || {};
  const S = G.Sprites = {
    imgs: {}, flash: {}, total: 0, done: 0, ready: false,
    manifest() { return G.SPRITE_MANIFEST || {}; },
    load(cb) {
      const m = this.manifest(), keys = Object.keys(m); this.total = keys.length + 1; this.done = 0;
      // capa do jogo (assets/ui/cover.jpg): G.Sprites.cover
      { const cv = new Image(), fc = ok => { if (ok) this.cover = cv; this.done++; if (this.done >= this.total) { this.ready = true; cb && cb(); } }; cv.onload = () => fc(true); cv.onerror = () => fc(false); cv.src = 'assets/ui/cover.jpg'; }
      keys.forEach(k => {
        const im = new Image(), fin = ok => { if (ok) this.imgs[k] = im; this.done++; if (this.done >= this.total) { this.ready = true; cb && cb(); } };
        im.onload = () => fin(true); im.onerror = () => fin(false); im.src = m[k].src;
      });
    },
    has(k) { return !!this.imgs[k]; },
    find(...keys) { for (const k of keys) if (k && this.imgs[k]) return k; return null; },
    info(k) { const m = this.manifest()[k], im = this.imgs[k]; return { w: m.w || im.naturalWidth, h: m.h || im.naturalHeight, ax: m.anchorX != null ? m.anchorX : (m.w || im.naturalWidth) / 2, ay: m.anchorY != null ? m.anchorY : (m.h || im.naturalHeight), faces: m.faces || 1 }; },
    silhouette(k) {
      let c = this.flash[k]; if (c) return c; const im = this.imgs[k]; c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return this.flash[k] = c;
    },
    /** draw(ctx,key,x,y,{height|scale, flipX, rotation, sx, sy, alpha, flash(0..1), srcRect:[sx,sy,sw,sh]}) — (x,y) = pes (ancora). Retorna false se faltar. */
    draw(ctx, key, x, y, o = {}) {
      const im = this.imgs[key]; if (!im) return false; const f = this.info(key);
      const sc = o.scale != null ? o.scale : (o.height ? o.height / f.h : 1), sx = (o.sx || 1) * sc * (o.flipX ? -1 : 1) * f.faces, sy = (o.sy || 1) * sc;
      ctx.save(); ctx.translate(x, y); if (o.rotation) ctx.rotate(o.rotation); ctx.scale(sx, sy); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      if (o.srcRect) { const r = o.srcRect; ctx.drawImage(im, r[0], r[1], r[2], r[3], -f.ax + r[0], -f.ay + r[1], r[2], r[3]); }
      else ctx.drawImage(im, -f.ax, -f.ay, f.w, f.h);
      if (o.flash > 0) { ctx.globalAlpha *= Math.min(1, o.flash); ctx.drawImage(this.silhouette(key), -f.ax, -f.ay, f.w, f.h); }
      ctx.restore(); return true;
    },
    /** retrato: parte de cima do sprite base (ou <id>_portrait) */
    portrait(ctx, id, x, y, size) {
      const k = this.find(id + '_portrait');
      if (k) { const f = this.info(k); ctx.save(); ctx.translate(x, y); const s = size / Math.max(f.w, f.h); ctx.scale(s, s); ctx.drawImage(this.imgs[k], -f.w / 2, -f.h / 2, f.w, f.h); ctx.restore(); return true; }
      const b = this.find(id, id + '_idle', 'char_' + id); if (!b) return false; const f = this.info(b), hh = f.h * 0.42, s = size / Math.max(hh, f.w * 0.8);
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.drawImage(this.imgs[b], f.w * 0.1, 0, f.w * 0.8, hh, -f.w * 0.4, -hh / 2, f.w * 0.8, hh); ctx.restore(); return true;
    },
  };
  /** Desenho de personagem por sprite com animacao procedural. Retorna false se nao ha sprite (usa fallback). */
  S.drawChar = function (ctx, id, p, t, height) {
    const st = p.state, poseMap = { attack: 'attack', special: 'special', hurt: 'hurt', jump: 'jump', fall: 'jump', victory: 'victory', defeat: 'defeat', walk: 'walk', run: 'walk', dodge: 'idle' };
    const key = S.find(id + '_' + (poseMap[st] || 'idle'), id, id + '_idle', 'char_' + id); if (!key) return false;
    const mv = st === 'walk' || st === 'run', wt = p.walkT || 0, ph = p.atkPh || {};
    let bob = st === 'idle' ? Math.sin(t * 3) * 1.5 : mv ? -Math.abs(Math.sin(wt * 2)) * 6 : 0, rot = 0, sx = 1, sy = 1, ox = 0;
    if (mv) { rot = Math.sin(wt * 2) * 0.05 + 0.04; sy += Math.abs(Math.sin(wt * 2)) * 0.03; }
    if (st === 'idle') { sy += Math.sin(t * 3) * 0.012; sx -= Math.sin(t * 3) * 0.008; }
    if (st === 'attack') { const e = G.U.ease75(ph.p || 0); rot = 0.12 * (e - (ph.rec || 0) * 0.5) - 0.06 * (1 - e); ox = 8 * G.U.peak75(ph.p || 0); }
    if (st === 'dodge') { rot = p.stateT * 16; sx = sy = 0.85; bob = -40; }
    if (st === 'hurt') rot = -0.2; if (st === 'defeat') rot = -1.45 * Math.min(1, p.stateT * 4);
    if (st === 'special') { const k = 1 + Math.sin(p.stateT * 40) * 0.03; sx = sy = k; }
    if (st === 'victory') bob = -Math.abs(Math.sin(t * 7)) * 12;
    rot += (p.hair ? p.hair.x : 0) * 0.002;
    const ym = key === id || true ? height : height;
    return S.draw(ctx, key, ox, bob, { height: ym, rotation: rot, sx, sy, flash: p.flash > 0 ? 1 : 0 });
  };
})();
