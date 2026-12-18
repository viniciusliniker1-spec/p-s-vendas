# Sprites — nota

Sprites recortados dos PNGs de referência (pixels originais) em `assets/sprites/`.
Manifesto: `assets/sprites/manifest.js` (`G.SPRITE_MANIFEST`, `G.SPRITE_FACING`, `G.SPRITE_ALIAS`, `G.SPRITE_PLAYER_SCALE`).
Detalhes, rig (head/torso/legs/wings), pivôs e limitações: `assets/sprites/README.md`. Prévia: `assets/sprites/_contact.png`, `_test.html`.

## Pernas desenhadas (Ana e Sheila) — corpo inteiro
Ana (`ana_idle`) estava cortada na mesa e Sheila (`sheila_clipboard`) na cintura; as **pernas/quadril/barra da blusa foram desenhadas**
(SVG renderizado com Playwright, supersample 4x, traço preto ~5px na Ana / ~3px na Sheila no tamanho nativo, cores de jeans/camisa/tênis
amostradas das poses pequenas). O corpo de cima são os pixels originais (borda do corte erodida 4px/2px e coberta pela blusa desenhada, sem emenda).
Esses arquivos são **desenhados, não recortados** — se quiser regenerar a partir de ref nova, refaça pelo script (não está no repo).

Novos arquivos em `assets/sprites/`:
- `ana_body_full.png` (351x497) = ana_idle + pernas; `ana_legs.png` (120x170, quadril+jeans+tênis, posição x136,y327 no corpo); `ana_torso_full.png` (ana_torso + quadril, 351x430);
  `ana_leg_l.png` / `ana_leg_r.png` (pernas separadas, pivô do quadril).
- `sheila_body_full.png` (209x248) = sheila_clipboard + continuação da camisa/prancheta + pernas; `sheila_legs.png`; `sheila_head2.png` (cabeça+rabo, 150x113) e
  `sheila_torso2.png` (corpo sem cabeça, com quadril, 205x131; sobreposição de 8px no pescoço); `sheila_leg_l.png` / `sheila_leg_r.png`.
  Escala nativa da Sheila é a da card (clipboard), por isso `scaleHint` ~0.605.
- Manifest (bloco adicionado no FIM de `manifest.js`, só aditivo): chaves `ana_full`, `sheila_full` (com `parts.{head,torso,legs}` + `legParts.{leg_l,leg_r}`),
  `ana_legs`, `ana_torso_full`, `ana_leg_l/r`, `sheila_legs`, `sheila_head2`, `sheila_torso2`, `sheila_leg_l/r`; aliases `ana_idle_full`, `sheila_idle_full`.
  Âncora = centro-inferior dos pés. Use `parts.legs` (estática, z=0) **ou** `legParts.leg_l/leg_r` (balanço, pivô no quadril; z=0), nunca os dois juntos.
- Verificação visual: comparação dos 5 jogáveis + tira de caminhada com pernas balançando (feitas fora do repo, em scratchpad).
