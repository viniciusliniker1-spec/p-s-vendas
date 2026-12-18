/* Como jogar. */
(function () {
  const G = window.G = window.G || {};
  const D = G.D, I = G.Input, UI = G.UI;
  const S = {
    enter() { this.t = 0; this.btn = { x: 20, y: 14, w: 120, h: 34 }; G.Audio.music('select'); },
    update(dt) { this.t += dt; if (I.confirm() || I.pressed('back') || I.pressed('pause') || (I.click && UI.hit(this.btn, I.click.x, I.click.y))) { G.Audio.sfx('back'); G.Engine.setScene('title'); } },
    draw(ctx) {
      D.vgrad(ctx, 0, 0, G.W, G.H, '#3a1470', '#9a4ac0'); D.text(ctx, 'COMO JOGAR', 480, 38, { size: 38, lw: 8 }); UI.drawButton(ctx, this.btn, '◀ VOLTAR', true, this.t, { size: 14 });
      D.text(ctx, 'Derrote os clientes problemáticos, vença os chefes e descubra quem causa o caos!', 480, 80, { size: 15, color: '#fff', lw: 3, maxW: 900 });
      D.panel(ctx, 30, 105, 440, 270, { r: 16 }); D.text(ctx, 'COMPUTADOR', 250, 130, { size: 20, color: '#7dffb0' });
      const pc = [['WASD / Setas', 'Andar (8 direções)'], ['ESPAÇO', 'Pular'], ['J', 'Atacar (segure = combo)'], ['K', 'ESPECIAL (barra cheia)'], ['L', 'Esquivar (invencível)'], ['ESC', 'Pausa'], ['M / F', 'Som / Tela cheia']];
      pc.forEach((r, i) => { D.text(ctx, r[0], 56, 165 + i * 28, { size: 14, align: 'left', color: '#ffd400', lw: 3 }); D.text(ctx, r[1], 200, 165 + i * 28, { size: 14, align: 'left', color: '#fff', lw: 0, shadow: false, maxW: 250 }); });
      D.panel(ctx, 490, 105, 440, 270, { r: 16 }); D.text(ctx, 'CELULAR', 710, 130, { size: 20, color: '#7dffb0' });
      D.outlinedCircle(ctx, 560, 255, 46, 'rgba(255,255,255,.25)', 4); D.outlinedCircle(ctx, 560 + Math.sin(this.t * 2) * 18, 255 + Math.cos(this.t * 2) * 10, 22, '#ffd400', 4);
      D.text(ctx, 'Toque e arraste à esquerda:', 560, 175, { size: 12, lw: 3, maxW: 150 }); D.text(ctx, 'joystick flutuante', 560, 192, { size: 12, lw: 3 });
      const bt = [['ATAQUE', '#e8341c', 830, 300, 36], ['PULO', '#2a9df4', 760, 320, 27], ['ESQUIVA', '#2fb344', 740, 255, 24], ['ESPECIAL', '#a23ae0', 835, 225, 28]];
      bt.forEach(b => { D.outlinedCircle(ctx, b[2], b[3], b[4], b[1], 4); D.text(ctx, b[0], b[2], b[3], { size: b[4] > 30 ? 11 : 9, lw: 3 }); });
      D.text(ctx, 'Segure ATAQUE para combos automáticos', 710, 352, { size: 12, lw: 3, maxW: 400 });
      D.panel(ctx, 30, 388, 900, 118, { r: 16 });
      D.text(ctx, 'ITENS', 70, 410, { size: 14, color: '#ffd400', align: 'left' });
      const items = [['heart', 'Coração: recupera vida'], ['battery', 'Bateria: enche o especial'], ['coin', 'Moeda: pontos'], ['cafe', 'Café Turbo: velocidade'], ['estrela', 'Estrela: invencível!']];
      items.forEach((it, i) => { ctx.save(); ctx.translate(70 + i * 175, 452); ctx.scale(1.3, 1.3); G.Items.types[it[0]].draw(ctx, { x: 0 }, this.t); ctx.restore(); D.text(ctx, it[1], 70 + i * 175, 486, { size: 11, color: '#fff', lw: 0, shadow: false, maxW: 160, align: 'center' }); });
    },
  };
  G.Engine.register('howto', S);
})();
