# Sprites (PÓS VENDAS: DÊ GAYME)

Todos os sprites são **pixels originais** recortados de `docs/ref-personagens.png` e `docs/ref-concept.png`
(nada foi redesenhado). Fundo removido por flood-fill a partir da borda (cor clara ou barreira de contorno escuro),
sombras/linhas amarelas/rótulos/mesa/caminhão removidos, ilhas pequenas limpas, borda erodida 1px.
Pré-visualização: `_contact.png` (todas as peças) e `_test.html` / `_test.png` (rigs animados).

Uso: `<script src="assets/sprites/manifest.js">` define
`G.SPRITE_MANIFEST`, `G.SPRITE_FACING`, `G.SPRITE_ALIAS`, `G.SPRITE_PLAYER_SCALE`.

Campos de cada entrada: `src, w, h, anchorX, anchorY` (pé/centro-inferior dentro da imagem; para objetos/logo é o centro),
`scaleHint` (escala sugerida num jogo 960x540; personagens jogáveis ~150px de altura), `group`, e `parts` nos 5 `*_idle`.

## Rig (cut-out) dos 5 jogáveis
`parts.{head,torso,legs,wings}` -> `{key, src, w, h, x, y, ax, ay, pivotX, pivotY, z}`
- `x,y`: canto sup. esq. da peça dentro do sprite completo; `ax,ay`: o mesmo relativo à âncora (pés).
- Posição da peça no mundo = `feetX + ax*s, feetY + ay*s` (s = escala). Pivô de rotação = `(pivotX,pivotY)` dentro da peça
  (cabeça = pescoço; torso = cintura; pernas = quadril; asas = ombro).
- `z` menor desenha primeiro. Cabeça/torso/pernas têm ~3-12px de sobreposição para não abrir frestas ao girar poucos graus.
- Lucas: `lucas_wings` (as duas asas numa peça, atrás do torso, pivô entre elas; gire +-0.06 rad). Pekinhas: pernas desenhadas
  na frente do torso (z=2). Matheus: pernas atrás (z=0).
- **Sem pernas**: `ana_idle` (cortada na cintura pela mesa) e `sheila_idle` (só cabeça + placa) -> só `head` e `torso`.
- `sheila_sign` = mãos + placa (sem cabeça). Versão sem placa: use `sheila_clipboard` / `sheila_hearteyes` (`G.SPRITE_ALIAS`).

## Chaves
Jogáveis (folha principal): pekinhas_idle lucas_idle sheila_idle matheus_idle ana_idle sheila_sign (+ *_head *_torso *_legs lucas_wings)
Poses dos cards/banner: pekinhas_thumbs lucas_arms sheila_clipboard sheila_hearteyes matheus_scared matheus_cheer ana_yawn
Poses pequenas (ataques/especiais, ~85-120px nativos, scaleHint ~1.54): pekinhas_throw lucas_throw sheila_spray matheus_throw ana_yawn_small
pekinhas_fury lucas_fairy sheila_sign_small matheus_toilet ana_scream boyfriend client_hit
Inimigos/chefes: client_1..4, boss_walter boss_pcp boss_exped boss_comercial, villain_silhouette
UI/objetos: logo nose_ball cream_jar perfume_bottle perfume_spray rainbow zzz poop_pile headphones keyboard gadget_box

## Limitações conhecidas
- Matheus (folha principal) está empurrando o caminhão: o corte na mão é limpo mas o contorno da ponta dos dedos foi refeito (anel de 2px).
- Ana: corpo cortado na altura da mesa (borda inferior reta). Sheila: só busto + placa.
- `lucas_fairy` perdeu as asas translúcidas amarelas (sem contorno no original); `perfume_spray` tem miolo transparente; `matheus_cheer` perde a ponta do cabelo à esquerda (cortada pelo vizinho no banner).
- Sprites das cards/ataques têm resolução baixa (arte pequena na folha de conceito); `scaleHint` já os compensa aproximadamente.
