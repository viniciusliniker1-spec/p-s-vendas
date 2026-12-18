/* G.Save: progresso em localStorage. */
(function () {
  const G = window.G = window.G || {};
  const KEY = 'posvendas_degayme_v1';
  const def = () => ({ unlocked: 1, stars: {}, best: {}, char: 'pekinhas', charChosen: false, volume: 0.7, muted: false, ended: false });
  const Save = G.Save = {
    data: def(),
    load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) this.data = Object.assign(def(), s); } catch (e) { this.data = def(); } },
    flush() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage indisponivel */ } },
    set(o) { Object.assign(this.data, o); this.flush(); },
    /** idx: indice 0..9 da fase. res: {score, stars} */
    submit(idx, res) {
      const d = this.data, k = String(idx);
      const newBest = !(d.best[k] >= res.score);
      d.best[k] = Math.max(d.best[k] || 0, res.score); d.stars[k] = Math.max(d.stars[k] || 0, res.stars);
      d.unlocked = Math.max(d.unlocked, Math.min(10, idx + 2)); this.flush(); return newBest;
    },
    totalStars() { return Object.values(this.data.stars).reduce((a, b) => a + b, 0); },
    reset() { this.data = def(); this.flush(); },
  };
  Save.load();
})();
