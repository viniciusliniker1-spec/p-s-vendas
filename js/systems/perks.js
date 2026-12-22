/* G.Perks: beneficios da firma. 1 a cada fase vencida pela primeira vez; no Plantao, 1 a cada 3 ondas. n = nivel (acumula). */
(function () {
  const G = window.G = window.G || {};
  const P = G.Perks = {
    list: [
      { id: 'cafe', ico: 'cafe', name: 'Café Extraforte', max: 3, desc: 'Anda e bate 10% mais rápido.' },
      { id: 'carimbo', ico: 'carimbo', name: 'Carimbo Pesado', max: 3, desc: 'Socos e chutes causam 20% a mais.' },
      { id: 'brinde', ico: 'brinde', name: 'Brinde Turbinado', max: 3, desc: 'O poder do herói causa 25% a mais.' },
      { id: 'saude', ico: 'saude', name: 'Plano de Saúde', max: 3, desc: '+25 de vida máxima.' },
      { id: 'vale', ico: 'vale', name: 'Vale-Refeição', max: 3, desc: 'Recupera 3 de vida por cliente resolvido.' },
      { id: 'hora', ico: 'hora', name: 'Hora Extra', max: 3, desc: 'O ESPECIAL carrega 30% mais rápido.' },
      { id: 'boliche', ico: 'boliche', name: 'Boliche Corporativo', max: 3, desc: 'Cliente arremessado causa 60% a mais em quem acertar.' },
      { id: 'protocolo', ico: 'protocolo', name: 'Protocolo Explosivo', max: 2, desc: 'Cliente derrotado no ar explode e atinge os vizinhos.' },
      { id: 'banco', ico: 'banco', name: 'Banco de Horas', max: 2, desc: 'Esquiva perfeita: câmera lenta maior e +15 de energia.' },
      { id: 'devolucao', ico: 'devolucao', name: 'Devolução Expressa', max: 2, desc: 'Reclamações rebatidas voltam com o dobro da força.' },
      { id: 'sapato', ico: 'sapato', name: 'Sapato de Segurança', max: 2, desc: 'Voadora e chute 35% mais fortes, com mais alcance.' },
      { id: 'critico', ico: 'critico', name: 'Avaliação 5 Estrelas', max: 3, desc: '10% de chance de golpe crítico (dano dobrado).' },
      { id: 'carga', ico: 'carga', name: 'Carga Rápida', max: 2, desc: 'Segurar ATACAR carrega 35% mais rápido.' },
      { id: 'ramal', ico: 'ramal', name: 'Ramal Direto', max: 3, desc: 'O colega de apoio volta 20% mais rápido.' },
      { id: 'seguro', ico: 'seguro', name: 'Seguro de Vida', max: 1, desc: 'Uma vez por fase, levanta com 40% da vida em vez de cair.' },
    ],
    run: null, // conjunto do Plantao (separado da campanha)
    bag() { return this.run || G.Save.data.perks; },
    n(id) { return this.bag()[id] || 0; },
    get(id) { return this.list.find(p => p.id === id); },
    roll(k = 3) { const a = G.U.shuffle(this.list.filter(p => this.n(p.id) < p.max)); return a.slice(0, k); },
    add(id) { const b = this.bag(); b[id] = (b[id] || 0) + 1; if (!this.run) G.Save.flush(); },
    /** icone desenhado (sem emoji) */
    icon(ctx, id, s) {
      const D = G.D; ctx.save(); ctx.scale(s / 48, s / 48); const R = D.outlinedRoundRect, C = D.outlinedCircle, T = (t, x, y, sz, c) => D.text(ctx, t, x, y, { size: sz, color: c || '#fff', lw: 0, shadow: false });
      switch (id) {
        case 'cafe': R(ctx, -13, -9, 24, 24, 5, '#fff', 3); D.outlinedPath(ctx, c => c.arc(13, 2, 6, -1.5, 1.5), null, 3); ctx.fillStyle = '#7a4320'; ctx.fillRect(-10, -6, 18, 6); D.limb(ctx, -5, -15, -5, -20, 2, '#fff', 0); D.limb(ctx, 3, -15, 3, -20, 2, '#fff', 0); break;
        case 'carimbo': R(ctx, -17, 6, 34, 9, 2, '#e8341c', 3); R(ctx, -5, -6, 10, 13, 2, '#b97a3a', 3); C(ctx, 0, -12, 8, '#d49a52', 3); break;
        case 'brinde': R(ctx, -15, -5, 30, 21, 3, '#ff3b9a', 3); R(ctx, -18, -12, 36, 9, 2, '#ff7ac0', 3); ctx.fillStyle = '#ffd400'; ctx.fillRect(-3, -11, 6, 26); D.outlinedEllipse(ctx, -7, -16, 7, 4, '#ffd400', 2.5, 0.5); D.outlinedEllipse(ctx, 7, -16, 7, 4, '#ffd400', 2.5, -0.5); break;
        case 'saude': R(ctx, -17, -13, 34, 28, 5, '#fff', 3); ctx.fillStyle = '#e8341c'; ctx.fillRect(-4, -9, 8, 20); ctx.fillRect(-10, -3, 20, 8); break;
        case 'vale': C(ctx, 0, 6, 15, '#e0a050', 3); R(ctx, -17, 0, 34, 6, 3, '#4cc04a', 2.5); R(ctx, -16, 5, 32, 6, 3, '#7a3a1a', 2.5); D.outlinedPath(ctx, c => { c.arc(0, 0, 16, Math.PI, 0); c.closePath(); }, '#e8a850', 3); break;
        case 'hora': C(ctx, 0, 0, 17, '#fff', 3.5); D.limb(ctx, 0, 0, 0, -10, 3, '#241842', 0); D.limb(ctx, 0, 0, 8, 4, 3, '#e8341c', 0); break;
        case 'boliche': C(ctx, -5, 6, 12, '#2a4ad0', 3); ctx.fillStyle = '#0a1030'; for (const p of [[-8, 1], [-3, 0], [-6, 6]]) { ctx.beginPath(); ctx.arc(p[0], p[1], 2, 0, 7); ctx.fill(); } D.outlinedEllipse(ctx, 11, 4, 6, 12, '#fff', 3); C(ctx, 11, -11, 5, '#fff', 3); break;
        case 'protocolo': D.outlinedStar(ctx, 0, 0, 21, 12, 9, '#ff8a00', 3); D.outlinedStar(ctx, 0, 0, 12, 7, 8, '#ffd400', 0); break;
        case 'banco': D.outlinedPoly(ctx, [[-13, -17], [13, -17], [3, 0], [13, 17], [-13, 17], [-3, 0]], '#8fe0ff', 3.5); ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.moveTo(-8, 14); ctx.lineTo(8, 14); ctx.lineTo(0, 4); ctx.fill(); break;
        case 'devolucao': R(ctx, -9, -9, 24, 20, 2, '#d9a35a', 3); D.outlinedPoly(ctx, [[-20, 1], [-9, -8], [-9, -3], [4, -3], [4, 5], [-9, 5], [-9, 10]], '#38e54d', 2.5); break;
        case 'sapato': D.outlinedPath(ctx, c => { c.moveTo(-14, -14); c.lineTo(-1, -14); c.lineTo(2, 0); c.quadraticCurveTo(19, 1, 18, 12); c.lineTo(-14, 12); c.closePath(); }, '#e8a21c', 3.5); ctx.fillStyle = '#3a2410'; ctx.fillRect(-14, 9, 32, 5); break;
        case 'critico': D.outlinedStar(ctx, 0, 1, 20, 9, 5, '#ffd400', 3.5); T('5', 0, 3, 15, '#7a3a00'); break;
        case 'carga': R(ctx, -11, -13, 22, 30, 4, '#38e54d', 3); R(ctx, -5, -18, 10, 6, 2, '#ddd', 2.5); D.outlinedPoly(ctx, [[3, -9], [-7, 4], [0, 4], [-3, 13], [7, 0], [0, 0]], '#fff', 0); break;
        case 'ramal': D.outlinedPath(ctx, c => { c.moveTo(-17, -3); c.quadraticCurveTo(0, -20, 17, -3); c.lineTo(11, 5); c.lineTo(6, -3); c.quadraticCurveTo(0, -6, -6, -3); c.lineTo(-11, 5); c.closePath(); }, '#e8341c', 3.5); R(ctx, -13, 3, 26, 15, 4, '#e8341c', 3.5); C(ctx, 0, 10, 4.5, '#fff', 2.5); break;
        case 'seguro': D.outlinedPath(ctx, c => { c.moveTo(0, -18); c.lineTo(15, -12); c.quadraticCurveTo(15, 10, 0, 18); c.quadraticCurveTo(-15, 10, -15, -12); c.closePath(); }, '#2a9df4', 3.5); D.heart(ctx, 0, 0, 8, '#ff3b5c', 2.5); break;
      } ctx.restore();
    },
  };
})();
