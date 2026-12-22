/* G.Audio: SFX sintetizados (WebAudio) + musica chiptune procedural. */
(function () {
  const G = window.G = window.G || {};
  const A = G.Audio = {
    ctx: null, master: null, sfxG: null, musG: null, volume: 0.7, muted: false, curTrack: null, _timer: null, _noise: null,
    init() {
      const s = G.Save && G.Save.data; if (s) { this.volume = s.volume; this.muted = s.muted; }
    },
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        try {
          this.ctx = new AC(); this.master = this.ctx.createGain(); this.sfxG = this.ctx.createGain(); this.musG = this.ctx.createGain();
          this.sfxG.connect(this.master); this.musG.connect(this.master); this.master.connect(this.ctx.destination);
          this.musG.gain.value = 0.32; this.sfxG.gain.value = 0.9; this._applyVol();
          const n = this.ctx.sampleRate; const buf = this.ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this._noise = buf;
        } catch (e) { this.ctx = null; return; }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      if (this.pendingTrack && !this._timer) this.music(this.pendingTrack);
    },
    _applyVol() { if (this.master) this.master.gain.value = this.muted ? 0 : this.volume * this.volume; },
    setVolume(v) { this.volume = Math.max(0, Math.min(1, v)); this._applyVol(); if (G.Save) G.Save.set({ volume: this.volume }); },
    mute(m) { this.muted = !!m; this._applyVol(); if (G.Save) G.Save.set({ muted: this.muted }); },
    toggleMute() { this.mute(!this.muted); },

    tone(f, dur, type = 'square', vol = 0.3, slide = 0, delay = 0, dest) {
      if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || this.sfxG); o.start(t0); o.stop(t0 + dur + 0.02);
    },
    noise(dur, vol = 0.3, freq = 2000, delay = 0, q = 0.8, dest, type = 'lowpass') {
      if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this._noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfxG); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
    },
    sfx(name) {
      if (!this.ctx || this.muted) return; const T = this.tone.bind(this), N = this.noise.bind(this), r = Math.random;
      switch (name) {
        case 'hit': T(180 + r() * 60, 0.09, 'square', 0.35, -100); N(0.08, 0.35, 3000); break;
        case 'hit2': T(260 + r() * 60, 0.1, 'sawtooth', 0.3, -160); N(0.1, 0.4, 2500); break;
        case 'bossHit': T(110, 0.15, 'sawtooth', 0.4, -60); N(0.15, 0.5, 1800); break;
        case 'whoosh': N(0.09, 0.16, 1500 + r() * 500, 0, 1.4, null, 'bandpass'); break;
        case 'whooshHeavy': N(0.17, 0.26, 850 + r() * 200, 0, 1.6, null, 'bandpass'); T(210, 0.12, 'sine', 0.12, 160); break;
        case 'block': T(900, 0.06, 'square', 0.2, -300); T(1500, 0.12, 'triangle', 0.18, -500); N(0.05, 0.25, 5000); break;
        case 'parry': T(900, 0.08, 'triangle', 0.35, 900); T(1900, 0.22, 'sine', 0.28, 300, 0.05); N(0.08, 0.3, 6000, 0, 1, null, 'highpass'); break;
        case 'perfect': T(1300, 0.35, 'sine', 0.25, -900); [1175, 1568, 2093].forEach((f, i) => T(f, 0.2, 'triangle', 0.22, 0, 0.05 + i * 0.06)); break;
        case 'dizzy': [740, 620, 780, 660].forEach((f, i) => T(f, 0.1, 'sine', 0.25, -120, i * 0.08)); break;
        case 'stamp': T(120, 0.2, 'sine', 0.9, -70); N(0.09, 0.7, 900); T(900, 0.05, 'square', 0.18, 0, 0.12); T(1350, 0.18, 'square', 0.18, 0, 0.18); break;
        case 'wall': T(95, 0.2, 'square', 0.45, -45); N(0.16, 0.55, 1100); break;
        case 'charge': T(180, 0.5, 'sawtooth', 0.09, 260); break;
        case 'charge1': T(660, 0.12, 'square', 0.18, 120); break;
        case 'charge2': T(880, 0.1, 'square', 0.22, 160); T(1320, 0.2, 'triangle', 0.24, 200, 0.07); break;
        case 'rank1': case 'rank2': case 'rank3': case 'rank4': case 'rank5': { const n = +name[4]; [0, 4, 7].forEach((k, i) => T(392 * Math.pow(2, (n * 2 + k) / 12), 0.11, 'square', 0.16, 0, i * 0.05)); break; }
        case 'perk': [523, 784, 1047, 1319].forEach((f, i) => T(f, 0.18, 'triangle', 0.3, 0, i * 0.07)); break;
        case 'throw': T(500, 0.12, 'triangle', 0.25, 400); break;
        case 'jump': T(280, 0.18, 'square', 0.22, 380); break;
        case 'land': N(0.06, 0.2, 600); break;
        case 'dodge': N(0.2, 0.3, 1800, 0, 2, null, 'bandpass'); T(400, 0.15, 'sine', 0.12, -200); break;
        case 'pickup': T(660, 0.07, 'square', 0.25); T(880, 0.1, 'square', 0.25, 0, 0.07); break;
        case 'coin': T(988, 0.06, 'square', 0.22); T(1319, 0.14, 'square', 0.22, 0, 0.06); break;
        case 'heart': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.1, 'triangle', 0.28, 0, i * 0.07)); break;
        case 'special': T(200, 0.7, 'sawtooth', 0.3, 900); N(0.7, 0.3, 4000, 0, 1, null, 'highpass'); T(800, 0.3, 'square', 0.2, 600, 0.4); break;
        case 'specialReady': [784, 988, 1175].forEach((f, i) => T(f, 0.12, 'square', 0.22, 0, i * 0.08)); break;
        case 'enemyDeath': T(400, 0.35, 'square', 0.28, -330); N(0.25, 0.3, 1500); break;
        case 'boom': N(0.7, 0.6, 500); T(80, 0.6, 'sawtooth', 0.4, -50); break;
        case 'bossAppear': [110, 98, 82].forEach((f, i) => T(f, 0.5, 'sawtooth', 0.35, -10, i * 0.35)); N(1.2, 0.25, 400); break;
        case 'victory': [523, 659, 784, 659, 784, 1047].forEach((f, i) => T(f, 0.2, 'square', 0.25, 0, i * 0.13)); break;
        case 'defeat': [392, 370, 349, 330].forEach((f, i) => T(f, 0.35, 'triangle', 0.3, 0, i * 0.28)); break;
        case 'select': T(600, 0.05, 'square', 0.18); break;
        case 'confirm': T(500, 0.07, 'square', 0.25); T(800, 0.12, 'square', 0.25, 0, 0.07); break;
        case 'back': T(500, 0.08, 'square', 0.2, -200); break;
        case 'star': T(784 + 0, 0.12, 'triangle', 0.3); T(1175, 0.25, 'triangle', 0.3, 0, 0.1); break;
        case 'phone': for (let i = 0; i < 4; i++) { T(1400, 0.05, 'square', 0.2, 0, i * 0.1); T(1800, 0.05, 'square', 0.2, 0, i * 0.1 + 0.05); } break;
        case 'tick': T(900, 0.03, 'square', 0.1); break;
        case 'hurt': T(300, 0.25, 'sawtooth', 0.35, -200); N(0.12, 0.3, 1200); break;
      }
    },

    /** impacto em camadas: estalo + corpo grave. lv 0 leve, 1 pesado, 2 chefe */
    hit(lv, magic) {
      if (!this.ctx || this.muted) return; const r = Math.random; if (this._lh && this.ctx.currentTime - this._lh < 0.025) return; this._lh = this.ctx.currentTime;
      const b = [150, 105, 82][lv] * (0.92 + r() * 0.16); this.tone(b * 1.8, [0.09, 0.17, 0.2][lv], 'sine', [0.55, 0.95, 0.9][lv], -b); this.noise([0.045, 0.09, 0.11][lv], [0.34, 0.6, 0.55][lv], [3400, 2100, 1600][lv]);
      this.tone([420, 260, 190][lv] * (0.9 + r() * 0.2), 0.05, magic ? 'triangle' : 'square', 0.16, -120);
    },

    // ----------- MUSICA PROCEDURAL -----------
    music(id) {
      this.pendingTrack = id;
      if (!this.ctx) return;
      if (this.curTrack === id && this._timer) return;
      this.stopMusic(true); this.curTrack = id; this.pendingTrack = id;
      const tr = this._trackDef(id); this._tr = tr; this._step = 0; this._next = this.ctx.currentTime + 0.1;
      this._timer = setInterval(() => this._sched(), 30);
    },
    stopMusic(keep) { if (this._timer) clearInterval(this._timer); this._timer = null; if (!keep) { this.curTrack = null; this.pendingTrack = null; } },
    _trackDef(id) {
      const presets = {
        title: { bpm: 128, root: 57, scale: [0, 2, 4, 7, 9], prog: [0, 3, 4, 3], drums: 'basic', lead: 'square' },
        select: { bpm: 112, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, 4, 5, 3], drums: 'half', lead: 'triangle' },
        boss: { bpm: 152, root: 50, scale: [0, 3, 5, 6, 7, 10], prog: [0, 0, 5, 3], drums: 'drive', lead: 'sawtooth' },
        ending: { bpm: 96, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4], drums: 'none', lead: 'triangle' },
        victory: { bpm: 120, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, 3, 4, 0], drums: 'half', lead: 'square' },
      };
      if (presets[id]) return Object.assign({ seed: U_hash(id) }, presets[id]);
      const rnd = G.U.mulberry32(U_hash(id)), scales = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 3, 7, 8], [0, 2, 4, 5, 7, 9, 11]];
      return { seed: U_hash(id), bpm: 118 + Math.floor(rnd() * 28), root: 48 + Math.floor(rnd() * 10), scale: scales[Math.floor(rnd() * scales.length)],
        prog: [0, [3, 4, 5][Math.floor(rnd() * 3)], [2, 3, 5][Math.floor(rnd() * 3)], [4, 3][Math.floor(rnd() * 2)]], drums: rnd() > 0.5 ? 'basic' : 'drive', lead: rnd() > 0.5 ? 'square' : 'sawtooth' };
    },
    _sched() {
      if (!this.ctx || !this._tr) return; const tr = this._tr, c = this.ctx;
      if (this.ctx.state === 'suspended') return;
      while (this._next < c.currentTime + 0.15) {
        const s = this._step, bar = Math.floor(s / 16) % 4, st = s % 16, spb = 60 / tr.bpm / 4;
        const rootN = tr.root + tr.scale[tr.prog[bar] % tr.scale.length], t = this._next, d = t - c.currentTime;
        const mf = n => 440 * Math.pow(2, (n - 69) / 12);
        // baixo
        if (st % 2 === 0) this.tone(mf(rootN - 12 + (st % 8 === 6 ? 7 : 0)), spb * 1.7, 'triangle', 0.5, 0, d, this.musG);
        // arpejo / lead (padrao determinístico por seed)
        const rnd = G.U.mulberry32(tr.seed + bar * 131 + st * 7)();
        if (st % 2 === 0 || rnd > 0.6) {
          const idx = Math.floor(G.U.mulberry32(tr.seed + st * 17 + (bar % 2) * 5)() * tr.scale.length * 2);
          const note = tr.root + 12 + tr.scale[idx % tr.scale.length] + (idx >= tr.scale.length ? 12 : 0) + (tr.scale[tr.prog[bar] % tr.scale.length] > 5 ? -12 : 0);
          if (tr.drums !== 'none' || st % 4 === 0) this.tone(mf(note), spb * 1.4, tr.lead, 0.18, 0, d, this.musG);
        }
        // percussao
        if (tr.drums !== 'none') {
          const kick = tr.drums === 'half' ? st % 8 === 0 : st % 4 === 0, snare = st === 4 || st === 12;
          if (kick) { this.tone(130, 0.12, 'sine', 0.6, -90, d, this.musG); }
          if (snare) this.noise(0.1, 0.3, 2500, d, 1, this.musG, 'bandpass');
          if (st % 2 === 0 && tr.drums !== 'half') this.noise(0.03, 0.12, 8000, d, 1, this.musG, 'highpass');
        }
        this._next += spb; this._step++;
      }
    },
  };
  function U_hash(s) { return G.U.hash(String(s)); }
})();
