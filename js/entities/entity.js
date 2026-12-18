/* G.Entity: base de todos os objetos do mundo.
 * x = mundo, y = profundidade no chao (tambem a posicao vertical dos pes na tela), z = altura (pulo). Tela: yTela = y - z */
(function () {
  const G = window.G = window.G || {};
  G.Entity = class Entity {
    constructor(o = {}) {
      this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0; this.vx = 0; this.vy = 0; this.vz = 0;
      this.facing = 1; this.state = 'idle'; this.stateT = 0;
      this.maxHp = this.hp = o.hp || 100;
      this.rx = o.rx || 22;      // meia largura da hurtbox
      this.dy = o.dy || 22;      // tolerancia de profundidade
      this.height = o.height || 120;
      this.sx = 1; this.sy = 1;  // squash & stretch (G.Anim)
      this.remove = false;
    }
    setState(s) { if (this.state !== s) { this.state = s; this.stateT = 0; } }
    get alive() { return this.hp > 0 && !this.remove; }
    faceTo(x) { if (Math.abs(x - this.x) > 4) this.facing = x > this.x ? 1 : -1; }
    /** posicao visual do "centro do corpo" para efeitos */
    hitPos() { return { x: this.x, y: this.y - this.z - this.height * 0.55 }; }
    canBeHit() { return this.alive; }
  };
})();
