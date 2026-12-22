/* G.Save: progresso no aparelho (localStorage), com valores padrao se nao houver. */
(function () {
  const G = window.G = window.G || {};
  const KEY = 'posvendas_turbo_v1';
  const def = () => ({ unlocked: 1, stars: {}, best: {}, char: 'pekinhas', charChosen: false, volume: 0.7, muted: false, ended: false, perks: {}, picks: {}, plantao: { wave: 0, score: 0 }, tut: false, noShake: false, mate: null });
  const Save = G.Save = {
    data: def(),
    load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) this.data = Object.assign(def(), s); } catch (e) { this.data = def(); } },
    flush() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { } },
    set(o) { Object.assign(this.data, o); this.flush(); },
    submit(idx, r) {
      const d = this.data, k = String(idx), nb = !(d.best[k] >= r.score); d.best[k] = Math.max(d.best[k] || 0, r.score); d.stars[k] = Math.max(d.stars[k] || 0, r.stars);
      d.unlocked = Math.max(d.unlocked, Math.min(10, idx + 2)); this.flush(); return nb;
    },
    totalStars() { return Object.values(this.data.stars).reduce((a, b) => a + b, 0); },
    /** colega de apoio valido (nunca o proprio heroi) */
    mate(hero) { const m = this.data.mate; if (m && m !== hero) return m; const o = G.CharOrder; return o[(o.indexOf(hero) + 1) % o.length]; },
    reset() { const v = this.data.volume; this.data = def(); this.data.volume = v; this.flush(); },
  };
  Save.load();
})();
