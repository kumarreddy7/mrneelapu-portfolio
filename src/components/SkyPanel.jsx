import { useEffect, useRef, useState } from 'react';
import { Box, CloudSun, Sparkles, X } from 'lucide-react';
import { KINDS } from '../scene/skyState';
import { isSimple, toggleView, useView } from '../utils/view';
import { backToLive, setHour, setKind, startLiveSky, useLiveSky } from '../utils/liveSky';

const clock = (hour) => {
  const minutes = Math.round(hour * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};

/** Switches between the simple and the interactive world, shows its live time and weather, and lets visitors try others. */
const SkyPanel = () => {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const sky = useLiveSky();

  const simple = useView() === 'simple';

  // The first drawing after loading always says "live", like the page built in advance. So ask again here.
  useEffect(() => (isSimple() ? undefined : startLiveSky()), [simple]);

  const close = () => {
    setOpen(false);
    button.current.focus();
  };

  const weather = sky?.known ? `${sky.label}, ${sky.temperature} °C` : 'weather not known';
  return (
    <div className="sky needs-world" onKeyDown={(event) => event.key === 'Escape' && open && close()}>
      <div className="sky-buttons">
        {!simple && (
          <button
            type="button"
            className="sky-button"
            ref={button}
            aria-expanded={open}
            aria-controls="sky-panel"
            onClick={() => setOpen(!open)}
          >
            <CloudSun size={18} aria-hidden="true" />
            <span>{sky?.live ? `Live ${clock(sky.hour)}` : 'Sky'}{sky?.live && sky.known && <><span className="sky-words">: {sky.label}</span>, {sky.temperature} °C</>}</span>
          </button>
        )}
        <button type="button" className="sky-button view-button" onClick={() => { setOpen(false); toggleView(); }}>
          {simple ? <Sparkles size={18} aria-hidden="true" /> : <Box size={18} aria-hidden="true" />}
          {simple ? 'Interactive view' : 'Simple view'}
        </button>
      </div>
      {open && sky && !simple && (
        <section id="sky-panel" className="sky-panel" aria-label="Sky">
          <button type="button" className="icon-button" onClick={close} aria-label="Close"><X size={18} aria-hidden="true" /></button>
          <p>{sky.live ? `Follows your clock and your real weather: ${weather}.` : 'Your own sky. The islands change with it.'}</p>
          <label htmlFor="sky-hour">Time <output htmlFor="sky-hour">{clock(sky.hour)}</output></label>
          <input
            id="sky-hour"
            type="range"
            min="0"
            max="23.75"
            step="0.25"
            value={sky.hour}
            aria-valuetext={clock(sky.hour)}
            onChange={(event) => setHour(Number(event.target.value))}
          />
          <fieldset>
            <legend>Weather</legend>
            {Object.entries(KINDS).map(([kind, { label }]) => (
              <button type="button" key={kind} aria-pressed={sky.kind === kind} onClick={() => setKind(kind)}>{label}</button>
            ))}
          </fieldset>
          {/* Not disabled: that would drop the keyboard focus */}
          <button type="button" className="button" aria-disabled={sky.live} onClick={backToLive}>Back to live</button>
          <p className="muted">
            Your area is estimated from your connection and rounded to about 50 km. Your location is not stored.
            Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>.
          </p>
        </section>
      )}
    </div>
  );
};

export default SkyPanel;
