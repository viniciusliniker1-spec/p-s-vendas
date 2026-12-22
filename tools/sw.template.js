/* Service worker do Pos Vendas: De Gayme. sw.js e GERADO: edite tools/sw.template.js e rode node tools/build-sw.mjs.
 * Guarda o jogo inteiro na instalacao e serve sempre do cache, para nunca misturar arquivos de versoes diferentes. */
const PREFIXO = 'pos-vendas-', CACHE = PREFIXO + '__VERSAO__';
const ARQUIVOS = __ARQUIVOS__;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('message', e => { if (e.data === 'atualizar') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const home = new URL(self.registration.scope).pathname, path = new URL(r.url).pathname;
  const alvo = r.mode === 'navigate' && (path === home || path === home + 'index.html') ? 'index.html' : r;
  e.respondWith(caches.open(CACHE).then(c => c.match(alvo, { ignoreSearch: true })).then(hit => hit || fetch(r)));
});
