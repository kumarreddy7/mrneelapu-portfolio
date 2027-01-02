import { useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Orbit } from 'lucide-react';
import { STATIONS } from '../scene/stations';
import { leaveWorld, pick, useView } from '../utils/view';

/** Marks the text of an island as open. Returns how to close it again. */
function openCard(id) {
  const stop = document.querySelector(`[data-stop="${id}"]`);
  stop.dataset.open = '';
  stop.scrollTop = 0;
  return () => {
    delete stop.dataset.open;
    stop.querySelectorAll('video').forEach((video) => video.pause());
  };
}

/**
 * The 3D world on the whole screen. The text of an island is its part of the page: App.css shows
 * the one marked with data-open as a card and hides the rest.
 */
const Explore = ({ labels }) => {
  const { explore, picked } = useView();
  const scrolled = useRef(0);
  const last = useRef(null);

  // Before the browser draws, so the page never jumps
  useLayoutEffect(() => {
    if (!explore) return undefined;
    const root = document.documentElement;
    scrolled.current = window.scrollY;
    last.current = null;
    root.dataset.view = 'explore';
    return () => {
      delete root.dataset.view;
      // Back to the text of the island that was visited, or to where the reader was
      const stop = last.current && document.querySelector(`[data-stop="${last.current}"]`);
      if (stop) stop.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: scrolled.current, behavior: 'instant' });
    };
  }, [explore]);

  useLayoutEffect(() => {
    if (!explore || !picked) return undefined;
    last.current = picked;
    return openCard(picked);
  }, [explore, picked]);

  const index = STATIONS.findIndex(({ id }) => id === picked);
  const step = (by) => pick(STATIONS[index === -1 ? (by > 0 ? 0 : STATIONS.length - 1) : (index + by + STATIONS.length) % STATIONS.length].id);

  useEffect(() => {
    if (!explore) return undefined;
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select, video, .sky-panel') || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') step(1);
      else if (event.key === 'ArrowLeft') step(-1);
      else if (event.key === 'Escape') { if (picked) pick(null); else leaveWorld(); } else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!explore) return null;
  return (
    <nav aria-label="Islands">
      <div className="island-labels" ref={labels} hidden={Boolean(picked)}>
        {STATIONS.map(({ id, label }) => (
          <button type="button" key={id} className="island-label" onClick={() => pick(id)}>{label}</button>
        ))}
      </div>
      <div className="explore-bar">
        <button type="button" className="icon-button" onClick={() => step(-1)} aria-label="Island before"><ChevronLeft size={22} aria-hidden="true" /></button>
        {picked
          ? <button type="button" className="explore-all" onClick={() => pick(null)}><Orbit size={18} aria-hidden="true" /> All islands</button>
          : <p>Pick an island. Drag to turn, scroll or pinch to zoom.</p>}
        <button type="button" className="icon-button" onClick={() => step(1)} aria-label="Next island"><ChevronRight size={22} aria-hidden="true" /></button>
      </div>
    </nav>
  );
};

export default Explore;
