import { useRef, useState } from 'react';
import { ArrowLeft, Maximize } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { startGame } from './player';
import './Botuga.css';

const KEYS = [
  ['W A S D', 'Move'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump, or climb what is in front of you'],
  ['C', 'Crouch. While sprinting: slide'],
  ['Z', 'Lie down'],
  ['Mouse', 'Look'],
  ['Left button', 'Fire'],
  ['Right button', 'Aim'],
  ['R', 'Reload'],
  ['Q or wheel', 'Next weapon'],
  ['G', 'Throw a grenade'],
  ['T', 'Next grenade'],
  ['Esc', 'Pause'],
];

const Botuga = () => {
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState(0);
  const stage = useRef(null);
  const canvas = useRef(null);

  const play = async () => {
    setStatus('loading');
    try {
      await startGame(canvas.current, setProgress);
      setStatus('running');
      canvas.current.focus();
    } catch {
      setStatus('failed');
    }
  };

  return (
    <div className="botuga-page">
      <header>
        <a href="/#work"><ArrowLeft size={18} aria-hidden="true" /> Kumar Reddy Neelapu</a>
        <ThemeToggle />
      </header>

      <main>
        <h1>Botuga</h1>
        <p className="botuga-intro">
          Hold an abandoned shipyard against waves of combat robots, in a storm at night. You have three lives. Each wave is harder than the last.
        </p>

        <div className="botuga-stage" data-status={status} ref={stage}>
          <canvas id="botuga-canvas" ref={canvas} tabIndex={-1} aria-label="Botuga game" />
          {status !== 'running' && (
            <div className="botuga-cover">
              {status === 'loading' ? (
                <>
                  <label htmlFor="botuga-progress">Loading the game: {Math.round(progress * 100)}%</label>
                  <progress id="botuga-progress" max="1" value={progress} />
                </>
              ) : (
                <>
                  {status === 'failed' && (
                    <p role="alert">The game could not start. It needs a recent browser with WebGL 2 and enough free memory.</p>
                  )}
                  <button type="button" className="button primary" onClick={play}>
                    {status === 'failed' ? 'Try again' : 'Play'}
                  </button>
                  <p>Downloads about 40 MB the first time. It has sound.</p>
                </>
              )}
            </div>
          )}
          {status === 'running' && <p className="botuga-turn">Turn your phone sideways to play.</p>}
        </div>

        {status === 'running' && (
          <button type="button" className="button botuga-full" onClick={() => stage.current.requestFullscreen?.()}>
            <Maximize size={18} aria-hidden="true" /> Full screen
          </button>
        )}

        <section aria-labelledby="botuga-video">
          <h2 id="botuga-video">Gameplay video</h2>
          <video className="botuga-video" src="/botuga/trailer.mp4" poster="/botuga/trailer.jpg" aria-labelledby="botuga-video" controls playsInline preload="none" />
          <p>26 seconds, recorded from the browser version. A script presses the buttons, with the same rules as a player.</p>
        </section>

        <section aria-labelledby="botuga-controls">
          <h2 id="botuga-controls">Controls</h2>
          <p>On a phone or tablet the controls appear on the screen. A gamepad works too.</p>
          <dl>
            {KEYS.map(([key, action]) => (
              <div key={key}><dt>{key}</dt><dd>{action}</dd></div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
};

export default Botuga;
