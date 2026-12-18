// Service worker — Pós Vendas: Dê Gayme (PWA offline)
// Estratégia: pré-cache do jogo inteiro na instalação; depois, cache-first com
// atualização em segundo plano (stale-while-revalidate). Bump CACHE ao publicar mudanças.
const CACHE = 'pos-vendas-v2';
const ASSETS = ["assets/sprites/ana_body_full.png", "assets/sprites/ana_head.png", "assets/sprites/ana_idle.png", "assets/sprites/ana_leg_l.png", "assets/sprites/ana_leg_r.png", "assets/sprites/ana_legs.png", "assets/sprites/ana_scream.png", "assets/sprites/ana_torso.png", "assets/sprites/ana_torso_full.png", "assets/sprites/ana_yawn.png", "assets/sprites/ana_yawn_small.png", "assets/sprites/boss_comercial.png", "assets/sprites/boss_exped.png", "assets/sprites/boss_pcp.png", "assets/sprites/boss_walter.png", "assets/sprites/boyfriend.png", "assets/sprites/client_1.png", "assets/sprites/client_2.png", "assets/sprites/client_3.png", "assets/sprites/client_4.png", "assets/sprites/client_hit.png", "assets/sprites/cream_jar.png", "assets/sprites/gadget_box.png", "assets/sprites/headphones.png", "assets/sprites/keyboard.png", "assets/sprites/logo.png", "assets/sprites/lucas_arms.png", "assets/sprites/lucas_fairy.png", "assets/sprites/lucas_head.png", "assets/sprites/lucas_idle.png", "assets/sprites/lucas_legs.png", "assets/sprites/lucas_throw.png", "assets/sprites/lucas_torso.png", "assets/sprites/lucas_wings.png", "assets/sprites/manifest.js", "assets/sprites/matheus_cheer.png", "assets/sprites/matheus_head.png", "assets/sprites/matheus_idle.png", "assets/sprites/matheus_legs.png", "assets/sprites/matheus_scared.png", "assets/sprites/matheus_throw.png", "assets/sprites/matheus_toilet.png", "assets/sprites/matheus_torso.png", "assets/sprites/nose_ball.png", "assets/sprites/pekinhas_fury.png", "assets/sprites/pekinhas_head.png", "assets/sprites/pekinhas_idle.png", "assets/sprites/pekinhas_legs.png", "assets/sprites/pekinhas_throw.png", "assets/sprites/pekinhas_thumbs.png", "assets/sprites/pekinhas_torso.png", "assets/sprites/perfume_bottle.png", "assets/sprites/perfume_spray.png", "assets/sprites/poop_pile.png", "assets/sprites/rainbow.png", "assets/sprites/sheila_body_full.png", "assets/sprites/sheila_clipboard.png", "assets/sprites/sheila_head.png", "assets/sprites/sheila_head2.png", "assets/sprites/sheila_hearteyes.png", "assets/sprites/sheila_idle.png", "assets/sprites/sheila_leg_l.png", "assets/sprites/sheila_leg_r.png", "assets/sprites/sheila_legs.png", "assets/sprites/sheila_sign.png", "assets/sprites/sheila_sign_small.png", "assets/sprites/sheila_spray.png", "assets/sprites/sheila_torso.png", "assets/sprites/sheila_torso2.png", "assets/sprites/villain_silhouette.png", "assets/sprites/zzz.png", "assets/ui/cover.jpg", "assets/ui/thumb.jpg", "css/style.css", "icons/icon-192.png", "icons/icon-512.png", "index.html", "js/core/anim.js", "js/core/draw.js", "js/core/engine.js", "js/core/fx.js", "js/core/input.js", "js/core/sprites.js", "js/entities/bosses.js", "js/entities/characters.js", "js/entities/enemies.js", "js/entities/enemy-anim.js", "js/entities/enemy.js", "js/entities/entity.js", "js/entities/items.js", "js/entities/player.js", "js/entities/prop.js", "js/entities/rig.js", "js/entities/specials.js", "js/levels/backgrounds.js", "js/levels/bgkit.js", "js/levels/hazards.js", "js/levels/levels.js", "js/levels/story.js", "js/main.js", "js/scenes/credits.js", "js/scenes/ending.js", "js/scenes/game.js", "js/scenes/gameover.js", "js/scenes/howto.js", "js/scenes/levels.js", "js/scenes/pause.js", "js/scenes/results.js", "js/scenes/select.js", "js/scenes/title.js", "js/systems/ai.js", "js/systems/audio.js", "js/systems/combat.js", "js/systems/save.js", "js/ui/hud.js", "js/ui/touch.js", "js/ui/ui.js", "manifest.json"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.status === 200) cache.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    )
  );
});
