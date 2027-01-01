import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Game from './Game';
import './Aura.css';

const SOURCE = 'https://github.com/kumarreddy7/mrneelapu-portfolio/tree/main/projects/aura-protocol';

// Empty when the load test has not been run.
const [loadTest] = Object.values(import.meta.glob('../../projects/aura-protocol/loadtest.json', { eager: true, import: 'default' }));

const START = { lag: 0, jitter: 0, prediction: true, smoothing: true, showServer: false };

const STEPS = [
  { name: 'No added delay', detail: 'Drive around first to learn the feel.', set: { lag: 0, jitter: 0, prediction: true, smoothing: true } },
  { name: '200 ms delay', detail: 'Your robot still answers at once.', set: { lag: 200, jitter: 0, prediction: true, smoothing: true } },
  { name: '200 ms, prediction off', detail: 'Now every move waits for the server.', set: { lag: 200, jitter: 0, prediction: false, smoothing: true } },
];

const TOGGLES = [
  { key: 'prediction', name: 'Prediction', detail: 'Move your robot before the server answers' },
  { key: 'smoothing', name: 'Smoothing', detail: 'Spread small corrections over a few frames' },
  { key: 'showServer', name: 'Show server position', detail: 'A pale outline where the server last had you' },
];

const SLIDERS = [
  { key: 'lag', name: 'Added round trip', max: 400, step: 10 },
  { key: 'jitter', name: 'Added jitter', max: 200, step: 10 },
];

const inMs = (value) => (Number.isFinite(value) ? `${Math.round(value)} ms` : 'None yet');
const inKb = (value) => (Number.isFinite(value) ? `${value.toFixed(1)} kB/s` : 'None yet');

function readings(report, prediction) {
  let correction = 'None yet';
  if (!prediction) correction = 'Prediction is off';
  else if (Number.isFinite(report?.correction)) correction = `${(report.correction * 100).toFixed(1)} cm`;
  return [
    { name: 'Round trip', value: inMs(report?.roundTrip ?? NaN) },
    { name: 'Last correction', value: correction },
    { name: 'Others shown late by', value: inMs(report?.delay) },
    { name: 'Received', value: inKb(report?.down) },
    { name: 'Sent', value: inKb(report?.up) },
  ];
}

const nameOf = (player, ownId) => {
  if (player.id === ownId) return 'You';
  if (player.bot) return `Computer ${player.id}`;
  return `Player ${player.id}${player.away ? ' (reconnecting)' : ''}`;
};

