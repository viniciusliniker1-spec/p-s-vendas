# PÓS VENDAS: DÊ GAYME — Especificação técnica (contrato entre agentes)

Jogo arcade 2D beat 'em up (estilo "belt-scroller": plano de combate com profundidade Y limitada,
câmera lateral). Humor de desenho animado, satírico, corporativo. Textos do jogo em português (pt-BR).
Referências visuais: `docs/ref-personagens.png` e `docs/ref-concept.png` (LEIA AS IMAGENS).

## Regras técnicas gerais
- HTML5 Canvas 2D + JavaScript puro, SEM dependências externas, SEM ES modules, SEM fetch de assets.
  Deve abrir com duplo clique em `index.html` (file://) e funcionar offline.
- Todos os arquivos JS usam o namespace global `window.G` (`const G = window.G = window.G || {};`).
  Cada arquivo registra o que define em `G`. Ordem de carga definida no `index.html`.
- Resolução lógica fixa 960x540, canvas escalado para caber na tela (letterbox), `devicePixelRatio` respeitado.
- Toda a arte é desenhada proceduralmente em Canvas (formas + contornos pretos grossos, ~3-4px,
  cores vibrantes, cabeças grandes/caricatas). Nada de emojis como personagem.
  Os desenhos ficam isolados em funções `draw*` para poderem ser trocados por spritesheets depois.
- Áudio 100% sintetizado via WebAudio (SFX + música procedural por fase). Volume e mudo.
- Código comentado, em módulos coesos. Sem erros no console.
- Humor cartunesco, nunca gráfico/realista. Nada sexual. Brincadeira entre colegas, não ofensivo.

## Estrutura de arquivos
```
index.html
css/style.css
js/core/engine.js      G.Engine (loop fixed-timestep 60Hz, cenas), G.U (utils), G.Camera (shake/scroll)
js/core/input.js       G.Input (teclado + toque; estado held/pressed por ação)
js/core/draw.js        G.D (helpers de desenho cartoon: outline shapes, texto arcade, barras, gradientes)
js/core/fx.js          G.FX (partículas, textos flutuantes de dano, flashes, ondas, "POW!" etc)
js/systems/audio.js    G.Audio (sfx(name), music(trackId), stopMusic, setVolume, mute)
js/systems/save.js     G.Save (localStorage: fases liberadas, estrelas, recordes, personagem, volume)
js/systems/combat.js   G.Combat (Projectile, hitbox, applyDamage, combos, score, energia especial)
js/entities/entity.js  G.Entity (base: x, y(chão/profundidade), z(altura do pulo), vx, vy, vz, hp, facing, state, timers)
js/entities/player.js  G.Player (controle, estados, pulo, esquiva c/ invencibilidade, combo, especial)
js/entities/characters.js  G.Characters[id]  (dados + draw + attack + special)  <- ONDA 2 (agente A)
js/entities/specials.js    implementações dos 5 especiais                       <- ONDA 2 (agente A)
js/entities/enemies.js     G.EnemyTypes[id] + IA                                 <- ONDA 2 (agente B)
js/entities/bosses.js      G.BossTypes[id] + padrões                              <- ONDA 2 (agente B)
js/entities/items.js       G.Items (coração, bateria, moeda, raro: café turbo/estrela)
js/levels/levels.js        G.Levels[0..9] (definição das fases)                  <- ONDA 2 (agente C)
js/levels/backgrounds.js   G.Backgrounds[id] (render parallax + props/obstáculos) <- ONDA 2 (agente C)
js/levels/story.js         textos de intro/cutscene/final/créditos              <- ONDA 2 (agente C)
js/ui/hud.js               HUD
js/ui/touch.js             controles virtuais mobile (D-pad/analógico + 4 botões)
js/scenes/*.js             title, select, levels, howto, credits, game, pause (overlay), results, gameover, ending
js/main.js                 bootstrap
```

## Contratos (interfaces) — NÃO quebre sem atualizar este arquivo
### Personagem jogável: `G.Characters[id]`, ids: `pekinhas, lucas, sheila, matheus, ana`
```js
G.Characters.pekinhas = {
  id, name: 'Pekinhas', realName: 'Ricardo', color: '#hex', tagline,
  stats: { speed: 0..1, range: 0..1, power: 0..1, hp: number }, // usados na seleção e em Player
  maxHp, moveSpeed, // px/s
  basicName, basicDesc, specialName, specialDesc, specialty,
  attackCooldown,   // s
  draw(ctx, p, t),  // desenha o personagem em (0,0)=pés, já transladado/espelhado pelo Player; p = player ou "dummy" {state, stateT, facing, flags}
  drawPortrait(ctx, x, y, size, t), // retrato para HUD/seleção
  basicAttack(p, scene),   // cria projéteis/hitboxes via G.Combat
  special(p, scene),       // inicia o especial (pode criar um "SpecialController" que roda N segundos)
};
```
Estados de animação do Player (`p.state`): `idle, walk, run, jump, fall, attack, special, hurt, dodge, victory, defeat`.
`p.stateT` = tempo no estado. `p.flags` livre para o personagem (ex: `noseOut`, `fury`, `heartEyes`, `flying`).

### Inimigo: `G.EnemyTypes[id]` ids: `irritado, impaciente, reclamao, confuso, insistente, vip` (+ variantes "fortes" via multiplicador)
```js
{ id, name, maxHp, speed, damage, score, radius, draw(ctx, e, t), ai(e, scene, dt) }
```
Instanciar: `scene.spawnEnemy(typeId, x, y, opts)`. Efeitos de status suportados pela base: `e.status.sleepy` (lento, não ataca, dano por tempo), `e.status.stun`.

### Chefe: `G.BossTypes[id]`
`walter1, walter2, pcp1, pcp2, exped1, exped2, comercial1, comercial2, misto, final`
```js
{ id, name, title, group, maxHp, phases?, draw(ctx, b, t), ai(b, scene, dt), intro: 'fala de entrada', defeatLine }
```
Instanciar: `scene.spawnBoss(typeId, x, y)`. HUD mostra a barra do chefe automaticamente (`scene.boss`).
Especiais HIT KILL matam inimigos comuns instantaneamente; em chefes causam dano massivo (`G.Combat.HITKILL_BOSS_DAMAGE` = ~25% hp máx), nunca kill.

### Fase: `G.Levels[i]`
```js
{ id: 1..10, name, subtitle, bg: 'backgroundId', music: 'trackId', length: px,
  intro: [linhas de diálogo], tutorial?: bool,
  waves: [ { at: x da câmera que dispara, lock: true /*trava câmera até limpar*/, enemies: [{type, count, delay, strong?}] } ],
  props: [ {type:'caixa'|'palete'|'empilhadeira'|..., x, y, breakable?, drop?} ],
  hazards?: [...], boss: 'bossTypeId', bossX }
```
### Fundo: `G.Backgrounds[id] = { drawFar(ctx,camX,t), drawMid(ctx,camX,t), drawFloor(ctx,camX,t), drawFront?(ctx,camX,t), props: {type: drawFn} }`

### Cena de jogo (`scene`) expõe para os módulos
`scene.player, scene.enemies[], scene.boss, scene.projectiles[], scene.allies[], scene.props[], scene.items[]`,
`scene.camX`, `scene.bounds {minY, maxY}` (faixa de profundidade do chão, ex 330..520),
`scene.spawnEnemy, scene.spawnBoss, scene.spawnItem(type,x,y), scene.addProjectile(p), scene.addAlly(a),`
`scene.addController(obj)` (objetos com `update(dt)`, `draw(ctx)`, `done` — usados por especiais/cutscenes),
`scene.freeze(seconds)` (hit-stop), `scene.flash(color, s)`, `G.Camera.shake(intensity, s)`, `scene.slowmo(factor, s)`.

### Combate (`G.Combat`)
- `G.Combat.hit(target, {damage, source, knockback, hitKill, status, type})` — aplica dano, números flutuantes, knockback, sfx, hit-stop curto, morte.
- Colisão: alvo é atingido se sobreposição em X (caixa) E `|y_alvo - y_hit| < profundidade (~28px)`. Z (pulo) ignora ataques terrestres de inimigos se alto o bastante.
- Projétil genérico: `new G.Combat.Projectile({x,y,z,vx,vy,owner:'player'|'enemy', w,h,depth, damage, pierce, life, returnTo?, draw(ctx,pr,t), onHit})`.
- Energia especial 0..100: +acerto, +kill, +combo, +item bateria. Cheia => pode usar especial. Depois do uso: cooldown (~4s) antes de começar a recarregar.
- Combo: contador zera após 2s sem acerto. Mostra "COMBO xN" e dá bônus.

### Pontuação/resultados
Pontos: kill, chefe, combo, tempo, sem dano, itens. Tela de resultados: pontuação, inimigos derrotados, tempo, maior combo, vida restante, 1-3 estrelas. Salva melhor resultado por fase e libera a próxima.

### Controles
PC: A/← D/→ W/↑ S/↓ mover; Espaço pular; J atacar; K especial; L esquiva; ESC pausa; Enter confirma.
Mobile: analógico à esquerda; botões PULO, ATAQUE, ESPECIAL, ESQUIVA à direita (grandes); botão pausa. Detectar toque e mostrar automaticamente.

## Elenco (resumo — detalhes visuais nas imagens)
- PEKINHAS (Ricardo), principal: palhaço, peruca azul encaracolada, nariz vermelho, gola branca de babados, camisa amarela, suspensórios vermelhos, botões vermelhos, calça azul larga, sapatos vermelhos enormes, luvas brancas. Velocidade alta, alcance médio, dano em área.
  Básico NARIZ DE PALHAÇO (bumerangue, perfura, volta). Especial REAGE!: telefone toca (balão "TRIIIM"), atende, cara de fúria, flash/impacto na tela, aura vermelha, chuva de peças industriais (engrenagens, parafusos, motores, teclados, headsets, chaves) em área => HIT KILL.
- LUCAS: pele morena, barba e cabelo cacheado escuros, óculos quadrados, collant rosa, tutu rosa, asas vermelhas, sapatilhas rosa. Velocidade média, alcance longo, mágico.
  Básico COSMÉTICOS (cremes/perfumes/batons sortidos, médio-longo, pode perfurar 2). Especial TRANSFORMAÇÃO EM FADA: luz rosa, flutua, varinha, purpurina => HIT KILL em área, voa por alguns segundos.
- SHEILA: rabo de cavalo castanho, óculos grandes, camisa laranja, calça azul, prancheta. Velocidade média, alcance curto, invocação.
  Básico BORRIFADA DE PERFUME (nuvem rosa de curto alcance, multi-hit). Especial PROCURA-SE NAMORADO: ergue placa, olhos de coração, musiquinha romântica, surge o "Namorado" (senhor grisalho caricato de terno marrom, bengala/flor) que persegue e elimina (HIT KILL) inimigos por ~8s.
- MATHEUS: cabelo escuro bagunçado, barba por fazer, olhos enormes assustados, camiseta verde, calça azul, sapatos marrons. Velocidade média, alcance longo, projéteis.
  Básico ARCO-ÍRIS (projétil colorido em leve curva, perfura). Especial INTOXICAÇÃO: acha marmita suspeita, come, cara muda, barriga ronca ("GROOOOL" + tremor), lança "sujeira" cartunesca (montinhos marrons com moscas, nuvens verdes) em área => HIT KILL.
- ANA: pele morena, cabelo longo castanho-escuro ondulado, sem óculos, blusa rosa, chapéu de aniversário. Velocidade baixa, alcance médio, controle de multidão.
  Básico BOCEJO (onda com "Zzz": inimigos ficam sonolentos — lentos, sem atacar, dano ao longo do tempo). Especial SUPER GRITO: tela treme, inspira, boca gigante, onda sonora enorme atravessa a tela => HIT KILL.

Inimigos (clientes): irritado (corre e soca), impaciente (rápido, golpes rápidos, bate o pé/relógio), reclamão (atira balões "RECLAMAÇÃO!"/"PROCON!"/"CADÊ MEU PEDIDO?"), confuso (anda em zigue-zague, ponto de interrogação), insistente (mais vida, celular na orelha, "ALÔ?"), VIP (terno, óculos escuros, forte e agressivo).
Chefes: Amigos do Walter (óculos escuros, terno preto), Colegas do PCP (barba, headset, notebook — planilhas/Gantt), Colegas da Expedição (capacete laranja, colete refletivo — caixas, empilhadeira), Comercial (terno, gravata, sorriso vendedor — contratos, metas, promessas). Fase 9: chefe misto (os 4 juntos, revezando). Fase 10: vilão final silhueta com olhos vermelhos "?" — só revelado na luta (identidade revelada: "O SISTEMA / O DONO DO ERP"? escolha do agente C+B em conjunto: definir em `G.FINAL_BOSS_REVEAL` em story.js; sugestão: "O GERENTE DO CAOS — 'Seu chamado é muito importante para nós'"), batalha em 3 etapas.

## PRIORIDADE: MOBILE-FIRST (decisão do usuário)
O jogo é principalmente para CELULAR em paisagem. Joystick analógico flutuante à esquerda (aparece onde o polegar toca, zona morta, intensidade = andar/correr), botões grandes em arco à direita (ATAQUE maior; segurar = repetir combo; ESPECIAL com anel de energia), aviso "Gire o celular" em retrato, safe-areas, sem zoom/scroll. Todos os efeitos e a arte precisam ser legíveis numa tela de ~6" e performar bem em celulares intermediários (sem shadowBlur pesado em loops, DPR máx 2). Inimigos/chefes devem dar sinais visuais claros (telegraph) antes de atacar, porque no toque a reação é mais lenta.

## ANIMAÇÃO
Obrigatório seguir `docs/MOTION.md` (curva com pico em 75%, antecipação→impacto→recuperação, squash & stretch, follow-through, toolkit G.Anim).


## Nota (onda 1)
Arquivos adicionados: `js/core/anim.js` (G.Anim), `js/systems/ai.js` (G.AI), `js/entities/enemy.js` (G.Enemy/G.Boss), `js/ui/ui.js` (G.UI), `manifest.json`. Contratos inalterados; `char.basicAttack(p, scene, step)` ganhou o 3o argumento (combo 0..2) e `char.special` retorna um controller. Ver ARCHITECTURE.md.

## ARTE = IMAGENS ORIGINAIS DO USUÁRIO (decisão do usuário, prevalece sobre o resto)
Os personagens, inimigos, chefes e vilão usam os PIXELS das imagens de referência, recortados em PNG transparente em `assets/sprites/`
(lista em `assets/sprites/manifest.js` -> `G.SPRITE_MANIFEST`). Proibido redesenhar ou substituir por versões genéricas.
Animação = procedural sobre o sprite (bob, squash & stretch, inclinação, rotação, rig recortado cabeça/tronco/pernas/asas, troca entre poses existentes),
seguindo `docs/MOTION.md`. Desenho procedural só para efeitos, projéteis, cenários e personagens que não existem nas imagens (ex.: variações de cor de clientes, partes faltantes).
