# ARCHITECTURE — APIs reais (onda 1)
Tudo em `window.G`. Sem módulos ES. Ordem de carga em `index.html`. Coordenadas lógicas 960x540. Mundo: `x` (mundo), `y` (profundidade E posição dos pés na tela, faixa `scene.bounds` 340..515), `z` (altura do pulo). Y de tela = `y - z`.
Novos arquivos além do SPEC: `js/core/anim.js` (G.Anim), `js/systems/ai.js` (G.AI), `js/entities/enemy.js` (G.Enemy/G.Boss), `js/ui/ui.js` (G.UI), `manifest.json`.
Arquivos de ONDA 2 (substituir mantendo contrato): `characters.js, specials.js, enemies.js, bosses.js, levels.js, backgrounds.js, story.js`.

## G.U (engine.js)
`clamp, lerp, rand(a,b), randi, pick, sign, chance, dist, approach, easeOutCubic, easeInOut, easeOutBack, fmtTime, shuffle, hash, mulberry32`
Curvas MOTION.md: `peak75(p)`, `ease75(p)`, `remap75(p,p0)`.
`G.Camera.shake(intensidade, segundos)`. `G.Engine.setScene(nome, params, instant?)` (wipe com ease75), `G.Engine.register`, `G.Engine.isTouch`, `G.Engine.time`.

## G.Anim (anim.js) — toolkit de animação (use sempre!)
- `mk(x)`→`{x,v}`; `spring(s, alvo, k, damp, dt)`→s.x (follow-through; k 120-300, damp 8-18). Player expõe `p.hair.x`, `p.hair2.x` (molas já atualizadas: hair = atraso horizontal da velocidade, hair2 = atraso vertical).
- `phase(t, dur, out?)`→`{p, peak, ease, antic(0..1 acelerando), rec(0..1), phase:'antic'|'impact'|'recover'|'done'}` impacto em 75%. Player: `p.atkPh` (já atualizado durante `state==='attack'`), `p.atkDur`.
- `squashInit(e)`, `punch(e, amount)` (>0 achata, <0 estica), `squash(e, dt)` → atualiza `e.sx, e.sy` (volume preservado). Player/Enemy/Prop já aplicam `sx/sy` no render.
- `Trail(n)` (`push(x,y)`, `draw(ctx,cor,largura)`), `smear(ctx,x,y,vx,vy,fn,n,k)`, `Pool(make,reset)`, `breathe(t,speed,amp)`.

## G.D (draw.js)
`outlinedPath(ctx,fn,fill,lw,stroke) · outlinedEllipse(ctx,x,y,rx,ry,fill,lw,rot) · outlinedCircle(ctx,x,y,r,fill,lw) · outlinedRect(x,y,w,h,fill,lw) · outlinedRoundRect(x,y,w,h,r,fill,lw) · outlinedPoly(pts,fill,lw,closed) · outlinedStar(x,y,ro,ri,n,fill,lw,rot) · heart(x,y,s,fill,lw) · limb(ctx,x1,y1,x2,y2,width,color,ol) · eye(x,y,rx,ry,lx,ly,blink) · shadow(x,y,rx,ry,a) · vgrad(x,y,w,h,c0,c1) · text(ctx,str,x,y,{size,color,stroke,lw,align,baseline,shadow,rot,scale,alpha,maxW}) · wrap/paragraph · panel · bar(x,y,w,h,frac,color,{ghost,bg,lw}) · speech(x,y,w,h,text) · comicBurst(x,y,r,word,rot,fill) · shade(hex,amt) · hsl · INK/LW`.

## G.FX (fx.js) — coords: x mundo, y = Y DE TELA (já com z descontado)
`burst(x,y,{n,colors,speed,spread,angle,life,size,gravity,up,drag,grow,shape:'circle'|'rect'|'spark'|'star'})`, `text(x,y,str,{color,size,life,vy,stroke})`, `dmg(x,y,n)`, `ring(x,y,{r1,r2,life,color,lw,fill})`, `pow(x,y,palavra?,escala)`, `confetti(x,y,n,{speed,angle,spread,up})`, `clear()`. Partículas usam pool.

