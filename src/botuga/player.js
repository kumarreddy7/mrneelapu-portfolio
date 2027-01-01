// Loads the Unity build in public/botuga. Nothing is downloaded before the visitor presses Play.
const BUILD = '/botuga/Build/Web';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error(`Could not load ${src}`));
    };
    document.head.append(script);
  });
}

// A browser refuses to capture the mouse for a second after Escape. The game asks again on the
// next click. A browser may also refuse to play the music. The game goes on without it. Neither needs
// Unity's error window.
const isHarmless = (message) => /pointer ?lock|WrongDocumentError|exited the lock|NotSupportedError|NotAllowedError/i.test(message);

// Escape frees the mouse without telling the game, so the page pauses it. Pause does nothing on a
// menu or in a game that is already paused.
function watchMouse(canvas, game) {
  let refused = false;
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) game.SendMessage('PauseController', 'Pause');
  });
  document.addEventListener('pointerlockerror', () => { refused = true; });
  canvas.addEventListener('mousedown', () => {
    if (!refused || document.pointerLockElement) return;
    refused = false;
    canvas.requestPointerLock();
  });
}

export async function startGame(canvas, onProgress) {
  if (!window.createUnityInstance) await loadScript(`${BUILD}.loader.js`);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const game = await window.createUnityInstance(
    canvas,
    {
      dataUrl: `${BUILD}.data.unityweb`,
      frameworkUrl: `${BUILD}.framework.js.unityweb`,
      codeUrl: `${BUILD}.wasm.unityweb`,
      companyName: 'Kumar Reddy Neelapu',
      productName: 'Botuga',
      productVersion: '0.1.0',
      // Phone screens have more pixels than their graphics chip can fill in a 3D game.
      devicePixelRatio: Math.min(window.devicePixelRatio, touch ? 1.5 : 2),
      errorHandler: isHarmless,
    },
    onProgress,
  );
  watchMouse(canvas, game);
}