const Aura = () => {
  const [settings, setSettings] = useState(START);
  const [report, setReport] = useState(null);
  const change = (values) => setSettings((current) => ({ ...current, ...values }));

  return (
    <div className="aura-page">
      <header>
        <a href="/#work"><ArrowLeft size={18} aria-hidden="true" /> Kumar Reddy Neelapu</a>
        <ThemeToggle />
      </header>

      <main>
        <h1>Aura Protocol</h1>
        <p className="aura-intro">
          A small arena game about network delay. Add lag, then switch the fixes off to feel what each one does.
        </p>

        <div className="aura-top">
          <Game settings={settings} report={report} onReport={setReport} />

          <div className="aura-side">
            <section aria-labelledby="aura-try">
              <h2 id="aura-try">Try these in order</h2>
              <ol className="aura-steps">
                {STEPS.map(({ name, detail, set }) => (
                  <li key={name}>
                    <button type="button" aria-pressed={Object.keys(set).every((key) => set[key] === settings[key])} onClick={() => change(set)}>
                      <b>{name}</b>
                      <span>{detail}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="aura-network">
              <h2 id="aura-network">Network</h2>
              {SLIDERS.map(({ key, name, max, step }) => (
                <div className="aura-slider" key={key}>
                  <label htmlFor={`aura-${key}`}>{name}</label>
                  <output htmlFor={`aura-${key}`}>{settings[key]} ms</output>
                  <input
                    id={`aura-${key}`}
                    type="range"
                    min="0"
                    max={max}
                    step={step}
                    value={settings[key]}
                    aria-valuetext={`${settings[key]} milliseconds`}
                    onChange={(event) => change({ [key]: Number(event.target.value) })}
                  />
                </div>
              ))}
              {TOGGLES.map(({ key, name, detail }) => (
                <label className="aura-toggle" key={key}>
                  <input type="checkbox" checked={settings[key]} onChange={(event) => change({ [key]: event.target.checked })} />
                  <span><b>{name}</b> {detail}</span>
                </label>
              ))}
            </section>
          </div>

          <div className="aura-side aura-results">
            <section aria-labelledby="aura-numbers">
              <h2 id="aura-numbers">Live numbers</h2>
              <dl>
                {readings(report, settings.prediction).map(({ name, value }) => (
                  <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="aura-scores">
              <h2 id="aura-scores">Scoreboard</h2>
              <ol className="aura-scores">
                {(report?.players ?? []).map((player) => (
                  <li key={player.id} data-own={player.id === report.id || undefined}>
                    <span>{nameOf(player, report.id)}</span>
                    <b>{player.score}</b>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        <div className="aura-about">
          <h2>How it works</h2>
          <p>
            The server decides everything: where each robot is, and what each beam hits. It runs 30 steps a second and sends the result 15
            times a second. The browser sends only which way you push, where you aim, whether you fire, and which moment it was showing.
          </p>
          <dl className="aura-terms">
            <div>
              <dt>Prediction</dt>
              <dd>
                Your robot moves at once, using the same movement rules as the server. When the server answers, the browser starts from that
                answer and repeats the moves the server had not seen yet. If both agree, you see no change.
              </dd>
            </div>
            <div>
              <dt>Smoothing</dt>
              <dd>
                When they disagree, a small error is spread over a few frames. A large one is shown at once. The usual cause here is being
                knocked out before your browser has heard about it.
              </dd>
            </div>
            <div>
              <dt>Interpolation</dt>
              <dd>
                Other robots are shown slightly in the past, between two known positions. They are never guessed ahead. The gap grows when
                messages arrive unevenly.
              </dd>
            </div>
            <div>
              <dt>Lag compensation</dt>
              <dd>
                When you fire, the server moves the other robots back to where you saw them and checks the hit there. It goes back a third of a
                second at most. Above about 200 ms of delay you have to aim ahead of a moving robot.
              </dd>
            </div>
          </dl>

          {loadTest && (
            <>
              <h2>Load test</h2>
              <p>
                {loadTest.players} simulated players in {loadTest.rooms} rooms for {Math.round(loadTest.seconds)} seconds, all moving and
                firing. The server and the simulated players shared one {loadTest.machine_cores}-core machine, so no real network was involved.
              </p>
              <dl>
                <div><dt>Failed or dropped connections</dt><dd>{loadTest.failed_connections + loadTest.dropped_connections}</dd></div>
                <div><dt>Processor cores used by the server</dt><dd>{loadTest.server_cpu_cores_used}</dd></div>
                <div><dt>Average time for one step of a room</dt><dd>{(loadTest.tick_mean_microseconds / 1000).toFixed(3)} ms</dd></div>
                <div><dt>Time between snapshots, 99th percentile (goal 66.7 ms)</dt><dd>{loadTest.snapshot_gap_ms_p99} ms</dd></div>
                <div><dt>Data sent to each player</dt><dd>{loadTest.down_per_player_kB_per_second} kB/s</dd></div>
              </dl>
            </>
          )}

          <h2>What is not done</h2>
          <ul className="aura-list">
            <li>No public online server is hosted yet. This page runs the same Go server code inside your browser, compiled to WebAssembly.</li>
            <li>Your opponents here are computer players, and the delay is added by this page. It is not a real network.</li>
            <li>Two people can play each other when the server is run on a machine. The source has the steps.</li>
          </ul>
          <p><a href={SOURCE}>Read the source code, design notes and test method</a></p>
        </div>
      </main>
    </div>
  );
};

export default Aura;
