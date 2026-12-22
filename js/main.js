/* Inicio: carrega sprites com progresso e abre o titulo. */
(function () {
  const G = window.G, bar = document.getElementById('loadF');
  G.Audio.init(); G.Screens.init(); G.Touch.init(); G.Engine.init();
  if (document.fonts && document.fonts.load) document.fonts.load('400 24px "Lilita One"').catch(() => { });
  const iv = setInterval(() => { bar.style.width = (G.Sprites.total ? G.Sprites.done / G.Sprites.total * 100 : 0) + '%'; }, 60);
  G.Sprites.load(() => { clearInterval(iv); document.getElementById('load').remove(); G.Screens.show('title'); });
  G.debug = { scene: () => G.Engine.scene, godMode(b) { G.debugGod = !!b; }, unlockAll() { G.Save.set({ unlocked: 10 }); } };
})();