## G.Audio
`sfx(name)`: hit, hit2, bossHit, throw, jump, land, dodge, pickup, coin, heart, special, specialReady, enemyDeath, boom, bossAppear, victory, defeat, select, confirm, back, star, phone, tick, hurt. `music(id)` aceita QUALQUER string (faixas fixas: title, select, boss, ending, victory; outras geram faixa determinística por hash do id — ex.: `level.music`). `stopMusic()`, `setVolume(0..1)`, `mute(b)`, `toggleMute()`. Desbloqueio automático no 1º gesto. Tecla M = mudo.

## G.Save
`G.Save.data = {unlocked(1..10), stars{idx:n}, best{idx:score}, char, charChosen, volume, muted, ended}`, `set({...})`, `submit(idx, {score,stars})`, `totalStars()`.

## G.Input / G.Touch
`Input.down(a)`, `pressed(a)` (1 frame), `axisX()/axisY()` (analógico -1..1 já com zona morta; magnitude controla velocidade), `confirm()`, `click` ({x,y} lógico), `pointer`. Ações: left,right,up,down,jump,attack,special,dodge,pause,confirm,back.
**Touch** (`touch.js`): joystick FLUTUANTE na zona esquerda (46% da largura) — `#stickZone`; base aparece onde o polegar toca (raio = metade de `#stickBase`, zona morta 15%, rescala 0..1), preenche `Input.analog`. Botões DOM `.tbtn[data-act]` (attack/jump/dodge/special + `#tb-pause`) chamam `Input.vset(act,bool)`; hit-area ampliada (`::before`), feedback `.on`, `navigator.vibrate` via `G.Touch.buzz(ms)`. Segurar ATAQUE = auto-repeat (Player usa `Input.down('attack')`). Botão ESPECIAL mostra anel de energia (`--e`) e pulsa `.ready`. `G.Touch.show(bool)` (a engine chama conforme `scene.usesTouch`; a cena de jogo oculta em pausa/diálogo). `G.Touch.goFullscreen()` chamado em JOGAR/FASES (fullscreen + orientation.lock landscape; falhas ignoradas). Overlay "GIRE O CELULAR" em retrato (engine pausa). Menus 100% por toque (canvas pointer events). Sem hover.

## Cena de jogo (`G.Scenes.game`, params `{level:0..9, charId}`) — objeto `scene`
Campos: `player, enemies[], boss, projectiles[], allies[], props[], items[], controllers[], hazards[], camX, camMax, bounds{minY,maxY}, level, levelIndex, charId, bg, score, time, stats{kills,damageTaken,coins}, state('dialog'|'play'|'bossIntro'|'victory'|'defeat'), inputLocked`.
Métodos: `spawnEnemy(typeId,x,y,{strong,hpMul})`, `spawnBoss(typeId,x,y)`, `spawnItem(type,x,y)` (heart,battery,coin,cafe,estrela), `addProjectile(p)`, `addAlly(a)`, `addController(c)`, `freeze(s)` (hit-stop), `flash(cor,s)`, `slowmo(fator,s)`, `addScore(n)`, `banner(titulo,sub,dur,cor)`, `pushOut(entidade)`, `pause()/resume()`.
Fluxo de fase: waves `{at, lock, enemies:[{type,count,delay,strong,side:'l'|'r'}]}` — dispara quando `camX>=at` (lock trava a câmera em `at` até limpar; `delay` = s após o início da onda, inimigos do mesmo grupo espaçados 0.7s; máx. 8 vivos). Após a última onda e câmera no fim → `spawnBoss(level.boss, level.bossX)`. Ao morrer o chefe → vitória → `results` (estrelas: 1 concluir, +1 vida≥40%, +1 vida≥70% e combo≥8). `level.parTime`, `level.hpMul` opcionais. Enemies recebem escala por fase (`hp *= 1+0.09*idx`).
Desenho: lista ordenada por `y` (player, enemies, boss, props, items, projectiles, allies) chamando `render(ctx,t)`; allies sem `render` usam `draw(ctx,t)` com ctx transladado aos pés; controllers: `draw(ctx,t)` em mundo (por cima), `drawScreen(ctx,t)` em tela.
**Controller** (`scene.addController(c)`): `{update(dt), draw?(ctx), drawScreen?(ctx), done:false}` — o scene remove quando `done`/`remove`.

