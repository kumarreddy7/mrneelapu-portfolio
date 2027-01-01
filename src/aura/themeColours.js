// Reads the page's colours for use in the 3D scene. Painting one pixel turns
// any way of writing a colour into plain numbers.
export function readThemeColours() {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const style = getComputedStyle(document.documentElement);
  const read = (name) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = style.getPropertyValue(name).trim();
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return `rgb(${r}, ${g}, ${b})`;
  };
  return {
    light: document.documentElement.dataset.theme === 'light',
    background: read('--bg'),
    panel: read('--panel'),
    text: read('--text'),
    accent: read('--accent'),
    onAccent: read('--on-accent'),
    font: getComputedStyle(document.body).fontFamily,
  };
}
