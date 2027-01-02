import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Glasses, Hand, House, LayoutGrid, X } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { startLiveSky, useLiveSky } from '../utils/liveSky';
import { useTheme } from '../utils/theme';
import { headsetModes } from './headset';
import './Visionary.css';

const WINDOWS = [['game', 'Game'], ['work', 'Projects'], ['sketch', 'Draw'], ['clock', 'Clock'], ['machine', 'Gearbox']];

const HANDS = [
  ['Point', 'Hold up your hand. A ring shows where you point.'],
  ['Pinch', 'Touch thumb and index finger: that is a click.'],
  ['Pinch and hold', 'Carry a window. Let go in a swing to throw it.'],
  ['Hand closer or back', 'Pulls the held window nearer or pushes it away.'],
  ['Pinch with both hands', 'Pull apart to make a window larger.'],
];

const Visionary = () => {
  const canvas = useRef(null);
  const video = useRef(null);
  const space = useRef(null);
  const sky = useLiveSky();
  const skyRef = useRef(sky);
  const theme = useTheme();
  const themeRef = useRef(theme);
  const [works, setWorks] = useState(true);
  const [modes, setModes] = useState([]);
  const [open, setOpen] = useState([]);
  const [hands, setHands] = useState('off'); // off, starting, on
  const [seen, setSeen] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => startLiveSky(), []);
  useEffect(() => {
    skyRef.current = sky;
    if (sky) space.current?.setLook(sky.look);
  }, [sky]);
  useEffect(() => {
    themeRef.current = theme;
    space.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    import('./space')
      .then(({ createSpace }) => {
        if (cancelled) return;
        space.current = createSpace(canvas.current, {
          getSky: () => skyRef.current,
          onChange: (change) => { if (change.open) setOpen(change.open); },
          onHint: setMessage,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        });
        setOpen(space.current.openWindows);
        space.current.setTheme(themeRef.current);
        if (skyRef.current) space.current.setLook(skyRef.current.look);
        headsetModes().then((found) => !cancelled && setModes(found));
      })
      .catch((error) => {
        console.warn('The workspace is not available.', error);
        setWorks(false);
      });
    return () => {
      cancelled = true;
      space.current?.dispose();
      space.current = null;
    };
  }, []);

  useEffect(() => {
    if (hands !== 'on') return undefined;
    const timer = setInterval(() => setSeen(space.current?.handsSeen ?? 0), 300);
    return () => clearInterval(timer);
  }, [hands]);

  const toggleHands = async () => {
    setMessage('');
    if (hands !== 'off') {
      space.current.stopHands();
      setHands('off');
      return;
    }
    setHands('starting');
    try {
      await space.current.startHands(video.current);
      setHands('on');
    } catch (error) {
      setHands('off');
      setMessage(error.message);
    }
  };

  const enter = async (mode) => {
    setMessage('');
    try {
      await space.current.enter(mode);
      setHands('off');
    } catch {
      setMessage('The headset did not start. Check that it is connected and allowed for this page.');
    }
  };

  return (
    <div className="visionary-page">
      <div className="visionary-stage" data-works={works}>
        <canvas ref={canvas} tabIndex={0} aria-label="3D workspace. Use the arrow keys to look around, and the buttons below to open windows." />
        <header>
          <a href="/#work"><ArrowLeft size={18} aria-hidden="true" /> Kumar Reddy Neelapu</a>
          <ThemeToggle />
        </header>

        {!works && <p className="visionary-note" role="alert">The workspace needs a browser with WebGL 2. You can still read about it below.</p>}
        {message && (
          <p className="visionary-note" role="status">
            {message}
            <button type="button" className="icon-button" onClick={() => setMessage('')} aria-label="Close"><X size={18} aria-hidden="true" /></button>
          </p>
        )}

        <div className="visionary-hands" hidden={hands === 'off'}>
          <video ref={video} muted playsInline aria-label="What your camera sees" />
          <p>
            {hands === 'starting' && 'Loading hand tracking, about 22 MB'}
            {hands === 'on' && (seen ? `${seen === 1 ? 'One hand' : 'Two hands'} found` : 'Hold a hand up to the camera')}
          </p>
          <p className="muted">The picture stays on this device.</p>
        </div>

        <div className="visionary-bar" role="toolbar" aria-label="Workspace">
          <button type="button" className="button primary" onClick={toggleHands} disabled={hands === 'starting' || !works}>
            <Hand size={18} aria-hidden="true" /> {hands === 'on' ? 'Stop hand tracking' : 'Use my hands'}
          </button>
          {modes.includes('immersive-vr') && (
            <button type="button" className="button" onClick={() => enter('immersive-vr')}><Glasses size={18} aria-hidden="true" /> Enter VR</button>
          )}
          {modes.includes('immersive-ar') && (
            <button type="button" className="button" onClick={() => enter('immersive-ar')}><House size={18} aria-hidden="true" /> In my room</button>
          )}
          <button type="button" className="button" onClick={() => space.current?.arrange()}><LayoutGrid size={18} aria-hidden="true" /> Arrange</button>
          <span className="visionary-windows">
            {WINDOWS.map(([id, name]) => (
              <button type="button" key={id} aria-pressed={open.includes(id)} onClick={() => space.current?.toggleWindow(id)}>{name}</button>
            ))}
          </span>
        </div>
      </div>

      <main>
        <h1>Visionary XR</h1>
        <p className="lead">
          A workspace of floating windows that you move with your bare hands. It runs from this link: with a webcam, a mouse, a finger, or a
          headset.
        </p>

        <h2>With your hands</h2>
        <p>Press &ldquo;Use my hands&rdquo; and sit about an arm&rsquo;s length from the camera, in good light.</p>
        <dl>
          {HANDS.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
        </dl>
        <p>
          The camera picture is read on your device and is not sent or stored. The page loads the tracking software from this site only, and
          its security rules block every other address.
        </p>

        <h2>With a mouse or a finger</h2>
        <p>
          Drag a window to move it, its corner to resize it, and the sky to look around. The mouse wheel moves a held window closer or away.
          Two fingers on a window make it larger.
        </p>

        <h2>How it is built</h2>
        <ul>
          <li>One input layer. Mouse, touch, webcam hands, headset hands and controllers all become the same kind of pointer, so a window does not know what moves it.</li>
          <li>Hands are smoothed with a one euro filter: calm when they rest, quick when they move. Closing a pinch takes a smaller gap than opening it, and a lost camera picture does not drop what you hold.</li>
          <li>The gearbox is calculated, not animated. Its 18, 15 and 48 teeth set the speed of every part, and a test checks that they mesh.</li>
          <li>The sky follows your clock and the real weather near you.</li>
          <li>The rules for movement are plain functions with their own tests.</li>
        </ul>

        <h2>What is not done</h2>
        <ul>
          <li>The headset mode was tested with a simulated Meta Quest in a browser, not yet on a real one. Frame rate and comfort in a headset are unknown.</li>
          <li>Windows are not saved for the next visit.</li>
        </ul>
        <p className="muted">
          Hand tracking: MediaPipe by Google, Apache License 2.0. Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a>.
        </p>
      </main>
    </div>
  );
};

export default Visionary;
