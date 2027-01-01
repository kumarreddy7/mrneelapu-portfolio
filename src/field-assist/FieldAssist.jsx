import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';

import results from '../../projects/field-assist/eval/results.json';
import './FieldAssist.css';

const SOURCE = 'https://github.com/kumarreddy7/mrneelapu-portfolio/tree/main/projects/field-assist';

const EXAMPLES = [
  'How do I put out a tailpipe fire during a false start?',
  'What causes pre-ignition?',
  'How do I update the GPS database?',
];

const SCORES = [
  { label: 'Right page among the three shown', value: `${results.right_page_in_top_3} of ${results.answerable}` },
  { label: 'Answer text among the three shown', value: `${results.answer_text_in_top_3} of ${results.answerable}` },
  { label: 'First result fully correct', value: `${results.correct_answers} of ${results.answerable}` },
  { label: 'Refused when the handbook has no answer', value: `${results.correctly_said_not_found} of ${results.unanswerable}` },
];

const questionInAddress = () => (new URLSearchParams(window.location.search).get('q') || '').trim().slice(0, 300);

const Passage = ({ source }) => {
  const start = source.text.indexOf(source.highlight);
  if (start < 0) return <p>{source.text}</p>;
  return (
    <p>
      {source.text.slice(0, start)}
      <mark>{source.highlight}</mark>
      {source.text.slice(start + source.highlight.length)}
    </p>
  );
};

const SourceLink = ({ source }) => (
  <a className="fa-source" href={source.url} target="_blank" rel="noopener noreferrer">
    Open page {source.page} in the handbook <ExternalLink size={16} aria-hidden="true" />
  </a>
);

const Answer = ({ result }) => {
  const others = result.sources.slice(result.found ? 1 : 0);
  return (
    <>
      <section className="fa-answer">
        <h2>{result.found ? result.asked : 'Not found in the handbook'}</h2>
        {result.found ? (
          <>
            <p className="muted">Page {result.sources[0].page}, {result.sources[0].heading}</p>
            <Passage source={result.sources[0]} />
            <SourceLink source={result.sources[0]} />
          </>
        ) : (
          <p>No passage covers enough of &quot;{result.asked}&quot; to count as an answer.</p>
        )}
      </section>

      {others.length > 0 && (
        <section className="fa-others">
          <h3>{result.found ? 'Other passages' : 'Closest passages, which may not help'}</h3>
          {others.map((source) => (
            <details key={source.page + source.text.slice(0, 40)}>
              <summary>Page {source.page}, {source.heading}</summary>
              <Passage source={source} />
              <SourceLink source={source} />
            </details>
          ))}
        </section>
      )}
    </>
  );
};

const FieldAssist = () => {
  const [question, setQuestion] = useState('');
  const [state, setState] = useState({ status: 'idle' });
  const latest = useRef(0);

  const search = useCallback(async (asked) => {
    const request = ++latest.current;
    setQuestion(asked);
    setState({ status: 'loading' });
    let next;
    try {
      const response = await fetch(`/api/field-assist?q=${encodeURIComponent(asked)}`);
      const body = await response.json();
      next = response.ok ? { status: 'done', asked, ...body } : { status: 'error', message: body.error };
    } catch {
      next = { status: 'error', message: 'Could not reach the server. Check your connection and ask again.' };
    }
    if (request === latest.current) setState(next);
  }, []);

  // The address holds the question, so answers can be shared and the Back button works.
  useEffect(() => {
    const searchFromAddress = () => {
      const asked = questionInAddress();
      if (asked) {
        search(asked);
      } else {
        latest.current += 1;
        setQuestion('');
        setState({ status: 'idle' });
      }
    };
    // Started from a timer so that the first render finishes first.
    const timer = setTimeout(searchFromAddress);
    window.addEventListener('popstate', searchFromAddress);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('popstate', searchFromAddress);
    };
  }, [search]);

  const ask = (text) => {
    const asked = text.trim();
    if (!asked) return;
    if (asked !== questionInAddress()) window.history.pushState(null, '', `?q=${encodeURIComponent(asked)}`);
    search(asked);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    ask(question);
  };

  return (
    <div className="fa-page wrap">
      <header>
        <a href="/#work"><ArrowLeft size={18} aria-hidden="true" /> Kumar Reddy Neelapu</a>
        <ThemeToggle />
      </header>

      <main>
        <h1>Field Assist</h1>
        <p className="lead">
          Ask an aircraft engine maintenance question. You get the exact passage and page from the FAA powerplant handbook, or a
          plain &quot;not found&quot;.
        </p>

        <form className="fa-form" role="search" onSubmit={handleSubmit}>
          <label htmlFor="question">Your question</label>
          <div>
            <input id="question" value={question} maxLength={300} onChange={(event) => setQuestion(event.target.value)} />
            <button type="submit" className="button primary" disabled={state.status === 'loading'}>
              {state.status === 'loading' ? 'Searching' : 'Ask'}
            </button>
          </div>
        </form>

        <div aria-live="polite">
          {state.status === 'error' && <p className="fa-error">{state.message}</p>}
          {state.status === 'done' && <Answer result={state} />}
        </div>

        <section className="fa-examples">
          <h3>{state.status === 'idle' ? 'Start with one of these' : 'Try another'}</h3>
          <ul>
            {EXAMPLES.map((example) => (
              <li key={example}><button type="button" onClick={() => ask(example)}>{example}</button></li>
            ))}
          </ul>
        </section>

        <section className="fa-about">
          <h2>How well it works</h2>
          <p>
            Measured on {results.answerable + results.unanswerable} questions kept apart from tuning. They were written for this
            project, so treat the scores as a guide.
          </p>
          <dl>
            {SCORES.map(({ label, value }) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>

          <h2>How it works</h2>
          <p>
            Seven handbook chapters are split into passages tagged with their page. A keyword ranking (BM25) finds the closest
            ones. If the best passage covers too little of the question, the answer is &quot;not found&quot;. This version uses no
            language model, so every answer is a direct quote.
          </p>
          <p><a href={SOURCE} target="_blank" rel="noopener noreferrer">Read the source code and full test method</a></p>
          <p className="muted">
            Text: Aviation Maintenance Technician Handbook-Powerplant, FAA-H-8083-32B (2023), U.S. Federal Aviation Administration.
            This is a demo and is not affiliated with the FAA. Do not use it to maintain an aircraft. Follow the manufacturer&apos;s
            manual.
          </p>
        </section>
      </main>
    </div>
  );
};

export default FieldAssist;
