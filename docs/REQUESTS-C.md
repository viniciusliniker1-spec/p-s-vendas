# Pedidos de core (agente C)
1. game.js: suportar `level.bossDialog` (linhas {who,text}) antes de spawnBoss, e usar `G.Story.victory(levelIdx, charId)` na tela de resultados (frase de vitoria). Dados prontos em G.Story.
2. game.js: hazards sao desenhados antes da lista ordenada por y (veiculos ficam atras de personagens/props). Opcional: `hazard.front=true` desenhado depois.
3. game.js banner de inicio de fase ('FASE N') duplica o cartao de titulo do dialogo (bgkit.titleCard); pode ser removido/encurtado.
4. Chefe final: usar G.FINAL_BOSS_REVEAL (name/title/quote/revealLines/stageLines/defeatLine) e G.Story.bossIntro/bossDefeat nos tipos de chefe.
