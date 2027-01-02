import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Glasses, Hand, House, Mic, RotateCcw, Search, Volume2, X } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useTheme } from '../utils/theme';
import { headsetModes } from '../visionary/headset';
import { createAsk, suggestionsFor } from './ask';
import { createRepair, MISTAKES, pageLink, STEPS } from './procedure';
import './Repair.css';

const KEY = 'repair-guide';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const write = (value) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Private windows may refuse. Then the next visit starts at step 1.
  }
};
const look = ({ state }) => ({ ...state, mistakes: [...state.mistakes] });
const START = look(createRepair());

const Result = ({ state, onAgain }) => {
  const kinds = [...new Set(state.mistakes)];
  const texts = kinds.map((id) => MISTAKES[id] ?? STEPS.flatMap((step) => step.choices ?? []).find((choice) => `choice-${choice.id}` === id)?.wrong).filter(Boolean);
  return (
    <>
      <h2>Repair finished</h2>
      <p>{state.mistakes.length === 0 ? 'No mistakes.' : `${state.mistakes.length} ${state.mistakes.length === 1 ? 'mistake' : 'mistakes'} on the way:`}</p>
      {texts.length > 0 && <ul>{texts.map((text) => <li key={text}>{text}</li>)}</ul>}
      {state.helped > 0 && <p className="muted">{state.helped} of {STEPS.length} steps were done with the button.</p>}
      <button type="button" className="button primary" onClick={onAgain}><RotateCcw size={18} aria-hidden="true" /> Start again</button>
    </>
  );
};

