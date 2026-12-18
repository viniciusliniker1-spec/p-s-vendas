/* G.Touch: controles de toque. Joystick FLUTUANTE (aparece onde o polegar toca, 46% esquerdo da tela) + 4 botoes em arco + pausa.
 * Tudo via Pointer Events com identificadores (multi-toque seguro). Preenche G.Input.analog e G.Input.vset(acao). */
(function () {
  const G = window.G = window.G || {};
  const T = G.Touch = {
    visible: false, el: null, stickId: null, ox: 0, oy: 0, R: 60, DZ: 0.15,
    init() {
      this.el = document.getElementById('touch'); this.zone = document.getElementById('stickZone'); this.base = document.getElementById('stickBase');
      this.knob = document.getElementById('stickKnob'); this.rest = document.getElementById('stickRest'); this.sp = document.getElementById('tb-special');
      const z = this.zone;
      z.addEventListener('pointerdown', e => {
        if (this.stickId !== null) return; this.stickId = e.pointerId; try { z.setPointerCapture(e.pointerId); } catch (x) { }
        this.ox = e.clientX; this.oy = e.clientY; this.base.style.left = this.ox + 'px'; this.base.style.top = this.oy + 'px';
        this.base.classList.remove('hidden'); this.rest.style.opacity = 0; this.R = this.base.offsetWidth * 0.5 || 60; this.move(e); e.preventDefault();
      });
      z.addEventListener('pointermove', e => { if (e.pointerId === this.stickId) { this.move(e); e.preventDefault(); } });
      const end = e => { if (e.pointerId !== this.stickId) return; this.stickId = null; G.Input.analog.x = G.Input.analog.y = 0; this.base.classList.add('hidden'); this.rest.style.opacity = 1; this.knob.style.transform = ''; };
      z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
      document.querySelectorAll('#touch [data-act]').forEach(b => {
        const act = b.dataset.act, on = e => { G.Audio.unlock(); G.Input.vset(act, true); b.classList.add('on'); this.buzz(act === 'special' ? 30 : 10); try { b.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); };
        const off = e => { G.Input.held[act] = false; b.classList.remove('on'); };
        b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      });
      window.addEventListener('touchstart', () => { if (!G.Engine.isTouch) { G.Engine.isTouch = true; G.Engine.resize(); this.show(G.Engine.scene && G.Engine.scene.usesTouch); } }, { passive: true, once: true });
    },
    move(e) {
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const len = Math.hypot(dx, dy) || 1, R = this.R, c = Math.min(len, R);
      this.knob.style.transform = 'translate(' + (dx / len * c) + 'px,' + (dy / len * c) + 'px)';
      let m = Math.min(1, len / R); m = m < this.DZ ? 0 : (m - this.DZ) / (1 - this.DZ);
      G.Input.analog.x = dx / len * m; G.Input.analog.y = dy / len * m;
    },
    show(v) { this.visible = !!v && G.Engine.isTouch; if (this.el) this.el.classList.toggle('hidden', !this.visible); if (!this.visible) { G.Input.analog.x = G.Input.analog.y = 0; } },
    layout() { /* posicoes sao CSS (vmin + safe-area); nada a fazer */ },
    update() {
      if (!this.visible) return; const s = G.Scenes.game, p = s && G.Engine.scene === s ? s.player : null; if (!p) return;
      const e = Math.round(p.energy), sp = this.sp; sp.style.setProperty('--e', e);
      sp.classList.toggle('ready', e >= 100); sp.classList.toggle('cool', p.energyLock > 0);
    },
    buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } },
    /** chamar num gesto do usuario (toque em JOGAR): tela cheia + travar paisagem (falhas ignoradas) */
    goFullscreen() {
      if (!G.Engine.isTouch) return; try { const el = document.documentElement; const p = el.requestFullscreen ? el.requestFullscreen() : (el.webkitRequestFullscreen && el.webkitRequestFullscreen());
        if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(() => { }); } catch (e) { }
    },
  };
})();
