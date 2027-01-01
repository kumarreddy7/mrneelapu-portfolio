// Runs before the first paint, so the page never flashes the wrong theme or layout.
(function () {
  var root = document.documentElement;
  var choice = null;
  try { choice = localStorage.getItem('theme'); } catch { /* storage blocked */ }
  root.dataset.theme = choice || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

  // The 3D view needs WebGL 2. Without it the page is a plain column of text.
  if (!root.hasAttribute('data-has-world')) return;
  var world = 'off';
  try {
    var context = document.createElement('canvas').getContext('webgl2');
    if (context) {
      world = 'on';
      var lose = context.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    }
  } catch { /* no WebGL */ }
  root.dataset.world = world;
})();
