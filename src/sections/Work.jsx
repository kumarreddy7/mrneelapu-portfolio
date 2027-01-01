import { ArrowRight, Plus } from 'lucide-react';
import results from '../../projects/field-assist/eval/results.json';
import { fieldAssist, plannedProjects } from '../data/content';

const Work = () => (
  <section id="work">
    <article className="stop" data-stop="field-assist">
      <h2>Work</h2>
      <h3>Field Assist</h3>
      <p>
        Ask an aircraft engine maintenance question and get the exact passage and page from the FAA handbook. If the handbook does
        not cover it, the answer is &quot;not found&quot; instead of a guess.
      </p>

      <form className="try" action={fieldAssist.demo} method="get">
        <label htmlFor="try-question">Try a question</label>
        <div className="try-row">
          <input id="try-question" name="q" maxLength={300} required defaultValue="What protects the oil pump drive if the gears seize?" />
          <button type="submit" className="button primary" aria-label="Ask Field Assist"><ArrowRight size={20} aria-hidden="true" /></button>
        </div>
      </form>

      <p className="muted">
        Python search API and React client. On {results.answerable} test questions, the right page was among the three shown{' '}
        {results.right_page_in_top_3} times, and the first result was fully correct {results.correct_answers} times.
      </p>
      <div className="actions">
        <a className="button" href={fieldAssist.demo}>Open the demo</a>
        <a className="button" href={fieldAssist.source} target="_blank" rel="noopener noreferrer">Source code</a>
      </div>
    </article>

    <article className="stop" data-stop="next">
      <h3>Building next, in this order</h3>
      <ul className="planned">
        {plannedProjects.map((project) => (
          <li key={project.name}>
            <details>
              <summary>
                <span>
                  <strong>{project.name}</strong>
                  <span className="muted">{project.field}</span>
                </span>
                <Plus size={22} aria-hidden="true" />
              </summary>
              <p>{project.summary}</p>
              <dl>
                <div><dt>Problem</dt><dd>{project.problem}</dd></div>
                <div><dt>Plan</dt><dd>{project.plan}</dd></div>
                <div><dt>Done when</dt><dd>{project.doneWhen}</dd></div>
              </dl>
            </details>
          </li>
        ))}
      </ul>
    </article>
  </section>
);

export default Work;
