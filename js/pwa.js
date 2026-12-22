/* G.PWA: service worker, botao de instalar e aviso de versao nova. */
(function () {
  const G = window.G = window.G || {}, $ = id => document.getElementById(id);
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let ask = null, waiting = null, reload = false;
  const P = G.PWA = {
    installed: () => navigator.standalone === true || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches) && !document.fullscreenElement,
    /** O botao so aparece quando da para instalar; o aviso de versao, so no menu (nunca no meio da luta). */
    refresh() {
      const b = document.querySelector('[data-go=install]'); if (b) b.hidden = P.installed() || !(ask || ios);
      $('upd').hidden = !(waiting && G.Screens.open === 'title');
    },
    async install() {
      if (!ask) return G.Screens.go('install', {});
      const e = ask; ask = null; e.prompt(); await e.userChoice.catch(() => { }); P.refresh();
    },
    steps: () => ['Abra esta página no <b>Safari</b> e toque em <b>Compartilhar</b> (quadrado com seta para cima).', 'Role a lista e escolha <b>Adicionar à Tela de Início</b>.', 'Toque em <b>Adicionar</b> e abra o jogo pelo ícone.'],
    init() {
      addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; P.refresh(); });
      addEventListener('appinstalled', () => { ask = null; P.refresh(); });
      if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
      const sw = navigator.serviceWorker;
      sw.addEventListener('controllerchange', () => { if (reload) location.reload(); });
      $('updGo').addEventListener('click', () => { reload = true; waiting.postMessage('atualizar'); });
      const ready = w => { if (sw.controller) { waiting = w; P.refresh(); } };
      sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
        if (reg.waiting) ready(reg.waiting);
        reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
      }).catch(() => { });
      if (navigator.storage && navigator.storage.persist && P.installed()) navigator.storage.persist().catch(() => { });
    }
  };
  P.init();
})();
