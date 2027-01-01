import React, { useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Github, Search, SearchX } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import results from '../../projects/field-assist/eval/results.json';
import './FieldAssist.css';

const SOURCE_CODE = 'https://github.com/kumarreddy7/mrneelapu-portfolio/tree/main/projects/field-assist';

const EXAMPLES = [
  'What protects the oil pump drive if the gears seize?',
  'How do I put out a tailpipe fire during a false start?',
  'What causes pre-ignition?',
  'How do I update the GPS database?',
];

const SCORES = [
  { value: `${results.right_page_in_top_3}/${results.answerable}`, label: 'Right page among the three shown' },
  { value: `${results.answer_text_in_top_3}/${results.answerable}`, label: 'Answer text among the three shown' },
  { value: `${results.correct_answers}/${results.answerable}`, label: 'First result fully correct' },
  { value: `${results.correctly_said_not_found}/${results.unanswerable}`, label: 'Unanswerable questions refused' },
];

const Passage = ({ source }) => {
  const start = source.text.indexOf(source.highlight);
  if (start < 0) return <p className="fa-text">{source.text}</p>;
  return (
    <p className="fa-text">
      {source.text.slice(0, start)}
      <mark>{source.highlight}</mark>
      {source.text.slice(start + source.highlight.length)}
    </p>
  );
};

const SourceLink = ({ source }) => (
  <a className="fa-source" href={source.url} target="_blank" rel="noopener noreferrer">
    Page {source.page}, {source.heading} <ExternalLink size={14} aria-hidden="true" />
  </a>
);

const FieldAssist = () => {
  const [question, setQuestion] = useState('');
  const [state, setState] = useState({ status: 'idle' });
  const latest = useRef(0);

  const ask = async (text) => {
    const asked = text.trim();
    if (!asked) return;
    const request = ++latest.current;
    setQuestion(asked);
    setState({ status: 'loading' });
    try {
      const response = await fetch(`/api/field-assist?q=${encodeURIComponent(asked)}`);
      const body = await response.json();
      if (request !== latest.current) return;
      setState(response.ok ? { status: 'done', asked, ...body } : { status: 'error', message: body.error });
    } catch {
      if (request === latest.current) {
        setState({ status: 'error', message: 'Could not reach the server. Please try again.' });
      }
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    ask(question);
  };

  const others = state.status === 'done' ? state.sources.slice(state.found ? 1 : 0) : [];

  return (
    <main className="fa-page">
      <nav className="fa-nav">
        <a href="/#projects"><ArrowLeft size={16} aria-hidden="true" /> Portfolio</a>
        <span className="fa-nav-right">
          <a href={SOURCE_CODE} target="_blank" rel="noopener noreferrer"><Github size={16} aria-hidden="true" /> Source code</a>
          <ThemeToggle />
        </span>
      </nav>

      <h1 className="text-gradient">Field Assist</h1>
      <p className="fa-lead">
        Ask an aircraft engine maintenance question. You get the exact passage and page from the FAA powerplant handbook, or a plain
        &quot;not found&quot;.
      </p>

      <form className="fa-form" onSubmit={handleSubmit}>
        <input
          aria-label="Your question"
          value={question}
          maxLength={300}
          placeholder="Why is Halon 1301 used to put out engine fires?"
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" disabled={state.status === 'loading' || !question.trim()}>
          <Search size={18} aria-hidden="true" /> {state.status === 'loading' ? 'Searching' : 'Ask'}
        </button>
      </form>

      <div className="fa-examples">
        {EXAMPLES.map((example) => (
          <button type="button" key={example} onClick={() => ask(example)}>{example}</button>
        ))}
      </div>

      <div aria-live="polite">
        {state.status === 'error' && <p className="fa-error">{state.message}</p>}

        {state.status === 'done' && state.found && (
          <section className="fa-card">
            <h2>{state.asked}</h2>
            <Passage source={state.sources[0]} />
            <SourceLink source={state.sources[0]} />
          </section>
        )}

        {state.status === 'done' && !state.found && (
          <section className="fa-card fa-missing">
            <h2><SearchX size={20} aria-hidden="true" /> Not found in the handbook</h2>
            <p className="fa-text">No passage covers enough of this question to count as an answer.</p>
          </section>
        )}

        {others.length > 0 && (
          <section className="fa-others">
            <h3>{state.found ? 'Other passages' : 'Closest passages, which may not help'}</h3>
            {others.map((source) => (
              <details key={source.page + source.text.slice(0, 40)}>
                <summary>Page {source.page}, {source.heading}</summary>
                <Passage source={source} />
                <SourceLink source={source} />
              </details>
            ))}
          </section>
        )}
      </div>

      <section className="fa-about">
        <h2>How well it works</h2>
        <p>
          Measured on {results.answerable + results.unanswerable} questions kept apart from tuning. The author wrote them, so treat the
          scores as a guide.
        </p>
        <dl className="fa-scores">
          {SCORES.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>

        <h2>How it works</h2>
        <p>
          Seven handbook chapters are split into passages tagged with their page. A keyword ranking (BM25) finds the closest ones. If
          the best passage covers too little of the question, the answer is &quot;not found&quot;. No language model is used in this
          version, so every answer is a direct quote.
        </p>
        <p className="fa-note">
          Text: Aviation Maintenance Technician Handbook-Powerplant, FAA-H-8083-32B (2023), U.S. Federal Aviation Administration. This
          is a demo and is not affiliated with the FAA. Do not use it to maintain an aircraft. Follow the manufacturer&apos;s manual.
        </p>
      </section>
    </main>
  );
};

export default FieldAssist;