const Repair = () => {
  const canvas = useRef(null);
  const video = useRef(null);
  const room = useRef(null);
  const ask = useRef(null);
  const theme = useTheme();
  const themeRef = useRef(theme);
  const [state, setState] = useState(START);
  const [works, setWorks] = useState(true);
  const [answer, setAnswer] = useState({ question: '', text: '' });
  const [canListen, setCanListen] = useState(false);
  const [modes, setModes] = useState([]);
  const [hands, setHands] = useState('off'); // off, starting, on
  const [seen, setSeen] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    themeRef.current = theme;
    room.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const repair = createRepair(read());
    const change = () => {
      write(repair.save());
      setState(look(repair));
      room.current?.refresh();
    };
    ask.current = createAsk({ repair, onChange: (next) => { setAnswer(next); room.current?.refresh(); } });
    import('./room')
      .then(({ createRoom }) => {
        if (cancelled) return;
        setState(look(repair));
        setCanListen(ask.current.canListen);
        room.current = createRoom(canvas.current, {
          repair,
          ask: ask.current,
          onChange: change,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        });
        room.current.setTheme(themeRef.current);
        canvas.current.room = room.current;
        headsetModes().then((found) => !cancelled && setModes(found));
      })
      .catch((error) => {
        console.warn('The workshop is not available.', error);
        setWorks(false);
      });
    if (import.meta.env.PROD) navigator.serviceWorker?.register('/repair-guide/sw.js', { scope: '/repair-guide/' }).catch(() => {});
    return () => {
      cancelled = true;
      room.current?.dispose();
      room.current = null;
    };
  }, []);

  useEffect(() => {
    if (hands !== 'on') return undefined;
    const timer = setInterval(() => setSeen(room.current?.handsSeen ?? 0), 300);
    return () => clearInterval(timer);
  }, [hands]);

  const toggleHands = async () => {
    setMessage('');
    if (hands !== 'off') {
      room.current.stopHands();
      setHands('off');
      return;
    }
    setHands('starting');
    try {
      await room.current.startHands(video.current);
      setHands('on');
    } catch (error) {
      setHands('off');
      setMessage(error.message);
    }
  };

  const enter = async (mode) => {
    setMessage('');
    try {
      await room.current.enter(mode);
      setHands('off');
    } catch {
      setMessage('The headset did not start. Check that it is connected and allowed for this page.');
    }
  };

  const step = STEPS[state.step];
  const readAloud = () => {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(`${step.title}. ${step.todo} The handbook says: ${step.quote}`));
  };

  return (
    <div className="repair-page">
      <div className="repair-stage">
        <canvas ref={canvas} hidden={!works} tabIndex={0} aria-label="Workbench with an aircraft cylinder in 3D. The button “Do it for me” does each step without the 3D view." />
        <header>
          <a href="/#work"><ArrowLeft size={18} aria-hidden="true" /> Kumar Reddy Neelapu</a>
          <ThemeToggle />
        </header>

        <section className="repair-guide" aria-label="Repair steps">
          {!works && <p role="alert">The 3D view needs a browser with WebGL 2. You can still read every step here.</p>}
          {step ? (
            <>
              <div className="repair-count">
                <span>Step {state.step + 1} of {STEPS.length}</span>
                <progress max={STEPS.length} value={state.step} aria-label="Steps done" />
              </div>
              <div aria-live="polite">
                <h2>{step.title}</h2>
                <p>{step.todo}</p>
                {state.message && <p className="repair-message">{state.message}</p>}
              </div>
              {step.choices && (
                <div className="repair-choices">
                  {step.choices.map(({ id, label }) => <button type="button" key={id} className="button" onClick={() => room.current?.choose(id)}>{label}</button>)}
                </div>
              )}
              {!step.choices && <progress className="repair-progress" max={1} value={Math.min(1, state.progress)} aria-label="This step" />}
              <blockquote>
                <p>{step.quote}</p>
                {step.why && <p>{step.why}</p>}
                <a href={pageLink(step)} target="_blank" rel="noreferrer">FAA handbook, page {step.page}</a>
              </blockquote>
              {step.note && <p className="muted">{step.note}</p>}
              <div className="repair-tools">
                <button type="button" className="button" onClick={() => room.current?.help()}>Do it for me</button>
                <button type="button" className="icon-button" onClick={readAloud} aria-label="Read this step aloud"><Volume2 size={20} aria-hidden="true" /></button>
                <button type="button" className="icon-button" onClick={() => room.current?.restart()} aria-label="Start again"><RotateCcw size={20} aria-hidden="true" /></button>
              </div>
            </>
          ) : <Result state={state} onAgain={() => room.current?.restart()} />}
        </section>

        {message && (
          <p className="repair-note" role="status">
            {message}
            <button type="button" className="icon-button" onClick={() => setMessage('')} aria-label="Close"><X size={18} aria-hidden="true" /></button>
          </p>
        )}

        <div className="repair-hands" hidden={hands === 'off'}>
          <video ref={video} muted playsInline aria-label="What your camera sees" />
          <p>
            {hands === 'starting' && 'Loading hand tracking, about 22 MB'}
            {hands === 'on' && (seen ? `${seen === 1 ? 'One hand' : 'Two hands'} found` : 'Hold a hand up to the camera')}
          </p>
          <p className="muted">The picture stays on this device.</p>
        </div>

        <div className="repair-bar" role="toolbar" aria-label="Ways to work">
          <button type="button" className="button" onClick={toggleHands} disabled={hands === 'starting' || !works}>
            <Hand size={18} aria-hidden="true" /> {hands === 'on' ? 'Stop hand tracking' : 'Use my hands'}
          </button>
          {modes.includes('immersive-ar') && <button type="button" className="button" onClick={() => enter('immersive-ar')}><House size={18} aria-hidden="true" /> In my room</button>}
          {modes.includes('immersive-vr') && <button type="button" className="button" onClick={() => enter('immersive-vr')}><Glasses size={18} aria-hidden="true" /> Enter VR</button>}
        </div>
      </div>

      <main>
        <section aria-labelledby="ask">
          <h2 id="ask">Ask the handbook</h2>
          <form onSubmit={(event) => { event.preventDefault(); ask.current?.send(new FormData(event.currentTarget).get('question')); }}>
            <label htmlFor="question">Your question</label>
            <div className="repair-ask">
              <input id="question" name="question" type="text" maxLength={300} required autoComplete="off" />
              <button type="submit" className="button primary" aria-label="Ask"><Search size={18} aria-hidden="true" /></button>
              {canListen && <button type="button" className="button" onClick={() => ask.current.listen()} aria-pressed={Boolean(answer.listening)} aria-label="Ask by voice"><Mic size={18} aria-hidden="true" /></button>}
            </div>
          </form>
          {step && (
            <div className="repair-suggestions">
              {suggestionsFor(step).map((question) => <button type="button" key={question} onClick={() => ask.current?.send(question)}>{question}</button>)}
            </div>
          )}
          <div aria-live="polite">
            {answer.question && <p><strong>{answer.question}</strong></p>}
            {answer.busy && <p className="muted">Searching</p>}
            {answer.text && <p>{answer.text}</p>}
            {answer.page && <p><a href={answer.url} target="_blank" rel="noreferrer">FAA handbook, page {answer.page}</a></p>}
          </div>
          {canListen && <p className="muted">For voice, your browser turns speech into text. Some browsers, such as Chrome, send the sound to their maker for this.</p>}
        </section>

        <h1>Repair Guide MR</h1>
        <p className="lead">Change a spark plug on an aircraft cylinder, step by step, with the FAA handbook at hand. On a screen, with a webcam, or in a headset on your own floor.</p>

        <h2>How to work</h2>
        <p>An orange ring shows the part to take, and a second one where it goes. Drag with the mouse or a finger. With a webcam or a headset, pinch to take a part and open your fingers to let go. Drag the background to look around.</p>

        <h2>How it is built</h2>
        <ul>
          <li>Each step quotes the handbook. A test compares every quote with the handbook text, word for word, and checks the page number.</li>
          <li>The repair is a set of rules apart from the 3D view. It knows a pull to the side, a dropped plug, compound on the electrodes and too much torque.</li>
          <li>Questions go to Field Assist, which answers with a passage and its page, or says that the handbook does not cover it.</li>
          <li>The steps are stored on the device after the first visit, so they also work without a network. Questions need one.</li>
          <li>Mouse, touch, webcam hands, headset hands and controllers share one input layer with Visionary XR.</li>
        </ul>

        <h2>What is not done</h2>
        <ul>
          <li>It was tested with a simulated headset, not yet on a real one.</li>
          <li>The cylinder and tools are shown larger than life, and no real engine is recognised.</li>
          <li>This is a demonstration and not approved maintenance data. For real work, follow the engine maker&rsquo;s manual.</li>
        </ul>
        <p className="muted">Hand tracking: MediaPipe by Google, Apache License 2.0. Handbook: FAA-H-8083-32B, Federal Aviation Administration.</p>
      </main>
    </div>
  );
};

export default Repair;
