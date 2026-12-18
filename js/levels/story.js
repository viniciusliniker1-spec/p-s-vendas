/* G.Story (onda 2, agente C): textos em pt-BR. Humor absurdo e amigavel, satira corporativa de pos-vendas.
 *  - G.Story.introFor(levelIdx, charId) -> linhas de dialogo [{who,text}] (variantes por heroi).
 *  - G.Story.bossIntro[id] / bossDefeat[id] / victory(levelIdx, charId) -> falas extras (usadas por levels.js/ganchos).
 *  - G.FINAL_BOSS_REVEAL: identidade do vilao final (silhueta ate a luta).
 *  - G.Story.ending (strings, ending.js), credits ([titulo, subtitulo], credits.js), gameOver.
 * Linhas do dialogo podem ter 'ME' (heroi escolhido) com variantes por id: { _: 'padrao', lucas: '...' }. */
(function () {
  const G = window.G = window.G || {};

  const HERO = { pekinhas: 'Pekinhas', lucas: 'Lucas', sheila: 'Sheila', matheus: 'Matheus', ana: 'Ana' };
  const WHO = { walter: 'Amigos do Walter', pcp: 'Colegas do PCP', exped: 'Colegas da Expedição', comercial: 'Comercial', misto: 'Os Quatro Juntos', final: '???', narr: 'NARRADOR' };

  G.FINAL_BOSS_REVEAL = {
    name: 'O GERENTE DO CAOS',
    title: 'Dono do Protocolo Infinito',
    quote: 'Seu chamado é muito importante para nós...',
    line: 'Foi ele o tempo todo!',
    silhouetteName: '???',
    // falas na revelacao (apos o jogador bater na silhueta pela 1a vez / ao trocar de etapa)
    revealLines: [
      'Surpresa! Sou eu, o Gerente do Caos!',
      'Cada reclamação, cada fila, cada "retorno em 48h"... fui eu!',
      'Seu chamado é muito importante para nós. Permaneça na linha. Para sempre.',
    ],
    stageLines: ['ETAPA 1 — Atendimento Padrão: "Digite 1 para apanhar."', 'ETAPA 2 — Escalonamento: "Vou transferir para o meu superior (eu mesmo)."', 'ETAPA 3 — Chamado Crítico: "SLA? EU SOU O SLA!"'],
    defeatLine: 'Chamado... encerrado? Avalie meu atendimento... de zero a dez...',
    // dica visual para a silhueta (usado pelo fundo da fase 10)
    eyes: '#ff2a2a',
  };

  // ---------- Dialogos de abertura por fase ----------
  // [quem, texto|{_:padrao, pekinhas:.., lucas:.., sheila:.., matheus:.., ana:..}]
  const INTRO = [
    [ // 1
      ['narr', 'Segunda-feira, 8h01. O telefone do Pós-Vendas já tocou 47 vezes.'],
      ['ME', { _: 'Respira, hoje a gente resolve tudo!', pekinhas: 'Respira, Ricardo. Hoje o nariz de palhaço resolve tudo!', lucas: 'Meu tutu está engomado e a esperança também. Bora!', sheila: 'Prancheta na mão, perfume no bolso. Estou pronta!', matheus: 'Eu só queria um café... por que tem tanta gente gritando?', ana: '(boceja) Cinco minutinhos... ah, não. Clientes.' }],
      ['walter', 'O Walter mandou um "oi". Com os punhos.'],
    ],
    [ // 2
      ['narr', 'Área de atendimento. Senha 001... chamando senha 187.'],
      ['walter', 'Walter pediu pra garantir que a fila ande. Pra trás.'],
      ['ME', { _: 'Próximo da fila: eu!', pekinhas: 'Nariz na mão e senha preferencial: palhaço tem prioridade!', lucas: 'Tem fila preferencial para fada? Não? Então vai assim mesmo.', sheila: 'Atendimento humanizado! Com borrifada de perfume!', matheus: 'Eu peguei a senha errada, né? Eu sempre pego.', ana: 'Essa fila está tão longa que eu dormi duas vezes.' }],
    ],
    [ // 3
      ['narr', 'Setor PCP. Aqui tudo tem cronograma. Menos o seu pedido.'],
      ['pcp', 'Seu pedido entrou no planejamento de 2031. Fique tranquilo.'],
      ['ME', { _: 'Replaneja na marra, então!', pekinhas: 'Planilha quadrada não entra em nariz redondo. Bora!', lucas: 'Gantt? Eu só conheço o "Glam"! Vamos nessa!', sheila: 'Item 1 da prancheta: derrotar o PCP. Item 2: lanche.', matheus: 'Tem muita célula nessa planilha. Eu tenho medo de célula.', ana: 'Cronograma é só um sonho com datas. Eu entendo de sonhos.' }],
    ],
    [ // 4
      ['narr', 'ALARME! Todos os prazos venceram ONTEM.'],
      ['pcp', 'PRA ONTEM! Era pra ter ficado pronto PRA ONTEM!'],
      ['ME', { _: 'Calma! Ontem já passou!', pekinhas: 'Quem corre pra ontem chega cansado hoje. Vem!', lucas: 'Eu giro mais rápido que esse relógio. Observem!', sheila: 'Urgente é só prioridade com maquiagem. Pode vir!', matheus: 'Eu nem tinha começado o de ontem... socorro!', ana: 'Alarme tocando? Eu só ouço um embalo de ninar.' }],
    ],
    [ // 5
      ['narr', 'Galpão logístico. O eco devolve as reclamações em dobro.'],
      ['exped', 'Empilhadeira não tem freio de reclamação! Sai da frente!'],
      ['ME', { _: 'Eu pulo, eu desvio, eu resolvo!', pekinhas: 'Palhaço já nasceu pulando obstáculo! Aprendi no circo.', lucas: 'Asas servem pra isso, né? Pra desviar de empilhadeira.', sheila: 'Segurança do trabalho: item 1, não ser atropelada.', matheus: 'Esse galpão é maior que a minha sala de espera mental.', ana: 'Tanta caixa... daria uma boa cama.' }],
    ],
    [ // 6
      ['narr', 'Docas. O caminhão chegou. Ou não. Ninguém sabe.'],
      ['exped', 'Cuidado com a esteira: ela não aceita devolução!'],
      ['ME', { _: 'Rastreio atualizado: eu estou chegando!', pekinhas: 'Isso é uma esteira ou uma passarela do Faustão? Bora dançar!', lucas: 'Pedido em trânsito: uma fada, ETA agora.', sheila: 'Código de rastreio: SHEILA-VEM-AÍ.', matheus: 'Se eu cair nessa esteira, me entreguem em casa, por favor.', ana: 'Entrega prevista: depois da soneca.' }],
    ],
    [ // 7
      ['narr', 'Escritório Comercial. Os troféus brilham mais que os prazos.'],
      ['comercial', 'Prometo entregar ontem, com desconto, brinde e sorriso!'],
      ['ME', { _: 'Promessa não é entrega!', pekinhas: 'Promessa é igual bexiga: estoura rapidinho. Pop!', lucas: 'Esse sorriso de vendedor tem mais glitter que eu!', sheila: 'Prometeu o quê? Aí eu anoto na prancheta e cobro!', matheus: 'Eu assinei algum contrato sem querer? De novo?', ana: 'Se prometeram, eu durmo e sonho que cumpriram.' }],
    ],
    [ // 8
      ['narr', 'Área comercial ampliada. Contratos voam. Telefones tocam. Ninguém atende.'],
      ['comercial', 'A meta do mês é... você! Fecha comigo!'],
      ['ME', { _: 'Meu desconto é um soco!', pekinhas: 'Atendo todos os telefones, um por um! TRIIIM!', lucas: 'Eu fecho o negócio e a cortina do espetáculo!', sheila: 'Contrato com cláusula de borrifada. Assina aí!', matheus: 'Eu li os termos e condições. Foi um erro.', ana: 'Alguém atende esse telefone antes que eu o abrace?' }],
    ],
    [ // 9
      ['narr', 'Grande Centro Corporativo. Átrio de vidro, café caro e quatro logos.'],
      ['misto', 'Reunião de alinhamento! Você é a pauta!'],
      ['ME', { _: 'Pauta única: derrotar todos!', pekinhas: 'Quatro chefes juntos? Hoje o circo está completo!', lucas: 'Quatro setores, uma fada, zero paciência.', sheila: 'Ata da reunião: todo mundo apanhando. Aprovado.', matheus: 'Isso é um e-mail "responder a todos" em pessoa.', ana: 'Reunião que poderia ser um e-mail... e uma soneca.' }],
    ],
    [ // 10
      ['narr', 'Instalação misteriosa. Luzes piscam. Servidores zumbem. Alguém observa.'],
      ['final', 'Seu chamado é muito importante para nós...'],
      ['ME', { _: 'Quem está aí? Mostre-se!', pekinhas: 'Alguém aí quer um nariz de palhaço na cara? Apareça!', lucas: 'Essa sala tem iluminação péssima. Vou arrumar isso.', sheila: 'Prancheta na mão. Pronta para anotar o culpado.', matheus: 'Não gosto de escuro nem de servidor. Mas eu vou!', ana: 'Acordei de vez. Quem fez tudo isso vai pagar!' }],
    ],
  ];

  // ---------- Falas dos chefes ----------
  const BOSS_INTRO = {
    walter1: 'Walter mandou avisar: o senhor não tem hora marcada!',
    walter2: 'Agora é pessoal. Walter pediu pra eu te "orientar".',
    pcp1: 'Isso aí não estava no cronograma!',
    pcp2: 'Seu pedido foi replanejado... para nunca.',
    exped1: 'Caminhão não espera ninguém!',
    exped2: 'Cuidado com a carga frágil: você!',
    comercial1: 'Eu prometi o prazo? Não prometi nada! (prometi)',
    comercial2: 'Fecha comigo ou fecha o olho!',
    misto: 'Reunião de alinhamento: você é a pauta!',
    final: 'Seu chamado é muito importante para nós...',
  };
  const BOSS_DEFEAT = {
    walter1: 'Tá bom, tá bom... eu abro o chamado.',
    walter2: 'Fala pro Walter que eu... caí. De propósito.',
    pcp1: 'Erro #REF! no meu orgulho...',
    pcp2: 'Atualizando cronograma: derrota às 14h.',
    exped1: 'Esse pacote... era frágil...',
    exped2: 'Atenção: empilhador fora de operação.',
    comercial1: 'Prometo nunca mais... prometer.',
    comercial2: 'Meta... não batida. Me dá um desconto?',
    misto: 'Encerrando reunião. Ata: apanhamos.',
    final: 'Chamado... encerrado? Avalie meu atendimento...',
  };
  const VICTORY = [
    'Primeira reclamação resolvida. Faltam só mais um milhão.',
    'Fila zerada! Quer dizer... zerada de clientes bravos.',
    'Cronograma replanejado a murro: ficou ótimo.',
    'Chegamos ONTEM! Prazo cumprido, ninguém acredita.',
    'Galpão limpo. Só sobrou papelão e dignidade.',
    'Entrega concluída! Rastreio: "entregue ao destinatário (com socos)".',
    'Promessa cumprida: dessa vez, de verdade!',
    'Meta batida! A meta apanhou também.',
    'Reunião encerrada às 17h. Sem café, sem ata, com vitória!',
    'Chamado encerrado! Nota do atendimento: 10/10.',
  ];
  const VICTORY_HERO = {
    pekinhas: 'Nariz de palhaço: 1. Burocracia: 0.',
    lucas: 'Missão cumprida, com glitter e tudo!',
    sheila: 'Check na prancheta! Próximo item!',
    matheus: 'Sobrevivi! Alguém me traz um café?',
    ana: 'Agora sim, uma sonequinha merecida...',
  };

  // ---------- API ----------
  function resolve(line, charId) {
    const who = line[0]; let t = line[1];
    if (t && typeof t === 'object') t = t[charId] || t._;
    return { who: who === 'ME' ? (HERO[charId] || 'Herói').toUpperCase() : (WHO[who] || who).toUpperCase(), text: t };
  }
  function currentChar() { const s = G.Engine && G.Engine.scene; return (s && s.charId) || (G.Save && G.Save.data && G.Save.data.char) || 'pekinhas'; }

  G.Story = {
    HERO, WHO,
    introFor(i, charId) { charId = charId || currentChar(); return (INTRO[i] || INTRO[0]).map(l => resolve(l, charId)); },
    bossIntro: BOSS_INTRO, bossDefeat: BOSS_DEFEAT,
    victory(i, charId) { charId = charId || currentChar(); return VICTORY[i] + ' ' + (VICTORY_HERO[charId] || ''); },
    // Textos soltos
    intro: INTRO[0].map(l => resolve(l, 'pekinhas')),
    ending: [
      'O Gerente do Caos foi derrotado!',
      'O telefone do Pós-Vendas, pela primeira vez, ficou em silêncio.',
      'As filas andaram. Os prazos... bem, os prazos continuam mentirosos.',
      'Walter mandou um recado: "Foi mal, galera. Eu só queria um café".',
      'O PCP replanejou tudo para o ano que vem. De novo.',
      'A Expedição achou o caminhão. Estava na doca errada. Sempre está.',
      'O Comercial prometeu entregar um final feliz. Dessa vez, cumpriu!',
      'E os clientes? Todos avaliaram o atendimento com nota máxima.',
      'O Pós-Vendas está salvo... até a próxima segunda-feira.',
      'FIM — obrigado por jogar!',
    ],
    gameOver: ['Seu chamado foi encerrado sem resolução.', 'Protocolo do seu fracasso: #404.', 'Ficou na fila de espera... para sempre.', 'O cliente tinha razão (desta vez).', 'Você foi transferido para o setor errado.', 'Reinicie o sistema e tente novamente!', 'Sua ligação é muito importante para nós. Tente de novo!'],
    // credits.js mostra ~12 linhas em 22 s; mantenha curto.
    credits: [
      ['PÓS VENDAS: DÊ GAYME', ''],
      ['Game Design & Programação', 'Estúdio Pós Vendas'],
      ['Elenco', 'Pekinhas (Ricardo) · Lucas · Sheila · Matheus · Ana'],
      ['Vilões', 'Os Amigos do Walter · PCP · Expedição · Comercial'],
      ['Participação especial', 'O Gerente do Caos (como ele mesmo)'],
      ['Música e Efeitos', 'Sintetizados em tempo real (WebAudio)'],
      ['Nenhum cliente foi ferido', 'Só o orgulho deles'],
      ['Agradecimentos', 'A todos que já ouviram "seu chamado é importante"'],
      ['Obrigado por jogar!', ''],
    ],
  };
})();
