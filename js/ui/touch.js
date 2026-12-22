/* G.Touch: direcional flutuante + 4 botoes. Em pe fica num painel proprio (o dedo nunca cobre a cena); deitado, por cima. */
(function () {
  const G = window.G = window.G || {};
  const T = G.Touch = {
    id: null, ox: 0, oy: 0,
    init() {
      const z = this.zone = document.getElementById('stickZone'), base = this.base = document.getElementById('stick'), knob = this.knob = document.getElementById('knob'); this.sp = document.getElementById('b-special');
      z.addEventListener('pointerdown', e => { if (this.id !== null) return; this.id = e.pointerId; try { z.setPointerCapture(e.pointerId); } catch (x) { } const r = z.getBoundingClientRect(), R = base.offsetWidth / 2; this.R = R * 0.78; this.ox = G.U.clamp(e.clientX, r.left + R * 0.7, r.right - R * 0.6); this.oy = G.U.clamp(e.clientY, r.top + R * 0.7, r.bottom - R * 0.7); base.style.left = this.ox - r.left + 'px'; base.style.top = this.oy - r.top + 'px'; base.classList.add('on'); this.move(e); e.preventDefault(); });
      z.addEventListener('pointermove', e => { if (e.pointerId === this.id) this.move(e); });
      const end = e => { if (e.pointerId !== this.id) return; this.id = null; G.Input.analog.x = G.Input.analog.y = 0; base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = ''; }; z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
      document.querySelectorAll('#deck [data-act]').forEach(b => { const a = b.dataset.act, off = () => { G.Input.held[a] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { G.Input.vset(a, true); b.classList.add('on'); this.buzz(8); try { b.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, off)); });
    },
    move(e) { const dx = e.clientX - this.ox, dy = e.clientY - this.oy, l = Math.hypot(dx, dy) || 1, c = Math.min(l, this.R); this.knob.style.transform = 'translate(' + dx / l * c + 'px,' + dy / l * c + 'px)'; let m = Math.min(1, l / (this.R * 0.85)); m = m < 0.16 ? 0 : (m - 0.16) / 0.84; G.Input.analog.x = dx / l * m; G.Input.analog.y = dy / l * m; },
    show() { }, layout() { },
    update() { const s = G.Engine.scene, p = s && s.player; if (!p) return; const e = Math.round(p.energy); if (e !== this._e) { this._e = e; this.sp.style.setProperty('--e', e); this.sp.classList.toggle('ready', e >= 100); } G.HUD.update(); },
    buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } },
  };
})();
