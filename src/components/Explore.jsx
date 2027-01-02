import { useEffect, useLayoutEffect, useRef } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Footprints, Orbit, Volume2, VolumeX, X } from 'lucide-react';
import { STATIONS } from '../scene/stations';
import { head, leaveWorld, pick, setWalk, useView } from '../utils/view';
import Stick from './Stick';

const WAYS = {
  KeyW: ['ahead', 1], ArrowUp: ['ahead', 1], KeyS: ['ahead', -1], ArrowDown: ['ahead', -1],
  KeyA: ['side', -1], KeyD: ['side', 1], ArrowLeft: ['turn', -1], ArrowRight: ['turn', 1],
};
const isTyping = (event) => event.target.closest?.('input, textarea, select, video, .sky-panel') || event.altKey || event.ctrlKey || event.metaKey;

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
const Explore = ({ labels, sound, onSound }) => {
  const { explore, walk, picked, near } = useView();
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
      if (isTyping(event)) return;
      if (event.key === 'Escape') {
        if (picked) pick(null);
        else if (walk) setWalk(false);
        else leaveWorld();
      } else if (walk && event.code === 'KeyE') pick(picked ? null : near);
      else if (!walk && event.key === 'ArrowRight') step(1);
      else if (!walk && event.key === 'ArrowLeft') step(-1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Keys that are held down, while on foot
  useEffect(() => {
    if (!walk) return undefined;
    const held = new Set();
    const send = (run) => {
      const way = { ahead: 0, side: 0, turn: 0, run };
      held.forEach((code) => { way[WAYS[code][0]] += WAYS[code][1]; });
      head(way);
    };
    const onKey = (event) => {
      if (event.type === 'keydown' && isTyping(event)) return;
      if (WAYS[event.code]) {
        if (event.type === 'keydown') held.add(event.code);
        else held.delete(event.code);
        event.preventDefault();
      } else if (!event.key.startsWith('Shift')) return;
      send(event.shiftKey);
    };
    const letGo = () => {
      held.clear();
      send(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', letGo);
    return () => {
      letGo();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', letGo);
    };
  }, [walk]);

  if (!explore) return null;
  return (
    <nav aria-label="Islands">
      <div className="island-labels" ref={labels} hidden={Boolean(picked) || walk}>
        {STATIONS.map(({ id, label }) => (
          <button type="button" key={id} className="island-label" onClick={() => pick(id)}>{label}</button>
        ))}
      </div>
      {walk && !picked && <Stick onMove={head} />}
      {walk && !picked && (
        <p className="explore-hint">
          <span className="with-mouse">W A S D to walk, Shift to run, drag to look around. Click things to try them.</span>
          <span className="with-touch">Left stick to walk, drag to look around. Tap things to try them.</span>
        </p>
      )}
      <div className="explore-bar">
        {walk ? (
          <>
            {near && (
              <button type="button" className="explore-all" onClick={() => pick(picked ? null : near)}>
                {picked ? <X size={18} aria-hidden="true" /> : <BookOpen size={18} aria-hidden="true" />}
                {picked ? 'Close' : STATIONS.find(({ id }) => id === near).label}
              </button>
            )}
            <button type="button" className="explore-all" onClick={() => setWalk(false)}><Orbit size={18} aria-hidden="true" /> Fly again</button>
          </>
        ) : (
          <>
            <button type="button" className="icon-button" onClick={() => step(-1)} aria-label="Island before"><ChevronLeft size={22} aria-hidden="true" /></button>
            {picked
              ? <button type="button" className="explore-all" onClick={() => pick(null)}><Orbit size={18} aria-hidden="true" /> All islands</button>
              : <p>Pick an island<span className="with-mouse">. Drag to turn, scroll to zoom.</span></p>}
            <button type="button" className="explore-all" onClick={() => setWalk(true)}><Footprints size={18} aria-hidden="true" /> Walk</button>
            <button type="button" className="icon-button" onClick={() => step(1)} aria-label="Next island"><ChevronRight size={22} aria-hidden="true" /></button>
          </>
        )}
        <button type="button" className="icon-button" onClick={() => onSound(!sound)} aria-pressed={sound} aria-label="Sound">
          {sound ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
        </button>
      </div>
    </nav>
  );
};

export default Explore;
