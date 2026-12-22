/* G.Levels (onda 2, agente C): 10 fases. Contrato: SPEC secao 7 / ARCHITECTURE "Fases".
 * Ondas: { at, lock, enemies:[{type,count,delay,strong}] }. Props: quebraveis com drops + solidos nas bordas da faixa de chao.
 * Hazards (com telegraph) vindos de G.LevelHz (hazards.js). O dialogo de abertura varia por heroi (G.Story.introFor).
 * Dificuldade progressiva: nº de inimigos, mistura, flag 'strong' e hazards crescem; fase 1 = tutorial gentil (dicas no fundo). */
(function () {
  const G = window.G = window.G || {};
  const H = G.LevelHz, U = G.U;

  // [nome, subtitulo, boss, comprimento]
  const META = [
    ['Escritório de Pós-Vendas', 'Segunda-feira, 8h01', 'walter1', 3300],
    ['Área de Atendimento', 'Retire sua senha. E sua armadura.', 'walter2', 3600],
    ['Setor PCP', 'Planilhas fora do prazo', 'pcp1', 3900],
    ['PCP Acelerado', 'Tudo era pra ONTEM', 'pcp2', 4100],
    ['Galpão Logístico', 'Cuidado: empilhadeira!', 'exped1', 4300],
    ['As Docas', 'O caminhão não chegou', 'exped2', 4500],
    ['Escritório Comercial', 'Promessas demais', 'comercial1', 4700],
    ['Comercial Ampliado', 'A meta é você', 'comercial2', 4900],
    ['Grande Centro Corporativo', 'Os quatro setores juntos', 'misto', 5100],
    ['Instalação Misteriosa', 'Quem está por trás de tudo?', 'final', 5300],
  ];

  // Ondas: grupos [tipo, quantidade, forte?]. Os grupos de uma onda entram escalonados.
  const E = (...a) => a; // legibilidade
  const WAVES = [
    [E(['irritado', 2]), E(['irritado', 3]), E(['irritado', 2], ['confuso', 1]), E(['irritado', 3], ['impaciente', 1])],
    [E(['irritado', 3]), E(['impaciente', 2], ['irritado', 2]), E(['reclamao', 2], ['irritado', 2]), E(['impaciente', 2], ['reclamao', 1], ['irritado', 2]), E(['irritado', 3], ['impaciente', 2], ['reclamao', 1])],
    [E(['reclamao', 2], ['confuso', 2]), E(['irritado', 3], ['reclamao', 1]), E(['confuso', 3], ['impaciente', 2]), E(['reclamao', 2], ['irritado', 2], ['insistente', 1]), E(['impaciente', 3], ['reclamao', 2], ['confuso', 1])],
    [E(['impaciente', 3]), E(['impaciente', 2], ['irritado', 2]), E(['confuso', 2], ['impaciente', 3]), E(['juridico', 1], ['impaciente', 2]), E(['impaciente', 4], ['reclamao', 2]), E(['juridico', 2], ['impaciente', 2], ['irritado', 2, true])],
    [E(['irritado', 3], ['insistente', 1]), E(['confuso', 3], ['impaciente', 2]), E(['juridico', 2], ['reclamao', 2]), E(['irritado', 2, true], ['impaciente', 3]), E(['insistente', 2], ['confuso', 2], ['reclamao', 2]), E(['irritado', 4], ['insistente', 2])],
    [E(['irritado', 3], ['reclamao', 2]), E(['influencer', 1], ['irritado', 3]), E(['impaciente', 3], ['juridico', 2]), E(['insistente', 1, true], ['reclamao', 3]), E(['irritado', 3], ['impaciente', 3], ['confuso', 1]), E(['influencer', 1], ['insistente', 2], ['impaciente', 2]), E(['irritado', 3, true], ['impaciente', 3], ['insistente', 1])],
    [E(['irritado', 3], ['insistente', 2]), E(['reclamao', 3], ['impaciente', 2]), E(['vip', 1], ['irritado', 3]), E(['juridico', 3], ['influencer', 1]), E(['vip', 1], ['reclamao', 2], ['impaciente', 2]), E(['vip', 2], ['irritado', 2]), E(['insistente', 2, true], ['vip', 1], ['irritado', 3])],
    [E(['impaciente', 4], ['reclamao', 2]), E(['vip', 1], ['insistente', 3]), E(['juridico', 3], ['reclamao', 2]), E(['vip', 2], ['impaciente', 3]), E(['insistente', 3, true], ['irritado', 3]), E(['vip', 2], ['influencer', 1], ['irritado', 2]), E(['vip', 2, true], ['impaciente', 4], ['insistente', 2])],
    [E(['vip', 1], ['irritado', 4]), E(['insistente', 3], ['reclamao', 3]), E(['vip', 2], ['impaciente', 3]), E(['juridico', 3, true], ['influencer', 1]), E(['vip', 2], ['reclamao', 3], ['impaciente', 2]), E(['irritado', 4, true], ['vip', 2]), E(['influencer', 2], ['vip', 2], ['juridico', 2]), E(['vip', 3, true], ['impaciente', 4], ['reclamao', 2])],
    [E(['vip', 2], ['irritado', 3]), E(['insistente', 3], ['impaciente', 3]), E(['vip', 2, true], ['reclamao', 3]), E(['juridico', 3, true], ['influencer', 2]), E(['vip', 2], ['impaciente', 4], ['reclamao', 2]), E(['irritado', 5, true], ['vip', 2]), E(['influencer', 1], ['vip', 3], ['juridico', 2, true]), E(['vip', 3, true], ['impaciente', 4, true], ['insistente', 2, true])],
  ];

  // Props: [tipo, w(meia largura), h, breakable]
  const PT = {
    caixa: [26, 50, 1], palete: [34, 24, 1], barril: [18, 50, 1], planta: [16, 46, 0], impressora: [30, 52, 1], empilhadeira: [50, 110, 0], contratos: [22, 58, 1],
    bebedouro: [14, 82, 1], arquivo: [22, 66, 1], totem: [16, 72, 0], servidor: [22, 78, 1], carrinho: [30, 56, 1], cone: [14, 42, 1], trofeu: [14, 60, 1], cadeira: [20, 80, 1],
  };
  const POOLS = [
    ['caixa', 'impressora', 'arquivo', 'bebedouro', 'planta'], ['totem', 'cadeira', 'planta', 'impressora', 'caixa'], ['arquivo', 'caixa', 'impressora', 'cadeira', 'planta'],
    ['arquivo', 'caixa', 'impressora', 'cone', 'planta'], ['caixa', 'palete', 'barril', 'carrinho', 'empilhadeira'], ['caixa', 'palete', 'carrinho', 'cone', 'barril'],
    ['trofeu', 'contratos', 'cadeira', 'planta', 'bebedouro'], ['contratos', 'impressora', 'cadeira', 'trofeu', 'planta'], ['planta', 'contratos', 'trofeu', 'bebedouro', 'cadeira'], ['servidor', 'caixa', 'cone', 'carrinho', 'servidor'],
  ];

  function mkProp(type, x, y, drop) {
    const m = PT[type] || PT.caixa, br = !!m[2], o = { type, x: Math.round(x), y: Math.round(y), w: m[0], h: m[1], breakable: br };
    if (br) { o.hp = type === 'bebedouro' || type === 'servidor' ? 30 : 20; o.drop = drop === undefined ? true : drop; } else { o.solid = true; o.d = type === 'empilhadeira' ? 18 : 12; }
    return o;
  }

  function build(i) {
    const m = META[i], len = m[3], rnd = U.mulberry32(1000 + i * 77), spec = WAVES[i], n = spec.length;
    const lastAt = len - 960, step = (lastAt - 340) / (n - 1), waves = [], ats = [];
    spec.forEach((groups, k) => {
      const at = Math.round(340 + k * step); ats.push(at); groups = groups.map((g, j) => j === 0 && i >= 1 ? [g[0], g[1] + (i >= 5 ? 2 : 1), g[2]] : g);
      waves.push({ at, lock: true, enemies: groups.map((g, j) => ({ type: g[0], count: g[1], delay: j * 1.4, strong: !!g[2] })) });
    });
    // props: espalhados entre as ondas (variados), com drops garantidos (vida/bateria) a meio de cada trecho
    const pool = POOLS[i], props = []; let used = 0;
    for (let k = 0; k <= n; k++) {
      const a = k === 0 ? 120 : ats[k - 1] + 480, b = k < n ? ats[k] + 380 : len - 420, cnt = Math.max(2, Math.round((b - a) / 340));
      for (let c = 0; c < cnt; c++) {
        const x = a + (b - a) * (c + 0.5 + (rnd() - 0.5) * 0.4) / cnt, type = pool[Math.floor(rnd() * pool.length)], solid = !PT[type][2];
        const y = solid ? 352 + rnd() * 8 : 352 + Math.floor(rnd() * 6) * 28;
        if (type === 'empilhadeira' && used++ > 1) continue;
        props.push(mkProp(type, x, y));
      }
      if (k > 0 && k < n + 1) { const mid = (a + b) / 2 + 60; props.push(mkProp(k % 2 ? 'caixa' : 'barril', mid, 380 + (k * 53) % 110, k % 2 ? 'heart' : 'battery')); }
    }
    props.push(mkProp('caixa', len - 560, 420, 'heart'));
    return { m, len, waves, props };
  }

  // Hazards por fase (todos com aviso claro; primeiros atrasos generosos)
  const S = H.strike, SW = H.sweep;
  const HAZ = [
    () => [],
    () => [{ type: 'poca', x: 1300, y: 440, w: 46, d: 16, damage: 4, interval: 1.2 }, { type: 'poca', x: 2400, y: 400, w: 50, d: 16, damage: 4, interval: 1.2 }, { type: 'poca', x: 2900, y: 480, w: 44, d: 14, damage: 4, interval: 1.2 }],
    () => [S({ kind: 'pasta', damage: 7, first: 12, min: 8, max: 12 })],
    () => [S({ kind: 'relogio', damage: 8, first: 9, min: 6, max: 9 }), { type: 'poca', x: 1500, y: 450, w: 44, d: 14, damage: 4, interval: 1.2 }],
    () => [SW({ kind: 'empilhadeira', damage: 10, first: 11, min: 9, max: 13 }), S({ kind: 'caixa', damage: 8, first: 8, min: 8, max: 12 })],
    () => [SW({ kind: 'empilhadeira', damage: 11, first: 10, min: 8, max: 12 }), H.belt({ x: 1500, y: 440, w: 190, d: 34 }), H.belt({ x: 3100, y: 410, w: 210, d: 34, speed: 105 }), S({ kind: 'caixa', damage: 9, first: 12, min: 8, max: 12 })],
    () => [S({ kind: 'trofeu', damage: 9, first: 10, min: 6, max: 10 }), SW({ kind: 'carrinho', damage: 9, first: 14, min: 10, max: 14, hw: 50 })],
    () => [S({ kind: 'telefone', w: 70, d: 34, damage: 10, warn: 1.7, first: 9, min: 5, max: 8 }), SW({ kind: 'papeis', d: 48, hw: 70, damage: 8, speed: 640, first: 12, min: 8, max: 12, label: 'VENTO!' }), S({ kind: 'contrato', damage: 8, first: 15, min: 9, max: 13 })],
    () => [S({ kind: 'telefone', w: 70, d: 34, damage: 10, warn: 1.7, first: 9, min: 6, max: 9 }), SW({ kind: 'papeis', d: 48, hw: 70, damage: 9, speed: 660, first: 10, min: 8, max: 11, label: 'VENTO!' }), S({ kind: 'pasta', damage: 9, first: 13, min: 8, max: 12 })],
    () => [S({ kind: 'choque', w: 56, d: 28, damage: 11, warn: 1.4, first: 8, min: 4, max: 7 }), SW({ kind: 'laser', d: 100, hw: 24, damage: 12, speed: 560, first: 13, min: 10, max: 14, fixedY: 430, label: 'LASER!' }), S({ kind: 'peca', damage: 9, first: 10, min: 8, max: 12 })],
  ];

  G.Levels = META.map((m, i) => {
    const b = build(i);
    const lv = {
      id: i + 1, name: m[0], subtitle: m[1], bg: 'fase' + (i + 1), music: 'fase' + (i + 1), length: b.len,
      tutorial: false, tutorialTips: i === 0, // as dicas adaptativas (toque x teclado) sao desenhadas pelo fundo da fase 1
      waves: b.waves, props: b.props, boss: m[2], bossX: b.len - 160, hpMul: 1, parTime: 150 + i * 22, hazards: HAZ[i](),
    };
    // dialogo de abertura com variantes por heroi: resolvido no momento do acesso (a cena ja definiu charId)
    Object.defineProperty(lv, 'intro', { enumerable: true, get() { return G.Story.introFor(i); } });
    return lv;
  });
  /* Plantao Infinito: arena fixa, ondas geradas por orcamento, chefe a cada 5. */
  const COST = { irritado: 1, confuso: 1.1, impaciente: 1.2, reclamao: 1.5, insistente: 2, juridico: 2, influencer: 2.2, vip: 3.2 }, FROM = { irritado: 1, impaciente: 2, confuso: 2, reclamao: 3, insistente: 4, juridico: 4, influencer: 6, vip: 7 }, BOSS = ['walter1', 'pcp1', 'exped1', 'comercial1', 'walter2', 'pcp2', 'exped2', 'comercial2'];
  G.Plantao = {
    level() { return { id: '∞', name: 'Plantão Infinito', subtitle: 'Ninguém vai embora hoje', bg: 'fase1', music: 'fase5', length: 960, endless: true, waves: [], props: this.props(), hazards: [], intro: [], parTime: 0 }; },
    props() { return [mkProp('caixa', 210, 372, 'heart'), mkProp('barril', 760, 380, 'battery'), mkProp('caixa', 520, 356)]; },
    boss(n) { return n % 5 === 0 ? BOSS[(n / 5 - 1) % BOSS.length] : null; },
    wave(n) {
      let b = 2.6 + n * 1.15; const pool = Object.keys(COST).filter(k => FROM[k] <= n), out = [], strong = Math.min(0.55, Math.max(0, (n - 5) * 0.05)); let inf = 0, i = 0;
      while (b > 0.6 && out.length < 12) { const k = U.pick(pool); if (k === 'influencer' && inf++) { b -= 0.3; continue; } out.push({ type: k, count: 1, delay: i++ * 0.55, strong: Math.random() < strong }); b -= COST[k]; }
      return { at: 0, lock: true, enemies: out };
    },
  };
})();