## Player (`G.Player`)
Estados: `idle, walk, run (mag>0.7), jump, fall, attack, special, hurt, dodge, victory, defeat`. Campos: `x,y,z,vx,vy,vz,facing,state,stateT,hp,maxHp,energy(0..100),energyLock,invuln,comboStep(0..2),atkDur,atkPh,walkT(fase da caminhada; sin(walkT*2) para ciclo),moveMag,flags{},buffs{turbo,star},hair,hair2,sx,sy,flash`.
Golpe: ao apertar, anima `atkDur = char.attackCooldown` (×0.65 turbo, ×1.3 finalizador step 2); no **75%** chama `char.basicAttack(p, scene, step)` (step 0,1,2 = finalizador). Combo window ~0.5s. Dano do jogador é multiplicado por `p.damageMul()` (poder do personagem, ×2 estrela) dentro de `Combat.hit`.
Pulo: agacha 0.07s (squash) → lança (stretch) → aterrissagem squash. Esquiva 0.4s com i-frames 0.42s, velocidade com `peak75`. Hurt: 0.38s + invuln 1s. Especial: `char.special(p, scene)` retorna um **controller**; o Player fica em `state='special'` (invulnerável, sem mover) até `controller.done`. Opções do controller: `allowMove`, `moveMul`, `vulnerable`. Energia zera ao usar; 4s de `energyLock`. Use `G.Specials.StubSpecial` como modelo (impacto HIT KILL em 75% da duração: `G.Combat.hitAll({damage:9999, hitKill:true,...})`).
Contrato de `char.draw(ctx,p,t)`: origem nos pés, já espelhado por `facing` e com sx/sy; deve tratar `p.state` (inclui 'run'), `p.stateT`, `p.walkT`, `p.atkPh`, `p.comboStep`, `p.flags`, `p.hair.x/hair2.x`, `p.z`. Previews usam `G.makeDummy()` (mesmos campos; `dummy:true`). Opcional: `char.previewFx`.

## Combat (`G.Combat`)
- `hit(target, {damage, source, dir, knockback, kz, status:{sleepy,stun}, hitKill, stagger(s), knockdown, type, stop, shake, pow, word, noEnergy, energy, raw, quiet, nosfx})` → bool. Aplica `target.takeHit`, números, pow, sfx, hit-stop, shake, energia (+3/hit, +6 kill), combo, score. HitKill: inimigo comum morre; chefe leva `HITKILL_BOSS_DAMAGE` (25% do HP máx) e nunca morre.
- `overlap(box{x,y,rx,depth,z,zTol}, target)`; `hitArea(box, opts, owner)`; `hitAll(opts, owner, filter)` (tudo na tela); `targets('player'|'enemy')`.
- `shoot({...})` / `new G.Combat.Projectile({x,y,z,vx,vy,vz,gravity,bounce, owner:'player'|'enemy', w(meia largura), depth, zTol, damage, pierce(n atravessar), life, maxDist, returnTo(entidade → bumerangue, `backSpeed`), hitInterval(multi-hit por alvo), knockback, kz, status, type, source, hit:{extra}, draw(ctx,pr,t) (origem = posição VISUAL do projétil, isto é (x, y−z), já espelhado por pr.dir), onHit(pr,t), onUpdate(pr,dt), onDie(pr)})`.
- `combo{count,timer,max}`, `addEnergy(n)`, `registerHit()`.

