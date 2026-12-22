/* G.HUD: barra de vida, NPS, combo, chefe, avisos e dialogos (DOM: nitido em qualquer tela). */
(function () {
  const G = window.G = window.G || {}; const $ = id => document.getElementById(id), U = G.U, c = {};
  const set = (k, v, f) => { if (c[k] !== v) { c[k] = v; f(v); } };
  const re = (el, cl) => { el.classList.remove(cl); void el.offsetWidth; el.classList.add(cl); };
  const H = G.HUD = {
    ghost: 1, bg: 1, sc: 0, bt: 0, typeI: null,
    reset(s) {
      for (const k in c) delete c[k]; this.ghost = 1; this.bg = 1; this.sc = s.score; $('hName').textContent = s.player.char.name.toUpperCase(); const cv = $('hFace'), x = cv.getContext('2d'); x.clearRect(0, 0, 96, 96); x.fillStyle = s.player.char.color; x.fillRect(0, 0, 96, 96); s.player.char.drawPortrait(x, 48, 50, 104, 0); this.wave(s); this.mate(G.Save.mate(s.player.char.id)); $('bossBar').hidden = true; clearTimeout(this.bt); $('banner').className = ''; this.toast(null);
    },
    mission(q) { const e = $('mission'); e.hidden = !q; if (!q) return; e.classList.toggle('ok', !!q.ok); $('misT').textContent = q.ok ? 'Desafio cumprido!' : q.t; $('misN').textContent = q.ok ? '' : Math.min(q.c, q.n) + '/' + q.n; if (q.c) re(e, 'pop'); },
    mate(id) { const x = $('mateFace').getContext('2d'); x.clearRect(0, 0, 96, 96); x.fillStyle = G.Characters[id].color; x.fillRect(0, 0, 96, 96); G.Characters[id].drawPortrait(x, 48, 50, 100, 0); },
    wave(s) { $('hStage').textContent = s.endless ? 'PLANTÃO · ONDA ' + Math.max(1, s.waveN) : 'FASE ' + s.level.id + ' · ' + (s.waveIdx < s.waves.length ? 'ONDA ' + (s.waveIdx + 1) + '/' + s.waves.length : 'CHEFE'); },
    hurt() { re($('hud'), 'hurt'); }, rankPop() { re($('rank'), 'pop'); }, comboPop() { re($('combo'), 'pop'); },
    update() {
      const s = G.Engine.scene; if (!s || !s.player) return; const p = s.player, f = Math.max(0, p.hp / p.maxHp); this.ghost = Math.max(f, this.ghost - 0.006);
      set('hp', Math.round(f * 200), v => { $('hpF').style.width = v / 2 + '%'; $('hpF').classList.toggle('low', v < 60); $('hpN').textContent = Math.ceil(p.hp); $('app').classList.toggle('danger', v < 50 && v > 0); }); set('gh', Math.round(this.ghost * 200), v => $('hpG').style.width = v / 2 + '%');
      set('sp', Math.round(p.energy), v => { $('spF').style.width = v + '%'; $('spF').classList.toggle('ready', v >= 100); });
      this.sc += (s.score - this.sc) * 0.2; set('sc', Math.abs(s.score - this.sc) < 1 ? s.score : Math.round(this.sc), v => $('hScore').textContent = v.toLocaleString('pt-BR'));
      const cb = G.Combat.combo; set('cb', cb.count, v => { $('combo').hidden = v < 2; $('comboN').textContent = v; }); if (cb.count > 1) set('ct', Math.round(cb.timer / 2.4 * 40), v => $('comboT').style.width = v * 2.5 + '%');
      const mk = Math.round(100 - Math.max(0, p.mateCd) / (p.mateMax || 18) * 100); set('mt', mk, v => { const b = $('b-mate'); b.style.setProperty('--e', v); b.classList.toggle('ready', v >= 100); });
      const st = G.Style; set('rk', st.rank, v => { $('rank').hidden = v < 1; $('rankN').textContent = st.RANKS[v][0]; $('rank').style.setProperty('--c', st.RANKS[v][1]); }); if (st.rank) set('rm', Math.round((st.m - st.rank * 20) * 5 / 4), v => $('rankT').style.width = Math.min(100, v * 4) + '%');
      const b = s.boss, on = !!(b && b.introT <= 0 && s.state !== 'done' && b.hp > 0); set('bo', on, v => { $('bossBar').hidden = !v; this.wave(s); });
      if (on) { const q = b.hp / b.maxHp; this.bg = Math.max(q, this.bg - 0.004); if (q > this.bg + 0.5) this.bg = q; set('bn', b.type.name, v => $('bossN').textContent = v); set('bh', Math.round(q * 300), v => $('bossF').style.width = v / 3 + '%'); set('bg', Math.round(this.bg * 300), v => $('bossG').style.width = v / 3 + '%'); set('bp', b.dizzy > 0 ? -1 : Math.round(b.posture / b.postureMax * 100), v => { $('postF').style.width = (v < 0 ? 100 : v) + '%'; $('bossBar').classList.toggle('dizzy', v < 0); }); } else this.bg = 1;
    },
    banner(t, sub, dur, color, boss) { const b = $('banner'); $('banT').textContent = t; $('banS').textContent = sub || ''; b.style.setProperty('--c', color); b.className = ''; void b.offsetWidth; b.className = 'on' + (boss ? ' boss' : ''); clearTimeout(this.bt); this.bt = setTimeout(() => b.className = 'on out', dur * 1000); },
    toast(t, ok) { const e = $('toast'); if (this._t === t) return; this._t = t; if (t) { e.textContent = t; e.className = 'on' + (ok ? ' ok' : ''); } else e.className = ''; },
    dialog(l, i, n) {
      const d = $('dialog'); clearInterval(this.typeI); this.typeI = null; if (!l) { d.hidden = true; return; } d.hidden = false; $('dWho').textContent = l.who; $('dN').textContent = (i + 1) + '/' + n; const tx = $('dText'), full = l.text; let k = 0; tx.textContent = ''; this.full = full;
      const cv = $('dFace'), x = cv.getContext('2d'); x.clearRect(0, 0, 120, 120); const id = G.CharOrder.find(q => G.Characters[q].name.toUpperCase() === l.who), bk = { 'AMIGOS DO WALTER': 'boss_walter', 'COLEGAS DO PCP': 'boss_pcp', 'COLEGAS DA EXPEDIÇÃO': 'boss_exped', COMERCIAL: 'boss_comercial', 'OS QUATRO JUNTOS': 'boss_walter', '???': 'villain_silhouette' }[l.who]; cv.hidden = !id && !bk;
      if (id) { x.fillStyle = G.Characters[id].color; x.fillRect(0, 0, 120, 120); G.Characters[id].drawPortrait(x, 60, 62, 126, 0); } else if (bk) { x.fillStyle = '#c81d25'; x.fillRect(0, 0, 120, 120); const im = G.Sprites.imgs[bk]; if (im) { const s = 128 / im.width; x.drawImage(im, -4, 4, im.width * s, im.height * s); } }
      this.typeI = setInterval(() => { k += 2; tx.textContent = full.slice(0, k); if (k >= full.length) { clearInterval(this.typeI); this.typeI = null; } }, 24);
    },
    typing() { if (!this.typeI) return false; clearInterval(this.typeI); this.typeI = null; $('dText').textContent = this.full; return true; },
  };
})();
