import { useEffect, useRef, useState } from 'react';
import { createScrollView } from '../scene/scrollView';
import { useLiveSky } from '../utils/liveSky';
import { useTheme } from '../utils/theme';
import { createSounds } from '../utils/sounds';
import { leaveWorld, pick, setNear, useView, viewNow, wayNow } from '../utils/view';

/** The 3D world behind the page. The text works without it, so screen readers skip it. */
const WorldView = ({ labels, sound }) => {
  const sounds = useRef(null);
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(null);
  const theme = useTheme();
  const themeRef = useRef(theme);
  const look = useLiveSky()?.look;
  const lookRef = useRef(look);

  useEffect(() => {
    themeRef.current = theme;
    worldRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    lookRef.current = look;
    if (look) {
      worldRef.current?.setLook(look);
      sounds.current?.setLook(look);
    }
  }, [look]);

  const { explore, walk, picked } = useView();
  useEffect(() => worldRef.current?.visit(), [explore, walk, picked]);

  // Made at the first click, because browsers keep a page silent until then
  useEffect(() => {
    const wanted = explore && sound;
    const start = () => {
      sounds.current ??= createSounds();
      if (lookRef.current) sounds.current.setLook(lookRef.current);
      sounds.current.setOn(true);
    };
    if (!wanted) {
      sounds.current?.setOn(false);
      return undefined;
    }
    if (navigator.userActivation?.hasBeenActive ?? true) start();
    else window.addEventListener('pointerdown', start, { once: true });
    return () => window.removeEventListener('pointerdown', start);
  }, [explore, sound]);
  useEffect(() => () => {
    sounds.current?.dispose();
    sounds.current = null;
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.world === 'off') return undefined; // Set in public/boot.js
    let cancelled = false;
    const view = createScrollView();
    const observer = new ResizeObserver(view.measure);
    const main = document.getElementById('main');

    // Loaded after the text, so reading never waits for the 3D code.
    import('../scene/world')
      .then(({ createWorld }) => {
        if (cancelled) return;
        view.measure();
        observer.observe(main);
        worldRef.current = createWorld(canvasRef.current, {
          getView: () => (viewNow().explore ? { explore: true, walk: viewNow().walk, way: wayNow(), picked: viewNow().picked } : view.getView()),
          getLabels: () => labels.current?.children,
          onHover: setHint,
          onNear: setNear,
          onEvent: (kind, id) => sounds.current?.[kind](id),
          onPick: (id) => (viewNow().explore ? pick(id) : document.querySelector(`[data-stop="${id}"]`)?.scrollIntoView()),
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        });
        worldRef.current.setTheme(themeRef.current);
        if (lookRef.current) worldRef.current.setLook(lookRef.current);
        setReady(true);
      })
      .catch((error) => {
        // Without 3D the page falls back to a plain column of text.
        console.warn('3D view is not available.', error);
        document.documentElement.dataset.world = 'off';
        if (viewNow().explore) leaveWorld();
      });

    return () => {
      cancelled = true;
      observer.disconnect();
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [labels]);

  return (
    <div className={`world ${ready ? 'ready' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} />
      {hint && <span className="world-hint" style={{ left: hint.x, top: hint.y }}>{hint.label}</span>}
    </div>
  );
};

export default WorldView;