## Enemy / Boss (enemy.js)
`G.EnemyTypes[id] = {id,name,maxHp,speed,damage,score,radius,height,init?(e,scene),draw(ctx,e,t),ai(e,scene,dt)}` — `ai` roda a cada frame quando o inimigo não está hurt/stunned/morto; defina `e.vx,e.vy` (px/s) — a base integra, limita à arena, empurra de props, aplica sono (×0.35 vel., cancela ataque, DOT) e stun. Campos: `e.state ('idle','walk','windup','attack','recover','hurt','stun','dead')`, `stateT, walkT, facing, hp, maxHp, speed, damage (já escalados), strong, cd{} (cooldowns decrementados automaticamente), a{} (armazenamento livre da IA), atk (ataque atual), status{sleepy,stun}, superArmor, scale, tint`. `e.canAttack()`, `e.cancelAttack()`, `e.setState`. Draw: origem nos pés, já espelhado; use `G.AI.phase(e)` para animar telegraph. Base desenha "!" em `windup`, "Zzz", estrelas de stun, barra de HP, flash branco, morte com arremesso+giro+puff.
`G.BossTypes[id] = {id,name,title,group,maxHp,speed,damage,score,radius,height,phases:[frações de HP],intro,defeatLine,draw,ai,onPhase?(b,s,i),onZeroHp?(b,s)→true cancela a morte (ex.: etapas do vilão final: reponha b.hp), noStagger?}`. `G.Boss` = Enemy com super armor, entrada (`introT`, invulnerável, desliza com ease75; x inicial = x+260), stagger acumulado (14% do HP em 1.6s → stun 0.9s), `b.phase` (índice), barra no HUD, balão com `intro`/`defeatLine`. A cena mostra banner e toca música 'boss'.

## G.AI (ai.js)
`player(s)`, `face(e,t)`, `dist`, `ready(e,nome)`, `setCd`, `moveTo(e,x,y,speed,{stopX,stopY})`, `approach(e,alvo,speed,{stopX,side,stopY})`, `retreat`, `keepDistance(e,alvo,min,max,speed)`, `wander(e,dt,speed)`.
Ataque com telegraph: `start(e,nome,windup,active,recover?)` (recover padrão = windup/3 ⇒ impacto em 75% do total) → a cada frame `ph = tick(e,dt)` devolve `'windup'|'impact'(1 frame)|'active'|'recover'|'end'|null` e já ajusta `e.state`/zera velocidade; em `'impact'` cause o dano: `meleeHit(e,s,{rx,ox,ry,damage,knockback,kz,once})` ou `fire(e,s,{speed,damage,draw,...})` (projétil inimigo mirado). `phase(e)` → fase para o draw. Prontos: `melee(e,s,dt,cfg)` (perseguir + windup + golpe; cfg `{range,ry,windup,active,recover,cooldown,hitRx,hitOx,knockback,kz,stopX,lunge,multiHit,speed,damage}`) e `ranged(e,s,dt,cfg)` (manter distância + atirar; cfg `{min,max,windup,cooldown,speed,draw,...}`). Cooldown de ataque: `e.cd.attack`.

## Fases / fundos / props
`G.Levels[i] = {id,name,subtitle,bg,music,length,intro[],tutorial,waves[],props[],hazards[],boss,bossX,parTime}`. `props: {type,x,y,breakable,hp,drop(true|'heart'|…),solid,w,d,h}` (padrão: não-quebrável = sólido). `G.Backgrounds[id]={drawFar,drawMid,drawFloor,drawFront?,props:{tipo:fn(ctx,prop,t)},hazards:{tipo:fn}}` (far/mid/floor em coords de TELA com parallax por camX; chão y 300..540; props com origem nos pés; padrões em `G.PropDefaults`: caixa,palete,barril,planta,impressora,empilhadeira). Hazard: `{type,x,y,w,d,damage,interval}`.

## Debug
`G.debug = {startLevel(i,charId), killAll(), setEnergy(n), godMode(b), skipDialog(), unlockAll(), scene()}`.

## Lacunas conhecidas (onda 1)
Personagens/inimigos/chefes/fundos são stubs visuais; especiais = explosão HIT KILL genérica; sem mira vertical; sem estágios no chefe final; sem cutscenes além do diálogo inicial.
