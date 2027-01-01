/** The 3D view needs WebGL 2. Browsers without it get the text-only layout. */
export function supportsWorld() {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}
