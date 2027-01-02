import { useEffect, useRef, useState } from 'react';
import { createScrollView } from '../scene/scrollView';
import { useLiveSky } from '../utils/liveSky';
import { useTheme } from '../utils/theme';
import { leaveWorld, pick, useView, viewNow } from '../utils/view';

/** The 3D world behind the page. The text works without it, so screen readers skip it. */
const WorldView = ({ labels }) => {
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
    if (look) worldRef.current?.setLook(look);
  }, [look]);

  const { explore, picked } = useView();
  useEffect(() => worldRef.current?.visit(), [explore, picked]);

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
          getView: () => (viewNow().explore ? { explore: true, picked: viewNow().picked } : view.getView()),
          getLabels: () => labels.current?.children,
          onHover: setHint,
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
