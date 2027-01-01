import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../utils/theme';
import { readThemeColours } from './themeColours';

const WAITING = { connecting: 'Starting the game', reconnecting: 'Connection lost. Reconnecting' };


// The playing area. Everything inside the canvas is drawn by session.js.
const Game = ({ settings, report, onReport }) => {
  const stage = useRef(null);
  const view = useRef(null);
  const movePad = useRef(null);
  const aimPad = useRef(null);
  const live = useRef({});
  const theme = useTheme();
  const [status, setStatus] = useState({ state: 'connecting', online: null, notice: '' });
  const [played, setPlayed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    Object.assign(live.current, settings);
  }, [settings]);

  useEffect(() => {
    live.current.theme = readThemeColours();
  }, [theme]);

  useEffect(() => {
    let session = null;
    let closed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const followMotion = () => { live.current.calm = reducedMotion.matches; };
    followMotion();
    reducedMotion.addEventListener?.('change', followMotion);
    import('./session.js')
      .then(({ startSession }) => {
        if (closed) return;
        session = startSession({
          stage: stage.current,
          view: view.current,
          movePad: movePad.current,
          aimPad: aimPad.current,
          settings: live.current,
          onStatus: setStatus,
          onReport,
        });
      })
      .catch((error) => {
        console.error(error);
        setStatus({ state: 'failed', online: null, notice: 'The game could not start. It needs a browser with WebGL 2 turned on.' });
      });
    return () => {
      closed = true;
      reducedMotion.removeEventListener?.('change', followMotion);
      session?.close();
    };
  }, [onReport]);

  const play = () => {
    stage.current.focus({ preventScroll: true });
    const { top, bottom } = stage.current.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) stage.current.scrollIntoView({ block: 'end' });
  };
  const me = report?.players.find(({ id }) => id === report.id);
  const connected = status.state === 'connected';
  let message = WAITING[status.state] || '';
  if (status.state === 'connecting' && status.online) message = 'Connecting to the online server';
  if (connected && report?.silent) message = 'Waiting for the server';
  else if (connected && played && me && !me.alive) message = 'You are out. Back in two seconds';

  return (
    <div className="aura-game">
      <div
        className="aura-stage"
        ref={stage}
        tabIndex={0}
        role="application"
        aria-label="Arena. Move with W A S D or the arrow keys. Aim with the mouse, or by moving. Fire with a click or the space bar."
        data-touch={touch || undefined}
        onFocus={(event) => {
          if (event.target !== stage.current) return;
          setFocused(true);
          setPlayed(true);
        }}
        onBlur={() => setFocused(false)}
        onPointerDown={(event) => { if (event.pointerType === 'touch') setTouch(true); }}
      >
        <div className="aura-bar">
          <b>Score {me?.score ?? 0}</b>
          {message && <span className="aura-message">{message}</span>}
        </div>
        <div className="aura-view" ref={view} />
        {connected && !played && (
          <div className="aura-start">
            <button type="button" className="button primary" onClick={play}>Play</button>
            <p className="aura-keys">Move: W A S D or arrows. Aim: mouse. Fire: click or space.</p>
            <p className="aura-thumbs">Left pad moves. Right pad aims and fires.</p>
          </div>
        )}
        {connected && played && !focused && !message && (
          <button type="button" className="aura-resume" onClick={play}>Click to play</button>
        )}
        <div className="aura-pad" ref={movePad} data-side="left"><i data-knob="" /><span>Move</span></div>
        <div className="aura-pad" ref={aimPad} data-side="right"><i data-knob="" /><span>Aim and fire</span></div>
      </div>
      <p className="aura-where" role="status">
        {status.notice || (status.online
          ? `Online: ${status.online}`
          : 'The game server is running in this browser tab. The other robots are computer players.')}
      </p>
    </div>
  );
};

export default Game;
