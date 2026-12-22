/* G.Style: medidor NPS. Sobe com variedade de golpes, cai com o tempo e ao apanhar. Multiplica pontos e energia. */
(function () {
  const G = window.G = window.G || {};
  const R = [['', '#fff'], ['NEUTRO', '#9ec9ff'], ['SATISFEITO', '#38e54d'], ['PROMOTOR', '#ffd400'], ['ENCANTADO', '#ff7b00'], ['NPS 100!', '#ff3b9a']];
  G.Style = {
    m: 0, best: 0, last: [], RANKS: R,
    reset() { this.m = 0; this.best = 0; this.last = []; },
    get rank() { return Math.min(5, Math.floor(this.m / 20)); },
    mul() { return 1 + this.rank * 0.25; },
    add(move, base) {
      const sc = G.Combat.scene; if (sc && sc.missionHit) sc.missionHit(move);
      const rep = this.last.filter(x => x === move).length, was = this.rank;
      this.m = Math.min(110, this.m + base * 0.8 * [1, 0.55, 0.3, 0.12, 0.05][Math.min(4, rep)]); this.last.push(move); if (this.last.length > 6) this.last.shift();
      const r = this.rank; if (r > was) { G.Audio.sfx('rank' + r); G.HUD.rankPop(); } if (r > this.best) this.best = r;
    },
    hurt() { this.m = Math.max(0, this.m - 32); },
    update(dt) { this.m = Math.max(0, this.m - dt * (2.2 + this.rank * 1.7)); },
  };
})();
