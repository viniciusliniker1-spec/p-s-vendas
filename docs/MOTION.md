# Guia de animação — PÓS VENDAS: DÊ GAYME
Regras obrigatórias para TODA animação do jogo (personagens, inimigos, chefes, especiais, UI, transições).
Derivadas das skills de motion do usuário: "curva de keyframes com pico em 75%" e "Cinetic" (direção de movimento).

## 1. Curva padrão: pico em 75%
Todo movimento com começo e fim (golpe, especial, entrada de chefe, banner, botão, transição de tela, estrelas da tela de resultados)
tem sua MAIOR intensidade em 75% da duração: subida suave (ease-in) e descida curta (ease-out).
Implementar em `G.U` (engine.js) e USAR em vez de lerp linear:
```js
// p: 0..1 -> intensidade 0..1..0 com pico em 0.75
G.U.peak75 = p => p <= 0.75 ? Math.sin(p/0.75*Math.PI/2)**2 : Math.cos((p-0.75)/0.25*Math.PI/2)**2;
// progresso acumulado 0..1 que chega "quase lá" em 75% (para posições/escala de entrada)
G.U.ease75 = p => p <= 0.75 ? 0.92*Math.sin(p/0.75*Math.PI/2)**2 : 0.92 + 0.08*Math.sin((p-0.75)/0.25*Math.PI/2);
G.U.remap75 = (p, p0) => p <= p0 ? p/p0*0.75 : 0.75 + (p-p0)/(1-p0)*0.25; // move um pico existente em p0 para 0.75
```
Aplicação prática (a 60 fps, cada golpe tem 3 fases):
- **Antecipação (0–75%)**: preparação legível que acelera (recuo do braço, agachar, carregar). É também o "telegraph" dos inimigos.
- **Impacto (≈75%)**: frame de maior intensidade = hitbox ativa, squash/stretch máximo, flash, hit-stop (3–6 frames), shake, SFX no MESMO frame.
- **Recuperação (75–100%)**: curta, com overshoot pequeno e assentamento.
Especiais longos seguem a mesma lógica na escala macro: a sequência cresce (telefone toca → atende → fúria) e a explosão HIT KILL acontece em 75% da cutscene; os 25% finais são resolução (pose, partículas caindo, texto "HIT KILL!").
Telas de resultado/vitória: a estrela mais importante (3ª) e o número final do score aterrissam em 75% da animação.

## 2. Movimento fluido (cartoon)
- Animação procedural por tempo contínuo (dt), nunca saltos de pose: interpolar ângulos de membros, escala e offset entre poses-chave com as curvas acima.
- **Squash & stretch** no pulo (agacha antes, estica subindo, achata na aterrissagem), nos impactos e nos inimigos atingidos. Preservar volume (sx*sy≈1).
- **Respiração/idle**: bob sutil 1–2px, piscar, cabelo/asas/peruca com atraso (follow-through / overlapping action) — partes secundárias seguem a principal com 2–6 frames de atraso (mola amortecida).
- **Cada elemento tem seu próprio onset, ponto mais rápido e chegada** — nada se move em bloco. Ex.: no especial do Lucas, asas abrem antes, corpo sobe depois, brilho chega por último.
- **Smear/rastro direcional** em golpes rápidos e projéteis (rastro com alpha decrescente ou forma esticada no sentido do movimento), em vez de motion blur caro.
- Andar/correr: ciclo de pernas e braços em oposição; velocidade do ciclo proporcional à velocidade real (joystick analógico) — sem "patinar".
- Hurt: recuo + flash branco 2 frames + olhos/expressão de dor; Morte: arremesso em arco, piscar, sumir em "puff" cartoon.
- Transições entre cenas: saída rápida, entrada com o pico em 75% (wipe/íris/zoom), nunca corte seco sem intenção.

## 3. Ritmo e leitura (Cinetic)
- Tudo deve ser legível no celular de ~6", sem som: silhuetas claras, uma ação principal por vez em destaque, texto curto (1–5 palavras: "REAGE!", "HIT KILL!", "COMBO x8").
- Som e imagem juntos: o ataque do SFX coincide com o frame de impacto; a preparação pode ter um som curto antes. Alguns movimentos ficam em silêncio para dar contraste.
- Não deixar tela "morta": em cutscenes de especial (≤1,6s com o jogo em slowmo/pausa) sempre há 2–3 desenvolvimentos visuais em sequência.
- Depois de um pico intenso, um respiro curto e limpo (o jogador precisa ler o resultado).
- Tempo em segundos, decisões discretas em frames inteiros de 60 fps.

## 4. Desempenho
Sem shadowBlur em loops, sem alocações por frame em partículas (pool), DPR máx 2. Fluidez > quantidade de efeitos.
