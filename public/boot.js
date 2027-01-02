// Runs before the first paint, so the page never flashes the wrong theme or layout.
(function () {
  var root = document.documentElement;
  var choice = null;
  // Only for this visit. Earlier versions kept it for good, which stopped the live sky.
  try { choice = sessionStorage.getItem('theme'); localStorage.removeItem('theme'); } catch { /* storage blocked */ }
  // Light by day and dark at night. The real sunrise and sunset are kept from an earlier page.
  var sun = [6.25, 18.25];
  try { sun = JSON.parse(sessionStorage.getItem('sun')) || sun; } catch { /* storage blocked */ }
  var now = new Date();
  var hour = now.getHours() + now.getMinutes() / 60;
  root.dataset.theme = choice || (hour >= sun[0] && hour < sun[1] ? 'light' : 'dark');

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
